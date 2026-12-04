# Game Brief: رُقعة

## In your words
now do trabee3 (the original: `trabee3.exe` → `Trabee3/` at the studio root, studio only; mechanics in `design/originals/trabee3.md`)
Gate 1 (2026-12-04): approved; the move's footprint (a square and its four side neighbours) is excluded from the no-cross rule. Logos, badges and emblems still follow it.
Gate 2 (2026-12-04): name «رُقعة» (folder `ruqaa`), pitch and the three twists approved.
Gate 3 (2026-12-04): logo concept B «الامتداد» (three tiles in an L, the corner tile sealed); kit in `assets/logo/` (ink `#172326`, glaze `#f2ebdc`, teal `#14807a`, teal light `#43c2b6`).

**Pitch:** A host-run quiz on a grid of squares: every right answer lets a group stamp its seal on a square and the four around it, even over a rival's ground. The board keeps changing hands, and when time runs out the group holding the most squares wins.
**Genre:** trivia-quiz × territory grab (host-run party game)
**Controls:** mouse or touch only (the host runs it); no keyboard shortcuts (as in tadafu, sira, khaliya).
**Question:** does a board where every right answer can *take back* ground from a rival keep every group in the game until the last question?
**Hooks:** one stamp can flip a rival's squares in front of the room; the seals (each move's centre) can't be stamped over as a centre, so groups race to plant them in good spots; the lead can change hands on the last question.
**Intent:** 2 to 6 groups (the original had up to 4; the house standard is 2 to 6).

## Look and references
- Look (proposed; worked out with impeccable in the UI phase): a courtyard floor of glazed clay tiles seen from above, in a warm neutral glaze. A move presses a seal: the centre tile takes a raised round seal mark in the group's colour, and the four neighbours flood with the colour from the centre outward, like ink spreading under a stamp. A taken-over tile flips like a turned tile. Distinct from the other eight games (forts, market, cards, roads, minefield, arena, hive, plateau). Row and column labels on the frame (أ to ي, 1 to 10). Arabic RTL, tabular numbers, drawn figures only, no emoji. Fonts bundled (offline).
- The footprint shape may show on the board (Gate 1). Group seals, badges and the logo use no cross or plus shape.
- References: تربيعات (the rules, `design/originals/trabee3.md`); the studio host flow. Nothing visual from the original.
- View: 2D · Camera: static, the whole board on one screen.

## First minute
Setup on one screen: groups (4), names, board 10 × 10, ending (time: 20 minutes), question mode, answer time, sound. Start → the empty tiled board with the group cards → «دور: الصقور» and the first question with its clock → right → «اختاروا مربعًا»: hovering a tile previews the five tiles that will turn → the host taps ج-5 → the seal presses down and the colour spreads to five tiles → «+5» → next group → … a later group taps د-6 next to it: two of the first group's tiles flip → the scores update → time runs out after the current turn → result screen.

## Challenge
Every stamp is a trade: a stamp in open ground is safe points; a stamp on a rival's edge takes their tiles but leaves yours next to theirs, ready to be taken back. Corners and edges give fewer tiles but are harder to reach around.

## Core loop
- Groups take turns in order (the first group alternates per match). The active group gets the next question (4 choices or host-judged, as in the other games).
- **Right:** the group stamps one square (`stampsPerAnswer`, default 1). **Wrong / time out:** the answer is shown, the turn passes.
- A stamp: the centre and its side neighbours on the board become the group's tiles (5 in the middle, 4 on an edge, 3 in a corner), including tiles other groups owned.
- **Empty centres only (default, the user's change at Gate 4, 2026-12-04):** a stamp's centre must be an empty square, the group's own or a rival's colour is refused; its neighbours still flip rival tiles. The setup switch «ختم المربع الملوّن: يجوز» lifts this, and only then the seal rule below applies (its switch shows only then). The game also ends when no empty square is left.
- **Seal rule (from the original, now enforced):** a square that is already any group's seal can't be picked as a new centre. A seal can still be flipped as a neighbour; it then stays a seal (blocked as a centre) but changes colour. A stamp may not be wasted: a centre that would gain the group no tile is not offered.
- The host can pass a stamp with «تخطي».

## Goal & fail state
- **Score:** tiles owned, recounted after every stamp.
- **Endings (setup):** timed (minutes, default 20; the game ends after the current turn) / rounds (N questions per group) / manual. Always: if no group can make a stamp that gains a tile, it ends.
- **Ranking:** tiles owned, then seals owned. A tie on first place is shared.

## Twists (new; proposed, each a setup switch)
1. **Seal rule enforced** (on): the original left it to the host; the game blocks the move and shows why.
2. **Bonus tiles** (off by default): a few marked tiles worth 3 each, placed symmetrically, to give the board spots worth fighting over.
3. **Board size** (default 10 × 10): 8 × 8 for 2 groups and short games, 12 × 12 for 5 or 6 groups.

## Features
- [ ] Setup screen: groups (2 to 6), names, board size, bonus tiles on/off, seal rule on/off, stamps per right answer (1 to 2), ending (timed / rounds / manual), question mode (4 choices / host judges), answer time, sound
- [ ] Question bank: the shared bank (`tools/question-bank/` → `questions.js`); CSV upload with the Arabic headers (السؤال، الخيار 1 (الإجابة)، الخيار 2، الخيار 3، الخيار 4), add or replace, template download, bad rows reported
- [ ] Board: labelled grid, hover/press preview of the footprint, the seal press and colour spread, the flip of taken tiles, blocked centres shown when the host tries one
- [ ] Group cards: name, colour, tiles, seals, whose turn
- [ ] Host features (as in the other games): fixed question order with the question number on stage; host window (`presenter.html`) and phone key by QR or typed code (`key.html`); undo (a stamp or a verdict); a game survives a refresh; a log of every stamp
- [ ] Result screen; sounds with mute (stamp, flip); logo intro; animated how-to-play scenes; the Musabaqat family link

## Out of scope
- Physical rounds as a game mode (the host can still judge any round with «المقدّم يحكم»)
- Teams answering on their own devices: needs a server

## Build order
1. `rules.js` with tests: board cells and labels per size, footprint at centre, edge and corner, capture of rival tiles, seal blocking, no-gain centres, bonus tiles, turns (right → stamp, wrong → next), every ending, ranking, undo.
2. The slice: setup → question → right → preview → stamp → flip → next group → result.
3. Host stack, CSV, host screens, then the look.

---
**Kill condition:** if a 4-group game at 10 × 10 is decided long before the end (one group far ahead with no way back) in most test games, or the board fills so fast that stamps stop mattering after two tuning passes (board size, stamps per answer, bonus tiles).
**Who it's for / what they feel:** a host running school, family or company competitions; the room shouting when two of their tiles flip, and the comeback on the last question.
**Games you love / don't:** تربيعات (the rules); husun, souq, waraqat, دروب, حقل الألغام, صراع المحاربين, خلية الحروف, تدافُع (the host flow).
