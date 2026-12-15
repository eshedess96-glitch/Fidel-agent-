// Agent core shared by the CLI and the web UI:
// plan -> tool call -> observe -> answer, with approval gates.
import { detectLanguage, buildSystemPrompt } from "./amharic.js";
import { chatStream } from "./providers.js";
import { runTool, loadMemory } from "./tools.js";
import { connectorTools, callConnectorTool } from "./mcp.js";

export async function askAgent(history, userText, { onToken, onTool, approve } = {}) {
  const lang = detectLanguage(userText);
  const tools = await connectorTools().catch(() => []);
  const system = buildSystemPrompt({ lang, memory: await loadMemory(), connectorTools: tools });
  const messages = [...history, { role: "user", content: userText }];

  for (let step = 0; step < 5; step++) {
    let reply = "";
    let streaming = false;
    for await (const piece of chatStream({ system, messages })) {
      reply += piece;
      // Hold back a possible tool-call JSON so users never see raw JSON.
      // Once the reply clearly is normal text, stream it live.
      if (!streaming && reply.trim() && !reply.trimStart().startsWith("{")) {
        streaming = true;
        onToken?.(reply);
      } else if (streaming) {
        onToken?.(piece);
      }
    }

    const toolMatch = reply.trim().match(/^\{.*"tool"\s*:.*\}$/s);
    if (!toolMatch) return reply;

    let parsed;
    try {
      parsed = JSON.parse(toolMatch[0]);
    } catch {
      return reply;
    }
    onTool?.(parsed.tool, parsed.args || {});
    const approveFn = approve || (async () => false);
    const result = parsed.tool.includes("__")
      ? await callConnectorTool(parsed.tool, parsed.args || {}, approveFn)
      : await runTool(parsed.tool, parsed.args || {}, approveFn);
    messages.push({ role: "assistant", content: reply });
    messages.push({ role: "user", content: `Tool result:\n${result}` });
  }
  return "Stopped after 5 tool steps.";
}
