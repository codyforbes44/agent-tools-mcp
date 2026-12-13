# Voice input for Local models

## What you will get

- A microphone button next to the message box in the Local models chat. Press it, speak, press again to stop; your words appear in the message box, ready to edit and send.
- Transcription happens on your PC with the Whisper "small" model you just downloaded. The recording goes from your browser straight to a small helper program on the same computer; the Hub never receives, stores or logs audio or text.
- Works with no internet, like the chat itself, once the helper is running.
- A "Voice input" line on the page showing whether the helper is running, with one-time setup steps and a download button when it is not.

## How it works

```text
Microphone -> browser (Local models page)
                 |  recording, on this PC only
                 v
        Whisper helper on this PC  ->  text
                 |
                 v
        message box -> Send -> Ollama (as today)
```

## What you do once on your PC

1. Download the helper file from the Local models page (one small Python file) and save it in `C:\.Dev\Whisper`.
2. Start it in PowerShell with the command shown on the page (copy button), using the Whisper environment you already have. No extra installs are needed.
3. Leave that window open while you want voice input. Allow the microphone when the browser asks.

## Steps

1. Helper program
   - A single Python file served by the Hub as a download. It uses only faster-whisper (already installed) and Python's built-in web server.
   - Listens only on this computer (`127.0.0.1:8765`), accepts requests only from the Hub's address, and offers two things: a "running" check and "transcribe this recording".
   - Loads the "small" model in the processor-friendly mode (`int8`) and keeps it loaded so each transcription is quick. Limits recordings to 25 MB.
   - Model name and port can be changed with options when starting it.

2. Local models page
   - "Voice input" status line: Ready / Not running, checked on page load and on Refresh.
   - Setup card with the download button and copyable start command, shown while the helper is not running.
   - Microphone button in the chat: recording state with a timer, a "Transcribing…" state, clear messages when the microphone is blocked, the helper is unreachable or nothing was heard. Automatic stop after 2 minutes.
   - The text is added to the message box, not sent automatically, so a mishearing can be fixed first.
   - The button is hidden when the helper is not running, so the chat looks exactly as today without it.

3. Checks
   - Tests for the page's rules: reading the helper's answers, the error messages, the recording length limit.
   - Preview check with a simulated helper and microphone at computer and phone widths: status line, setup card, record, transcribe, text lands in the message box, errors shown.
   - Run all tests and the build.
   - A real spoken test can only be done by you on your PC with the helper running, on the published Hub.

## Technical details

- `public/local-whisper-helper.py`: `http.server` + `faster_whisper.WhisperModel(model, compute_type="int8")`; `GET /health` -> `{ ok, model }`; `POST /transcribe` (raw audio body, PyAV decodes webm/ogg) -> `{ text, language, seconds }`; CORS limited to `https://tah.3bi.io` (overridable with `--origin`), answers preflight including `Access-Control-Allow-Private-Network`; `--model`, `--port` flags; file added to the offline cache list so the download works offline.
- `src/lib/local-voice.ts`: `WHISPER_BASE = "http://127.0.0.1:8765"`, `parseHealth`, `parseTranscript`, `voiceErrorHint`, `helperCommand()`, `MAX_RECORD_SECONDS = 120`.
- `src/routes/_authenticated/local-models.tsx`: `MediaRecorder` (`audio/webm;codecs=opus`, fallback to browser default), `fetch` to the helper with `AbortController`; all browser APIs inside handlers/effects.
- Same boundary as the existing Local models rule in `src/lib/AGENTS.md`: browser-to-loopback only, never proxied through server code, stored or logged, not available to agents. Extend that rule to name the helper.
- No database, permission, MCP or agent changes.

## Optional ideas

- Send automatically when you stop speaking (hands-free).
- Read replies aloud with Chatterbox through the same helper.
