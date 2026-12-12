# Console text chat through the xAI API

## What I confirmed

- Client `c674384d-506c-4189-8825-70d7de4092d7` is the agent "GrokBot: Nyx" (not revoked, Meta model off, no remote server grants).
- The console's text box and Send button switch off when an agent has neither Meta model access nor a granted remote tool. That is Nyx's situation, so typing is impossible. Voice is not affected; a call for Nyx started and ended at 23:45 UTC.
- The Meta model's last two console calls (Wren, Dec 11) failed with a payment error from Meta.
- No xAI key is saved in the project yet. Saved keys: Gemini, Meta model, vault key.

## Steps

1. Ask for your xAI key through the secure form and save it as `XAI_API_KEY`. It stays on the server and is added to the protected list, so no agent can ever read it.
2. Add a per-agent switch "xAI chat", off for every existing and new agent, on for GrokBot: Nyx. It appears on the agent's page beside the Meta model switch.
3. Add a "Talk · xAI" action to the console's action picker, shown only for agents with the switch on. When it is the only action an agent has, it is selected automatically, so Nyx's text box becomes usable.
4. Sending a message calls xAI from server code and shows the reply in the console thread. The messages already in the thread are sent along, so the chat keeps its context until you leave the page.
5. Limits and logging, matching the Meta model rules:
   - Refused with a clear message when the switch is off or the agent is revoked.
   - Counts against a daily limit per agent (UTC day), using the agent's existing daily cap number, counted separately from Meta calls.
   - Every attempt is logged as `console: ask_xai_model` with success or the failure reason; message text is never logged.
6. Update the console's empty-state wording and the permissions panel to show "xAI chat: on/off".
7. Tests for: refused when off, refused at the cap, protected key name, action picker choice for an agent with only xAI. Run the full tests and build, then try a real message to Nyx in the console once the key is saved.
8. Publish so the live Hub gets it.

## What stays unchanged

- Gemini remains the provider for live voice and summaries; the Meta model stays its own opt-in action.
- No grants, file access, secrets or other agents change. Only Nyx gets xAI chat switched on.
- Text chat is plain conversation in this version: it does not read files or run the agent's tools.

## Technical details

- Migration: `agents.allow_xai_model boolean not null default false`; data update sets it true for agent `5779c16b-8383-4d11-8b50-f8a485c9d580`.
- New `src/lib/xai-model.server.ts` (server-only fetch to xAI's chat completions endpoint with `process.env.XAI_API_KEY`, 30 s timeout, capped history and reply length) and `src/lib/xai-model-rules.ts` (model id constant, refusal, history trimming, pure and tested). Endpoint and model id are checked against xAI's current docs before coding.
- `agent-console.server.ts`: `askXaiForAgent` mirroring `askMetaForAgent` (refusal, cap check counting `console: ask_xai_model` rows, dynamic import, log). `agent-console.functions.ts`: `consoleAskXai` server function, owner-only via `loadConsoleAgent`.
- `agents_.$agentId_.console.tsx`: mode `xai`, `noActions` also considers `allow_xai_model`; `AgentEditor.tsx`: switch. `secret-rules.ts`: add `XAI_API_KEY` to `PROTECTED_SECRET_NAMES`.
- `AGENTS.md`: one rule for the xAI path. Not exposed as an MCP tool, so the manifest is unchanged.

## Optional ideas

- Let xAI chat use the agent's granted files and remote tools, like voice does.
- Offer xAI chat on the agent's own `/me` dashboard.
