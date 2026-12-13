"""Renders the Wardcove link-preview image (1200x630 PNG).

Usage: python3 scripts/render-share-image.py /tmp/wardcove-share.png
Then upload with `lovable-assets create --file` to a fresh pointer and switch the import in src/lib/share-image.ts.
Keep the shield path, tagline and example agents in step with WardcoveMark.tsx, brand.ts and sections.tsx.
"""
import asyncio, sys
from playwright.async_api import async_playwright, expect

SHIELD = "M12 5.5H8.5a3 3 0 0 0-3 3V15c0 3.4 1.5 5.8 4.1 8L16 28l6.4-5c2.6-2.2 4.1-4.6 4.1-8V8.5a3 3 0 0 0-3-3H20"
AGENTS = [("A", "Atlas", "Research assistant", "Files: Read only", "#b9f03a"),
          ("J", "Juniper", "Inbox helper", "Files: Own folder", "#22b8c7"),
          ("R", "Rook", "Coding agent", "Files: No access", "#b79cf5")]
rows = "".join(f'''<div class="row"><span class="av" style="background:{c}">{i}</span>
<div><div class="nm">{n} <span class="rl">· {r}</span></div><span class="chip">{f}</span></div></div>''' for i, n, r, f, c in AGENTS)

HTML = f'''<html><head>
<link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500&family=Space+Grotesk:wght@500;600;700&display=swap" rel="stylesheet">
<style>
*{{box-sizing:border-box}}
body{{margin:0;width:1200px;height:630px;background:#0f1013;color:#f5f5f0;font-family:"Space Grotesk",sans-serif;overflow:hidden;position:relative}}
.grid{{position:absolute;inset:0;background-image:linear-gradient(rgba(255,255,255,.035) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.035) 1px,transparent 1px);background-size:42px 42px}}
.glow{{position:absolute;right:-160px;top:-120px;width:820px;height:820px;border-radius:50%;background:radial-gradient(closest-side,rgba(185,240,58,.20),rgba(185,240,58,0))}}
.wrap{{position:absolute;inset:0;padding:64px 72px;display:grid;grid-template-columns:600px 1fr;column-gap:44px;grid-template-rows:auto 1fr auto}}
.brand{{grid-column:1/3;display:flex;align-items:center;gap:16px;font-size:38px;font-weight:700;letter-spacing:-1px}}
.left{{align-self:center}}
h1{{margin:0;font-size:68px;line-height:1.04;font-weight:700;letter-spacing:-2.4px}}
h1 em{{font-style:normal;color:#b9f03a}}
.sub{{margin-top:26px;font-size:30px;line-height:1.3;color:#b9bcc4;font-weight:500}}
.url{{grid-column:1/3;font-family:"JetBrains Mono",monospace;font-size:22px;color:#8d9099}}
.panel{{align-self:center;border:1px solid rgba(185,240,58,.45);border-radius:20px;background:#17181c;box-shadow:0 0 70px rgba(185,240,58,.16)}}
.ph{{padding:16px 24px;border-bottom:1px solid #2a2c33;font-family:"JetBrains Mono",monospace;font-size:19px;color:#9a9da6}}
.row{{display:flex;align-items:center;gap:18px;padding:18px 24px;border-bottom:1px solid #2a2c33}}
.row:last-child{{border-bottom:0}}
.av{{width:54px;height:54px;border-radius:50%;display:flex;align-items:center;justify-content:center;color:#17240a;font-weight:700;font-size:26px;flex:none}}
.nm{{font-size:26px;font-weight:600;white-space:nowrap}}
.rl{{font-weight:500;color:#9a9da6;font-size:21px}}
.chip{{display:inline-block;margin-top:7px;background:#25272e;color:#b9bcc4;border-radius:6px;padding:3px 10px;font-size:18px}}
</style></head><body>
<div class="grid"></div><div class="glow"></div>
<div class="wrap">
  <div class="brand"><svg viewBox="0 0 32 32" width="54" height="54" fill="none" stroke="#b9f03a" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"><path d="{SHIELD}"/><circle cx="16" cy="14" r="2.7" fill="#b9f03a" stroke="none"/></svg>Wardcove</div>
  <div class="left"><h1>One private home for <em>every AI agent</em> you run.</h1>
    <div class="sub">You decide what each agent can touch.</div></div>
  <div class="panel"><div class="ph">Your agents</div>{rows}</div>
  <div class="url">tah.3bi.io</div>
</div><span data-testid="done"></span></body></html>'''

async def main(out):
    async with async_playwright() as p:
        b = await p.chromium.launch()
        pg = await b.new_page(viewport={"width": 1200, "height": 630})
        await pg.set_content(HTML)
        await expect(pg.get_by_test_id("done")).to_be_attached()
        await pg.evaluate("document.fonts.ready")
        assert await pg.evaluate("document.fonts.check('700 60px \"Space Grotesk\"')"), "font did not load"
        await pg.screenshot(path=out)
        await b.close()

asyncio.run(main(sys.argv[1] if len(sys.argv) > 1 else "/tmp/wardcove-share.png"))
