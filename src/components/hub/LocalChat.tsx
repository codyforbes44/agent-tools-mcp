import { useEffect, useMemo, useRef, useState } from "react";
import { Loader2, Mic, Send, Square, Trash2, Volume2, VolumeX } from "lucide-react";
import { OLLAMA_BASE, ollamaErrorHint, parseChatChunk, trimHistory, type LocalChatMessage, type LocalModel } from "@/lib/local-models";
import {
  HANDS_FREE_LABEL, MAX_RECORD_SECONDS, SILENCE_START, WHISPER_BASE, appendSpoken, formatElapsed, handsFreeNext, micProblem,
  parseTranscript, resolveVoice, silenceStep, speakableText, splitSpeakable, splitThinking, voiceErrorHint, voiceKey,
  type HandsFreeEvent, type HandsFreePhase,
} from "@/lib/local-voice";
import { LocalSpeaker } from "@/lib/local-speaker";
import { CONTEXT_TOKENS, buildSystemPrompt, chunkDocument, matchQuery, rankChunks, type Chunk, type LocalDoc } from "@/lib/local-knowledge";
import { Section } from "@/components/hub/blocks";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

type Rec = { state: "idle" } | { state: "recording"; seconds: number } | { state: "transcribing" };
type Recording = { kind: "audio"; blob: Blob } | { kind: "nothing" } | { kind: "error" };

// Preferences only; no chat content is ever stored.
const PREF = { handsFree: "hub.local-voice.hands-free", readAloud: "hub.local-voice.read-aloud", voice: "hub.local-voice.voice" } as const;
const readPref = (key: string): string | null => { try { return window.localStorage.getItem(key); } catch { return null; } };
const writePref = (key: string, value: string) => { try { window.localStorage.setItem(key, value); } catch { /* preference just isn't remembered */ } };

export function LocalChat({
  model, models, onSwitch, voiceReady, ttsAvailable, persona, knowledge,
}: {
  model: string; models: LocalModel[]; onSwitch: (name: string) => void; voiceReady: boolean; ttsAvailable: boolean;
  persona: LocalDoc | null; knowledge: LocalDoc[];
}) {
  const [messages, setMessages] = useState<LocalChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [rec, setRec] = useState<Rec>({ state: "idle" });
  const [handsFree, setHandsFree] = useState(false);
  const [readAloud, setReadAloud] = useState(false);
  const [voicePref, setVoicePref] = useState<string | null>(null);
  const [systemVoices, setSystemVoices] = useState<string[]>([]);
  const [phase, setPhase] = useState<HandsFreePhase>("idle");
  const [speaking, setSpeaking] = useState(false);

  const ctlRef = useRef<AbortController | null>(null);
  const voiceCtlRef = useRef<AbortController | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);
  const messagesRef = useRef<LocalChatMessage[]>([]);
  const stopRecRef = useRef<((discard: boolean) => void) | null>(null);
  const phaseRef = useRef<HandsFreePhase>("idle");
  const readAloudRef = useRef(false);
  const voiceRef = useRef(resolveVoice(null, false));
  const speakerRef = useRef<LocalSpeaker | null>(null);

  const voice = resolveVoice(voicePref, ttsAvailable);
  readAloudRef.current = readAloud;
  voiceRef.current = voice;
  messagesRef.current = messages;
  const chunks = useMemo(() => knowledge.flatMap(chunkDocument), [knowledge]);
  const chunksRef = useRef<Chunk[]>([]);
  const personaRef = useRef<LocalDoc | null>(null);
  chunksRef.current = chunks;
  personaRef.current = persona;

  const speaker = () => {
    if (!speakerRef.current) {
      speakerRef.current = new LocalSpeaker(
        () => voiceRef.current,
        setSpeaking,
        () => { setNotice("Chatterbox couldn't speak that, so the built-in voice is reading this reply."); },
      );
    }
    return speakerRef.current;
  };

  const step = (event: HandsFreeEvent): HandsFreePhase => {
    const next = handsFreeNext(phaseRef.current, event);
    phaseRef.current = next;
    setPhase(next);
    return next;
  };

  useEffect(() => {
    setHandsFree(readPref(PREF.handsFree) === "1");
    setReadAloud(readPref(PREF.readAloud) === "1");
    setVoicePref(readPref(PREF.voice));
    if (!("speechSynthesis" in window)) return;
    const synth = window.speechSynthesis;
    const refresh = () => { setSystemVoices(synth.getVoices().map((v) => v.name)); };
    refresh();
    synth.addEventListener("voiceschanged", refresh);
    return () => { synth.removeEventListener("voiceschanged", refresh); };
  }, []);

  useEffect(() => {
    return () => {
      phaseRef.current = "idle";
      ctlRef.current?.abort();
      voiceCtlRef.current?.abort();
      stopRecRef.current?.(true);
      speakerRef.current?.stop();
    };
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "nearest" });
  }, [messages]);

  /** Sends one message and resolves once the reply has finished arriving (true) or failed (false). */
  const send = async (spoken?: string): Promise<boolean> => {
    const text = (spoken ?? draft).trim();
    if (!text || busy) return false;
    const history = [...messagesRef.current, { role: "user" as const, content: text }];
    // Built in the browser: the persona plus the passages that match this question go only to Ollama.
    const built = buildSystemPrompt(personaRef.current, rankChunks(matchQuery(history.filter((m) => m.role === "user").map((m) => m.content)), chunksRef.current));
    setMessages([...history, { role: "assistant", content: "", ...(built.sources.length > 0 ? { sources: built.sources } : {}) }]);
    if (spoken === undefined) setDraft("");
    setError(null);
    setNotice(null);
    setBusy(true);
    speaker().stop();
    speaker().newReply();
    const ctl = new AbortController();
    ctlRef.current = ctl;
    let full = "";
    let spokenLen = 0;
    let ok = true;
    const speakNew = (final: boolean) => {
      if (!readAloudRef.current) return;
      const speakable = speakableText(full);
      const { chunks, rest } = splitSpeakable(speakable.slice(spokenLen), final);
      spokenLen = speakable.length - rest.length;
      chunks.forEach((c) => { speaker().enqueue(c); });
    };
    const append = (piece: string) => {
      full += piece;
      setMessages((cur) => {
        const last = cur[cur.length - 1];
        if (!last || last.role !== "assistant") return cur;
        return [...cur.slice(0, -1), { ...last, content: last.content + piece }];
      });
      speakNew(false);
    };
    try {
      const res = await fetch(`${OLLAMA_BASE}/api/chat`, {
        method: "POST", signal: ctl.signal,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model, stream: true,
          messages: [
            ...(built.system ? [{ role: "system", content: built.system }] : []),
            ...trimHistory(history).map((m) => ({ role: m.role, content: m.content })),
          ],
          ...(built.system ? { options: { num_ctx: CONTEXT_TOKENS } } : {}),
        }),
      });
      if (!res.ok || !res.body) { setError(ollamaErrorHint(res.status)); return false; }
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      const handle = (line: string) => {
        const chunk = parseChatChunk(line);
        if (chunk.error) { setError(`Ollama: ${chunk.error}`); ok = false; }
        if (chunk.content) append(chunk.content);
      };
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        lines.forEach(handle);
      }
      handle(buffer);
      speakNew(true);
      return ok;
    } catch (e) {
      if (!(e instanceof DOMException && e.name === "AbortError")) setError(ollamaErrorHint(null));
      return false;
    } finally {
      if (ctlRef.current === ctl) ctlRef.current = null;
      setBusy(false);
      setMessages((cur) => (cur[cur.length - 1]?.role === "assistant" && !cur[cur.length - 1]?.content ? cur.slice(0, -1) : cur));
    }
  };

  /** Records until stopped by hand, or (auto) until the speaker goes quiet. Shows its own microphone errors. */
  const recordOnce = async (auto: boolean): Promise<Recording> => {
    if (typeof MediaRecorder === "undefined" || !navigator.mediaDevices?.getUserMedia) { setError(voiceErrorHint("unsupported")); return { kind: "error" }; }
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (e) {
      setError(voiceErrorHint(micProblem(e instanceof DOMException ? e.name : "")));
      return { kind: "error" };
    }
    return new Promise<Recording>((resolve) => {
      const type = "audio/webm;codecs=opus";
      const recorder = MediaRecorder.isTypeSupported(type) ? new MediaRecorder(stream, { mimeType: type }) : new MediaRecorder(stream);
      const chunks: Blob[] = [];
      let discard = false;
      let audioCtx: AudioContext | null = null;
      let analyser: AnalyserNode | null = null;
      if (auto) {
        try {
          audioCtx = new AudioContext();
          analyser = audioCtx.createAnalyser();
          analyser.fftSize = 2048;
          audioCtx.createMediaStreamSource(stream).connect(analyser);
        } catch {
          analyser = null; // no loudness meter: the recording still ends at the time limit or by hand
        }
      }
      const samples = analyser ? new Float32Array(analyser.fftSize) : null;
      let silence = SILENCE_START;
      const started = Date.now();
      let last = started;
      const stop = (drop: boolean) => {
        discard = discard || drop;
        if (recorder.state !== "inactive") recorder.stop();
      };
      const timer = window.setInterval(() => {
        const now = Date.now();
        const seconds = (now - started) / 1000;
        if (seconds >= MAX_RECORD_SECONDS) { stop(false); return; }
        setRec({ state: "recording", seconds });
        if (analyser && samples) {
          analyser.getFloatTimeDomainData(samples);
          let sum = 0;
          for (const v of samples) sum += v * v;
          const r = silenceStep(silence, Math.sqrt(sum / samples.length), now - last);
          silence = r.state;
          if (r.decision === "send") stop(false);
          if (r.decision === "give-up") stop(true);
        }
        last = now;
      }, 100);
      recorder.ondataavailable = (e) => { if (e.data.size > 0) chunks.push(e.data); };
      recorder.onstop = () => {
        window.clearInterval(timer);
        stream.getTracks().forEach((t) => { t.stop(); });
        void audioCtx?.close();
        stopRecRef.current = null;
        setRec({ state: "idle" });
        const blob = new Blob(chunks, { type: recorder.mimeType });
        resolve(discard || blob.size === 0 ? { kind: "nothing" } : { kind: "audio", blob });
      };
      stopRecRef.current = stop;
      recorder.start();
      setRec({ state: "recording", seconds: 0 });
    });
  };

  /** Text heard in the recording; "" when nothing was said; null after showing an error. */
  const transcribe = async (blob: Blob): Promise<string | null> => {
    const ctl = new AbortController();
    voiceCtlRef.current = ctl;
    try {
      const res = await fetch(`${WHISPER_BASE}/transcribe`, {
        method: "POST", signal: ctl.signal,
        headers: { "Content-Type": blob.type || "application/octet-stream" },
        body: blob,
      });
      if (res.status === 413) { setError(voiceErrorHint("too-large")); return null; }
      const result = parseTranscript(await res.json().catch(() => null));
      if (result.error) { setError(result.error); return null; }
      return result.text;
    } catch (e) {
      if (!(e instanceof DOMException && e.name === "AbortError")) setError(voiceErrorHint("helper-down"));
      return null;
    } finally {
      if (voiceCtlRef.current === ctl) voiceCtlRef.current = null;
    }
  };

  const speakOnce = async () => {
    if (rec.state !== "idle") return;
    setError(null);
    setNotice(null);
    const r = await recordOnce(false);
    if (r.kind === "error") return;
    if (r.kind === "nothing") { setError(voiceErrorHint("nothing-heard")); return; }
    setRec({ state: "transcribing" });
    const text = await transcribe(r.blob);
    setRec({ state: "idle" });
    if (text === null) return;
    if (!text) { setError(voiceErrorHint("nothing-heard")); return; }
    setDraft((cur) => appendSpoken(cur, text));
  };

  const stopHandsFree = () => {
    step({ type: "stop" });
    stopRecRef.current?.(true);
    voiceCtlRef.current?.abort();
    ctlRef.current?.abort();
    speakerRef.current?.stop();
  };

  const at = (p: HandsFreePhase) => phaseRef.current === p;

  const startHandsFree = async () => {
    if (!at("idle") || busy) return;
    setError(null);
    setNotice(null);
    speaker().stop();
    step({ type: "start" });
    while (at("listening")) {
      const r = await recordOnce(true);
      if (!at("listening")) break;
      if (r.kind === "error") { step({ type: "failed" }); break; }
      if (r.kind === "nothing") {
        step({ type: "nothing-said" });
        setNotice("Hands-free stopped: nothing was said for a while.");
        break;
      }
      step({ type: "speech-ended" });
      const text = await transcribe(r.blob);
      if (!at("transcribing")) break;
      if (text === null) { step({ type: "failed" }); break; }
      if (!text) setNotice(voiceErrorHint("nothing-heard"));
      if (step({ type: "transcribed", text }) !== "replying") continue;
      const ok = await send(text);
      if (!at("replying")) break;
      if (!ok) { step({ type: "failed" }); break; }
      const willSpeak = readAloudRef.current && (speakerRef.current?.speaking ?? false);
      if (step({ type: "reply-done", speaking: willSpeak }) === "speaking") {
        await speaker().whenIdle();
        if (!at("speaking")) break;
        step({ type: "speech-done" });
      }
    }
  };

  const active = phase !== "idle";
  const voiceOptions = [
    { value: "system:", label: "Built-in voice (default)" },
    ...systemVoices.map((n) => ({ value: `system:${n}`, label: n })),
    ...(ttsAvailable ? [{ value: "chatterbox", label: "Chatterbox (on this computer)" }] : []),
  ];

  return (
    <Section
      title={
        <span className="flex min-w-0 flex-wrap items-baseline gap-x-2">
          <span className="font-mono">{model}</span>
          {persona && <span className="text-xs font-normal text-muted-foreground">as {persona.name.replace(/\.[a-z0-9]+$/i, "")}</span>}
        </span>
      }
      actions={
        <>
          {models.length > 1 && (
            <select
              aria-label="Switch model" value={model} disabled={busy || active} onChange={(e) => onSwitch(e.target.value)}
              className="h-9 max-w-40 rounded-md border border-input bg-background px-2 text-sm"
            >
              {models.map((m) => <option key={m.name} value={m.name}>{m.name}</option>)}
            </select>
          )}
          <Button
            size="sm" variant="ghost" disabled={busy || active || messages.length === 0}
            onClick={() => { speakerRef.current?.stop(); setMessages([]); setError(null); setNotice(null); }}
          >
            <Trash2 /> Clear
          </Button>
        </>
      }
    >
      <div className="max-h-[55dvh] min-h-48 space-y-3 overflow-y-auto pr-1" aria-live="polite" aria-label={`Chat with ${model}`}>
        {messages.length === 0 && <p className="py-10 text-center text-sm text-muted-foreground">Say something to {model}{persona ? `, speaking as ${persona.name.replace(/\.[a-z0-9]+$/i, "")}` : ""}. This chat stays on this computer and disappears when you leave the page.</p>}
        {messages.map((m, i) => <Bubble key={i} message={m} />)}
        <div ref={endRef} />
      </div>
      {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
      {notice && <p role="status" className="mt-3 text-sm text-muted-foreground">{notice}</p>}

      <form className="mt-3 grid grid-cols-[minmax(0,1fr)_auto] items-end gap-2" onSubmit={(e) => { e.preventDefault(); void send(); }}>
        <Textarea
          aria-label={`Message to ${model}`} placeholder={active ? "Hands-free is on — just talk." : "Type a message…"} rows={2} value={draft}
          disabled={active}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void send(); } }}
        />
        <div className="flex items-end gap-2">
          {active ? (
            <Button type="button" variant="destructive" className="min-h-11" onClick={stopHandsFree}>
              <Square /> Stop hands-free
            </Button>
          ) : (
            <>
              {voiceReady && (
                rec.state === "recording" ? (
                  <Button type="button" variant="destructive" className="min-h-11" aria-label="Stop recording" onClick={() => stopRecRef.current?.(false)}>
                    <Square /> <span className="font-mono tabular-nums">{formatElapsed(rec.seconds)}</span>
                  </Button>
                ) : (
                  <Button
                    type="button" variant={handsFree ? "default" : "outline"} size="icon" className="size-11" disabled={rec.state === "transcribing" || busy && handsFree}
                    aria-label={rec.state === "transcribing" ? "Transcribing" : handsFree ? "Start hands-free" : "Speak a message"}
                    onClick={() => { if (handsFree) void startHandsFree(); else void speakOnce(); }}
                  >
                    {rec.state === "transcribing" ? <Loader2 className="animate-spin" /> : <Mic />}
                  </Button>
                )
              )}
              {busy ? (
                <Button type="button" variant="outline" className="min-h-11" onClick={() => ctlRef.current?.abort()}><Square /> Stop</Button>
              ) : (
                <Button type="submit" className="min-h-11" disabled={!draft.trim()}><Send /> Send</Button>
              )}
            </>
          )}
        </div>
      </form>

      {(active || rec.state !== "idle" || speaking) && (
        <div role="status" className="mt-2 flex min-h-9 flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
          <span>
            {active ? HANDS_FREE_LABEL[phase]
              : rec.state === "recording" ? "Listening… press the red button when you're done."
              : rec.state === "transcribing" ? "Transcribing on this computer…"
              : "Speaking the reply…"}
          </span>
          {speaking && (
            <Button type="button" size="sm" variant="ghost" onClick={() => speakerRef.current?.stop()}>
              <VolumeX /> Stop speaking
            </Button>
          )}
        </div>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-3 border-t pt-3">
        {voiceReady && (
          <div className="flex min-h-11 items-center gap-2 sm:min-h-0">
            <Switch
              id="hands-free" checked={handsFree} disabled={active || rec.state !== "idle"}
              onCheckedChange={(on) => { setHandsFree(on); writePref(PREF.handsFree, on ? "1" : "0"); }}
            />
            <Label htmlFor="hands-free" className="text-sm font-normal">Hands-free</Label>
          </div>
        )}
        <div className="flex min-h-11 items-center gap-2 sm:min-h-0">
          <Switch
            id="read-aloud" checked={readAloud}
            onCheckedChange={(on) => { setReadAloud(on); writePref(PREF.readAloud, on ? "1" : "0"); if (!on) speakerRef.current?.stop(); }}
          />
          <Label htmlFor="read-aloud" className="flex items-center gap-1.5 text-sm font-normal"><Volume2 className="size-3.5" /> Read replies aloud</Label>
        </div>
        {readAloud && (
          <select
            aria-label="Voice" value={voiceKey(voice)}
            onChange={(e) => { setVoicePref(e.target.value); writePref(PREF.voice, e.target.value); }}
            className="h-9 min-w-0 max-w-full rounded-md border border-input bg-background px-2 text-sm sm:max-w-64"
          >
            {voiceOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        )}
      </div>
      {handsFree && voiceReady && !active && (
        <p className="mt-2 text-xs text-muted-foreground">Press the microphone once, then just talk. Each message is sent when you pause, without a chance to edit it.</p>
      )}
      {readAloud && voice.kind === "chatterbox" && (
        <p className="mt-2 text-xs text-muted-foreground">Chatterbox can be slow without a graphics card. If it can't keep up, the built-in voice takes over for that reply.</p>
      )}
    </Section>
  );
}

function Bubble({ message }: { message: LocalChatMessage }) {
  const user = message.role === "user";
  const parts = user ? { thinking: "", answer: message.content, thinkingOpen: false } : splitThinking(message.content);
  return (
    <div className={cn("flex", user ? "justify-end" : "justify-start")}>
      <div className={cn("max-w-[85%] rounded-lg px-3 py-2 text-sm", user ? "bg-primary text-primary-foreground" : "border bg-muted")}>
        {parts.thinking && (
          <details className="mb-1.5 text-xs text-muted-foreground">
            <summary className="cursor-pointer select-none py-1">{parts.thinkingOpen ? "Thinking…" : "Thinking"}</summary>
            <p className="mt-1 whitespace-pre-wrap break-words border-l-2 pl-2">{parts.thinking}</p>
          </details>
        )}
        {parts.answer
          ? <p className="whitespace-pre-wrap break-words">{parts.answer}</p>
          : !parts.thinking && <span className="text-muted-foreground">Thinking…</span>}
        {message.sources && message.sources.length > 0 && (
          <p className="mt-1.5 border-t pt-1.5 text-xs text-muted-foreground">Used: {message.sources.join(", ")}</p>
        )}
      </div>
    </div>
  );
}
