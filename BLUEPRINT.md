# Fidel Agent — build blueprint

## The honest secret

You do **not** train your own AI model. That costs millions and a small
self-trained model would speak worse Amharic than Gemini's free tier.
"Specialized in Amharic" = a smart layer **around** a strong model:

1. **Language detection** — Amharic / English / mixed, reply in kind.
2. **Fidel normalization** — ሀ/ሐ/ኀ, ሰ/ሠ, አ/ዐ, ጸ/ፀ treated as one letter
   for search, memory, and file finding.
3. **Ethiopian context** — ETB, Ethiopian calendar, local names/places,
   phone-first users, low-end laptops.
4. **GeezFlow input** — phonetic Amharic typing (your existing project)
   so people without an Amharic keyboard can still write Fidel.
5. **Amharic voice later** — ASR/TTS models you already researched
   (wav2vec2 Amharic etc.), checked for license before shipping.
6. **Amharic test set** — 100 real Amharic prompts you score every model
   against. This is your proof of specialization, and your marketing.

## Architecture (like Muse / Nod, but open)

```
User (CLI → web UI → desktop → Android)
        │
Agent core: plan → tool call → observe → answer (max steps, approval gates)
        │
 ┌──────┼───────────────┬──────────────────┐
Model providers    Built-in tools     Connectors (MCP)
Gemini (Amharic)   files, memory,     Gmail, Telegram, GitHub,
OpenRouter free    shell*, web,       Drive, browser, Calendar…
Ollama local       reminders/cron     = hundreds, for free
```

Key decisions:
- **BYOK (bring your own key)** — users paste their own free Gemini key or
  run a local model. Your server cost stays $0 forever. This is how Nod
  and other open agents survive.
- **MCP for connectors** — do not hand-build 50 connectors. Support the
  Model Context Protocol once, and every existing MCP server (filesystem,
  GitHub, Gmail, Telegram…) becomes a Fidel connector.
- **Local-first memory** — plain files (`memory.md`) + SQLite on the user's
  machine. No account, no cloud, works offline with a local model.
- **Approval gates** — sending, posting, deleting, spending always ask
  first. This is the trust feature that makes an agent safe for normal people.
- **Lightweight** — Node.js core, zero/low dependencies, later a Tauri
  desktop shell (much lighter than Electron on an EliteBook 840 G3).

## Local models — honest limits

On an 840 G3, a small local model (3B class) is slow and its Amharic is
weak. Position it correctly: **Gemini free key = main brain (Amharic),
local model = offline/privacy fallback (English, code, simple tasks).**
Never promise local Amharic quality you have not measured with your test set.

## Phases

- **Phase 1 (this starter)**: CLI chat, Gemini/OpenRouter/local providers,
  Amharic layer, memory, file tools with approval. ✅ built
- **Phase 2 (built)**: local web UI at http://localhost:3210, streaming
  replies, conversation history in SQLite (JSON fallback), settings screen
  for API keys, approval cards in the browser. ✅ built
- **Phase 3 (built)**: zero-dependency MCP client (stdio JSON-RPC), demo
  Ethiopian connector, mcp.example.json for filesystem/GitHub/fetch,
  approval-gated connector calls, connectors panel in the UI, built-in
  web fetch + reminders. ✅ built
- **Phase 4 (built)**: GeezFlow phonetic input in the web UI, voice in
  (browser am-ET recognition + Gemini transcription fallback), voice out
  (browser TTS), Ethiopian calendar tools (Phase 3 demo connector),
  30-prompt Amharic test seed + eval runner. Scores publish after a real
  key run and native-speaker scoring. ✅ built
- **Phase 5 (built)**: Windows desktop packaging — START-FIDEL.bat launcher,
  portable zip bundling Node (build-windows.ps1), per-user Inno Setup
  installer (no admin, data kept on uninstall), app icon, GitHub Actions
  release workflow building both on a Windows runner. Tauri/Android shell
  deferred (needs Rust + WebView2, still needs Node sidecar). Not yet run
  on real Windows — first run there is the test. ✅ built

## Publishing checklist

1. GitHub repo (public), Apache-2.0 LICENSE, `.env` in `.gitignore` — keys
   never committed, ever.
2. README: screenshot/GIF, 3-step install, "free Gemini key" guide.
3. Issues + roadmap public; invite Ethiopian developers to add connectors.
4. Name check before launch: "Fidel" is a working name — verify no clash
   you care about, or fold it under the GeezFlow brand.
