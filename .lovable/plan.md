# Hands-free voice chat for Local models, with spoken replies

## What you will get

- **Hands-free switch** in the Local models chat (off by default). With it on, you press the microphone once and just talk: the page notices when you stop speaking, transcribes and sends on its own, then listens again after the reply. With it off, everything works as today (text lands in the message box for you to review).
- **Read replies aloud switch** (off by default). Replies are spoken sentence by sentence as they are written.
- **Voice choice:** the built-in Windows voice (instant, no install) or, when your PC can run it, **Chatterbox** through the same helper.
- Everything stays on your PC: recordings, transcripts and spoken audio never reach the Hub and are never saved.

## How a hands-free turn goes

```text
you speak -> ~1.5 s of quiet -> Whisper (helper) -> message sent -> Ollama replies
     ^                                                                  |
     |                                                                  v
  microphone reopens  <-  reply finished speaking  <-  reply read aloud (optional)
```

## Steps

1. Hands-free sending
   - Detect silence in the browser: recording stops after about 1.5 seconds of quiet following speech; if nothing is said for 10 seconds it stops listening instead of sending.
   - The transcript is sent straight away and shown in the chat as your message, so you can see exactly what was heard.
   - After the reply (and after it has finished being spoken, if read-aloud is on) the microphone reopens. The microphone is always closed while a reply is being spoken, so it never hears itself.
   - One clear "Stop hands-free" button ends the loop at any point; Stop on a reply still works. The two-minute limit per recording stays.
   - Empty or unreadable recordings are not sent; a short notice appears and listening resumes.

2. Read replies aloud
   - Only the answer is spoken: `qwen3`'s "thinking" text, code blocks and markup symbols are skipped. The thinking text is also folded away in the chat bubble so the answer is easy to read.
   - Speaking starts as soon as the first sentence is complete, rather than waiting for the whole reply.
   - A "Stop speaking" control, and speaking stops when you send a new message, clear the chat or leave the page.
   - Built-in voice: uses the Windows voices already on the PC, with a voice picker; works offline.

3. Chatterbox as an optional voice
   - The helper gains a "speak this sentence" ability. It is switched on only if Chatterbox and its requirements are installed in the environment the helper runs in; otherwise the helper works exactly as now and the page simply does not offer Chatterbox.
   - The page shows "Chatterbox" in the voice picker only when the helper reports it is available, with a note that it can be slow without a graphics card. If a sentence fails or takes too long, the page falls back to the built-in voice for that reply and says so.
   - The setup card gains a short "Optional: Chatterbox voice" section with the check command and install steps for a separate environment, since your current one (Python 3.14) is unlikely to support it.
   - You will need to download the updated helper file once and restart it.

4. Checks
   - Tests for the rules: silence detection decisions, sentence splitting, what is skipped when speaking, hands-free state changes (never listening while speaking), fallback to the built-in voice.
   - Preview check with the real helper and Whisper in my workspace plus a simulated microphone: a full hands-free turn (speak, auto-send, reply, listen again), stop controls, read-aloud on and off, phone width.
   - Chatterbox: I will try to run it in my workspace for a real spoken-sentence test; if it cannot be installed there, that part stays untested until you try it on your PC, and I will say so.
   - Run all tests and the build.

## What I cannot confirm from here

- Whether Chatterbox is installed and fast enough on your PC. Paste the result of the check command whenever convenient; the build does not wait for it.
- Real hands-free use with your microphone, room noise and the "small" model.

## Technical details

- `src/lib/local-voice.ts`: add `silenceDecision(levels, { quietMs: 1500, idleMs: 10000 })`, `splitSpeakable(buffer)` (sentence chunks from a streaming reply), `speakableText()` (drops `<think>…</think>`, fenced code, markdown marks), `handsFreeNext(state, event)` reducer (`idle | listening | transcribing | replying | speaking`), `parseHelperHealth` extended with `tts: boolean`.
- `src/routes/_authenticated/local-models.tsx`: `AudioContext` + `AnalyserNode` RMS meter on the recording stream for silence detection; `speechSynthesis` queue for the built-in voice; `fetch` to `POST /speak` and an `<audio>`/`AudioContext` queue for Chatterbox; `send()` accepts text directly and resolves when the reply ends; chat bubble folds `<think>` into a collapsed "Thinking" disclosure. Switches persisted in `localStorage` (preferences only, no content).
- `public/local-whisper-helper.py`: `/health` adds `tts`; `POST /speak` (`{ text }`, 600-character limit) returns WAV; Chatterbox loaded lazily on first use behind a lock, only if `import chatterbox` succeeds; `--no-tts` flag; same Host/Origin checks, nothing logged.
- Extend the Local models rule in `src/lib/AGENTS.md` to cover spoken audio. No database, permission, MCP or agent changes.
