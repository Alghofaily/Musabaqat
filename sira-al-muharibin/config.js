// PROTOTYPE - NOT FOR PRODUCTION
// Question: does choosing what a right answer does (hurt a rival or protect yourself) make the room more involved than plain points?
// Date: 2026-11-29
// Every tuning value lives here, each with value, min, max and step. The game reads them live
// through tune.<name> (index.html). The first knobs of the rules block equal rules.js DEFAULT_TUNE ([min, max, default]).
window.CONFIG = {
  seed: 0, // every random call (answer order, question deck) reads rng(), seeded from this (or ?seed= in the address); 0: a fresh game each time
  volume: { value: 0.5, min: 0, max: 1, step: 0.05 },
  introTime: { value: 3, min: 0, max: 6, step: 0.5 },            // seconds of the logo intro on load (any key or click skips it); 0: none
  // The host's answer key on a phone (setup: شاشة المقدّم → على جوالي). One QR code carries as many
  // questions as fit; the numbers below keep it readable.
  keyQuestionChars: { value: 30, min: 0, max: 80, step: 5 },     // start of each question on the key (0: number and answer only)
  keyAnswerChars: { value: 30, min: 10, max: 80, step: 5 },      // the answer, cut with … past this
  keyMaxVersion: { value: 40, min: 10, max: 40, step: 1 },       // biggest QR code (40: 177x177 squares); lower for older phones
  keyReserve: { value: 30, min: 5, max: 120, step: 5 },          // a turn starts with a new key when fewer questions than this are left

  // Setup defaults (the host changes them on the setup screen)
  teams: { value: 4, min: 2, max: 6, step: 1 },
  answerTime: { value: 30, min: 5, max: 180, step: 5 },          // seconds to answer
  rounds: { value: 10, min: 1, max: 99, step: 1 },               // end mode "rounds"
  minutes: { value: 15, min: 1, max: 180, step: 1 },             // end mode "timed"

  // The arena's rules (rules.js DEFAULT_TUNE)
  hearts: { value: 3, min: 3, max: 10, step: 1 },                // hearts each team starts with (and the most it can hold)
  shields: { value: 3, min: 0, max: 10, step: 1 },               // most shields a team can hold; 0: shields off (teams start with none)
  hitsPerShield: { value: 1, min: 1, max: 5, step: 1 },          // hits that break one shield
  hitsPerHeart: { value: 1, min: 1, max: 5, step: 1 },           // hits that remove one heart

  // Feel
  tickWarn: { value: 5, min: 0, max: 30, step: 1 },              // seconds left when the ring starts ticking
  undoTime: { value: 8, min: 0, max: 30, step: 1 },              // seconds the undo stays after a verdict or a move; 0: none
  logLines: { value: 14, min: 3, max: 40, step: 1 },             // lines the host's log shows
  fxTime: { value: 1.6, min: 0.5, max: 4, step: 0.1 },           // seconds a hit, shield or heal effect stays on its card
  revealStep: { value: 1.2, min: 0, max: 5, step: 0.1 },         // seconds between podium places (3rd, 2nd, then 1st)
};
