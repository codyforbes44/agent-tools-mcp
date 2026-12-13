# Local Models page

## What you get

A new **Local models** page in the Hub menu that shows every model installed in Ollama on the computer you are using, with a **Run** button that opens a chat with that model inside the Hub.

## How it works

- The page asks Ollama on the same computer for its installed models and lists them automatically. Installing or removing a model in Ollama changes the list after pressing **Refresh**; nothing has to be typed into the Hub.
- Each model shows its name, size, family, parameter size and when it was last changed (for example `qwen3:1.7b`, 1.4 GB).
- **Run** opens a chat panel for that model: replies appear word by word, with Stop, Clear and a model switcher. The conversation lives only on that page and is gone when you leave or clear it.
- Only chat models get a Run button. Speech tools such as Chatterbox and Whisper are not in Ollama, so they will not appear.
- A status line shows whether Ollama is reachable. When it is not, the page shows the fix instead of an empty list.

## One-time setup on your PC

Ollama refuses requests from websites until told otherwise. The page will show these steps with a copy button:

1. In PowerShell: `setx OLLAMA_ORIGINS "https://tah.3bi.io"`
2. Quit Ollama from the tray icon and start it again.
3. Open the Local models page in Chrome or Edge on that PC and allow the "access devices on your local network" prompt if it appears.

## Privacy and limits

- Messages go straight from your browser to Ollama on your PC. The Hub's servers never see them, and nothing is saved or logged.
- The page works only on the computer where Ollama runs. On your phone or another computer it will say no local models were found.
- Agents cannot use these models, and none of their permissions, secrets or files change.
- The page is for the owner only, like the rest of the Hub menu.

## Checks

- Tests for the listing and chat rules (reading the model list, showing sizes, trimming long conversations, error wording).
- A preview check at computer and phone widths using a simulated Ollama, since this workspace cannot reach your PC. The first real chat with `qwen3:1.7b` is yours to try after publishing.

## Technical details

- New route `src/routes/_authenticated/local-models.tsx`, nav entry in `AppShell.tsx` (icon `Cpu`), between Agents and Remote servers.
- `src/lib/local-models.ts` (pure, tested): `parseOllamaTags`, `formatBytes`, `trimHistory`, `ollamaErrorHint`, base URL constant `http://127.0.0.1:11434`.
- Browser-only fetches inside effects/handlers (no loader, no server function): `GET /api/tags` for the list, `POST /api/chat` with `stream: true`, NDJSON read via `ReadableStream`, `AbortController` for Stop and unmount cleanup (block-bodied effects).
- Loopback over HTTP is allowed from an HTTPS page; Chrome may show its local-network permission prompt. No CSP is set in the app, so no header change is needed.
- No schema, migration, secret, MCP tool or dependency changes. Add one rule to `src/lib/AGENTS.md`: local model chat is browser-to-loopback only and never proxied through server code.

## Optional ideas

- A custom Ollama address field (for a non-default port), saved in this browser only.
- Later: a public address so other devices and hub-hosted agents can use a local model.
