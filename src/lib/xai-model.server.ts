import { XAI_MODEL, xaiSystemPrompt, xaiText, type XaiTurn } from "./xai-model-rules";

/** Server-only: the key never reaches agents or the browser. */
export async function askXaiModel(agentName: string, turns: XaiTurn[]) {
  const key = process.env["XAI_API_KEY"];
  if (!key) throw new Error("XAI_API_KEY is not set");
  const res = await fetch("https://api.x.ai/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ model: XAI_MODEL, messages: [{ role: "system", content: xaiSystemPrompt(agentName) }, ...turns], stream: false }),
    signal: AbortSignal.timeout(60_000),
  });
  if (!res.ok) throw new Error(`xAI returned HTTP ${res.status}`);
  const text = xaiText(await res.json());
  if (!text) throw new Error("xAI returned no text");
  return text.slice(0, 20_000);
}
