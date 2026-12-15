# The Wardcove animated link preview

## What you get
A new short looping clip that plays when a Wardcove link is sent in Apple Messages, replacing the current one. Every other app (X, LinkedIn, WhatsApp, Slack, Facebook) keeps showing the still picture, because those apps don't play clips in previews.

## Where things stand today
- The homepage and sign-in page already carry a still picture and a 5-second clip (1200x630, about 212 KB, no sound).
- In the current clip the three example agents slide out of the panel and back in. It moves, but it doesn't tell the Wardcove story and the logo never takes part.

## The new clip
One idea, readable at thumbnail size: **agents come in from open water and are sheltered behind the shield.**

```text
0.0s  The finished picture: headline left, "Your agents" panel right
0.6s  The shield in the logo draws itself closed around its dot, with a soft lime pulse
1.2s  Atlas, Juniper and Rook arrive one by one and settle into the panel
2.6s  Each agent's access label lights up in turn (the "you decide what each one sees" moment)
4.0s  A slow lime sweep along the panel edge, everything at rest
5.0s  Back to the exact opening picture, so the loop has no visible jump
```

## Practices it follows
- Opens and closes on the still picture, so an app that grabs only the first frame shows the right thing, and the loop is seamless.
- The headline stays put and readable the whole time; only the logo and panel move.
- No added captions or title cards, since Messages prints the page title under the clip.
- Same made-up example agents as the still, no other companies' names, nothing private.
- No sound, 4 to 6 seconds, under 1 MB so it loads on a phone connection.
- Smooth, slow motion with no flashing.
- Only on the homepage and sign-in page; private pages keep none.

## Steps
1. Make the clip from the same drawing as the still picture, so the two always match.
2. Check frames across the clip at full size and at phone-preview size, plus the join between last and first frame.
3. Swap it in for the current clip on the homepage and sign-in page and remove the old one.
4. Confirm both pages point to the new clip and that it loads, and that the still picture is untouched for every other app.
5. Save a copy in your Files next to the logo set and show it to you here.

## What I can't check
I can't open Apple Messages, so the final proof is sending yourself the link after you publish. Messages may keep the old preview for a link it has already shown; a new conversation or adding `?v=2` to the link forces a fresh one.

## Technical details
- Produced with the animated-video sub-agent against the dev server, output to `/mnt/documents/videos/wardcove-link-preview/`; H.264, yuv420p, `-movflags +faststart`, 1200x630, 30 fps, no audio track.
- Upload as a new asset pointer, switch the import in `src/lib/share-image.ts`, then delete the old asset with `lovable-assets delete`. The `og:video*` tags and the still `og:image`/`twitter:image` tags stay as they are.
- If the still needs a small change to match frame one, re-render it with `scripts/render-share-image.py` and replace its asset the same way.
- Update the clip line in the logo memory to describe the new motion.

## Optional ideas
- A square 1080x1080 version of the same clip for posting on X or Instagram.
