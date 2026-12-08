#!/usr/bin/env python3
"""Wedding Stationery Builder listing images (2700x2025), following the
HavenHostKit listing image pattern: ivory canvas, serif header with a
terra rule, real product pages as tilted cards with soft shadows, an
honesty band where a claim needs qualifying, brandmark bottom right.
All art is real: pages rendered from the generated sample suites, and
screenshots of the real app from the buyer simulation. No stock
photos, no AI imagery, no price in any image. Sample pages use the
builder's own SAMPLE labeled fictional couple. The photo welcome sign
is not pictured: the only test photograph available is an illustration
stand-in, and the listing copy describes the photo option instead."""
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import os, subprocess, textwrap, glob

L = os.path.expanduser("~/workspace/goals/10-a-day-in-new-revenue/files/wedding-builder-launch")
OUT = os.path.join(L, "listing-images")
os.makedirs(OUT, exist_ok=True)
PAGES = os.path.join(L, "work", "pages")
os.makedirs(PAGES, exist_ok=True)

INK = (63, 58, 51); CREAM = (251, 247, 239); TERRA = (176, 141, 122)
GOLD = (201, 168, 106); WHITE = (255, 255, 255)
SOFT = (240, 234, 224); MUTE_TXT = (122, 114, 104)

FD = os.path.join(L, "app", "fonts")
SERIF_B = os.path.join(FD, "cormorant-garamond-v21-latin-700.ttf")
SERIF = os.path.join(FD, "cormorant-garamond-v21-latin-500.ttf")
SANS = os.path.join(FD, "inter-v20-latin-regular.ttf")
SANS_B = os.path.join(FD, "inter-v20-latin-700.ttf")


def render(pdf, page, name, dpi=200):
    # cache key includes the page, so a later page can never be handed
    # an earlier page's render (a bug the landlord build caught)
    out = os.path.join(PAGES, "%s-p%d" % (name, page))
    hits = sorted(glob.glob(out + "-*.png"))
    if not hits:
        subprocess.run(["pdftoppm", "-png", "-r", str(dpi), "-f", str(page), "-l", str(page),
                        os.path.join(L, pdf), out], check=True,
                       stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        hits = sorted(glob.glob(out + "-*.png"))
    return hits[0]


IVORY1 = render("work/suite-sample.pdf", 1, "ivory")
PROG2 = render("work/suite-sample.pdf", 2, "ivory")
TAB3 = render("work/suite-sample.pdf", 3, "ivory")
CARDS15 = render("work/suite-sample.pdf", 15, "ivory")
MENU18 = render("work/suite-sample.pdf", 18, "ivory")
GARDEN1 = render("work/suite-sample-garden.pdf", 1, "garden")
QUICK1 = render("package-src/Quick-Start-Guide.pdf", 1, "quick", dpi=150)
APP_LOOK = os.path.join(L, "work", "shots", "app-look.png")
APP_NAMES = os.path.join(L, "work", "shots", "app-names.png")
APP_TABLES = os.path.join(L, "work", "shots", "app-tables.png")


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
    d.text((2700 - tw(d, "Wedding Stationery Builder", f) - 70, 2025 - 92),
           "Wedding Stationery Builder", font=f, fill=(150, 138, 122))

def card(path, w, angle=0, pad=16, frame=None, frame_w=0):
    im = Image.open(path).convert("RGB")
    h = int(im.height * w / im.width)
    im = im.resize((w, h), Image.LANCZOS)
    cw, ch = w + 2 * (pad + frame_w), h + 2 * (pad + frame_w)
    base = Image.new("RGBA", (cw, ch), (0, 0, 0, 0))
    dd = ImageDraw.Draw(base)
    if frame:
        dd.rectangle([0, 0, cw - 1, ch - 1], fill=frame)
        dd.rectangle([frame_w, frame_w, cw - frame_w - 1, ch - frame_w - 1], fill=WHITE)
    else:
        dd.rectangle([0, 0, cw - 1, ch - 1], fill=WHITE)
    base.paste(im, (pad + frame_w, pad + frame_w))
    if angle:
        base = base.rotate(angle, expand=True, resample=Image.BICUBIC)
    return base

def paste_card(img, path, cx, cy, w, angle=0, pad=16, frame=None, frame_w=0, shadow=14):
    c = card(path, w, angle, pad, frame, frame_w)
    if not shadow:
        img.paste(c, (int(cx - c.width / 2), int(cy - c.height / 2)), c)
        return c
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

def save(img, name):
    img.convert("RGB").save(os.path.join(OUT, name), "PNG")
    print("saved", name, img.size)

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

def steps_block(img, steps, x_circle=1230, x_text=1380, y_start=560, wrap=34):
    d = ImageDraw.Draw(img)
    y = y_start
    for i, s in enumerate(steps, 1):
        d.ellipse([(x_circle, y), (x_circle + 100, y + 100)], fill=TERRA)
        fn = font(SANS_B, 58); d.text((x_circle + (100 - tw(d, str(i), fn)) / 2, y + 18), str(i), font=fn, fill=WHITE)
        fs = font(SANS, 56); lines = textwrap.wrap(s, width=wrap)
        for ln in lines:
            d.text((x_text, y + 8), ln, font=fs, fill=INK); y += 74
        y += 52
    return y

def contents(name, title, sub, left, right, foot):
    img = canvas(); header(img, title, sub)
    d = ImageDraw.Draw(img)
    for col, items in enumerate([left, right]):
        x = 260 + col * 1180; y = 560
        for it in items:
            d.rectangle([(x, y + 18), (x + 26, y + 44)], fill=TERRA)
            d.text((x + 55, y), it, font=font(SANS, 60), fill=INK); y += 118
    caption(img, 1350, 1760, foot, 58, bold=False, color=MUTE_TXT)
    brandmark(img); save(img, name)


# ---------- 1: HERO, both looks ----------
img = canvas(); header(img, "Wedding Stationery Builder", "Answer once. Your whole day-of suite, matched.")
paste_card(img, IVORY1, 520, 1180, 640, angle=-2)
paste_card(img, GARDEN1, 1230, 1180, 640, angle=2)
paste_card(img, APP_LOOK, 2080, 1180, 470)
caption(img, 520, 1665, "Ivory Script", 54)
caption(img, 1230, 1665, "Garden Botanical", 54)
caption(img, 2080, 1760, "The builder, in your browser", 54)
brandmark(img); save(img, "wsb-1-hero.png")

# ---------- 2: REAL PAGES INSIDE ----------
img = canvas(); header(img, "Every Piece, Matched", "The program and the menu, from the same answers as the welcome sign")
paste_card(img, PROG2, 720, 1170, 990, angle=-1)
paste_card(img, MENU18, 1930, 1170, 990, angle=1)
caption(img, 720, 1800, "Ceremony program", 54)
caption(img, 1930, 1800, "Menu card", 54)
brandmark(img); save(img, "wsb-2-inside.png")

# ---------- 3: CONTENTS ----------
contents("wsb-3-contents.png", "What Is Inside", "One set of answers makes the whole suite",
         ["Welcome sign page", "Ceremony program", "Table numbers 1 to 12",
          "Place cards from your guest list"],
         ["Menu card", "Thank you card", "Favor tags, six to a sheet",
          "One PDF, US Letter"],
         "Your names, date, and venue fill in on every piece, from answers you type once.")

# ---------- 4: PLACE CARDS, THE WEDGE ----------
img = canvas(); header(img, "Place Cards From Your List", "Type or paste the guest list once. The builder lays out every card.")
paste_card(img, APP_TABLES, 620, 1190, 600)
paste_card(img, CARDS15, 1930, 1120, 900, angle=1)
caption(img, 620, 1760, "Your guest list, typed once", 54)
caption(img, 1930, 1760, "Finished cards, ready to cut", 54)
band(img, 200, 1860, 2500, 1965, [("Eight cards to a US Letter sheet, with dashed cut guides printed on the sheet.", 48, False)])
brandmark(img); save(img, "wsb-4-placecards.png")

# ---------- 5: HOW IT WORKS ----------
img = canvas(); header(img, "How It Works", "From purchase to a printed suite, in about ten minutes")
paste_card(img, APP_NAMES, 620, 1190, 600)
steps = [
    "Buy on Etsy. Your download starts right away, and the builder is yours to keep.",
    "Open START-HERE and launch the builder in your browser. Nothing to install.",
    "Pick a look, answer the five short steps, add a photo if you like.",
    "Download your suite as one PDF, print one test sheet, then print it all.",
]
steps_block(img, steps, x_circle=1150, x_text=1300, y_start=520, wrap=46)
band(img, 1100, 1600, 2580, 1880, [
    ("Runs in your browser, on your device.", 54, True),
    ("No account, no subscription,", 46, False),
    ("and your answers are never uploaded.", 46, False),
])
brandmark(img); save(img, "wsb-5-how.png")

# ---------- 6: WHAT YOU GET ----------
img = canvas(); header(img, "What You Get", "The builder, your suite, and a one page quick start guide")
paste_card(img, APP_LOOK, 470, 1030, 430)
paste_card(img, TAB3, 1350, 1030, 700)
paste_card(img, QUICK1, 2230, 1030, 700)
caption(img, 470, 1560, "The Builder", 62); caption(img, 470, 1645, "2 styles, 2 welcome signs", 54, bold=False, color=MUTE_TXT); caption(img, 470, 1725, "Yours to keep", 54, bold=False, color=MUTE_TXT)
caption(img, 1350, 1560, "Your Suite", 62); caption(img, 1350, 1645, "Every piece, one design", 54, bold=False, color=MUTE_TXT); caption(img, 1350, 1725, "Print-ready US Letter PDF", 54, bold=False, color=MUTE_TXT)
caption(img, 2230, 1560, "Quick Start Guide", 62); caption(img, 2230, 1645, "One page, plain steps", 54, bold=False, color=MUTE_TXT); caption(img, 2230, 1725, "Included in the download", 54, bold=False, color=MUTE_TXT)
band(img, 200, 1830, 2500, 1905, [("Print at home or at any copy shop. If you get stuck, message us and we will help.", 50, True)])
brandmark(img); save(img, "wsb-6-get.png")

# ---------- 7: THE FINISHING PIECES (added 2026-11-30, show-every-piece pass) ----------
THANKS19 = render("work/suite-sample.pdf", 19, "ivory")
FAVOR20 = render("work/suite-sample.pdf", 20, "ivory")
img = canvas(); header(img, "The Finishing Pieces", "The thank you card and the favor tags, in the same design as everything else")
paste_card(img, THANKS19, 720, 1170, 990, angle=-1)
paste_card(img, FAVOR20, 1930, 1170, 990, angle=1)
caption(img, 720, 1800, "Thank you card", 54)
caption(img, 1930, 1800, "Favor tags, six to a sheet", 54)
band(img, 200, 1860, 2500, 1965, [("Dashed cut guides and a printed punch circle are on the favor tag sheet.", 48, False)])
brandmark(img); save(img, "wsb-7-pieces.png")

# ---------- 8: TABLE NUMBERS, THE FULL SET (added 2026-11-30) ----------
TAB1 = render("work/suite-sample.pdf", 3, "ivory")
TAB5 = render("work/suite-sample.pdf", 7, "ivory")
TAB9 = render("work/suite-sample.pdf", 11, "ivory")
TAB12 = render("work/suite-sample.pdf", 14, "ivory")
img = canvas(); header(img, "Table Numbers 1 to 12", "Every table gets a full page, in the same design")
for path, cx, ang, lab in [(TAB1, 380, -2, "Table 1"), (TAB5, 1010, 1, "Table 5"),
                           (TAB9, 1640, -1, "Table 9"), (TAB12, 2270, 2, "Table 12")]:
    paste_card(img, path, cx, 1150, 560, angle=ang)
    caption(img, cx, 1620, lab, 50)
caption(img, 1350, 1800, "All twelve numbers are in your suite, made from the same answers.", 54, bold=False, color=MUTE_TXT)
brandmark(img); save(img, "wsb-8-numbers.png")
print("done")
