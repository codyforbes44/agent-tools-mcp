// Local models run in Ollama on the owner's own computer. The browser talks to it directly on loopback;
// nothing here goes through the Hub's server code and nothing is stored.
export const OLLAMA_BASE = "http://127.0.0.1:11434";
export const HUB_ORIGIN = "https://tah.3bi.io";
export const LOCAL_CHAT_MAX_TURNS = 20;
export const LOCAL_CHAT_MAX_CHARS = 24_000;

export type LocalModel = {
  name: string;
  size: number;
  family: string;
  parameterSize: string;
  quantization: string;
  modifiedAt: string | null;
  /** False for embedding-only models, which cannot hold a conversation. */
  chat: boolean;
};
/** `sources` names the knowledge documents a reply was given; it is shown, never sent to the model. */
export type LocalChatMessage = { role: "user" | "assistant"; content: string; sources?: string[] };

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const str = (v: unknown) => (typeof v === "string" ? v : "");

/** Reads Ollama's /api/tags answer, ignoring anything malformed. Sorted by name. */
export function parseOllamaTags(json: unknown): LocalModel[] {
  if (!isRecord(json) || !Array.isArray(json["models"])) return [];
  const out: LocalModel[] = [];
  for (const m of json["models"]) {
    if (!isRecord(m)) continue;
    const name = str(m["name"]) || str(m["model"]);
    if (!name) continue;
    const d = isRecord(m["details"]) ? m["details"] : {};
    const family = str(d["family"]);
    const size = typeof m["size"] === "number" && m["size"] >= 0 ? m["size"] : 0;
    out.push({
      name, size, family,
      parameterSize: str(d["parameter_size"]),
      quantization: str(d["quantization_level"]),
      modifiedAt: str(m["modified_at"]) || null,
      chat: !/embed|bert/i.test(`${name} ${family}`),
    });
  }
  return out.sort((a, b) => a.name.localeCompare(b.name));
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "—";
  const units = ["B", "KB", "MB", "GB", "TB"];
  let v = bytes, i = 0;
  while (v >= 1000 && i < units.length - 1) { v /= 1000; i++; }
  return `${v >= 10 || i === 0 ? Math.round(v) : v.toFixed(1)} ${units[i] ?? "B"}`;
}

/** Keeps the newest turns that fit the limits, so a small local model is never sent an endless history. */
export function trimHistory(messages: readonly LocalChatMessage[], maxTurns = LOCAL_CHAT_MAX_TURNS, maxChars = LOCAL_CHAT_MAX_CHARS): LocalChatMessage[] {
  const kept: LocalChatMessage[] = [];
  let chars = 0;
  for (let i = messages.length - 1; i >= 0 && kept.length < maxTurns; i--) {
    const m = messages[i];
    if (!m || !m.content.trim()) continue;
    if (kept.length > 0 && chars + m.content.length > maxChars) break;
    chars += m.content.length;
    kept.unshift(m);
  }
  while (kept[0]?.role === "assistant") kept.shift();
  return kept;
}

/** One line of Ollama's streamed /api/chat answer. */
export function parseChatChunk(line: string): { content: string; done: boolean; error: string | null } {
  const empty = { content: "", done: false, error: null };
  if (!line.trim()) return empty;
  let j: unknown;
  try { j = JSON.parse(line); } catch { return empty; }
  if (!isRecord(j)) return empty;
  if (typeof j["error"] === "string") return { content: "", done: true, error: j["error"] };
  const msg = isRecord(j["message"]) ? j["message"] : {};
  return { content: str(msg["content"]), done: j["done"] === true, error: null };
}

/** The one-time PowerShell command that lets this site talk to Ollama. */
export function originsCommand(origin: string): string {
  const list = origin && origin !== HUB_ORIGIN && origin.startsWith("https://") ? `${HUB_ORIGIN},${origin}` : HUB_ORIGIN;
  return `setx OLLAMA_ORIGINS "${list}"`;
}

export function ollamaErrorHint(status: number | null): string {
  if (status === null) return "Couldn't reach Ollama on this computer. It may not be running, or it isn't set up to accept requests from the Hub yet.";
  if (status === 403) return "Ollama refused the Hub. Run the one-time setup below, then restart Ollama.";
  if (status === 404) return "Ollama doesn't have that model any more. Refresh the list.";
  return `Ollama answered with an error (${status}). Try again.`;
}
