#!/usr/bin/env python3
"""Memorial Program Builder listing images (2700x2025), following the
HavenHostKit listing image pattern: cream canvas, serif header with a
sage rule, real product pages as tilted cards with soft shadows, an
honesty band where a claim needs qualifying, brandmark bottom right.
All art is real: pages rendered from the generated sample programs,
and screenshots of the real app from the buyer simulation. No stock
photos, no AI imagery, no price in any image. The tone is quiet:
no hype words anywhere. Sample pages use the builder's own SAMPLE
labeled fictional person, and the photograph illustrations are
disclosed as illustrations in image 4's band."""
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import os, subprocess, textwrap, glob

L = os.path.expanduser("~/workspace/goals/10-a-day-in-new-revenue/files/memorial-builder-launch")
OUT = os.path.join(L, "listing-images")
os.makedirs(OUT, exist_ok=True)
PAGES = os.path.join(L, "work", "pages")
os.makedirs(PAGES, exist_ok=True)

INK = (46, 58, 51); CREAM = (250, 247, 241); TERRA = (138, 155, 142)
SAGE = (138, 155, 142); GOLD = (201, 168, 106); WHITE = (255, 255, 255)
SOFT = (240, 236, 226); MUTE_TXT = (84, 96, 88)

FD = os.path.join(L, "app", "fonts")
SERIF_B = os.path.join(FD, "fraunces-v38-latin-700.ttf")
SERIF = os.path.join(FD, "fraunces-v38-latin-regular.ttf")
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


GARDEN1 = render("work/sample-garden.pdf", 1, "garden")
ORDER4 = render("work/sample-garden.pdf", 4, "garden")
STORY5 = render("work/sample-garden.pdf", 5, "garden")
IVORY1 = render("work/sample-ivory.pdf", 1, "ivory")
PHOTO1 = render("work/sample-photo.pdf", 1, "photo")
PHOTO7 = render("work/sample-photo.pdf", 7, "photo")
QUICK1 = render("package-src/Quick-Start-Guide.pdf", 1, "quick", dpi=150)
APP_LOOK = os.path.join(L, "work", "shots", "app-look.png")
APP_DETAILS = os.path.join(L, "work", "shots", "app-details.png")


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
    d.rectangle([(2700 / 2 - 130, y), (2700 / 2 + 130, y + 10)], fill=SAGE)
    if sub:
        fs = font(SANS, 62)
        while tw(d, sub, fs) > 2350: fs = font(SANS, fs.size - 4)
        d.text(((2700 - tw(d, sub, fs)) / 2, y + 42), sub, font=fs, fill=MUTE_TXT)
    return y + (130 if sub else 30)

def brandmark(img):
    d = ImageDraw.Draw(img)
    f = font(SERIF, 46)
    d.text((2700 - tw(d, "Memorial Program Builder", f) - 70, 2025 - 92),
           "Memorial Program Builder", font=f, fill=(120, 130, 122))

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
        d.ellipse([(x_circle, y), (x_circle + 100, y + 100)], fill=SAGE)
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
            d.rectangle([(x, y + 18), (x + 26, y + 44)], fill=SAGE)
            d.text((x + 55, y), it, font=font(SANS, 60), fill=INK); y += 118
    caption(img, 1350, 1760, foot, 58, bold=False, color=MUTE_TXT)
    brandmark(img); save(img, name)


# ---------- 1: HERO, both looks ----------
img = canvas(); header(img, "Memorial Program Builder", "Answer a few gentle questions. Receive a finished program.")
paste_card(img, GARDEN1, 520, 1180, 640, angle=-2)
paste_card(img, IVORY1, 1230, 1180, 640, angle=2)
paste_card(img, APP_LOOK, 2080, 1180, 470)
caption(img, 520, 1665, "Garden Light", 54)
caption(img, 1230, 1665, "Classic Ivory", 54)
caption(img, 2080, 1760, "The builder, in your browser", 54)
brandmark(img); save(img, "mpb-1-hero.png")

# ---------- 2: REAL PAGES INSIDE ----------
img = canvas(); header(img, "Real Pages Inside", "The order of service, and their story in your words")
paste_card(img, ORDER4, 720, 1170, 990, angle=-1)
paste_card(img, STORY5, 1930, 1170, 990, angle=1)
caption(img, 720, 1800, "Order of service", 54)
caption(img, 1930, 1800, "A life story", 54)
brandmark(img); save(img, "mpb-2-inside.png")

# ---------- 3: CONTENTS ----------
contents("mpb-3-contents.png", "What Is Inside", "All 12 pages, written to be read slowly and kept",
         ["The cover, with their photo", "Welcome, and thank you", "The service, in one place",
          "Order of service", "A life story", "A first reading"],
         ["Photographs we treasure", "A second reading", "With gratitude",
          "After the service", "A closing word", "Back cover, the details"],
         "Every page prints with your family's details filled in, in your words.")

# ---------- 4: PHOTO FEATURE ----------
img = canvas(); header(img, "Their Photographs", "One favorite photo for the cover, and up to four inside.")
paste_card(img, PHOTO1, 720, 1170, 990, angle=-1)
paste_card(img, PHOTO7, 1930, 1170, 990, angle=1)
band(img, 200, 1830, 2500, 1935, [("Shown with simple illustrations standing in for a family's own photographs, and the builder's sample person.", 48, False)])
brandmark(img); save(img, "mpb-4-photo.png")

# ---------- 5: HOW IT WORKS ----------
img = canvas(); header(img, "How It Works", "From purchase to a printed program, at your own pace")
paste_card(img, APP_DETAILS, 620, 1190, 600)
steps = [
    "Buy on Etsy. Your download starts right away, and the builder is yours to keep.",
    "Open START-HERE and launch the builder in your browser. Nothing to install.",
    "Answer the gentle steps and add photographs. Type each detail once.",
    "Download your 12 page program, print one test copy, then print your copies.",
]
steps_block(img, steps, x_circle=1150, x_text=1300, y_start=520, wrap=46)
band(img, 1100, 1600, 2580, 1880, [
    ("Runs in your browser, on your device.", 54, True),
    ("No account, no subscription,", 46, False),
    ("and your answers are never uploaded.", 46, False),
])
brandmark(img); save(img, "mpb-5-how.png")

# ---------- 6: WHAT YOU GET ----------
img = canvas(); header(img, "What You Get", "The builder, your program, and a one page quick start guide")
paste_card(img, APP_LOOK, 470, 1030, 430)
paste_card(img, GARDEN1, 1350, 1030, 700)
paste_card(img, QUICK1, 2230, 1030, 700)
caption(img, 470, 1560, "The Builder", 62); caption(img, 470, 1645, "2 covers and 2 styles", 54, bold=False, color=MUTE_TXT); caption(img, 470, 1725, "Yours to keep", 54, bold=False, color=MUTE_TXT)
caption(img, 1350, 1560, "Your Program", 62); caption(img, 1350, 1645, "12 pages, print ready", 54, bold=False, color=MUTE_TXT); caption(img, 1350, 1725, "US Letter PDF", 54, bold=False, color=MUTE_TXT)
caption(img, 2230, 1560, "Quick Start Guide", 62); caption(img, 2230, 1645, "One page, plain steps", 54, bold=False, color=MUTE_TXT); caption(img, 2230, 1725, "Included in the download", 54, bold=False, color=MUTE_TXT)
band(img, 200, 1830, 2500, 1905, [("Most families finish in under an hour. If you get stuck, message us and we will help.", 50, True)])
brandmark(img); save(img, "mpb-6-get.png")
print("done")
