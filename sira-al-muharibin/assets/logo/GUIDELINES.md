# صراع المحاربين (Sira al-Muharibin) — Logo Guidelines

## 1. The logo
- **Idea:** a heater shield with two swords crossed behind it on the diagonals, hilts at the top corners and tips at the bottom (the user asked for the second sword on 2026-11-30, after one sword on 2026-11-29). Each guard is a straight **crossguard**, as the user asked on 2026-11-30 (after a sword-parts reference). The shield is the team's wall, the swords are the clash.
- **Construction:** shield = heater shape (peaked top, pointed foot) with the top corners and the peak rounded slightly, an inset rim cut out of it (a real hole). Each sword = pommel ring, two grip bands, crossguard, a chappe (rain-guard: a pointed leather tongue hanging from the guard over the blade, outlined by a gap), broad blade with a chisel tip and a centre ridge (a real hole). The sword is cut back by a gap around the shield (the halo), so the gap is real space, not a coloured shape. The mark is centred in the 256 box with a 10-unit margin.
- **Versions:** horizontal lockup (primary) · stacked lockup · symbol only · wordmark only · small-size cut of the symbol.
- **Reading order:** the lockup reads right to left. The symbol stands on the right and the name follows to its left, centred on the symbol's height.
- **Two colour schemes:**
  - `color-dark`: sand shield with a mud-brick rim, bright-carnelian sword, sand name. Use it on mud-brick or other dark backgrounds.
  - `color-light`: mud-brick shield, carnelian sword, mud-brick name. Use it on sand, white or other light backgrounds.
  - The rim and the halo are holes: the background shows through them.
- **Files:**
  - `masters/`: colour SVG masters (symbol, symbol-small, horizontal, stacked, wordmark; each in both schemes).
  - `symbol/`: black, white, mono, square, favicon and app-icon versions, SVG and PNG at 512 and 1024.
  - `lockups/`: black, white and mono lockups and wordmark, SVG and PNG at 1200.
  - `web/`: `favicon.ico`, PNG icons, `site.webmanifest` and `head-snippet.html`.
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
| Symbol, small cut (`symbol-small-*`: solid shield, no rim, no ridge, no grip bands, no pommel ring, thicker blades, wider gap) | 16–31 px | 4–8 mm |

Below 48 px tall the name in the horizontal lockup is too small to read: use the symbol alone. At 16 px the small cut keeps the shield and the two blade tips readable. Favicons and app icons use the small cut on a rounded mud-brick tile.

## 4. Colour
| Name | HEX | RGB | CMYK (approx.) |
|---|---|---|---|
| Mud-brick (ink, on light) | #3b2418 | 59 36 24 | 0 39 59 77 |
| Sand (on dark, and the light background) | #efe0c2 | 239 224 194 | 0 6 19 6 |
| Carnelian (sword on light) | #b8283a | 184 40 58 | 0 78 68 28 |
| Carnelian bright (sword on dark) | #e0485a | 224 72 90 | 0 68 60 12 |

CMYK values are converted from RGB. Get a printer's proof, or a Pantone match, before printing.

**Contrast (WCAG):**
- Sand on mud-brick: 11.1 : 1
- Mud-brick on white: 14.5 : 1
- Carnelian on white: 6.2 : 1
- Carnelian on sand: 4.7 : 1
- Bright carnelian on mud-brick: 3.6 : 1 (fine for a graphic shape, not for small text)
- Bright carnelian on sand: **3.1 : 1, weak. Don't use it.**
- Carnelian on mud-brick: **2.3 : 1. Never use this pair.** It is why dark backgrounds use bright carnelian.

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
- Never add a third weapon, and never add a cross or plus as a separate mark. The two crossed swords and their crossguards are the approved logo.
- Don't rotate, mirror, stretch or squash the logo, and don't change the 45° sword angle.
- Don't recolour the sword and the shield the same on a background of that colour (sword and shield melt into one blob, or vanish into the background).
- Don't use `color-light` on mud-brick or `color-dark` on sand (the shield disappears).
- Don't use carnelian on mud-brick or bright carnelian on sand.
- Don't fill in the halo gap or the shield rim, or use the small cut above 31 px.
- Don't add shadows, outlines, gradients or effects.
- Don't move, resize or swap the symbol and the name inside a lockup.
- Don't add any other shape to the mark.

## 7. Build
Everything is generated by one script from the drawn name in `name.json`. It needs Python 3 and Chromium on PATH (for the PNGs) and nothing else:
`python3 build_kit.py`
