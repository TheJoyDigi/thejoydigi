#!/usr/bin/env python3
"""Wedding Stationery Builder: 1-page Quick Start Guide PDF (fpdf2).
Ships inside the buyer ZIP as Quick-Start-Guide.pdf. Ivory Script kit
design: warm ink on ivory, soft taupe rose, fine gold. US Letter,
54pt margins, matching the suite engine's geometry.
Run with the pdfbuild venv python (fpdf2 installed there)."""
import os

from fpdf import FPDF

HERE = os.path.dirname(os.path.abspath(__file__))
LAUNCH = os.path.dirname(HERE)
FONTS = os.path.join(LAUNCH, "app", "fonts")
OUT = os.path.join(LAUNCH, "package-src", "Quick-Start-Guide.pdf")

INK = (63, 58, 51); CREAM = (251, 247, 239); TERRA = (176, 141, 122)
GOLD = (201, 168, 106); MUTE = (122, 114, 104)
GOLD_TX = (160, 124, 62); TINT = (240, 234, 224)
PW, PH, MARG = 612, 792, 54
CW = PW - 2 * MARG


def build():
    pdf = FPDF(unit="pt", format="letter")
    pdf.set_auto_page_break(False)
    pdf.add_font("cormorant", "", os.path.join(FONTS, "cormorant-garamond-v21-latin-500.ttf"))
    pdf.add_font("cormorant", "I", os.path.join(FONTS, "cormorant-garamond-v21-latin-500italic.ttf"))
    pdf.add_font("cormorantsemi", "", os.path.join(FONTS, "cormorant-garamond-v21-latin-700.ttf"))
    pdf.add_font("inter", "", os.path.join(FONTS, "inter-v20-latin-regular.ttf"))
    pdf.add_font("inter", "I", os.path.join(FONTS, "inter-v20-latin-italic.ttf"))
    pdf.add_font("interb", "", os.path.join(FONTS, "inter-v20-latin-700.ttf"))
    pdf.add_font("intersemi", "", os.path.join(FONTS, "inter-v20-latin-600.ttf"))
    pdf.add_page()
    pdf.set_fill_color(*CREAM)
    pdf.rect(0, 0, PW, PH, "F")

    def para(text, x, y, w, font, size, lh, color=INK, after=7):
        pdf.set_font(*font); pdf.set_font_size(size); pdf.set_text_color(*color)
        pdf.set_xy(x, y)
        pdf.multi_cell(w, lh, text, align="L")
        return pdf.get_y() + after

    # ---------- brand header ----------
    y = 52
    pdf.set_fill_color(*INK); pdf.rect(MARG, y, 42, 42, "F")
    pdf.set_font("cormorantsemi", ""); pdf.set_font_size(16)
    pdf.set_text_color(*CREAM); pdf.text(MARG + 8, y + 28, "W")
    pdf.set_text_color(*GOLD); pdf.text(MARG + 25, y + 28, "S")
    pdf.set_text_color(*INK)
    pdf.set_font("intersemi", ""); pdf.set_font_size(13)
    try: pdf.set_char_spacing(2.6)
    except Exception: pass
    pdf.text(MARG + 56, y + 19, "WEDDING STATIONERY BUILDER")
    try: pdf.set_char_spacing(0)
    except Exception: pass
    pdf.set_font("inter", "I"); pdf.set_font_size(9.5); pdf.set_text_color(*MUTE)
    pdf.text(MARG + 57, y + 35, "Day-of suite maker · Quick Start Guide")
    pdf.set_text_color(*INK)
    y += 58

    y = para("The whole day-of suite, from one set of answers",
             MARG, y, CW, ("cormorantsemi", ""), 23, 27, after=6)
    y = para("You bought the Builder itself: a small program that lives in this folder and runs "
             "in your web browser. Answer a few short questions once and download a matched "
             "stationery suite as one print-ready PDF: a welcome sign, the ceremony program, "
             "table numbers 1 to 12, place cards made from your guest list, a menu card, a "
             "thank you card, and a sheet of favor tags. Your names, date, and venue fill in "
             "everywhere they belong. Your answers save as you go. There is no subscription "
             "and nothing more to buy.",
             MARG, y, CW, ("inter", "I"), 10.5, 16, color=MUTE, after=4)
    pdf.set_draw_color(*TERRA); pdf.set_line_width(0.9)
    pdf.line(MARG, y, PW - MARG, y)
    y += 16

    # ---------- steps ----------
    steps = [
        ("Open START-HERE.html", "Double-click it in this folder and tap the Open the Builder button. "
         "Any modern browser works, on a computer, tablet, or phone. No internet needed."),
        ("Pick your look", "Two styles (Ivory Script and Garden Botanical) and two welcome signs. "
         "Type your names and date on the first screen and watch the sign change as you type."),
        ("Answer the steps", "Five short screens: names and date, venue, ceremony, tables and "
         "guests, and the menu. Type each detail once. For place cards, type or paste your "
         "guest list, one guest per line, with the table number after their name."),
        ("Add a photo, if you like", "One couple photo for the welcome sign, cropped on screen "
         "in your browser and never uploaded anywhere. No photo is lovely too: your initials "
         "appear as a monogram in the same place."),
        ("Download and print", "The last screen builds your suite as one US Letter PDF. Print one "
         "test sheet first. Place cards print eight to a sheet inside dashed cut guides, and "
         "favor tags six to a sheet with guides and a punch circle for ribbon or twine."),
    ]
    for i, (head, body) in enumerate(steps, 1):
        pdf.set_font("cormorantsemi", ""); pdf.set_font_size(16); pdf.set_text_color(*GOLD_TX)
        pdf.text(MARG, y + 14, "%d." % i)
        y2 = para(head, MARG + 30, y, CW - 30, ("cormorantsemi", ""), 14.5, 19, after=1)
        y = para(body, MARG + 30, y2, CW - 30, ("inter", ""), 10.5, 15.5, after=9)

    # ---------- honest notes card ----------
    y += 2
    card_h = 110
    pdf.set_fill_color(*TINT); pdf.rect(MARG, y, CW, card_h, "F")
    pdf.set_fill_color(*GOLD); pdf.rect(MARG, y, CW, 2.2, "F")
    yy = para("IN YOUR OWN WORDS", MARG + 16, y + 12, CW - 32, ("intersemi", ""), 9, 12, color=GOLD_TX, after=3)
    yy = para("The builder ships no ceremony text of its own beyond the shape of the program. "
              "Your order of service, your readings, and your thank you note are printed exactly "
              "as you type them, so the suite fits your ceremony, your faith, or simply your "
              "own words. Every name, date, and detail in the suite is one you entered.",
              MARG + 16, yy, CW - 32, ("inter", ""), 10, 14.5, after=0)
    y += card_h + 14

    para("Your information never leaves your device. The builder saves answers and your photo only "
         "in this browser, on this device, and sends nothing anywhere. Redoing your suite after a "
         "change of plans costs nothing: the builder is yours. If you get stuck, message us "
         "through Etsy and we will help you finish.",
         MARG, y, CW, ("inter", "I"), 9.5, 14, color=MUTE, after=0)

    pdf.output(OUT)
    print("wrote", OUT, os.path.getsize(OUT), "bytes, pages:", pdf.pages_count)


if __name__ == "__main__":
    build()
