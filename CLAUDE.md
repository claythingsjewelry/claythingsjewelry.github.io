# claythingsjewelry.com
- Тексты, цены, наличие и ссылки: `tools/data.mjs`. Разметка: `tools/template.html`. Стили: `css/site.css`.
- После правки запустить `node tools/build.mjs`. Не править руками `index.html`, `ru/`, `he/`, `404.html`, `sitemap.xml`: их создаёт сборка.
- Продано: `stock:0` у изделия. Новое фото: `img/имя.webp` плюс уменьшенные `-480` и `-800`; новое значение `pos` требует класса `.pos-X-Y` в css.
- Политика безопасности (CSP) запрещает встроенные скрипты, `style="…"` и чужие домены. Всё нужное хранить в репозитории.
- Не удалять `CNAME` и `.nojekyll`. `_headers` на GitHub Pages не действует, он для Cloudflare Pages.
