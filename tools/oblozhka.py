"""Обложка карточки из картинки на белом фоне.
   python3 tools/oblozhka.py картинка.jpeg имя   ->  img/cover-имя.webp и уменьшенные -480, -800 (3:4)
   Нужен Pillow. Изделие встаёт по центру, и все обложки выходят в одном масштабе:
   зрительный размер (корень из ширины на высоту) у всех SIZE, но не ближе к краю, чем позволяют MAX_W и MAX_H.
   Третьим словом можно дать ось изделия, долю ширины исходника (0.498): тогда на середину обложки встаёт сам кулон,
   а не середина между кулоном и шнурком или лентой сбоку.
   Если шнурок уходит за край картинки, скрипт остановится: нужна картинка, где изделие видно целиком."""
import sys
from pathlib import Path
from PIL import Image, ImageChops, ImageOps

SIZE, MAX_W, MAX_H = .95, .955, .965                  # SIZE и MAX_W в долях ширины обложки, MAX_H в долях высоты

src, name = sys.argv[1:3]
im = ImageOps.exif_transpose(Image.open(src)).convert("RGB")
w, h = im.size
diff = ImageChops.difference(im, Image.new("RGB", im.size, "white")).convert("L").point(lambda v: 255 if v > 14 else 0)
x0, y0, x1, y1 = diff.getbbox()
if min(x0, y0, w - x1, h - y1) <= w * .01:
    sys.exit(f"{src}: изделие обрезано краем картинки, нужна картинка целиком")
iw, ih = x1 - x0, y1 - y0
cx, cy = float(sys.argv[3]) * w if len(sys.argv) > 3 else (x0 + x1) / 2, (y0 + y1) / 2
cw = max((iw * ih) ** .5 / SIZE, 2 * max(cx - x0, x1 - cx) / MAX_W, ih / MAX_H * .75)
ch = cw / .75
box = [round(v) for v in (cx - cw / 2, cy - ch / 2, cx + cw / 2, cy + ch / 2)]
out = Image.new("RGB", (box[2] - box[0], box[3] - box[1]), "white")
out.paste(im, (-box[0], -box[1]))
print(f"{name}: ширина {iw / cw:.0%}, высота {ih / ch:.0%}, исходник {out.width} px")
for size, tail in ((1200, ""), (800, "-800"), (480, "-480")):
    f = Path(__file__).parent.parent / f"img/cover-{name}{tail}.webp"
    out.resize((size, round(size / .75)), Image.LANCZOS).save(f, quality=84, method=6)
    print(f.name, f.stat().st_size // 1024, "КБ")
