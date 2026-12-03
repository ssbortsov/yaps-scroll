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

## Структура

```
index.html            собранная страница
assets/collage/       вырезки для коллажей (webp)
assets/bmx/           сцена BMX
assets/3d/            этикетка банки и развёртка коробки (текстуры)
src/template.html     исходник страницы
src/headlines/        заголовки TT Bluescreens в кривых (SVG из Figma)
src/build.py          собирает index.html из template.html
```

После правок в `src/` пересобрать:

```bash
python3 src/build.py
```

## Зависимости

- three.js r160 и шрифт Onest подключаются с CDN (jsDelivr, Google Fonts).
- TT Bluescreens не нужен: все заголовки переведены в кривые.
