#!/usr/bin/env python3
# PROTOTYPE - NOT FOR PRODUCTION
"""Generate the whole Tasdida (تسديدة) logo kit: masters, symbol/lockup variants, web icons, overview.png.
usage: python3 build_kit.py   (needs a Chromium on PATH named chromium/google-chrome for the PNGs)

The mark (concept A «الزاوية», user's pick 2026-12-04): an empty goal frame (bar and two posts, no net) with the ball
tucked into its top right corner, where RTL reading starts: the perfect shot. The ball is a classic soccer ball, light with dark pentagons (ball.json, concepts/ball.py); frame in the accent, ball and name in the text colour.
The small cut has a thicker frame and a bigger ball for 16-48 px.
Real geometry on a 256 grid; no text, masks, filters or rasters. name.json is Reem Kufi Bold outlined with
concepts/outline.py (font units, baseline y=0, y down). No cross or plus shapes."""
import json, math, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
SKILL = os.path.expanduser("~/.claude/plugins/cache/logo-design-skill/logo-design/1.4.5/skills/logo-design/scripts")
sys.path.insert(0, SKILL)
sys.dont_write_bytecode = True
import render_png  # noqa: E402

TITLE = "تسديدة"
INK, GLAZE, TEAL, TEAL_L = "#111a16", "#f1f3ec", "#2a8540", "#7fd65a"  # night, chalk, grass, floodlit grass
# scheme: (frame, ball, name, background)  — swapped 2026-12-04 so the ball reads as a football. color-dark for dark backgrounds, color-light for light ones.
NET_L, NET_D = "#93bf98", "#4f8740"   # the net: grass / floodlit grass about halfway into chalk / night
SCHEMES = {"color-light": (TEAL, INK, INK, GLAZE), "color-dark": (TEAL_L, GLAZE, GLAZE, INK)}
NETS = {"color-light": NET_L, "color-dark": NET_D}
NAME = json.load(open(os.path.join(HERE, "name.json")))
NET = json.load(open(os.path.join(HERE, "net.json")))["d"]   # square goal net inside the frame, MAIN only (concepts/net.py grid)
BALL = json.load(open(os.path.join(HERE, "ball.json")))   # panel rings at radius 100 about 0,0 (concepts/ball.py)
NAME_BOX = (25, -800, 3382, 208)   # ink bounds of name.json (outline.py prints them)


def f2(v):
    s = f"{v:.2f}".rstrip("0").rstrip(".")
    return "0" if s in ("-0", "") else s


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


# T bar/post thickness, R outer top corner radius, I inner corner radius, B ball radius, P ball gap to the frame.
# Frame box x 28..228, y 52..204 (centred on the 256 grid); posts end square at the ground line, no net, nothing crossing.
MAIN = dict(T=24, R=30, I=6, B=36, P=10, ball="main", net=True)
SMALL = dict(T=34, R=36, I=8, B=40, P=10, ball="small")


def rr(x, y, w, h, r):
    return (f"M{f2(x + r)} {f2(y)}H{f2(x + w - r)}A{f2(r)} {f2(r)} 0 0 1 {f2(x + w)} {f2(y + r)}V{f2(y + h - r)}"
            f"A{f2(r)} {f2(r)} 0 0 1 {f2(x + w - r)} {f2(y + h)}H{f2(x + r)}A{f2(r)} {f2(r)} 0 0 1 {f2(x)} {f2(y + h - r)}"
            f"V{f2(y + r)}A{f2(r)} {f2(r)} 0 0 1 {f2(x + r)} {f2(y)}Z")


def mark(c, ox=0.0, oy=0.0, k=1.0):
    """-> (goal frame, ball)."""
    t, R, i = c["T"] * k, c["R"] * k, c["I"] * k
    x0, x1, y0, y1 = ox + 28 * k, ox + 228 * k, oy + 52 * k, oy + 204 * k
    frame = (f"M{f2(x0)} {f2(y1)}V{f2(y0 + R)}A{f2(R)} {f2(R)} 0 0 1 {f2(x0 + R)} {f2(y0)}H{f2(x1 - R)}"
             f"A{f2(R)} {f2(R)} 0 0 1 {f2(x1)} {f2(y0 + R)}V{f2(y1)}H{f2(x1 - t)}V{f2(y0 + t + i)}"
             f"A{f2(i)} {f2(i)} 0 0 0 {f2(x1 - t - i)} {f2(y0 + t)}H{f2(x0 + t + i)}A{f2(i)} {f2(i)} 0 0 0 {f2(x0 + t)} {f2(y0 + t + i)}V{f2(y1)}Z")
    b, p = c["B"] * k, c["P"] * k
    bx, by = x1 - t - p - b, y0 + t + p + b
    def place(d):   # ball.json is at radius 100 about 0,0
        return re.sub(r"(-?\d+\.?\d*) (-?\d+\.?\d*)", lambda m: f"{f2(bx + float(m.group(1)) * b / 100)} {f2(by + float(m.group(2)) * b / 100)}", d)
    ball = {kind: place(BALL[c["ball"]][kind]) for kind in ("pos", "neg")}
    net = ""
    if c.get("net"):   # the net has its own coordinates on the 256 grid; map them like the rest
        nums = iter(float(v) for v in re.findall(r"-?\d+\.?\d*", NET))
        net = re.sub(r"(-?\d+\.?\d*) (-?\d+\.?\d*)", lambda m: f"{f2(ox + next(nums) * k)} {f2(oy + next(nums) * k)}", NET)
    return frame, ball, net


def light(hexc):
    r, g, b = (int(hexc[i:i + 2], 16) for i in (1, 3, 5))
    return 0.2126 * r + 0.7152 * g + 0.0722 * b > 128


def body(m, fills):
    """fills: (frame, ball[, net]); the net defaults to the frame colour (one-colour versions). The ball is always a light
    ball with dark patches: a light ball colour fills the disc and cuts the patches out (neg); a dark one draws them (pos)."""
    net = f'<path fill="{fills[2] if len(fills) > 2 else fills[0]}" d="{m[2]}"/>' if m[2] else ""
    ball = m[1]["neg" if light(fills[1]) else "pos"]
    return net + f'<path fill="{fills[0]}" d="{m[0]}"/><path fill="{fills[1]}" fill-rule="evenodd" d="{ball}"/>'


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
    return svg(256, 256, f'<rect width="256" height="256" rx="{rx}" fill="{INK}"/>' + body(mark(cut, d, d, k), (TEAL_L, GLAZE, NET_D)), False)


def build():
    for sc, (cell, dr, nm, bg) in SCHEMES.items():
        save("masters", f"symbol-{sc}.svg", svg(256, 256, body(mark(MAIN), (cell, dr, NETS[sc])), False))
        save("masters", f"symbol-small-{sc}.svg", svg(256, 256, body(mark(SMALL), (cell, dr, NETS[sc])), False))
        for kind in ("horizontal", "stacked"):
            save("masters", f"lockup-{kind}-{sc}.svg", lockup(kind, (cell, dr, NETS[sc]), nm))
        save("masters", f"wordmark-{sc}.svg", lockup("wordmark", None, nm))
    for suf, c in (("black", "#000000"), ("white", "#ffffff"), ("mono-111a16", INK), ("mono-2a8540", TEAL)):
        save("symbol", f"tasdida-symbol-{suf}.svg", svg(256, 256, body(mark(MAIN), (c, c)), False))
        for n in (512, 1024): png("symbol", f"tasdida-symbol-{suf}.svg", n)
        for kind in ("lockup-horizontal", "lockup-stacked", "wordmark"):
            save("lockups", f"tasdida-{kind}-{suf}.svg", lockup(kind.replace("lockup-", ""), (c, c), c))
            png("lockups", f"tasdida-{kind}-{suf}.svg", 1200)
    save("symbol", "tasdida-symbol-square.svg", svg(256, 256, body(mark(MAIN, 10.24, 10.24, .92), (TEAL_L, GLAZE, NET_D)), False))
    save("symbol", "tasdida-symbol-favicon.svg", tile(48, .84))
    save("symbol", "tasdida-symbol-app-icon.svg", tile(57.6, .66, MAIN))
    for fn in ("square", "favicon", "app-icon"):
        for n in (512, 1024): png("symbol", f"tasdida-symbol-{fn}.svg", n)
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
              "theme_color": INK, "background_color": INK, "display": "standalone"},
              open(os.path.join(HERE, "web", "site.webmanifest"), "w", encoding="utf-8"), indent=2, ensure_ascii=False)
    open(os.path.join(HERE, "web", "head-snippet.html"), "w").write(
        '<link rel="icon" href="/favicon.ico" sizes="48x48">\n<link rel="icon" href="/favicon.svg" type="image/svg+xml">\n'
        '<link rel="apple-touch-icon" href="/apple-touch-icon.png">\n<link rel="manifest" href="/site.webmanifest">\n'
        f'<meta name="theme-color" content="{INK}">\n')
    open(os.path.join(HERE, "..", "favicon.svg"), "w", encoding="utf-8").write(tile(48, .84))
    # overview.png: dark row, light row (symbol, horizontal, stacked), then a small-size strip and the palette
    out = ['<rect width="1600" height="864" fill="#fff"/>']
    for sc, y0 in (("color-dark", 0), ("color-light", 380)):
        cell, dr, nm, bg = SCHEMES[sc]
        out.append(f'<rect y="{y0}" width="1600" height="380" fill="{bg}"/>' + body(mark(MAIN, 60, y0 + 46, 1.12), (cell, dr, NETS[sc])))
        for kind, cx in (("horizontal", 790), ("stacked", 1330)):
            t = lockup(kind, (cell, dr, NETS[sc]), nm)
            W, H = [float(v) for v in re.search(r'viewBox="0 0 ([\d.]+) ([\d.]+)"', t).groups()]
            k = min(560 / W, 300 / H)
            inner = re.search(r"</title>(.*)</svg>", t, re.S).group(1)
            out.append(f'<g transform="translate({f2(cx - W * k / 2)} {f2(y0 + 190 - H * k / 2)}) scale({f2(k)})">{inner}</g>')
    out.append(f'<rect y="760" width="1600" height="104" fill="{INK}"/>')
    x = 44
    for cut, size in ((SMALL, 64), (SMALL, 32), (SMALL, 16), (MAIN, 64), (MAIN, 32)):
        out.append(body(mark(cut, x, 784, size / 256), (TEAL_L, GLAZE, NET_D))); x += size + 40
    for i, c in enumerate((TEAL, TEAL_L, GLAZE)):
        out.append(f'<path fill="{c}" d="{rr(1350 + i * 72, 782, 60, 60, 12)}"/>')
    save("", "_overview.svg", svg(1600, 864, "".join(out)))
    render("_overview.svg", "overview.png", 1600, 864); os.remove(os.path.join(HERE, "_overview.svg"))
    print("ok: name scale", round(NS, 4), "name width", round(NW))


if __name__ == "__main__":
    build()
