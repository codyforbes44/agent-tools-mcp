# Wardcove logo

## Goal
Replace the quick placeholder currently in the header with a proper logo for Wardcove, and use it everywhere the brand appears.

## What the logo needs to say
- Wardcove is a guarded harbor: a calm, sheltered place where your AI agents are kept safe and under your control.
- It speaks to individuals first, so it should feel trustworthy and personal, not corporate or military.
- It must stay readable when tiny (browser tab, phone menu) and sit well on the Hub's dark background with the lime accent.

## Steps

1. Design two distinct concepts, each as a symbol plus the name "Wardcove":
   - Concept A, "Sheltered cove": a curved harbor wall wrapping around a small point of light, so the shape reads as both a bay and a keyhole. Friendly, rounded, close to the idea already in the header.
   - Concept B, "Ward shield": a W formed from two harbor arms that also reads as a shield or gate, with open water between them. Bolder and more geometric.
   Both use the existing lime on charcoal, with lettering that matches the site's typeface.

2. Check each result myself before showing it: the name is spelled exactly, the shape is clear at tab-icon size, nothing is clipped, and it reads on both the dark Hub background and a light background.

3. Show you both and recommend one. You pick, or ask for changes; I refine the one you choose rather than starting over.

4. Put the chosen logo in place:
   - Header and footer of the public homepage
   - Sign-in page, invitation page and the agent approval page
   - The Hub's menu
   - Browser tab icon
   - A share image (the picture shown when the link is posted in chats or social apps), which the site does not have yet

5. Check the homepage, sign-in page and Hub menu on phone and desktop sizes, and confirm the tab icon and share image load.

## What you get
- The logo on the site as described above.
- Logo files in your Files: symbol alone and symbol with name, each for dark and light backgrounds, plus a square icon.

## Good to know
- The generated logo is a picture file (PNG). For the small in-site symbol I will also redraw it as crisp line art so it stays sharp at every size; a fully editable vector of the complete logo with lettering would be a separate step if you need it for print.
- This does not include a trademark search on "Wardcove", which is still worth doing before printing or advertising the logo.

## Technical details
- Follow the logo-design and media-cli skills; generate with a high-quality image model, transparent background requested, each candidate and revision saved separately.
- Present candidates with the question card using each image's stored path.
- Replace the artwork in `src/components/marketing/WardcoveMark.tsx` (inline SVG, used by the homepage, `login.tsx`, `welcome.tsx`, the consent page and `HubShell.tsx`) and mirror it in `public/favicon.svg` per the favicon skill.
- Add a 1200x630 share image and reference it from `og:image` / `twitter:image` in `src/routes/index.tsx` only (never in `__root.tsx`), using an absolute `https://tah.3bi.io` URL.
- Save deliverables under `/mnt/documents/wardcove-logo/` and note the logo rules (colors, clear space, minimum size) in project memory.
