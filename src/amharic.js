// Amharic language layer — the part that makes this agent different.
// No model training needed: detection, Fidel normalization for search,
// and language-aware instructions on top of any model (Gemini, local, ...).

const ETHIOPIC = /[\u1200-\u137F]/g;
const LATIN = /[A-Za-z]/g;

export function detectLanguage(text = "") {
  const am = (text.match(ETHIOPIC) || []).length;
  const en = (text.match(LATIN) || []).length;
  if (am > 0 && en > 0) return "mixed";
  if (am > 0) return "amharic";
  return "english";
}

// Homophone Fidel families: many writers use ሐ/ኀ for ሀ, ሠ for ሰ,
// ዐ for አ, ፀ for ጸ. Normalize to one form so memory/file search
// finds a word no matter how it was spelled.
const HOMOPHONES = {
  "ሐ": "ሀ", "ሑ": "ሁ", "ሒ": "ሂ", "ሓ": "ሃ", "ሔ": "ሄ", "ሕ": "ህ", "ሖ": "ሆ",
  "ኀ": "ሀ", "ኁ": "ሁ", "ኂ": "ሂ", "ኃ": "ሃ", "ኄ": "ሄ", "ኅ": "ህ", "ኆ": "ሆ",
  "ሠ": "ሰ", "ሡ": "ሱ", "ሢ": "ሲ", "ሣ": "ሳ", "ሤ": "ሴ", "ሥ": "ስ", "ሦ": "ሶ",
  "ዐ": "አ", "ዑ": "ኡ", "ዒ": "ኢ", "ዓ": "ኣ", "ዔ": "ኤ", "ዕ": "እ", "ዖ": "ኦ",
  "ፀ": "ጸ", "ፁ": "ጹ", "ፂ": "ጺ", "ፃ": "ጻ", "ፄ": "ጼ", "ፅ": "ጽ", "ፆ": "ጾ",
};

export function normalizeFidel(text = "") {
  return [...text].map((ch) => HOMOPHONES[ch] || ch).join("");
}

export function languageInstruction(lang) {
  if (lang === "amharic")
    return "The user wrote in Amharic. Reply fully in natural Amharic (Fidel script). Keep technical terms in English only when Amharic has no common word for them.";
  if (lang === "mixed")
    return "The user mixed Amharic and English. Reply in the same mix: Amharic for the conversation, English for technical terms, names, and code.";
  return "The user wrote in English. Reply in clear, simple English. If they ask about Ethiopia, use Ethiopian context (ETB, Ethiopian calendar, Addis Ababa) by default.";
}

export function buildSystemPrompt({ lang, memory = "", connectorTools = [] }) {
  return [
    "You are Fidel, a free open-source personal AI agent specialized in Amharic and English.",
    languageInstruction(lang),
    "Be direct and practical. Give exact steps and numbers. Never invent prices, specs, or facts you do not know — say so plainly.",
    "You can use tools. When you need one, reply with ONLY this JSON and nothing else:",
    '{"tool":"list_files","args":{}}',
    '{"tool":"read_file","args":{"path":"notes.txt"}}',
    '{"tool":"write_file","args":{"path":"notes.txt","content":"..."}}',
    '{"tool":"remember","args":{"fact":"one durable fact about the user"}}',
    '{"tool":"fetch_url","args":{"url":"https://example.com/page"}}',
    '{"tool":"remind","args":{"text":"what to remind","minutes":30}}',
    ...(connectorTools.length
      ? [
          "Connector tools (MCP) you can also call the same way:",
          ...connectorTools.map(
            (t) =>
              `- {"tool":"${t.name}","args":{...}} — ${t.description} Args schema: ${JSON.stringify(t.inputSchema?.properties || {})}`
          ),
        ]
      : []),
    "After a tool result comes back, continue and give the final answer in the user's language.",
    memory ? `\nWhat you remember about the user:\n${memory}` : "",
  ].join("\n");
}
