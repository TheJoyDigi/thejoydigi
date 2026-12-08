#!/usr/bin/env python3
"""Memorial Program Builder: 1-page Quick Start Guide PDF (fpdf2).
Ships inside the buyer ZIP as Quick-Start-Guide.pdf. Kit design system:
deep green ink on cream, sage, gold. US Letter, 54pt margins, matching
the program engine's geometry. Gentle copy throughout.
Run with the pdfbuild venv python (fpdf2 installed there)."""
import os

from fpdf import FPDF

HERE = os.path.dirname(os.path.abspath(__file__))
LAUNCH = os.path.dirname(HERE)
FONTS = os.path.join(LAUNCH, "app", "fonts")
OUT = os.path.join(LAUNCH, "package-src", "Quick-Start-Guide.pdf")

INK = (46, 58, 51); CREAM = (250, 247, 241); TERRA = (138, 155, 142)
SAGE = (138, 155, 142); GOLD = (201, 168, 106); MUTE = (103, 115, 106)
GOLD_TX = (160, 124, 62); TINT = (237, 235, 226)
PW, PH, MARG = 612, 792, 54
CW = PW - 2 * MARG


def build():
    pdf = FPDF(unit="pt", format="letter")
    pdf.set_auto_page_break(False)
    pdf.add_font("fraunces", "", os.path.join(FONTS, "fraunces-v38-latin-regular.ttf"))
    pdf.add_font("fraunces", "I", os.path.join(FONTS, "fraunces-v38-latin-italic.ttf"))
    pdf.add_font("frauncessemi", "", os.path.join(FONTS, "fraunces-v38-latin-600.ttf"))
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
    pdf.set_font("fraunces", ""); pdf.set_font_size(16)
    pdf.set_text_color(*CREAM); pdf.text(MARG + 7, y + 28, "M")
    pdf.set_text_color(*GOLD); pdf.text(MARG + 24, y + 28, "P")
    pdf.set_text_color(*INK)
    pdf.set_font("intersemi", ""); pdf.set_font_size(13)
    try: pdf.set_char_spacing(2.6)
    except Exception: pass
    pdf.text(MARG + 56, y + 19, "MEMORIAL PROGRAM BUILDER")
    try: pdf.set_char_spacing(0)
    except Exception: pass
    pdf.set_font("inter", "I"); pdf.set_font_size(9.5); pdf.set_text_color(*MUTE)
    pdf.text(MARG + 57, y + 35, "A gentle program maker · Quick Start Guide")
    pdf.set_text_color(*INK)
    y += 58

    y = para("Make the program in under an hour, at your own pace",
             MARG, y, CW, ("frauncessemi", ""), 21, 26, after=6)
    y = para("We are sorry for your loss. You bought the Builder itself: a small program that lives "
             "in this folder and runs in your web browser. Answer a few gentle questions and "
             "download a finished 12-page memorial service program, ready to print. Your answers "
             "save as you go, so you can stop and come back whenever you are ready. There is no "
             "subscription and nothing more to buy.",
             MARG, y, CW, ("inter", "I"), 10.5, 16, color=MUTE, after=4)
    pdf.set_draw_color(*SAGE); pdf.set_line_width(0.9)
    pdf.line(MARG, y, PW - MARG, y)
    y += 16

    # ---------- steps ----------
    steps = [
        ("Open START-HERE.html", "Double-click it in this folder and tap the Open the Builder button. "
         "Any modern browser works, on a computer, tablet, or phone. No internet needed."),
        ("Choose a look", "Two covers (Portrait and Garden) and two quiet styles (Garden Light and "
         "Classic Ivory). Type their name first and see how each cover holds it."),
        ("Answer the steps", "Seven short screens: their details, the service, the order of service, "
         "their story, readings, photos, and your thank you. Type each detail once and it appears "
         "everywhere it belongs."),
        ("Add photographs", "One favorite photo for the cover, and up to four for the photograph "
         "page. They are cropped in your browser and never uploaded anywhere. No photo is fine "
         "too: their initials stand in, in the same place."),
        ("Download and print", "The last screen builds your program: 12 pages, US Letter, one page "
         "per sheet. Print one test copy first and read it slowly. Then print your copies, stack "
         "the pages in order, and staple or clip along the left edge."),
    ]
    for i, (head, body) in enumerate(steps, 1):
        pdf.set_font("frauncessemi", ""); pdf.set_font_size(15); pdf.set_text_color(*GOLD_TX)
        pdf.text(MARG, y + 14, "%d." % i)
        y2 = para(head, MARG + 30, y, CW - 30, ("frauncessemi", ""), 13.5, 18, after=1)
        y = para(body, MARG + 30, y2, CW - 30, ("inter", ""), 10.5, 15.5, after=11)

    # ---------- honest notes card ----------
    y += 2
    card_h = 118
    pdf.set_fill_color(*TINT); pdf.rect(MARG, y, CW, card_h, "F")
    pdf.set_fill_color(*GOLD); pdf.rect(MARG, y, CW, 2.2, "F")
    yy = para("In your family's words", MARG + 16, y + 12, CW - 32, ("intersemi", ""), 9, 12, color=GOLD_TX, after=3)
    yy = para("The builder includes no poems, readings, or religious text of its own. The readings "
              "pages hold whatever your family loves, pasted or typed by you, so the program speaks "
              "in the words that are right for your family and your faith, or simply in your own "
              "words. Every name, date, and detail in the program is one you entered, printed "
              "exactly as you typed it.",
              MARG + 16, yy, CW - 32, ("inter", ""), 10, 14.5, after=0)
    y += card_h + 14

    para("Your information never leaves your device. The builder saves answers and photographs only "
         "in this browser, on this device, and sends nothing anywhere. If you get stuck at any "
         "point, message us through Etsy and we will help you finish, kindly and without any rush.",
         MARG, y, CW, ("inter", "I"), 9.5, 14, color=MUTE, after=0)

    pdf.output(OUT)
    print("wrote", OUT, os.path.getsize(OUT), "bytes, pages:", pdf.pages_count)


if __name__ == "__main__":
    build()
