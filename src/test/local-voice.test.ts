import { describe, expect, it } from "vitest";
import { MAX_RECORD_SECONDS, appendSpoken, formatElapsed, helperCommand, micProblem, parseHealth, parseTranscript, voiceErrorHint } from "@/lib/local-voice";

describe("local voice input rules", () => {
  it("reads the helper's running check", () => {
    expect(parseHealth({ ok: true, model: "small" })).toEqual({ ok: true, model: "small" });
    expect(parseHealth({ ok: false })).toEqual({ ok: false, model: "" });
    expect(parseHealth("nope")).toEqual({ ok: false, model: "" });
  });
  it("reads a transcript, an error, and silence", () => {
    expect(parseTranscript({ text: "  hello there ", language: "en" })).toEqual({ text: "hello there", error: null });
    expect(parseTranscript({ error: "Could not read that recording." })).toEqual({ text: "", error: "Could not read that recording." });
    expect(parseTranscript({ text: "" })).toEqual({ text: "", error: null });
    expect(parseTranscript(null).error).not.toBeNull();
  });
  it("adds spoken text to the message box without sending or overwriting", () => {
    expect(appendSpoken("", " hi ")).toBe("hi");
    expect(appendSpoken("Draft so far  ", "and more")).toBe("Draft so far and more");
    expect(appendSpoken("keep", "   ")).toBe("keep");
  });
  it("stops recordings at two minutes", () => {
    expect(MAX_RECORD_SECONDS).toBe(120);
    expect(formatElapsed(0)).toBe("0:00");
    expect(formatElapsed(75.9)).toBe("1:15");
  });
  it("explains microphone problems", () => {
    expect(micProblem("NotAllowedError")).toBe("mic-blocked");
    expect(micProblem("NotFoundError")).toBe("no-mic");
    expect(micProblem("Whatever")).toBe("unsupported");
    expect(voiceErrorHint("mic-blocked")).toMatch(/blocked/);
  });
  it("builds the start command, allowing only an extra https site", () => {
    expect(helperCommand("https://tah.3bi.io")).toBe("C:\\.Dev\\Whisper\\.venv\\Scripts\\python.exe C:\\.Dev\\Whisper\\local-whisper-helper.py");
    expect(helperCommand("https://preview.example")).toMatch(/ --origin https:\/\/preview\.example$/);
    expect(helperCommand("http://evil.example")).not.toMatch(/--origin/);
  });
});

import {
  SILENCE_START, handsFreeNext, parseHelperHealth, resolveVoice, silenceStep, speakableText, splitSpeakable, splitThinking,
  type HandsFreeEvent, type HandsFreePhase, type SilenceDecision,
} from "@/lib/local-voice";

function feed(levels: number[], dt = 100): SilenceDecision {
  let s = SILENCE_START;
  for (const l of levels) {
    const r = silenceStep(s, l, dt);
    if (r.decision !== "continue") return r.decision;
    s = r.state;
  }
  return "continue";
}

describe("hands-free sending", () => {
  it("sends after 1.5 seconds of quiet that follows speech", () => {
    expect(feed([0.2, 0.2, ...Array<number>(14).fill(0)])).toBe("continue");
    expect(feed([0.2, 0.2, ...Array<number>(15).fill(0)])).toBe("send");
  });
  it("a short pause mid-sentence does not send", () => {
    expect(feed([0.2, ...Array<number>(10).fill(0), 0.2, ...Array<number>(10).fill(0)])).toBe("continue");
  });
  it("gives up without sending when nothing is said for 10 seconds", () => {
    expect(feed(Array<number>(99).fill(0.001))).toBe("continue");
    expect(feed(Array<number>(100).fill(0.001))).toBe("give-up");
  });
  it("never opens the microphone while a reply is written or spoken", () => {
    const run = (events: HandsFreeEvent[]) => events.reduce<HandsFreePhase>(handsFreeNext, "idle");
    expect(run([{ type: "start" }])).toBe("listening");
    expect(run([{ type: "start" }, { type: "speech-ended" }, { type: "transcribed", text: "hi" }])).toBe("replying");
    expect(run([{ type: "start" }, { type: "speech-ended" }, { type: "transcribed", text: "hi" }, { type: "reply-done", speaking: true }])).toBe("speaking");
    expect(handsFreeNext("speaking", { type: "speech-ended" })).toBe("speaking");
    expect(handsFreeNext("replying", { type: "speech-done" })).toBe("replying");
    expect(handsFreeNext("speaking", { type: "speech-done" })).toBe("listening");
    expect(handsFreeNext("replying", { type: "reply-done", speaking: false })).toBe("listening");
  });
  it("does not send an empty transcript, and stops on request or failure", () => {
    expect(handsFreeNext("transcribing", { type: "transcribed", text: "  " })).toBe("listening");
    expect(handsFreeNext("listening", { type: "nothing-said" })).toBe("idle");
    expect(handsFreeNext("speaking", { type: "stop" })).toBe("idle");
    expect(handsFreeNext("replying", { type: "failed" })).toBe("idle");
  });
});

describe("reading replies aloud", () => {
  it("skips the model's thinking, finished or not", () => {
    expect(splitThinking("<think>plan it</think>Hello.")).toEqual({ thinking: "plan it", answer: "Hello.", thinkingOpen: false });
    expect(splitThinking("<think>still going")).toEqual({ thinking: "still going", answer: "", thinkingOpen: true });
    expect(speakableText("<think>secret reasoning</think>The answer is 4.")).toBe("The answer is 4.");
    expect(speakableText("<think>secret reasoning")).toBe("");
  });
  it("skips code blocks, link addresses and markup symbols", () => {
    const t = speakableText("## Title\nUse **bold** and `code`.\n```js\nlet x = 1;\n```\nSee [the docs](https://example.com/a).");
    expect(t).not.toMatch(/let x|https|[*#`[\]]/);
    expect(t).toMatch(/Title/);
    expect(t).toMatch(/Use bold and code\./);
    expect(t).toMatch(/See the docs\./);
  });
  it("speaks whole sentences as they complete and flushes the rest at the end", () => {
    expect(splitSpeakable("Hello there. How are", false)).toEqual({ chunks: ["Hello there."], rest: " How are" });
    expect(splitSpeakable("No end yet", false)).toEqual({ chunks: [], rest: "No end yet" });
    expect(splitSpeakable("No end yet", true)).toEqual({ chunks: ["No end yet"], rest: "" });
    expect(splitSpeakable("One. Two! Three? ", false).chunks).toEqual(["One.", "Two!", "Three?"]);
  });
  it("keeps each spoken piece within the helper's limit", () => {
    const long = `${"word ".repeat(300)}.`;
    const { chunks } = splitSpeakable(long, true);
    expect(chunks.length).toBeGreaterThan(1);
    expect(chunks.every((c) => c.length <= 600)).toBe(true);
  });
  it("offers Chatterbox only while the helper reports it, falling back to the built-in voice", () => {
    expect(parseHelperHealth({ ok: true, model: "small", tts: true }).tts).toBe(true);
    expect(parseHelperHealth({ ok: true, model: "small" }).tts).toBe(false);
    expect(resolveVoice("chatterbox", true)).toEqual({ kind: "chatterbox" });
    expect(resolveVoice("chatterbox", false)).toEqual({ kind: "system", name: null });
    expect(resolveVoice("system:Microsoft Zira", false)).toEqual({ kind: "system", name: "Microsoft Zira" });
    expect(resolveVoice(null, true)).toEqual({ kind: "system", name: null });
  });
});
