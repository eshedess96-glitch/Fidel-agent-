// Conversation history, stored locally. Uses SQLite (built into Node 22+)
// when available, falls back to a JSON file on older Node. No cloud, ever.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { DATA_DIR } from "./tools.js";

let db = null;
let jsonFile = path.join(DATA_DIR, "history.json");

export async function initStore() {
  await mkdir(DATA_DIR, { recursive: true });
  try {
    const { DatabaseSync } = await import("node:sqlite");
    db = new DatabaseSync(path.join(DATA_DIR, "fidel.db"));
    db.exec(
      "CREATE TABLE IF NOT EXISTS messages (id INTEGER PRIMARY KEY, role TEXT, content TEXT, ts INTEGER)"
    );
  } catch {
    db = null; // JSON fallback
  }
  return db ? "sqlite" : "json";
}

async function readJson() {
  try {
    return JSON.parse(await readFile(jsonFile, "utf8"));
  } catch {
    return [];
  }
}

export async function addMessage(role, content) {
  if (db) {
    db.prepare("INSERT INTO messages (role, content, ts) VALUES (?, ?, ?)").run(
      role,
      content,
      Date.now()
    );
  } else {
    const all = await readJson();
    all.push({ role, content, ts: Date.now() });
    await writeFile(jsonFile, JSON.stringify(all, null, 2), "utf8");
  }
}

export async function listMessages(limit = 100) {
  if (db) {
    return db
      .prepare("SELECT role, content, ts FROM messages ORDER BY id DESC LIMIT ?")
      .all(limit)
      .reverse();
  }
  return (await readJson()).slice(-limit);
}

export async function clearMessages() {
  if (db) db.exec("DELETE FROM messages");
  else await writeFile(jsonFile, "[]", "utf8");
}
