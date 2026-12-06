"""QA for a single-file page or deck: screenshots, console errors, contact sheets.
usage: python3 qa.py page.html --targets top,flow,data      (scrolling page: element ids)
       python3 qa.py deck.html --slides 12                  (deck: steps with the right arrow)"""
import argparse, asyncio, html, os, pathlib, re
from playwright.async_api import async_playwright, expect
from PIL import Image

ap = argparse.ArgumentParser()
ap.add_argument('file'); ap.add_argument('--targets', default=''); ap.add_argument('--slides', type=int, default=0)
ap.add_argument('--out', default='qa'); ap.add_argument('--wait', type=int, default=3200)
A = ap.parse_args()
URL = pathlib.Path(A.file).resolve().as_uri()
OUT = pathlib.Path(A.out); OUT.mkdir(exist_ok=True)
CHROME = os.environ.get('CHROME_PATH') or ('/usr/bin/google-chrome' if pathlib.Path('/usr/bin/google-chrome').is_file() else None)
GL = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']

async def run(p, name, args, ctx_kw, theme=None, sandbox=False):
    b = await p.chromium.launch(executable_path=CHROME, args=args)
    ctx = await b.new_context(**ctx_kw)
    if theme: await ctx.add_init_script(f"try{{localStorage.setItem('page-theme','{theme}')}}catch(e){{}}")
    pg = await ctx.new_page(); errs = []
    pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
    pg.on('pageerror', lambda e: errs.append(str(e)))
    shots = []
    if sandbox:   # Claude's preview: a sandboxed srcdoc iframe (no storage, history or fullscreen)
        src = open(A.file).read()
        wrap = OUT / '_sandbox.html'
        wrap.write_text("<!DOCTYPE html><body style='margin:0'><iframe id='f' sandbox='allow-scripts' style='width:1280px;height:800px;border:0' srcdoc=\"" + html.escape(src, quote=True) + "\"></iframe>")
        await pg.goto(wrap.resolve().as_uri()); await pg.wait_for_timeout(2500)
        fr = pg.frame_locator('#f')
        root = fr.locator('html')
        theme = await root.get_attribute('data-theme')
        await fr.locator('[data-theme-toggle]').click()
        await expect(root).to_have_attribute('data-theme', 'dark' if theme == 'light' else 'light')
        if A.slides > 1:
            await fr.locator('body').press('ArrowRight')
            await expect(fr.locator('.slide').nth(1)).to_have_class(re.compile(r'\bactive\b'))
        elif A.targets:
            for link in await fr.locator('a[href^="#"]').all():
                fragment = await link.get_attribute('href')
                if fragment[1:] in A.targets.split(',')[1:]:
                    await link.click()
                    await expect(fr.locator(fragment)).to_be_in_viewport()
                    break
        if await root.evaluate("el => el.ownerDocument.URL") != "about:srcdoc":
            errs.append("fragment navigation left the sandbox preview")
        await pg.wait_for_timeout(A.wait)
        shots.append(OUT / f'{name}.png'); await pg.screenshot(path=shots[-1])
    else:
        await pg.goto(URL); await pg.wait_for_timeout(2500)
        mode = await pg.evaluate("window.__field ? window.__field.mode : 'n/a'")
        expected = '2d' if name == 'no_webgl' else 'webgl'
        if mode != expected:
            errs.append(f'expected {expected} renderer, got {mode}')
        steps = A.targets.split(',') if A.targets else [str(i) for i in range(A.slides or 1)]
        for i, t in enumerate(steps):
            if A.targets:
                await pg.evaluate("id => { const el = document.getElementById(id); window.scrollTo({ top: el.getBoundingClientRect().top + scrollY - 70, behavior: 'instant' }); }", t)
            elif i: await pg.keyboard.press('ArrowRight')
            await pg.wait_for_timeout(A.wait if i else 600)
            shots.append(OUT / f'{name}_{i:02d}.png'); await pg.screenshot(path=shots[-1])
        width = await pg.evaluate('[document.documentElement.scrollWidth, innerWidth]')
        if width[0] > width[1] + 1: errs.append(f'horizontal overflow: {width}')
        print(f'  field: {mode}')
    print(f'{name}: ' + ('; '.join(errs) if errs else 'no errors'))
    await b.close()
    if errs:
        raise RuntimeError(f'{name}: ' + '; '.join(errs))
    return shots

def sheet(paths, name, cols=2, w=720):
    ims = [Image.open(p) for p in paths]
    ims = [im.resize((w, int(w * im.height / im.width))) for im in ims]
    h = max(im.height for im in ims); rows = (len(ims) + cols - 1) // cols
    s = Image.new('RGB', (w * cols, h * rows))
    for i, im in enumerate(ims): s.paste(im, ((i % cols) * w, (i // cols) * h))
    s.save(OUT / f'sheet_{name}.png')

async def main():
    async with async_playwright() as p:
        desk = {'viewport': {'width': 1440, 'height': 900}}
        phone = {'viewport': {'width': 390, 'height': 844}, 'device_scale_factor': 2, 'is_mobile': True, 'has_touch': True}
        sheet(await run(p, 'light', GL, desk, 'light'), 'light')
        sheet(await run(p, 'dark', GL, desk, 'dark'), 'dark')
        sheet(await run(p, 'phone', GL, phone), 'phone', cols=4, w=390)
        sheet(await run(p, 'reduced', GL, {**desk, 'reduced_motion': 'reduce'}), 'reduced')
        sheet(await run(p, 'no_webgl', ['--disable-webgl', '--disable-3d-apis'], desk), 'no_webgl')
        await run(p, 'sandbox', GL, {'viewport': {'width': 1280, 'height': 800}}, sandbox=True)
    print('contact sheets in', OUT.resolve())
asyncio.run(main())
