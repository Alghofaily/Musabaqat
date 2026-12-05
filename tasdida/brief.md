# Game Brief: تسديدة

## In your words
now lets do "لعبة الهداف " (the original: `لعبة الهداف .pptx` → `Haddaf/` at the studio root, studio only; slide mechanics in `design/originals/haddaf.md`)
Gate 1 (2026-12-04), the user's correction: "each team can have a GK, Defs, Mids, and Atts / it will be head-to-head questions e.g. Team1 Atts v.s. Team2 Defs / once a team Atts answers correctly, here comes the GK turn to defend the goal".
Answers: ball flow Mids → Atts v Defs → Atts v GK, a defensive win goes to the winner's Mids; both lines answer, the host picks who was right first; the shot is the same duel; endings: timed halves, first to N goals, penalties on a draw; more than 2 teams play a league with points.

Gate 2 (2026-12-04): name «تسديدة» (folder `tasdida`), pitch, loop, endings and the three twists approved.
Gate 3 (2026-12-04): logo concept A «الزاوية» (an empty goal frame, the ball in its top right corner); kit in `assets/logo/` (night `#111a16`, chalk `#f1f3ec`, grass `#2a8540`, floodlit grass `#7fd65a`).
Change (2026-12-05, user): the shot and every penalty are one attacker (the attackers nominate) v the keeper, for balance; spec `docs/superpowers/specs/2026-12-05-tasdida-one-attacker-shot-design.md`.
Change (2026-12-05, user): penalties: any player of the team may shoot, the keeper included, but nobody shoots twice until every player has shot; the stage states the rule, the host keeps it.

**Name:** «تسديدة» (folder `tasdida`).
**Pitch:** A host-run football quiz: each team splits into a keeper, defenders, midfielders and attackers, and every question is a duel between two lines. Win the midfield, beat their defence, then beat their keeper to score.
**Genre:** trivia-quiz × football match (host-run party game)
**Controls:** mouse or touch only (the host runs it).
**Question:** does a duel between two named lines, where the ball's place on the pitch says who answers next, make every person in the room play, not just the quickest?
**Hooks:** each line knows when its moment comes (the defenders tense up when the rival attackers get the ball); the shot against the keeper is a one-on-one in front of the room; a save turns into a counter-attack.
**Intent:** 2 teams play a match; 3 to 6 teams play a league of matches.

## Look and references
- Look (proposed; worked out with impeccable in the UI phase): a night pitch under floodlights seen from above, drawn in code. The ball sits in one of five zones; the two lines in the duel light up in their team colours on each side of it. A goal: the net ripples and the scoreboard flips. Distinct from the other nine games. Arabic RTL, tabular numbers, drawn figures only, no emoji. Fonts bundled (offline).
- No cross or plus shape on badges, kits or the logo.
- References: لعبة الهداف (pitch and ball only, `design/originals/haddaf.md`); the studio host flow. Nothing visual from the original.

## First minute
Setup: teams (2), names and colours, line names (optional: the people in each line), ending (2 halves × 10 minutes), question mode, answer time. Start → kick-off: «الوسط ضد الوسط» and the question on stage for both lines → the host taps the team that answered right first → the ball moves to the rival half: «هجوم الصقور ضد دفاع النسور» → right → the ball runs to the box: «تسديدة: هجوم الصقور ضد حارس النسور» → right → «هدف!», the score flips to 1–0, kick-off → … half time: sides swap → full time → result (or penalties on a draw).

## Core loop
- **Zones (5):** team A's box, A's half, centre, B's half, B's box. The zone names the duel:

| Ball | Duel | Win for the side with the ball | Win for the other side |
|---|---|---|---|
| Centre (kick-off) | Mids v Mids | the winner's Atts attack | — |
| Rival half | Atts v rival Defs | to the rival box | the Defs win it: to the centre, their Mids v rival Mids |
| Rival box | Atts v rival GK | **goal**, the ball to the centre, kick-off duel | save: to the centre, the keeper's Mids v rival Mids |

- **A duel:** one question on stage for both lines (4 choices or host-judged). The host taps the side that answered right first; «لا أحد» asks another question in the same zone.
- After a goal, the next duel is Mids v Mids at the centre (as in the original, the ball goes back to the centre).

## Goal & fail state
- **Match endings (setup):** timed halves (2 × N minutes, default 10; the duel in progress finishes; sides swap at half time) and/or a goal target (first to N goals, off by default).
- **Draw in a single match:** penalties (setup switch, on): alternating Atts v GK duels, 5 each, then sudden death.
- **League (3 to 6 teams):** each pair plays once (single round robin, fixtures shown in order). Win 3 points, draw 1, loss 0; no penalties in league matches. Table: points, goal difference, goals scored, then head-to-head. Optional final between the top two (with penalties on a draw).

## Twists (new; proposed, each a setup switch)
1. **Line rosters** (off): type the names of the people in each line, so the stage shows who answers.
2. **Harder shots** (off): the shot duel draws its question from the harder level of the bank.
3. **Golden goal** (off): a goal target ends the match at once.

## Features
- [x] Setup: match or league, teams (2 to 6), names and colours, rosters, ending (halves + minutes / goal target), penalties on/off, final on/off, question mode, answer time, sound
- [x] Question bank: the shared bank; CSV upload with the Arabic headers (السؤال، الخيار 1 (الإجابة)، الخيار 2، الخيار 3، الخيار 4), add or replace, template download, bad rows reported
- [x] Pitch: five zones, the ball, the two lines of the duel lit, goal and save moments, the half-time side swap
- [x] Scoreboard with the match clock; league table and fixtures between matches
- [x] Host features (as in the other games): question number on stage; host window (`presenter.html`) and phone key (`key.html`); undo (a duel verdict); a game survives a refresh; a log of every duel
- [x] Penalties screen; result screen; sounds with mute (whistle, kick, net); logo intro; animated how-to-play scenes; the Musabaqat family link

## Out of scope
- Teams answering on their own devices (needs a server)
- Players' individual stats

## Build order
1. `rules.js` with tests: zone transitions for every duel result, goals, «لا أحد», halves and side swap, goal target, penalties (5 each, then sudden death), league fixtures, points and the table order, undo.
2. The slice: setup → kick-off duel → attack → shot → goal → kick-off.
3. Host stack, CSV, host screens, league screens, then the look.

---
**Kill condition:** if one line (usually the Mids) answers most of the questions in test matches, so the keepers and defenders sit idle, after one tuning pass (zones, who restarts after a save).
**Who it's for / what they feel:** a host running school, family or company competitions; the room on its feet for a shot against the keeper.
**Games you love / don't:** لعبة الهداف (the pitch); the nine Musabaqat games (the host flow).

## Game-dev skills (phase 5, router read 2026-12-04)
- **Router result:** no catalog engine (plain HTML/JS, no `package.json`) → its custom-engine path (`router/references/custom-engines.md`). Task signals: rules state machine, stage UI (`game-ui-ux`), goal moment (`game-feel`); genre none (sports quiz).
- **Read:** the router and its custom-engine reference. `game-ui-ux` and `game-feel` sit in bundles not installed (only `router` + `web-engines`); the web-engine skills (Phaser, PixiJS, three.js) don't apply.
- **Taken:** keep the engine-neutral rules separate from the screen (`rules.js` plain JSON state + node tests, as the house stack already does); bind to the newest game's working contract (ruqaa: `config.js`, host stack, `rules.js` API shape, render/undo/save flow) instead of a new framework; one end-to-end slice first (setup → kick-off → attack → shot → goal), then the rest.
- **Left out:** any engine scaffold or Godot default (the router's new-project fallback); nothing else conflicted with the house rules.
- **Engine (the user's choice, 2026-12-04):** PixiJS 8.23.0 draws the pitch only (zones, ball, the two duel lines, the goal moment, the half-time swap); everything else stays HTML (Arabic text, setup, question, buttons, host window, phone key). Vendored as `vendor/pixi.min.js` (browser global `PIXI`, 912 KB, 256 KB gzipped), no bundler. Skill read: `web-engines:pixijs-rendering` (await `app.init`, one ticker loop scaled by `deltaMS`, layers as `Container`s, `destroy()` on teardown, `eventMode` only if the canvas takes input, smoke check of `app.renderer.name`). The canvas follows the theme and reduced motion (no tweens: jump to the end state).
- **Phase 6 read (2026-12-04): `disciplines:game-ui-ux` and `disciplines:game-feel`.**
  - **Taken, feel tiers:** a ball advancing is small (kick sound, ball run); a tackle or save is medium (the ball pops, net sound); a goal is large (a short hold before the shot, the shot, a burst in the scorer's colour, a shake, the «هدف!» overlay). Shake moves the whole pitch picture (one pivot), as summed sines decaying to rest; every effect ends at its rest value; no effect blocks the host's next tap.
  - **Taken, room readability:** text read from the room at 18 px or more at 1080p (the 1280 x 720 stage scales up); team colours always come with the team's name or number, never colour alone; text contrast 4.5:1 or more.
  - **Left out:** gamepad navigation, safe areas and engine scaling settings (a host-run page on a laptop and projector; keyboard focus stays as the house stack has it); hit-stop as a time-scale freeze (no simulation runs here; the hold before the shot does its job).
