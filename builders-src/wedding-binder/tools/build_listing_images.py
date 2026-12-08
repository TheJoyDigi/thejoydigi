#!/usr/bin/env python3
"""Wedding Day-Of Binder Builder listing images (2700x2025), following the
memorial/HavenHostKit listing image pattern, restyled in the binder's
Ivory and Gold system: cream canvas, Fraunces headline, gold hairline,
real product pages as cards with soft shadows, brandmark bottom right.
All art is real: pages rendered from binders the shipped renderer made
from the sample wedding (Maya Chen and Jordan Ellis, fictional), the phone
itinerary, and screenshots of the real app. No stock photos, no AI
imagery, no competitor images or names, no price in any image.
Door product images (listing-images/door/, 3 images) are rendered from
the shipped fillable door PDF, binder/day-of-timeline-emergency-pack.pdf,
exactly as a buyer receives it (bracketed labels mark the typeable fields).
Layout rules from the design polish pass (DESIGN-POLISH.md): headlines and
key claims stay inside a central safe zone (x 200 to 2500) so an Etsy
thumbnail crop keeps them; content is vertically centred between the
header and the brandmark, with no dead bands; p35 is used once (plus the
contents grid) so the set does not repeat one page.
Inputs (made by tools/run_qa.py): work/samples/*.pdf, work/shots/*.png"""
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import glob, json, os, subprocess

HERE = os.path.dirname(os.path.abspath(__file__))
L = os.path.dirname(HERE)
OUT = os.path.join(L, "listing-images")
PAGES = os.path.join(L, "work", "pages")
os.makedirs(OUT, exist_ok=True)
os.makedirs(PAGES, exist_ok=True)

INK = (46, 42, 38); PAPER = (251, 248, 243); GOLD = (176, 141, 79); GOLD_TX = (134, 103, 47)
MUTE = (110, 101, 91); HAIR = (229, 217, 200); TINT = (244, 237, 226); WHITE = (255, 255, 255)
CANVAS = (247, 242, 234)
FD = os.path.join(L, "app", "fonts")
SERIF = os.path.join(FD, "fraunces-v38-latin-regular.ttf")
SERIF_I = os.path.join(FD, "fraunces-v38-latin-italic.ttf")
SERIF_S = os.path.join(FD, "fraunces-v38-latin-600.ttf")
SANS = os.path.join(FD, "inter-v20-latin-regular.ttf")
SANS_S = os.path.join(FD, "inter-v20-latin-600.ttf")
W, H = 2700, 2025


def render(pdf, page, name, dpi=200):
    out = os.path.join(PAGES, "%s-p%d" % (name, page))
    for old in glob.glob(out + "-*.png"):
        os.remove(old)
    subprocess.run(["pdftoppm", "-png", "-r", str(dpi), "-f", str(page), "-l", str(page), pdf, out],
                   check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    return sorted(glob.glob(out + "-*.png"))[0]


S = lambda f: os.path.join(L, "work", "samples", f)
IVORY = S("sample-ivory-arch.pdf"); NOIR = S("sample-noir-monogram.pdf"); SAGE = S("sample-sage-monogram.pdf")
ITIN = S("sample-itinerary.pdf")
pg = {}
for n in (1, 3, 4, 10, 14, 17, 18, 20, 24, 29, 35, 36, 39, 42, 54):
    pg[n] = render(IVORY, n, "ivory", 200)
NOIR1 = render(NOIR, 1, "noir", 200)
SAGE1 = render(SAGE, 1, "sage", 200)
SAGE35 = render(SAGE, 35, "sage", 200)
it = {n: render(ITIN, n, "itin", 300) for n in (1, 2, 3, 4, 5, 8)}
DOORPDF = os.path.join(L, "binder", "day-of-timeline-emergency-pack.pdf")
door = {n: render(DOORPDF, n, "door", 200) for n in range(1, 8)}
DOOROUT = os.path.join(OUT, "door")
os.makedirs(DOOROUT, exist_ok=True)
APP_FORM = os.path.join(L, "work", "shots", "app-form.png")


def font(p, s): return ImageFont.truetype(p, s)
def tw(d, t, f): b = d.textbbox((0, 0), t, font=f); return b[2] - b[0]
def canvas(): return Image.new("RGB", (W, H), CANVAS)


def header(img, title, sub=None, size=118, y=86, italic_tail=None):
    d = ImageDraw.Draw(img)
    f, fi = font(SERIF, size), font(SERIF_I, size)
    tail = italic_tail or ""
    while tw(d, title, f) + tw(d, tail, fi) > 2440:
        size -= 4; f, fi = font(SERIF, size), font(SERIF_I, size)
    total = tw(d, title, f) + tw(d, tail, fi)
    x = (W - total) / 2
    d.text((x, y), title, font=f, fill=INK)
    if tail:
        d.text((x + tw(d, title, f), y), tail, font=fi, fill=GOLD_TX)
    yy = y + int(size * 1.42) + 16
    d.rectangle([(W / 2 - 70, yy), (W / 2 + 70, yy + 5)], fill=GOLD)
    if sub:
        fs = font(SANS, 56)
        while tw(d, sub, fs) > 2350: fs = font(SANS, fs.size - 2)
        d.text(((W - tw(d, sub, fs)) / 2, yy + 34), sub, font=fs, fill=MUTE)
        return yy + 34 + fs.size + 40
    return yy + 40


def brandmark(img, dark=False):
    d = ImageDraw.Draw(img)
    f = font(SERIF_I, 42)
    t = "Wedding Day-Of Binder Builder"
    d.text((W - tw(d, t, f) - 70, H - 88), t, font=f, fill=(150, 138, 120))


def card(path, w, angle=0, crop=None, border=0, radius=0):
    im = Image.open(path).convert("RGB")
    if crop:
        cw, ch = im.size
        im = im.crop((int(crop[0] * cw), int(crop[1] * ch), int(crop[2] * cw), int(crop[3] * ch)))
    h = int(im.height * w / im.width)
    im = im.resize((w, h), Image.LANCZOS)
    base = Image.new("RGBA", (w + 2 * border, h + 2 * border), (0, 0, 0, 0))
    m = Image.new("L", base.size, 0)
    ImageDraw.Draw(m).rounded_rectangle([0, 0, base.width - 1, base.height - 1], radius=radius, fill=255)
    fill = Image.new("RGBA", base.size, (30, 30, 32, 255) if border else (255, 255, 255, 255))
    base.paste(fill, (0, 0), m)
    if border:
        mi = Image.new("L", im.size, 0)
        ImageDraw.Draw(mi).rounded_rectangle([0, 0, w - 1, h - 1], radius=max(0, radius - border), fill=255)
        base.paste(im, (border, border), mi)
    else:
        base.paste(im, (0, 0))
    if angle:
        base = base.rotate(angle, expand=True, resample=Image.BICUBIC)
    return base


def paste(img, c, cx, cy, shadow=26, strength=0.2):
    sh_a = c.split()[3].point(lambda a: int(a * strength))
    blur = Image.new("L", (c.width + 160, c.height + 160), 0)
    blur.paste(sh_a, (80, 80))
    blur = blur.filter(ImageFilter.GaussianBlur(34))
    black = Image.new("RGBA", blur.size, (40, 32, 24, 255)); black.putalpha(blur)
    img.paste(black, (int(cx - c.width / 2 - 80 + shadow * 0.4), int(cy - c.height / 2 - 80 + shadow)), black)
    img.paste(c, (int(cx - c.width / 2), int(cy - c.height / 2)), c)


def page_card(img, path, cx, cy, w, angle=0, crop=None):
    paste(img, card(path, w, angle, crop), cx, cy)


def phone(img, path, cx, cy, w, angle=0):
    paste(img, card(path, w, angle, border=18, radius=58), cx, cy, shadow=30, strength=0.28)


def pill(img, text, cx, cy, size=46, fill=INK, color=PAPER):
    d = ImageDraw.Draw(img); f = font(SANS_S, size)
    w = tw(d, text, f) + 80
    d.rounded_rectangle([(cx - w / 2, cy - size), (cx + w / 2, cy + size)], radius=size, fill=fill)
    d.text((cx - tw(d, text, f) / 2, cy - size * 0.62), text, font=f, fill=color)


def caption(img, x, y, text, size=48, fnt=SANS_S, color=INK, center=True):
    d = ImageDraw.Draw(img); f = font(fnt, size)
    d.text((x - tw(d, text, f) / 2 if center else x, y), text, font=f, fill=color)


def save(img, name, out=None):
    img.convert("RGB").save(os.path.join(out or OUT, name), "PNG", optimize=True)
    print("saved", name)




# ---------- polish helpers ----------
SAFE_W = 2300  # headline width cap: keeps x 200 to 2500 clear for thumbnail crops
FOOT = 1890    # content must end above the brandmark band


def headline(img, lines, size=116, y=78, sub=None, sub_color=MUTE, sub_size=54):
    """lines: list of (plain, italic) pairs, one per line, each centred.
    Returns the y where content may start."""
    d = ImageDraw.Draw(img)
    f, fi = font(SERIF, size), font(SERIF_I, size)
    while max(tw(d, a, f) + tw(d, b, fi) for a, b in lines) > SAFE_W:
        size -= 2; f, fi = font(SERIF, size), font(SERIF_I, size)
    lh = int(size * 1.22)
    for i, (a, b) in enumerate(lines):
        total = tw(d, a, f) + tw(d, b, fi)
        x = (W - total) / 2; yy = y + i * lh
        if a: d.text((x, yy), a, font=f, fill=INK)
        if b: d.text((x + (tw(d, a, f) if a else 0), yy), b, font=fi, fill=GOLD_TX)
    yy = y + len(lines) * lh + int(size * 0.26)
    d.rectangle([(W / 2 - 70, yy), (W / 2 + 70, yy + 5)], fill=GOLD)
    if sub:
        fs = font(SANS, sub_size)
        while tw(d, sub, fs) > SAFE_W: fs = font(SANS, fs.size - 2)
        d.text(((W - tw(d, sub, fs)) / 2, yy + 34), sub, font=fs, fill=sub_color)
        return yy + 34 + fs.size + 30
    return yy + 30


def mark(img, text="Wedding Day-Of Binder Builder"):
    d = ImageDraw.Draw(img)
    f = font(SERIF_I, 42)
    d.text((W - tw(d, text, f) - 70, H - 88), text, font=f, fill=(150, 138, 120))


def seal(img, cx, cy, r, big, small):
    """A round stationery seal: gold double ring, big Fraunces number, small caps label."""
    d = ImageDraw.Draw(img)
    sh = Image.new("L", (2 * r + 120, 2 * r + 120), 0)
    ImageDraw.Draw(sh).ellipse([60, 60, 60 + 2 * r, 60 + 2 * r], fill=70)
    sh = sh.filter(ImageFilter.GaussianBlur(22))
    blk = Image.new("RGBA", sh.size, (40, 32, 24, 255)); blk.putalpha(sh)
    img.paste(blk, (int(cx - r - 60 + 6), int(cy - r - 60 + 16)), blk)
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=INK)
    d.ellipse([cx - r + 16, cy - r + 16, cx + r - 16, cy + r - 16], outline=GOLD, width=4)
    d.ellipse([cx - r + 28, cy - r + 28, cx + r - 28, cy + r - 28], outline=(120, 98, 62), width=2)
    fb = font(SERIF, int(r * 0.78))
    b = d.textbbox((0, 0), big, font=fb)
    d.text((cx - (b[2] - b[0]) / 2 - b[0], cy - r * 0.18 - (b[3] - b[1]) / 2 - b[1]), big, font=fb, fill=PAPER)
    fs = font(SANS_S, int(r * 0.2))
    spaced = " ".join(small.upper())
    d.text((cx - tw(d, spaced, fs) / 2, cy + r * 0.34), spaced, font=fs, fill=(214, 186, 128))


def binder_spread(img, left, right, cx, cy, pw):
    """An open three ring binder seen from above: linen board, two real pages, rings at the spine."""
    ph = int(pw * 11 / 8.5)
    gap, pad = 70, 34
    bw, bh = 2 * pw + gap + 2 * pad, ph + 2 * pad
    board = Image.new("RGBA", (bw, bh), (0, 0, 0, 0))
    bd = ImageDraw.Draw(board)
    bd.rounded_rectangle([0, 0, bw - 1, bh - 1], radius=26, fill=(201, 186, 160, 255))
    bd.rounded_rectangle([6, 6, bw - 7, bh - 7], radius=22, outline=(186, 170, 142, 255), width=2)
    sx = bw // 2
    bd.rectangle([sx - gap // 2 + 10, 0, sx + gap // 2 - 10, bh], fill=(186, 170, 142, 255))
    for x0, path in ((pad, left), (pad + pw + gap, right)):
        pg_im = Image.open(path).convert("RGB").resize((pw, ph), Image.LANCZOS)
        board.paste(pg_im, (x0, pad))
    # spine shading on the inner page edges
    for i in range(26):
        a = int(46 * (1 - i / 26))
        bd.line([(pad + pw - 1 - i, pad), (pad + pw - 1 - i, pad + ph)], fill=(80, 62, 40, a))
        bd.line([(pad + pw + gap + i, pad), (pad + pw + gap + i, pad + ph)], fill=(80, 62, 40, a))
    over = Image.new("RGBA", board.size, (0, 0, 0, 0))
    od = ImageDraw.Draw(over)
    for fy in (0.2, 0.5, 0.8):
        ry = int(pad + ph * fy)
        od.rounded_rectangle([sx - 74, ry - 24, sx + 74, ry + 24], radius=24, outline=(150, 146, 140, 255), width=10)
        od.rounded_rectangle([sx - 70, ry - 20, sx + 70, ry + 20], radius=20, outline=(214, 212, 208, 255), width=4)
    board = Image.alpha_composite(board, over)
    paste(img, board, cx, cy, shadow=30, strength=0.26)
    return bw, bh


def label(img, x, y, text, size=40, color=GOLD_TX, center=True):
    d = ImageDraw.Draw(img); f = font(SANS_S, size)
    spaced = " ".join(text.upper())
    d.text((x - tw(d, spaced, f) / 2 if center else x, y), spaced, font=f, fill=color)


# ---------- 1: HERO ----------
img = canvas()
y0 = headline(img, [("Answer a few questions.", ""), ("", "Get your finished Day-Of Binder PDF.")], 122, 64)
bw, bh = binder_spread(img, pg[1], pg[3], 1120, 1250, 760)
phone(img, it[3], 2210, 1300, 500, angle=4)
seal(img, 2210, 610, 190, "54", "pages")
label(img, 1120, 1250 + bh / 2 + 46, "The binder, printed from your answers", 33, MUTE)
label(img, 2210, 1300 + 470 + 40, "Plus a phone itinerary", 33, MUTE)
mark(img); save(img, "wdb-1-hero.png")

# ---------- 2: THE BUILDER FORM ----------
img = canvas()
y0 = headline(img, [("Not another Canva file. ", "You answer, it builds.")], 112, 70)
crop_h = 0.905
shot = card(APP_FORM, 2160, crop=(0.0, 0.0, 1.0, crop_h), border=0, radius=26)
scx, scy = W / 2, (y0 + 1790) / 2 + 10
paste(img, shot, scx, scy, shadow=24, strength=0.24)
# numbered callouts on the three answered fields, from the shooter's measured field boxes
rects = json.load(open(os.path.join(L, "work", "shots", "app-form.rects.json")))
k = 2160 / 2880 * 2  # CSS px -> listing px (shot is 2880 wide at deviceScaleFactor 2)
left, top = scx - shot.width / 2, scy - shot.height / 2
d = ImageDraw.Draw(img); fn = font(SERIF_S, 46)
for i, r in enumerate(rects):
    cy = top + (r["y"] + r["h"] / 2) * k
    cx = left + r["x"] * k - 64
    d.ellipse([cx - 36, cy - 36, cx + 36, cy + 36], fill=INK)
    t = str(i + 1); b = d.textbbox((0, 0), t, font=fn)
    d.text((cx - (b[2] - b[0]) / 2 - b[0], cy - (b[3] - b[1]) / 2 - b[1]), t, font=fn, fill=PAPER)
caption(img, W / 2, 1822, "The real builder, in your browser. Three answers in, and the cover is already yours.", 46, SANS, MUTE)
mark(img); save(img, "wdb-2-builder.png")

# ---------- 3: CONTENTS ----------
img = canvas()
y0 = headline(img, [("What is inside: ", "54 pages")], 112, 70)
d = ImageDraw.Draw(img)
grid = [1, 3, 4, 10, 14, 17, 18, 20, 29, 35, 39, 42]
gw = 336; gh = int(gw * 11 / 8.5); pitch_x, pitch_y = gw + 44, gh + 70
gx0 = 170
gy0 = y0 + max(0, (FOOT - y0 - 3 * pitch_y) / 2) + 10
for i, n in enumerate(grid):
    cx = gx0 + (i % 4) * pitch_x + gw / 2
    cy = gy0 + (i // 4) * pitch_y + gh / 2
    page_card(img, pg[n], cx, cy, gw)
    caption(img, cx, cy + gh / 2 + 12, "p. %d" % n, 30, SANS, MUTE)
sx = 1740
secs = ["Cover, welcome, at a glance", "Six countdown checklists", "Budget summary and trackers", "Guest list and count",
        "Seating: head table and rounds", "Vendor directory and payments", "Wallet cards to cut out", "Wedding party and family",
        "Ceremony and processional", "Reception, music, and toasts", "Day-of timeline, four parts", "Emergency, kit, rain plan",
        "Photo shot list", "Vows, speeches, license notes", "Thank yous, honeymoon, notes"]
lh = 84
block = 110 + len(secs) * lh
yy = gy0 + (3 * pitch_y - 70 - block) / 2
d.text((sx, yy), "Fifteen sections, in order", font=font(SERIF_S, 60), fill=INK)
yy += 110
for s in secs:
    d.rectangle([(sx, yy + 24), (sx + 18, yy + 28)], fill=GOLD)
    d.text((sx + 40, yy), s, font=font(SANS, 44), fill=INK); yy += lh
mark(img); save(img, "wdb-3-contents.png")

# ---------- 4: SEATING + TIMELINE ZOOM ----------
img = canvas()
y0 = headline(img, [("Seating chart and timeline, ", "from your answers")], 108, 70)
crop = (0.06, 0.045, 0.94, 0.66)
cards = [card(pg[18], 1180, 0, crop), card(pg[35], 1180, 0, crop)]
ch = cards[0].height
cy = y0 + (FOOT - 110 - y0) / 2
for c, x, t in ((cards[0], W / 2 - 625, "Every round table, named"), (cards[1], W / 2 + 625, "The day, hour by hour")):
    paste(img, c, x, cy)
    caption(img, x, cy + ch / 2 + 44, t, 54, SANS_S, INK)
mark(img); save(img, "wdb-4-seating-timeline.png")

# ---------- 5: WHAT YOU NEED ----------
img = canvas()
y0 = headline(img, [("Everything you need, ", "nothing you don't")], 112, 70)
d = ImageDraw.Draw(img)
cx0, cw = 230, 2240
cy0 = y0 + 50; ch = FOOT - 40 - cy0
d.rounded_rectangle([(cx0, cy0), (cx0 + cw, cy0 + ch)], radius=36, fill=PAPER, outline=HAIR, width=3)
page_card(img, pg[1], cx0 + 430, cy0 + ch / 2 - 10, 600, angle=-2)
phone(img, it[1], cx0 + 770, cy0 + ch / 2 + 340, 250, angle=5)
items = [("No Canva.", "Nothing to design, nothing to drag around."),
         ("No software to install.", "It opens in the browser you already have."),
         ("Works offline.", "Your answers stay on your device."),
         ("Print at home or any copy shop.", "US Letter sheets. On A4, choose Fit to page."),
         ("Binder plus phone itinerary.", "54 binder pages and an 8 page phone PDF.")]
tx = cx0 + 1000
pitch = (ch - 120) / len(items)
yy = cy0 + 70
for head_t, body in items:
    d.ellipse([(tx - 80, yy + 16), (tx - 40, yy + 56)], outline=GOLD, width=4)
    d.line([(tx - 70, yy + 36), (tx - 62, yy + 45), (tx - 48, yy + 26)], fill=GOLD_TX, width=5)
    f = font(SERIF_S, 60)
    while tw(d, head_t, f) > cx0 + cw - 80 - tx: f = font(SERIF_S, f.size - 2)
    d.text((tx, yy), head_t, font=f, fill=INK)
    d.text((tx, yy + 82), body, font=font(SANS, 44), fill=MUTE)
    yy += pitch
mark(img); save(img, "wdb-5-what-you-need.png")

# ---------- 6: COMPARISON ----------
img = canvas()
y0 = headline(img, [("Finished for you, ", "not handed to you")], 112, 70)
d = ImageDraw.Draw(img)
colw, gap = 1080, 90
L0 = (W - 2 * colw - gap) / 2; R0 = L0 + colw + gap
top = y0 + 20; bot = 1790
d.rounded_rectangle([(L0, top), (L0 + colw, bot)], radius=34, fill=PAPER, outline=GOLD, width=4)
d.rounded_rectangle([(R0, top), (R0 + colw, bot)], radius=34, fill=(239, 235, 229), outline=HAIR, width=3)
d.text((L0 + 70, top + 56), "This binder builder", font=font(SERIF_S, 62), fill=INK)
d.text((L0 + 70, top + 134), "54 pages, already personalised", font=font(SERIF_I, 50), fill=GOLD_TX)
d.text((R0 + 70, top + 56), "A 500-page Canva bundle", font=font(SERIF_S, 62), fill=MUTE)
d.text((R0 + 70, top + 134), "you fill in by hand", font=font(SERIF_I, 50), fill=MUTE)
vis_cy = top + 530
page_card(img, pg[1], L0 + colw / 2 - 200, vis_cy, 400, angle=-3)
page_card(img, pg[3], L0 + colw / 2 + 200, vis_cy + 14, 400, angle=3)
# the bundle side: plain blank sheets, drawn, no competitor imagery
sw, sh_ = 320, 414
bx0 = R0 + colw / 2 - (sw + 4 * 30) / 2
by0 = vis_cy - (sh_ + 4 * 20) / 2
for k2 in range(5):
    x, y = bx0 + k2 * 30, by0 + k2 * 20
    d.rectangle([(x, y), (x + sw, y + sh_)], fill=(252, 251, 249), outline=(205, 200, 192), width=3)
    for ln in range(7):
        d.line([(x + 34, y + 60 + ln * 40), (x + sw - 34, y + 60 + ln * 40)], fill=(225, 221, 214), width=3)
rows_l = ["Your names, venues, and vendors, placed", "Timeline, seating, budget, from your answers",
          "Change an answer, download a fresh copy", "No design app, no account, works offline"]
rows_r = ["Every page typed or written in by hand", "Hundreds of pages to sort through",
          "Edits mean redoing pages one by one", "Usually needs a design app and an account"]
ry0 = vis_cy + 400
rp = (bot - 60 - ry0) / 4
for i, (a, b) in enumerate(zip(rows_l, rows_r)):
    y = ry0 + i * rp
    d.text((L0 + 70, y), "+", font=font(SANS_S, 50), fill=GOLD_TX)
    d.text((L0 + 120, y + 6), a, font=font(SANS, 38), fill=INK)
    d.text((R0 + 70, y), "-", font=font(SANS_S, 50), fill=MUTE)
    d.text((R0 + 120, y + 6), b, font=font(SANS, 38), fill=MUTE)
caption(img, W / 2, 1828, "A general comparison with fill-it-yourself template bundles, not with any one product.", 36, SANS, MUTE)
mark(img); save(img, "wdb-6-comparison.png")

# ---------- 7: SAMPLE FINISHED PAGE ----------
img = canvas()
y0 = headline(img, [("A finished page, ", "from the sample wedding")], 112, 70)
pw7 = 1180; ph7 = int(pw7 * 11 / 8.5)
avail = FOOT - y0
if ph7 > avail - 20:
    pw7 = int((avail - 20) * 8.5 / 11); ph7 = int(pw7 * 11 / 8.5)
pcy = y0 + avail / 2
page_card(img, pg[3], 1010, pcy, pw7)
d = ImageDraw.Draw(img)
x = 1010 + pw7 / 2 + 130
blocks = [("Page 3", SANS_S, 46, GOLD_TX, 70), ("At a glance", SERIF, 92, INK, 140),
          ("Names, date, both venues,", SANS, 48, MUTE, 68), ("start times, and the people", SANS, 48, MUTE, 68),
          ("to call, from your answers.", SANS, 48, MUTE, 110),
          ("Keep it at the front. It is", SANS, 48, MUTE, 68), ("the page everyone asks for.", SANS, 48, MUTE, 110),
          ("Maya Chen and Jordan Ellis", SANS, 48, GOLD_TX, 68), ("are the builder's fictional", SANS, 48, GOLD_TX, 68),
          ("sample couple.", SANS, 48, GOLD_TX, 0)]
total = sum(b[4] for b in blocks) + 60
yy = pcy - total / 2
for t, fnt, sz, col, adv in blocks:
    d.text((x, yy), t, font=font(fnt, sz), fill=col); yy += adv
mark(img); save(img, "wdb-7-sample-page.png")

# ---------- 8: THE PHONE ITINERARY ----------
img = canvas()
y0 = headline(img, [("The day-of itinerary, ", "sized for your phone")], 112, 70)
pw8 = 490
ph8 = int(pw8 * 7.5 / 4.25) + 36
pcy = y0 + (1760 - y0) / 2 + 60
for (n, x, a) in ((1, 465, -4), (3, 1055, -1.2), (4, 1645, 1.2), (8, 2235, 4)):
    phone(img, it[n], x, pcy, pw8, angle=a)
caption(img, W / 2, pcy + ph8 / 2 + 70, "8 pages, 4.25 x 7.5 in, made from the same answers. Send it to your wedding party.", 46, SANS, MUTE)
mark(img); save(img, "wdb-8-phone-itinerary.png")

# ================= DOOR PRODUCT: Day-Of Timeline and Emergency Pack =================
DMARK = "Day-Of Timeline and Emergency Pack"

# door 1: hero
img = canvas()
y0 = headline(img, [("The day-of timeline ", "and emergency pack")], 116, 64,
              sub="7 fillable pages. Type into it, or print it and write.", sub_color=GOLD_TX, sub_size=56)
mid = y0 + (FOOT - y0) / 2 + 70
# a left-to-right cascade: each page sits on the one before, so every headline stays visible
page_card(img, door[1], 760, mid - 10, 800, angle=-3)
page_card(img, door[5], 1330, mid + 10, 800, angle=0)
page_card(img, door[6], 1930, mid + 30, 800, angle=3)
seal(img, 2370, y0 + 120, 165, "7", "pages")
mark(img, DMARK); save(img, "door-1-hero.png", DOOROUT)

# door 2: what is inside
img = canvas()
y0 = headline(img, [("What is inside: ", "7 pages")], 112, 70)
gw2 = 460; gh2 = int(gw2 * 11 / 8.5)
names = ["The morning", "The ceremony", "The reception", "End of night",
         "Who to call", "The emergency kit", "Rain and backup plan"]
rowpitch = gh2 + 120
gy = y0 + max(0, (FOOT - y0 - 2 * rowpitch) / 2) + 10
for i in range(7):
    row, col = (0, i) if i < 4 else (1, i - 4)
    n_in_row = 4 if row == 0 else 3
    px = (W - (n_in_row * gw2 + (n_in_row - 1) * 70)) / 2 + col * (gw2 + 70) + gw2 / 2
    py = gy + row * rowpitch + gh2 / 2
    page_card(img, door[i + 1], px, py, gw2)
    caption(img, px, py + gh2 / 2 + 22, names[i], 40, SANS_S, INK)
mark(img, DMARK); save(img, "door-2-inside.png", DOOROUT)

# door 3: detail, readable
img = canvas()
y0 = headline(img, [("Ready for every ", "what if")], 112, 70)
crop3 = (0.06, 0.045, 0.94, 0.68)
cards = [card(door[5], 1180, 0, crop3), card(door[6], 1180, 0, crop3)]
ch = cards[0].height
cy = y0 + (FOOT - 110 - y0) / 2
for c, x, t in ((cards[0], W / 2 - 625, "Big, clear type for every number"), (cards[1], W / 2 + 625, "Tick boxes for the kit")):
    paste(img, c, x, cy)
    caption(img, x, cy + ch / 2 + 44, t, 54, SANS_S, INK)
mark(img, DMARK); save(img, "door-3-detail.png", DOOROUT)
print("done")
