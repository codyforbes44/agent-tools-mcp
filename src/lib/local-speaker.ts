// Reads replies aloud on the owner's own computer: the browser's built-in voices, or Chatterbox through the
// local helper. Browser-only; every browser API is touched inside methods, never at import time.
import { WHISPER_BASE, type VoiceChoice } from "./local-voice";

const CHATTERBOX_TIMEOUT_MS = 90_000;

export class LocalSpeaker {
  private queue: string[] = [];
  private running = false;
  private generation = 0;
  private waiters: Array<() => void> = [];
  private cancelCurrent: (() => void) | null = null;
  private fellBack = false;

  constructor(
    private readonly getVoice: () => VoiceChoice,
    private readonly onSpeaking: (speaking: boolean) => void,
    private readonly onFallback: () => void,
  ) {}

  get speaking(): boolean { return this.running; }

  /** Call when a new reply starts, so Chatterbox is tried again after an earlier fallback. */
  newReply(): void { this.fellBack = false; }

  enqueue(text: string): void {
    if (!text.trim()) return;
    this.queue.push(text);
    if (!this.running) void this.run();
  }

  /** Resolves once everything queued has been spoken (or speaking was stopped). */
  whenIdle(): Promise<void> {
    if (!this.running) return Promise.resolve();
    return new Promise((resolve) => { this.waiters.push(resolve); });
  }

  stop(): void {
    this.generation++;
    this.queue = [];
    this.cancelCurrent?.();
    this.cancelCurrent = null;
    this.finish();
  }

  private finish(): void {
    if (this.running) this.onSpeaking(false);
    this.running = false;
    const waiting = this.waiters;
    this.waiters = [];
    waiting.forEach((w) => { w(); });
  }

  private async run(): Promise<void> {
    const gen = this.generation;
    this.running = true;
    this.onSpeaking(true);
    while (gen === this.generation) {
      const next = this.queue.shift();
      if (next === undefined) break;
      await this.speakOne(next, gen);
    }
    if (gen === this.generation) this.finish();
  }

  private async speakOne(text: string, gen: number): Promise<void> {
    const voice = this.getVoice();
    if (voice.kind === "chatterbox" && !this.fellBack) {
      const ok = await this.speakWithHelper(text);
      if (ok || gen !== this.generation) return;
      this.fellBack = true;
      this.onFallback();
    }
    await this.speakWithSystem(text, voice.kind === "system" ? voice.name : null);
  }

  private speakWithSystem(text: string, voiceName: string | null): Promise<void> {
    return new Promise((resolve) => {
      if (typeof window === "undefined" || !("speechSynthesis" in window)) { resolve(); return; }
      const synth = window.speechSynthesis;
      const u = new SpeechSynthesisUtterance(text);
      const voice = voiceName ? synth.getVoices().find((v) => v.name === voiceName) : undefined;
      if (voice) u.voice = voice;
      let done = false;
      // Some browsers never report the end of an utterance; don't let that stall the conversation.
      const guard = window.setTimeout(() => { end(); }, Math.max(8000, text.length * 200));
      const end = () => {
        if (done) return;
        done = true;
        window.clearTimeout(guard);
        this.cancelCurrent = null;
        resolve();
      };
      u.onend = end;
      u.onerror = end;
      this.cancelCurrent = () => { synth.cancel(); end(); };
      synth.speak(u);
    });
  }

  /** True when the helper spoke the text; false when it couldn't (caller falls back to the built-in voice). */
  private async speakWithHelper(text: string): Promise<boolean> {
    const ctl = new AbortController();
    const timer = window.setTimeout(() => { ctl.abort(); }, CHATTERBOX_TIMEOUT_MS);
    let cancelled = false;
    this.cancelCurrent = () => { cancelled = true; ctl.abort(); };
    try {
      const res = await fetch(`${WHISPER_BASE}/speak`, {
        method: "POST", signal: ctl.signal,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      if (!res.ok) return false;
      const url = URL.createObjectURL(await res.blob());
      try {
        await new Promise<void>((resolve, reject) => {
          const audio = new Audio(url);
          audio.onended = () => { resolve(); };
          audio.onerror = () => { reject(new Error("playback")); };
          this.cancelCurrent = () => { cancelled = true; audio.pause(); resolve(); };
          audio.play().catch(reject);
        });
      } finally {
        URL.revokeObjectURL(url);
      }
      return true;
    } catch {
      return cancelled;
    } finally {
      window.clearTimeout(timer);
      this.cancelCurrent = null;
    }
  }
}
