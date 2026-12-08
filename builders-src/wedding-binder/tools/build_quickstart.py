#!/usr/bin/env python3
"""Wedding Day-Of Binder Builder: 1-page Quick Start Guide PDF (fpdf2).
Forked from the Memorial Program Builder quick start. Ships inside the
buyer ZIP as Quick-Start-Guide.pdf. Design system: the binder's Ivory and
Gold theme (cream paper, warm ink, gold hairlines), Fraunces and Inter,
US Letter with the binder's 54pt margins.
Run with the pdfbuild venv python (fpdf2 installed there)."""
import os

from fpdf import FPDF

HERE = os.path.dirname(os.path.abspath(__file__))
LAUNCH = os.path.dirname(HERE)
FONTS = os.path.join(LAUNCH, "app", "fonts")
OUT = os.path.join(LAUNCH, "package-src", "Quick-Start-Guide.pdf")

INK = (46, 42, 38); PAPER = (251, 248, 243); GOLD = (176, 141, 79); GOLD_TX = (134, 103, 47)
MUTE = (110, 101, 91); HAIR = (229, 217, 200); TINT = (244, 237, 226)
PW, PH, MARG = 612, 792, 54
CW = PW - 2 * MARG


def build():
    pdf = FPDF(unit="pt", format="letter")
    pdf.set_auto_page_break(False)
    pdf.set_title("Wedding Day-Of Binder Builder, Quick Start Guide")
    pdf.set_author("HavenHostKit")
    pdf.add_font("fraunces", "", os.path.join(FONTS, "fraunces-v38-latin-regular.ttf"))
    pdf.add_font("fraunces", "I", os.path.join(FONTS, "fraunces-v38-latin-italic.ttf"))
    pdf.add_font("frauncessemi", "", os.path.join(FONTS, "fraunces-v38-latin-600.ttf"))
    pdf.add_font("inter", "", os.path.join(FONTS, "inter-v20-latin-regular.ttf"))
    pdf.add_font("inter", "I", os.path.join(FONTS, "inter-v20-latin-italic.ttf"))
    pdf.add_font("intersemi", "", os.path.join(FONTS, "inter-v20-latin-600.ttf"))
    pdf.add_page()
    pdf.set_fill_color(*PAPER)
    pdf.rect(0, 0, PW, PH, "F")

    def para(text, x, y, w, font, size, lh, color=INK, after=7, align="L"):
        pdf.set_font(*font); pdf.set_font_size(size); pdf.set_text_color(*color)
        pdf.set_xy(x, y)
        pdf.multi_cell(w, lh, text, align=align)
        return pdf.get_y() + after

    def spaced(text, x, y, size, color, cs, font=("intersemi", "")):
        pdf.set_font(*font); pdf.set_font_size(size); pdf.set_text_color(*color)
        try: pdf.set_char_spacing(cs)
        except Exception: pass
        pdf.text(x, y, text)
        try: pdf.set_char_spacing(0)
        except Exception: pass

    # ---------- brand header: a small double-ring monogram ----------
    y = 50
    pdf.set_draw_color(*GOLD); pdf.set_line_width(0.9)
    pdf.ellipse(MARG, y, 44, 44, "D")
    pdf.set_line_width(0.4)
    pdf.ellipse(MARG + 4, y + 4, 36, 36, "D")
    pdf.set_font("fraunces", ""); pdf.set_font_size(14); pdf.set_text_color(*INK)
    pdf.text(MARG + 10, y + 27, "W")
    pdf.set_font("fraunces", "I"); pdf.set_font_size(8); pdf.set_text_color(*GOLD_TX)
    pdf.text(MARG + 23.5, y + 26, "&")
    pdf.set_font("fraunces", ""); pdf.set_font_size(14); pdf.set_text_color(*INK)
    pdf.text(MARG + 28, y + 27, "B")
    spaced("WEDDING DAY-OF BINDER BUILDER", MARG + 58, y + 19, 11, GOLD_TX, 2.4)
    pdf.set_font("inter", "I"); pdf.set_font_size(9.5); pdf.set_text_color(*MUTE)
    pdf.text(MARG + 58, y + 35, "by HavenHostKit  ·  Quick Start Guide")
    y += 66

    y = para("Your whole wedding day, in one binder", MARG, y, CW, ("fraunces", ""), 25, 30, after=6)
    y = para("Congratulations. You bought the Builder itself: a small program that lives in this folder and "
             "runs in your web browser. Answer the steps once and download two PDFs made from your answers: a "
             "finished 54 page Wedding Day-Of Binder and an 8 page phone itinerary. Your answers save as you go. "
             "There is no account, no subscription, and nothing more to buy.",
             MARG, y, CW, ("inter", "I"), 10.5, 16, color=MUTE, after=12)
    pdf.set_draw_color(*HAIR); pdf.set_line_width(0.6)
    pdf.line(MARG, y, PW - MARG, y)
    pdf.set_fill_color(*GOLD); pdf.rect(MARG, y - 0.7, 40, 1.4, "F")
    y += 18

    steps = [
        ("Open START-HERE.html", "Double-click it in this folder and tap Open the Builder. Any modern browser works, "
         "on a computer, tablet, or phone. No internet needed."),
        ("Choose a style and a cover", "Three styles (Ivory and Gold, Sage Garden, Modern Noir) and two covers "
         "(Arch and Monogram). Want to see a finished binder first? Tap See a sample binder."),
        ("Answer the steps", "Your names, venues, budget, guests, seating, vendors, wedding party, ceremony, "
         "reception, timeline, emergency contacts, photos, vows, honeymoon, and gifts. Only your two names are "
         "needed. Type a detail once and it appears everywhere it belongs."),
        ("Download and print", "The binder is 54 pages, US Letter, one page per sheet. Print single sided, stack the "
         "pages in order, and keep them in a one inch binder with tab dividers. It is not a folded booklet."),
        ("Share the phone itinerary", "An 8 page PDF sized for phones (4.25 x 7.5 in), with the timeline and key "
         "phone numbers. Send it to your wedding party and coordinator."),
    ]
    for i, (head, body) in enumerate(steps, 1):
        pdf.set_font("fraunces", "I"); pdf.set_font_size(17); pdf.set_text_color(*GOLD_TX)
        pdf.text(MARG, y + 15, "%d" % i)
        y2 = para(head, MARG + 28, y, CW - 28, ("frauncessemi", ""), 13, 17, after=1)
        y = para(body, MARG + 28, y2, CW - 28, ("inter", ""), 10.2, 15, after=11)

    y += 2
    card_h = 92
    pdf.set_fill_color(*TINT); pdf.rect(MARG, y, CW, card_h, "F")
    pdf.set_fill_color(*GOLD); pdf.rect(MARG, y, CW, 1.6, "F")
    spaced("PLANS CHANGE, AND THAT IS FINE", MARG + 16, y + 22, 8, GOLD_TX, 1.6)
    para("Come back to the builder, change any answer, and download fresh copies whenever you like. Blank rows on "
         "the list pages are there for anything that changes after you print. Prefer pen and paper, or typing into "
         "a PDF? The Fillable-Binder folder holds the same 54 pages with typeable fields and tick boxes.",
         MARG + 16, y + 30, CW - 32, ("inter", ""), 10, 14.5, after=0)
    y += card_h + 16

    para("Your information never leaves your device. The builder saves answers only in this browser, on this device, "
         "and sends nothing anywhere. Print one test copy first and read it through. If you get stuck, message us "
         "through Etsy and we will help.",
         MARG, y, CW, ("inter", "I"), 9.5, 14, color=MUTE, after=0)

    pdf.set_draw_color(*HAIR); pdf.set_line_width(0.5)
    pdf.line(MARG, 744, PW - MARG, 744)
    pdf.set_font("fraunces", "I"); pdf.set_font_size(9.5); pdf.set_text_color(*MUTE)
    pdf.text(MARG, 760, "Wedding Day-Of Binder Builder")
    spaced("QUICK START", PW - MARG - 58, 759.5, 6.8, GOLD_TX, 1.4)
    pdf.output(OUT)
    print("wrote", OUT, os.path.getsize(OUT), "bytes, pages:", pdf.pages_count)
    return y


if __name__ == "__main__":
    build()
