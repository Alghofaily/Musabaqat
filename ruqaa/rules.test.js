// PROTOTYPE - NOT FOR PRODUCTION
// Question: does a board where every right answer can take back ground from a rival keep every group in the game until the last question?
// Date: 2026-12-04
// Checks the board rules (design/originals/trabee3.md, brief.md). Run: node --test prototypes/ruqaa/rules.test.js
const test = require('node:test');
const assert = require('node:assert');
const R = require('./rules.js');

const game = (o = {}) => R.newGame(Object.assign({ teams: 2, size: 10 }, o));
const at = (g, row, col) => row * g.n + col; // row 0 is أ (top), col 0 is 1 (right)

test('settings: suggested size per group count, clamped values, unknown size falls back', () => {
  assert.strictEqual(R.cleanSettings({ teams: 2 }).size, 8);
  assert.strictEqual(R.cleanSettings({ teams: 4 }).size, 10);
  assert.strictEqual(R.cleanSettings({ teams: 6 }).size, 12);
  assert.strictEqual(R.cleanSettings({ teams: 9 }).teams, 4);
  assert.strictEqual(R.cleanSettings({ teams: 3, size: 11 }).size, 10);
  assert.strictEqual(R.cleanSettings({ stamps: 7 }).stamps, 2);
  const s = R.cleanSettings({});
  assert.strictEqual(s.sealRule, true);
  assert.strictEqual(s.anyCentre, false);
  assert.strictEqual(s.bonus, false);
  assert.strictEqual(s.end, 'timed');
});

test('a new board is empty, every group at zero, group 1 on turn', () => {
  const g = game();
  assert.strictEqual(g.owner.length, 100);
  assert.ok(g.owner.every(v => v === -1));
  assert.deepStrictEqual(g.teams.map(t => t.score), [0, 0]);
  assert.strictEqual(g.turn, 0);
  assert.strictEqual(g.active, null);
});

test('labels: row letters and column numbers', () => {
  const g = game({ size: 12 });
  assert.strictEqual(R.label(g, at(g, 0, 0)), 'أ-1');
  assert.strictEqual(R.label(g, at(g, 2, 4)), 'ج-5');
  assert.strictEqual(R.label(g, at(g, 11, 11)), 'ل-12');
});

test('footprint: 5 in the middle, 4 on an edge, 3 in a corner, never wrapping a row', () => {
  const g = game();
  assert.deepStrictEqual(R.footprint(g, at(g, 4, 4)).sort((a, b) => a - b), [34, 43, 44, 45, 54]);
  assert.strictEqual(R.footprint(g, at(g, 0, 5)).length, 4);
  assert.strictEqual(R.footprint(g, at(g, 5, 9)).length, 4);
  assert.deepStrictEqual(R.footprint(g, at(g, 0, 0)).sort((a, b) => a - b), [0, 1, 10]);
  assert.deepStrictEqual(R.footprint(g, at(g, 9, 9)).sort((a, b) => a - b), [89, 98, 99]);
  assert.ok(!R.footprint(g, at(g, 3, 9)).includes(at(g, 4, 0)), 'the right edge of one row is not next to the left of the next');
});

test('the worked example of the original: ج-5 then د-6 → 3 and 5', () => {
  const g = game();
  R.grant(g, 0);
  const a = R.stamp(g, 0, at(g, 2, 4));
  assert.ok(a.ok);
  assert.strictEqual(a.gained, 5);
  R.endTurn(g);
  R.grant(g, 1);
  const b = R.stamp(g, 1, at(g, 3, 5));
  assert.ok(b.ok);
  assert.deepStrictEqual(b.taken.map(x => x.cell).sort((x, y) => x - y), [at(g, 2, 5), at(g, 3, 4)].sort((x, y) => x - y));
  assert.ok(b.taken.every(x => x.from === 0));
  assert.deepStrictEqual(g.teams.map(t => t.score), [3, 5]);
});

test('default: only an empty square can be a centre, own or rival colour refused; neighbours still flip', () => {
  const g = game();
  R.grant(g, 0); R.stamp(g, 0, at(g, 2, 4)); R.endTurn(g);
  R.grant(g, 1);
  assert.deepStrictEqual(R.stamp(g, 1, at(g, 2, 5)), { ok: false, err: 'coloured' });
  const r = R.stamp(g, 1, at(g, 3, 5));
  assert.ok(r.ok);
  assert.strictEqual(r.taken.length, 2);
  R.endTurn(g); R.grant(g, 0);
  assert.strictEqual(R.check(g, 0, at(g, 1, 4)), 'coloured', 'own colour too');
  assert.strictEqual(R.check(g, 0, at(g, 0, 0)), null);
});

test('the game ends when no empty square is left (default)', () => {
  const g = game({ end: 'manual', size: 8 });
  g.owner.fill(1); g.owner[5] = -1; R.recount(g);
  assert.strictEqual(R.over(g).over, false);
  g.owner[5] = 0; R.recount(g);
  assert.strictEqual(R.over(g).reason, 'full');
});

test('seal rule (coloured centres allowed): a seal cannot be a new centre; it can flip as a neighbour and stays a seal', () => {
  const g = game({ anyCentre: true });
  R.grant(g, 0); R.stamp(g, 0, at(g, 2, 4)); R.endTurn(g);
  R.grant(g, 1);
  const r = R.stamp(g, 1, at(g, 2, 4));
  assert.deepStrictEqual(r, { ok: false, err: 'sealed' });
  assert.ok(R.stamp(g, 1, at(g, 2, 5)).ok);
  assert.strictEqual(g.owner[at(g, 2, 4)], 1);
  assert.strictEqual(g.seal[at(g, 2, 4)], 1);
  assert.deepStrictEqual(g.teams.map(t => t.seals), [0, 2]);
});

test('seal rule off: a seal can be stamped again', () => {
  const g = game({ anyCentre: true, sealRule: false });
  R.grant(g, 0); R.stamp(g, 0, at(g, 2, 4)); R.endTurn(g);
  R.grant(g, 1);
  assert.ok(R.stamp(g, 1, at(g, 2, 4)).ok);
});

test('no wasted stamps: a centre that gains nothing is refused', () => {
  const g = game({ anyCentre: true, sealRule: false });
  R.grant(g, 0); R.stamp(g, 0, at(g, 5, 5)); R.endTurn(g); R.endTurn(g);
  R.grant(g, 0);
  assert.deepStrictEqual(R.stamp(g, 0, at(g, 5, 5)), { ok: false, err: 'noGain' });
  assert.strictEqual(R.check(g, 0, at(g, 5, 5)), 'noGain');
  assert.strictEqual(R.check(g, 0, at(g, 5, 6)), null);
});

test('turns: only the active group stamps, stamps run out, wrong passes the turn', () => {
  const g = game({ teams: 3, stamps: 2 });
  assert.deepStrictEqual(R.grant(g, 1), { ok: false, err: 'turn' });
  assert.ok(R.grant(g, 0).ok);
  assert.strictEqual(g.stampsLeft, 2);
  assert.deepStrictEqual(R.stamp(g, 1, 0), { ok: false, err: 'notActive' });
  assert.ok(R.stamp(g, 0, at(g, 1, 1)).ok);
  assert.ok(R.stamp(g, 0, at(g, 7, 7)).ok);
  assert.deepStrictEqual(R.stamp(g, 0, at(g, 4, 4)), { ok: false, err: 'noStamps' });
  R.endTurn(g);
  assert.strictEqual(g.turn, 1);
  R.wrong(g); R.wrong(g);
  assert.strictEqual(g.turn, 0);
  assert.strictEqual(g.roundsDone, 1);
});

test('fastest mode: any group may be granted; every question is a round', () => {
  const g = game({ teams: 3, turnMode: 'fastest' });
  assert.ok(R.grant(g, 2).ok);
  R.endTurn(g);
  assert.strictEqual(g.roundsDone, 1);
});

test('bonus tiles: symmetric, worth 3, and taken over with the tile', () => {
  const g = game({ bonus: true, anyCentre: true });
  const b = g.bonus.map((v, i) => (v ? i : -1)).filter(i => i >= 0);
  assert.strictEqual(b.length, 4);
  for (const i of b) {
    const r = Math.floor(i / g.n), c = i % g.n;
    assert.ok(g.bonus[r * g.n + (g.n - 1 - c)] && g.bonus[(g.n - 1 - r) * g.n + c], 'mirrored both ways');
  }
  R.grant(g, 0); R.stamp(g, 0, b[0]); R.endTurn(g);
  assert.strictEqual(g.teams[0].score, 5 + R.BONUS_EXTRA);
  R.grant(g, 1); R.stamp(g, 1, b[0] + 1);
  assert.strictEqual(g.teams[1].score, 5 + R.BONUS_EXTRA);
  assert.strictEqual(g.teams[0].score, 3);
});

test('endings: rounds, time, manual never by itself, and a board where nobody can gain', () => {
  const g = game({ end: 'rounds', rounds: 1 });
  assert.strictEqual(R.over(g).over, false);
  R.wrong(g); R.wrong(g);
  assert.deepStrictEqual(R.over(g).reason, 'rounds');
  const t = game({ end: 'timed' });
  assert.strictEqual(R.over(t, false).over, false);
  assert.strictEqual(R.over(t, true).reason, 'time');
  const m = game({ end: 'manual' });
  assert.strictEqual(R.over(m, true).over, false);
  const f = game({ end: 'manual', size: 8, anyCentre: true });
  f.owner.fill(0); f.seal.fill(0); R.recount(f);
  assert.strictEqual(R.canStamp(f, 0), false);
  assert.strictEqual(R.canStamp(f, 1), true);
  f.seal.fill(1);
  assert.strictEqual(R.over(f).reason, 'full');
});

test('grant on a stuck group gives no stamps', () => {
  const g = game({ size: 8 });
  g.owner.fill(0); g.seal.fill(1); R.recount(g);
  const r = R.grant(g, 0);
  assert.ok(r.ok && r.stuck);
  assert.strictEqual(g.stampsLeft, 0);
});

test('ranking: score, then seals; ties share the place', () => {
  const g = game({ teams: 3 });
  g.teams[0].score = 10; g.teams[0].seals = 2;
  g.teams[1].score = 10; g.teams[1].seals = 2;
  g.teams[2].score = 10; g.teams[2].seals = 1;
  assert.deepStrictEqual(R.ranking(g), [{ team: 0, place: 1 }, { team: 1, place: 1 }, { team: 2, place: 3 }]);
  assert.deepStrictEqual(R.winners(g), [0, 1]);
});

test('a game is plain JSON: a round trip keeps playing the same', () => {
  const g = game();
  R.grant(g, 0); R.stamp(g, 0, 44);
  const c = JSON.parse(JSON.stringify(g));
  R.endTurn(g); R.endTurn(c);
  R.grant(g, 1); R.grant(c, 1);
  assert.deepStrictEqual(R.stamp(g, 1, 45), R.stamp(c, 1, 45));
  assert.deepStrictEqual(g, c);
});
