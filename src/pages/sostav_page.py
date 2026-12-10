# ---------- 08 Состав (red zone with the 3D can + white info part); exec'd from build_pages.py
def raw(key):
    sv = (H / 'hsvg' / f'{key}.svg').read_text()
    return sv.replace('<svg ', '<svg aria-hidden="true" focusable="false" ', 1)
def at(d, m, inner, cls='', tag='div', extra=''):
    x, y, w = d; mx, my, mw = m
    return f'<{tag} class="at {cls}" style="--x:{x};--y:{y};--w:{w};--mx:{mx};--my:{my};--mw:{mw}"{extra}>{inner}</{tag}>'
def anchor(i, d, m, rz):
    return f'<i class="anc" id="{i}" data-rz="{rz}" style="--x:{d[0]};--y:{d[1]};--h:{d[2]};--mx:{m[0]};--my:{m[1]};--mh:{m[2]}"></i>'
def fruit(src, alt, d, m, r=0):
    return f'<div class="fr" style="--x:{d[0]};--y:{d[1]};--w:{d[2]};--mx:{m[0]};--my:{m[1]};--mw:{m[2]};--r:{r}"><img class="piece" src="assets/pages/{src}.webp" alt="{alt}" width="900" height="900"></div>'
stats = [('n0', '0%', 'добавленного сахара', (80, 596, 121), (16, 572, 63.4), (80, 750, 337), (16, 650, 140)),
         ('n4', '4', 'натуральных сока', (982, 596, 48.4), (236, 572, 25.4), (982, 750, 378), (236, 650, 123)),
         ('n48', '48', 'ккал на 100 мл', (80, 850, 93.1), (16, 694, 48.7), (80, 1004, 337), (16, 772, 140)),
         ('n158', '158', 'ккал в банке 0,33 л', (982, 850, 124), (236, 694, 65), (982, 1004, 378), (236, 772, 123))]
FROM = {'0%': ('100', '0', '%'), '4': ('0', '4', ''), '48': ('0', '48', ''), '158': ('0', '158', '')}
statsH = ''.join(at(nd, nm, raw(k), 'num', extra=f' role="img" aria-label="{v}" data-from="{FROM[v][0]}" data-to="{FROM[v][1]}" data-suffix="{FROM[v][2]}"') + at(ld, lm, l, 'zs', 'p') for k, v, l, nd, nm, ld, lm in stats)
crumbs_html = '<a href="index.html">Главная</a><span>/</span><span>Состав</span>'
lead_html = 'Натуральный газированный лимонад: <br>без добавленного сахара, сладкий <br>только от фруктовых соков.'
zoneA = f'''<section class="scr" id="scrA" aria-labelledby="t-sostav">
  <div class="dz a under">
    {at((80, 112, 400), (16, 76, 300), crumbs_html, 'zc', 'nav', ' aria-label="Хлебные крошки"')}
    {at((80, 180, 237.7), (16, 104, 158), '<span class="sr">Состав</span>' + raw('sostav'), '', 'h1', ' id="t-sostav"')}
    {at((80, 350, 620), (16, 228, 250), lead_html, 'zl', 'p')}
    {statsH}
    {anchor('anA', (706, 490, 690), (205, 450, 270), 20)}
  </div>
</section>'''
zoneB = f'''<section class="scr" id="scrB" aria-label="Свобода без инструкции">
  <div class="layb u"><div class="pin" id="pinB"><div class="dz b under">
    {fruit('s_orange', 'Апельсин', (279, 435, 463), (62, 215, 150))}{fruit('s_lemon', 'Лимон', (1043, 396, 496), (312, 205, 160))}
    {fruit('s_apple', 'Яблоко', (346, 678, 393), (85, 500, 140), 13)}{fruit('s_grapes', 'Виноград', (993, 661, 452), (305, 515, 150))}
    {anchor('anB', (704, 536, 855), (187, 365, 330), 15)}{anchor('anL', (543, 529, 688), (122, 362, 260), 23)}{anchor('anR', (854, 529, 688), (254, 362, 260), 6)}
  </div></div></div>
  <div class="layb o" aria-hidden="true"><div class="pin"><div class="dz b over">
    {at((316, 976, 282.6), (20, 650, 113), raw('svoboda'))}{at((646, 1036, 114.3), (144, 674, 46), raw('bez'))}{at((805, 970, 399), (198, 648, 160), raw('instr'))}
  </div></div></div>
</section>'''
params = [('Объём:', '0,33 л'), ('Упаковка:', 'алюминиевая банка'), ('На 100 мл:', '48 ккал / 204 кДж;<br>белки 0 г, жиры 0 г, углеводы 12 г'),
          ('Срок годности:', '365 суток'), ('Хранение:', 'В сухом месте при +2…+25 °C и влажности не выше 75%, вдали от прямых солнечных лучей и источников тепла. После вскрытия не хранить'),
          ('Производитель:', 'ООО «Экофрут», Свердловская обл., г. Арамиль'), ('По заказу:', 'ООО «Салют Групп», г. Магнитогорск'),
          ('Стандарт:', 'ГОСТ 28188-2014'), ('Рекомендуемая цена:', '200 руб. за банку 330 мл<br>1 280 руб. за коробку 6 шт.')]
pics = [('s_ph1', 107, 162, 475, 338, 12, 'Банка YAPS на прогулке в горах'), ('s_ph7', 1297, 324, 476, 265, -10, 'YAPS в руке на тренировке'),
        ('s_ph4', 147, 642, 475, 265, 0, 'Девушка пьёт YAPS'), ('s_ph2', 1375, 633, 475, 265, 12, 'YAPS на велопрогулке'),
        ('s_ph5', 125, 1045, 476, 265, 16, 'YAPS после пробежки'), ('s_ph6', 1158, 1009, 277, 265, 23, 'YAPS в перерыве'),
        ('s_ph3', 679, 1158, 615, 343, 0, 'Банка YAPS в машине')]
picsH = ''.join(f'<img class="pic" src="assets/pages/{f}.webp" alt="{a}" loading="lazy" width="1200" height="670" style="--x:{x};--y:{y};--w:{w};--h:{h};--r:{r}">' for f, x, y, w, h, r, a in pics)
hl = lambda k, x, y, w: f'<span class="at hl" style="--x:{x};--y:{y};--w:{w}">{raw(k)}</span>'
paramsH = ''.join(f'<div><dt>{k}</dt><dd>{v}</dd></div>' for k, v in params)
storeH = ''.join(f'<div class="line"><span class="c16 grow">{k}</span><span class="m20">{v}</span></div>' for k, v in [('Срок годности', '365 дней'), ('Температура', '+2…+25 °C'), ('Влажность', 'не выше 75%')])
white = f'''
<section class="row full">
  <div class="txt">{hd('polny', 'Полный состав')}<p class="t20">Вода питьевая подготовленная, соки концентрированные: виноградный, апельсиновый, яблочный, лимонный; консервант сорбат калия. Содержит сахара природного происхождения.</p>
    <p class="c16">Напиток безалкогольный с соком, среднегазированный, пастеризованный. Вкус «Виноград-апельсин».</p><p class="c16">Возможен естественный осадок — признак натурального сырья.</p></div>
  <dl class="params">{paramsH}</dl>
</section>
<section class="zoj" aria-labelledby="t-zoj"><div class="zb">
  {picsH}
  <h2 class="hl-wrap" id="t-zoj" style="margin:0;display:contents"><span class="sr">Для тех, кто следит за питанием</span>{hl('dlya', 370, 304, 279.4)}{hl('kto', 512, 457, 372.2)}{hl('za', 634, 616, 425)}</h2>
  <p class="zp t20">Сладость только от соков — без добавленного сахара. Можно пить вместо обычной газировки на тренировке, за работой или к еде.</p>
</div></section>
<section class="row store">
  <div class="head">{hd('hranenie', 'Хранение')}</div>
  <div class="grow">{storeH}
    <p class="c16 note">Вдали от прямых солнечных лучей. После вскрытия не хранить.</p></div>
</section>
<section class="grid2">
  {prod('box6', 'Открытая коробка YAPS на 6 банок и банка рядом', 'tovary_1', 'Коробка 6 банок', '6 × 0,33 л', '1 280 ₽', '1 600 ₽', SHOP6)}
  {prod('box12', 'Открытая коробка YAPS на 12 банок и банка рядом', 'tovary_3', 'Коробка 12 банок', '12 × 0,33 л', '2 200 ₽', '2 750 ₽', SHOP12)}
</section>
'''
doc = f"""<!doctype html>
<html lang="ru" class="no-js">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Состав — YAPS</title>
<meta name="claude:search" content="Страница «Состав» натурального лимонада YAPS: живая красная сетка пузырей, вращающаяся 3D-банка, из-за которой выезжают ещё две и вылетают фрукты; полный состав, пищевая ценность, хранение.">
{FONTS}
<link rel="stylesheet" href="css/pages.css">
<link rel="stylesheet" href="css/sostav.css">
<script>document.documentElement.classList.remove('no-js')</script>
</head>
<body>
<div class="zone">
  <div class="lay bg-l" aria-hidden="true"><div class="stick"><canvas id="bg"></canvas></div></div>
  <div class="lay can-l" aria-hidden="true"><div class="stick" id="stage"></div></div>
  {header('sostav.html')}
  {zoneA}
  {zoneB}
</div>
<main class="wrap page sp">
{white}
</main>
{FOOTER}
<script src="js/pages.js"></script>
<script type="importmap">{{"imports":{{"three":"https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js"}}}}</script>
<script type="module" src="js/sostav.js"></script>
</body>
</html>
"""
(R / 'sostav.html').write_text(doc)
