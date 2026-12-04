# تدافُع (Tadafu') — Logo Guidelines

## 1. The logo
- **Idea:** the game's one rule in one picture: a line of three marbles shoves a rival marble over the edge of the plateau (concept A «الدفعة», the user's pick, 2026-12-03).
- **Construction:** a pointy-top hexagon, radius 104 in the 256 grid. Three own marbles (radius 16, centres 43 apart) are cut out of it as real holes, on the hex axis that runs to the lower-left corner. The rival marble (radius 16) sits on that corner; the plateau's corner is bitten by an arc 5 wider than the marble, so the stone reads as separate and tipping. No even-odd tricks outside the plateau, no masks.
- **Small-size cut** (`symbol-small-*`, favicon, web icons): two own marbles of radius 22, 52 apart, gap 7, for 16–48 px.
- **Name:** «تدافع» in Reem Kufi Bold, outlined (`name.json`); the damma is left out of the mark.
- **Versions:** horizontal lockup (primary) · stacked lockup · symbol only · wordmark only · small-size cut.
- **Reading order:** right to left: the symbol on the right, the name to its left, centred on the symbol's height. The pushed marble faces the name.
- **Colours:**

| Name | HEX | Use |
|---|---|---|
| Basalt | `#22262d` | the plateau and name on light backgrounds; the dark background |
| Chalk | `#efeae0` | the plateau and name on dark backgrounds; the light background |
| Cobalt | `#2f6fd6` | the rival marble on light backgrounds |
| Cobalt light | `#6a9df0` | the rival marble on dark backgrounds |

  - `color-dark`: chalk plateau and name, light-cobalt marble, on basalt.
  - `color-light`: basalt plateau and name, cobalt marble, on chalk or white.
  - The own marbles are holes: they always show the background.
- **Files:** `masters/` colour SVGs (both schemes) · `symbol/` black, white, mono, square, favicon, app icon (SVG + PNG 512/1024) · `lockups/` black, white, mono (SVG + PNG 1200) · `web/` favicon.ico, PNG icons, `site.webmanifest`, `head-snippet.html`. `build_kit.py` + `name.json` regenerate everything; `overview.png` shows the set.

## 2. Clear space
Unit **x = 16** in the 256 grid (one marble radius). Keep **2x** clear around any version; the symbol–name gap in a lockup is 2x. The name's tallest letter is 58 % of the symbol's height.

## 3. Minimum size
| Version | Screen | Print |
|---|---|---|
| Horizontal lockup | 48 px tall | 12 mm tall |
| Stacked lockup | 96 px tall | 20 mm tall |
| Symbol (three marbles) | 48 px (below that, the small cut) | 12 mm |
| Small cut | 16 px | 5 mm |

## 4. Don't
- No cross or plus shape added anywhere (studio rule).
- Don't fill the own marbles, move the rival off the corner, mirror the mark (the push must face the name), or rotate the hexagon to flat-top.
- Don't set the name in another font, stretch it, or add effects (shadows, gradients, outlines).
