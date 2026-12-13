"""Local Whisper helper for the Agent Resource Hub's "Local models" page.

Runs on your own computer and turns a short recording into text with faster-whisper.
The Hub page in your browser sends the recording straight to this program on the same
computer; nothing is sent to the Hub or anywhere else, and nothing is saved.

Start it (PowerShell), then leave the window open:

    C:\\.Dev\\Whisper\\.venv\\Scripts\\python.exe local-whisper-helper.py

Options:
    --model small          Whisper model name or folder (default: small)
    --port 8765            Port on this computer (default: 8765)
    --origin https://...   Extra site allowed to use the helper (can be repeated)
    --no-tts               Never offer the Chatterbox voice

Spoken replies with Chatterbox are offered only when the "chatterbox-tts" package is installed in the
same Python environment; without it the helper only transcribes.
"""

import argparse
import importlib.util
import io
import json
import time
import wave
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from threading import Lock

MAX_BYTES = 25 * 1024 * 1024
MAX_SPEAK_CHARS = 600
DEFAULT_ORIGINS = ["https://tah.3bi.io"]


def main():
    parser = argparse.ArgumentParser(description="Local Whisper helper for the Hub's Local models page")
    parser.add_argument("--model", default="small")
    parser.add_argument("--port", type=int, default=8765)
    parser.add_argument("--origin", action="append", default=[])
    parser.add_argument("--compute-type", default="int8")
    parser.add_argument("--no-tts", action="store_true")
    args = parser.parse_args()

    origins = set(DEFAULT_ORIGINS + args.origin)
    hosts = {f"127.0.0.1:{args.port}", f"localhost:{args.port}"}

    print(f"Loading Whisper model '{args.model}' ({args.compute_type})...", flush=True)
    from faster_whisper import WhisperModel

    model = WhisperModel(args.model, compute_type=args.compute_type)

    import av  # both come with faster-whisper
    import numpy as np

    def decode(data):
        """Any common recording format -> 16 kHz mono samples, the form Whisper expects."""
        resampler = av.AudioResampler(format="s16", layout="mono", rate=16000)
        chunks = []
        with av.open(io.BytesIO(data), mode="r") as container:
            for frame in container.decode(audio=0):
                for out in resampler.resample(frame):
                    chunks.append(out.to_ndarray().reshape(-1))
            for out in resampler.resample(None):
                chunks.append(out.to_ndarray().reshape(-1))
        if not chunks:
            return np.zeros(0, dtype=np.float32)
        return np.concatenate(chunks).astype(np.float32) / 32768.0
    lock = Lock()  # one transcription at a time

    def has_module(name):
        try:
            return importlib.util.find_spec(name) is not None
        except (ImportError, ValueError):
            return False

    tts_available = not args.no_tts and has_module("chatterbox") and has_module("torch")
    tts = {"model": None}
    tts_lock = Lock()

    def speak(text):
        """Text -> WAV bytes with Chatterbox. Loaded on first use so starting the helper stays quick."""
        with tts_lock:
            if tts["model"] is None:
                import torch
                from chatterbox.tts import ChatterboxTTS

                device = "cuda" if torch.cuda.is_available() else "cpu"
                print(f"Loading Chatterbox voice on {device} (first use only)...", flush=True)
                tts["model"] = ChatterboxTTS.from_pretrained(device=device)
                print("Chatterbox voice ready.", flush=True)
            voice = tts["model"]
            samples = voice.generate(text).detach().cpu().numpy().reshape(-1)
            pcm = (np.clip(samples, -1.0, 1.0) * 32767.0).astype("<i2")
            out = io.BytesIO()
            with wave.open(out, "wb") as w:
                w.setnchannels(1)
                w.setsampwidth(2)
                w.setframerate(int(voice.sr))
                w.writeframes(pcm.tobytes())
            return out.getvalue()

    class Handler(BaseHTTPRequestHandler):
        server_version = "LocalWhisperHelper/1"

        def log_message(self, fmt, *a):  # keep the window quiet; never print what was said
            pass

        def _allowed(self):
            """Only this computer's address, and only the Hub's page (or no page at all, e.g. a test from PowerShell)."""
            if self.headers.get("Host", "") not in hosts:
                return False
            origin = self.headers.get("Origin")
            return origin is None or origin in origins

        def _send(self, status, body=None):
            data = json.dumps(body).encode("utf-8") if body is not None else b""
            self.send_response(status)
            origin = self.headers.get("Origin")
            if origin in origins:
                self.send_header("Access-Control-Allow-Origin", origin)
                self.send_header("Vary", "Origin")
                self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
                self.send_header("Access-Control-Allow-Headers", "Content-Type")
                self.send_header("Access-Control-Allow-Private-Network", "true")
                self.send_header("Access-Control-Max-Age", "600")
            self.send_header("Cache-Control", "no-store")
            if body is not None:
                self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)

        def _send_bytes(self, status, content_type, data):
            self.send_response(status)
            origin = self.headers.get("Origin")
            if origin in origins:
                self.send_header("Access-Control-Allow-Origin", origin)
                self.send_header("Vary", "Origin")
            self.send_header("Cache-Control", "no-store")
            self.send_header("Content-Type", content_type)
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)

        def do_OPTIONS(self):
            self._send(204 if self._allowed() else 403)

        def do_GET(self):
            if not self._allowed():
                return self._send(403, {"error": "This site is not allowed to use the helper."})
            if self.path.split("?")[0] == "/health":
                return self._send(200, {"ok": True, "model": args.model, "tts": tts_available})
            self._send(404, {"error": "Not found."})

        def do_POST(self):
            if not self._allowed() or self.headers.get("Origin") is None and self.headers.get("Sec-Fetch-Site"):
                return self._send(403, {"error": "This site is not allowed to use the helper."})
            path = self.path.split("?")[0]
            if path not in ("/transcribe", "/speak"):
                return self._send(404, {"error": "Not found."})
            try:
                length = int(self.headers.get("Content-Length", "0"))
            except ValueError:
                length = 0
            if path == "/speak":
                if not tts_available:
                    return self._send(404, {"error": "The Chatterbox voice is not installed for this helper."})
                if length <= 0 or length > 16 * 1024:
                    return self._send(400, {"error": "Nothing to speak."})
                try:
                    text = json.loads(self.rfile.read(length).decode("utf-8")).get("text", "")
                except (ValueError, AttributeError):
                    text = ""
                if not isinstance(text, str) or not text.strip() or len(text) > MAX_SPEAK_CHARS:
                    return self._send(400, {"error": "Nothing to speak, or the text is too long."})
                try:
                    data = speak(text.strip())
                except Exception as e:
                    print(f"Could not speak a sentence: {type(e).__name__}", flush=True)
                    try:
                        import perth

                        if perth.PerthImplicitWatermarker is None:
                            print('Chatterbox is missing a requirement. Run: pip install "setuptools<81" and restart the helper.', flush=True)
                    except Exception:
                        pass
                    return self._send(500, {"error": "Chatterbox could not speak that."})
                return self._send_bytes(200, "audio/wav", data)
            if length <= 0:
                return self._send(400, {"error": "No recording received."})
            if length > MAX_BYTES:
                return self._send(413, {"error": "Recording is too large (25 MB limit)."})
            audio = self.rfile.read(length)
            started = time.time()
            try:
                samples = decode(audio)
                with lock:
                    segments, info = model.transcribe(samples, vad_filter=True)
                    text = " ".join(s.text.strip() for s in segments).strip()
            except Exception as e:  # unreadable audio and the like
                print(f"Could not transcribe a recording: {type(e).__name__}", flush=True)
                return self._send(422, {"error": "Could not read that recording."})
            self._send(200, {"text": text, "language": info.language, "seconds": round(time.time() - started, 2)})

    server = ThreadingHTTPServer(("127.0.0.1", args.port), Handler)
    print(f"Ready. Listening on http://127.0.0.1:{args.port} for: {', '.join(sorted(origins))}", flush=True)
    print(f"Chatterbox voice: {'available' if tts_available else 'not installed (the page uses the built-in voice)'}", flush=True)
    print("Leave this window open while you use voice input. Press Ctrl+C to stop.", flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("Stopped.")


if __name__ == "__main__":
    main()
