#!/usr/bin/env python3
"""Generate the whole Sira al-Muharibin (صراع المحاربين) logo kit: masters, symbol/lockup variants, web icons, overview.png.
usage: python3 build_kit.py   (run from anywhere; needs Chromium on PATH for the PNGs, nothing else to install)

Everything is real geometry on a 256 grid: no transforms, masks, filters, text or rasters in the SVGs. The swords are
computed (rotated, scaled and clipped by the shield's halo) in Python, so the halo gap is a true gap, and the one-colour
versions are real knockouts that work on any background. name.json = the name outlined from Reem Kufi Bold (font
units, baseline y=0, y down). No cross shapes: the guard is a disc, and the swords only cross hidden behind the shield."""
import json, math, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
SKILL = os.path.expanduser("~/.claude/plugins/cache/logo-design-skill/logo-design/1.4.5/skills/logo-design/scripts")
sys.path.insert(0, SKILL)
sys.dont_write_bytecode = True
import render_png  # noqa: E402

TITLE = "صراع المحاربين"
INK, SAND, RED, RED_D = "#3b2418", "#efe0c2", "#b8283a", "#e0485a"
# scheme: (shield, swords, name, background). color-dark is for dark backgrounds, color-light for light ones.
SCHEMES = {"color-light": (INK, RED, INK, SAND), "color-dark": (SAND, RED_D, SAND, INK)}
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


def dense(poly, step=1.0):
    """poly with extra points along its edges (for clearance tests)."""
    out = []
    for i in range(len(poly)):
        a, b = poly[i], poly[(i+1) % len(poly)]; n = max(1, int(math.dist(a, b)/step))
        out += [_lerp(a, b, k/n) for k in range(n)]
    return out


def poly_cmds(pts):
    return [("M", pts[0])] + [("L", p) for p in pts[1:]] + [("Z",)]


def circle_cmds(cx, cy, r):
    return [("M", (cx-r, cy)), ("A", r, 1, 1, (cx+r, cy), (cx, cy)), ("A", r, 1, 1, (cx-r, cy), (cx, cy)), ("Z",)]


def area(P):
    return sum(P[i][0]*P[(i+1) % len(P)][1] - P[(i+1) % len(P)][0]*P[i][1] for i in range(len(P))) / 2


def inside(pt, C):
    x, y, c = pt[0], pt[1], False
    for i in range(len(C)):
        a, b = C[i], C[(i+1) % len(C)]
        if (a[1] > y) != (b[1] > y) and x < (b[0]-a[0])*(y-a[1])/(b[1]-a[1]) + a[0]: c = not c
    return c


def dist_to(pt, C):
    best = 1e9
    for i in range(len(C)):
        a, b = C[i], C[(i+1) % len(C)]
        dx, dy = b[0]-a[0], b[1]-a[1]; L = dx*dx + dy*dy
        t = max(0, min(1, ((pt[0]-a[0])*dx + (pt[1]-a[1])*dy)/L)) if L else 0
        best = min(best, math.hypot(pt[0]-a[0]-t*dx, pt[1]-a[1]-t*dy))
    return best


def _hit(p, q, a, b):
    d1, d2 = (q[0]-p[0], q[1]-p[1]), (b[0]-a[0], b[1]-a[1])
    den = d1[0]*d2[1] - d1[1]*d2[0]
    if abs(den) < 1e-12: return None
    t = ((a[0]-p[0])*d2[1] - (a[1]-p[1])*d2[0]) / den
    u = ((a[0]-p[0])*d1[1] - (a[1]-p[1])*d1[0]) / den
    return (t, u) if 0 <= t < 1 and 0 <= u < 1 else None


def subtract(P, C):
    """P minus the convex polygon C -> list of polygons. Keeps P's boundary outside C and walks C's boundary between."""
    if area(P) < 0: P = P[::-1]
    if area(C) < 0: C = C[::-1]
    n = len(C); ev = []
    for i in range(len(P)):
        p, q = P[i], P[(i+1) % len(P)]
        hits = sorted((t, j + u) for j in range(n) if (r := _hit(p, q, C[j], C[(j+1) % n])) for t, u in [r])
        ev.append((p, None))
        ev += [((p[0] + t*(q[0]-p[0]), p[1] + t*(q[1]-p[1])), pos) for t, pos in hits]
    m = len(ev)
    out = [not inside(((ev[k][0][0] + ev[(k+1) % m][0][0])/2, (ev[k][0][1] + ev[(k+1) % m][0][1])/2), C) for k in range(m)]
    if all(out): return [P]
    if not any(out): return []
    s = next(k for k in range(m) if out[k] and not out[k-1])
    chains, cur = [], None
    for step in range(m):
        k = (s + step) % m
        if out[k]:
            if cur is None: cur = [ev[k]]
            cur.append(ev[(k+1) % m])
            if not out[(k+1) % m]: chains.append(cur); cur = None
    used, loops = [False]*len(chains), []
    for c0 in range(len(chains)):
        if used[c0]: continue
        loop, c = [], c0
        while not used[c]:
            used[c] = True
            loop += [e[0] for e in chains[c]]
            ep = chains[c][-1][1]
            nxt = min(range(len(chains)), key=lambda i: (ep - chains[i][0][1]) % n)
            d = (ep - chains[nxt][0][1]) % n
            v = math.floor(ep)
            while (ep - v) % n < d - 1e-9:
                loop.append(C[v % n]); v -= 1
            c = nxt
        loops.append(loop)
    return loops


# ---------- the shield: heater shape, peaked top, pointed foot; top corners and peak slightly rounded ----------
def _cub(a, b, c, d): return (a, b, c, d)
def _quad(a, b, c): return (a, tuple(a[i] + 2/3*(b[i]-a[i]) for i in (0, 1)), tuple(c[i] + 2/3*(b[i]-c[i]) for i in (0, 1)), c)
def _line(a, b): return (a, tuple(a[i] + (b[i]-a[i])/3 for i in (0, 1)), tuple(a[i] + 2*(b[i]-a[i])/3 for i in (0, 1)), b)
def _bz(s, t): return tuple((1-t)**3*s[0][i] + 3*(1-t)**2*t*s[1][i] + 3*(1-t)*t*t*s[2][i] + t**3*s[3][i] for i in (0, 1))
def _lerp(a, b, t): return (a[0] + (b[0]-a[0])*t, a[1] + (b[1]-a[1])*t)
def _split(s, t):
    a, b, c, d = s; ab, bc, cd = _lerp(a, b, t), _lerp(b, c, t), _lerp(c, d, t)
    abc, bcd = _lerp(ab, bc, t), _lerp(bc, cd, t); m = _lerp(abc, bcd, t)
    return (a, ab, abc, m), (m, bcd, cd, d)


def shield_segs(rd):
    """base shield (scale 1, centre (128,130)) as cubic segments; rd = rounding tangent length at the 3 top corners."""
    L = [_quad((34, 50), (84, 30), (128, 16)), _quad((128, 16), (172, 30), (222, 50)), _line((222, 50), (222, 126)),
         _cub((222, 126), (222, 184), (180, 222), (128, 248)), _cub((128, 248), (76, 222), (34, 184), (34, 126)),
         _line((34, 126), (34, 50))]
    joints = {}
    for i, j in ((5, 0), (0, 1), (1, 2)):
        a, b = L[i], L[j]; corner = a[3]
        ta = next(1 - k/2000 for k in range(2001) if math.dist(_bz(a, 1 - k/2000), corner) >= rd)
        tb = next(k/2000 for k in range(2001) if math.dist(_bz(b, k/2000), corner) >= rd)
        L[i] = _split(a, ta)[0]; L[j] = _split(b, tb)[1]
        A, B = L[i][3], L[j][0]
        joints[(i, j)] = (A, _lerp(A, corner, .6), _lerp(B, corner, .6), B)
    return L, joints


def shield_cmds(f, rd):
    L, joints = shield_segs(rd)
    P = lambda p: (128 + (p[0]-128)*f, 130 + (p[1]-130)*f)
    cmds = [("M", P(L[0][0]))]
    for k in range(6):
        cmds.append(("C", P(L[k][1]), P(L[k][2]), P(L[k][3])))
        if (k, (k+1) % 6) in joints:
            j = joints[(k, (k+1) % 6)]; cmds.append(("C", P(j[1]), P(j[2]), P(j[3])))
    return cmds + [("Z",)]


def offset_poly(poly, g):
    """convex polygon grown outwards by g (mitred, miter capped)."""
    poly = [p for i, p in enumerate(poly) if math.dist(p, poly[i-1]) > 1e-6]   # drop repeated points (zero-length edges)
    if area(poly) < 0: poly = poly[::-1]
    n, out = len(poly), []
    for i in range(n):
        a, b, c = poly[i-1], poly[i], poly[(i+1) % n]
        n1 = (b[1]-a[1], -(b[0]-a[0])); n2 = (c[1]-b[1], -(c[0]-b[0]))   # outward for area > 0 in y-down? checked below
        l1, l2 = math.hypot(*n1) or 1, math.hypot(*n2) or 1
        nx, ny = n1[0]/l1 + n2[0]/l2, n1[1]/l1 + n2[1]/l2; ln = math.hypot(nx, ny) or 1
        cosh = max(0.4, ln/2); out.append((b[0] + nx/ln*g/cosh, b[1] + ny/ln*g/cosh))
    return out


# ---------- the swords: local coords, pommel at (0,0), tip pointing down (+y) ----------
def sword_main():
    y1, yg = math.sqrt(11**2 - 6**2), 54 - math.sqrt(13**2 - 6**2)
    ring = ([("M", (6, y1)), ("L", (6, 24)), ("L", (-6, 24)), ("L", (-6, y1)), ("A", 11, 1, 1, (6, y1), (0, 0)), ("Z",)]
            + circle_cmds(0, 0, 4.5))                                   # pommel ring + first grip band (one outline, ring hole)
    blade = [("M", (-6, 28)), ("L", (6, 28)), ("L", (6, 46)), ("L", (30, 46)), ("L", (30, 56)), ("L", (13, 56)), ("L", (13, 250)),
             ("L", (-3, 274)), ("L", (-13, 260)), ("L", (-13, 56)), ("L", (-30, 56)), ("L", (-30, 46)), ("L", (-6, 46)), ("Z",)]  # grip band 2 + crossguard + blade (the user asked for the crossguard, 2026-11-30)
    slot = lambda y0: [("M", (-1.6, y0)), ("L", (1.6, y0)), ("L", (1.6, 244)), ("L", (-1.6, 244)), ("Z",)]   # centre ridge, a real hole
    # the chappe (rain-guard): a tongue hanging from the guard over the blade's base, outlined by a U-shaped gap open at the top
    chappe = [("M", (-10.5, 58)), ("L", (-10.5, 70)), ("L", (0, 80.5)), ("L", (10.5, 70)), ("L", (10.5, 58)),   # point edges at 45 deg:
              ("L", (8, 58)), ("L", (8, 69.5)), ("L", (0, 77.5)), ("L", (-8, 69.5)), ("L", (-8, 58)), ("Z",)]   # 0/90 once rotated
    return dict(hilt=ring, blade=blade, holes=slot, fixed=chappe, yc=134)   # yc 116 -> 134: the sword sits further out so the chappe clears the shield


def sword_small():
    yp, yg = math.sqrt(12**2 - 7**2), 46 - math.sqrt(17**2 - 7**2)
    blade = [("M", (7, yp)), ("L", (7, 36)), ("L", (34, 36)), ("L", (34, 50)), ("L", (17, 50)), ("L", (17, 190)), ("L", (-3, 210)),
             ("L", (-17, 196)), ("L", (-17, 50)), ("L", (-34, 50)), ("L", (-34, 36)), ("L", (-7, 36)), ("L", (-7, yp)),
             ("A", 12, 1, 1, (7, yp), (0, 0)), ("Z",)]                  # pommel disc + grip + disc guard + thick blade, one outline
    return dict(hilt=[], blade=blade, holes=None, yc=108)


MAIN = dict(SH=0.64, rings=(1, .86, .79), rd=11, sword=sword_main, K=1.2, CX=128, CY=102, ANG=45, gap=6, margin=10, signs=(-1, 1))
SMALL = dict(SH=0.68, rings=(1,), rd=12, sword=sword_small, K=1.3, CX=128, CY=114, ANG=45, gap=14, margin=6, signs=(-1, 1))


def make(cfg, report=False, whole=False):
    """-> (shield_cmds, sword_cmds) fitted and centred in the 256 box, plain coordinates.
    whole=True also returns each sword uncut (for the intro, which slides them in) and the halo cut, fitted the same way."""
    shield = []
    for f in cfg["rings"]: shield += shield_cmds(cfg["SH"] * f, cfg["rd"])
    halo = offset_poly(flatten(shield_cmds(cfg["SH"], cfg["rd"]))[0], cfg["gap"])
    c = flatten(shield_cmds(cfg["SH"], cfg["rd"]))[0]
    if report: print("  halo grows outward:", all(inside(p, halo) for p in c))
    sw = cfg["sword"](); K, th = cfg["K"], math.radians(cfg["ANG"])
    swords, parts, full = [], [], []
    for sign in cfg["signs"]:   # two crossed swords: the user asked for them, 2026-11-30
        a = sign*th; ca, sa = math.cos(a), math.sin(a)
        pl = lambda p, ca=ca, sa=sa: (cfg["CX"] + (p[0]*K)*ca - ((p[1]-sw["yc"])*K)*sa, cfg["CY"] + (p[0]*K)*sa + ((p[1]-sw["yc"])*K)*ca)
        hilt = tf(sw["hilt"], pl, K); holes = []
        if sw["holes"]:   # the ridge starts where the blade has cleared the halo by 5 units
            y0 = next((y for y in range(60, 236) if min(dist_to(p, halo) * (-1 if inside(p, halo) else 1)
                      for q in flatten(tf(sw["holes"](y), pl, K)) for p in dense(q)) >= 5), None)
            holes = tf(sw["holes"](y0), pl, K) if y0 is not None else []   # no ridge when no part of it clears the shield
        holes += tf(sw.get("fixed", []), pl, K)   # the chappe gap, always drawn
        cl = []
        for poly in flatten(tf(sw["blade"], pl, K)):
            cl += [poly_cmds(l) for l in subtract(poly, halo)]
        for poly in [dense(q) for h in (hilt, holes) for q in flatten(h)]:
            assert not any(inside(p, halo) for p in poly), "hilt/ridge touches the halo: move the swords out"
        if report:
            m = min(dist_to(p, halo) for q in flatten(hilt) for p in q) if hilt else 0
            g = pl((0, 54)); print("  pommel clearance", round(m, 1), "| guard disc clearance", round(dist_to(g, halo) - 13*K, 1))
        swords += hilt + holes + [x for l in cl for x in l]
        full.append(hilt + holes + tf(sw["blade"], pl, K))
        parts.append([p for l in cl for q in flatten(l) for p in q])
    # the two swords must not overlap anywhere visible (they cross only behind the shield)
    for A, B in ((parts[0], parts[1]),) if len(parts) == 2 else ():
        assert not any(inside(p, B) for p in A), "swords overlap outside the shield"
    x0, y0, x1, y1 = bbox(shield + swords)
    k = min((256 - 2*cfg["margin"])/(x1-x0), (256 - 2*cfg["margin"])/(y1-y0))
    dx, dy = 128 - (x0+x1)/2*k, 128 - (y0+y1)/2*k
    if whole: return shift(shield, dx, dy, k), shift(swords, dx, dy, k), [shift(f, dx, dy, k) for f in full], shift(poly_cmds(halo), dx, dy, k)
    return shift(shield, dx, dy, k), shift(swords, dx, dy, k)


# ---------- SVG assembly ----------
def paths(shield, swords, fills):
    s, w = fills
    if s == w:   # one colour: a single evenodd path, the halo gap and the rim are true knockouts
        return f'<path fill="{s}" fill-rule="evenodd" d="{to_d(shield + swords)}"/>'
    return (f'<path fill="{s}" fill-rule="evenodd" d="{to_d(shield)}"/>'
            f'<path fill="{w}" fill-rule="evenodd" d="{to_d(swords)}"/>')


def svg(w, h, body, size=True):
    wh = f' width="{w:.0f}" height="{h:.0f}"' if size else ""
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w:.1f} {h:.1f}"{wh}><title>{TITLE}</title>{body}</svg>\n'


def tile(mk, fills, bg, rx, scale):
    sh, sw = mk
    k, d = scale, 128*(1-scale)
    return svg(256, 256, f'<rect width="256" height="256" rx="{rx}" fill="{bg}"/>' + paths(shift(sh, d, d, k), shift(sw, d, d, k), fills))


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
    MK = {"main": make(MAIN, True), "small": make(SMALL, True)}
    X0, Y0, X1, Y1 = bbox(MK["main"][0] + MK["main"][1]); IW, IH = X1-X0, Y1-Y0
    GAP = PAD = 32                                           # 2x, x = 16 units = 1/16 of the symbol box
    Hn = -ymin; s = 0.58*IH/Hn; nw = (xmax-xmin)*s; desc = ymax*s    # the name's tallest letter = 58 % of the symbol's height

    def lockup(kind):
        """-> (name cmds, shield cmds, sword cmds, W, H) of the lockup in its own coordinates."""
        if kind == "horizontal":
            W, H = PAD + nw + GAP + IW + PAD, IH + 2*PAD
            wc = name_cmds(s, PAD, PAD + IH/2 + Hn*s/2, xmin); dx, dy = PAD + nw + GAP - X0, PAD - Y0   # RTL: name left, symbol right
        elif kind == "stacked":
            W = 2*PAD + max(nw, IW); base = PAD + IH + GAP + Hn*s; H = base + desc + PAD
            wc = name_cmds(s, W/2 - nw/2, base, xmin); dx, dy = W/2 - (X0+X1)/2, PAD - Y0
        else:
            return name_cmds(s, PAD, PAD + Hn*s, xmin), [], [], nw + 2*PAD, Hn*s + desc + 2*PAD
        return wc, shift(MK["main"][0], dx, dy), shift(MK["main"][1], dx, dy), W, H

    def lk_svg(kind, fills, nm):
        wc, sh, sw, W, H = lockup(kind)
        return svg(W, H, f'<path fill="{nm}" d="{to_d(wc)}"/>' + (paths(sh, sw, fills) if sh else ""))

    def sym_svg(fills, mk="main"): return svg(256, 256, paths(*MK[mk], fills), False)

    for sc, (sh, sw, nm, bg) in SCHEMES.items():
        save("masters", f"symbol-{sc}.svg", sym_svg((sh, sw)))
        save("masters", f"symbol-small-{sc}.svg", sym_svg((sh, sw), "small"))
        for kind in ("horizontal", "stacked"): save("masters", f"lockup-{kind}-{sc}.svg", lk_svg(kind, (sh, sw), nm))
        save("masters", f"wordmark-{sc}.svg", lk_svg("wordmark", None, nm))
    # one-colour variants: real knockouts (the halo gap and the shield rim are holes), so they work on any background
    for suf, c in (("black", "#000000"), ("white", "#ffffff"), ("mono-3b2418", INK), ("mono-b8283a", RED)):
        save("symbol", f"sira-symbol-{suf}.svg", sym_svg((c, c)))
        for n in (512, 1024): png("symbol", f"sira-symbol-{suf}.svg", n)
        for kind in ("lockup-horizontal", "lockup-stacked", "wordmark"):
            save("lockups", f"sira-{kind}-{suf}.svg", lk_svg(kind.replace("lockup-", ""), (c, c), c)); png("lockups", f"sira-{kind}-{suf}.svg", 1200)
    # square (main cut) and the tiles (small cut, dark scheme on mud-brick)
    DK = (SAND, RED_D)
    def tile(rx, k):
        d = 128*(1-k)
        return svg(256, 256, f'<rect width="256" height="256" rx="{rx}" fill="{INK}"/>' + paths(shift(MK["small"][0], d, d, k), shift(MK["small"][1], d, d, k), DK), False)
    save("symbol", "sira-symbol-square.svg", svg(256, 256, paths(shift(MK["main"][0], 10.24, 10.24, .92), shift(MK["main"][1], 10.24, 10.24, .92), DK), False))
    save("symbol", "sira-symbol-favicon.svg", tile(48, .84))
    save("symbol", "sira-symbol-app-icon.svg", tile(57.6, .645))
    for fn in ("square", "favicon", "app-icon"):
        for n in (512, 1024): png("symbol", f"sira-symbol-{fn}.svg", n)
    # web icons
    save("web", "favicon.svg", tile(48, .84))
    for fn, t in (("_apple.svg", tile(0, .72)), ("_icon.svg", tile(48, .84)), ("_mask.svg", tile(0, .5))): save("web", fn, t)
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
    open(os.path.join(HERE, "..", "favicon.svg"), "w", encoding="utf-8").write(tile(48, .84))
    # overview.png 1600 x 1160: dark row, light row, small-size strip
    out = ['<rect width="1600" height="864" fill="#fff"/>']
    def put(cmds_pair, k, ox, oy, fills):
        f = lambda p: (p[0]*k + ox, p[1]*k + oy)
        return paths(tf(cmds_pair[0], f, k), tf(cmds_pair[1], f, k), fills) if cmds_pair[0] else ""
    for sc, y0 in (("color-dark", 0), ("color-light", 380)):
        sh, sw, nm, bg = SCHEMES[sc]; out.append(f'<rect y="{y0}" width="1600" height="380" fill="{bg}"/>')
        out.append(put(MK["main"], 1.15, 70, y0 + 42, (sh, sw)))
        for kind, cx in (("horizontal", 760), ("stacked", 1290)):
            wc, ls, lw, W, H = lockup(kind); k = min(520/W, 300/H); ox, oy = cx - W*k/2, y0 + 190 - H*k/2
            f = lambda p: (p[0]*k + ox, p[1]*k + oy)
            out.append(f'<path fill="{nm}" d="{to_d(tf(wc, f, k))}"/>' + put((ls, lw), k, ox, oy, (sh, sw)))
    out.append(f'<rect y="760" width="1600" height="104" fill="{INK}"/>')
    x = 44
    for cut, size in (("small", 64), ("small", 32), ("small", 16), ("main", 64), ("main", 32)):
        out.append(put(MK[cut], size/256, x, 784, DK)); x += size + 40
    save("", "_overview.svg", svg(1600, 864, "".join(out)))
    render("_overview.svg", "overview.png", 1600, 864); os.remove(os.path.join(HERE, "_overview.svg"))
    print("ink box", [round(v, 1) for v in (X0, Y0, X1, Y1)], "name scale", round(s, 4))


if __name__ == "__main__":
    build()
