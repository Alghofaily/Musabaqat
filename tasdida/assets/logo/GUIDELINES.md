# تسديدة (Tasdida) — Logo Guidelines

## 1. The logo
- **Idea:** the perfect shot: an empty goal with the ball tucked into its top corner (concept A «الزاوية», the user's pick, 2026-12-04).
- **Construction:** a goal frame (bar and two posts) in the 256 grid, x 28–228, y 52–204; bar and posts 24 thick, outer top corners radius 30, inner radius 6; the posts end square, with no ground line. The ball (radius 36) sits in the top right corner, 10 from the bar and the post, where right-to-left reading starts. It is a soccer ball after the user's reference (2026-12-04): a heavy outline, a dark centre pentagon, five light hexagons round it, dark rim pentagons cut by the edge, and light slivers between them at the rim. Seams meet only in threes. On a light background the dark parts are drawn; on a dark one the light panels are drawn, with a thin light rim (`ball.json`, made by `concepts/ball.py`). Behind it, a square goal net (cells 19, lines 3.2) fills the frame and stops short of the ball by a clear ring (`net.json`, made by `concepts/net.py grid`). The small cut has no net.
- **Small-size cut** (`symbol-small-*`, favicon, web icons): frame 34 thick, outer radius 36, inner 8; ball radius 40, gap 10, wider seams; for 16–48 px.
- **Name:** «تسديدة» in Reem Kufi Bold, outlined (`name.json`).
- **Versions:** horizontal lockup (primary) · stacked lockup · symbol only · wordmark only · small-size cut.
- **Reading order:** right to left: the symbol on the right, the name to its left, centred on the symbol's height.
- **Colours:**

| Name | HEX | Use |
|---|---|---|
| Night | `#111a16` | the ball and name on light backgrounds; the dark background |
| Chalk | `#f1f3ec` | the ball and name on dark backgrounds; the light background |
| Grass | `#2a8540` | the goal frame on light backgrounds |
| Floodlit grass | `#7fd65a` | the goal frame on dark backgrounds |
| Net light / dark | `#93bf98` / `#4f8740` | the net on light / dark backgrounds; one-colour versions draw it in the frame colour |

  - `color-dark`: floodlit-grass frame, chalk ball and name, on night.
  - `color-light`: grass frame, night ball and name, on chalk or white.
  - The seams are holes: they always show the background.
- **Files:** `masters/` colour SVGs (both schemes) · `symbol/` black, white, mono, square, favicon, app icon (SVG + PNG 512/1024) · `lockups/` black, white, mono (SVG + PNG 1200) · `web/` favicon.ico, PNG icons, `site.webmanifest`, `head-snippet.html`. `build_kit.py` + `name.json` regenerate everything; `overview.png` shows the set.

## 2. Clear space
Unit **x = 24** in the 256 grid (one post's thickness). Keep **1x** clear around any version; the symbol–name gap in a lockup is 32. The name's tallest letter is 58 % of the symbol's box.

## 3. Minimum size
| Version | Screen | Print |
|---|---|---|
| Horizontal lockup | 48 px tall | 12 mm tall |
| Stacked lockup | 96 px tall | 20 mm tall |
| Symbol | 48 px (below that, the small cut) | 12 mm |
| Small cut | 16 px | 5 mm |

## 4. Don't
- The square net is the one exception to the studio's no-cross rule, for this logo only (the user, 2026-12-04). No other cross or plus shape: no crossing elements outside the net.
- Don't use the netted symbol below 48 px: use the small cut (no net).
- Don't fill the seams, invert the ball (it stays light with dark patches), draw it as a plain disc, move the ball out of the top right corner, mirror the mark, or add a ground line.
- Don't set the name in another font, stretch it, or add effects (shadows, gradients, outlines).
