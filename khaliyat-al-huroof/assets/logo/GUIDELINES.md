# خلية الحروف (Khaliyat al-Huroof) — Logo Guidelines

## 1. The logo
- **Idea:** a small piece of the game board: seven adjacent cells of the hive, each with a letter, and ح in the centre cell, highlighted as the letter in play (the user's design, 2026-12-01; it replaced the single cell with a honey drop).
- **Construction:** pointy-top hexagons, centre spacing √3 × 44 in the 256 grid, cell radius 41. The six outer cells are rings (wall 6.5; real holes) with the letters ق ن ع ف س ر clockwise from the upper right; the centre cell is solid in the accent colour with ح cut out as a real hole. All letters are Reem Kufi Bold, outlined (`letters.json`).
- **Small-size cut** (`symbol-small-*`, favicon, web icons): no outer letters, wall 12, a bigger ح, for 16–48 px.
- **Versions:** horizontal lockup (primary) · stacked lockup · symbol only · wordmark only · small-size cut.
- **Reading order:** right to left: the symbol on the right, the name to its left, centred on the symbol's height.
- **Colours:**

| Name | HEX | Use |
|---|---|---|
| Wood | `#2b1d12` | the outer cells, letters and name on light backgrounds; the dark background |
| Wax | `#f6e8c8` | the outer cells, letters and name on dark backgrounds; the light background |
| Honey | `#d9821e` | the highlighted centre cell on light backgrounds; the orange team |
| Honey light | `#f0a53a` | the highlighted centre cell on dark backgrounds |
| Sky | `#3a8fd0` | the blue team (game only, not in the logo) |

  - `color-dark`: wax outer cells, letters and name, light-honey centre, on wood.
  - `color-light`: wood outer cells, letters and name, honey centre, on wax or white.
- **Files:** `masters/` colour SVGs (both schemes) · `symbol/` black, white, mono, square, favicon, app icon (SVG + PNG 512/1024) · `lockups/` black, white, mono (SVG + PNG 1200) · `web/` favicon.ico, PNG icons, `site.webmanifest`, `head-snippet.html`. `build_kit.py` + `name.json` + `letters.json` regenerate everything; `overview.png` shows the set.

## 2. Clear space
Unit **x = 16** in the 256 grid. Keep **2x** clear around any version; the symbol–name gap in a lockup is 2x. The name's tallest letter is 58 % of the symbol's height.

## 3. Minimum size
| Version | Screen | Print |
|---|---|---|
| Horizontal lockup | 48 px tall | 12 mm tall |
| Stacked lockup | 96 px tall | 20 mm tall |
| Symbol with the outer letters | 64 px (below that, the small cut: the dots of ق and ن vanish) | 16 mm |
| Small cut | 16 px | 5 mm |

## 4. Don't
- No cross or plus shape added anywhere (studio rule).
- Don't fill the outer cells, rotate the cells to flat-top, change the letters, or highlight a cell other than the centre.
- Don't set the name in another font, stretch it, or add effects (shadows, gradients, outlines).
