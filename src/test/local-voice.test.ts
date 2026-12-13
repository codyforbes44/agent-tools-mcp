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
