# Wardcove: public homepage, pricing and waitlist

## Goal
Give the Hub a public face under the name Wardcove that explains what it does, shows planned pricing and collects waitlist sign-ups. No billing and no change to the one-owner design.

## What visitors will see
The front address stops sending everyone to sign-in and shows a homepage instead. A "Sign in" link in the header still leads to the Hub.

Sections, top to bottom:

1. Header: Wardcove mark, links to Features, Pricing, Questions, plus "Sign in" and "Join the waitlist".
2. Opening: "One private home for every AI agent you run." A short line underneath, the waitlist button, and an example panel of the Hub.
3. The problem: keys pasted into chats, agents that can reach everything, no record of what they did.
4. Three promises: each agent gets only what you grant; every action is recorded; secrets stay locked away.
5. What's inside: files per agent, secret vault, permissions, activity record, companions inbox with approval, voice and chat console, connected outside services, models on your own PC.
6. How it works: add an agent, choose what it can use, watch what it does.
7. For developers: one address to connect an agent, keys for scripts, per-tool permissions, full call history.
8. Trust: how secrets are protected, what can be revoked, what is never shared. Only statements that are true of the Hub today; no certifications or customer claims.
9. Pricing (marked "planned, may change"): Free with 2 agents; Personal about $15 a month with 10 agents, voice and companions; Pro about $49 a month with unlimited agents, longer history and keys for scripts. Every button joins the waitlist and records which plan interested the visitor.
10. Questions and answers.
11. Closing waitlist form and footer.

The example panels use made-up sample agents and data, labeled as examples, so none of your real agents, files or activity appear publicly.

## Waitlist
- Form: email (required), name (optional), "I'm using it for" (myself / building for others), plan of interest, optional note.
- Each sign-up is saved in the Hub. A repeated email is accepted quietly without a second entry.
- New "Waitlist" page in the Hub for you: total count, newest first, which plan each person wanted, download as a spreadsheet file, delete with confirmation.
- Visitors can only submit; they can never read the list.

## Branding
- Rename what people see from "Agent Resource Hub" to "Wardcove": page titles, sign-in page, the Hub's header, the agent approval page and share previews.
- Keep the current dark look with the single lime accent and the existing typefaces.
- New mark: a simple harbor/keyhole shape in the lime accent, used in the header and as the browser tab icon.
- Voice: calm and plain ("You decide what each agent can touch").

## Not included
- Payments, subscriptions or accounts for other people.
- Any change to agent connections: connected agents and outside services keep working under their current addresses and identifiers.
- Buying wardcove.ai. The homepage goes live at tah.3bi.io; the new address can be connected whenever you buy it.

## Things for you to do
- Run a trademark search on "Wardcove" before spending on the name.
- Confirm or change the three planned prices.
- Optional: choose an email address for this project so each waitlist sign-up also emails you. Without it, sign-ups are saved and visible on the Waitlist page only.

## Optional ideas
- A lighter color variant for the public page.
- A short demo video of the voice console.
- A confirmation email to people who join.

## Technical details
- `src/routes/index.tsx`: replace the redirect to `/dashboard` with the homepage; sections as components under `src/components/marketing/`. Server-rendered, own `head()` with title, description, share image and SoftwareApplication structured data; add a sitemap and update `public/robots.txt` (seo-head skill).
- Rename visible strings in `src/lib/head.ts`, `src/routes/login.tsx`, `src/routes/__root.tsx`, `src/components/hub/AppShell.tsx` and the consent page. Leave identifiers in `src/lib/mcp/index.ts`, `remote-oauth.server.ts`, `live-relay.server.ts` and `xai-model-rules.ts` unless they are display-only, and bump `MCP_BUILD_MARKER` if anything under the MCP path changes.
- Migration: `public.waitlist_signups` (`email`, `name`, `audience`, `plan_interest`, `note`, `created_at`), unique index on `lower(email)`, RLS on, owner-only select/delete via `is_owner()`, no anonymous read. Insert through a public server route with validation, length caps and a hidden trap field, following the supabase-server-clients and lead-capture-forms skills; the route returns no data.
- Owner page `src/routes/_authenticated/waitlist.tsx` using `HubShell` and `hub/blocks.tsx`, plus a nav entry.
- Offline cache: make sure `/` is not served from the remembered-owner fallback; signed-out visitors must always get the homepage.
- Tests: waitlist input rules (valid email required, duplicates collapse, caps) beside the existing tests. Check the homepage and form in the browser at 390 and 1280 px, submit one test entry, confirm the row, then delete only that row.
- Record the brand and waitlist rules in `AGENTS.md`.
