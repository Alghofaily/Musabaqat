#!/usr/bin/env python3
"""Generate the whole Sira al-Muharibin (صراع المحاربين) logo kit: masters, symbol/lockup variants, web icons, overview.png.
usage: python3 build_kit.py   (run from anywhere; needs Chromium on PATH for the PNGs, nothing else to install)

The mark (user, Gate 3, 2026-12-05): the gladiator's helmet in pixel art, as the fighters wear it in the pixel arena.
It is a 14x14 pixel map (concepts/px_concepts.py concept A) drawn as merged squares: no transforms, masks, filters, text or
rasters in the SVGs. The main cut uses 14-unit pixels in the 256 box; the small cut uses 16-unit pixels, so at 16 and 32 px
every art pixel lands on whole screen pixels. One-colour versions fill the ink, crest and metal and leave the shine, the
crest line and the eye slit as holes. name.json = the name outlined from Reem Kufi Bold (font units, baseline y=0, y down).
No cross shapes."""
import json, math, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
SKILL = os.path.expanduser("~/.claude/plugins/cache/logo-design-skill/logo-design/1.4.5/skills/logo-design/scripts")
sys.path.insert(0, SKILL)
sys.dont_write_bytecode = True
import render_png  # noqa: E402

TITLE = "صراع المحاربين"
INK, SAND, RED, RED_D = "#3b2418", "#efe0c2", "#b8283a", "#e0485a"
# scheme: (pixel colours, name, background). color-dark is for dark backgrounds, color-light for light ones.
SCHEMES = {"color-light": (dict(k=INK, r=RED, m="#c9ccd3", w="#ffffff", h="#1e140d"), INK, SAND),
           "color-dark": (dict(k="#140b06", r=RED_D, m="#dfe2e8", w="#ffffff", h="#140b06"), SAND, INK)}
NAME = json.load(open(os.path.join(HERE, "name.json")))

# ---------- tiny path toolkit: commands M L Q C A H V Z, absolute, points are (x, y) ----------
def fmt(v):
    s = f"{v:.2f}".rstrip("0").rstrip(".")
    return "0" if s in ("-0", "") else s


def to_d(cmds):
    out = []
    for c in cmds:
        k = c[0]
        if k in "ML": out.append(f"{k}{fmt(c[1][0])} {fmt(c[1][1])}")
        elif k == "Q": out.append(f"Q{fmt(c[1][0])} {fmt(c[1][1])} {fmt(c[2][0])} {fmt(c[2][1])}")
        elif k == "C": out.append("C" + " ".join(f"{fmt(p[0])} {fmt(p[1])}" for p in c[1:4]))
        elif k == "A": out.append(f"A{fmt(c[1])} {fmt(c[1])} 0 {c[2]} {c[3]} {fmt(c[4][0])} {fmt(c[4][1])}")
        elif k == "H": out.append(f"H{fmt(c[1])}")
        elif k == "V": out.append(f"V{fmt(c[1])}")
        else: out.append("Z")
    return "".join(out)


def tf(cmds, f, k=1.0):
    """map points through f (a rotation/scale/translation, never a reflection); k = its uniform scale (arc radii)."""
    out = []
    for c in cmds:
        t = c[0]
        if t in "ML": out.append((t, f(c[1])))
        elif t == "Q": out.append((t, f(c[1]), f(c[2])))
        elif t == "C": out.append((t, f(c[1]), f(c[2]), f(c[3])))
        elif t == "A": out.append((t, c[1]*k, c[2], c[3], f(c[4]), f(c[5])))
        elif t == "H": out.append((t, f((c[1], 0))[0]))
        elif t == "V": out.append((t, f((0, c[1]))[1]))
        else: out.append(c)
    return out


def shift(cmds, dx, dy, k=1.0):
    return tf(cmds, lambda p: (p[0]*k + dx, p[1]*k + dy), k)


def flatten(cmds):
    """list of polygons (point lists): curves and arcs sampled."""
    polys, cur, pos, start = [], None, None, None
    for c in cmds:
        t = c[0]
        if t == "M":
            cur = [c[1]]; polys.append(cur); pos = start = c[1]
        elif t == "L": cur.append(c[1]); pos = c[1]
        elif t == "H": pos = (c[1], pos[1]); cur.append(pos)
        elif t == "V": pos = (pos[0], c[1]); cur.append(pos)
        elif t == "Q":
            for i in range(1, 13):
                u = i/12
                cur.append(tuple((1-u)**2*pos[j] + 2*(1-u)*u*c[1][j] + u*u*c[2][j] for j in (0, 1)))
            pos = c[2]
        elif t == "C":
            for i in range(1, 25):
                u = i/24
                cur.append(tuple((1-u)**3*pos[j] + 3*(1-u)**2*u*c[1][j] + 3*(1-u)*u*u*c[2][j] + u**3*c[3][j] for j in (0, 1)))
            pos = c[3]
        elif t == "A":
            cx, cy = c[5]; a0 = math.atan2(pos[1]-cy, pos[0]-cx); a1 = math.atan2(c[4][1]-cy, c[4][0]-cx)
            d = (a1 - a0) % (2*math.pi) if c[3] else -((a0 - a1) % (2*math.pi))
            n = max(2, math.ceil(abs(d) / (2*math.pi/120)))
            for i in range(1, n + 1):
                a = a0 + d*i/n; cur.append((cx + c[1]*math.cos(a), cy + c[1]*math.sin(a)))
            pos = c[4]
    return polys


def bbox(cmds):
    pts = [p for poly in flatten(cmds) for p in poly]
    xs, ys = [p[0] for p in pts], [p[1] for p in pts]
    return min(xs), min(ys), max(xs), max(ys)



# ---------- the mark: the helmet in profile facing right (k ink, r crest, m metal, w shine, h crest line and eye slit) ----------
HELMET = [
    ".....rrrrrr...",
    "...rrrrrrrrrr.",
    "..rrrrrrrrrrrr",
    "..rrhhhhhhhhrr",
    "...kmmmmmmmmk.",
    "..kmwwmmmmmmmk",
    "..kmwmmmmmmmmk",
    "..kmmmmkkkkkkk",
    "..kmmmmkhhhhhk",
    "..kmmmmkkkmmmk",
    ".kkmmmmmkkmmmk",
    "kmmmmmmmkkmmmk",
    "kkkkmmmmk.kmmk",
    "...kkkkkk..kkk",
]
KEYS = "krmwh"
FILLED = "krm"            # one colour: these are ink, w and h are holes
MAIN, SMALL = (14, 30, 30), (16, 16, 16)   # (pixel size, left, top) in the 256 box


def mark(cell, ox, oy):
    """key -> path commands: each row's run of one key is one rectangle."""
    out = {c: [] for c in KEYS}
    for y, row in enumerate(HELMET):
        x = 0
        while x < len(row):
            c = row[x]; x0 = x
            while x < len(row) and row[x] == c: x += 1
            if c in out:
                X0, X1, Y0 = ox + x0*cell, ox + x*cell, oy + y*cell
                out[c] += [("M", (X0, Y0)), ("H", X1), ("V", Y0 + cell), ("H", X0), ("Z",)]
    return out


def at(m, k=1.0, dx=0.0, dy=0.0): return (m[0]*k, m[1]*k + dx, m[2]*k + dy)


def ink_box(m): return (m[1], m[2], m[1] + len(HELMET[0])*m[0], m[2] + len(HELMET)*m[0])


# ---------- SVG assembly ----------
def paths(m, fills):
    """fills: one colour (str) -> one path of the filled keys; a dict -> one path per key."""
    mk = mark(*m)
    if isinstance(fills, str): return f'<path fill="{fills}" d="{to_d(sum((mk[c] for c in FILLED), []))}"/>'
    return "".join(f'<path fill="{fills[c]}" d="{to_d(mk[c])}"/>' for c in KEYS if mk[c])


def svg(w, h, body, size=True):
    wh = f' width="{w:.0f}" height="{h:.0f}"' if size else ""
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w:.1f} {h:.1f}"{wh}><title>{TITLE}</title>{body}</svg>\n'

def name_cmds(s, x_left, baseline, xmin=0.0):
    """the name's outline, scaled by s with its left ink edge at x_left and its baseline at `baseline`."""
    toks = re.findall(r"[MLQHVZ]|-?\d*\.?\d+", NAME["d"]); out, i, cmd = [], 0, None
    ar = dict(M=2, L=2, Q=4, H=1, V=1, Z=0)
    X = lambda v: (v - xmin)*s + x_left
    Y = lambda v: v*s + baseline
    while i < len(toks):
        if toks[i] in ar: cmd = toks[i]; i += 1
        elif cmd == "M": cmd = "L"
        v = [float(t) for t in toks[i:i+ar[cmd]]]; i += ar[cmd]
        if cmd in "ML": out.append((cmd, (X(v[0]), Y(v[1]))))
        elif cmd == "Q": out.append((cmd, (X(v[0]), Y(v[1])), (X(v[2]), Y(v[3]))))
        elif cmd == "H": out.append((cmd, X(v[0])))
        elif cmd == "V": out.append((cmd, Y(v[0])))
        else: out.append(("Z",))
    return out


def save(d, fn, text):
    os.makedirs(os.path.join(HERE, d), exist_ok=True)
    open(os.path.join(HERE, d, fn), "w", encoding="utf-8").write(text)


def render(svg_name, png_name, w, h):
    ok = render_png.render(os.path.join(HERE, svg_name), os.path.join(HERE, png_name), w, h)
    assert ok, "PNG render failed (is Chromium on PATH?)"


def png(d, fn, size):
    txt = open(os.path.join(HERE, d, fn), encoding="utf-8").read()
    vb = re.search(r'viewBox="[\d.\-]+ [\d.\-]+ ([\d.]+) ([\d.]+)"', txt); r = float(vb.group(1))/float(vb.group(2))
    w, h = (size, max(1, round(size/r))) if r >= 1 else (max(1, round(size*r)), size)
    render(f"{d}/{fn}", f"{d}/{fn[:-4]}-{size}.png", w, h)


def build():
    xmin, ymin, xmax, ymax = bbox(name_cmds(1.0, 0, 0))     # name box in font units
    X0, Y0, X1, Y1 = ink_box(MAIN); IW, IH = X1-X0, Y1-Y0
    GAP = PAD = 32                                           # 2x, x = 16 units = 1/16 of the symbol box
    Hn = -ymin; s = 0.58*IH/Hn; nw = (xmax-xmin)*s; desc = ymax*s    # the name's tallest letter = 58 % of the symbol's height

    def lockup(kind):
        """-> (name cmds, mark placement or None, W, H) of the lockup in its own coordinates."""
        if kind == "horizontal":
            W, H = PAD + nw + GAP + IW + PAD, IH + 2*PAD
            wc = name_cmds(s, PAD, PAD + IH/2 + Hn*s/2, xmin); dx, dy = PAD + nw + GAP - X0, PAD - Y0   # RTL: name left, symbol right
        elif kind == "stacked":
            W = 2*PAD + max(nw, IW); base = PAD + IH + GAP + Hn*s; H = base + desc + PAD
            wc = name_cmds(s, W/2 - nw/2, base, xmin); dx, dy = W/2 - (X0+X1)/2, PAD - Y0
        else:
            return name_cmds(s, PAD, PAD + Hn*s, xmin), None, nw + 2*PAD, Hn*s + desc + 2*PAD
        return wc, at(MAIN, 1, dx, dy), W, H

    def lk_svg(kind, fills, nm):
        wc, m, W, H = lockup(kind)
        return svg(W, H, f'<path fill="{nm}" d="{to_d(wc)}"/>' + (paths(m, fills) if m else ""))

    def sym_svg(fills, m=MAIN): return svg(256, 256, paths(m, fills), False)

    for sc, (px, nm, bg) in SCHEMES.items():
        save("masters", f"symbol-{sc}.svg", sym_svg(px))
        save("masters", f"symbol-small-{sc}.svg", sym_svg(px, SMALL))
        for kind in ("horizontal", "stacked"): save("masters", f"lockup-{kind}-{sc}.svg", lk_svg(kind, px, nm))
        save("masters", f"wordmark-{sc}.svg", lk_svg("wordmark", None, nm))
    # one-colour variants: the shine, the crest line and the eye slit are holes, so they work on any background
    for suf, c in (("black", "#000000"), ("white", "#ffffff"), ("mono-3b2418", INK), ("mono-b8283a", RED)):
        save("symbol", f"sira-symbol-{suf}.svg", sym_svg(c))
        for n in (512, 1024): png("symbol", f"sira-symbol-{suf}.svg", n)
        for kind in ("lockup-horizontal", "lockup-stacked", "wordmark"):
            save("lockups", f"sira-{kind}-{suf}.svg", lk_svg(kind.replace("lockup-", ""), c, c)); png("lockups", f"sira-{kind}-{suf}.svg", 1200)
    # square (main cut) and the tiles (dark scheme on mud-brick); the favicon uses the small cut, one art pixel per screen pixel at 16 px
    DK = SCHEMES["color-dark"][0]
    def tile(rx, m): return svg(256, 256, f'<rect width="256" height="256" rx="{rx}" fill="{INK}"/>' + paths(m, DK), False)
    FAV, APP, APPLE, MASK = SMALL, (11, 51, 51), (12, 44, 44), (9, 65, 65)
    save("symbol", "sira-symbol-square.svg", sym_svg(DK))
    save("symbol", "sira-symbol-favicon.svg", tile(48, FAV))
    save("symbol", "sira-symbol-app-icon.svg", tile(57.6, APP))
    for fn in ("square", "favicon", "app-icon"):
        for n in (512, 1024): png("symbol", f"sira-symbol-{fn}.svg", n)
    # web icons
    save("web", "favicon.svg", tile(48, FAV))
    for fn, t in (("_apple.svg", tile(0, APPLE)), ("_icon.svg", tile(48, FAV)), ("_mask.svg", tile(0, MASK))): save("web", fn, t)
    for fn, src, n in [(f"favicon-{n}.png", "favicon.svg", n) for n in (16, 32, 48)] + [
            ("apple-touch-icon.png", "_apple.svg", 180), ("icon-192.png", "_icon.svg", 192), ("icon-512.png", "_icon.svg", 512), ("maskable-512.png", "_mask.svg", 512)]:
        render(f"web/{src}", f"web/{fn}", n, n)
    render_png.write_ico([os.path.join(HERE, "web", f"favicon-{n}.png") for n in (16, 32, 48)], os.path.join(HERE, "web", "favicon.ico"))
    for t in ("_apple", "_icon", "_mask"): os.remove(os.path.join(HERE, "web", t + ".svg"))
    json.dump({"name": TITLE, "icons": [{"src": "/icon-192.png", "sizes": "192x192", "type": "image/png"},
              {"src": "/icon-512.png", "sizes": "512x512", "type": "image/png"},
              {"src": "/maskable-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable"}],
              "theme_color": INK, "background_color": INK, "display": "standalone"}, open(os.path.join(HERE, "web", "site.webmanifest"), "w"), indent=2)
    open(os.path.join(HERE, "web", "head-snippet.html"), "w").write(
        '<link rel="icon" href="/favicon.ico" sizes="48x48">\n<link rel="icon" href="/favicon.svg" type="image/svg+xml">\n'
        '<link rel="apple-touch-icon" href="/apple-touch-icon.png">\n<link rel="manifest" href="/site.webmanifest">\n'
        f'<meta name="theme-color" content="{INK}">\n')
    # ../favicon.svg: same tile (assets/favicon.svg)
    open(os.path.join(HERE, "..", "favicon.svg"), "w", encoding="utf-8").write(tile(48, FAV))
    # overview.png 1600 x 864: dark row, light row, small-size strip
    out = ['<rect width="1600" height="864" fill="#fff"/>']
    for sc, y0 in (("color-dark", 0), ("color-light", 380)):
        px, nm, bg = SCHEMES[sc]; out.append(f'<rect y="{y0}" width="1600" height="380" fill="{bg}"/>')
        out.append(paths(at(MAIN, 1.15, 70, y0 + 42), px))
        for kind, cx in (("horizontal", 760), ("stacked", 1290)):
            wc, m, W, H = lockup(kind); k = min(520/W, 300/H); ox, oy = cx - W*k/2, y0 + 190 - H*k/2
            out.append(f'<path fill="{nm}" d="{to_d(tf(wc, lambda p: (p[0]*k + ox, p[1]*k + oy), k))}"/>' + paths(at(m, k, ox, oy), px))
    out.append(f'<rect y="760" width="1600" height="104" fill="{INK}"/>')
    x = 44
    for m, size in ((SMALL, 64), (SMALL, 32), (SMALL, 16), (MAIN, 64), (MAIN, 32)):
        out.append(paths(at(m, size/256, x, 784), DK)); x += size + 40
    save("", "_overview.svg", svg(1600, 864, "".join(out)))
    render("_overview.svg", "overview.png", 1600, 864); os.remove(os.path.join(HERE, "_overview.svg"))
    print("ink box", [round(v, 1) for v in (X0, Y0, X1, Y1)], "name scale", round(s, 4))


if __name__ == "__main__":
    build()
