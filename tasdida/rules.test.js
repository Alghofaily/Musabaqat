// PROTOTYPE - NOT FOR PRODUCTION
// Question: does a duel between two named lines, where the ball's place on the pitch says who answers next, make every person in the room play, not just the quickest?
// Date: 2026-12-04
// Checks the match rules (brief.md "Core loop", "Goal & fail state"). Run: node --test prototypes/tasdida/rules.test.js
const test = require('node:test');
const assert = require('node:assert');
const R = require('./rules.js');

const match = (o = {}) => { const g = R.newGame(Object.assign({ mode: 'match' }, o)); R.startMatch(g); return g; };
const goal = (g, side) => { R.verdict(g, side); R.verdict(g, side); return R.verdict(g, side); }; // centre → half → box → goal

test('settings: match is 2 teams, league 3 to 6, clamped values', () => {
  assert.strictEqual(R.cleanSettings({ mode: 'match', teams: 5 }).teams, 2);
  assert.strictEqual(R.cleanSettings({ mode: 'league', teams: 2 }).teams, 3);
  assert.strictEqual(R.cleanSettings({ mode: 'league', teams: 9 }).teams, 6);
  const s = R.cleanSettings({});
  assert.strictEqual(s.mode, 'match');
  assert.strictEqual(s.halves, 2);
  assert.strictEqual(s.goalTarget, 0);
  assert.strictEqual(s.penalties, true);
  assert.strictEqual(s.final, false);
  assert.strictEqual(R.cleanSettings({ halves: 3 }).halves, 2);
});

test('kick-off is Mids v Mids at the centre', () => {
  const g = match();
  assert.deepStrictEqual(R.duel(g), { kind: 'mid', att: null, lines: ['mid', 'mid'] });
});

test('the zone names the duel: Atts v rival Defs, then Atts v rival GK', () => {
  const g = match();
  assert.deepStrictEqual(R.verdict(g, 1), { ok: true, event: 'advance', side: 1 });
  assert.deepStrictEqual(R.duel(g), { kind: 'attack', att: 1, lines: ['def', 'att'] }); // lines are [side 0, side 1]
  assert.deepStrictEqual(R.verdict(g, 1), { ok: true, event: 'advance', side: 1 });
  assert.deepStrictEqual(R.duel(g), { kind: 'shot', att: 1, lines: ['gk', 'att'], shooter: true });
});

test('a goal scores and restarts at the centre', () => {
  const g = match();
  assert.deepStrictEqual(goal(g, 0), { ok: true, event: 'goal', side: 0 });
  assert.deepStrictEqual(g.m.score, [1, 0]);
  assert.strictEqual(R.duel(g).kind, 'mid');
});

test('a Defs win or a save sends the ball back to the centre', () => {
  const g = match();
  R.verdict(g, 0);
  assert.deepStrictEqual(R.verdict(g, 1), { ok: true, event: 'tackle', side: 1 });
  assert.strictEqual(R.duel(g).kind, 'mid');
  R.verdict(g, 0); R.verdict(g, 0);
  assert.deepStrictEqual(R.verdict(g, 1), { ok: true, event: 'save', side: 1 });
  assert.strictEqual(R.duel(g).kind, 'mid');
  assert.deepStrictEqual(g.m.score, [0, 0]);
});

test('nobody right: another question in the same duel; every verdict counts a duel', () => {
  const g = match();
  R.verdict(g, 0);
  assert.deepStrictEqual(R.verdict(g, null), { ok: true, event: 'again' });
  assert.strictEqual(R.duel(g).kind, 'attack');
  assert.strictEqual(g.m.duels, 2);
  assert.deepStrictEqual(R.verdict(g, 2), { ok: false, err: 'side' });
});

test('halves: half time stops play, the second half kicks off at the centre', () => {
  const g = match();
  R.verdict(g, 0);
  assert.deepStrictEqual(R.halfTime(g), { ok: true, next: 'halftime' });
  assert.deepStrictEqual(R.verdict(g, 0), { ok: false, err: 'phase' });
  assert.ok(R.secondHalf(g).ok);
  assert.strictEqual(g.m.half, 2);
  assert.strictEqual(R.duel(g).kind, 'mid');
  assert.deepStrictEqual(R.halfTime(g), { ok: true, next: 'full' }, 'the second half time is full time');
});

test('one half: the clock running out is full time', () => {
  const g = match({ halves: 1 });
  assert.deepStrictEqual(R.halfTime(g), { ok: true, next: 'full' });
});

test('goal target ends the match at once', () => {
  const g = match({ goalTarget: 2 });
  goal(g, 1);
  assert.deepStrictEqual(goal(g, 1), { ok: true, event: 'goal', side: 1, over: true });
  assert.strictEqual(g.m.phase, 'done');
  assert.strictEqual(R.matchWinner(g.m), 1);
});

test('full time: a winner is done; a draw goes to penalties when on, else stays a draw', () => {
  const a = match(); goal(a, 0);
  assert.deepStrictEqual(R.fullTime(a), { ok: true, next: 'done' });
  const b = match();
  assert.deepStrictEqual(R.fullTime(b), { ok: true, next: 'penalties' });
  const c = match({ penalties: false });
  assert.deepStrictEqual(R.fullTime(c), { ok: true, next: 'done' });
  assert.strictEqual(R.matchWinner(c.m), null);
});

test('penalties: alternate kicks, Atts v GK, decided early when one side cannot catch up', () => {
  const g = match(); R.fullTime(g);
  assert.deepStrictEqual(R.duel(g), { kind: 'penalty', att: 0, lines: ['att', 'gk'], shooter: true });
  const out = [];
  for (let i = 0; i < 3; i++) { out.push(R.verdict(g, 0)); out.push(R.verdict(g, 0)); } // 0 scores, 1 misses: 3-0
  assert.deepStrictEqual(out.map(r => r.event), ['scored', 'miss', 'scored', 'miss', 'scored', 'miss']);
  assert.ok(out[5].decided && !out[4].decided);
  assert.strictEqual(g.m.phase, 'done');
  assert.deepStrictEqual(g.m.pens, [[true, true, true], [false, false, false]]);
  assert.strictEqual(R.matchWinner(g.m), 0);
});

test('penalties: nobody right retakes; after 5 each, sudden death', () => {
  const g = match(); R.fullTime(g);
  assert.deepStrictEqual(R.verdict(g, null), { ok: true, event: 'again' });
  assert.strictEqual(R.duel(g).att, 0);
  for (let i = 0; i < 5; i++) { R.verdict(g, 0); R.verdict(g, 1); } // both score all five
  assert.strictEqual(g.m.phase, 'penalties');
  assert.strictEqual(R.verdict(g, 0).event, 'scored');               // side 0 scores the 6th
  assert.deepStrictEqual(R.verdict(g, 0), { ok: true, event: 'miss', side: 1, decided: true }); // side 0's keeper saves
  assert.strictEqual(R.matchWinner(g.m), 0);
});

test('league: single round robin, every pair once, no team twice in a row when avoidable', () => {
  const g = R.newGame({ mode: 'league', teams: 4 });
  assert.strictEqual(g.fixtures.length, 6);
  assert.strictEqual(new Set(g.fixtures.map(([a, b]) => [a, b].sort().join('-'))).size, 6);
  const six = R.newGame({ mode: 'league', teams: 6 }).fixtures; // with 4 teams back-to-back games can't be avoided
  for (let i = 1; i < six.length; i++) assert.strictEqual(six[i].filter(t => six[i - 1].includes(t)).length, 0, 'fixture ' + i);
  assert.strictEqual(R.newGame({ mode: 'league', teams: 5 }).fixtures.length, 10);
  assert.strictEqual(R.newGame({ mode: 'league', teams: 6 }).fixtures.length, 15);
});

test('league: league matches never go to penalties; points 3/1/0', () => {
  const g = R.newGame({ mode: 'league', teams: 3 });
  R.startMatch(g);
  assert.deepStrictEqual(R.fullTime(g), { ok: true, next: 'done' });
  R.finishMatch(g);
  R.startMatch(g); goal(g, 0); R.fullTime(g); R.finishMatch(g);
  const pts = R.table(g).reduce((s, r) => s + r.pts, 0);
  assert.strictEqual(pts, 2 + 3);
  assert.strictEqual(R.table(g).find(r => r.team === g.fixtures[1][0]).w, 1);
});

test('table order: points, goal difference, goals scored, then head-to-head, then team order', () => {
  const g = R.newGame({ mode: 'league', teams: 3 });
  g.results = [
    { a: 0, b: 1, ga: 2, gb: 1, pens: null },
    { a: 1, b: 2, ga: 2, gb: 1, pens: null },
    { a: 2, b: 0, ga: 2, gb: 1, pens: null },
  ];
  assert.deepStrictEqual(R.table(g).map(r => r.team), [0, 1, 2], 'all level and head-to-head a cycle: team order');
  g.results[2] = { a: 2, b: 0, ga: 3, gb: 1, pens: null };
  assert.deepStrictEqual(R.table(g).map(r => r.team), [2, 1, 0]); // all 3 pts; gd +1, 0, -1
  const h = R.newGame({ mode: 'league', teams: 3 });
  h.results = [{ a: 1, b: 2, ga: 1, gb: 0, pens: null }, { a: 0, b: 2, ga: 1, gb: 0, pens: null }, { a: 0, b: 1, ga: 0, gb: 1, pens: null }];
  // 1: 6 pts; 0: 3 pts; 2: 0 pts
  assert.deepStrictEqual(R.table(h).map(r => r.team), [1, 0, 2]);
  const k = R.newGame({ mode: 'league', teams: 4 });
  k.results = [{ a: 0, b: 2, ga: 1, gb: 1, pens: null }, { a: 0, b: 1, ga: 1, gb: 0, pens: null }, { a: 2, b: 3, ga: 1, gb: 0, pens: null },
    { a: 3, b: 0, ga: 1, gb: 1, pens: null }, { a: 2, b: 1, ga: 1, gb: 1, pens: null }];
  // 0: W D D = 5 pts, gd +1, gf 3; 2: W D D = 5 pts, gd +1, gf 3; drew each other: team order
  assert.deepStrictEqual(R.table(k).slice(0, 2).map(r => r.team), [0, 2]);
});

test('league flow: after the last fixture comes the final (when on), then the champion', () => {
  const g = R.newGame({ mode: 'league', teams: 3, final: true });
  for (let i = 0; i < 3; i++) { R.startMatch(g); goal(g, 0); R.fullTime(g); assert.strictEqual(R.finishMatch(g).next, i < 2 ? 'match' : 'final'); }
  const top = R.table(g).slice(0, 2).map(r => r.team);
  R.startMatch(g);
  assert.ok(g.m.final);
  assert.deepStrictEqual([g.m.home, g.m.away], top);
  assert.deepStrictEqual(R.fullTime(g), { ok: true, next: 'penalties' }, 'a drawn final goes to penalties');
  for (let i = 0; i < 6; i++) R.verdict(g, 0);
  assert.deepStrictEqual(R.finishMatch(g), { ok: true, next: 'over' });
  assert.strictEqual(R.champion(g), top[0]);
});

test('league without a final: the table leader is champion', () => {
  const g = R.newGame({ mode: 'league', teams: 3 });
  for (let i = 0; i < 3; i++) { R.startMatch(g); goal(g, 1); R.fullTime(g); R.finishMatch(g); }
  assert.strictEqual(R.finishMatch(g).ok, false, 'no match running');
  assert.strictEqual(R.champion(g), R.table(g)[0].team);
});

test('match mode: the champion is the match winner; no final', () => {
  const g = match(); goal(g, 1); R.fullTime(g);
  assert.deepStrictEqual(R.finishMatch(g), { ok: true, next: 'over' });
  assert.strictEqual(R.champion(g), 1);
  const d = match({ penalties: false }); R.fullTime(d); R.finishMatch(d);
  assert.strictEqual(R.champion(d), null, 'a drawn match without penalties has no champion');
});

test('a game is plain JSON: a round trip keeps playing the same', () => {
  const g = match(); R.verdict(g, 0);
  const c = JSON.parse(JSON.stringify(g));
  assert.deepStrictEqual(R.verdict(g, 0), R.verdict(c, 0));
  assert.deepStrictEqual(g, c);
});

test('one attacker shoots: only shot and penalty duels carry shooter', () => {
  const g = match();
  assert.strictEqual('shooter' in R.duel(g), false);                  // mid
  R.verdict(g, 0); assert.strictEqual('shooter' in R.duel(g), false); // attack
  R.verdict(g, 0); assert.strictEqual(R.duel(g).shooter, true);       // shot
  assert.strictEqual(R.verdict(g, 0).event, 'goal');                  // outcome unchanged
});
