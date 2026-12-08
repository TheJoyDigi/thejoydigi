#!/usr/bin/env python3
"""Soft illustration stand-ins for family photographs, used only for
testing and for the sample books behind the listing images (where a
band discloses that illustrations stand in for real photos). Gentle
abstract scenes: sky, hills, a sun, simple flowers. No people, no text."""
import base64, io, os
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))

SKY_TOP = (238, 232, 216); SKY_BOT = (214, 222, 205)
HILL1 = (168, 182, 160); HILL2 = (138, 155, 142); HILL3 = (110, 128, 112)
SUN = (232, 199, 130); STEM = (96, 116, 98)
PETALS = [(216, 164, 140), (226, 190, 160), (200, 150, 150), (232, 210, 175)]


def scene(w, h, seed):
    img = Image.new("RGB", (w, h), SKY_TOP)
    d = ImageDraw.Draw(img)
    for y in range(h):
        t = y / max(1, h - 1)
        d.line([(0, y), (w, y)], fill=tuple(int(SKY_TOP[i] + (SKY_BOT[i] - SKY_TOP[i]) * t) for i in range(3)))
    sx, sy, sr = w * (0.30 + 0.12 * seed), h * 0.26, w * 0.10
    d.ellipse([sx - sr, sy - sr, sx + sr, sy + sr], fill=SUN)
    d.ellipse([0, h * 0.52, w * 1.2, h * 1.05], fill=HILL1)
    d.ellipse([-w * 0.3, h * 0.62, w * 0.9, h * 1.15], fill=HILL2)
    d.ellipse([w * 0.25, h * 0.74, w * 1.35, h * 1.25], fill=HILL3)
    import random
    rnd = random.Random(1000 + seed)
    for _ in range(9):
        fx = rnd.uniform(w * 0.08, w * 0.92)
        fy = rnd.uniform(h * 0.80, h * 0.96)
        fh = rnd.uniform(h * 0.05, h * 0.10)
        d.line([(fx, fy), (fx, fy - fh)], fill=STEM, width=max(2, w // 220))
        col = PETALS[rnd.randrange(len(PETALS))]
        r = rnd.uniform(w * 0.014, w * 0.024)
        for dx, dy in [(-r, 0), (r, 0), (0, -r), (0, r)]:
            d.ellipse([fx + dx - r * 0.62, fy - fh + dy - r * 0.62, fx + dx + r * 0.62, fy - fh + dy + r * 0.62], fill=col)
        d.ellipse([fx - r * 0.4, fy - fh - r * 0.4, fx + r * 0.4, fy - fh + r * 0.4], fill=(240, 220, 160))
    return img


def save(img, name):
    p = os.path.join(HERE, name)
    img.save(p, "PNG")
    print("wrote", p, img.size, os.path.getsize(p), "bytes")


def save_txt(img, name):
    buf = io.BytesIO()
    img.convert("RGB").save(buf, "JPEG", quality=86)
    data = "data:image/jpeg;base64," + base64.b64encode(buf.getvalue()).decode()
    p = os.path.join(HERE, name)
    open(p, "w").write(data)
    print("wrote", p, len(data), "chars")


def main():
    portrait = scene(900, 1200, 1)
    save(portrait, "test-portrait.png")
    save_txt(portrait, "test-portrait.txt")
    for i in range(1, 5):
        m = scene(800, 800, i + 2)
        save(m, "test-memory-%d.png" % i)
        save_txt(m, "test-memory-%d.txt" % i)


if __name__ == "__main__":
    main()
