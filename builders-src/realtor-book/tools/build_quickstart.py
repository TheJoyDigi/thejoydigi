#!/usr/bin/env python3
"""Realtor Book Builder: 1-page Quick Start Guide PDF (fpdf2).
Ships inside the buyer ZIP as Quick-Start-Guide.pdf. Kit design system:
ink #1A2E28 on cream #FAF6F0, terracotta #C67B5C, sage #8A9B8E, gold #C9A86A.
US Letter, 54pt margins, matching the book engine's geometry."""
import os

from fpdf import FPDF

HERE = os.path.dirname(os.path.abspath(__file__))
LAUNCH = os.path.dirname(HERE)
FONTS = os.path.join(LAUNCH, "app", "fonts")
OUT = os.path.join(LAUNCH, "package-src", "Quick-Start-Guide.pdf")

INK = (26, 46, 40); CREAM = (250, 246, 240); TERRA = (198, 123, 92)
SAGE = (138, 155, 142); GOLD = (201, 168, 106); MUTE = (92, 108, 100)
GOLD_TX = (160, 124, 62); TINT = (233, 233, 226)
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
    pdf.set_text_color(*CREAM); pdf.text(MARG + 8, y + 28, "R")
    pdf.set_text_color(*TERRA); pdf.text(MARG + 22, y + 28, "B")
    pdf.set_text_color(*INK)
    pdf.set_font("intersemi", ""); pdf.set_font_size(13)
    try: pdf.set_char_spacing(2.6)
    except Exception: pass
    pdf.text(MARG + 56, y + 19, "REALTOR BOOK BUILDER")
    try: pdf.set_char_spacing(0)
    except Exception: pass
    pdf.set_font("inter", "I"); pdf.set_font_size(9.5); pdf.set_text_color(*MUTE)
    pdf.text(MARG + 57, y + 35, "Listing Presentation Maker · Quick Start Guide")
    pdf.set_text_color(*INK)
    y += 58

    y = para("Make your listing presentation in about five minutes",
             MARG, y, CW, ("frauncessemi", ""), 21, 26, after=6)
    y = para("Thank you for choosing Realtor Book Builder. You bought the Builder itself: a small "
             "program that lives in this folder and runs in your web browser. Pick a cover, answer a "
             "few questions, and download a finished 16-page listing presentation and seller guide, "
             "ready to print. Make one for every listing, as often as you like. There is no "
             "subscription and nothing more to buy.",
             MARG, y, CW, ("inter", "I"), 10.5, 16, color=MUTE, after=4)
    pdf.set_draw_color(*SAGE); pdf.set_line_width(0.9)
    pdf.line(MARG, y, PW - MARG, y)
    y += 16

    # ---------- steps ----------
    steps = [
        ("Open START-HERE.html", "Double-click it in this folder and tap the Open the Builder button. "
         "Any modern browser works, on a computer, tablet, or phone. No internet needed."),
        ("Pick your look", "Two covers (Editorial Ink and Minimal Luxe) and two styles (Gallery Light "
         "and Noir Luxe). Type the property address first and watch the covers try it on."),
        ("Answer the steps", "Six short screens: you and your brokerage, the property, the pricing "
         "story, the marketing plan, the timeline, and your track record. Type each detail once and "
         "it fills in everywhere it belongs. Your answers save as you go, in this browser only."),
        ("Add your photo", "On the You and Your Brokerage step, add a headshot. It is cropped to a "
         "square in your browser and prints on your cover and your Meet Your Agent page. No photo? "
         "Your initials stand in, in the same spot."),
        ("Download and print", "The last screen builds your book: 16 pages, US Letter, print-ready. "
         "Print two copies for the appointment and keep the PDF as your master. Bring your answers "
         "up to date once, and every new listing starts from them."),
    ]
    for i, (head, body) in enumerate(steps, 1):
        pdf.set_font("frauncessemi", ""); pdf.set_font_size(15); pdf.set_text_color(*TERRA)
        pdf.text(MARG, y + 14, "%d." % i)
        y2 = para(head, MARG + 30, y, CW - 30, ("frauncessemi", ""), 13.5, 18, after=1)
        y = para(body, MARG + 30, y2, CW - 30, ("inter", ""), 10.5, 15.5, after=11)

    # ---------- honest notes card ----------
    y += 2
    card_h = 118
    pdf.set_fill_color(*TINT); pdf.rect(MARG, y, CW, card_h, "F")
    pdf.set_fill_color(*GOLD); pdf.rect(MARG, y, CW, 2.2, "F")
    yy = para("Before you present", MARG + 16, y + 12, CW - 32, ("intersemi", ""), 9, 12, color=GOLD_TX, after=3)
    yy = para("Every number in your book is one you typed, and the track record page prints a footer "
              "that says exactly that: Figures provided by the listing agent. Testimonials print word "
              "for word as you paste them, so paste only quotes your clients agreed to share. The "
              "license line prints exactly as you type it: check your brokerage and state rules for "
              "what it must say, and for any notices or logos your market requires, before you present.",
              MARG + 16, yy, CW - 32, ("inter", ""), 10, 14.5, after=0)
    y += card_h + 14

    para("Your information never leaves your device. The builder saves answers only in this browser, "
         "on this device, and sends nothing anywhere. Questions about your files? Message us any time "
         "through Etsy.",
         MARG, y, CW, ("inter", "I"), 9.5, 14, color=MUTE, after=0)

    pdf.output(OUT)
    print("wrote", OUT, os.path.getsize(OUT), "bytes, pages:", pdf.pages_count)


if __name__ == "__main__":
    build()
