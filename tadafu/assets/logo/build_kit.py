#!/usr/bin/env python3
# PROTOTYPE - NOT FOR PRODUCTION
"""Generate the whole Tadafu' (تدافُع) logo kit: masters, symbol/lockup variants, web icons, overview.png.
usage: python3 build_kit.py   (needs a Chromium on PATH named chromium/google-chrome for the PNGs)

The mark (concept A, user's pick 2026-12-03): a pointy-top hexagon plateau; a line of three own marbles cut out of it
(real holes) along the hex axis toward the lower-left edge; the rival marble they push straddles that edge, in the
accent colour, with a gap cut around it. The small cut has two bigger marbles for 16-48 px.
Real geometry on a 256 grid; no text, masks, filters or rasters. name.json is Reem Kufi Bold outlined with
concepts/outline.py (font units, baseline y=0, y down). No cross or plus shapes."""
import json, math, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
SKILL = os.path.expanduser("~/.claude/plugins/cache/logo-design-skill/logo-design/1.4.5/skills/logo-design/scripts")
sys.path.insert(0, SKILL)
sys.dont_write_bytecode = True
import render_png  # noqa: E402

TITLE = "تدافُع"
BASALT, CHALK, COBALT, COBALT_L = "#22262d", "#efeae0", "#2f6fd6", "#6a9df0"
# scheme: (plateau, rival marble, name, background). color-dark for dark backgrounds, color-light for light ones.
SCHEMES = {"color-light": (BASALT, COBALT, BASALT, CHALK), "color-dark": (CHALK, COBALT_L, CHALK, BASALT)}
NAME = json.load(open(os.path.join(HERE, "name.json")))
NAME_BOX = (-3, -800, 2322, 209)   # ink bounds of name.json (outline.py prints them)
R3 = math.sqrt(3)


def f2(v):
    s = f"{v:.2f}".rstrip("0").rstrip(".")
    return "0" if s in ("-0", "") else s


def hexagon(cx, cy, r):
    return "M" + "L".join(f"{f2(cx + r * math.cos(math.radians(-90 + 60 * k)))} {f2(cy + r * math.sin(math.radians(-90 + 60 * k)))}" for k in range(6)) + "Z"


def circle(cx, cy, r):
    return f"M{f2(cx - r)} {f2(cy)}a{f2(r)} {f2(r)} 0 1 0 {f2(2 * r)} 0a{f2(r)} {f2(r)} 0 1 0 {f2(-2 * r)} 0Z"


def glyph(d, box, x, y, s):
    """a font-unit path (M/L/Q/H/V/Z, absolute) mapped to x + (u - box.x0) * s, y + (v - box.y0) * s, as plain coordinates."""
    toks = re.findall(r"[MLQHVZ]|-?\d*\.?\d+", d); out, i, cmd = [], 0, None
    ar = dict(M=2, L=2, Q=4, H=1, V=1, Z=0)
    X = lambda u: f2(x + (u - box[0]) * s)
    Y = lambda v: f2(y + (v - box[1]) * s)
    while i < len(toks):
        if toks[i] in ar:
            cmd = toks[i]; i += 1
        elif cmd == "M":
            cmd = "L"
        v = [float(t) for t in toks[i:i + ar[cmd]]]; i += ar[cmd]
        if cmd in "ML": out.append(f"{cmd}{X(v[0])} {Y(v[1])}")
        elif cmd == "Q": out.append(f"Q{X(v[0])} {Y(v[1])} {X(v[2])} {Y(v[3])}")
        elif cmd == "H": out.append(f"H{X(v[0])}")
        elif cmd == "V": out.append(f"V{Y(v[0])}")
        else: out.append("Z")
    return "".join(out)


# R plateau radius, M marble radius, STEP centre spacing along the line, N own marbles, GAP clearance around the rival.
# (cx, cy) puts the ink's box centre on (128, 128).
MAIN = dict(R=104, M=16, STEP=43, N=3, GAP=5, cx=131, cy=128)
SMALL = dict(R=104, M=22, STEP=52, N=2, GAP=7, cx=133, cy=128)


def mark(c, ox=0.0, oy=0.0, k=1.0):
    """-> (plateau path d with the own marbles and the rival's gap as holes, rival marble path d)."""
    X = lambda x: ox + x * k
    Y = lambda y: oy + y * k
    ap = R3 / 2 * c["R"]
    nx, ny = math.cos(math.radians(150)), math.sin(math.radians(150))  # outward normal of the lower-left edge
    at = lambda d: (X(c["cx"] + d * nx), Y(c["cy"] + d * ny))
    riv = at(ap + 2)
    rg = (c["M"] + c["GAP"]) * k
    # the plateau with its lower-left corner (vertex 4, at 150 deg) bitten by the rival's gap: an arc, not an even-odd
    # circle (that would leave a halo outside the plateau)
    cx, cy, r = X(c["cx"]), Y(c["cy"]), c["R"] * k
    V = [(cx + r * math.cos(math.radians(-90 + 60 * i)), cy + r * math.sin(math.radians(-90 + 60 * i))) for i in range(6)]

    def cut(a, b):  # the point on segment a->b at distance rg from the rival's centre, nearest a
        dx, dy = b[0] - a[0], b[1] - a[1]; fx, fy = a[0] - riv[0], a[1] - riv[1]
        A, B, C = dx * dx + dy * dy, 2 * (fx * dx + fy * dy), fx * fx + fy * fy - rg * rg
        t = (-B - math.sqrt(B * B - 4 * A * C)) / (2 * A)
        return a[0] + t * dx, a[1] + t * dy
    p1, p2 = cut(V[3], V[4]), cut(V[5], V[4])
    a1 = math.degrees(math.atan2(p1[1] - riv[1], p1[0] - riv[0])) % 360
    a2 = math.degrees(math.atan2(p2[1] - riv[1], p2[0] - riv[0])) % 360
    inward = 330.0  # toward the plateau's centre; the arc must pass through it
    cw = (a2 - a1) % 360  # clockwise on screen = increasing angle (y down)
    sweep = 1 if (inward - a1) % 360 < cw else 0
    span = cw if sweep else 360 - cw
    P = lambda p: f"{f2(p[0])} {f2(p[1])}"
    plate = (f"M{P(V[0])}L{P(V[1])}L{P(V[2])}L{P(V[3])}L{P(p1)}"
             f"A{f2(rg)} {f2(rg)} 0 {1 if span > 180 else 0} {sweep} {P(p2)}L{P(V[5])}Z")
    plate += "".join(circle(*at(ap - c["STEP"] * i), c["M"] * k) for i in range(1, c["N"] + 1))
    return plate, circle(*riv, c["M"] * k)


def body(m, fills):
    return f'<path fill="{fills[0]}" fill-rule="evenodd" d="{m[0]}"/><path fill="{fills[1]}" d="{m[1]}"/>'


def svg(w, h, inner, size=True):
    wh = f' width="{w:.0f}" height="{h:.0f}"' if size else ""
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {f2(w)} {f2(h)}"{wh}><title>{TITLE}</title>{inner}</svg>\n'


# lockups: symbol box 256; the name's tallest letter is 58 % of the symbol's height (as in the studio's other kits)
PAD = GAP = 32
NS = 0.58 * 256 / -NAME_BOX[1]
NW, NASC, NDESC = (NAME_BOX[2] - NAME_BOX[0]) * NS, -NAME_BOX[1] * NS, NAME_BOX[3] * NS


def lockup(kind, fills, nm):
    if kind == "horizontal":   # RTL: name left, symbol right
        W, H = PAD + NW + GAP + 256 + PAD, 256 + 2 * PAD
        name = glyph(NAME["d"], NAME_BOX, PAD, PAD + 128 - (NASC + NDESC) / 2, NS)
        sym = mark(MAIN, PAD + NW + GAP, PAD)
    elif kind == "stacked":
        W = 2 * PAD + max(NW, 256); H = PAD + 256 + GAP + NASC + NDESC + PAD
        name = glyph(NAME["d"], NAME_BOX, W / 2 - NW / 2, PAD + 256 + GAP, NS)
        sym = mark(MAIN, W / 2 - 128, PAD)
    else:
        W, H = NW + 2 * PAD, NASC + NDESC + 2 * PAD
        return svg(W, H, f'<path fill="{nm}" d="{glyph(NAME["d"], NAME_BOX, PAD, PAD, NS)}"/>')
    return svg(W, H, f'<path fill="{nm}" d="{name}"/>' + body(sym, fills))


def save(d, fn, text):
    os.makedirs(os.path.join(HERE, d), exist_ok=True)
    open(os.path.join(HERE, d, fn), "w", encoding="utf-8").write(text)


def render(src, dst, w, h):
    assert render_png.render(os.path.join(HERE, src), os.path.join(HERE, dst), w, h), "PNG render failed (Chromium on PATH?)"


def png(d, fn, size):
    txt = open(os.path.join(HERE, d, fn), encoding="utf-8").read()
    vb = re.search(r'viewBox="[\d.\-]+ [\d.\-]+ ([\d.]+) ([\d.]+)"', txt); r = float(vb.group(1)) / float(vb.group(2))
    w, h = (size, max(1, round(size / r))) if r >= 1 else (max(1, round(size * r)), size)
    render(f"{d}/{fn}", f"{d}/{fn[:-4]}-{size}.png", w, h)


def tile(rx, k, cut=SMALL):
    d = 128 * (1 - k)
    return svg(256, 256, f'<rect width="256" height="256" rx="{rx}" fill="{BASALT}"/>' + body(mark(cut, d, d, k), (CHALK, COBALT_L)), False)


def build():
    for sc, (cell, dr, nm, bg) in SCHEMES.items():
        save("masters", f"symbol-{sc}.svg", svg(256, 256, body(mark(MAIN), (cell, dr)), False))
        save("masters", f"symbol-small-{sc}.svg", svg(256, 256, body(mark(SMALL), (cell, dr)), False))
        for kind in ("horizontal", "stacked"):
            save("masters", f"lockup-{kind}-{sc}.svg", lockup(kind, (cell, dr), nm))
        save("masters", f"wordmark-{sc}.svg", lockup("wordmark", None, nm))
    for suf, c in (("black", "#000000"), ("white", "#ffffff"), ("mono-22262d", BASALT), ("mono-2f6fd6", COBALT)):
        save("symbol", f"tadafu-symbol-{suf}.svg", svg(256, 256, body(mark(MAIN), (c, c)), False))
        for n in (512, 1024): png("symbol", f"tadafu-symbol-{suf}.svg", n)
        for kind in ("lockup-horizontal", "lockup-stacked", "wordmark"):
            save("lockups", f"tadafu-{kind}-{suf}.svg", lockup(kind.replace("lockup-", ""), (c, c), c))
            png("lockups", f"tadafu-{kind}-{suf}.svg", 1200)
    save("symbol", "tadafu-symbol-square.svg", svg(256, 256, body(mark(MAIN, 10.24, 10.24, .92), (CHALK, COBALT_L)), False))
    save("symbol", "tadafu-symbol-favicon.svg", tile(48, .84))
    save("symbol", "tadafu-symbol-app-icon.svg", tile(57.6, .66, MAIN))
    for fn in ("square", "favicon", "app-icon"):
        for n in (512, 1024): png("symbol", f"tadafu-symbol-{fn}.svg", n)
    save("web", "favicon.svg", tile(48, .84))
    for fn, t in (("_apple.svg", tile(0, .72)), ("_icon.svg", tile(48, .84)), ("_mask.svg", tile(0, .56))):
        save("web", fn, t)
    for fn, src, n in [(f"favicon-{n}.png", "favicon.svg", n) for n in (16, 32, 48)] + [
            ("apple-touch-icon.png", "_apple.svg", 180), ("icon-192.png", "_icon.svg", 192), ("icon-512.png", "_icon.svg", 512), ("maskable-512.png", "_mask.svg", 512)]:
        render(f"web/{src}", f"web/{fn}", n, n)
    render_png.write_ico([os.path.join(HERE, "web", f"favicon-{n}.png") for n in (16, 32, 48)], os.path.join(HERE, "web", "favicon.ico"))
    for t in ("_apple", "_icon", "_mask"):
        os.remove(os.path.join(HERE, "web", t + ".svg"))
    json.dump({"name": TITLE, "icons": [{"src": "/icon-192.png", "sizes": "192x192", "type": "image/png"},
              {"src": "/icon-512.png", "sizes": "512x512", "type": "image/png"},
              {"src": "/maskable-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable"}],
              "theme_color": BASALT, "background_color": BASALT, "display": "standalone"},
              open(os.path.join(HERE, "web", "site.webmanifest"), "w", encoding="utf-8"), indent=2, ensure_ascii=False)
    open(os.path.join(HERE, "web", "head-snippet.html"), "w").write(
        '<link rel="icon" href="/favicon.ico" sizes="48x48">\n<link rel="icon" href="/favicon.svg" type="image/svg+xml">\n'
        '<link rel="apple-touch-icon" href="/apple-touch-icon.png">\n<link rel="manifest" href="/site.webmanifest">\n'
        f'<meta name="theme-color" content="{BASALT}">\n')
    open(os.path.join(HERE, "..", "favicon.svg"), "w", encoding="utf-8").write(tile(48, .84))
    # overview.png: dark row, light row (symbol, horizontal, stacked), then a small-size strip and the two team colours
    out = ['<rect width="1600" height="864" fill="#fff"/>']
    for sc, y0 in (("color-dark", 0), ("color-light", 380)):
        cell, dr, nm, bg = SCHEMES[sc]
        out.append(f'<rect y="{y0}" width="1600" height="380" fill="{bg}"/>' + body(mark(MAIN, 60, y0 + 46, 1.12), (cell, dr)))
        for kind, cx in (("horizontal", 790), ("stacked", 1330)):
            t = lockup(kind, (cell, dr), nm)
            W, H = [float(v) for v in re.search(r'viewBox="0 0 ([\d.]+) ([\d.]+)"', t).groups()]
            k = min(560 / W, 300 / H)
            inner = re.search(r"</title>(.*)</svg>", t, re.S).group(1)
            out.append(f'<g transform="translate({f2(cx - W * k / 2)} {f2(y0 + 190 - H * k / 2)}) scale({f2(k)})">{inner}</g>')
    out.append(f'<rect y="760" width="1600" height="104" fill="{BASALT}"/>')
    x = 44
    for cut, size in ((SMALL, 64), (SMALL, 32), (SMALL, 16), (MAIN, 64), (MAIN, 32)):
        out.append(body(mark(cut, x, 784, size / 256), (CHALK, COBALT_L))); x += size + 40
    for i, c in enumerate((COBALT, COBALT_L, CHALK)):
        out.append(f'<path fill="{c}" d="{hexagon(1380 + i * 72, 812, 30)}"/>')
    save("", "_overview.svg", svg(1600, 864, "".join(out)))
    render("_overview.svg", "overview.png", 1600, 864); os.remove(os.path.join(HERE, "_overview.svg"))
    print("ok: name scale", round(NS, 4), "name width", round(NW))


if __name__ == "__main__":
    build()
