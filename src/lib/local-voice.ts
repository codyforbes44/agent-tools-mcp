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

// ---- Hands-free sending and spoken replies ----

export const QUIET_MS = 1500;
export const IDLE_MS = 10_000;
/** Loudness (RMS, 0–1) above which the microphone is hearing speech rather than room noise. */
export const SPEECH_LEVEL = 0.02;
/** Longest piece of text sent to the helper to speak at once. */
export const MAX_SPEAK_CHARS = 600;

export type SilenceState = { heardSpeech: boolean; quietMs: number; totalMs: number };
export type SilenceDecision = "continue" | "send" | "give-up";
export const SILENCE_START: SilenceState = { heardSpeech: false, quietMs: 0, totalMs: 0 };

/**
 * One loudness reading while listening hands-free. "send" after quietMs of quiet that follows speech;
 * "give-up" when nothing at all was said for idleMs (nothing is sent).
 */
export function silenceStep(
  state: SilenceState, level: number, dtMs: number, opts: { quietMs?: number; idleMs?: number; speechLevel?: number } = {},
): { state: SilenceState; decision: SilenceDecision } {
  const quietMs = opts.quietMs ?? QUIET_MS;
  const idleMs = opts.idleMs ?? IDLE_MS;
  const loud = level >= (opts.speechLevel ?? SPEECH_LEVEL);
  const next: SilenceState = {
    heardSpeech: state.heardSpeech || loud,
    quietMs: loud ? 0 : state.quietMs + dtMs,
    totalMs: state.totalMs + dtMs,
  };
  if (next.heardSpeech && next.quietMs >= quietMs) return { state: next, decision: "send" };
  if (!next.heardSpeech && next.totalMs >= idleMs) return { state: next, decision: "give-up" };
  return { state: next, decision: "continue" };
}

/** Splits a model's reply into its hidden reasoning and the answer. An unfinished <think> block hides everything after it. */
export function splitThinking(content: string): { thinking: string; answer: string; thinkingOpen: boolean } {
  let thinking = "";
  let answer = "";
  let rest = content;
  for (;;) {
    const open = rest.indexOf("<think>");
    if (open === -1) { answer += rest; return { thinking: thinking.trim(), answer: answer.trim(), thinkingOpen: false }; }
    answer += rest.slice(0, open);
    const close = rest.indexOf("</think>", open);
    if (close === -1) {
      thinking += rest.slice(open + 7);
      return { thinking: thinking.trim(), answer: answer.trim(), thinkingOpen: true };
    }
    thinking += `${rest.slice(open + 7, close)}\n`;
    rest = rest.slice(close + 8);
  }
}

/** What should be read aloud: the answer only, without reasoning, code blocks, links' addresses or markup symbols. */
export function speakableText(content: string): string {
  let t = splitThinking(content).answer;
  t = t.replace(/```[\s\S]*?(```|$)/g, " ");          // code blocks, finished or still being written
  t = t.replace(/\]\([^)\s]*\)?/g, "");               // link addresses
  t = t.replace(/https?:\/\/\S+/g, "");
  t = t.replace(/^\s{0,3}(#{1,6}|>|[-*+]|\d+[.)])\s+/gm, "");
  t = t.replace(/[*_`#~|[\]<>]/g, "");
  return t.replace(/[ \t]+/g, " ");
}

/**
 * Takes complete sentences off the front of text that is still being written. `final` flushes the remainder.
 * Pieces never exceed MAX_SPEAK_CHARS.
 */
export function splitSpeakable(text: string, final: boolean): { chunks: string[]; rest: string } {
  let cut = 0;
  const re = /[.!?…:;]+(?=\s)|\n+/g;
  for (let m = re.exec(text); m; m = re.exec(text)) cut = m.index + m[0].length;
  const ready = final ? text : text.slice(0, cut);
  const rest = final ? "" : text.slice(cut);
  const chunks: string[] = [];
  for (const sentence of ready.split(/(?<=[.!?…])\s+|\n+/)) {
    let s = sentence.trim();
    if (!/[\p{L}\p{N}]/u.test(s)) continue;
    while (s.length > MAX_SPEAK_CHARS) {
      const at = s.lastIndexOf(" ", MAX_SPEAK_CHARS);
      const end = at > 0 ? at : MAX_SPEAK_CHARS;
      chunks.push(s.slice(0, end).trim());
      s = s.slice(end).trim();
    }
    if (s) chunks.push(s);
  }
  return { chunks, rest };
}

export type HandsFreePhase = "idle" | "listening" | "transcribing" | "replying" | "speaking";
export type HandsFreeEvent =
  | { type: "start" } | { type: "stop" } | { type: "failed" }
  | { type: "speech-ended" } | { type: "nothing-said" }
  | { type: "transcribed"; text: string }
  | { type: "reply-done"; speaking: boolean }
  | { type: "speech-done" };

/** The hands-free loop. The microphone ("listening") never opens while a reply is being written or spoken. */
export function handsFreeNext(phase: HandsFreePhase, event: HandsFreeEvent): HandsFreePhase {
  if (event.type === "stop" || event.type === "failed") return "idle";
  switch (phase) {
    case "idle": return event.type === "start" ? "listening" : "idle";
    case "listening":
      if (event.type === "speech-ended") return "transcribing";
      if (event.type === "nothing-said") return "idle";
      return phase;
    case "transcribing":
      if (event.type === "transcribed") return event.text.trim() ? "replying" : "listening";
      return phase;
    case "replying":
      if (event.type === "reply-done") return event.speaking ? "speaking" : "listening";
      return phase;
    case "speaking": return event.type === "speech-done" ? "listening" : phase;
  }
}

export const HANDS_FREE_LABEL: Record<HandsFreePhase, string> = {
  idle: "",
  listening: "Listening… just talk, and pause when you're done.",
  transcribing: "Transcribing on this computer…",
  replying: "Waiting for the reply…",
  speaking: "Speaking the reply…",
};

/** Reads the helper's /health answer, including whether it can speak with Chatterbox. */
export function parseHelperHealth(json: unknown): { ok: boolean; model: string; tts: boolean } {
  const h = parseHealth(json);
  return { ...h, tts: h.ok && isRecord(json) && json["tts"] === true };
}

export type VoiceChoice = { kind: "system"; name: string | null } | { kind: "chatterbox" };

/** Stored voice preference -> voice to use; Chatterbox only while the helper offers it. */
export function resolveVoice(stored: string | null, ttsAvailable: boolean): VoiceChoice {
  if (stored === "chatterbox") return ttsAvailable ? { kind: "chatterbox" } : { kind: "system", name: null };
  if (stored && stored.startsWith("system:")) return { kind: "system", name: stored.slice(7) || null };
  return { kind: "system", name: null };
}
export function voiceKey(v: VoiceChoice): string {
  return v.kind === "chatterbox" ? "chatterbox" : `system:${v.name ?? ""}`;
}

/** PowerShell check for whether Chatterbox can run in the helper's environment. */
export const CHATTERBOX_CHECK_COMMAND = 'C:\\.Dev\\Whisper\\.venv\\Scripts\\python.exe -c "import torch, chatterbox; print(torch.__version__, torch.cuda.is_available())"';
