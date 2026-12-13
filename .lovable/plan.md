# Review and polish every page, phone first

## What I checked
I opened 24 pages at phone (390 px), tablet (820 px) and desktop (1280 px) size: the public homepage, sign-in, invitation, game panel and "page not found", and all 18 pages of the admin Hub while signed in as the Hub owner. I measured sideways scrolling, page errors, button sizes and text sizes, and read the homepage wording against how the Hub really behaves.

Good news first: no page scrolls sideways, no page crashed, the phone bottom bar and tablet rail work, and the tool count on the Connect page (17) matches the real tools. The work below is polish and accuracy, not repair.

Not seen on screen: the agent's own dashboard (`/me`, needs an agent account), the invitation page for a new customer, and the agent approval page. They share the same building blocks, so the shared fixes reach them; I will open them with a temporary test account during the work and delete it afterwards.

## Accuracy fixes (wording that doesn't match the Hub)
1. Homepage pricing: "Models on your own PC" is listed only under Personal, but nothing limits it by plan. Move it to Free so every plan shows it.
2. Homepage Free plan omits what it lacks. The Plan page says "No connected services / No voice calls / No keys for scripts" with green ticks, which reads as a benefit. Show missing items with a muted dash in both places, from one shared list.
3. "You bring your own model keys on every plan" and the Q&A answer "Yes" ignore that voice minutes are included on Personal and Pro. Reword: your own keys for chat models; voice minutes included up to the plan's monthly amount.
4. Developer section lists "Keys for scripts" without saying it is a Pro feature. Add "(Pro)".
5. "Can I use Wardcove today? Not yet" while sign-in says "Have an invitation? Create an account". Reword to "By invitation for now" so the two agree.
6. Overview page says "Files, secrets and agent identities exposed through your MCP server" under "Control plane". Replace with plain wording ("What your agents can reach, and what they did lately").
7. Connect page in preview shows a localhost address. Always show the live address (`tah.3bi.io`), which is the only one that works.

## Public pages
- Homepage on phones: the top bar only has "Sign in" and "Join", so Features, Works with, Pricing and Questions are unreachable without scrolling. Add a menu button that opens those four links.
- Footer and header text links are 20 px tall; give them a 44 px touch area.
- Waitlist form: plan and audience choices get taller touch targets; fix the "Not sure yet" chip dropping to its own line.
- Questions: keep the open/close list, add a larger tap area and a clearer open state.
- Sign-in: the page is top-heavy on phones with a blank band above the logo; centre it and enlarge the "Create an account" link.
- Game panel error and "page not found": add the logo and a link home so they don't look broken.

## Hub pages (admin and customers)
- "More" sheet on phones lists 15 pages in one grid. Group them (Agents and access / Companions and services / Account) and show admin-only pages last.
- Agent page: it has no main heading and shows the agent's name twice; merge into one header card. Dates like "13 days ago · 2026-11-29 21:33" wrap badly: show the friendly time, with the exact time on tap.
- Checkboxes for secrets and servers are 14 px and switches 36x20 with nothing around them. Make the whole row tappable (44 px) on the agent page, Files and Zapier.
- Console: when an agent has no chat access the message box, model picker and send button still look usable. Hide them and show one clear line with a link to the agent's permissions.
- Files on phones: names are cut to about 15 characters ("Asami knowledge s…"). Give the name the full row and move size, type and the share switch to a second line.
- Companions and Overview tiles: captions are cut off ("receiving me…", "held for your…"). Shorten the captions so they fit.
- Agents list: stop mixing "Connected · last seen about 1 hour ago · 2026-12-13 02:18" on three wrapped lines; one line per fact.
- Connect: the copy button sits on top of the command text; move it beside the box. Tab buttons get taller.
- Plan page: usage bars for "Unlimited" show an empty bar; replace with a plain "No limit" label.
- Remote servers: "Failing" rows (Elevenlabs, Zapier) show no reason. Add the last error in plain words and a "Check again" button on the row.
- 30 or so labels are under 11 px (mostly mono captions). Raise the minimum to 11 px on phones.

## Order of work
1. Shared pieces first (touch sizes, timestamps, page header, "More" sheet), since they fix most pages at once.
2. Public pages and wording.
3. Hub pages one by one, phone first, then tablet and desktop.
4. Re-run the same three-size sweep, plus the agent dashboard and invitation page with a temporary test account, then the tests.

## What stays untouched
Permissions, plan limits, data, the MCP tools and anything about how agents connect. This is layout and wording only.

## Technical details
- Shared: `src/components/hub/blocks.tsx` (PageHeader, tiles, row), `Timestamp.tsx`, `HubShell.tsx` (grouped More sheet, `NavItem.group`), `components/ui/checkbox` and `switch` wrappers with a 44 px hit area via a labelled row rather than resizing the control.
- Plans: one feature list with `{ text, included }` in `src/lib/waitlist-rules.ts` / `plan-rules.ts`, used by homepage `Pricing` and `/plan`; update the tests that assert plan wording.
- Homepage: mobile menu with the existing `Sheet`; anchors unchanged.
- Connect: build the MCP URL from `SITE_URL`.
- Routes touched: `index.tsx`, `login.tsx`, `welcome.tsx`, `game.panel.tsx`, `__root.tsx` (not found), and under `_authenticated/`: `dashboard`, `agents`, `agents_.$agentId`, `agents_.$agentId_.console`, `files`, `companions`, `connect`, `plan`, `remote-servers`, `zapier`; `me/*` only through shared blocks.
- Checks: Playwright sweep at 390/820/1280 for overflow, errors, controls under 44 px and text under 11 px; `bun test`; build log.

## Optional ideas
- A light theme for the public homepage.
- A short "getting started" checklist on Overview for new customers.
