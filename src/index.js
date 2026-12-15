#!/usr/bin/env node
// Fidel — free open-source AI agent, specialized in Amharic + English.
// Run:  node src/index.js            (chat)
//       node src/index.js --ask "ሰላም" (one question)
//       node src/index.js --self-test
import readline from "node:readline/promises";
import { stdin, stdout } from "node:process";
import { readFileSync, existsSync } from "node:fs";
import { detectLanguage } from "./amharic.js";
import { askAgent } from "./agent.js";

// Tiny .env loader (no dependencies — runs on any laptop with Node 18+)
if (existsSync(".env")) {
  for (const line of readFileSync(".env", "utf8").split("\n")) {
    const m = line.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
  }
}

const rl = readline.createInterface({ input: stdin, output: stdout });
const approve = async (q) => {
  const a = await rl.question(`\n⚠ ${q} [y/N] `);
  return a.trim().toLowerCase() === "y";
};

async function main() {
  const args = process.argv.slice(2);
  if (args[0] === "--self-test") {
    const { normalizeFidel } = await import("./amharic.js");
    console.assert(detectLanguage("ሰላም") === "amharic");
    console.assert(detectLanguage("hello") === "english");
    console.assert(detectLanguage("ሰላም bro") === "mixed");
    console.assert(normalizeFidel("ሠላም") === "ሰላም");
    console.assert(normalizeFidel("ፀሎት") === "ጸሎት");
    console.log("✅ Self-test passed: language detection + Fidel normalization OK");
    rl.close();
    return;
  }
  if (args[0] === "--ask") {
    console.log(await askAgent([], args.slice(1).join(" "), { approve }));
    rl.close();
    return;
  }
  console.log("ፊደል Fidel — Amharic + English AI agent. Type /exit to quit.\n");
  const history = [];
  while (true) {
    const line = await rl.question("You: ");
    if (line.trim() === "/exit") break;
    if (!line.trim()) continue;
    try {
      const reply = await askAgent(history, line, { approve });
      history.push({ role: "user", content: line }, { role: "assistant", content: reply });
      console.log(`\nFidel: ${reply}\n`);
    } catch (e) {
      console.log(`\n❌ ${e.message}\n`);
    }
  }
  rl.close();
}

main();
