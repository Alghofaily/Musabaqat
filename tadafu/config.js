// PROTOTYPE - NOT FOR PRODUCTION
// Question: does a board where a right answer means shoving someone off a cliff make a group quiz louder and more tactical than plain points?
// Date: 2026-12-03
// Every tuning value lives here, each with value, min, max and step. The game reads them live through tune.<name> (index.html).
// The board knobs are rules.js DEFAULT_TUNE ([min, max, default]); the board's own defaults per group count are rules.js SUGGESTED.
window.CONFIG = {
  seed: 0, // every random call (answer order, question deck) reads rng(), seeded from this (or ?seed= in the address); 0: a fresh game each time
  volume: { value: 0.5, min: 0, max: 1, step: 0.05 },
  introTime: { value: 4, min: 0, max: 6, step: 0.5 },            // seconds of the logo intro on load (a click or tap skips it); 0: none
  // The host's answer key on a phone (setup: شاشة المقدّم → على جوالي). One QR code carries as many questions as fit.
  keyQuestionChars: { value: 30, min: 0, max: 80, step: 5 },     // start of each question on the key (0: number and answer only)
  keyAnswerChars: { value: 30, min: 10, max: 80, step: 5 },      // the answer, cut with … past this
  keyMaxVersion: { value: 40, min: 10, max: 40, step: 1 },       // biggest QR code (40: 177x177 squares); lower for older phones
  keyReserve: { value: 30, min: 5, max: 120, step: 5 },          // a turn starts with a new key when fewer questions than this are left

  // Setup defaults (the host changes them on the setup screen)
  teams: { value: 4, min: 2, max: 6, step: 1 },                  // 2, 3, 4 or 6 (5 does not split the hexagon fairly)
  answerTime: { value: 30, min: 5, max: 180, step: 5 },          // seconds to answer
  rounds: { value: 10, min: 1, max: 99, step: 1 },               // end mode "rounds"
  minutes: { value: 20, min: 1, max: 180, step: 1 },             // end mode "timed"

  // The board's rules (rules.js DEFAULT_TUNE); perTeam and target default to the suggested row for the group count
  perTeam: { value: 9, min: 1, max: 40, step: 1 },               // marbles per group (clamped to what fits the board)
  target: { value: 5, min: 1, max: 50, step: 1 },                // end mode "target": knock-offs to win
  turnMoves: { value: 2, min: 1, max: 4, step: 1 },              // moves a right answer gives
  maxSel: { value: 3, min: 2, max: 4, step: 1 },                 // longest line a group can move
  heavy: { value: 1, min: 0, max: 3, step: 1 },                  // special marbles per group: heavy weighs 2 in a push
  bomb: { value: 0, min: 0, max: 3, step: 1 },                   // a bomb knocked off takes its rival neighbours with it
  shield: { value: 1, min: 0, max: 3, step: 1 },                 // a shield survives the first push off, then breaks
  king: { value: 1, min: 0, max: 1, step: 1 },                   // a king knocked off scores 3
  zoneFirst: { value: 8, min: 1, max: 40, step: 1 },             // questions before the edge first crumbles
  zoneEvery: { value: 6, min: 1, max: 40, step: 1 },             // questions between later crumbles
  zoneWarn: { value: 2, min: 0, max: 10, step: 1 },              // questions of warning (the outer ring shows cracks)
  zoneRings: { value: 3, min: 1, max: 6, step: 1 },              // the edge never comes closer than this many rings around the hole

  // Feel
  tickWarn: { value: 5, min: 0, max: 30, step: 1 },              // seconds left when the ring starts ticking
  undoTime: { value: 8, min: 0, max: 30, step: 1 },              // seconds the undo stays after a verdict or a move; 0: none
  logLines: { value: 14, min: 3, max: 40, step: 1 },             // lines the host's log shows
  fxTime: { value: 0.7, min: 0.2, max: 3, step: 0.1 },           // seconds a slide or a fall takes on the board
  revealStep: { value: 1.2, min: 0, max: 5, step: 0.1 },         // seconds between podium places (3rd, 2nd, then 1st)
};
