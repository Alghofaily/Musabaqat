// PROTOTYPE - NOT FOR PRODUCTION
// Question: does a board where every cell is a route (block the rival, or build your own chain) make a two-team quiz more tense than plain points?
// Date: 2026-12-01
// Checks the fixed question order. Run: node --test prototypes/khaliyat-al-huroof/order.test.js
const test = require('node:test');
const assert = require('node:assert');
const O = require('./order.js');

test('the same seed gives the same deck, and every index appears once', () => {
  const d = O.questionDeck(40, 7);
  assert.deepStrictEqual(d, O.questionDeck(40, 7));
  assert.deepStrictEqual([...d].sort((a, b) => a - b), Array.from({ length: 40 }, (_, i) => i));
  assert.notDeepStrictEqual(d, O.questionDeck(40, 8));
});

test('letterOrder: only that letter\'s rows, each once, fixed by the seed, different per letter', () => {
  const bank = [['ب', 'q0', 'a'], ['ت', 'q1', 'a'], ['ب', 'q2', 'a'], ['ب', 'q3', 'a'], ['ت', 'q4', 'a'], ['ب', 'q5', 'a']];
  const b = O.letterOrder(bank, 'ب', 7);
  assert.deepStrictEqual([...b].sort((x, y) => x - y), [0, 2, 3, 5]);
  assert.deepStrictEqual(b, O.letterOrder(bank, 'ب', 7));
  assert.deepStrictEqual([...O.letterOrder(bank, 'ت', 7)].sort(), [1, 4]);
  assert.deepStrictEqual(O.letterOrder(bank, 'ي', 7), []);
  const big = Array.from({ length: 40 }, (_, i) => ['ب', 'q' + i, 'a']);
  assert.notDeepStrictEqual(O.letterOrder(big, 'ب', 7), O.letterOrder(big, 'ب', 8));
});

test('matchCode is 4 characters and changes when one bank cell or the seed changes', () => {
  const bank = [['a', 'q1', 'x', 'y', 'z', 'w'], ['a', 'q2', 'x', 'y', 'z', 'w']];
  const c = O.matchCode(bank, 7);
  assert.match(c, /^[2-9A-HJKMNP-Z]{4}$/);
  assert.strictEqual(c, O.matchCode(bank, 7));
  assert.notStrictEqual(c, O.matchCode(bank, 8));
  assert.notStrictEqual(c, O.matchCode([bank[0], ['a', 'q2', 'x', 'y', 'z', 'v']], 7));
});

// ---- the short typed key code (keyCode / readKeyCode) ----
test('keyCode: round trip for edge seeds, and typing ignores case, spaces and the dash', () => {
  const bank = [['a', 'q1', 'x', 'y', 'z', 'w']];
  for (const s of [0, 1, -1, 2 ** 31 - 1, -(2 ** 31), Date.now() | 0]) {
    const code = O.keyCode('S', bank, s);
    assert.strictEqual(code.length, 11);
    assert.strictEqual(O.readKeyCode(code).seed, s | 0);
    assert.strictEqual(O.readKeyCode(code).game, 'S');
    const typed = (code.slice(0, 3) + ' - ' + code.slice(3)).toLowerCase();
    assert.deepStrictEqual(O.readKeyCode(typed), O.readKeyCode(code));
  }
});

test('readKeyCode: a wrong length or a forbidden letter (O 0 I 1 L) gives null', () => {
  const good = O.keyCode('S', [['a', 'q', 'x', 'y', 'z', 'w']], 7);
  assert.strictEqual(O.readKeyCode(good.slice(0, 10)), null);
  assert.strictEqual(O.readKeyCode(good + '2'), null);
  for (const bad of 'O0I1L') assert.strictEqual(O.readKeyCode(good.slice(0, 10) + bad), null, bad);
  assert.strictEqual(O.readKeyCode(''), null);
});

test('keyCode: the bank stamp changes when one bank cell changes, and does not depend on the seed', () => {
  const a = [['a', 'q1', 'x', 'y', 'z', 'w']], b = [['a', 'q1', 'x', 'y', 'z', 'v']];
  assert.notStrictEqual(O.keyCode('S', a, 7).slice(1, 3), O.keyCode('S', b, 7).slice(1, 3));
  assert.strictEqual(O.keyCode('S', a, 7).slice(1, 3), O.keyCode('S', a, 99).slice(1, 3));
});

test('keyCode: the letter order rebuilt from the typed code equals the game\'s own', () => {
  const bank = Array.from({ length: 30 }, (_, i) => [i % 2 ? 'ب' : 'ت', 'q' + i, 'a']), seed = 123456;
  const code = O.keyCode('K', bank, seed);
  assert.deepStrictEqual(O.letterOrder(bank, 'ب', O.readKeyCode(code).seed), O.letterOrder(bank, 'ب', seed));
});

test('readKeyCode: the check character catches every single mistyped character and every swap of two neighbours', () => {
  const A = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
  for (const seed of [7, -987654321, 2147483647]) {
    const good = O.keyCode('S', [['a', 'q', 'x', 'y', 'z', 'w']], seed);
    assert.ok(O.readKeyCode(good));
    for (let i = 0; i < good.length; i++) for (const c of A) if (c !== good[i])
      assert.strictEqual(O.readKeyCode(good.slice(0, i) + c + good.slice(i + 1)), null, `seed ${seed} position ${i} -> ${c}`);
    for (let i = 0; i + 1 < good.length; i++) if (good[i] !== good[i + 1])
      assert.strictEqual(O.readKeyCode(good.slice(0, i) + good[i + 1] + good[i] + good.slice(i + 2)), null, `swap ${i}`);
  }
});
