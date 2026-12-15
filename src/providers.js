// Model providers. The user brings their own key (BYOK) or runs a local
// model — the app itself is free and you never pay for anyone's usage.
//
//   PROVIDER=gemini   GEMINI_API_KEY=...        (best Amharic, free tier)
//   PROVIDER=local    LOCAL_BASE_URL=http://localhost:11434/v1  (Ollama etc.)
//   PROVIDER=openai   OPENAI_BASE_URL=... OPENAI_API_KEY=...    (OpenRouter etc.)

function mockReply(messages) {
  const last = messages[messages.length - 1]?.content || "";
  if (last.startsWith("Tool result:"))
    return last.replace("Tool result:\n", "") + " (mock reply — connect a real key to go live)";
  if (/ethiopian date/i.test(last))
    return JSON.stringify({ tool: "demo__ethiopian_date", args: {} });
  if (/remind me in (\d+) minutes? to (.+)/i.test(last)) {
    const m = last.match(/remind me in (\d+) minutes? to (.+)/i);
    return JSON.stringify({ tool: "remind", args: { minutes: Number(m[1]), text: m[2] } });
  }
  if (/remember that/i.test(last))
    return JSON.stringify({ tool: "remember", args: { fact: last.replace(/.*remember that/i, "").trim() } });
  return /[\u1200-\u137F]/.test(last)
    ? "ሰላም! እኔ ፊደል ነኝ፣ የአማርኛ AI ወኪልዎ። (mock reply — connect a real key to go live)"
    : "Hello! I am Fidel, your Amharic-first AI agent. (mock reply — connect a real key to go live)";
}

export async function chat({ system, messages }) {
  if (process.env.FIDEL_MOCK === "1") return mockReply(messages);

  const provider = (process.env.PROVIDER || "gemini").toLowerCase();
  if (provider === "gemini") return geminiChat(system, messages);
  return openAiCompatibleChat(system, messages, provider);
}

async function geminiChat(system, messages) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error("GEMINI_API_KEY is missing. Get a free key at aistudio.google.com and put it in .env");
  const model = process.env.GEMINI_MODEL || "gemini-flash-latest";
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: messages.map((m) => ({
          role: m.role === "assistant" ? "model" : "user",
          parts: [{ text: m.content }],
        })),
      }),
    }
  );
  const data = await res.json();
  if (!res.ok) throw new Error(`Gemini error ${res.status}: ${data?.error?.message || "unknown"}`);
  return data.candidates?.[0]?.content?.parts?.map((p) => p.text).join("") || "";
}

async function openAiCompatibleChat(system, messages, provider) {
  const base =
    provider === "local"
      ? process.env.LOCAL_BASE_URL || "http://localhost:11434/v1"
      : process.env.OPENAI_BASE_URL || "https://openrouter.ai/api/v1";
  const key = provider === "local" ? "local" : process.env.OPENAI_API_KEY;
  if (!key) throw new Error("OPENAI_API_KEY is missing (needed for OpenRouter/OpenAI-compatible providers).");
  const model =
    provider === "local"
      ? process.env.LOCAL_MODEL || "qwen2.5:3b"
      : process.env.OPENAI_MODEL || "openrouter/free";
  const res = await fetch(`${base}/chat/completions`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
    body: JSON.stringify({
      model,
      messages: [{ role: "system", content: system }, ...messages],
    }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(`Provider error ${res.status}: ${data?.error?.message || "unknown"}`);
  return data.choices?.[0]?.message?.content || "";
}

// Streaming version: yields text pieces as the model produces them.
export async function* chatStream({ system, messages }) {
  if (process.env.FIDEL_MOCK === "1") {
    for (const word of mockReply(messages).split(/(?<=\s)/)) {
      yield word;
      await new Promise((r) => setTimeout(r, 15));
    }
    return;
  }
  const provider = (process.env.PROVIDER || "gemini").toLowerCase();
  if (provider === "gemini") yield* geminiStream(system, messages);
  else yield* openAiStream(system, messages, provider);
}

async function* sseLines(res) {
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop();
    for (const line of lines) {
      const trimmed = line.trim();
      if (trimmed.startsWith("data:")) yield trimmed.slice(5).trim();
    }
  }
}

async function* geminiStream(system, messages) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error("No Gemini key saved yet. Open Settings and paste your free key from aistudio.google.com.");
  const model = process.env.GEMINI_MODEL || "gemini-flash-latest";
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:streamGenerateContent?alt=sse`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: messages.map((m) => ({
          role: m.role === "assistant" ? "model" : "user",
          parts: [{ text: m.content }],
        })),
      }),
    }
  );
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(`Gemini error ${res.status}: ${data?.error?.message || "unknown"}`);
  }
  for await (const data of sseLines(res)) {
    try {
      const json = JSON.parse(data);
      const text = json.candidates?.[0]?.content?.parts?.map((p) => p.text || "").join("");
      if (text) yield text;
    } catch { /* keep-alive line */ }
  }
}

async function* openAiStream(system, messages, provider) {
  const base =
    provider === "local"
      ? process.env.LOCAL_BASE_URL || "http://localhost:11434/v1"
      : process.env.OPENAI_BASE_URL || "https://openrouter.ai/api/v1";
  const key = provider === "local" ? "local" : process.env.OPENAI_API_KEY;
  if (!key) throw new Error("No API key saved yet. Open Settings and paste your key.");
  const model =
    provider === "local"
      ? process.env.LOCAL_MODEL || "qwen2.5:3b"
      : process.env.OPENAI_MODEL || "openrouter/free";
  const res = await fetch(`${base}/chat/completions`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
    body: JSON.stringify({
      model,
      stream: true,
      messages: [{ role: "system", content: system }, ...messages],
    }),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(`Provider error ${res.status}: ${data?.error?.message || "unknown"}`);
  }
  for await (const data of sseLines(res)) {
    if (data === "[DONE]") break;
    try {
      const text = JSON.parse(data).choices?.[0]?.delta?.content;
      if (text) yield text;
    } catch { /* keep-alive line */ }
  }
}

// Amharic/English voice transcription via Gemini (audio in, text out).
// Used when the browser has no built-in speech recognition.
export async function transcribeAudio({ audioBase64, mimeType }) {
  if (process.env.FIDEL_MOCK === "1") return "ሰላም (mock transcription)";
  const key = process.env.GEMINI_API_KEY;
  if (!key)
    throw new Error("Voice transcription needs a Gemini key. Open Settings and paste your free key.");
  const model = process.env.GEMINI_MODEL || "gemini-flash-latest";
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        contents: [
          {
            role: "user",
            parts: [
              {
                text: "Transcribe this audio exactly as spoken. The speaker may use Amharic, English, or a mix. Write Amharic in Fidel script. Output only the transcription, nothing else.",
              },
              { inlineData: { mimeType: mimeType || "audio/webm", data: audioBase64 } },
            ],
          },
        ],
      }),
    }
  );
  const data = await res.json();
  if (!res.ok) throw new Error(`Gemini error ${res.status}: ${data?.error?.message || "unknown"}`);
  return data.candidates?.[0]?.content?.parts?.map((p) => p.text).join("").trim() || "";
}
