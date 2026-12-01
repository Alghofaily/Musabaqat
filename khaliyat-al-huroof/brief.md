# Game Brief: خلية الحروف

## In your words
lets do this game «مسابقة الحروف الفلاشية الرائعة ( اللوحة مع الأسئلة بكافة الحروف)» (the original: the folder of that name at the studio root, studio only; mechanics in `design/originals/huroof.md`)
Gate 1 (2026-12-01): option A, this game has its own letter bank (908 questions); keep the 6 drops.

**Pitch:** A host-run letters contest on a honeycomb: two teams race to answer a question whose answer starts with the chosen letter, the winner fills that cell with its colour, and the first team whose cells link its two sides of the hive wins the round.
**Genre:** trivia-quiz × connection board (host-run party game)
**Controls:** mouse or touch only (the host runs it); no keyboard shortcuts (as in صراع المحاربين).
**Question:** does a board where every cell is a route (block the rival, or build your own chain) make a two-team quiz more tense than plain points?
**Hooks:** every letter is a fight over a spot on the board; the room sees a chain grow and shouts to block it; a hex board can't end in a draw.
**Intent:** exactly 2 teams. The connection rule needs two opposite pairs of sides, so the studio's usual 2–6 teams does not apply here.

## Look and references
- Look (proposed; worked out with impeccable in the UI phase): a honeycomb hive seen face on: wax-cell hexagons with an engraved letter, warm beeswax on a dark wood frame. Team colours **honey orange** and **sky blue** (tell apart under colour blindness). Each team's two sides of the board are drawn as a band in its colour. A chosen cell pulses; a won cell fills like honey poured into it; the winning chain lights up cell by cell. Distinct from the other six games (forts, market, cards, roads, minefield, desert arena). **No cross or plus shape anywhere.** Arabic RTL, tabular numbers, drawn figures only, no emoji. Fonts bundled (offline).
- References: مسابقة الحروف الفلاشية (the board logic, `design/originals/huroof.md`) and its 908 questions; the studio host flow (husun, souq, waraqat, duroob, haql, sira). Nothing visual from the original (its title, fonts, black hexagons and win screens).
- View: 2D · Camera: static, the whole board on one screen.

## First minute
Setup on one screen: two team names, board size, rounds, answer time, sound. Start → a hive of 25 lettered cells with the orange band on the right and left sides, the blue band on the top and bottom → the host clicks «ق» (or «حرف عشوائي») → the cell pulses and the question for ق appears on the timer → the blue team answers first and right → the host presses «الأزرق» → the answer shows, the cell fills blue → blue picks the next letter → … → orange links right to left: the chain lights up, «الفريق البرتقالي يفوز بالجولة» → next round on fresh letters → match result.

## Challenge
The board is the score. A cell helps the team that takes it and blocks the other at the same time, so a team chooses letters on the rival's path as much as on its own. A cell nobody wins stays open.

## Core loop
- The team that won the last cell picks the next letter (the host clicks its cell; shown as «يختار: …», not enforced). The first pick of a round alternates by round.
- The host clicks an open cell, or «حرف عشوائي» picks one. The cell pulses; the next question for its letter shows on the answer timer (letter order fixed per match, like the other games).
- Both teams may answer. The host gives the verdict: «البرتقالي», «الأزرق», or «لا أحد». The answer is then revealed on screen.
- A team's verdict fills the cell with its colour. «لا أحد» leaves the cell open; the host can ask another question on the same letter («سؤال آخر») or pick another cell.
- After every fill the board checks for a winning chain. Orange: a chain of orange cells touching the right side and the left side. Blue: top and bottom. A chain is cells that share an edge.
- A win ends the round: the chain lights up, the round point goes to that team. Next round: new letters, empty board.
- The match ends after the chosen rounds, or early when a team cannot be caught (best of 3: 2 wins), or by the host («إنهاء المباراة») → result screen.

## Goal & fail state
- Win the most rounds. On a full hex board exactly one team always connects, so a round never ends in a draw. A match tie (manual end at even rounds) is shared.

## Rules (from `design/originals/huroof.md`)
- Board: hexagons in offset rows, sizes 4×4, 5×5 (default, as the original), 6×6. Letters drawn at random from the 28 for each round, no repeats; at 6×6 (36 cells) 8 letters appear twice.
- A letter whose questions have all been used still appears; its question then says «انتهت أسئلة هذا الحرف» and the host can ask one of their own (clock + verdict only).
- Host override (the original's manual clicks): set any cell to empty / orange / blue; the win check runs again.

## Features
- [x] Setup screen: two team names, board size (4×4 / 5×5 / 6×6), rounds (1 / 3 / 5 / no limit), answer time (off, 10–60 s), sound
- [x] Question bank: this game's own letter bank, 908 questions from the original (`tools/question-bank/sources/huroof/huroof.csv` → `questions.js`); bank editor saved in the browser; CSV upload with Arabic headers الحرف، السؤال، الإجابة, add or replace, template download, bad rows reported by line (bad letter, empty question or answer)
- [x] Board: lettered hexagons, team bands on the sides, the pulsing chosen cell, the honey fill, the lit winning chain; «حرف عشوائي»; «سؤال آخر»
- [x] Question panel: letter, question, timer, the three verdict buttons, the answer revealed after the verdict
- [x] Host features (as in the other games): fixed question order with the question number on stage; host window on the laptop (`presenter.html`, shows the answer before the verdict) and phone key by QR or typed code (`key.html`); undo after a verdict; a game survives a refresh; manual cell override; a log of every cell
- [x] Round win screen and match result; sounds with mute (pick, fill, round win); logo intro; animated how-to-play scenes; the Musabaqat family link

## Out of scope
- More than two teams (no fair connection rule for three)
- The shared four-choice bank (its answers don't start with a chosen letter)
- Teams answering on their own devices: needs a server

## Build order
1. `rules.js` with tests: hex adjacency per size, win detection for both teams (and none on a partial board), letter draw (no repeats, repeats only at 6×6), next question per letter and the exhausted case, verdicts (fill, «لا أحد», another question), who picks next, round and match end (best of N, early win, no limit), undo, override re-check.
2. The slice: setup → pick a cell → question → verdict → fill → win → next round → result.
3. Host stack, letter bank, CSV, host screens, then the look.

---
**Kill condition:** if rounds at 5×5 regularly drag past 20 minutes, or the first team to get ahead nearly always wins the round, after two tuning rounds (board size, who picks next).
**Who it's for / what they feel:** a host running school, family or company competitions; the room shouting the answer before the other team, and the cheer when a chain links up.
**Games you love / don't:** مسابقة الحروف الفلاشية (the board and the questions); husun, souq, waraqat, دروب, حقل الألغام and صراع المحاربين (the host flow).
