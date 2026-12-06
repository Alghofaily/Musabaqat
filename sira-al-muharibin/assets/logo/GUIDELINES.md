# صراع المحاربين (Sira al-Muharibin) — Logo Guidelines

## 1. The logo
- **Idea:** the gladiator's helmet in pixel art, with its red crest, as the fighters wear it in the pixel arena (the user picked concept A at Gate 3 on 2026-12-06, over the shield with crossed swords and the heart in the arena). It replaces the shield-and-swords logo of 2026-11-30.
- **Construction:** a 14 × 14 pixel map (`HELMET` in `build_kit.py`) drawn as square pixels, one rectangle per run of one colour in a row. It faces right: the crest on top with a dark line under it, the dome with a shine at its top left, the eye slit, the cheek guard and the flared neck guard. Main cut: 14-unit pixels, 30 units from the edges of the 256 box. Small cut: 16-unit pixels, so at 16 and 32 px every art pixel lands on whole screen pixels. Never smooth, round or anti-alias the pixels.
- **Versions:** horizontal lockup (primary) · stacked lockup · symbol only · wordmark only · small-size cut of the symbol.
- **Reading order:** the lockup reads right to left. The symbol stands on the right and the name follows to its left, centred on the symbol's height.
- **Two colour schemes:**
  - `color-dark`: near-black outline, bright-carnelian crest, light steel, sand name. Use it on mud-brick or other dark backgrounds.
  - `color-light`: mud-brick outline, carnelian crest, steel, mud-brick name. Use it on sand, white or other light backgrounds.
  - In the one-colour versions the shine, the line under the crest and the eye slit are holes: the background shows through them.
- **Files:**
  - `masters/`: colour SVG masters (symbol, symbol-small, horizontal, stacked, wordmark; each in both schemes).
  - `symbol/`: black, white, mono, square, favicon and app-icon versions, SVG and PNG at 512 and 1024.
  - `lockups/`: black, white and mono lockups and wordmark, SVG and PNG at 1200.
  - `web/`: `favicon.ico`, PNG icons, `site.webmanifest` and `head-snippet.html`.
  - `concepts/`: the three Gate 3 concepts (`px_concepts.py`, sheet `px-concepts.png`), kept for the record.
  - `build_kit.py` + `name.json` regenerate everything; `overview.png` shows the set. The SVGs hold plain paths only: no transforms, masks, filters, text or images.

## 2. Clear space
The unit is **x = 16 units in the 256 grid** (1/16 of the symbol box).
- Keep **2x** clear on every side of any version.
- The gap between the symbol and the name inside a lockup is also 2x. Don't change it.
- The name's tallest letter (alif/lam) is 58 % of the symbol's height.

## 3. Minimum size
| Version | Screen | Print |
|---|---|---|
| Horizontal lockup | 48 px tall | 12 mm tall |
| Stacked lockup | 96 px tall | 20 mm tall |
| Symbol | 32 px | 8 mm |
| Symbol, small cut (`symbol-small-*`: the same pixels on a 16-unit grid) | 16–31 px | 4–8 mm |

Below 48 px tall the name in the horizontal lockup is too small to read: use the symbol alone. At 16 px the small cut shows one art pixel per screen pixel, so the crest and the eye slit stay sharp. Favicons and app icons use the small cut on a rounded mud-brick tile. Draw the pixels with `shape-rendering: crispEdges` or `image-rendering: pixelated` when scaling.

## 4. Colour
| Name | HEX | RGB | CMYK (approx.) |
|---|---|---|---|
| Mud-brick (ink, on light) | #3b2418 | 59 36 24 | 0 39 59 77 |
| Sand (on dark, and the light background) | #efe0c2 | 239 224 194 | 0 6 19 6 |
| Carnelian (crest on light) | #b8283a | 184 40 58 | 0 78 68 28 |
| Carnelian bright (crest on dark) | #e0485a | 224 72 90 | 0 68 60 12 |
| Steel (helmet on light) | #c9ccd3 | 201 204 211 | 5 3 0 17 |
| Light steel (helmet on dark) | #dfe2e8 | 223 226 232 | 4 3 0 9 |
| Near-black (outline on dark) | #140b06 | 20 11 6 | 0 45 70 92 |

CMYK values are converted from RGB. Get a printer's proof, or a Pantone match, before printing.

**Contrast (WCAG):**
- Sand on mud-brick: 11.1 : 1
- Mud-brick on white: 14.5 : 1
- Carnelian on white: 6.2 : 1
- Carnelian on sand: 4.7 : 1
- Bright carnelian on mud-brick: 3.6 : 1 (fine for a graphic shape, not for small text)
- Bright carnelian on sand: **3.1 : 1, weak. Don't use it.**
- Carnelian on mud-brick: **2.3 : 1. Never use this pair.** It is why dark backgrounds use bright carnelian.

Steel on sand is low contrast (1.2 : 1) on purpose: the mud-brick outline carries the shape, so never remove the outline.

**One-colour versions** (real knockouts, any background): black, white, mono mud-brick (#3b2418), mono carnelian (#b8283a).

**Approved logo and background pairs:**
- `color-dark` on mud-brick.
- `color-light` on sand or white.
- Mono carnelian on sand or white.
- Mono mud-brick on sand or white.
- White on any dark solid colour.
- Black on white.

## 5. Typography
- **The name** is drawn as outlines from **Reem Kufi Bold (700)**. Its licence (SIL Open Font License 1.1) allows logo use; a copy ships as `OFL.txt`. Never retype the name: always use the files.
- **Text next to the logo:** Reem Kufi for display text; the game's own UI stack for body text.

## 6. Don'ts
- Never add a cross or plus to the helmet (house rule): no plume shaped as a cross, no cross on the cheek guard.
- Don't rotate, mirror, stretch or squash the logo. The helmet always faces right, towards the name's start.
- Don't smooth, round, outline or anti-alias the pixels, and don't redraw the helmet at another pixel count.
- Don't use `color-light` on mud-brick or `color-dark` on sand (the outline disappears).
- Don't use carnelian on mud-brick or bright carnelian on sand.
- Don't fill in the holes of the one-colour versions, or use the small cut above 31 px.
- Don't add shadows, gradients or effects.
- Don't move, resize or swap the symbol and the name inside a lockup.
- Don't add any other shape to the mark.

## 7. Build
Everything is generated by one script from the drawn name in `name.json`. It needs Python 3 and Chromium on PATH (for the PNGs) and nothing else:
`python3 build_kit.py`
