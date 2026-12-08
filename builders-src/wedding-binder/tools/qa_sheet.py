#!/usr/bin/env python3
"""QA helper: render a PDF's pages and tile them into contact sheets, or
render chosen pages at reading resolution, for the visual pass.
Usage: qa_sheet.py sheet <pdf> <outprefix> [dpi] [per_sheet] [cols]
       qa_sheet.py pages <pdf> <outprefix> <dpi> <p1,p2,...>"""
import glob, os, subprocess, sys, tempfile
from PIL import Image


def render(pdf, dpi, first=None, last=None):
    d = tempfile.mkdtemp(dir=os.path.expanduser("~/workspace/.tmp"))
    cmd = ["pdftoppm", "-r", str(dpi), "-png"]
    if first:
        cmd += ["-f", str(first), "-l", str(last or first)]
    subprocess.run(cmd + [pdf, os.path.join(d, "p")], check=True, stderr=subprocess.DEVNULL)
    return sorted(glob.glob(os.path.join(d, "p-*.png")))


def main():
    mode, pdf, out = sys.argv[1:4]
    if mode == "sheet":
        dpi = int(sys.argv[4]) if len(sys.argv) > 4 else 40
        per = int(sys.argv[5]) if len(sys.argv) > 5 else 18
        cols = int(sys.argv[6]) if len(sys.argv) > 6 else 6
        fs = render(pdf, dpi)
        for k in range(0, len(fs), per):
            ims = [Image.open(f).convert("RGB") for f in fs[k:k + per]]
            w, h = ims[0].size
            rows = (len(ims) + cols - 1) // cols
            sheet = Image.new("RGB", (cols * w + (cols + 1) * 8, rows * h + (rows + 1) * 8), (110, 110, 110))
            for i, im in enumerate(ims):
                sheet.paste(im, (8 + (i % cols) * (w + 8), 8 + (i // cols) * (h + 8)))
            p = "%s-%d.png" % (out, k // per)
            sheet.save(p)
            print(p, sheet.size)
    else:
        dpi = int(sys.argv[4])
        for p in sys.argv[5].split(","):
            f = render(pdf, dpi, int(p))[0]
            dst = "%s-p%s.png" % (out, p)
            os.replace(f, dst)
            print(dst)


if __name__ == "__main__":
    main()
