// PROTOTYPE - NOT FOR PRODUCTION
// Question: does a board where every cell is a route (block the rival, or build your own chain) make a two-team quiz more tense than plain points?
// Date: 2026-12-01
// Checks the rules of Khaliyat al-Huroof. Run: node prototypes/khaliyat-al-huroof/rules.test.js
const test = require('node:test');
const assert = require('node:assert');
const R = require('./rules.js');

// a fixed rng for the tests (mulberry32): the same draw every run
const rngFrom = seed => { let s = seed | 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), s | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const board = rows => rows.join('').split('').map(c => ({ '.': 0, o: 1, b: 2 })[c]); // o = orange (team 1), b = blue (team 2)
const sorted = a => [...a].sort((x, y) => x - y);

test('the 28 letters, and a typed letter is normalised or refused', () => {
  assert.strictEqual(R.LETTERS.length, 28);
  assert.strictEqual(new Set(R.LETTERS).size, 28);
  assert.strictEqual(R.normLetter(' أ '), 'أ');
  assert.strictEqual(R.normLetter('ا'), 'أ');
  assert.strictEqual(R.normLetter('إ'), 'أ');
  assert.strictEqual(R.normLetter('هـ'), 'ه');
  assert.strictEqual(R.normLetter('ـح'), 'ح');
  assert.strictEqual(R.normLetter('ة'), null);
  assert.strictEqual(R.normLetter('ab'), null);
  assert.strictEqual(R.normLetter(''), null);
  assert.strictEqual(R.showLetter('ه'), 'هـ');          // drawn with a tail so it is not read as ٥
  assert.strictEqual(R.showLetter('ح'), 'ح');
  assert.strictEqual(R.normLetter(R.showLetter('ه')), 'ه'); // and it reads back as the same letter
});

test('settings: defaults, allowed values only, names trimmed', () => {
  const d = R.cleanSettings({});
  assert.deepStrictEqual([d.size, d.rounds, d.answerTime], [5, 3, 30]);
  assert.deepStrictEqual(d.names, ['البرتقالي', 'الأزرق']);
  const s = R.cleanSettings({ size: 6, rounds: 0, answerTime: 0, names: ['  النحل ', ''] });
  assert.deepStrictEqual([s.size, s.rounds, s.answerTime], [6, 0, 30]); // no «بلا مؤقت» any more: an old 0 is the default
  assert.deepStrictEqual(s.names, ['النحل', 'الأزرق']);
  const bad = R.cleanSettings({ size: 7, rounds: 4, answerTime: 3, names: 'x' });
  assert.deepStrictEqual([bad.size, bad.rounds, bad.answerTime], [5, 3, 30]);
  assert.strictEqual(R.cleanSettings({ answerTime: 75 }).answerTime, 75);   // the standard range is 5 to 180
  assert.deepStrictEqual([5, 180, 4, 181].map(a => R.cleanSettings({ answerTime: a }).answerTime), [5, 180, 30, 30]);
  assert.strictEqual(R.cleanSettings({ names: ['ا'.repeat(40)] }).names[0].length, 20);
});

test('neighbours: offset rows, odd rows shifted half a cell to the left (as the original board)', () => {
  // 5x5, index = row * 5 + col
  assert.deepStrictEqual(sorted(R.neighbours(5, 0)), [1, 5, 6]);           // row 0 (even)
  assert.deepStrictEqual(sorted(R.neighbours(5, 7)), [1, 2, 6, 8, 11, 12]);  // row 1 (odd), col 2
  assert.deepStrictEqual(sorted(R.neighbours(5, 12)), [7, 8, 11, 13, 17, 18]); // row 2 (even), col 2
  assert.deepStrictEqual(sorted(R.neighbours(5, 24)), [19, 23]);
  assert.deepStrictEqual(sorted(R.neighbours(5, 20)), [15, 16, 21]);       // row 4 (even), col 0
  for (const n of [4, 5, 6]) for (let i = 0; i < n * n; i++) for (const j of R.neighbours(n, i)) assert.ok(R.neighbours(n, j).includes(i), `${n}: ${i}-${j} not mutual`);
});

test('winner: orange links left and right, blue links top and bottom; none on a partial board', () => {
  assert.strictEqual(R.winner(5, board(['.....', '.....', '.....', '.....', '.....'])), null);
  const o = R.winner(5, board(['.....', '.....', 'ooooo', '.....', '.....']));
  assert.strictEqual(o.team, 1); assert.deepStrictEqual(o.path, [10, 11, 12, 13, 14]);
  const b = R.winner(5, board(['.b...', '.b...', '.b...', '.b...', '.b...']));
  assert.strictEqual(b.team, 2); assert.deepStrictEqual(b.path, [1, 6, 11, 16, 21]);
  assert.strictEqual(R.winner(5, board(['.....', '.....', 'oooo.', '.....', '.....'])), null);
  assert.strictEqual(R.winner(5, board(['bbbbb', '.....', '.....', '.....', '.....'])), null);  // a blue row is not a blue win
  assert.strictEqual(R.winner(5, board(['b....', '.b...', '..b..', '...b.', '....b'])), null);  // a diagonal is cut on even rows
  assert.strictEqual(R.winner(5, board(['.b...', '.b...', '.b...', '.b...', 'b....'])).team, 2); // odd row 3 reaches down-left
  const z = R.winner(5, board(['o....', 'oo...', '.ooo.', '...oo', '...oo']));
  assert.strictEqual(z.team, 1);
  assert.strictEqual(z.path[0] % 5, 0); assert.strictEqual(z.path[z.path.length - 1] % 5, 4);
  z.path.slice(1).forEach((c, k) => assert.ok(R.neighbours(5, z.path[k]).includes(c)));
  assert.strictEqual(R.winner(5, board(['ooooo', 'ooooo', '.....', '.....', '.....'])).path.length, 5); // the shortest chain
});

test('a full board never ends in a draw: every 4x4 board has exactly one winner', () => {
  for (let m = 0; m < 1 << 16; m++) {
    const cells = Array.from({ length: 16 }, (_, i) => ((m >> i) & 1) + 1);
    const w = R.winner(4, cells);
    const orange = R.winner(4, cells.map(c => (c === 1 ? 1 : 0))), blue = R.winner(4, cells.map(c => (c === 2 ? 2 : 0)));
    assert.ok(!!orange !== !!blue, `board ${m}: orange ${!!orange}, blue ${!!blue}`);
    assert.strictEqual(w.team, orange ? 1 : 2);
  }
});

test('a full board never ends in a draw: 5x5 and 6x6 samples', () => {
  const r = rngFrom(3);
  for (const n of [5, 6]) for (let k = 0; k < 3000; k++) {
    const cells = Array.from({ length: n * n }, () => (r() < 0.5 ? 1 : 2));
    const orange = R.winner(n, cells.map(c => (c === 1 ? 1 : 0))), blue = R.winner(n, cells.map(c => (c === 2 ? 2 : 0)));
    assert.ok(!!orange !== !!blue);
  }
});

test('letters: no repeats up to 25 cells, all 28 plus 8 repeats at 6x6, same rng gives the same board', () => {
  for (const n of [4, 5]) {
    const L = R.drawLetters(n, rngFrom(1));
    assert.strictEqual(L.length, n * n); assert.strictEqual(new Set(L).size, n * n);
    L.forEach(l => assert.ok(R.LETTERS.includes(l)));
  }
  const L6 = R.drawLetters(6, rngFrom(1));
  assert.strictEqual(L6.length, 36); assert.strictEqual(new Set(L6).size, 28);
  const counts = {}; L6.forEach(l => { counts[l] = (counts[l] || 0) + 1; });
  assert.ok(Object.values(counts).every(c => c <= 2));
  assert.deepStrictEqual(R.drawLetters(5, rngFrom(9)), R.drawLetters(5, rngFrom(9)));
  assert.notDeepStrictEqual(R.drawLetters(5, rngFrom(9)), R.drawLetters(5, rngFrom(10)));
});

test('a round: verdicts fill open cells, «لا أحد» changes nothing, the winner of a cell picks next, a win ends it', () => {
  const g = R.newRound(5, rngFrom(2), 1);
  assert.strictEqual(g.cells.length, 25); assert.strictEqual(g.letters.length, 25);
  assert.strictEqual(g.picker, 1); assert.strictEqual(g.winner, null);
  assert.ok(R.verdict(g, 12, 0).ok); assert.strictEqual(g.cells[12], 0); assert.strictEqual(g.picker, 1);
  assert.ok(R.verdict(g, 12, 2).ok); assert.strictEqual(g.cells[12], 2); assert.strictEqual(g.picker, 2);
  assert.strictEqual(R.verdict(g, 12, 1).ok, false);   // a taken cell
  assert.strictEqual(R.verdict(g, 99, 1).ok, false);   // off the board
  assert.strictEqual(R.verdict(g, 3, 5).ok, false);    // no such team
  [10, 11, 13, 14].forEach(i => R.verdict(g, i, 1));
  assert.strictEqual(g.winner, null);                   // 12 is blue: the orange row is cut
  R.setCell(g, 12, 1);
  assert.strictEqual(g.winner.team, 1); assert.deepStrictEqual(g.winner.path, [10, 11, 12, 13, 14]);
  assert.strictEqual(R.verdict(g, 0, 2).ok, false);    // the round is over
  R.setCell(g, 12, 0);                                  // the host's override undoes the win
  assert.strictEqual(g.winner, null);
  assert.strictEqual(R.setCell(g, 3, 7).ok, false);
});

test('first pick alternates by round; a random open cell is open, or -1 when the board is full', () => {
  assert.deepStrictEqual([0, 1, 2, 3].map(R.firstPicker), [1, 2, 1, 2]);
  const cells = Array(25).fill(1); cells[7] = 0;
  assert.strictEqual(R.randomOpenCell(cells, rngFrom(4)), 7);
  assert.strictEqual(R.randomOpenCell(Array(25).fill(2), rngFrom(4)), -1);
});

test('the match: best of N ends at a majority, no limit never ends, the result', () => {
  assert.strictEqual(R.matchOver([1, 0], 1), true);
  assert.strictEqual(R.matchOver([1, 0], 3), false);
  assert.strictEqual(R.matchOver([2, 0], 3), true);    // early: 2 of 3 cannot be caught
  assert.strictEqual(R.matchOver([2, 2], 5), false);
  assert.strictEqual(R.matchOver([3, 1], 5), true);
  assert.strictEqual(R.matchOver([9, 0], 0), false);   // no limit: the host ends it
  assert.deepStrictEqual([R.matchResult([2, 1]), R.matchResult([0, 1]), R.matchResult([2, 2])], [1, 2, 0]);
});

// «أربعة خيارات»: the bank has no wrong choices, so they are other answers that start with the same letter
const letterBank = [['ب', 'س1', 'بغداد'], ['ب', 'س2', 'بيروت'], ['ب', 'س3', 'باريس'], ['ب', 'س4', 'برلين'], ['ب', 'س5', 'بكين'], ['ب', 'س6', 'بوخارست'],
  ['ت', 'س7', 'تونس'], ['ت', 'س8', 'طوكيو'], ['م', 'س9', 'مسقط'], ['م', 'س10', 'مدريد']];

test('choicesFor gives four distinct choices with the answer at right', () => {
  const c = R.choicesFor(letterBank, 0, rngFrom(1));
  assert.strictEqual(c.choices.length, 4);
  assert.strictEqual(new Set(c.choices).size, 4);
  assert.strictEqual(c.choices[c.right], 'بغداد');
});

test('choicesFor wrong choices share the letter when enough exist', () => {
  const c = R.choicesFor(letterBank, 2, rngFrom(2));
  const sameLetter = letterBank.filter(r => r[0] === 'ب').map(r => r[2]);
  c.choices.forEach((x, k) => { if (k !== c.right) assert.ok(sameLetter.includes(x) && x !== 'باريس', x); });
});

test('choicesFor fills from other letters when a letter is short', () => {
  const c = R.choicesFor(letterBank, 6, rngFrom(3)); // ت has one other answer
  assert.strictEqual(new Set(c.choices).size, 4);
  assert.strictEqual(c.choices[c.right], 'تونس');
  assert.ok(c.choices.includes('طوكيو'), 'the same-letter answer comes first');
});

test('choicesFor is deterministic for a seed', () => {
  assert.deepStrictEqual(R.choicesFor(letterBank, 1, rngFrom(9)), R.choicesFor(letterBank, 1, rngFrom(9)));
});
