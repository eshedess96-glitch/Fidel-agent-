#!/usr/bin/env node
// Built-in demo MCP server — proves connectors work out of the box and
// gives Fidel Ethiopian tools no foreign agent ships with.
// Speaks MCP JSON-RPC over stdio, like every real MCP server.
import readline from "node:readline";
import { normalizeFidel } from "./amharic.js";

const MONTHS = [
  "Meskerem", "Tikimt", "Hidar", "Tahsas", "Tir", "Yekatit", "Megabit",
  "Miyazya", "Ginbot", "Sene", "Hamle", "Nehase", "Pagumen",
];

// Gregorian -> Ethiopian calendar (validated: 2026-09-11 = 2019-01-01,
// 2026-12-14 = Tahsas 5, 2019)
export function ethiopianDate(date = new Date()) {
  const utc = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  const jdn = Math.floor(utc / 86400000) + 2440588;
  const EPOCH = 1724221;
  const start = (y) => EPOCH + 365 * (y - 1) + Math.floor(y / 4);
  let year = Math.floor((4 * (jdn - EPOCH) + 1463) / 1461);
  while (start(year) > jdn) year--;
  while (start(year + 1) <= jdn) year++;
  const dayOfYear = jdn - start(year);
  const month = Math.floor(dayOfYear / 30) + 1;
  const day = (dayOfYear % 30) + 1;
  return { year, month, day, monthName: MONTHS[month - 1] };
}

const TOOLS = [
  {
    name: "ethiopian_date",
    description: "Today's date in the Ethiopian calendar, plus the Gregorian date.",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "addis_time",
    description: "Current time in Addis Ababa (EAT) and Ethiopian clock time.",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "normalize_fidel",
    description:
      "Normalize Amharic Fidel homophone spellings (ሐ/ኀ→ሀ, ሠ→ሰ, ዐ→አ, ፀ→ጸ) so search finds a word however it was spelled.",
    inputSchema: {
      type: "object",
      properties: { text: { type: "string" } },
      required: ["text"],
    },
  },
];

function callTool(name, args = {}) {
  if (name === "ethiopian_date") {
    const e = ethiopianDate();
    const g = new Date().toISOString().slice(0, 10);
    return `Ethiopian date: ${e.monthName} ${e.day}, ${e.year} (${e.year}-${String(e.month).padStart(2, "0")}-${String(e.day).padStart(2, "0")}). Gregorian: ${g}.`;
  }
  if (name === "addis_time") {
    const now = new Date();
    const eat = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Africa/Addis_Ababa",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).format(now);
    const [h, m] = eat.split(":").map(Number);
    const ethHour = ((h + 18) % 12) || 12; // Ethiopian clock starts at dawn (6 AM EAT = 12)
    const period = h >= 6 && h < 18 ? "daytime" : "night";
    return `Addis Ababa time: ${eat} EAT — Ethiopian clock: ${ethHour}:${String(m).padStart(2, "0")} ${period}.`;
  }
  if (name === "normalize_fidel") return normalizeFidel(args.text || "");
  throw new Error(`Unknown tool: ${name}`);
}

const rl = readline.createInterface({ input: process.stdin });
rl.on("line", (line) => {
  if (!line.trim()) return;
  let msg;
  try {
    msg = JSON.parse(line);
  } catch {
    return;
  }
  if (msg.id === undefined) return; // notification
  let result;
  try {
    if (msg.method === "initialize") {
      result = {
        protocolVersion: "2024-11-05",
        capabilities: { tools: {} },
        serverInfo: { name: "fidel-demo", version: "0.3.0" },
      };
    } else if (msg.method === "tools/list") {
      result = { tools: TOOLS };
    } else if (msg.method === "tools/call") {
      result = {
        content: [{ type: "text", text: callTool(msg.params.name, msg.params.arguments) }],
      };
    } else if (msg.method === "ping") {
      result = {};
    } else {
      throw new Error(`Method not supported: ${msg.method}`);
    }
    process.stdout.write(JSON.stringify({ jsonrpc: "2.0", id: msg.id, result }) + "\n");
  } catch (e) {
    process.stdout.write(
      JSON.stringify({
        jsonrpc: "2.0",
        id: msg.id,
        error: { code: -32000, message: e.message },
      }) + "\n"
    );
  }
});
