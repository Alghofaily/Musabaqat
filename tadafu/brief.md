# Game Brief: تدافُع

## In your words
lets do على الحافة game (the original: «على الحافة (Copy).zip» → `Ala-al-Hafa/` at the studio root, studio only; mechanics in `design/originals/ala-al-hafa.md`)
Gate 1 (2026-12-03): approved, go with the picks: 2D top-down board; 2, 3, 4 or 6 groups; the zone counts in-game questions; new drawings for the special marbles, nothing from the original's look.
Gate 2 (2026-12-03): name, pitch and twists approved. Gate 3: logo concept A «الدفعة» (a line of three pushes a rival marble off the plateau's corner); kit in `assets/logo/` (basalt `#22262d`, chalk `#efeae0`, cobalt `#2f6fd6`).

**Pitch:** A host-run quiz on a hexagonal stone plateau: every right answer buys a group two moves of its marbles, lines of marbles shove the rivals' toward the edge, and every marble pushed into the abyss scores for the group that pushed it.
**Genre:** trivia-quiz × push board (Abalone-style, host-run party game)
**Controls:** mouse or touch only (the host runs it); no keyboard shortcuts (as in صراع المحاربين and خلية الحروف).
**Question:** does a board where a right answer means *shoving someone off a cliff* make a group quiz louder and more tactical than plain points?
**Hooks:** the room watches a line of three edge a rival's marble toward the drop; the edge shrinks as questions run out (the zone), so nobody can hide in a corner; a king is worth three, a bomb drags its neighbours down with it.
**Intent:** 2, 3, 4 or 6 groups (the start layouts mirror by the hexagon's symmetry; 5 doesn't split fairly).

## Look and references
- Look (proposed; worked out with impeccable in the UI phase): a hexagonal basalt plateau seen from above, floating over a dark abyss; cells are shallow cups cut in the stone; marbles are polished glass stones in the group colours with a soft highlight and shadow. A marble pushed off tips over the rim and falls with a fading shrink. The zone wall is a ring of crumbling rim: the coming ring cracks (dashed), then breaks away. Distinct from the other seven games (forts, market, cards, roads, minefield, desert arena, hive). **No cross or plus shape anywhere** (the bomb, shield and king badges are new drawings: a lit fuse orb, a rounded shield, a three-point crown). Arabic RTL, tabular numbers, drawn figures only, no emoji. Fonts bundled (offline).
- References: على الحافة (the rules, `design/originals/ala-al-hafa.md`); the studio host flow (husun, souq, waraqat, duroob, haql, sira, khaliya). Nothing visual from the original (its 3D board, club logo, colours and emoji badges).
- View: 2D · Camera: static, the whole board on one screen.

## First minute
Setup on one screen: groups (4), names, board (suggested for 4: side 7, 9 marbles each, centre hole, zone on), ending (target 5 knock-offs), question mode, answer time, sound. Start → the plateau with four formations on four edges → «دور: الصقور» and the first question with its clock → the group answers right → «حركتان» → the host taps three of its marbles in a line, the six arrows appear around the line, the host taps one: the line steps forward → second move: the line pushes two rival marbles, the end one tips off the edge → «+١ إخراج» → next group's question → … after 8 questions the outer ring cracks, 2 questions later it breaks away and any marble on it falls → a group reaches 5 → result screen.

## Challenge
Every move is a trade: line up to push and you expose a flank; push a rival toward the edge and the next group may finish the job. The zone forces everyone inward, so the board gets crowded and pushes get likelier as the game goes on.

## Core loop
- Groups take turns in order (the first group alternates per match). The active group gets the next question (4 choices or host-judged, as in the other games).
- **Right:** the group gets `turnMoves` moves (default 2). **Wrong / time out:** the answer is shown, the turn passes, no moves.
- A move: the host taps 1 to `maxSel` (default 3) of the group's marbles in one straight touching line, then one of the arrows shown around it (only legal directions are drawn). «إنهاء الدور» ends the moves early. A group with no legal move is told so and its moves are skipped.
- After the last move the next group's question comes. Each question asked counts toward the zone.

## Goal & fail state
- **Score:** إخراجات (marbles a group pushed off the edge or into the hole; a king counts 3).
- **Endings (setup):** target knock-offs (default per suggested setup) / timed (minutes, the game ends after the current turn) / rounds (N questions per group) / manual. Always: one group left with marbles wins; no group can move → ends.
- **Ranking:** إخراجات, then marbles left. A tie on first place is shared.

## Rules (from `design/originals/ala-al-hafa.md`, all measured)
- Hex board, side 5 / 7 / 9 (default per groups); centre hole none / 1 / 7 / 19 cells.
- A move: sideways (every target cell empty and on the board) or inline (step, or push). Push only with greater weight than the run of rival marbles ahead (all non-own marbles in the run count together); one marble never pushes; an own marble behind the run blocks. The end marble off the playable area is ejected (edge or hole) and scores 1 for the pusher. A group can never move its own marble off.
- Specials (setup, per group; defaults 1 heavy, 1 shield, 1 king, 0 bomb; max heavy 3, bomb 3, shield 3, king 1): **heavy** weighs 2; **shield** cancels the first push that would eject it, then breaks; **king** ejected = 3; **bomb** ejected = every adjacent marble not its owner's falls too, points to the bomb's owner (shields among them break instead). Auto-placed in the formation (king back middle, heavy/bomb front, shields flanks).
- Zone (setup, on by default for 4 and 6 groups): the wall closes one ring after **8** questions, then every **6**, cracking **2** before; never closer than 3 rings around the hole; it waits for the active group's moves to finish. Marbles outside the new ring fall; nobody scores them. The start layout skips the outer ring when the zone is on.
- Suggested setups: 2 groups → side 5, 14 each, target 6, no hole, no zone · 3 → side 5, 9 each, target 4, no hole, no zone · 4 → side 7, 9 each, target 5, hole 1, zone on · **6 → side 7, 6 each, target 4, hole 1, zone on** (new; the count is clamped to what fits, as in the original).

## Features
- [x] Setup screen: groups (2 / 3 / 4 / 6), names, «الإعداد المقترح» or custom (side, marbles each, hole, specials, zone on/off and its numbers, moves per right answer 1–4, max line 2–4), ending (target / timed / rounds / manual), question mode (4 choices / host judges), answer time, sound
- [x] Question bank: the shared bank (`tools/question-bank/` → `questions.js`); CSV upload with the Arabic headers (السؤال، الخيار 1 (الإجابة)، الخيار 2، الخيار 3، الخيار 4), add or replace, template download, bad rows reported
- [x] Board: the plateau, marbles with special badges, line selection, legal-direction arrows, a preview on hover/press, push and fall animation, the cracking ring, the hole
- [x] Group cards: name, colour, marbles left, إخراجات, moves left, «إنهاء الدور»
- [x] Host features (as in the other games): fixed question order with the question number on stage; host window (`presenter.html`) and phone key by QR or typed code (`key.html`); undo (a move or a verdict); a game survives a refresh; a log of every knock-off
- [x] Result screen; sounds with mute (move, push, fall, crack); logo intro; animated how-to-play scenes; the Musabaqat family link

## Out of scope
- 3D rendering (three.js); 5 groups
- The original's free arrange / saved layouts, adding marbles mid-game, granting specials mid-game, redo, multi-round tournament
- Teams answering on their own devices: needs a server

## Build order
1. `rules.js` with tests: board cells per side and hole, start layouts for 2/3/4/6 (identical per group under rotation), line selection, every move kind and every rejection, push weights with heavy, ejection to edge and hole, shield / king / bomb, zone countdown and shrink (waits for moves), turns (right → moves, wrong → next, skip a stuck group), every ending, ranking, undo.
2. The slice: setup → question → right → select line → arrow → push → fall → next group → result.
3. Host stack, CSV, host screens, then the look.

---
**Kill condition:** if a 4-group game at the suggested setup regularly drags past 30 minutes, or hosts can't select and move a line in under ~5 seconds after two tuning passes (moves per answer, board size, selection UI).
**Who it's for / what they feel:** a host running school, family or company competitions; the room groaning as a marble teeters on the edge, and the cheer when a king goes over.
**Games you love / don't:** على الحافة (the rules); husun, souq, waraqat, دروب, حقل الألغام, صراع المحاربين, خلية الحروف (the host flow).
