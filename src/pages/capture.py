# Builds self-contained 375px static snapshots of the inner pages for html_to_figma.
import asyncio, re, base64, pathlib, sys
from playwright.async_api import async_playwright
R = pathlib.Path('/home/claude/yaps-site/repo'); OUT = pathlib.Path('/tmp/cap')
W, H = 375, 812
def unvw(css):
    css = re.sub(r'(-?[\d.]+)vw', lambda m: f'{float(m.group(1))*W/100:.2f}px', css)
    css = re.sub(r'(-?[\d.]+)s?vh', lambda m: f'{float(m.group(1))*H/100:.2f}px', css)
    css = re.sub(r'@media \(max-width:(760|1100)px\)\{', '@media all{', css)
    css = re.sub(r'@media \(min-width:761px\)\{', '@media (min-width:99999px){', css)
    css = re.sub(r'@media \(prefers-reduced-motion:reduce\)\{', '@media (min-width:99999px){', css)
    return css
def datauri(p):
    f = R / p
    ext = f.suffix[1:].replace('jpg', 'jpeg')
    return f'data:image/{ext};base64,' + base64.b64encode(f.read_bytes()).decode()
async def snap(pg, name, prep_js='', extra_imgs=None):
    await pg.goto(f'http://localhost:8766/{name}.html'); await pg.wait_for_timeout(1500)
    await pg.evaluate("""() => { document.querySelectorAll('.rv').forEach(e => e.classList.add('in'));
      document.querySelectorAll('.piece').forEach(p => { p.style.transform = ''; p.style.clipPath = ''; p.style.opacity = 1; p.style.scale = '1'; p.style.translate = '0px 0px'; p.style.rotate = ''; });
      document.querySelectorAll('.btn').forEach(b => b.removeAttribute('style'));
      document.querySelectorAll('.zoj .pic').forEach(p => { p.style.transform = ''; p.style.opacity = 1; p.style.scale = '1'; p.style.translate = '0px 0px'; }); }""")
    if prep_js: await pg.evaluate(prep_js)
    html = await pg.evaluate("document.documentElement.outerHTML")
    css = ''.join(unvw((R / m).read_text()) for m in re.findall(r'<link rel="stylesheet" href="(css/[^"]+)"', html))
    html = re.sub(r'<link[^>]*>', '', html)
    html = re.sub(r'<script\b.*?</script>', '', html, flags=re.S)
    html = html.replace('</head>', f'<style>{css}\nhtml,body{{width:{W}px;margin:0;overflow:visible!important}} .btn.sec::before{{display:none!important}}</style></head>', 1)
    html = re.sub(r'(src|href)="(assets/[^"]+\.(?:webp|png|jpg))"', lambda m: f'{m.group(1)}="{datauri(m.group(2))}"', html)
    html = re.sub(r'url\((assets/[^)]+)\)', lambda m: f'url({datauri(m.group(1))})', html)
    for k, v in (extra_imgs or {}).items(): html = html.replace(k, v)
    (OUT / f'{name}.html').write_text('<!doctype html>\n' + html)
    print(name, len(html)//1024, 'KB')
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        pg = await b.new_page(viewport={'width': W, 'height': H}, is_mobile=True, has_touch=True)
        await pg.route('**/three.module.js', lambda r: r.fulfill(path='/tmp/th/node_modules/three/build/three.module.js', content_type='application/javascript'))
        for n in sys.argv[1:]:
            if n == 'optom':
                await snap(pg, n, "() => { const h = document.getElementById('box3d'); h.innerHTML = '<img class=\"box\" src=\"assets/pages/box.webp\" alt=\"\">'; }")
            elif n != 'sostav':
                await snap(pg, n)
        await b.close()
asyncio.run(main())

async def sostav():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        pg = await b.new_page(viewport={'width': W, 'height': H}, is_mobile=True, has_touch=True)
        await pg.route('**/three.module.js', lambda r: r.fulfill(path='/tmp/th/node_modules/three/build/three.module.js', content_type='application/javascript'))
        await pg.goto('http://localhost:8766/sostav.html'); await pg.wait_for_timeout(3500)
        hide = "([sel, v]) => document.querySelectorAll(sel).forEach(e => e.style.visibility = v)"
        # A: bubbles + can, without text
        await pg.evaluate(hide, ['.dz, .ph-head', 'hidden']); await pg.wait_for_timeout(300)
        await pg.screenshot(path='/tmp/cap/bgA.png')
        await pg.evaluate(hide, ['.dz, .ph-head', ''])
        # B: bubbles + three cans + fruit (fruit is under the cans), without the headline
        await pg.evaluate(f"scrollTo(0,{H})"); await pg.wait_for_timeout(3500)
        await pg.evaluate(hide, ['.dz.over, .ph-head', 'hidden']); await pg.wait_for_timeout(300)
        await pg.screenshot(path='/tmp/cap/bgB.png')
        await pg.evaluate(hide, ['.dz.over, .ph-head', ''])
        await pg.evaluate("scrollTo(0,0)")
        await b.close()
    enc = lambda f: 'data:image/png;base64,' + base64.b64encode(open(f, 'rb').read()).decode()
    html = (R / 'sostav.html').read_text()
    html = re.sub(r'<div class="lay [^"]*"[^>]*>.*?</div></div>', '', html, flags=re.S)
    html = re.sub(r'<div class="fr".*?</div>', '', html, flags=re.S)
    html = html.replace('id="scrA"', f'id="scrA" style="height:{H}px;background:url({enc("/tmp/cap/bgA.png")}) 0 0/{W}px {H}px no-repeat"')
    html = html.replace('id="scrB"', f'id="scrB" style="height:{H}px;background:url({enc("/tmp/cap/bgB.png")}) 0 0/{W}px {H}px no-repeat"')
    css = ''.join(unvw((R / m).read_text()) for m in re.findall(r'<link rel="stylesheet" href="(css/[^"]+)"', html))
    css += f"\n:root{{--dA:1;--dB:1;--dw:1}} #scrB{{height:{H}px!important}} .pin{{position:relative!important;height:{H}px!important}} main.sp{{margin-top:-24px!important}} .at.num svg{{display:block;width:calc(var(--mw)*1px)!important;height:auto}}"
    html = re.sub(r'<link[^>]*>', '', html); html = re.sub(r'<script\b.*?</script>', '', html, flags=re.S)
    html = html.replace('</head>', f'<style>{css}\nhtml,body{{width:{W}px;margin:0;overflow:visible!important}} .btn.sec::before{{display:none!important}}</style></head>', 1)
    html = re.sub(r'(src|href)="(assets/[^"]+\.(?:webp|png|jpg))"', lambda m: f'{m.group(1)}="{datauri(m.group(2))}"', html)
    (OUT / 'sostav.html').write_text(html); print('sostav', len(html)//1024, 'KB')
if 'sostav' in sys.argv: asyncio.run(sostav())
