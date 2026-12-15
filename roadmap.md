# Public agents-only wording and YouTube banner
- [x] Remove companion wording from public pages and descriptions; keep private features unchanged
- [x] Recreate and crop-check the YouTube banner with agents-only wording
- [x] Check public pages at phone and desktop size

# Page review, phone first
- [x] Wording matched to how the Hub behaves (plans, voice minutes, invitations, live addresses)
- [x] Phone menu on the homepage, grouped "More" sheet, 44px touch sizes, friendlier times, clearer agent, console, files, plan, connect and services pages
- [x] Checked at phone, tablet and desktop size as the owner, a new account and a temporary agent (removed)
- [ ] Agent approval page (`/.lovable/oauth/consent`) not opened — needs a real assistant connecting

# Customer Hubs and plans
- [x] Accounts, invitation codes from the waitlist, per-customer separation (database test passed, rolled back)
- [x] Plan limits enforced: agents, connected services, keys for scripts, activity history, voice minutes
- [x] Plan page (usage), admin invites and plan changes on the Waitlist page
- [ ] Signed-in check of Plan, Waitlist invites and a metered voice call — needs the owner's session and a real invited account
- [ ] Per-customer storage limit for files — not built
- [ ] Review outbound requests to customer-added services before inviting strangers
- [ ] Payments (Paddle suggested) — owner said not yet
- [ ] Confirm voice minutes (60 / 300) and connected-service counts (0 / 3 / unlimited) — assistant's proposal

# Wardcove launch
- [x] Public homepage, planned pricing and waitlist (saved in the Hub, owner emailed, Waitlist page with download)
- [x] Rename visible Hub wording and mark to Wardcove; agent-facing identifiers unchanged
- [ ] Owner Waitlist page check with the real owner session — sandbox account is not the hub owner
- [ ] Trademark search on "Wardcove", confirm the three prices, buy wardcove.ai — owner's decisions

# Conversations accessibility
- [x] Separate each conversation day's expand control from Save to Files using the existing accessible Collapsible.
- [x] Verify five simulated days on desktop/phone, keyboard operation, independent Save, search, and no nested interactive controls; 148 tests pass and fresh typecheck is build OK.
- [ ] Verify populated Conversations with the owner's real session — requester session is denied owner access; simulated checks made no saved-data changes.

# Roadmap — mobile-first refactor
- [x] Per-agent file ownership, account/storage isolation, and careful folder-name backfill (Snow 1; June 0; Wren 0; unassigned 0)
- [x] Scope MCP, forwarding, voice, dashboard files and owner directory/sharing controls
- [x] Directory tests, full 107-test suite, automatic production build, and exact backfill report
- [ ] Agent-directory signed-in browser verification — specific owner/agent session approval unavailable; no access rules weakened for testing
- [x] Snow-only Woody Ford Campaigns panel using the owner's existing file access
- [x] Campaign visibility tests, full 91-test suite, and automatic production-build result
- [ ] Snow campaign owner browser verification — blocked because owner-session approval is unavailable; requester account correctly denied owner access
- [x] Shared shell (phone bottom bar + More sheet, tablet rail, desktop sidebar)
- [x] Shared building blocks (Section, ListRow, ConfirmButton, CopyButton, ResponsiveDialog, LoadMore)
- [x] Agent pages as real routes under /me
- [x] Hide remote-server credential columns from signed-in users
- [x] Owner pages: Activity, Files, Secrets, Conversations (search/filters in URL, load more, confirms)
- [x] Owner pages: Agents and Remote servers detail pages
- [x] Overview, Connect, sign-in polish
- [x] Browser check at 390 / 820 / 1280 as owner

# Remote-content hardening
- [x] Label list_instructions and pull_conversation response text as untrusted external content
- [x] Default remote-created inbox, conversation, and knowledge files to agents-can-access off
- [x] Show external-content notes and clear file-sharing state in owner UI
- [x] Run security tests, full test suite, typecheck, and 16-tool manifest extraction
- [ ] Owner-session browser verification — blocked because specific-owner session approval is unavailable in this sandbox

# Meta model access controls
- [x] Add per-agent daily cap with default 50 and preserve existing access switches
- [x] Make every new-agent path explicitly opt out of Meta access
- [x] Enforce and log UTC-daily cap in ask_meta_model and the agent dashboard
- [x] Add usage display and owner cap control to the agent page
- [x] Run rule tests, 44-test suite, typecheck, and 16-tool MCP manifest extraction

# Gemini provider migration
- [ ] Switch summaries and voice transport to Google Gemini with existing server-only credentials
- [ ] Provide Gemini cron authentication without editing platform-generated modules; verify schedule usage
- [ ] Add integration/regression tests, run full suite, verify production build and provider calls

# Companion dashboard
- [x] Companions page: companions, their inboxes, queue of messages waiting for approval (approve, approve all, delete)
- [x] Agents only get approved inbox messages (list_instructions, mark_instructions_read)
- [x] Tests (156) and preview check with sample data at desktop and phone widths
- [ ] Owner-session check with real messages — needs the hub owner's sign-in
- [ ] Finish Asami's inbox link in the Animates app (owner step)

# Local models page
- [x] Local models page: lists Ollama models on this computer, Run opens a streamed chat (Stop, Clear, switch model), setup steps when Ollama isn't reachable
- [ ] Real chat with a model on the owner's PC — needs the owner's computer and the one-time Ollama setting

# Local models persona and knowledge
- [x] Persona and knowledge documents per model, from Hub Files or this PC, kept in the browser (checked with a stand-in for Ollama at phone and desktop size)
- [ ] Try with real Ollama, a real Hub file and with no internet on the live site — needs the owner's PC after publishing
