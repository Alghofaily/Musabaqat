// PROTOTYPE - NOT FOR PRODUCTION
// Question: does a board where every right answer can take back ground from a rival keep every group in the game until the last question?
// Date: 2026-12-04
// Every tuning value lives here, each with value, min, max and step. The game reads them live through tune.<name> (index.html).
// The board's allowed values are rules.js DEFAULT_TUNE; the suggested board size per group count is rules.js SUGGESTED_SIZE.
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
  teams: { value: 4, min: 2, max: 6, step: 1 },
  answerTime: { value: 30, min: 5, max: 180, step: 5 },          // seconds to answer
  rounds: { value: 10, min: 1, max: 99, step: 1 },               // end mode "rounds"
  minutes: { value: 20, min: 1, max: 180, step: 1 },             // end mode "timed"
  stamps: { value: 1, min: 1, max: 2, step: 1 },                 // stamps a right answer gives

  // Feel
  tickWarn: { value: 5, min: 0, max: 30, step: 1 },              // seconds left when the ring starts ticking
  undoTime: { value: 8, min: 0, max: 30, step: 1 },              // seconds the undo stays after a verdict or a stamp; 0: none
  logLines: { value: 14, min: 3, max: 40, step: 1 },             // lines the host's log shows
  fxTime: { value: 0.6, min: 0.2, max: 3, step: 0.1 },           // seconds the seal press and the colour spread take
  revealStep: { value: 1.2, min: 0, max: 5, step: 0.1 },         // seconds between podium places (3rd, 2nd, then 1st)
};
