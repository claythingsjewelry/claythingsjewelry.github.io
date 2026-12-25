"""Тень под кулоном первого экрана готовой картинкой: живая тень в стилях сильно тормозит iPhone.
   python3 tools/ten.py   ->  img/ten-имя.webp для каждой img/cut-имя.webp. Нужен Pillow."""
from pathlib import Path
from PIL import Image, ImageFilter

for f in sorted((Path(__file__).parent.parent / "img").glob("cut-*.webp")):
    a = Image.open(f).convert("RGBA").getchannel("A")
    w = 200
    h = round(a.height * w / a.width)
    pad = w // 5                                    # поля вокруг, в css это -20% ширины
    m = Image.new("L", (w + 2 * pad, h + 2 * pad))
    m.paste(a.resize((w, h), Image.LANCZOS), (pad, pad + 11))
    m = m.filter(ImageFilter.GaussianBlur(8)).point(lambda v: v // 3)
    out = Image.new("RGBA", m.size, (74, 10, 34, 0))
    out.putalpha(m)
    g = f.with_name(f.name.replace("cut-", "ten-"))
    out.save(g, quality=60, alpha_quality=60, method=6)
    print(g.name, out.size, g.stat().st_size, "байт")
