"""Full-wrap paperback cover for KDP: 8.5 x 11 in trim, white paper, 0.125 in bleed."""
import random, sys
from pathlib import Path
from reportlab.pdfgen import canvas
from reportlab.lib.units import inch
from reportlab.lib.colors import HexColor, white
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont

HERE = Path(__file__).parent
sys.path.insert(0, str(HERE))
from config import *

pdfmetrics.registerFont(TTFont("AH", str(HERE / "fonts/AtkinsonHyperlegible-Regular.ttf")))
pdfmetrics.registerFont(TTFont("AHB", str(HERE / "fonts/AtkinsonHyperlegible-Bold.ttf")))

BLEED = 0.125 * inch
TW, TH = 8.5 * inch, 11 * inch
SPINE = PAGES * 0.002252 * inch          # KDP white paper
W = 2 * BLEED + 2 * TW + SPINE
H = 2 * BLEED + TH
BACK_X0 = BLEED                          # back trim left
SPINE_X0 = BLEED + TW
FRONT_X0 = SPINE_X0 + SPINE
SAFE = 0.375 * inch                      # keep text well inside the trim

TEAL = HexColor("#0E4F55")
TEAL_DARK = HexColor("#0A3C41")
YELLOW = HexColor("#FFC93C")
CORAL = HexColor("#F2665C")
CREAM = HexColor("#FFF8EC")
NAVY = HexColor("#13293D")
MINT = HexColor("#9ED9CC")


def mini_grid(c, x, y_top, cell, letters, highlights, size):
    n = len(letters)
    c.setLineCap(1)
    for (r1, c1, r2, c2, col) in highlights:
        c.setStrokeColor(col); c.setLineWidth(cell * 0.82)
        c.line(x + c1 * cell + cell / 2, y_top - r1 * cell - cell / 2, x + c2 * cell + cell / 2, y_top - r2 * cell - cell / 2)
    c.setLineCap(0)
    for r, row in enumerate(letters):
        for col, ch in enumerate(row):
            c.setFillColor(NAVY); c.setFont("AHB", size)
            c.drawCentredString(x + col * cell + cell / 2, y_top - r * cell - cell / 2 - size * 0.35, ch)


def demo_letters(n, words, seed):
    rng = random.Random(seed)
    g = [[rng.choice("ABCDEFGHIKLMNOPRSTUVWY") for _ in range(n)] for _ in range(n)]
    hl = []
    for w, r, c0, dr, dc, col in words:
        for i, ch in enumerate(w):
            g[r + dr * i][c0 + dc * i] = ch
        hl.append((r, c0, r + dr * (len(w) - 1), c0 + dc * (len(w) - 1), col))
    return ["".join(row) for row in g], hl


def front(c):
    x0, x1 = FRONT_X0, FRONT_X0 + TW
    mid = (x0 + x1) / 2
    top = BLEED + TH
    c.setFillColor(YELLOW); c.setFont("AHB", 56)
    c.drawCentredString(mid, top - 1.35 * inch, "LARGE PRINT")
    c.setFillColor(white); c.setFont("AHB", 74)
    c.drawCentredString(mid, top - 2.45 * inch, "WORD SEARCH")
    c.setFillColor(MINT); c.setFont("AH", 34)
    c.drawCentredString(mid, top - 3.1 * inch, "for Adults")
    # puzzle card
    n, cell = 9, 0.5 * inch
    cw = n * cell + 0.6 * inch
    cx = mid - cw / 2
    cy_top = top - 3.55 * inch
    c.setFillColor(CREAM); c.roundRect(cx, cy_top - cw, cw, cw, 0.3 * inch, stroke=0, fill=1)
    letters, hl = demo_letters(n, [("RELAX", 1, 1, 0, 1, YELLOW), ("SMILE", 2, 7, 1, 0, MINT),
                                   ("PUZZLE", 3, 0, 1, 1, HexColor("#F9B4AE")), ("FUN", 8, 6, 0, 1, YELLOW)], 7)
    mini_grid(c, cx + 0.3 * inch, cy_top - 0.3 * inch, cell, letters, hl, 25)
    # badge
    bx, by, br = cx + cw - 0.15 * inch, cy_top - 0.1 * inch, 0.82 * inch
    c.setFillColor(CORAL); c.circle(bx, by, br, stroke=0, fill=1)
    c.setFillColor(white); c.setFont("AHB", 40); c.drawCentredString(bx, by + 0.02 * inch, "100")
    c.setFont("AHB", 15); c.drawCentredString(bx, by - 0.3 * inch, "PUZZLES")
    # feature chips
    feats = ["Extra-large letters", "Easy to hard", "Full answer key"]
    c.setFont("AHB", 17)
    widths = [pdfmetrics.stringWidth(f, "AHB", 17) + 0.36 * inch for f in feats]
    gap = 0.16 * inch
    total = sum(widths) + gap * 2
    fx = mid - total / 2
    fy = cy_top - cw - 0.65 * inch
    for f, w in zip(feats, widths):
        c.setFillColor(TEAL_DARK); c.roundRect(fx, fy, w, 0.42 * inch, 0.21 * inch, stroke=0, fill=1)
        c.setFillColor(white); c.drawCentredString(fx + w / 2, fy + 0.14 * inch, f)
        fx += w + gap
    c.setFillColor(YELLOW); c.setFont("AHB", 20)
    c.drawCentredString(mid, BLEED + 0.95 * inch, f"VOLUME {VOLUME}")
    c.setFillColor(white); c.setFont("AH", 18)
    c.drawCentredString(mid, BLEED + 0.6 * inch, BRAND)


def spine(c):
    if SPINE < 0.25 * inch:
        return
    c.saveState()
    c.translate(SPINE_X0 + SPINE / 2, BLEED + TH / 2)
    c.rotate(-90)
    c.setFillColor(white); c.setFont("AHB", 11)
    c.drawCentredString(-0.6 * inch, -4, "LARGE PRINT WORD SEARCH FOR ADULTS")
    c.setFillColor(YELLOW); c.drawCentredString(2.55 * inch, -4, f"VOL. {VOLUME}")
    c.setFillColor(MINT); c.setFont("AH", 10); c.drawCentredString(-4.2 * inch, -4, BRAND)
    c.restoreState()


def wrap(text, font, size, width):
    out, line = [], ""
    for word in text.split():
        t = (line + " " + word).strip()
        if pdfmetrics.stringWidth(t, font, size) <= width:
            line = t
        else:
            out.append(line); line = word
    return out + ([line] if line else [])


def back(c):
    x0, x1 = BACK_X0 + SAFE + 0.15 * inch, SPINE_X0 - SAFE - 0.15 * inch
    top = BLEED + TH
    y = top - 1.0 * inch
    c.setFillColor(YELLOW); c.setFont("AHB", 30)
    for ln in ["Relax with 100 puzzles", "you can actually read."]:
        c.drawString(x0, y, ln); y -= 40
    y -= 14
    c.setFillColor(white)
    for ln in wrap("Big, bold letters, clear grids and themes from everyday life: garden birds, baking day, "
                   "the seaside, great rivers, Finland, games night and many more. Every puzzle has its own "
                   "page, with a tick box beside each word so you never lose your place.", "AH", 17, x1 - x0):
        c.setFont("AH", 17); c.drawString(x0, y, ln); y -= 25
    y -= 22
    for b in ["100 themed puzzles, one per page",
              "Extra-large print: 21-point grid letters",
              "Easy, medium and hard levels",
              "Set in Atkinson Hyperlegible, a typeface made",
              "    for readers with low vision",
              "Full answer key with every word shaded",
              "Large 8.5 x 11 inch pages"]:
        c.setFillColor(YELLOW); c.setFont("AHB", 17)
        if not b.startswith("    "):
            c.drawString(x0, y, "✓" if False else "•")
        c.setFillColor(white); c.setFont("AH", 17); c.drawString(x0 + 0.3 * inch, y, b.strip()); y -= 27
    y -= 20
    c.setFillColor(MINT); c.setFont("AHB", 17)
    c.drawString(x0, y, "A thoughtful gift for parents, grandparents and puzzle lovers.")
    c.setFillColor(white); c.setFont("AHB", 18)
    c.drawString(x0, BLEED + 0.5 * inch, BRAND)
    # sample page: puzzle 13, drawn from the real puzzle data
    import json
    pz = json.loads((HERE / "build/puzzles.json").read_text())[12]
    cell = 0.135 * inch
    gw = cell * 15
    card_x, card_y, card_w, card_h = x0, BLEED + 1.0 * inch, gw + 1.1 * inch, gw + 0.75 * inch
    c.setFillColor(CREAM); c.roundRect(card_x, card_y, card_w, card_h, 0.15 * inch, stroke=0, fill=1)
    c.setFillColor(NAVY); c.setFont("AHB", 12)
    c.drawCentredString(card_x + card_w / 2, card_y + card_h - 0.32 * inch, f"Inside: Puzzle {pz['n']}, {pz['title']}")
    mini_grid(c, card_x + 0.55 * inch, card_y + card_h - 0.5 * inch, cell, pz["grid"], [], 8)
    c.setFillColor(white); c.setFont("AH", 14)
    tx = card_x + card_w + 0.3 * inch
    ty = card_y + card_h - 0.4 * inch
    for ln in ["Shown here at", "reduced size.", "", "In the book, every", "grid fills a full", "8.5 x 11 inch page."]:
        c.drawString(tx, ty, ln); ty -= 20
    # barcode area (KDP places it here: bottom right of back, 2 x 1.2 in) is left clear


def main():
    out = HERE / "build/cover.pdf"
    c = canvas.Canvas(str(out), pagesize=(W, H), initialFontName="AH", initialFontSize=12)
    c.setTitle(f"Large Print Word Search for Adults, Volume {VOLUME} - cover")
    c.setFillColor(TEAL); c.rect(0, 0, W, H, stroke=0, fill=1)
    c.setFillColor(TEAL_DARK); c.rect(SPINE_X0, 0, SPINE, H, stroke=0, fill=1)
    front(c); spine(c); back(c)
    c.save()
    print(f"cover {W/inch:.4f} x {H/inch:.4f} in, spine {SPINE/inch:.4f} in -> {out}")


if __name__ == "__main__":
    main()
