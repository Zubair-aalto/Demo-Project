"""Procedural cover concepts for The Ferryman's Bargain (no AI image generation).
Renders at 2x and downsamples for antialiasing. Output: 1600x2560 JPEG (KDP ebook ideal).
Fonts: Cinzel, Cinzel Decorative, Cormorant Garamond (SIL OFL 1.1)."""
import math, random, sys, os
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageChops

W, H = 1600, 2560
S = 2  # supersample
FONTS = sys.argv[1]
OUT = sys.argv[2]
os.makedirs(OUT, exist_ok=True)
F_DEC = os.path.join(FONTS, "CinzelDecorative-Bold.ttf")
F_CIN = os.path.join(FONTS, "Cinzel[wght].ttf")
F_COR = os.path.join(FONTS, "CormorantGaramond[wght].ttf")

def font(path, size, wght=None):
    f = ImageFont.truetype(path, size * S)
    if wght:
        try: f.set_variation_by_axes([wght])
        except Exception: pass
    return f

def vgrad(w, h, stops):
    """vertical gradient; stops=[(t,(r,g,b)),...]"""
    img = Image.new("RGB", (w, h))
    px = img.load()
    col = []
    for y in range(h):
        t = y / (h - 1)
        for i in range(len(stops) - 1):
            t0, c0 = stops[i]; t1, c1 = stops[i + 1]
            if t0 <= t <= t1:
                k = (t - t0) / (t1 - t0 or 1)
                col.append(tuple(int(c0[j] + (c1[j] - c0[j]) * k) for j in range(3)))
                break
        else:
            col.append(stops[-1][1])
    d = ImageDraw.Draw(img)
    for y, c in enumerate(col):
        d.line([(0, y), (w, y)], fill=c)
    return img

def stars(img, n, seed, maxr=2.2, area=1.0):
    rnd = random.Random(seed)
    d = ImageDraw.Draw(img)
    w, h = img.size
    for _ in range(n):
        x = rnd.random() * w; y = rnd.random() * h * area
        r = rnd.random() ** 3 * maxr * S + 0.6 * S
        a = int(120 + rnd.random() * 135)
        d.ellipse([x - r, y - r, x + r, y + r], fill=(a, a, min(255, a + 20)))

def aurora(w, h, seed, bands, y0, y1, colors, alpha=150):
    rnd = random.Random(seed)
    layer = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    for b in range(bands):
        L = Image.new("L", (w, h), 0)
        d = ImageDraw.Draw(L)
        base = y0 + (y1 - y0) * rnd.random()
        amp = (40 + rnd.random() * 120) * S
        ph = rnd.random() * 6.28
        fr = 1.2 + rnd.random() * 1.6
        for x in range(0, w, 3 * S):
            y = base + math.sin(x / w * fr * 6.28 + ph) * amp
            hgt = (180 + 260 * rnd.random()) * S
            for k in range(0, int(hgt), 6 * S):
                v = int(255 * (1 - k / hgt) ** 2 * (0.5 + 0.5 * math.sin(x / (37 * S) + b)))
                d.line([(x, y - k), (x + 3 * S, y - k)], fill=v)
        L = L.filter(ImageFilter.GaussianBlur(18 * S))
        c = colors[b % len(colors)]
        col = Image.new("RGBA", (w, h), c + (0,))
        col.putalpha(L.point(lambda v: v * alpha // 255))
        layer = Image.alpha_composite(layer, col)
    return layer

def gold_text(img, xy, text, f, anchor="mm", spacing=0, glow=True, stops=None):
    w, h = img.size
    mask = Image.new("L", (w, h), 0)
    d = ImageDraw.Draw(mask)
    if spacing:
        # manual letter spacing
        widths = [d.textlength(ch, font=f) for ch in text]
        total = sum(widths) + spacing * S * (len(text) - 1)
        x = xy[0] - total / 2
        for ch, cw in zip(text, widths):
            d.text((x, xy[1]), ch, font=f, fill=255, anchor="lm")
            x += cw + spacing * S
    else:
        d.text(xy, text, font=f, fill=255, anchor=anchor)
    bbox = mask.getbbox()
    stops = stops or [(0, (255, 236, 179)), (0.45, (214, 166, 74)), (0.55, (176, 124, 44)), (1, (247, 214, 140))]
    g = vgrad(w, max(1, bbox[3] - bbox[1]), stops)
    gfull = Image.new("RGB", (w, h), (0, 0, 0)); gfull.paste(g, (0, bbox[1]))
    if glow:
        gl = mask.filter(ImageFilter.GaussianBlur(14 * S))
        glc = Image.new("RGBA", (w, h), (255, 200, 110, 0)); glc.putalpha(gl.point(lambda v: v * 120 // 255))
        img.alpha_composite(glc)
    shadow = mask.filter(ImageFilter.GaussianBlur(4 * S))
    sh = Image.new("RGBA", (w, h), (0, 0, 0, 0)); sh.putalpha(shadow.point(lambda v: v * 200 // 255))
    img.alpha_composite(sh, (0, 3 * S))
    t = gfull.convert("RGBA"); t.putalpha(mask)
    img.alpha_composite(t)

def plain_text(img, xy, text, f, fill, anchor="mm", spacing=0):
    d = ImageDraw.Draw(img)
    if spacing:
        widths = [d.textlength(ch, font=f) for ch in text]
        total = sum(widths) + spacing * S * (len(text) - 1)
        x = xy[0] - total / 2
        for ch, cw in zip(text, widths):
            d.text((x, xy[1]), ch, font=f, fill=fill, anchor="lm"); x += cw + spacing * S
    else:
        d.text(xy, text, font=f, fill=fill, anchor=anchor)

def bezier(p0, p1, p2, p3, n=40):
    pts = []
    for i in range(n + 1):
        t = i / n; u = 1 - t
        pts.append((u**3*p0[0]+3*u*u*t*p1[0]+3*u*t*t*p2[0]+t**3*p3[0], u**3*p0[1]+3*u*u*t*p1[1]+3*u*t*t*p2[1]+t**3*p3[1]))
    return pts

def feather(d, cx, top, bot, width, rnd, fill_dark=(8, 8, 14), edge=(222, 178, 92), lean=0.0, barbs=True):
    """Draw a long narrow feather. Returns nothing; draws on d."""
    L = bot - top
    spine = [(cx + math.sin(t * 3.0) * width * 0.08 + lean * t * L * 0.15, top + t * L) for t in [i / 200 for i in range(201)]]
    left, right = [], []
    for i, (x, y) in enumerate(spine):
        t = i / 200
        wv = width * (math.sin(math.pi * min(1, t * 1.15)) ** 0.7) * (1 - 0.35 * t)
        if t > 0.86: wv *= max(0, (1 - t) / 0.14) * 0.6
        left.append((x - wv * 0.55, y)); right.append((x + wv * 0.45, y))
    poly = left + right[::-1]
    d.polygon(poly, fill=fill_dark)
    if barbs:
        for i in range(4, 180, 2):
            t = i / 200
            x, y = spine[i]
            lx, ly = left[i]; rx, ry = right[i]
            off = (rnd.random() - 0.5) * 6 * S
            d.line([(x, y), (lx, ly - 18 * S * (1 - t) + off)], fill=(30, 30, 44), width=max(1, S))
            d.line([(x, y), (rx, ry - 18 * S * (1 - t) + off)], fill=(30, 30, 44), width=max(1, S))
    d.line(left, fill=edge, width=2 * S); d.line(right, fill=edge, width=2 * S)
    d.line(spine, fill=edge, width=3 * S)
    d.line(spine[180:], fill=edge, width=4 * S)

def frame(d, w, h, inset, col, width=2):
    i = inset * S
    d.rectangle([i, i, w - i, h - i], outline=col, width=width * S)
    j = i + 14 * S
    d.rectangle([j, j, w - j, h - j], outline=col, width=max(1, S))
    for (x, y) in [(i, i), (w - i, i), (i, h - i), (w - i, h - i)]:
        r = 16 * S
        d.ellipse([x - r, y - r, x + r, y + r], outline=col, width=2 * S)
        d.ellipse([x - 5 * S, y - 5 * S, x + 5 * S, y + 5 * S], fill=col)

def swan(d, cx, cy, scale, col=(4, 4, 8), rim=(230, 186, 96)):
    """Stylised swan with wings raised; built from bezier outlines."""
    def P(x, y): return (cx + x * scale, cy + y * scale)
    body = bezier(P(-260, 120), P(-200, 260), P(220, 260), P(330, 110), 60) + bezier(P(330, 110), P(260, 160), P(60, 140), P(-40, 90), 40)
    neck = bezier(P(-40, 90), P(-160, 40), P(-60, -170), P(-120, -300), 50) + bezier(P(-120, -300), P(-140, -360), P(-60, -400), P(-20, -350), 30) \
         + bezier(P(-20, -350), P(10, -320), P(-40, -260), P(-60, -240), 20) + bezier(P(-60, -240), P(-10, -140), P(-60, 20), P(40, 80), 40)
    beak = [P(-20, -350), P(40, -330), P(-15, -322)]
    wings = []
    for side in (-1, 1):
        base = P(side * 40 + 40, 90)
        tip = P(side * 760 + 40, -560)
        mid1 = P(side * 300 + 40, -40); mid2 = P(side * 650 + 40, -260)
        top = bezier(base, mid1, mid2, tip, 60)
        # lower scalloped edge (primaries)
        lower = []
        n = 9
        for k in range(n):
            t0 = k / n; t1 = (k + 1) / n
            a = (tip[0] + (base[0] + side * 120 * scale - tip[0]) * t0, tip[1] + (base[1] + 60 * scale - tip[1]) * t0)
            b = (tip[0] + (base[0] + side * 120 * scale - tip[0]) * t1, tip[1] + (base[1] + 60 * scale - tip[1]) * t1)
            m = ((a[0] + b[0]) / 2 + side * 30 * scale, (a[1] + b[1]) / 2 + 60 * scale)
            lower += bezier(a, m, m, b, 10)
        wings.append(top + lower)
    for wpoly in wings:
        d.polygon(wpoly, fill=col)
        d.line(wpoly + [wpoly[0]], fill=rim, width=3 * S)
    d.polygon(body, fill=col); d.line(body, fill=rim, width=3 * S)
    d.polygon(neck, fill=col); d.line(neck, fill=rim, width=3 * S)
    d.polygon(beak, fill=(150, 30, 30))
    e = P(-58, -330); r = 7 * scale
    d.ellipse([e[0] - r, e[1] - r, e[0] + r, e[1] + r], fill=(255, 196, 80))
    # feather lines on wings
    for wpoly in wings:
        n = len(wpoly)
        for k in range(8, 60, 4):
            a = wpoly[k]; b = wpoly[min(n - 1, 60 + (k - 8) * 9 // 6)]
            d.line([a, ((a[0]*2+b[0])/3, (a[1]*2+b[1])/3 + 10 * scale)], fill=(60, 48, 30), width=max(1, S))

def finish(img, name):
    out = img.convert("RGB").resize((W, H), Image.LANCZOS)
    out.save(os.path.join(OUT, name + ".jpg"), quality=93)
    out.resize((200, 320), Image.LANCZOS).save(os.path.join(OUT, name + "-thumb.jpg"), quality=90)
    return out

def title_block(img, top_y, bottom_y, author_y, col_small=(214, 196, 160)):
    w = img.size[0]
    plain_text(img, (w / 2, top_y), "SONGS OF THE BLACK RIVER · BOOK ONE", font(F_CIN, 34, 600), col_small, spacing=4)
    gold_text(img, (w / 2, bottom_y - 250 * S), "THE", font(F_CIN, 90, 700), spacing=18)
    gold_text(img, (w / 2, bottom_y - 120 * S), "FERRYMAN'S", font(F_DEC, 150))
    gold_text(img, (w / 2, bottom_y + 40 * S), "BARGAIN", font(F_DEC, 190))
    plain_text(img, (w / 2, author_y), "AAVA HALLA", font(F_CIN, 78, 600), (236, 226, 204), spacing=16)

# ---------- Concept A: The Swan ----------
def concept_a():
    w, h = W * S, H * S
    img = vgrad(w, h, [(0, (6, 10, 24)), (0.45, (10, 26, 44)), (0.75, (6, 14, 24)), (1, (2, 3, 6))]).convert("RGBA")
    stars(img, 900, 1, area=0.7)
    img = Image.alpha_composite(img, aurora(w, h, 7, 5, 300 * S, 900 * S, [(60, 220, 160), (120, 90, 220), (40, 180, 200)], 170))
    d = ImageDraw.Draw(img)
    # river reflection glow
    gl = Image.new("L", (w, h), 0); gd = ImageDraw.Draw(gl)
    gd.ellipse([w * 0.1, h * 0.52, w * 0.9, h * 0.66], fill=200)
    gl = gl.filter(ImageFilter.GaussianBlur(90 * S))
    gc = Image.new("RGBA", (w, h), (230, 170, 80, 0)); gc.putalpha(gl.point(lambda v: v * 90 // 255))
    img.alpha_composite(gc)
    d = ImageDraw.Draw(img)
    swan(d, w * 0.5, h * 0.52, 1.05 * S)
    # water line + ripples
    for k in range(10):
        y = h * 0.6 + k * 26 * S
        a = 200 - k * 18
        d.arc([w * 0.15 - k * 40 * S, y - 30 * S, w * 0.85 + k * 40 * S, y + 30 * S], 0, 180, fill=(200, 160, 90, a), width=2 * S)
    # falling feathers
    rnd = random.Random(3)
    for k in range(7):
        x = w * (0.12 + 0.76 * rnd.random()); y = h * (0.66 + 0.06 * rnd.random())
        fl = Image.new("RGBA", (int(60 * S), int(240 * S)), (0, 0, 0, 0))
        feather(ImageDraw.Draw(fl), 30 * S, 10 * S, 230 * S, 34 * S, rnd, barbs=False)
        fl = fl.rotate(rnd.uniform(-50, 50), expand=True, resample=Image.BICUBIC)
        img.alpha_composite(fl, (int(x), int(y)))
    frame(ImageDraw.Draw(img), w, h, 56, (196, 152, 76))
    title_block(img, 150 * S, h - 520 * S, h - 210 * S)
    return finish(img, "concept-A-swan")

# ---------- Concept B: The Feather Mark ----------
def concept_b():
    w, h = W * S, H * S
    img = vgrad(w, h, [(0, (14, 8, 28)), (0.5, (28, 14, 48)), (1, (6, 4, 12))]).convert("RGBA")
    stars(img, 500, 11, maxr=1.6)
    # frost ring (the bargain mark)
    ring = Image.new("RGBA", (w, h), (0, 0, 0, 0)); rd = ImageDraw.Draw(ring)
    cx, cy, R = w / 2, h * 0.44, 520 * S
    rnd = random.Random(5)
    for k in range(2600):
        a = rnd.random() * 6.283
        rr = R + rnd.gauss(0, 14 * S)
        x, y = cx + math.cos(a) * rr, cy + math.sin(a) * rr
        L = rnd.random() * 26 * S + 4 * S
        b = a + rnd.choice([-1, 1]) * (0.6 + rnd.random())
        c = int(180 + rnd.random() * 75)
        rd.line([(x, y), (x + math.cos(b) * L, y + math.sin(b) * L)], fill=(c, c + 0 if c < 255 else 255, 255, 170), width=max(1, S))
    ring_g = ring.filter(ImageFilter.GaussianBlur(10 * S))
    img = Image.alpha_composite(img, ring_g); img = Image.alpha_composite(img, ring)
    # glow behind feather
    gl = Image.new("L", (w, h), 0); ImageDraw.Draw(gl).ellipse([cx - 380 * S, cy - 620 * S, cx + 380 * S, cy + 620 * S], fill=180)
    gl = gl.filter(ImageFilter.GaussianBlur(140 * S))
    gc = Image.new("RGBA", (w, h), (200, 120, 255, 0)); gc.putalpha(gl.point(lambda v: v * 110 // 255)); img.alpha_composite(gc)
    fl = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    feather(ImageDraw.Draw(fl), cx, cy - 820 * S, cy + 760 * S, 300 * S, random.Random(9), lean=0.3)
    fl = fl.rotate(-14, center=(cx, cy), resample=Image.BICUBIC)
    img.alpha_composite(fl)
    # small gold sparks
    d = ImageDraw.Draw(img)
    for k in range(140):
        a = rnd.random() * 6.283; rr = R + rnd.gauss(0, 30 * S)
        x, y = cx + math.cos(a) * rr, cy + math.sin(a) * rr; r = rnd.random() * 3 * S + S
        d.ellipse([x - r, y - r, x + r, y + r], fill=(255, 214, 140, 220))
    frame(d, w, h, 56, (190, 150, 210))
    title_block(img, 150 * S, h - 520 * S, h - 210 * S, col_small=(210, 196, 230))
    return finish(img, "concept-B-feather")

# ---------- Concept C: The Black River ----------
def concept_c():
    w, h = W * S, H * S
    img = vgrad(w, h, [(0, (4, 8, 22)), (0.38, (14, 40, 60)), (0.52, (150, 170, 190)), (0.56, (210, 220, 232)), (1, (120, 138, 160))]).convert("RGBA")
    stars(img, 800, 21, area=0.45)
    img = Image.alpha_composite(img, aurora(w, h, 13, 6, 250 * S, 1100 * S, [(70, 230, 150), (150, 80, 220), (220, 70, 120)], 190))
    d = ImageDraw.Draw(img)
    # distant forest line
    rnd = random.Random(4)
    hz = h * 0.53
    pts = [(0, hz)]
    for x in range(0, w + 20 * S, 14 * S):
        pts.append((x, hz - rnd.random() * 70 * S - (60 * S if rnd.random() > 0.8 else 0)))
    pts += [(w, hz + 10 * S), (0, hz + 10 * S)]
    d.polygon(pts, fill=(8, 14, 22))
    # black river: perspective wedge from horizon to bottom
    river = [(w * 0.47, hz + 8 * S), (w * 0.53, hz + 8 * S)]
    for i in range(60):
        t = i / 59; y = hz + 8 * S + (h - hz) * t
        river.append((w * 0.53 + t ** 1.6 * w * 0.42 + math.sin(t * 7) * 30 * S * t, y))
    for i in range(59, -1, -1):
        t = i / 59; y = hz + 8 * S + (h - hz) * t
        river.append((w * 0.47 - t ** 1.6 * w * 0.40 + math.sin(t * 7 + 1) * 30 * S * t, y))
    d.polygon(river, fill=(3, 4, 8))
    # aurora reflection on river
    refl = aurora(w, h, 13, 3, h * 0.7, h * 0.95, [(70, 230, 150), (150, 80, 220)], 70)
    rm = Image.new("L", (w, h), 0); ImageDraw.Draw(rm).polygon(river, fill=255)
    refl.putalpha(ImageChops.multiply(refl.split()[3], rm))
    img.alpha_composite(refl)
    d = ImageDraw.Draw(img)
    # boat + figure + lantern
    bx, by = w * 0.5, h * 0.66
    boat = bezier((bx - 150 * S, by), (bx - 90 * S, by + 40 * S), (bx + 90 * S, by + 40 * S), (bx + 170 * S, by - 14 * S), 30)
    d.polygon(boat + [(bx - 150 * S, by)], fill=(0, 0, 0))
    d.polygon([(bx + 40 * S, by), (bx + 64 * S, by - 230 * S), (bx + 86 * S, by - 236 * S), (bx + 104 * S, by)], fill=(0, 0, 0))  # figure
    d.ellipse([bx + 62 * S, by - 278 * S, bx + 96 * S, by - 236 * S], fill=(0, 0, 0))
    d.line([(bx + 120 * S, by + 10 * S), (bx + 60 * S, by - 330 * S)], fill=(0, 0, 0), width=6 * S)  # pole
    d.polygon([(bx - 80 * S, by), (bx - 70 * S, by - 120 * S), (bx - 50 * S, by - 124 * S), (bx - 36 * S, by)], fill=(0, 0, 0))  # second figure
    d.ellipse([bx - 72 * S, by - 156 * S, bx - 46 * S, by - 124 * S], fill=(0, 0, 0))
    lx, ly = bx - 110 * S, by - 40 * S
    gl = Image.new("L", (w, h), 0); ImageDraw.Draw(gl).ellipse([lx - 120 * S, ly - 120 * S, lx + 120 * S, ly + 120 * S], fill=255)
    gl = gl.filter(ImageFilter.GaussianBlur(50 * S))
    gc = Image.new("RGBA", (w, h), (255, 190, 90, 0)); gc.putalpha(gl.point(lambda v: v * 200 // 255)); img.alpha_composite(gc)
    d = ImageDraw.Draw(img); d.ellipse([lx - 12 * S, ly - 16 * S, lx + 12 * S, ly + 16 * S], fill=(255, 226, 150))
    # swan silhouette far up river
    swan(d, w * 0.5, hz - 4 * S, 0.12 * S, col=(2, 2, 6), rim=(240, 200, 120))
    # darken bottom for title
    sh = vgrad(w, h, [(0, (0, 0, 0)), (0.7, (0, 0, 0)), (1, (0, 0, 0))]).convert("L")
    m = Image.new("L", (w, h), 0); ImageDraw.Draw(m).rectangle([0, h * 0.72, w, h], fill=190)
    m = m.filter(ImageFilter.GaussianBlur(120 * S))
    dark = Image.new("RGBA", (w, h), (2, 4, 10, 0)); dark.putalpha(m); img.alpha_composite(dark)
    m2 = Image.new("L", (w, h), 0); ImageDraw.Draw(m2).rectangle([0, 0, w, h * 0.1], fill=170); m2 = m2.filter(ImageFilter.GaussianBlur(60 * S))
    dark2 = Image.new("RGBA", (w, h), (2, 4, 10, 0)); dark2.putalpha(m2); img.alpha_composite(dark2)
    title_block(img, 150 * S, h - 520 * S, h - 210 * S)
    return finish(img, "concept-C-river")

if __name__ == "__main__":
    which = sys.argv[3] if len(sys.argv) > 3 else "abc"
    if "a" in which: concept_a()
    if "b" in which: concept_b()
    if "c" in which: concept_c()
    print("ok")
