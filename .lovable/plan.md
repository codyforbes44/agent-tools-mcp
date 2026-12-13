# "Proven integrations" on the homepage

## Goal
Show visitors that Wardcove already works with real assistants, using the four that are connected and in use in your own Hub (the 3biio@proton.me account): Claude Duo, Grok Bot, Meta Muse and Animates.AI.

## What I found in your Hub
Each of the four has real, successful use on record, so the homepage can say "proven" honestly:

| Integration | In your Hub as | What is on record |
| --- | --- | --- |
| Claude Duo | Claude Duo | Connected on its own and read its file list and instructions; last active today |
| Grok Bot | GrokBot: Nyx | Connected on its own; typed chat through the Hub answered; a voice call started and ended |
| Meta Muse | Muse: Wren, Miya, Snow | Three assistants, each signed in with its own account and checking in |
| Animates.AI | Animates: Ani, Asami | Companions reached through the Hub; Asami answered real questions |

## What gets added
1. A new homepage section, placed right after "How it works" and before the developer section, titled along the lines of "Already working with the assistants people use."
2. Four cards, one per integration. Each shows the name, how it connects in plain words (signs in by itself, signs in with its own account, or is reached through Wardcove as a companion), and one line on what it does there, for example "Reads only the files it was given" or "Messages wait for your approval."
3. A short line under the cards: "Tested in a working Wardcove Hub. Any assistant that speaks the Model Context Protocol can connect the same way."
4. A small note that the names belong to their owners and Wardcove is not affiliated with or endorsed by them.
5. A "Works with" link in the top menu on wide screens, and a mention in the Q&A answer about which assistants are supported.
6. The made-up agents in the example panel at the top stay as they are, still marked "Example".

## What it will not do
- No private details: no email addresses, client IDs, file names, message contents or activity counts from your Hub appear on the page. The section is fixed text, not a live readout of your account.
- No company logos. Using Anthropic, xAI, Meta or Animates logos needs their permission, so the cards use the names with a simple icon in the Wardcove style. I can add logos later if you have permission or supply the files.
- No changes to sign-in, permissions, agents or data.

## Check
Open the homepage at desktop and phone sizes, confirm the four cards read well, nothing overflows, and the menu link jumps to the section.

## Worth confirming
- The cards use the public product names (Claude, Grok, Meta AI / Muse, Animates). Tell me if you want the exact labels "Claude Duo", "Grok Bot", "Meta Muse" and "Animates.AI" shown as written; that is what I will use unless you say otherwise.
- The new section reaches the live site only after you publish.

## Technical details
- Add an `Integrations` section component to `src/components/marketing/sections.tsx` with a static `INTEGRATIONS` array (name, connection style, proof line, lucide icon); render it in `src/routes/index.tsx` between `HowItWorks` and `Developers` with `id="integrations"` and `scroll-mt-20`.
- Add the nav anchor (`hidden md:inline`) and update the relevant entry in `Questions`.
- Static content only: no server function, no query against `agents` or `activity_log` from the public page.
- Save the list of proven integrations and the no-logos, no-private-details rule to project memory.
