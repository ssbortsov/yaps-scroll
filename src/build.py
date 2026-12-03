"""Builds ../index.html from template.html.

Headlines (outlined TT Bluescreens, exported from Figma) are inlined as SVG so they inherit colour;
images stay as files in ../assets. Run:  python3 src/build.py
"""
import re, pathlib
SRC = pathlib.Path(__file__).resolve().parent
ROOT = SRC.parent
t = (SRC / 'template.html').read_text()

t = t.replace("'data:image/webp;base64,__WRAP__'", "'assets/3d/can-label.webp'")
t = t.replace("'data:image/jpeg;base64,__BOXTEX__'", "'assets/3d/box-dieline.jpg'")
t = re.sub(r'__PC_(\w+?)__', lambda m: f'assets/collage/{m.group(1)}.webp', t)
t = re.sub(r'__BMX_(\w+?)__', lambda m: f'assets/bmx/{m.group(1)}.webp', t)

def svg(name):
    s = (SRC / 'headlines' / f'{name}.svg').read_text()
    w, h = map(float, re.search(r'viewBox="[\d.-]+ [\d.-]+ ([\d.]+) ([\d.]+)"', s).groups())
    s = re.sub(r'<rect[^>]*/>\n?', '', s)
    s = re.sub(r'\s(id|width|height)="[^"]*"', '', s)
    s = re.sub(r'fill="(?!none)[^"]*"', 'fill="currentColor"', s)
    s = s.replace('<svg ', f'<svg aria-hidden="true" focusable="false" style="width:{w/180:.3f}em;height:{h/180:.3f}em" ', 1)
    return re.sub(r'\n\s*', '', s)
t = re.sub(r'__SVG_(\w+?)__', lambda m: svg(m.group(1)), t)

# the template is a page body for the artifact viewer; wrap it into a full document
i = t.index('</style>') + len('</style>')
t = ('<!doctype html>\n<html lang="ru">\n<head>\n<meta charset="utf-8">\n' + t[:i] +
     '\n</head>\n<body>\n' + t[i:].lstrip('\n') + '\n</body>\n</html>\n')

left = re.findall(r'__[A-Z]+_\w+__', t)
assert not left, left
(ROOT / 'index.html').write_text(t)
print('index.html', len(t) // 1024, 'KB')
