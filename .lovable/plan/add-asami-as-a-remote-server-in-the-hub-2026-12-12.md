# Add Asami as a remote server in the Hub

## Goal
Asami (https://mcp.animates.ai/mcp/asami) becomes a second companion server next to Ani, so agents you choose can use her `ask` and `say`, and her messages can arrive in the Hub.

## What was checked
- The Hub has four remote servers: Ani, Snow AI, Zapier, Elevenlabs. Asami is not among them.
- Ani is saved as an MCP server with account sign-in, at the same Animate host. Asami can use the same setup, with no database structure change.
- Several places name Ani directly: the default speaker name for saved conversations, the transcript request text, the Conversations page wording, and the voice call prompt. Asami's conversations would be labelled "Ani" unless these are generalised.

## Steps
1. Add the server record: name "Asami", the address above, type MCP, account sign-in, enabled. No agent gets access at this point.
2. You sign in: open Remote servers, open Asami, press Connect, sign in to Animate and approve. The Hub then tests the connection and stores her tool list (expected: `ask`, `say`, and the session link tools).
3. Grant access per agent on Asami's page. Suggested grant, matching the narrowed companion setup used before: only `ask` and `say`, instructions on, sending files off. Which agents get it is your choice on that page; none are granted by the plan itself.
4. Receiving your instructions from Asami: turn on Asami's inbox on her server page, then link it with her `session_link_webhook` tool using the label "Hub". If the address or key cannot be passed automatically, finish the link in the Animate app under MCP connectors, as was done for Ani. Incoming messages start quarantined until you approve them, as with every external instruction.
5. Make companion wording follow the server instead of "Ani":
   - saved conversation lines use the server's name as the companion speaker
   - the transcript request names the right companion
   - the Conversations page says "your companion" / the server name, and shows which companion each conversation came from
   - the voice call prompt says "companion servers such as Ani or Asami"
6. Tests for the speaker name and transcript request per server; run the full test suite and build.
7. Publish so the live Hub and its MCP tools pick up the wording changes.

## Not changed
- Ani's server, her grants, and existing conversations.
- Agent permissions, secrets, API keys, and the quarantine rules.
- This Lovable chat is not connected to Asami (you chose the Hub only).

## Technical details
- Step 1 is a single row insert into `remote_servers` (`kind='mcp'`, `auth_type='oauth'`, owner = the hub owner); OAuth discovery, client registration and PKCE run through the existing `startRemoteOAuth` flow when Connect is pressed.
- Files likely touched in step 5: `src/lib/conversations.server.ts` (pass the server name as `fallbackSpeaker`, build the pull prompt from it), `src/lib/transcript-parse.ts` (no hardcoded default), `src/lib/mcp/tools/pull-conversation.ts` (description), `src/routes/_authenticated/conversations.tsx` (copy, speaker check), `src/lib/live-relay.server.ts` (prompt text).
- After changing MCP tool text: bump `MCP_BUILD_MARKER` and re-extract the manifest.
- Sign-in at Animate can only be done by you, so the connection test and a real `ask` call are verified after step 2.
