# YAPS — скролл-сценарий

Промо-лендинг лимонада YAPS: поэкранный скролл, 3D-банка (three.js), живой фон из ячеек (WebGL),
коллажи со стоп-моушн анимацией. Одна страница для десктопа и мобильных: ниже 760 px включается
раскладка по макету Figma «Мобильная — 375».

## Запуск

Сборка не нужна, достаточно статического сервера:

```bash
python3 -m http.server 8000
# открыть http://localhost:8000
```

Открытие `index.html` напрямую с диска не подойдёт: браузер не даст WebGL загрузить текстуры по `file://`.

GitHub Pages: Settings → Pages → Deploy from a branch → `main` / root.

## Страницы

- `index.html` — главная, поэкранный скролл
- `tovary.html` — товары
- `gde-kupit.html` — где купить
- `optom.html` — оптовым клиентам
- `o-nas.html` — о нас
- `kontakty.html` — контакты
- `zayavka.html` — заявка отправлена (сюда ведут формы; отправки на сервер пока нет)

## Структура

```
index.html            собранная страница
assets/collage/       вырезки для коллажей (webp)
assets/bmx/           сцена BMX
assets/3d/            этикетка банки и развёртка коробки (текстуры)
src/template.html     исходник страницы
src/headlines/        заголовки TT Bluescreens в кривых (SVG из Figma)
src/build.py          собирает index.html из template.html
src/pages/            исходники внутренних страниц: build_pages.py, стили, скрипт, заголовки (SVG), фото
sostav.html           «Состав»: красная сетка пузырей, 3D-банка (js/sostav.js), из-за неё выезжают ещё две и вылетают фрукты
css/, js/             стили и скрипты внутренних страниц
assets/pages/         фото внутренних страниц
```

После правок в `src/` пересобрать:

```bash
python3 src/build.py              # главная
python3 src/pages/build_pages.py  # внутренние страницы (sostav.js собирается из sostav_src.js + кода банки и сетки с главной)
```

## Зависимости

- three.js r160 и шрифт Onest подключаются с CDN (jsDelivr, Google Fonts).
- TT Bluescreens не нужен: все заголовки переведены в кривые.
