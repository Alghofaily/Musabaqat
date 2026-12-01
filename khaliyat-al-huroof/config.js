// PROTOTYPE - NOT FOR PRODUCTION
// Question: does a board where every cell is a route (block the rival, or build your own chain) make a two-team quiz more tense than plain points?
// Date: 2026-12-01
// Every tuning value lives here, each with value, min, max and step. The game reads them live
// through tune.<name> (index.html). Setup values (size, rounds, answerTime) are the defaults the setup screen starts with.
window.CONFIG = {
  seed: 0, // every random call (letters, random cell) reads rng(), seeded from this (or ?seed= in the address); 0: a fresh game each time
  volume: { value: 0.5, min: 0, max: 1, step: 0.05 },
  introTime: { value: 3.5, min: 0, max: 6, step: 0.5 },          // seconds of the logo intro on load (a click or tap skips it); 0: none. The last ~1 s (.58-.88 of it) holds the full logo
  // The host's answer key on a phone (setup: شاشة المقدّم → على جوالي). One QR code carries the first keyPerLetter
  // questions of every letter, as many as fit; the typed code carries all of them (the phone rebuilds them).
  keyPerLetter: { value: 4, min: 1, max: 12, step: 1 },          // questions per letter on the QR key
  keyQuestionChars: { value: 30, min: 0, max: 80, step: 5 },     // start of each question on the key (0: number and answer only)
  keyAnswerChars: { value: 30, min: 10, max: 80, step: 5 },      // the answer, cut with … past this
  keyMaxVersion: { value: 40, min: 10, max: 40, step: 1 },       // biggest QR code (40: 177x177 squares); lower for older phones

  // Setup defaults (the host changes them on the setup screen)
  size: { value: 5, min: 4, max: 6, step: 1 },                   // board is size x size cells
  rounds: { value: 3, min: 0, max: 5, step: 1 },                 // best of N rounds (setup offers 1, 3, 5 or 0: no limit)
  answerTime: { value: 30, min: 10, max: 60, step: 5 },          // seconds to answer (setup can switch the clock off)

  // Feel
  tickWarn: { value: 5, min: 0, max: 30, step: 1 },              // seconds left when the ring starts ticking
  undoTime: { value: 8, min: 0, max: 30, step: 1 },              // seconds the undo stays after a verdict; 0: none
  logLines: { value: 14, min: 3, max: 40, step: 1 },             // lines the host's log shows
  chainStep: { value: 0.12, min: 0, max: 1, step: 0.02 },        // seconds between the lit cells of the winning chain; 0: all at once
};
