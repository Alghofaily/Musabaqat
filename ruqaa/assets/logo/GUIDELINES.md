# رُقعة (Ruq'a) — Logo Guidelines

## 1. The logo
- **Idea:** the game's move in one picture: a seal pressed on a tile, and its colour spreading to the tiles beside it (concept B «الامتداد», the user's pick, 2026-12-04).
- **Construction:** three rounded tiles (side 100, corner radius 20, gap 16 in the 256 grid) in an L on a 2×2 grid, the lower-left cell empty. The sealed tile is top right, where right-to-left reading starts; the seal is a ring cut out of it (outer radius 30) with a disc (radius 18) left inside. The other two tiles are the spread colour. Never a full 2×2 block: its gaps would make a plus.
- **Small-size cut** (`symbol-small-*`, favicon, web icons): tiles 104, gap 20, radius 22, seal ring 36 with disc 17, for 16–48 px.
- **Name:** «رقعة» in Reem Kufi Bold, outlined (`name.json`); the damma is left out of the mark.
- **Versions:** horizontal lockup (primary) · stacked lockup · symbol only · wordmark only · small-size cut.
- **Reading order:** right to left: the symbol on the right, the name to its left, centred on the symbol's height.
- **Colours:**

| Name | HEX | Use |
|---|---|---|
| Ink | `#172326` | the sealed tile and name on light backgrounds; the dark background |
| Glaze | `#f2ebdc` | the sealed tile and name on dark backgrounds; the light background |
| Teal | `#14807a` | the spread tiles on light backgrounds |
| Teal light | `#43c2b6` | the spread tiles on dark backgrounds |

  - `color-dark`: glaze sealed tile and name, light-teal tiles, on ink.
  - `color-light`: ink sealed tile and name, teal tiles, on glaze or white.
  - The seal ring is a hole: it always shows the background.
- **Files:** `masters/` colour SVGs (both schemes) · `symbol/` black, white, mono, square, favicon, app icon (SVG + PNG 512/1024) · `lockups/` black, white, mono (SVG + PNG 1200) · `web/` favicon.ico, PNG icons, `site.webmanifest`, `head-snippet.html`. `build_kit.py` + `name.json` regenerate everything; `overview.png` shows the set.

## 2. Clear space
Unit **x = 16** in the 256 grid (one tile gap). Keep **2x** clear around any version; the symbol–name gap in a lockup is 2x. The name's tallest letter is 58 % of the symbol's height.

## 3. Minimum size
| Version | Screen | Print |
|---|---|---|
| Horizontal lockup | 48 px tall | 12 mm tall |
| Stacked lockup | 96 px tall | 20 mm tall |
| Symbol | 48 px (below that, the small cut) | 12 mm |
| Small cut | 16 px | 5 mm |

## 4. Don't
- No cross or plus shape anywhere in the logo (studio rule): never add the fourth tile, never draw the game's five-tile footprint as a mark.
- Don't fill the seal ring, move the seal to another tile, or mirror the mark (the seal stays top right).
- Don't set the name in another font, stretch it, or add effects (shadows, gradients, outlines).
