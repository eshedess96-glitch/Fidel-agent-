// The whole web UI in one file — no build step, no CDN, works offline
// on a low-end laptop. Served by src/server.js at http://localhost:3210
export const INDEX_HTML = String.raw`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>ፊደል Fidel — Amharic AI Agent</title>
<style>
  :root{
    --bg:#0f1411; --panel:#171e19; --panel2:#1e2821; --text:#eef3ee; --muted:#9db3a4;
    --accent:#2fbf71; --accent2:#f2c14e; --border:#2a362d; --danger:#e5534b;
    --radius:16px;
  }
  @media (prefers-color-scheme: light){
    :root{--bg:#f4f7f4;--panel:#ffffff;--panel2:#eef3ee;--text:#17211a;--muted:#5c6f61;--border:#dce5dd}
  }
  *{box-sizing:border-box}
  body{margin:0;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;background:var(--bg);color:var(--text);height:100dvh;display:flex;flex-direction:column}
  header{display:flex;align-items:center;gap:12px;padding:12px 16px;border-bottom:1px solid var(--border);background:var(--panel)}
  .logo{width:40px;height:40px;border-radius:12px;background:linear-gradient(135deg,var(--accent),#157347);display:grid;place-items:center;font-size:22px;color:#fff;font-weight:700}
  header h1{font-size:17px;margin:0}
  header p{margin:0;font-size:12px;color:var(--muted)}
  .spacer{flex:1}
  .pill{font-size:12px;padding:5px 10px;border:1px solid var(--border);border-radius:999px;color:var(--muted);white-space:nowrap}
  .pill b{color:var(--accent)}
  button{font:inherit;cursor:pointer;border:1px solid var(--border);background:var(--panel2);color:var(--text);border-radius:10px;padding:8px 14px}
  button.primary{background:var(--accent);border-color:var(--accent);color:#fff;font-weight:600}
  button:disabled{opacity:.5;cursor:default}
  #chat{flex:1;overflow-y:auto;padding:20px 16px;max-width:820px;width:100%;margin:0 auto}
  .empty{text-align:center;color:var(--muted);margin-top:12vh}
  .empty .big{font-size:44px}
  .chips{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin-top:18px}
  .chip{border-radius:999px;font-size:13px}
  .msg{display:flex;margin:14px 0}
  .msg.user{justify-content:flex-end}
  .bubble{max-width:85%;padding:11px 15px;border-radius:var(--radius);line-height:1.55;white-space:pre-wrap;word-break:break-word}
  .user .bubble{background:var(--accent);color:#fff;border-bottom-right-radius:4px}
  .assistant .bubble{background:var(--panel);border:1px solid var(--border);border-bottom-left-radius:4px}
  .tool,.approval{max-width:85%;margin:8px 0;padding:10px 14px;border-radius:12px;font-size:13px;border:1px dashed var(--border);color:var(--muted)}
  .approval{border:1px solid var(--accent2);color:var(--text);background:var(--panel)}
  .approval .row{display:flex;gap:8px;margin-top:10px}
  .error{color:var(--danger)}
  form#composer{border-top:1px solid var(--border);background:var(--panel);padding:12px 16px}
  .composer-inner{max-width:820px;margin:0 auto;display:flex;gap:10px}
  textarea{flex:1;font:inherit;color:var(--text);background:var(--panel2);border:1px solid var(--border);border-radius:14px;padding:12px 14px;resize:none;max-height:140px}
  textarea:focus{outline:2px solid var(--accent)}
  dialog{border:1px solid var(--border);border-radius:18px;background:var(--panel);color:var(--text);width:min(480px,92vw);padding:22px}
  dialog::backdrop{background:rgba(0,0,0,.55)}
  dialog h2{margin:0 0 4px;font-size:18px}
  dialog p{color:var(--muted);font-size:13px}
  label{display:block;font-size:13px;margin:14px 0 5px;color:var(--muted)}
  input,select{width:100%;font:inherit;color:var(--text);background:var(--panel2);border:1px solid var(--border);border-radius:10px;padding:10px 12px}
  .hidden{display:none}
  .dialog-row{display:flex;gap:10px;justify-content:flex-end;margin-top:20px}
  a{color:var(--accent)}
  .speak{display:block;margin-top:8px;font-size:12px;padding:4px 10px;border-radius:999px}
  #phoneticToggle.active{background:var(--accent);color:#fff;border-color:var(--accent);font-weight:700}
  #micBtn.recording{background:var(--danger);color:#fff;border-color:var(--danger)}
  #inputHint{max-width:820px;margin:6px auto 0;font-size:12px;color:var(--muted);min-height:14px}
</style>
</head>
<body>
<header>
  <div class="logo">ፊ</div>
  <div>
    <h1>Fidel</h1>
    <p>Amharic + English AI agent · free &amp; open source</p>
  </div>
  <div class="spacer"></div>
  <span class="pill" id="statusPill">…</span>
  <button id="clearBtn" title="Clear conversation">Clear</button>
  <button id="connectorsBtn">🔌 Connectors</button>
  <button id="settingsBtn">⚙ Settings</button>
</header>

<main id="chat">
  <div class="empty" id="empty">
    <div class="big">ፊደል</div>
    <p>Ask in Amharic, English, or a mix of both.<br>Fidel replies in your language.</p>
    <div class="chips">
      <button class="chip">ሰላም</button>
      <button class="chip">Explain what you can do</button>
      <button class="chip">Remember that I live in Addis Ababa</button>
      <button class="chip">List my files</button>
    </div>
  </div>
</main>

<form id="composer">
  <div class="composer-inner">
    <button id="phoneticToggle" type="button" title="GeezFlow phonetic Amharic typing: type selam, get ሰላም">አ</button>
    <textarea id="input" rows="1" placeholder="Message Fidel… (Enter to send, Shift+Enter for new line)"></textarea>
    <button id="micBtn" type="button" title="Speak in Amharic or English">🎤</button>
    <button class="primary" id="sendBtn" type="submit">Send</button>
  </div>
  <div id="inputHint"></div>
</form>

<dialog id="settings">
  <h2>Settings</h2>
  <p>Your key stays on this computer only. Get a free Gemini key at
     <a href="https://aistudio.google.com" target="_blank" rel="noopener">aistudio.google.com</a> — no card needed.</p>

  <label>AI provider</label>
  <select id="provider">
    <option value="gemini">Google Gemini — best Amharic (free key)</option>
    <option value="openai">OpenRouter / OpenAI-compatible</option>
    <option value="local">Local model — Ollama, fully offline</option>
  </select>

  <div id="geminiFields">
    <label>Gemini API key <span id="geminiKeyState"></span></label>
    <input id="geminiKey" type="password" placeholder="Paste key (leave empty to keep saved key)" autocomplete="off">
    <label>Gemini model</label>
    <input id="geminiModel" type="text">
  </div>

  <div id="openaiFields" class="hidden">
    <label>API key <span id="openaiKeyState"></span></label>
    <input id="openaiKey" type="password" placeholder="Paste key (leave empty to keep saved key)" autocomplete="off">
    <label>Base URL</label>
    <input id="openaiBaseUrl" type="text">
    <label>Model</label>
    <input id="openaiModel" type="text">
  </div>

  <div id="localFields" class="hidden">
    <label>Local server URL (Ollama default)</label>
    <input id="localBaseUrl" type="text">
    <label>Local model name</label>
    <input id="localModel" type="text">
  </div>

  <div class="dialog-row">
    <button id="closeSettings" type="button">Cancel</button>
    <button id="saveSettings" type="button" class="primary">Save</button>
  </div>
</dialog>

<dialog id="connectors">
  <h2>Connectors (MCP)</h2>
  <p>Each connector is an MCP server Fidel can use as tools. Add more in
     <b>mcp.json</b> (see mcp.example.json) — filesystem, GitHub, fetch and
     hundreds of community servers work without code changes. Connector
     calls ask your approval first, unless you mark a tool autoApprove.</p>
  <div id="connectorList">Loading…</div>
  <div class="dialog-row">
    <button id="reloadConnectors" type="button">Reload</button>
    <button id="closeConnectors" type="button" class="primary">Close</button>
  </div>
</dialog>

<script>
const chatEl = document.getElementById('chat');
const inputEl = document.getElementById('input');
const sendBtn = document.getElementById('sendBtn');
let busy = false;

function scrollDown(){ chatEl.scrollTop = chatEl.scrollHeight; }
function hideEmpty(){ document.getElementById('empty')?.remove(); }

function addBubble(role, text){
  hideEmpty();
  const wrap = document.createElement('div');
  wrap.className = 'msg ' + role;
  const bubble = document.createElement('div');
  bubble.className = 'bubble';
  bubble.appendChild(document.createTextNode(text || ''));
  if (role === 'assistant') {
    const speak = document.createElement('button');
    speak.className = 'speak';
    speak.textContent = '🔊 Listen';
    speak.onclick = function(){ speakText(bubble.textContent); };
    bubble.appendChild(speak);
  }
  wrap.appendChild(bubble);
  chatEl.appendChild(wrap);
  scrollDown();
  return bubble;
}
function addNote(text, cls){
  hideEmpty();
  const el = document.createElement('div');
  el.className = cls || 'tool';
  el.textContent = text;
  chatEl.appendChild(el);
  scrollDown();
  return el;
}

async function refreshStatus(){
  const s = await (await fetch('/api/status')).json();
  const ready = s.mock || s.provider === 'local' ||
    (s.provider === 'gemini' && s.hasGeminiKey) ||
    (s.provider === 'openai' && s.hasOpenAiKey);
  document.getElementById('statusPill').innerHTML =
    (s.mock ? 'demo mode' : s.provider) + ' · ' + (ready ? '<b>ready</b>' : 'add a key in Settings');
  return s;
}

async function loadHistory(){
  const data = await (await fetch('/api/history')).json();
  for (const m of data.messages) addBubble(m.role, m.content);
}

async function send(message){
  if (busy || !message.trim()) return;
  busy = true; sendBtn.disabled = true;
  addBubble('user', message);
  const bubble = addBubble('assistant', '…');
  let gotToken = false;

  try {
    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({ message })
    });
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) break;
      buffer += decoder.decode(chunk.value, { stream: true });
      const blocks = buffer.split('\n\n');
      buffer = blocks.pop();
      for (const block of blocks) {
        const eventMatch = block.match(/^event: (.+)$/m);
        const dataMatch = block.match(/^data: (.+)$/m);
        if (!eventMatch || !dataMatch) continue;
        const event = eventMatch[1];
        const data = JSON.parse(dataMatch[1]);
        if (event === 'token') {
          if (!gotToken) { bubble.firstChild.textContent = ''; gotToken = true; }
          bubble.firstChild.textContent += data.text;
          scrollDown();
        } else if (event === 'tool') {
          addNote('🔧 Using tool: ' + data.tool);
        } else if (event === 'approval') {
          const card = addNote('⚠ Fidel asks: ' + data.question, 'approval');
          const row = document.createElement('div');
          row.className = 'row';
          [['Approve', true, 'primary'], ['Decline', false, '']].forEach(function(item){
            const b = document.createElement('button');
            b.textContent = item[0]; b.className = item[2];
            b.onclick = async function(){
              await fetch('/api/approve', { method:'POST', headers:{'Content-Type':'application/json'},
                body: JSON.stringify({ id: data.id, approved: item[1] }) });
              card.textContent = (item[1] ? '✅ Approved: ' : '🚫 Declined: ') + data.question;
            };
            row.appendChild(b);
          });
          card.appendChild(row);
          scrollDown();
        } else if (event === 'done') {
          if (!gotToken) bubble.firstChild.textContent = data.reply;
        } else if (event === 'error') {
          bubble.innerHTML = '';
          const span = document.createElement('span');
          span.className = 'error';
          span.textContent = '❌ ' + data.message;
          bubble.appendChild(span);
        }
      }
    }
  } catch (e) {
    bubble.firstChild.textContent = '❌ Connection problem: ' + e.message;
  }
  busy = false; sendBtn.disabled = false;
  inputEl.focus();
}

document.getElementById('composer').addEventListener('submit', function(e){
  e.preventDefault();
  const text = inputEl.value;
  inputEl.value = '';
  send(text);
});
inputEl.addEventListener('keydown', function(e){
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    document.getElementById('composer').requestSubmit();
  }
});
document.querySelectorAll('.chip').forEach(function(c){
  c.addEventListener('click', function(){ send(c.textContent); });
});

document.getElementById('clearBtn').addEventListener('click', async function(){
  if (!confirm('Clear the whole conversation history?')) return;
  await fetch('/api/clear', { method: 'POST' });
  location.reload();
});

const dialog = document.getElementById('settings');
const providerEl = document.getElementById('provider');
function syncProviderFields(){
  document.getElementById('geminiFields').classList.toggle('hidden', providerEl.value !== 'gemini');
  document.getElementById('openaiFields').classList.toggle('hidden', providerEl.value !== 'openai');
  document.getElementById('localFields').classList.toggle('hidden', providerEl.value !== 'local');
}
providerEl.addEventListener('change', syncProviderFields);

document.getElementById('settingsBtn').addEventListener('click', async function(){
  const s = await refreshStatus();
  providerEl.value = s.provider;
  document.getElementById('geminiModel').value = s.geminiModel;
  document.getElementById('openaiModel').value = s.openAiModel;
  document.getElementById('openaiBaseUrl').value = s.openAiBaseUrl;
  document.getElementById('localBaseUrl').value = s.localBaseUrl;
  document.getElementById('localModel').value = s.localModel;
  document.getElementById('geminiKeyState').textContent = s.hasGeminiKey ? '(saved ✓)' : '(none saved)';
  document.getElementById('openaiKeyState').textContent = s.hasOpenAiKey ? '(saved ✓)' : '(none saved)';
  syncProviderFields();
  dialog.showModal();
});
document.getElementById('closeSettings').addEventListener('click', function(){ dialog.close(); });
document.getElementById('saveSettings').addEventListener('click', async function(){
  await fetch('/api/settings', {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({
      PROVIDER: providerEl.value,
      GEMINI_API_KEY: document.getElementById('geminiKey').value,
      GEMINI_MODEL: document.getElementById('geminiModel').value,
      OPENAI_API_KEY: document.getElementById('openaiKey').value,
      OPENAI_BASE_URL: document.getElementById('openaiBaseUrl').value,
      OPENAI_MODEL: document.getElementById('openaiModel').value,
      LOCAL_BASE_URL: document.getElementById('localBaseUrl').value,
      LOCAL_MODEL: document.getElementById('localModel').value
    })
  });
  document.getElementById('geminiKey').value = '';
  document.getElementById('openaiKey').value = '';
  dialog.close();
  refreshStatus();
  addNote('⚙ Settings saved on this computer.');
});

const connectorsDialog = document.getElementById('connectors');
async function showConnectors(){
  const list = document.getElementById('connectorList');
  list.textContent = 'Loading…';
  const data = await (await fetch('/api/connectors')).json();
  list.innerHTML = '';
  if (!data.servers.length) list.textContent = 'No connectors configured.';
  for (const s of data.servers) {
    const div = document.createElement('div');
    div.className = 'tool';
    div.textContent = (s.ok ? '✅ ' : '❌ ') + s.name +
      (s.ok ? ' — tools: ' + s.tools.join(', ') : ' — ' + s.error);
    list.appendChild(div);
  }
}
document.getElementById('connectorsBtn').addEventListener('click', function(){
  connectorsDialog.showModal();
  showConnectors();
});
document.getElementById('closeConnectors').addEventListener('click', function(){ connectorsDialog.close(); });
document.getElementById('reloadConnectors').addEventListener('click', async function(){
  await fetch('/api/connectors/reload', { method: 'POST' });
  showConnectors();
});

async function checkReminders(){
  try {
    const data = await (await fetch('/api/reminders/due')).json();
    for (const r of data.due) addNote('⏰ Reminder: ' + r.text, 'approval');
  } catch (e) {}
}
setInterval(checkReminders, 30000);
checkReminders();

// ---- Voice: text-to-speech ----
function speakText(text){
  const clean = text.replace(/🔊 Listen/g, '').trim();
  if (!clean || !window.speechSynthesis) return;
  speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(clean);
  const isAmharic = /[\u1200-\u137F]/.test(clean);
  utter.lang = isAmharic ? 'am-ET' : 'en-US';
  const voice = speechSynthesis.getVoices().find(function(v){
    return v.lang && v.lang.toLowerCase().startsWith(isAmharic ? 'am' : 'en');
  });
  if (voice) utter.voice = voice;
  else if (isAmharic) addNote('ℹ No Amharic voice installed on this device — using the default voice. Install an Amharic TTS voice in your system settings for proper pronunciation.');
  speechSynthesis.speak(utter);
}

// ---- Voice: speech-to-text ----
// 1st choice: browser speech recognition (am-ET). Fallback: record and
// send to Gemini transcription on the local server.
const micBtn = document.getElementById('micBtn');
const hintEl = document.getElementById('inputHint');
let recorder = null;
micBtn.addEventListener('click', async function(){
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (SR && !recorder) {
    const rec = new SR();
    rec.lang = 'am-ET';
    rec.interimResults = true;
    micBtn.classList.add('recording');
    hintEl.textContent = '🎤 Listening… speak Amharic or English.';
    rec.onresult = function(e){
      let text = '';
      for (const r of e.results) text += r[0].transcript;
      inputEl.value = text;
    };
    rec.onerror = function(e){
      hintEl.textContent = 'Voice error: ' + e.error + '. Try again, or type instead.';
    };
    rec.onend = function(){
      micBtn.classList.remove('recording');
      hintEl.textContent = inputEl.value ? 'Check the text, then Send.' : '';
      inputEl.focus();
    };
    rec.start();
    return;
  }
  // MediaRecorder -> Gemini fallback
  if (recorder) { recorder.stop(); return; }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const chunks = [];
    recorder = new MediaRecorder(stream);
    recorder.ondataavailable = function(e){ chunks.push(e.data); };
    recorder.onstop = async function(){
      stream.getTracks().forEach(function(t){ t.stop(); });
      micBtn.classList.remove('recording');
      hintEl.textContent = 'Transcribing with Gemini…';
      const blob = new Blob(chunks, { type: recorder.mimeType });
      recorder = null;
      const base64 = await new Promise(function(resolve){
        const reader = new FileReader();
        reader.onload = function(){ resolve(reader.result.split(',')[1]); };
        reader.readAsDataURL(blob);
      });
      const res = await fetch('/api/transcribe', {
        method: 'POST', headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({ audioBase64: base64, mimeType: blob.type })
      });
      const data = await res.json();
      if (data.text) {
        inputEl.value = data.text;
        hintEl.textContent = 'Check the text, then Send.';
      } else {
        hintEl.textContent = '❌ ' + (data.error || 'Transcription failed');
      }
      inputEl.focus();
    };
    recorder.start();
    micBtn.classList.add('recording');
    hintEl.textContent = '🎤 Recording… tap 🎤 again to stop.';
  } catch (e) {
    hintEl.textContent = 'Microphone blocked: ' + e.message;
  }
});

refreshStatus();
loadHistory();
inputEl.focus();
</script>
<script type="module">
import { attachPhoneticInput } from '/geezflow.js';
const inputEl = document.getElementById('input');
const toggle = document.getElementById('phoneticToggle');
const hint = document.getElementById('inputHint');
const phonetic = attachPhoneticInput(inputEl, {
  onBuffer: function(raw){
    if (phonetic.isEnabled())
      hint.textContent = raw ? 'GeezFlow: ' + raw : 'GeezFlow on — type Latin, get Fidel. Example: selam → ሰላም, edis → አዲስ, emarNa → አማርኛ';
  }
});
toggle.addEventListener('click', function(){
  const on = !phonetic.isEnabled();
  phonetic.setEnabled(on);
  toggle.classList.toggle('active', on);
  hint.textContent = on
    ? 'GeezFlow on — type Latin, get Fidel. Example: selam → ሰላም, edis → አዲስ, emarNa → አማርኛ'
    : '';
  inputEl.focus();
});
document.getElementById('composer').addEventListener('submit', function(){ phonetic.reset(); });
</script>
</body>
</html>
`;
