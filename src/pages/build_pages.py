"""Builds the inner pages of the YAPS site (Figma section «дизайн») into ./repo.

  python3 build_pages.py   → repo/{tovary,gde-kupit,optom,o-nas,kontakty,zayavka}.html, repo/css/pages.css,
                             repo/js/pages.js, repo/assets/pages/*

Headlines are TT Bluescreens outlines exported from Figma (hsvg/*.svg, fill=currentColor), inlined so they
take the colour from CSS. Images without a photo in the layout stay grey placeholders with a caption.
"""
import re, shutil, pathlib, html
H = pathlib.Path(__file__).resolve().parent
R = H.parent.parent
TPL = (R / 'src' / 'template.html').read_text()
LOGO = re.search(r'<svg viewBox="0 0 85\.3778 61\.9556".*?</svg>', TPL, re.S).group(0)
FONTS = '<link rel="preconnect" href="https://fonts.googleapis.com">\n<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Onest:wght@400;500;700&display=swap">'

def menu_svg(name):  # same treatment as src/build.py: em-sized so the menu font-size scales it
    s = (R / 'src' / 'headlines' / f'{name}.svg').read_text()
    w, h = map(float, re.search(r'viewBox="[\d.-]+ [\d.-]+ ([\d.]+) ([\d.]+)"', s).groups())
    s = re.sub(r'<rect[^>]*/>\n?', '', s)
    s = re.sub(r'\s(id|width|height)="[^"]*"', '', s)
    s = re.sub(r'fill="(?!none)[^"]*"', 'fill="currentColor"', s)
    s = s.replace('<svg ', f'<svg aria-hidden="true" focusable="false" style="width:{w/180:.3f}em;height:{h/180:.3f}em" ', 1)
    return re.sub(r'\n\s*', '', s)

def hd(key, text, tag='h2', cls='h2'):
    s = (H / 'hsvg' / f'{key}.svg').read_text()
    w = float(re.search(r'data-w="([\d.]+)"', s).group(1))
    s = s.replace('<svg ', f'<svg aria-hidden="true" focusable="false" style="--w:{w:.1f}" ', 1)
    return f'<{tag} class="hd {cls}"><span class="sr">{html.escape(text)}</span>{s}</{tag}>'

def ph(caption, cls='', style=''):
    return f'<div class="ph {cls}" role="img" aria-label="{html.escape(caption)}"{f" style={chr(34)}{style}{chr(34)}" if style else ""}><span>{html.escape(caption)}</span></div>'

def btn(label, href, sec=False):
    return f'<a class="btn{" sec" if sec else ""}" href="{href}"><span>{label}</span></a>'

NAV = [('tovary.html', 'товары'), ('o-nas.html', 'о нас'), ('gde-kupit.html', 'где купить'), None,
       ('optom.html', 'для опта'), ('sostav.html', 'состав'), ('kontakty.html', 'контакты')]

def header(cur):
    links = []
    for item in NAV:
        if item is None:
            links.append(f'<a class="logo" href="index.html" aria-label="Yaps — на главную">{LOGO}</a>'); continue
        href, label = item
        links.append(f'<a href="{href}"{" aria-current=\"page\"" if href == cur else ""}>{label.replace(" ", "&nbsp;")}</a>')
    menu = ''.join(f'<a href="{h}" aria-label="{l}">{menu_svg(n)}</a>' for h, l, n in [
        ('tovary.html', 'товары', 'menu_goods'), ('o-nas.html', 'о нас', 'menu_about'), ('gde-kupit.html', 'где купить', 'menu_buy'),
        ('optom.html', 'для опта', 'menu_opt'), ('sostav.html', 'состав', 'menu_sostav'), ('kontakty.html', 'контакты', 'menu_contacts')])
    return f'''<header class="ph-head">
  <button class="burger" id="burger" type="button" aria-label="Открыть меню" aria-expanded="false" aria-controls="mMenu">
    <svg viewBox="0 0 28 28" aria-hidden="true"><path d="M4 8h20M4 14h20M4 20h20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button>
  <nav class="nav" aria-label="Разделы">{"".join(links)}</nav>
</header>
<div class="m-menu" id="mMenu" role="dialog" aria-modal="true" aria-label="Меню" hidden>
  <div class="m-top"><a class="logo" href="index.html" aria-label="Yaps — на главную">{LOGO}</a><button class="m-close" id="menuClose" type="button" aria-label="Закрыть меню">
    <svg viewBox="0 0 28 28" aria-hidden="true"><path d="M6 6l16 16M22 6L6 22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button></div>
  <nav class="m-nav" aria-label="Разделы">{menu}</nav>
  <div class="m-contacts"><span class="cap">наши контакты</span><a href="tel:+79822963626">+7 (982) 296-36-26</a><a href="mailto:hello@yapssoda.ru">hello@yapssoda.ru</a><a href="#" rel="noopener">Instagram</a></div>
</div>'''

FOOTER = f'''<footer class="site-foot">
  <div class="cols">
    <a class="logo" href="index.html" aria-label="Yaps — на главную">{LOGO}</a>
    <div class="col c-nav"><span class="cap">разделы</span><a href="tovary.html">Товары</a><a href="o-nas.html">О&nbsp;нас</a><a href="gde-kupit.html">Где купить</a><a href="optom.html">Для&nbsp;опта</a><a href="sostav.html">Состав</a><a href="kontakty.html">Контакты</a></div>
    <div class="col c-con"><span class="cap">наши контакты</span><span>Магнитогорск,<br>Северный переход, 2</span><a href="tel:+79822963626">+7 (982) 296-36-26</a><a href="mailto:hello@yapssoda.ru">hello@yapssoda.ru</a></div>
    <div class="col c-soc"><span class="cap">соцсети</span><a href="#" rel="noopener">Instagram</a></div>
  </div>
  <div class="legal"><span>© 2026 YAPS</span><a href="#">политика обработки персональных данных</a></div>
</footer>'''

def page(file, title, crumb, body, red=False, tight=False, crumbs=True, after='', plate=False, extra=''):
    cr = f'<div class="wrap crumbs"><a href="index.html">Главная</a><span>/</span><span>{crumb}</span></div>' if crumbs else ''
    doc = f'''<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title} — YAPS</title>
<meta name="claude:search" content="Страница сайта натурального лимонада YAPS: {title}. Красно-белый бренд, заголовки узким курсивом, карточки и кнопки с тенью. Часть многостраничного промо-сайта с поэкранным скроллом на главной.">
{FONTS}
<link rel="stylesheet" href="css/pages.css">
</head>
<body{' class="red"' if red else ''}>
{header(file)}
{cr}
<main class="wrap page{' tight' if tight else ''}{' plate' if plate else ''}">
{body}
</main>
{after}
{FOOTER}
<script src="js/pages.js"></script>
{extra}
</body>
</html>
'''
    (R / file).write_text(doc)

def form(title, fields_first, pair, btn_label):
    a, b = pair
    return f'''<form class="form" action="zayavka.html" data-form>
  <h3>{title}</h3>
  <label class="sr" for="f1-{id(title)}">{fields_first[0]}</label><input id="f1-{id(title)}" name="{fields_first[1]}" type="{fields_first[2]}" placeholder="{fields_first[0]}" required>
  <div class="f2"><input name="{a[1]}" type="{a[2]}" placeholder="{a[0]}" aria-label="{a[0]}" required><input name="{b[1]}" type="{b[2]}" placeholder="{b[0]}" aria-label="{b[0]}"></div>
  <textarea name="q" placeholder="Ваш вопрос" aria-label="Ваш вопрос"></textarea>
  <label class="agree"><input type="checkbox" required> Согласен с политикой обработки персональных данных</label>
  <div class="send"><button class="btn" type="submit"><span>{btn_label}</span></button></div>
</form>'''

PHONE = ('+7 (___) ___-__-__', 'phone', 'tel')
MAIL = ('name@mail.ru', 'email', 'email')
NAME = ('Как к вам обращаться', 'name', 'text')

# ---------- shared pieces
# skater collage (Figma group «new-project»): three layers, animated like the collages on the home page (js/pages.js)
SK_LAYERS = [('star', 16.748, 30.689, 64.46, ''), ('person', 20.253, 10.016, 71.568, ''), ('obj', 19.279, 28.365, 14.411, ' doodle')]
def skater(x=None):   # x: left edge of the Figma group, page coordinates (1440 frame)
    st = f' style="--sx:{x - 80}px"' if x is not None else ''
    pieces = ''.join(f'<img class="piece{c}" data-enter="figure" src="assets/pages/sk_{n}.webp" alt="" style="left:{l}%;top:{t}%;width:{w}%">' for n, l, t, w, c in SK_LAYERS)
    return f'<div class="skater collage" aria-hidden="true"{st}>{pieces}</div>'
SKATER = skater()
def dept():   # «Оптовый отдел»: heading + labelled contacts, as on «Контакты»
    return f"""<div class="grow dept">{hd('opt_4', 'Оптовый отдел')}<div class="dlist">
  <div class="g"><span class="lab">Телефон</span><a class="m24" href="tel:+79822963626">+7 (982) 296-36-26</a></div>
  <div class="g"><span class="lab">Почта</span><a class="m24" href="mailto:hello@yapssoda.ru">hello@yapssoda.ru</a><span class="lab">Ответим в течение рабочего дня</span></div>
</div></div>"""
def opt_band():   # red wholesale block the white plate rides over (Товары, О нас)
    return f'<section class="opt-band"><div class="wrap row">{dept()}{form("Расскажите о вашей точке продаж", MAIL, (PHONE, NAME), "хочу попробовать!")}</div></section>'

# ---------- 02 Товары
SHOP6 = 'https://shop.yapssoda.ru/products/limonad-yaps-upakovka-6-banok-3-100017'
SHOP12 = 'https://shop.yapssoda.ru/products/limonad-yaps-upakovka-12-banok-2-100016'
prod = lambda img, alt, key, name, sub, price, old, url: f"""<article class="card prod"><a class="card-link" href="{url}" aria-label="{name} — в магазине YAPS"></a><div class="pic"><img src="assets/pages/{img}.webp" alt="{alt}" width="1203" height="1500"></div>
    <div class="body"><div class="name">{hd(key, name, 'h2', 'h2')}<p class="t20">{sub}</p></div>
    <div class="buy"><p class="prices"><span class="m20">{price}</span><s class="old">{old}</s></p>{btn('купить', url)}</div></div></article>"""
page('tovary.html', 'Товары', 'Товары', f"""
<section class="hero has-skater">{hd('tovary_0', 'Натуральный лимонад', 'h1', 'h1')}<p class="lead">Натуральная газировка YAPS в коробках по 6 и 12 банок</p>{skater(834)}</section>
<section class="grid2">
  {prod('box6', 'Открытая коробка YAPS на 6 банок и банка рядом', 'tovary_1', 'Коробка 6 банок', '6 × 0,33 л', '1 280 ₽', '1 600 ₽', SHOP6)}
  {prod('box12', 'Открытая коробка YAPS на 12 банок и банка рядом', 'tovary_3', 'Коробка 12 банок', '12 × 0,33 л', '2 200 ₽', '2 750 ₽', SHOP12)}
</section>
<section class="row">
  <div class="stack" style="width:420px;flex:none;gap:32px">{hd('tovary_4', 'Состав и характеристики')}<div>{btn('о составе', 'sostav.html', True)}</div></div>
  <dl class="grow specs" style="margin:0">
    {''.join(f'<div class="line"><dt class="k c16">{k}</dt><dd class="v m20" style="margin:0">{v}</dd></div>' for k, v in [
      ('Состав', 'вода, соки: виноград, апельсин, яблоко, лимон'), ('Объём банки', '0,33 л'), ('В коробке', '6 или 12 банок'),
      ('Калорийность', '48 ккал / 100 мл'), ('Сахар', 'без добавленного сахара'), ('Срок хранения', '365 дней')])}
  </dl>
</section>
""", plate=True, after=opt_band())

# ---------- 03 Где купить
VENUES = {'Магнитогорск': [
    ('Культура Бар', 'пр. Ленина, 71Б'), ('Сайко', 'ул. Ленинградская, 18'), ('Студия Бистро', 'пр. Карла Маркса, 218'),
    ('МамаТрю', 'пр. Металлургов, 7'), ('МамаТрю', 'ул. Тенистая, 1, Западный-1'), ('Светская Советская', 'пр. Ленина, 51'), ('Абра', 'пр. Ленина, 46'),
    ('Точно сочно', 'ТРК «Континент», 3 этаж'), ('Хочу & Буду', 'пр. Карла Маркса, 210'), ('Мармелад', 'ул. Галиуллина, 3а'),
    ('Барон', 'пр. Карла Маркса, 172/1'), ('World Class', '«Полезные калории»'),
    ('Хинкали и вино', 'ТРК «Континент», 3 этаж'), ('Хинкали и вино', 'ТРК «Гостиный двор», 2 этаж'),
    ('Gamma Gaming', 'пр. Ленина, 60'), ('Gamma Gaming', 'пр. Карла Маркса, 164'),
    ('Hookah-Service', 'пр. Ленина, 47'), ('Hookah-Service', 'пр. Карла Маркса, 74, 54-й павильон'),
    ('Hookah-Service', 'ТРК «Континент», 1 этаж'), ('Hookah-Service', 'ТРК «Гостиный двор», цокольный этаж'),
    ('Hookah-Service', 'ТРК «Семейный парк», 1 этаж'), ('Hookah-Service', 'ТЦ «Казачий», 39-й павильон'),
    ('Hookah-Service', 'ТЦ «Тройка», 1 этаж'),
    ('Табаков-шоп', 'пр. Карла Маркса, 61, 1 этаж'), ('Табаков-шоп', 'пр. Карла Маркса, 192а, 1 этаж'),
    ('Табаков-шоп', 'пр. Ленина, 133'), ('Табаков-шоп', 'ул. Набережная, 24'), ('Табаков-шоп', 'ТРК «Континент», 1 этаж'),
    ('Табаков-шоп', 'ТРК «Jazz Mall», 1 этаж'), ('Табаков-шоп', 'ул. Маяковского, 21а, 1 этаж')],
  'Москва': [('СНЭКС', 'ТЦ «Авентура», Северное Чертаново, 1а'), ('СНЭКС', 'Химки, ТЦ «Мега», мкр ИКЕА, к2')]}
venue = lambda c, i, n, a: f"""<button class="venue" type="button" data-city="{c}" aria-pressed="{'true' if i == 0 else 'false'}"{'' if c == 'Магнитогорск' else ' hidden'}><span class="m20">{n}</span><span class="t20">{a}</span></button>"""
VENUES_H = ''.join(venue(c, i, n, a) for c, vs in VENUES.items() for i, (n, a) in enumerate(vs))
page('gde-kupit.html', 'Где купить', 'Где купить', f"""
<section class="stack" style="gap:80px">
  <div class="hero has-skater">{hd('gde_0', 'Где купить', 'h1', 'h1')}<p class="lead">Магазины, кафе и маркетплейсы, <br>где продаётся YAPS</p>{skater(839)}</div>
  <div class="where">
    <div class="list"><label class="c16" for="city">Город</label><select class="select" id="city">{''.join(f'<option>{c}</option>' for c in VENUES)}</select>
      <p class="c16 vcount" aria-live="polite">{len(VENUES['Магнитогорск'])} точек</p><div class="vlist">{VENUES_H}</div></div>
    {ph('Карта заведений (2 этап)' + chr(10) + 'пины + попап с адресом', 'map')}
  </div>
</section>
<section class="stack" id="marketplaces" style="gap:40px">{hd('gde_2', 'Маркетплейсы')}
  <div class="grid3">{''.join(f'<a class="card mp" href="#" aria-label="YAPS на {n}"><img src="assets/pages/{f}.webp" alt="{n}" style="width:{w}px"></a>' for n, f, w in [('Ozon', 'mp_ozon', 241), ('Wildberries', 'mp_wb', 276), ('Яндекс Маркет', 'mp_ym', 176)])}</div>
</section>
<section class="card cta"><div class="stack">{hd('gde_6', 'Хотите продавать YAPS?')}<p class="t20">Оставьте заявку — пришлём условия</p></div>{btn('Оптовикам', 'optom.html')}</section>
""")

# ---------- 04 Оптовикам (red)
terms = [('01', 'opt_1', 'Минимальная партия', 'От 5 коробок любого формата: по 6 или по 12 банок'),
         ('02', 'opt_2', 'Доставка', 'По всей России транспортными компаниями'),
         ('03', 'opt_3', 'Оплата', 'Предоплата. Постоплата — для партнёров в Магнитогорске')]
page('optom.html', 'Оптовым клиентам', 'Оптовикам', f"""
<section class="opt-hero"><div class="hero grow">{hd('opt_0', 'Оптовым клиентам', 'h1', 'h1')}<p class="lead">Условия сотрудничества для магазинов, кафе и дистрибьюторов</p></div>
  <div class="box3d" id="box3d" role="img" aria-label="Коробка YAPS: в неё сверху падают шесть банок, клапаны закрываются"><img class="box" src="assets/pages/box.webp" alt="" width="1217" height="1400"></div></section>
<section class="grid3 terms">{''.join(f'<article class="t"><span class="n t20">{n}</span><div class="stack">{hd(k, h, "h2", "h2")}<p class="t20">{d}</p></div></article>' for n, k, h, d in terms)}</section>
<section class="row">{dept()}{form('Расскажите о вашей точке продаж', MAIL, (PHONE, NAME), 'хочу попробовать!')}</section>
""", red=True, extra='<script type="importmap">{"imports":{"three":"https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js"}}</script>\n<script type="module" src="js/optom3d.js"></script>')

# ---------- 05 О нас
proj = [('kultura', 'Бар-ресторан', 'onas_5', '«Культура»', 'Культурные обеды, бар с едой и вечеринками', 'пр. Ленина, 71б'),
        ('saiko', 'Лаунж-бар', 'onas_6', 'Saiko', 'Азиатская кухня, кальяны, коктейли, чайная церемония, pre-party', 'ул. Ленинградская, 18'),
        ('bistro', 'Ресторан', 'onas_7', '«Студия Бистро»', 'Завтраки весь день, пицца, вино, виниловые вечера', 'пр. Карла Маркса, 218')]
page('o-nas.html', 'О нас', 'О нас', f"""
<section class="stack" style="gap:60px"><div class="hero">{hd('onas_0', 'Про нас', 'h1', 'h1')}<p class="lead" style="max-width:820px">Газировку YAPS делает команда рестораторов из Магнитогорска — те, кто открыл бары «Культура», Saiko и «Студия Бистро».</p></div>
  <img class="bleed" src="assets/pages/team.webp" alt="Команда YAPS на складе среди паллет с банками" width="2160" height="960"></section>
<section class="row"><div style="width:560px;flex:none">{hd('onas_1', 'Кто мы')}</div><p class="grow t20">Мы рестораторы. Открываем бары и рестораны с разным характером: лаунж с азиатской кухней и чайными церемониями, бар-ресторан с культурными обедами и вечеринками, бистро с завтраками весь день и виниловыми вечерами.</p></section>
<img class="photo wide" src="assets/pages/s_ph3.webp" alt="Рука с банкой YAPS в окне машины" width="1200" height="670" loading="lazy">
<section class="row center split"><div class="txt">{hd('onas_2', 'Зачем мы сделали YAPS')}<p class="t20">Каждый день видим, что заказывают гости. Всё больше из них следят за питанием, а из газировки им можно было предложить разве что минералку. Мы искали лимонад на натуральных соках, без добавленного сахара — такой, чтобы подходил тем, кто соблюдает ЗОЖ. Не нашли и сделали сами.</p></div>
  <img class="photo tall" src="assets/pages/cans.webp" alt="Банки YAPS на красном фоне" width="1122" height="1500" loading="lazy"></section>
<section class="row center split rev"><img class="photo tall" src="assets/pages/hair.webp" alt="Банка YAPS в руке на фоне неба" width="1400" height="1423" loading="lazy"><div class="txt">{hd('onas_3', 'Из бара — в магазины')}<p class="t20">YAPS — наш первый продукт за пределами заведений. Сначала его попробовали гости наших баров, теперь он есть в магазинах и на маркетплейсах.</p></div></section>
<section class="stack" style="gap:40px"><div class="row" style="align-items:flex-start;justify-content:space-between;gap:24px">{hd('onas_4', 'Наши проекты')}<p class="t20" style="max-width:300px">YAPS можно попробовать в каждом из наших заведений</p></div>
  <div class="grid3">{''.join(f'<article class="card proj"><img src="assets/pages/{img}.webp" alt="Интерьер {n}" width="827" height="520" loading="lazy"><div class="body"><span class="c16" style="color:inherit">{t}</span>{hd(k, n, "h3", "h3")}<p class="t20">{d}</p><span class="c16">{a}</span>{btn("Instagram", "#", True)}</div></article>' for img, t, k, n, d, a in proj)}</div></section>
""", tight=True, plate=True, after=opt_band())

# ---------- 06 Контакты (red, like «Оптовикам»)
soc = lambda n, v, href: f'<a class="line" href="{href}"><span class="m24">{n}</span><span class="v">{v}</span></a>'
page('kontakty.html', 'Контакты', 'Контакты', f"""
<section class="hero has-skater">{hd('kontakty_0', 'Связаться с нами', 'h1', 'h1')}{skater(784)}</section>
<section class="row">
  <div class="grow contacts">
    <div class="g"><span class="lab">Почта</span><a class="m24" href="mailto:hello@yapssoda.ru">hello@yapssoda.ru</a></div>
    <div class="g"><span class="lab">Оптовый отдел</span><a class="m24" href="tel:+79822963626">+7 (982) 296-36-26</a></div>
  </div>
  {form('Вопрос, заказ или сотрудничество', NAME, (PHONE, MAIL), 'Отправить')}
</section>
""", red=True)

# ---------- 07 Заявка отправлена
page('zayavka.html', 'Заявка отправлена', '', f"""
<section class="done">{SKATER}
  {hd('zayavka_0', 'Заявка отправлена', 'h1', 'h1')}<p class="lead" style="max-width:none">Спасибо! Свяжемся с вами в течение рабочего дня.</p>
  <div class="btns">{btn('На главную', 'index.html')}</div></section>
""", crumbs=False)

exec((H / 'sostav_page.py').read_text())

# css, js, images
(R / 'css').mkdir(exist_ok=True); shutil.copy(H / 'pages.css', R / 'css' / 'pages.css')
(R / 'js').mkdir(exist_ok=True); shutil.copy(H / 'pages.js', R / 'js' / 'pages.js'); shutil.copy(H / 'sostav.js', R / 'js' / 'sostav.js'); shutil.copy(H / 'optom3d.js', R / 'js' / 'optom3d.js'); shutil.copy(H / 'sostav.css', R / 'css' / 'sostav.css')
(R / 'assets' / 'pages').mkdir(parents=True, exist_ok=True)
for f in (H / 'img').glob('*.webp'): shutil.copy(f, R / 'assets' / 'pages' / f.name)
print('ok')
