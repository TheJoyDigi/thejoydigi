#!/usr/bin/env python3
"""Wedding Stationery door listing images (2700x2025), the $19 fill-in
PDF edition. Same HavenHostKit pattern as the flagship set (ivory
canvas, serif header with a terra rule, real pages as tilted cards with
soft shadows, brandmark bottom right), but every page shown is rendered
from suite/wedding-stationery-fill-in.pdf itself: bracket placeholders
visible, no app screenshots, nothing that implies the builder program
is included. No price in any image."""
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import os, subprocess, glob

L = os.path.expanduser("~/workspace/goals/10-a-day-in-new-revenue/files/wedding-builder-launch")
OUT = os.path.join(L, "listing-images")
PAGES = os.path.join(L, "work", "pages")
os.makedirs(PAGES, exist_ok=True)

INK = (63, 58, 51); CREAM = (251, 247, 239); TERRA = (176, 141, 122)
WHITE = (255, 255, 255); SOFT = (240, 234, 224); MUTE_TXT = (122, 114, 104)

FD = os.path.join(L, "app", "fonts")
SERIF_B = os.path.join(FD, "cormorant-garamond-v21-latin-700.ttf")
SERIF = os.path.join(FD, "cormorant-garamond-v21-latin-500.ttf")
SANS = os.path.join(FD, "inter-v20-latin-regular.ttf")
SANS_B = os.path.join(FD, "inter-v20-latin-700.ttf")

PDF = "suite/wedding-stationery-fill-in.pdf"


def render(page, dpi=200):
    out = os.path.join(PAGES, "door-p%d" % page)
    hits = sorted(glob.glob(out + "-*.png"))
    if not hits:
        subprocess.run(["pdftoppm", "-png", "-r", str(dpi), "-f", str(page), "-l", str(page),
                        os.path.join(L, PDF), out], check=True,
                       stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        hits = sorted(glob.glob(out + "-*.png"))
    return hits[0]


WELCOME = render(1)    # welcome sign, bracket prompts, monogram roundel
PROG = render(2)       # ceremony program
TABLE1 = render(3)     # table number 1
CARDS = render(15)     # place card sheet, dashed guides
MENU = render(17)      # menu card
THANKS = render(18)    # thank you card
FAVOR = render(19)     # favor tag sheet


def font(path, size): return ImageFont.truetype(path, size)

def canvas(): return Image.new("RGB", (2700, 2025), CREAM)

def tw(d, text, f):
    b = d.textbbox((0, 0), text, font=f); return b[2] - b[0]

def header(img, title, sub=None, title_size=150):
    d = ImageDraw.Draw(img)
    f = font(SERIF_B, title_size)
    while tw(d, title, f) > 2400 and title_size > 80:
        title_size -= 10; f = font(SERIF_B, title_size)
    d.text(((2700 - tw(d, title, f)) / 2, 78), title, font=f, fill=INK)
    y = 78 + title_size + 28
    d.rectangle([(2700 / 2 - 130, y), (2700 / 2 + 130, y + 10)], fill=TERRA)
    if sub:
        fs = font(SANS, 62)
        while tw(d, sub, fs) > 2350: fs = font(SANS, fs.size - 4)
        d.text(((2700 - tw(d, sub, fs)) / 2, y + 42), sub, font=fs, fill=MUTE_TXT)
    return y + (130 if sub else 30)

def brandmark(img):
    d = ImageDraw.Draw(img)
    f = font(SERIF, 46)
    label = "Wedding Stationery Suite, Fill-In PDF"
    d.text((2700 - tw(d, label, f) - 70, 2025 - 92), label, font=f, fill=(150, 138, 122))

def card(path, w, angle=0, pad=16):
    im = Image.open(path).convert("RGB")
    h = int(im.height * w / im.width)
    im = im.resize((w, h), Image.LANCZOS)
    base = Image.new("RGBA", (w + 2 * pad, h + 2 * pad), (0, 0, 0, 0))
    dd = ImageDraw.Draw(base)
    dd.rectangle([0, 0, base.width - 1, base.height - 1], fill=WHITE)
    base.paste(im, (pad, pad))
    if angle:
        base = base.rotate(angle, expand=True, resample=Image.BICUBIC)
    return base

def paste_card(img, path, cx, cy, w, angle=0, pad=16, shadow=14):
    c = card(path, w, angle, pad)
    sh = Image.new("RGBA", c.size, (0, 0, 0, 0))
    alpha = c.split()[3].point(lambda a: int(a * 0.16))
    sh.putalpha(alpha); sh = sh.filter(ImageFilter.GaussianBlur(30))
    black = Image.new("RGBA", c.size, (20, 20, 20, 255)); black.putalpha(sh.split()[3])
    img.paste(black, (int(cx - c.width / 2 + shadow), int(cy - c.height / 2 + shadow)), black)
    img.paste(c, (int(cx - c.width / 2), int(cy - c.height / 2)), c)
    return c

def caption(img, x, y, text, size=58, bold=True, color=INK, center=True):
    d = ImageDraw.Draw(img); f = font(SANS_B if bold else SANS, size)
    d.text((x - tw(d, text, f) / 2 if center else x, y), text, font=f, fill=color)

def band(img, x0, y0, x1, y1, lines):
    d = ImageDraw.Draw(img)
    d.rectangle([(x0, y0), (x1, y1)], fill=SOFT)
    total = sum(s for _, s, _ in lines) + 26 * (len(lines) - 1)
    y = y0 + (y1 - y0 - total) / 2
    for text, size, bold in lines:
        f = font(SANS_B if bold else SANS, size)
        while tw(d, text, f) > (x1 - x0 - 80) and size > 30:
            size -= 2; f = font(SANS_B if bold else SANS, size)
        d.text((x0 + (x1 - x0 - tw(d, text, f)) / 2, y), text, font=f, fill=INK)
        y += size + 26

def save(img, name):
    img.convert("RGB").save(os.path.join(OUT, name), "PNG")
    print("saved", name, img.size)


# ---------- DOOR 1: HERO, the welcome sign page ----------
img = canvas(); header(img, "Wedding Stationery Suite", "The fill-in PDF edition, in the Ivory Script look")
paste_card(img, PROG, 480, 1150, 560, angle=-2)
paste_card(img, WELCOME, 1350, 1120, 780)
paste_card(img, MENU, 2220, 1150, 560, angle=2)
caption(img, 480, 1620, "Ceremony program", 54)
caption(img, 1350, 1650, "Welcome sign page", 54)
caption(img, 2220, 1620, "Menu card", 54)
band(img, 200, 1800, 2500, 1920, [
    ("Fill-in PDF only. Bracket prompts show where your details go, in your own hand or typed on screen.", 48, False),
])
brandmark(img); save(img, "wsb-door-1-hero.png")

# ---------- DOOR 2: INSIDE, program and place cards ----------
img = canvas(); header(img, "Inside the Suite", "Real pages from the fill-in PDF, brackets and all")
paste_card(img, PROG, 720, 1170, 990, angle=-1)
paste_card(img, CARDS, 1930, 1170, 990, angle=1)
caption(img, 720, 1800, "Ceremony program, with prompts", 54)
caption(img, 1930, 1800, "Place cards, eight to a sheet", 54)
brandmark(img); save(img, "wsb-door-2-inside.png")

# ---------- DOOR 3: CONTENTS ----------
img = canvas(); header(img, "What Is Inside", "19 pages, one PDF, US Letter")
d = ImageDraw.Draw(img)
left = ["Welcome sign page", "Ceremony program", "Table numbers 1 to 12",
        "Place cards, 16 blank cards"]
right = ["Menu card", "Thank you card", "Favor tags, six to a sheet",
         "Dashed cut guides printed"]
for col, items in enumerate([left, right]):
    x = 260 + col * 1180; y = 520
    for it in items:
        d.rectangle([(x, y + 18), (x + 26, y + 44)], fill=TERRA)
        d.text((x + 55, y), it, font=font(SANS, 60), fill=INK); y += 118
paste_card(img, TABLE1, 620, 1400, 400, angle=-1)
paste_card(img, THANKS, 1350, 1400, 400)
paste_card(img, FAVOR, 2080, 1400, 400, angle=1)
caption(img, 1350, 1760, "Fill in by hand after printing, or type on the pages in a PDF reader.",
        58, bold=False, color=MUTE_TXT)
brandmark(img); save(img, "wsb-door-3-contents.png")
print("done")
