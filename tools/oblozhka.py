"""Обложка карточки из картинки на белом фоне.
   python3 tools/oblozhka.py картинка.jpeg имя   ->  img/cover-имя.webp и уменьшенные -480, -800 (3:4)
   Нужен Pillow. Лишние белые поля убираются, само украшение не обрезается."""
import sys
from pathlib import Path
from PIL import Image, ImageChops, ImageOps

src, name = sys.argv[1:3]
im = ImageOps.exif_transpose(Image.open(src)).convert("RGB")
w, h = im.size
diff = ImageChops.difference(im, Image.new("RGB", im.size, "white")).convert("L").point(lambda v: 255 if v > 14 else 0)
x0, y0, x1, y1 = diff.getbbox()
edge = w * .01
if min(x0, y0, w - x1, h - y1) > edge:              # шнурок не уходит за край: можно приблизить
    cw = max((x1 - x0) * 1.12, (y1 - y0) * 1.12 * .75)
else:
    cw = max(w, h * .75)
ch = cw / .75
cx, cy = ((x0 + x1) / 2, (y0 + y1) / 2) if cw < w else (w / 2, h / 2)
box = [round(v) for v in (cx - cw / 2, cy - ch / 2, cx + cw / 2, cy + ch / 2)]
out = Image.new("RGB", (box[2] - box[0], box[3] - box[1]), "white")
out.paste(im, (-box[0], -box[1]))
for size, tail in ((1200, ""), (800, "-800"), (480, "-480")):
    f = Path(__file__).parent.parent / f"img/cover-{name}{tail}.webp"
    out.resize((size, round(size / .75)), Image.LANCZOS).save(f, quality=84, method=6)
    print(f.name, f.stat().st_size // 1024, "КБ")
