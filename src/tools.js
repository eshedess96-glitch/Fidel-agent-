// Built-in tools, sandboxed to ./fidel-data next to where the user runs it.
// Writes and memory changes ask the user first — the agent never acts
// silently. Connectors (Gmail, Telegram, GitHub...) plug in later via MCP.
import { mkdir, readFile, writeFile, appendFile, readdir } from "node:fs/promises";
import path from "node:path";

export const DATA_DIR = path.resolve(process.cwd(), "fidel-data");

function safePath(rel = "") {
  const full = path.resolve(DATA_DIR, rel);
  if (!full.startsWith(DATA_DIR)) throw new Error("Path escapes the sandbox folder.");
  return full;
}

export async function loadMemory() {
  try {
    const text = await readFile(path.join(DATA_DIR, "memory.md"), "utf8");
    return text.slice(-4000);
  } catch {
    return "";
  }
}

export async function runTool(name, args, approve) {
  await mkdir(DATA_DIR, { recursive: true });
  switch (name) {
    case "list_files": {
      const files = await readdir(DATA_DIR).catch(() => []);
      return files.length ? files.join("\n") : "(folder is empty)";
    }
    case "read_file":
      return await readFile(safePath(args.path), "utf8");
    case "write_file": {
      if (!(await approve(`Write file "${args.path}"?`))) return "User declined the write.";
      await writeFile(safePath(args.path), args.content ?? "", "utf8");
      return `Wrote ${args.path}.`;
    }
    case "remember": {
      if (!(await approve(`Remember: "${args.fact}"?`))) return "User declined.";
      await appendFile(path.join(DATA_DIR, "memory.md"), `- ${args.fact}\n`, "utf8");
      return "Saved to memory.";
    }
    case "fetch_url":
      return fetchUrl(args.url);
    case "remind": {
      if (!(await approve(`Set reminder in ${args.minutes} minute(s): "${args.text}"?`)))
        return "User declined the reminder.";
      const reminders = await listReminders();
      reminders.push({
        id: Math.random().toString(36).slice(2),
        text: args.text,
        dueAt: Date.now() + Math.max(1, Number(args.minutes) || 1) * 60000,
        done: false,
      });
      await writeFile(path.join(DATA_DIR, "reminders.json"), JSON.stringify(reminders, null, 2), "utf8");
      return `Reminder set for ${args.minutes} minute(s) from now.`;
    }
    default:
      return `Unknown tool: ${name}`;
  }
}

export async function listReminders() {
  try {
    return JSON.parse(await readFile(path.join(DATA_DIR, "reminders.json"), "utf8"));
  } catch {
    return [];
  }
}

export async function dueReminders() {
  const now = Date.now();
  const reminders = await listReminders();
  const due = reminders.filter((r) => !r.done && r.dueAt <= now);
  if (due.length) {
    for (const r of reminders) if (due.includes(r)) r.done = true;
    await writeFile(path.join(DATA_DIR, "reminders.json"), JSON.stringify(reminders, null, 2), "utf8");
  }
  return due;
}

// Read a public web page as plain text. Blocks local/private addresses
// so the agent can never be tricked into reading your own network.
async function fetchUrl(url) {
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    return "Invalid URL.";
  }
  const host = parsed.hostname.toLowerCase();
  if (
    !["http:", "https:"].includes(parsed.protocol) ||
    host === "localhost" ||
    host.endsWith(".local") ||
    /^(127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|0\.|\[::1\])/.test(host)
  ) {
    return "Blocked: only public web pages can be fetched.";
  }
  const res = await fetch(parsed, {
    headers: { "User-Agent": "FidelAgent/0.3 (open-source Amharic AI agent)" },
    signal: AbortSignal.timeout(20000),
  });
  if (!res.ok) return `Fetch failed: HTTP ${res.status}`;
  const html = await res.text();
  const text = html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
  return text.slice(0, 6000) || "(page had no readable text)";
}
