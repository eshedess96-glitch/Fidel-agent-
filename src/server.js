#!/usr/bin/env node
// Fidel web UI server — local only (127.0.0.1), zero dependencies.
// Run:  node src/server.js   then open http://localhost:3210
import http from "node:http";
import { askAgent } from "./agent.js";
import { INDEX_HTML } from "./ui.js";
import { initStore, addMessage, listMessages, clearMessages } from "./store.js";
import { loadSettings, saveSettings, publicStatus } from "./settings.js";
import { loadMemory, dueReminders } from "./tools.js";
import { connectorStatus, reloadConnectors } from "./mcp.js";
import { transcribeAudio } from "./providers.js";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const PORT = Number(process.env.PORT || 3210);
const approvals = new Map(); // id -> resolve(boolean)

function json(res, code, obj) {
  res.writeHead(code, { "Content-Type": "application/json" });
  res.end(JSON.stringify(obj));
}

async function readBody(req) {
  const chunks = [];
  for await (const c of req) chunks.push(c);
  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}");
  } catch {
    return {};
  }
}

async function handleChat(req, res) {
  const { message } = await readBody(req);
  if (!message?.trim()) return json(res, 400, { error: "Empty message" });

  res.writeHead(200, {
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache",
    Connection: "keep-alive",
  });
  const send = (event, data) =>
    res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);

  const history = (await listMessages(40)).map(({ role, content }) => ({ role, content }));
  await addMessage("user", message);

  const approve = (question) =>
    new Promise((resolve) => {
      const id = Math.random().toString(36).slice(2);
      approvals.set(id, resolve);
      send("approval", { id, question });
      setTimeout(() => {
        if (approvals.delete(id)) resolve(false);
      }, 5 * 60 * 1000);
    });

  try {
    const reply = await askAgent(history, message, {
      onToken: (text) => send("token", { text }),
      onTool: (tool, args) => send("tool", { tool, args }),
      approve,
    });
    await addMessage("assistant", reply);
    send("done", { reply });
  } catch (e) {
    send("error", { message: e.message });
  }
  res.end();
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost");
  try {
    if (url.pathname === "/" || url.pathname === "/index.html") {
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      return res.end(INDEX_HTML);
    }
    if (url.pathname === "/geezflow.js") {
      const js = await readFile(
        path.join(path.dirname(fileURLToPath(import.meta.url)), "geezflow.js"),
        "utf8"
      );
      res.writeHead(200, { "Content-Type": "text/javascript; charset=utf-8" });
      return res.end(js);
    }
    if (url.pathname === "/api/transcribe" && req.method === "POST") {
      const { audioBase64, mimeType } = await readBody(req);
      if (!audioBase64) return json(res, 400, { error: "No audio received" });
      if (audioBase64.length > 20_000_000)
        return json(res, 413, { error: "Recording too long. Keep it under about 2 minutes." });
      try {
        return json(res, 200, { text: await transcribeAudio({ audioBase64, mimeType }) });
      } catch (e) {
        return json(res, 502, { error: e.message });
      }
    }
    if (url.pathname === "/api/status") return json(res, 200, publicStatus());
    if (url.pathname === "/api/history")
      return json(res, 200, { messages: await listMessages(100) });
    if (url.pathname === "/api/connectors")
      return json(res, 200, await connectorStatus());
    if (url.pathname === "/api/connectors/reload" && req.method === "POST") {
      await reloadConnectors();
      return json(res, 200, await connectorStatus());
    }
    if (url.pathname === "/api/reminders/due")
      return json(res, 200, { due: await dueReminders() });
    if (url.pathname === "/api/memory")
      return json(res, 200, { memory: await loadMemory() });
    if (url.pathname === "/api/chat" && req.method === "POST") return handleChat(req, res);
    if (url.pathname === "/api/settings" && req.method === "POST")
      return json(res, 200, await saveSettings(await readBody(req)));
    if (url.pathname === "/api/clear" && req.method === "POST") {
      await clearMessages();
      return json(res, 200, { ok: true });
    }
    if (url.pathname === "/api/approve" && req.method === "POST") {
      const { id, approved } = await readBody(req);
      const resolve = approvals.get(id);
      if (resolve) {
        approvals.delete(id);
        resolve(Boolean(approved));
      }
      return json(res, 200, { ok: Boolean(resolve) });
    }
    json(res, 404, { error: "Not found" });
  } catch (e) {
    json(res, 500, { error: e.message });
  }
});

await loadSettings();
const storeKind = await initStore();
server.listen(PORT, "127.0.0.1", () => {
  console.log(`ፊደል Fidel is running: http://localhost:${PORT}`);
  console.log(`History store: ${storeKind} · Provider: ${publicStatus().provider}`);
  console.log("Press Ctrl+C to stop.");
});
