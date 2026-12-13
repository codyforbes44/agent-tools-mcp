# Share image for Wardcove links

## Goal
When someone posts a Wardcove link in a chat or on social apps, the preview should explain the product at a glance and look like the site. Today the homepage has a plain placeholder: the logo and tagline on a dark background.

## What I found
- Only the homepage carries a share image. The sign-in page, which people also get sent to, has none, so its preview shows text only.
- The current image has no description for screen readers and does not state its picture type, which some apps use when deciding whether to show a preview.
- The homepage title, description and address tags are already correct.

## The new image
One 1200 x 630 picture, drawn from the site's own typeface, colors and logo so it stays sharp and matches the page exactly:

```text
+------------------------------------------------------------+
| [shield] Wardcove                                          |
|                                                            |
|  One private home for          +------------------------+  |
|  every AI agent you run.       | Your agents            |  |
|                                | A  Atlas    Read only  |  |
|  Files · Secrets · Tools       | J  Juniper  Own folder |  |
|  You decide what each          | R  Rook     No access  |  |
|  agent can touch.              +------------------------+  |
|                                                            |
|  tah.3bi.io                                                |
+------------------------------------------------------------+
```

Best practices it follows:
- A short headline of about seven words in very large type, readable when the preview is shrunk to phone size.
- One product picture on the right (the same example agent panel as the homepage, with its made-up agents) so people see what it is, not just a slogan.
- Everything important kept away from the edges, because some apps crop to a square or round the corners.
- Strong contrast: off-white and lime on charcoal, with the faint grid and lime glow from the site.
- A small file, well under the size at which WhatsApp and others refuse to show a preview.
- No third-party names or logos in the picture.

## Steps
1. Draw the image and check it at full size, at phone-preview size (about 300 px wide) and cropped to a centered square.
2. Replace the homepage share image with it and add the missing details: a text description of the picture, its type and its size.
3. Give the sign-in page the same image so links to it also preview properly. Private pages (the Hub, invitations, agent dashboards) stay without one, as now.
4. Remove the old placeholder image so it is not left behind, and save the new one to your Files with the other logo files.
5. Check the homepage and sign-in page send the right preview details and that the image address loads.

## Good to know
- Previews on the live site change only after you publish. Apps that already showed the old preview keep their copy for a while; each has a "refresh preview" tool that forces an update.
- I will show you the finished image when it is done; changing the headline or the panel afterwards is quick.

## Technical details
- Render with Playwright from an HTML template (Space Grotesk and JetBrains Mono, `WARDCOVE_SHIELD_PATH`, brand tokens) at 1200x630, PNG, target under 300 KB; keep the template in `scripts/` so it can be re-rendered when the tagline changes.
- Upload with `lovable-assets create --file` to a fresh pointer in `src/assets/`, switch the import in `src/routes/index.tsx`, then delete the old pointer with `lovable-assets delete`.
- Add `og:image:alt`, `og:image:type`, `twitter:image:alt` next to the existing `og:image`, `og:image:width`, `og:image:height`, `twitter:image` on `/`; add the same image tags plus `og:url` to `/login`. Absolute `https://tah.3bi.io` URLs; nothing in `__root.tsx`.
- Record in the logo memory that share images are rendered from the template, not generated.
