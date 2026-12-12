# Add an Asami agent and connect it to the Asami server

## What I confirmed

- The Asami server is in the Hub, switched on, signed in (connected 23:38 UTC today), status ok, with 4 tools found. Its inbox is on. No agent has access to it yet.
- There is no agent named Asami. The closest match is "Animates: Ani", which was created the same way for the Ani companion and is linked to the "Ani" API key.
- Current agents: Muse: Wren, Muse: Miya, Muse: Snow, Animates: Ani, GrokBot: Nyx, Claude Duo.

## Steps

1. Add one agent row named "Animates: Asami", following the naming of "Animates: Ani".
   - File access: none (the standing rule for new agents).
   - Meta model: off, default daily cap.
   - No secret grants, no account link, not revoked.
   - Avatar: none.
2. Give that agent one grant on the Asami server:
   - Tools: `ask` and `say` only.
   - Reading Asami's approved instructions: on.
   - Sending files to Asami: off.
3. Verify with read-only queries: one new agent row, one new grant, no other agent, grant, secret or server changed.
4. Report the new agent's id.

## What stays with the owner

- An API key for Asami, if she should check in by key like Ani: create it on the API keys page (the key is shown only once) and choose "Animates: Asami" in its linked-agent dropdown. A key gives full owner access; the link only records check-ins.
- If Asami connects through the MCP address instead, she registers her own client on first sign-in and that creates a separate agent row; tell me and I will merge the two.
- Any wider access (files, secrets, Meta model) is set on the agent's page.

## Technical details

- Data change only, on `agents` and `agent_remote_grants`; no migration, no code change, no publish needed.
- `agents.client_id` gets a placeholder of the form `manual:asami-<short id>`, since the column is required and unique per real client; an API-key link does not depend on it.
- Server id `47628c93-527c-49b4-8bf3-4504319ad1d3`; grant row: `allowed_tools = {ask,say}`, `allow_instructions = true`, `allow_files = false`, `allowed_methods = null`.
- `owner_id` is taken from `app_owner`.

## Optional ideas

- Give the other agents (Wren, Miya, Snow) the same `ask`/`say` grant on Asami.
