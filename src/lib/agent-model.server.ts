import { MODEL_PROVIDERS, type ModelProvider } from "./agent-model-rules";
import { xaiSystemPrompt, xaiText, type XaiTurn } from "./xai-model-rules";

/** Server-only: decrypts the vault key for one call. The key is never returned, logged or sent to the browser. */
export async function askAgentModel(input: { provider: ModelProvider; model: string; ciphertext: string; agentName: string; turns: XaiTurn[] }) {
  const { decryptSecret } = await import("./crypto.server");
  const key = (await decryptSecret(input.ciphertext)).trim();
  const res = await fetch(MODEL_PROVIDERS[input.provider].url, {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ model: input.model, messages: [{ role: "system", content: xaiSystemPrompt(input.agentName) }, ...input.turns], stream: false }),
    signal: AbortSignal.timeout(60_000),
  });
  if (!res.ok) throw new Error(`${MODEL_PROVIDERS[input.provider].label} returned HTTP ${res.status}`);
  const text = xaiText(await res.json());
  if (!text) throw new Error(`${MODEL_PROVIDERS[input.provider].label} returned no text`);
  return text.slice(0, 20_000);
}
