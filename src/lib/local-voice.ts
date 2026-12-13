// Voice input for Local models: the browser records, and a small helper program on the owner's own
// computer (public/local-whisper-helper.py, faster-whisper) turns it into text. Browser-to-loopback only;
// audio and text never pass through the Hub's server code and are never stored or logged.
import { HUB_ORIGIN } from "./local-models";

export const WHISPER_BASE = "http://127.0.0.1:8765";
export const HELPER_FILE = "local-whisper-helper.py";
export const MAX_RECORD_SECONDS = 120;

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

/** Reads the helper's /health answer. */
export function parseHealth(json: unknown): { ok: boolean; model: string } {
  if (!isRecord(json) || json["ok"] !== true) return { ok: false, model: "" };
  return { ok: true, model: typeof json["model"] === "string" ? json["model"] : "" };
}

/** Reads the helper's /transcribe answer; text is trimmed and empty when nothing was heard. */
export function parseTranscript(json: unknown): { text: string; error: string | null } {
  if (!isRecord(json)) return { text: "", error: "The helper sent an answer the page couldn't read." };
  if (typeof json["error"] === "string" && json["error"]) return { text: "", error: json["error"] };
  return { text: typeof json["text"] === "string" ? json["text"].trim() : "", error: null };
}

export type VoiceProblem = "mic-blocked" | "no-mic" | "unsupported" | "helper-down" | "nothing-heard" | "too-large";

export function voiceErrorHint(problem: VoiceProblem): string {
  switch (problem) {
    case "mic-blocked": return "The microphone is blocked for this site. Allow it from the icon in the address bar, then try again.";
    case "no-mic": return "No microphone was found on this computer.";
    case "unsupported": return "This browser can't record audio. Use Chrome or Edge.";
    case "helper-down": return "Couldn't reach the voice helper on this computer. Make sure its window is still open, then press Refresh.";
    case "nothing-heard": return "Didn't catch anything. Try again a little closer to the microphone.";
    case "too-large": return "That recording was too long. Keep it under two minutes.";
  }
}

/** Maps a getUserMedia failure to a message. */
export function micProblem(errorName: string): VoiceProblem {
  if (errorName === "NotAllowedError" || errorName === "SecurityError") return "mic-blocked";
  if (errorName === "NotFoundError" || errorName === "OverconstrainedError") return "no-mic";
  return "unsupported";
}

/** Adds spoken text to whatever is already typed. */
export function appendSpoken(draft: string, spoken: string): string {
  const text = spoken.trim();
  if (!text) return draft;
  if (!draft.trim()) return text;
  return `${draft.replace(/\s+$/, "")} ${text}`;
}

export function formatElapsed(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/** The PowerShell command that starts the helper; other https sites (never the live Hub) are passed as an extra allowed origin. */
export function helperCommand(origin: string): string {
  const base = `C:\\.Dev\\Whisper\\.venv\\Scripts\\python.exe C:\\.Dev\\Whisper\\${HELPER_FILE}`;
  return origin && origin !== HUB_ORIGIN && origin.startsWith("https://") ? `${base} --origin ${origin}` : base;
}
