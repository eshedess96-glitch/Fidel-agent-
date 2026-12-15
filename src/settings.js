// Settings (provider + API keys) saved locally in fidel-data/settings.json.
// Keys are applied to process.env for the providers and are NEVER sent
// back to the browser — the UI only learns whether a key exists.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { DATA_DIR } from "./tools.js";

const FILE = path.join(DATA_DIR, "settings.json");
const FIELDS = [
  "PROVIDER",
  "GEMINI_API_KEY",
  "GEMINI_MODEL",
  "OPENAI_BASE_URL",
  "OPENAI_API_KEY",
  "OPENAI_MODEL",
  "LOCAL_BASE_URL",
  "LOCAL_MODEL",
];

export async function loadSettings() {
  try {
    const saved = JSON.parse(await readFile(FILE, "utf8"));
    for (const f of FIELDS) if (saved[f]) process.env[f] = saved[f];
    return saved;
  } catch {
    return {};
  }
}

export async function saveSettings(input) {
  await mkdir(DATA_DIR, { recursive: true });
  const current = await loadSettings();
  for (const f of FIELDS) {
    // Empty string means "leave unchanged" so the UI never has to
    // display a saved key to keep it.
    if (typeof input[f] === "string" && input[f].trim()) {
      current[f] = input[f].trim();
      process.env[f] = current[f];
    }
  }
  await writeFile(FILE, JSON.stringify(current, null, 2), "utf8");
  return publicStatus();
}

export function publicStatus() {
  const provider = (process.env.PROVIDER || "gemini").toLowerCase();
  return {
    provider,
    mock: process.env.FIDEL_MOCK === "1",
    hasGeminiKey: Boolean(process.env.GEMINI_API_KEY),
    hasOpenAiKey: Boolean(process.env.OPENAI_API_KEY),
    geminiModel: process.env.GEMINI_MODEL || "gemini-flash-latest",
    openAiModel: process.env.OPENAI_MODEL || "openrouter/free",
    openAiBaseUrl: process.env.OPENAI_BASE_URL || "https://openrouter.ai/api/v1",
    localBaseUrl: process.env.LOCAL_BASE_URL || "http://localhost:11434/v1",
    localModel: process.env.LOCAL_MODEL || "qwen2.5:3b",
  };
}
