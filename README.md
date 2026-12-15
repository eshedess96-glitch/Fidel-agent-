# ፊደል Fidel — Amharic-first open-source AI agent

A free, open-source personal AI agent specialized in **Amharic and English**,
in the spirit of Muse / Nod — but open, local, and yours.

- **Bring your own key**: free Google Gemini key (best Amharic), OpenRouter
  free models, or a fully offline local model via Ollama. The app costs $0
  and nobody pays for anyone else's usage.
- **Amharic layer built in**: detects Amharic / English / mixed messages and
  replies in the same language, normalizes homophone Fidel spellings
  (ሠላም = ሰላም, ፀሎት = ጸሎት) for search and memory, Ethiopian context by default.
- **Agent, not just chat**: tool loop (files + memory today), user approval
  before any write, everything sandboxed in a local `fidel-data/` folder.
- **MCP connectors built in**: Fidel is a Model Context Protocol client.
  A demo connector (Ethiopian calendar date, Addis Ababa + Ethiopian clock
  time, Fidel normalization) works out of the box. Add filesystem, GitHub,
  fetch, Gmail, Telegram or any of hundreds of MCP servers by editing
  `mcp.json` (see `mcp.example.json`) — no code changes. Connector calls
  ask your approval first unless you mark a tool `autoApprove`.
- **GeezFlow phonetic typing**: tap the አ button and type Amharic on a
  Latin keyboard — `selam` → ሰላም, `edis` → አዲስ, `emarNa` → አማርኛ.
  Vowels: e=1st, u=2nd, i=3rd, a=4th, ie=5th, bare=6th, o=7th, ua=labialized.
  Capitals are the other families (H=ሐ, S=ሠ, T=ጠ, N=ኘ...), digraphs
  sh/ch/zh/ny/ts, backtick for ዐ.
- **Voice**: 🎤 speaks Amharic/English (browser recognition am-ET first,
  Gemini transcription fallback), 🔊 Listen reads replies aloud (needs an
  Amharic TTS voice installed on the device for proper pronunciation).
- **Amharic test set**: `test/amharic-prompts.json` (30 seed prompts) +
  `node scripts/eval.js` to score any model. Expand to 100 with native
  correction before publishing scores.
- **Web + reminders**: built-in `fetch_url` reads public web pages (local
  addresses blocked), and `remind` sets reminders that pop up in the chat.

## Windows desktop (Phase 5)

Double-click **START-FIDEL.bat** — that's the only file to click. It finds
the bundled Node runtime (portable build) or your installed Node, starts
Fidel, and opens your browser. Portable zip and a per-user installer .exe
(no admin needed) are built by `installer/build-windows.ps1` +
`installer/Fidel.iss`, or automatically by the GitHub Actions release
workflow. See `installer/README.md`.

## Run it from source (Node.js 18+, zero dependencies)

Start the web chat UI, then open http://localhost:3210 and paste your
free Gemini key in **Settings** (get one at aistudio.google.com — no card).
The key is saved only on your computer and never shown back in the browser.

```bash
node src/server.js
```

Features: streaming replies, conversation history saved locally (SQLite,
JSON fallback on old Node), settings screen for Gemini / OpenRouter /
local Ollama, approval cards before the agent writes or remembers anything,
dark/light mode, phone-friendly layout. No build step, no CDN — the whole
UI works offline on a low-end laptop.

Prefer the terminal? The CLI still works:

One question, or check the Amharic layer offline:

```bash
node src/index.js --ask "ሰላም፣ እንዴት ነህ?"
node src/index.js --self-test
```

No key yet? `FIDEL_MOCK=1 node src/index.js --ask "ሰላም"` shows the flow.

## License

Apache-2.0 — free for everyone, forever.
