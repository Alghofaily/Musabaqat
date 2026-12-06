# Game Brief: صراع المحاربين

## In your words
run the playbook on «صراع المحاربين» (the original: `Sira-al-Muharibin/original.pptx`, studio only; mechanics in `design/originals/sira-al-muharibin.md`)
A right answer: attack another team, build a shield, or heal a heart
Hearts 3–10, shields 0–10 (0 = no shields), hits to break a shield and to remove a heart 1–5
Turn by turn or fastest team
Teams: 2–6
Name: صراع المحاربين (kept from the original)
Look: a desert fort arena

**Pitch:** A host-run team quiz in an arena: every right answer gives the team one move (attack a rival, build a shield, or heal a heart); a team at 0 hearts is out, and the last team standing (or the strongest when time runs out) wins.
**Genre:** trivia-quiz × last-team-standing (host-run party game)
**Controls:** mouse or touch only (the host runs it); no keyboard shortcuts (user, 2026-11-30).
**Question:** does choosing what a right answer does (hurt a rival or protect yourself) make the room more involved than plain points?
**Hooks:** every right answer is a decision the whole room argues about; teams gang up on the leader; a knock-out is a moment.
**Intent:** needs 2–6 teams (you said).

## Look and references
- Look (proposed; worked out with impeccable in the UI phase): a sunlit sandy courtyard inside a mud-brick desert fort seen from above, distinct from the other five games: crenellated walls, palm shade, each team a banner in its colour; hearts as a row of red hearts, shields as the logo's heater shield beside them (user, 2026-11-30); a crack drawn on the piece being worn down; an attack as a thrown spear or a curved blade with no crossguard; «حظ أوفر» as the banner lowered and greyed. **No cross or plus shape anywhere** except the logo's two crossed swords behind the shield, which the user asked for on 2026-11-30 (one sword on 2026-11-29; crossguards added 2026-11-30); no plus on the heal move. Arabic RTL, tabular numbers, drawn figures only, no emoji. Fonts bundled (offline).
- **Change (2026-12-05, user): the play screen becomes a pixel-art arena like the original's slide 3, drawn new in code** (`pixel.js`; spec `docs/superpowers/specs/2026-12-05-sira-pixel-arena-design.md`, plan `docs/superpowers/plans/2026-12-05-sira-pixel-arena.md`). Seen from above: a round sand floor in tiered stands, a gate on each side; light theme by day, dark at night with torches. One animated fighter per team (plume or band and tunic in the team colour) on a parchment name ribbon, pixel hearts and shields under it in rows of 5; a fallen fighter with a skull and «حظ أوفر» for a team that is out. Gate 2 (user, 2026-12-05): **the Roman arena with gladiators**, picked over a desert arena with Arab warriors (comparison kept in `evidence/px-compare.png`). Animations (Task 4): idle, turn marker, attack (wind-up, thrown spear), hit, crack and lost piece, shield up, heal, knock-out, win, getting back up. Title, setup, bank and results keep the look above for now. Critique fixes (2026-12-06, user picked all five): the three moves sit in the side panel, large, never over a seat; seats keep their side and order in every phase (5-6 teams stack in two columns in the question layout); ribbons at least 36px with 20px names; hearts and shields about 0.8 of the fighter, empty slots solid grey, a cracked piece two-toned; the team whose turn it is gets a gold ribbon (the «الدور» chip is gone); target discs sit beside the fighter. No keyboard shortcuts (user, 2026-11-30) stays.
- Game-dev skills (2026-12-06). `game-ui-ux`: pixel art only at whole-number scales (the arena picks an integer P, F and I); names and numbers stay DOM text over the canvas, big enough for a projector; a team is never told apart by colour alone (number badge and name on every ribbon); target buttons are focusable and named. `game-feel`: each move is one bundle fired together (pose, effect, sound); the impact gets a short decaying shake of whole art pixels (stronger on a knock-out), summed sines, never random; the hit flash stays under 3 per second; every timeline ends at its rest pose; nothing blocks the host past the move's own sequence; reduced motion drops the shake and motion and keeps the sounds.
- References: صراع المحاربين (the click logic and the user's rules, `design/originals/sira-al-muharibin.md`); the studio host flow (husun, souq, waraqat, duroob, haql). Nothing visual from the original (its title screen, arena image and gladiator GIFs are third-party).
- View: 2D · Camera: static top-down arena.

## First minute
Setup on one screen: teams (2–6, named), hearts, shields, hits per shield, hits per heart, question style, turn mode, answer time, how it ends. Start → the arena with every team at full hearts and no shields → team 1's question on the timer → right: three moves light up → «هجوم» → pick team 3 → the spear flies, team 3's top heart cracks → next team → team 3 answers right and builds a shield over the cracked heart → … → a team's last heart breaks: its banner falls, «حظ أوفر».

## Challenge
Hearts and shields are the only score. Attacking weakens a rival but leaves your own team exposed; shields and heals protect but don't move anyone closer to the win. With several hits per piece, a crack is a promise the room can see.

## Core loop
- A question from the bank on the answer timer. Turn mode: turn by turn (each team still in gets its own question in rotation) or fastest team (one question for everyone; the host picks the first team that answered right).
- Right: the team picks one move. Attack: pick a team still in; the hit cracks its top shield if it has one, otherwise its top heart. Shield: +1 shield. Heal: +1 heart. A move that would do nothing is disabled (heal at max hearts; shield at max shields or with shields off; attack always has a target while two teams are in).
- Wrong: nothing happens; the turn passes.
- A team at 0 hearts is out: «حظ أوفر», no turns, cannot be attacked.
- Next team (turn by turn) or next question (fastest). Ends by the chosen mode, or early when one team is left → results podium.

## Goal & fail state
- Last team standing wins. If the game ends with more than one team in: most hearts, then most shields; a tie after that is shared. A podium for the top 3 (out teams ranked by the order they fell) and a full table.

## Rules (from `design/originals/sira-al-muharibin.md`, user-confirmed 2026-11-27)
- Hearts per team (start = max) 3–10, default 3. Shields max 0–10, default 3, start at 0. Hits per shield 1–5, default 1. Hits per heart 1–5, default 1.
- A hit: shield counter first; a shield breaks after hits-per-shield hits; otherwise the heart counter; a heart is lost after hits-per-heart hits. Each counter resets when its piece breaks. A heart's crack stays when a shield is built over it.
- Host override (the original's manual buttons): ± hearts and ± shields on any team, bring a team back from out.

## Features
- [x] Setup screen: teams (2–6, named), hearts, shields (0 = off), hits per shield, hits per heart, question mode, turn mode (turn by turn / fastest team), answer time, end mode (manual / timed minutes / rounds), sound
- [x] Question bank: the studio's shared default bank (`tools/question-bank/`); bank editor saved in the browser; CSV upload with Arabic headers السؤال، الخيار 1 (الإجابة)، الخيار 2، الخيار 3، الخيار 4, add or replace, template download, bad rows reported by line
- [x] Question modes: 4 choices; host judges with the answer revealed after the verdict; «أسئلتي أنا» (clock + right/wrong only)
- [x] Arena: team banners with hearts and shields, the crack on the worn piece, the move picker (attack / shield / heal, disabled moves greyed), target picking, hit / build / heal animations, «حظ أوفر»
- [x] Host features (as in the other games): fixed question order with the question number on stage; host window on the laptop (`presenter.html`) and phone key by QR or typed code (`key.html`) in judge mode; undo after a verdict or a move; a game survives a refresh; manual ± hearts / shields and bring back; a log of every move
- [x] Results podium (top 3) + standings; sounds with mute (hit, shield, heal, knock-out); logo intro; animated how-to-play scenes; the Musabaqat family link
- [x] Pixel arena (2026-12-06): Roman arena drawn in code (`pixel.js`), one animated gladiator per team in a fixed seat, moves in the side panel, attack / hit / shield / heal / knock-out / win / rise animations with an impact shake, 8-bit sounds, day and night, reduced motion; pixel helmet logo, intro and share card

## Out of scope
- Teams choosing on their own devices: needs a server
- Power-ups or moves beyond the three (not in the rules)

## Later: host options (ideas, not built)
Brainstormed 2026-11-29. If any is built, it becomes a setup toggle, **off by default**, so the approved core above stays the default game. Recommended first: 1, 3, 4 (they answer both kill conditions).
1. **رجعة (comeback):** an out team stays in the question rotation; a right answer brings it back with 1 heart, once per game.
2. **ثأر (revenge):** the team just hit may, on its next right answer, hit its attacker twice.
3. **Bounty on the leader:** a hit on the team with the most hearts counts as two.
4. **The walls close in:** after half the rounds or half the time, every team's max hearts drops by 1.
5. **Final duel:** with two teams left, both answer the same question; the first right answer hits.
6. **Bet:** before the question a team stakes a heart; right = two moves, wrong = the heart is lost.
7. **Steal a shield:** a fourth move: take a rival's shield onto your own team.
8. **Streak:** three right answers in a row make the next attack a heavy hit (two cracks).
9. **Arena events:** every few rounds a card affects everyone (sandstorm: every team loses a shield; oasis: every team heals).
- Other pitch: **tournament** (short two-team matches, winners go on); it changes the whole game. Fort siege dropped: too close to حصون المعرفة.

## Build order
1. `rules.js` with tests: hit order (shield before heart), crack counters and resets, crack kept under a new shield, disabled moves, out and no turns, rotation skipping out teams, fastest mode, end when one is left, ranking (hearts, shields, fall order, shared ties), host override and bring back.
2. The slice: setup → question → move → next team → end → podium.
3. Host stack, bank, CSV, host screens, then the look.

---
**Kill condition:** if games with 6 teams drag (over an hour at the defaults) or one team always gets ganged up on early and sits out most of the game, after two tuning rounds (default hearts, hits per heart).
**Who it's for / what they feel:** a host running school, family or company competitions; the room shouting «اضربهم!» and the groan when a banner falls.
**Games you love / don't:** صراع المحاربين (the rules); husun, souq, waraqat, دروب and حقل الألغام (the host flow).
