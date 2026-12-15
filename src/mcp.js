// MCP (Model Context Protocol) client — zero dependencies.
// Fidel speaks JSON-RPC over stdio to MCP servers, so any existing MCP
// server (filesystem, GitHub, fetch, Telegram, hundreds more) becomes a
// Fidel connector by adding a few lines to mcp.json. No code changes.
//
// Config search order: fidel-data/mcp.json, then ./mcp.json, then a
// built-in demo server so connectors work out of the box.
import { spawn } from "node:child_process";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { DATA_DIR } from "./tools.js";

const HERE = path.dirname(fileURLToPath(import.meta.url));

class McpServer {
  constructor(name, config) {
    this.name = name;
    this.config = config;
    this.tools = [];
    this.error = null;
    this.nextId = 1;
    this.pending = new Map();
    this.buffer = "";
  }

  async start() {
    const { command, args = [], env = {} } = this.config;
    this.proc = spawn(command, args, {
      env: { ...process.env, ...env },
      stdio: ["pipe", "pipe", "pipe"],
      shell: process.platform === "win32",
    });
    this.proc.stdout.on("data", (chunk) => this.onData(chunk));
    this.proc.stderr.on("data", () => {}); // server logs; keep UI clean
    this.proc.on("error", (e) => {
      this.error = e.message;
    });

    await this.request("initialize", {
      protocolVersion: "2024-11-05",
      capabilities: {},
      clientInfo: { name: "fidel-agent", version: "0.3.0" },
    });
    this.notify("notifications/initialized", {});
    const result = await this.request("tools/list", {});
    this.tools = result.tools || [];
    return this.tools;
  }

  onData(chunk) {
    this.buffer += chunk.toString("utf8");
    const lines = this.buffer.split("\n");
    this.buffer = lines.pop();
    for (const line of lines) {
      if (!line.trim()) continue;
      let msg;
      try {
        msg = JSON.parse(line);
      } catch {
        continue;
      }
      const waiter = this.pending.get(msg.id);
      if (!waiter) continue; // notification from server
      this.pending.delete(msg.id);
      if (msg.error) waiter.reject(new Error(msg.error.message || "MCP error"));
      else waiter.resolve(msg.result);
    }
  }

  request(method, params) {
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error(`MCP server "${this.name}" timed out on ${method}`));
      }, 30000);
      this.pending.set(id, {
        resolve: (v) => {
          clearTimeout(timer);
          resolve(v);
        },
        reject: (e) => {
          clearTimeout(timer);
          reject(e);
        },
      });
      this.proc.stdin.write(JSON.stringify({ jsonrpc: "2.0", id, method, params }) + "\n");
    });
  }

  notify(method, params) {
    this.proc.stdin.write(JSON.stringify({ jsonrpc: "2.0", method, params }) + "\n");
  }

  async callTool(toolName, args) {
    const result = await this.request("tools/call", { name: toolName, arguments: args || {} });
    const text = (result.content || [])
      .map((c) => (c.type === "text" ? c.text : `[${c.type} content]`))
      .join("\n");
    if (result.isError) throw new Error(text || "Tool failed");
    return text || "(no output)";
  }

  stop() {
    try {
      this.proc?.kill();
    } catch {}
  }
}

let servers = null; // Map name -> McpServer
let loadError = null;

async function loadConfig() {
  for (const file of [path.join(DATA_DIR, "mcp.json"), path.resolve("mcp.json")]) {
    try {
      return JSON.parse(await readFile(file, "utf8"));
    } catch {}
  }
  // Default: built-in demo connector (Ethiopian date/time, Fidel tools)
  return {
    mcpServers: {
      demo: {
        command: process.execPath,
        args: [path.join(HERE, "mcp-demo-server.js")],
        autoApprove: ["ethiopian_date", "addis_time", "normalize_fidel"],
      },
    },
  };
}

export async function getConnectors() {
  if (servers) return servers;
  servers = new Map();
  try {
    const config = await loadConfig();
    for (const [name, cfg] of Object.entries(config.mcpServers || {})) {
      const server = new McpServer(name, cfg);
      servers.set(name, server);
      try {
        await server.start();
      } catch (e) {
        server.error = e.message;
      }
    }
  } catch (e) {
    loadError = e.message;
  }
  return servers;
}

export async function reloadConnectors() {
  if (servers) for (const s of servers.values()) s.stop();
  servers = null;
  return getConnectors();
}

// Tool list for the system prompt + UI: name is "server__tool"
export async function connectorTools() {
  const map = await getConnectors();
  const tools = [];
  for (const server of map.values()) {
    for (const tool of server.tools) {
      tools.push({
        name: `${server.name}__${tool.name}`,
        server: server.name,
        tool: tool.name,
        description: tool.description || "",
        inputSchema: tool.inputSchema || {},
        autoApprove: (server.config.autoApprove || []).includes(tool.name),
      });
    }
  }
  return tools;
}

export async function connectorStatus() {
  const map = await getConnectors();
  return {
    loadError,
    servers: [...map.values()].map((s) => ({
      name: s.name,
      ok: !s.error,
      error: s.error,
      tools: s.tools.map((t) => t.name),
    })),
  };
}

export async function callConnectorTool(namespacedName, args, approve) {
  const [serverName, ...rest] = namespacedName.split("__");
  const toolName = rest.join("__");
  const map = await getConnectors();
  const server = map.get(serverName);
  if (!server) return `Unknown connector: ${serverName}`;
  if (server.error) return `Connector "${serverName}" is not running: ${server.error}`;
  const auto = (server.config.autoApprove || []).includes(toolName);
  if (!auto && !(await approve(`Use connector tool ${namespacedName}?`))) {
    return "User declined the connector call.";
  }
  return server.callTool(toolName, args);
}
