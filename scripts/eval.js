#!/usr/bin/env node
// Amharic test-set runner: sends every prompt to the configured provider
// and saves replies to eval-results.json for human scoring (0-2 each:
// language match, correctness, natural Amharic). Run: node scripts/eval.js
import { readFile, writeFile } from "node:fs/promises";
import { chat } from "../src/providers.js";
import { detectLanguage, buildSystemPrompt } from "../src/amharic.js";
import { loadSettings } from "../src/settings.js";

await loadSettings();
const { prompts } = JSON.parse(await readFile("test/amharic-prompts.json", "utf8"));
const results = [];
for (const p of prompts) {
  process.stdout.write(`#${p.id} ${p.category} ... `);
  try {
    const reply = await chat({
      system: buildSystemPrompt({ lang: detectLanguage(p.prompt) }),
      messages: [{ role: "user", content: p.prompt }],
    });
    results.push({ ...p, reply, score_language: null, score_correct: null, score_natural: null });
    console.log("done");
  } catch (e) {
    results.push({ ...p, reply: `ERROR: ${e.message}` });
    console.log("ERROR", e.message);
  }
}
await writeFile("eval-results.json", JSON.stringify(results, null, 2), "utf8");
console.log(`Saved ${results.length} replies to eval-results.json — score them 0-2 and publish the total in the README.`);
