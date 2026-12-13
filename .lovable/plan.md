# Hub-hosted agents with an assigned model

## What I confirmed

- Agents are only created when an outside client connects (or by me, by hand). There is no "New agent" button and no way to give an agent a model.
- Typed chat today is either the Meta model (one shared key) or xAI (one shared key), each behind its own switch.
- Your vault holds `DEEPSEEK_API_KEY` (granted to no one), plus xAI and Gemini keys. Vault values are encrypted and only decrypted in server code.

## What you get

1. A "New agent" button on the Agents page for an agent that lives in the Hub and needs no outside connection. You give it a name; it starts with no file access, no secrets, no remote servers and the Meta model off, like every new agent.
2. A "Model" section on every agent's page with three choices:
   - Provider: DeepSeek, xAI or Gemini.
   - Model name, with the provider's usual one filled in.
   - Key: one of your vault secrets.
   The model only works while that secret is also granted to the agent in its Secrets list. Removing the grant, or clearing the model, stops it at once.
3. Chat with the assigned model:
   - In your console as a "Talk · <model name>" action, selected automatically when it is the agent's only action.
   - On the agent's own dashboard Tools page, if the agent has a sign-in account.
   - Conversation only: no file or tool access. The chat keeps its context until you leave the page.
4. The same guardrails as Meta and xAI: refused with a clear message when no model is assigned, the key is not granted, or the agent is revoked; counted against the agent's daily cap (console and dashboard share one count, separate from Meta and xAI); every attempt logged without the message text.
5. The first hub-hosted agent, created for you: named "Hub Agent" (rename it any time), model DeepSeek, key `DEEPSEEK_API_KEY`, with that one secret granted to it. Nothing else is granted.

## Key handling

- The key is read from the vault and decrypted on the server for each call. It is never sent to the browser or returned in a chat reply.
- Granting a key to an agent also lets that agent read the value through its own tools, as with any granted secret. That is the "secrets access" you asked for; if you would rather the agent use the model without being able to read the key, say so and I will make the model assignment its own permission instead.
- Protected keys (the Meta key and the shared xAI key) cannot be picked as an agent's model key, because they can never be granted.

## Steps

1. Database: add the agent's model settings (provider, model name, key reference) and a marker for hub-hosted agents.
2. Server: one model-chat helper for the three providers; console and dashboard chat actions with the checks above.
3. Screens: "New agent" dialog, "Model" section on the agent page, chat action in the console, chat box on the agent dashboard, a "Hub-hosted" label on the agent card.
4. Create "Hub Agent" with DeepSeek and grant it `DEEPSEEK_API_KEY`.
5. Tests for the rules; run all tests and the build; send one real DeepSeek message through the console path if I can reach it, otherwise report it untested.
6. Publish.

## What stays unchanged

- Existing agents, grants, secrets, the Meta model and xAI chat. The outside connection (MCP) tools are untouched, so the tool list agents see does not change.

## Technical details

- Migration: `agents.kind text not null default 'client' check in ('client','hosted')`, `agents.model_provider text null check in ('deepseek','xai','gemini')`, `agents.model_id text null`, `agents.model_secret_id uuid null references secrets(id) on delete set null`. Hosted rows get `client_id = 'hosted:<uuid>'` to satisfy the required unique column; `resolveAgent` never matches that prefix.
- `src/lib/agent-model-rules.ts` (pure, tested): provider list with base URL and default model id, `agentModelRefusal(agent, granted, secretName)`, cap refusal, activity tool names `console|dashboard: ask_agent_model`, history trimming (reuse the xAI helper).
- `src/lib/agent-model.server.ts`: loads the secret row via the caller's user-scoped client after confirming a `secret_grants` row, decrypts with `decryptSecret`, calls the provider's OpenAI-compatible chat completions endpoint (DeepSeek `api.deepseek.com`, xAI `api.x.ai/v1`, Gemini's OpenAI-compatible endpoint), 60 s timeout, capped reply. Model ids are checked against each provider's model list before I set defaults. Errors logged server-side without the key.
- `agent-console.server.ts`: `runConsoleAgentModel` (owner console and dashboard via `logAs`); functions `consoleAskAgentModel`, `askMyAgentModel`; owner-only `createHostedAgent` server function with name validation.
- UI: `agents.tsx` (button, label), `AgentEditor.tsx` (Model section), console route (mode `model`), `me/tools.tsx` (chat box, reusing the xAI chat component with a label prop), `hub-queries.ts`/`agent-queries.ts` selects.
- `isProtectedSecret` blocks protected names in the key picker and in `agentModelRefusal`.
- Memory and `src/lib/AGENTS.md` get one rule each.

## Optional ideas

- Let the assigned model use the agent's files and granted tools, as voice does.
- Use the assigned model for the agent's live voice persona.
- Move Nyx's xAI chat onto this same per-agent model setting, so there is one switch instead of two.
