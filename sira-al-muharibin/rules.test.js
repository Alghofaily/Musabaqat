// PROTOTYPE - NOT FOR PRODUCTION
// Question: does choosing what a right answer does (hurt a rival or protect yourself) make the room more involved than plain points?
// Date: 2026-11-29
// Checks the rules of Sira al-Muharibin. Run: node prototypes/sira-al-muharibin/rules.test.js
const test = require('node:test');
const assert = require('node:assert');
const R = require('./rules.js');

const snap = g => JSON.parse(JSON.stringify(g));
const fresh = (o = {}) => R.newGame(Object.assign({ teams: 3 }, o));
const hit = (g, t, n = 1) => { for (let i = 0; i < n; i++) assert.ok(R.hit(g, t).ok); };

test('settings: defaults, clamped to the brief ranges, junk falls back', () => {
  const d = R.cleanSettings({});
  assert.deepStrictEqual([d.teams, d.hearts, d.shields, d.hitsPerShield, d.hitsPerHeart], [4, 3, 3, 1, 1]);
  assert.strictEqual(d.turnMode, 'turns'); assert.strictEqual(d.end, 'manual');
  const lo = R.cleanSettings({ teams: 1, hearts: 1, shields: -4, hitsPerShield: 0, hitsPerHeart: 0 });
  assert.deepStrictEqual([lo.teams, lo.hearts, lo.shields, lo.hitsPerShield, lo.hitsPerHeart], [2, 3, 0, 1, 1]);
  const hi = R.cleanSettings({ teams: 9, hearts: 99, shields: 99, hitsPerShield: 9, hitsPerHeart: 9, turnMode: 'x', end: 'y' });
  assert.deepStrictEqual([hi.teams, hi.hearts, hi.shields, hi.hitsPerShield, hi.hitsPerHeart], [6, 10, 10, 5, 5]);
  assert.strictEqual(hi.turnMode, 'turns'); assert.strictEqual(hi.end, 'manual');
  assert.strictEqual(R.cleanSettings({ hearts: 'abc', teams: 3.7 }).hearts, 3);
  assert.strictEqual(R.cleanSettings({ shields: 0 }).shields, 0);
});

test('newGame: full hearts, no shields, JSON round-trips, turn 0', () => {
  const g = fresh({ hearts: 5 });
  assert.strictEqual(g.teams.length, 3);
  g.teams.forEach(t => assert.deepStrictEqual(t, { hearts: 5, shields: 0, shieldCrack: 0, heartCrack: 0, out: false, fell: null }));
  assert.strictEqual(g.turn, 0);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(g)), g);
});

test('hit order: shield before heart', () => {
  const g = fresh();
  g.teams[1].shields = 2;
  hit(g, 1); assert.deepStrictEqual([g.teams[1].shields, g.teams[1].hearts], [1, 3]);
  hit(g, 1); assert.deepStrictEqual([g.teams[1].shields, g.teams[1].hearts], [0, 3]);
  hit(g, 1); assert.deepStrictEqual([g.teams[1].shields, g.teams[1].hearts], [0, 2]);
});

for (let n = 1; n <= 5; n++) {
  test('crack counters with hitsPerShield=' + n + ' and hitsPerHeart=' + n + ', reset on break', () => {
    const g = fresh({ hitsPerShield: n, hitsPerHeart: n });
    g.teams[1].shields = 2;
    for (let round = 0; round < 2; round++) { // twice: proves the counter reset
      hit(g, 1, n - 1); assert.strictEqual(g.teams[1].shieldCrack, n - 1); assert.strictEqual(g.teams[1].shields, 2 - round);
      hit(g, 1); assert.strictEqual(g.teams[1].shieldCrack, 0); assert.strictEqual(g.teams[1].shields, 1 - round);
    }
    assert.strictEqual(g.teams[1].hearts, 3);
    for (let h = 2; h >= 0; h--) {
      hit(g, 1, n - 1); assert.strictEqual(g.teams[1].heartCrack, n - 1); assert.strictEqual(g.teams[1].hearts, h + 1);
      hit(g, 1); assert.strictEqual(g.teams[1].heartCrack, 0); assert.strictEqual(g.teams[1].hearts, h);
    }
    assert.ok(g.teams[1].out);
  });
}

test('a heart crack stays when a shield is built over it, and shields soak first', () => {
  const g = fresh({ hitsPerHeart: 3 });
  hit(g, 1, 2); assert.strictEqual(g.teams[1].heartCrack, 2);
  g.teams[1].shields = 1; // team 1 builds one
  hit(g, 1); // shield (1 hit) breaks, heart untouched
  assert.deepStrictEqual([g.teams[1].shields, g.teams[1].heartCrack, g.teams[1].hearts], [0, 2, 3]);
  hit(g, 1); assert.deepStrictEqual([g.teams[1].heartCrack, g.teams[1].hearts], [0, 2]);
});

test('heal capped at maxHearts, shield capped at maxShields, disabled moves fail untouched', () => {
  const g = fresh({ hearts: 3, shields: 2 });
  assert.deepStrictEqual(R.availableMoves(g, 0), { attack: true, shield: true, heal: false });
  assert.strictEqual(R.right(g, 0, 'heal').err, 'disabled');
  const before = snap(g);
  assert.strictEqual(R.right(g, 0, 'heal').ok, false); assert.deepStrictEqual(g, before);
  assert.ok(R.right(g, 0, 'shield').ok); g.turn = 0;
  assert.ok(R.right(g, 0, 'shield').ok); g.turn = 0;
  assert.strictEqual(g.teams[0].shields, 2);
  assert.strictEqual(R.availableMoves(g, 0).shield, false);
  assert.strictEqual(R.right(g, 0, 'shield').err, 'disabled');
  hit(g, 0, 3); // 2 shields, 1 heart
  assert.strictEqual(g.teams[0].hearts, 2);
  assert.deepStrictEqual(R.availableMoves(g, 0), { attack: true, shield: true, heal: true });
  assert.ok(R.right(g, 0, 'heal').ok); assert.strictEqual(g.teams[0].hearts, 3);
});

test('shields 0 = shield move unavailable', () => {
  const g = fresh({ shields: 0 });
  assert.strictEqual(R.availableMoves(g, 0).shield, false);
  assert.strictEqual(R.right(g, 0, 'shield').err, 'disabled');
});

test('attack: targets are the other teams still in; bad targets fail', () => {
  const g = fresh({ teams: 4 });
  assert.deepStrictEqual(R.targets(g, 0), [1, 2, 3]);
  hit(g, 2, 3); assert.ok(g.teams[2].out);
  assert.deepStrictEqual(R.targets(g, 0), [1, 3]);
  assert.strictEqual(R.right(g, 0, 'attack', 2).err, 'target');
  assert.strictEqual(R.right(g, 0, 'attack', 0).err, 'target');
  assert.strictEqual(R.right(g, 0, 'attack').err, 'target');
  assert.strictEqual(R.right(g, 0, 'attack', 9).err, 'target');
  assert.strictEqual(R.hit(g, 2).err, 'out');
  assert.ok(R.right(g, 0, 'attack', 1).ok); assert.strictEqual(g.teams[1].hearts, 2);
});

test('a team at 0 hearts is out with fall order; attack disabled with no targets', () => {
  const g = fresh({ teams: 3 });
  hit(g, 1, 3); hit(g, 2, 3);
  assert.deepStrictEqual([g.teams[1].fell, g.teams[2].fell, g.teams[0].fell], [1, 2, null]);
  assert.strictEqual(R.availableMoves(g, 0).attack, false);
  assert.strictEqual(R.winner(g), 0);
});

test('turn by turn: rotation skips out teams, round counts wraps', () => {
  const g = fresh({ teams: 4, turnMode: 'turns', end: 'rounds', rounds: 2 });
  hit(g, 1, 3);
  assert.ok(R.wrong(g).ok); assert.strictEqual(g.turn, 2);
  assert.ok(R.wrong(g).ok); assert.strictEqual(g.turn, 3);
  assert.ok(R.wrong(g).ok); assert.strictEqual(g.turn, 0); assert.strictEqual(g.roundsDone, 1);
  assert.strictEqual(R.over(g).over, false);
  R.wrong(g); R.wrong(g); R.wrong(g); // 0,2,3 -> back to 0
  assert.strictEqual(g.roundsDone, 2);
  assert.deepStrictEqual(R.over(g), { over: true, reason: 'rounds' });
});

test('turn by turn: a wrap past several out teams at the start counts one round', () => {
  const g = fresh({ teams: 4, turnMode: 'turns', end: 'rounds', rounds: 5 });
  hit(g, 0, 3); hit(g, 1, 3); // teams 0 and 1 out
  g.turn = 3;
  assert.ok(R.wrong(g).ok); assert.strictEqual(g.turn, 2); assert.strictEqual(g.roundsDone, 1);
});

test('turn by turn: only the team on turn may answer; a right answer passes the turn', () => {
  const g = fresh();
  assert.strictEqual(R.right(g, 1, 'shield').err, 'turn');
  assert.ok(R.right(g, 0, 'attack', 2).ok); assert.strictEqual(g.turn, 1);
});

test('fastest mode: the host names the team; turn is irrelevant; each question is a round', () => {
  const g = fresh({ turnMode: 'fastest', end: 'rounds', rounds: 2 });
  assert.ok(R.right(g, 2, 'attack', 0).ok);
  assert.strictEqual(g.teams[0].hearts, 2); assert.strictEqual(g.roundsDone, 1);
  hit(g, 1, 3);
  assert.strictEqual(R.right(g, 1, 'shield').err, 'out');
  assert.strictEqual(R.right(g, 7, 'shield').err, 'team');
  assert.ok(R.wrong(g).ok);
  assert.strictEqual(R.over(g).reason, 'rounds');
});

test('wrong answer: nothing changes but the turn', () => {
  const g = fresh(); const before = snap(g);
  R.wrong(g);
  before.turn = 1; assert.deepStrictEqual(g, before);
});

test('ending: manual never, timed on the clock, early when one team is left', () => {
  const g = fresh({ end: 'manual' });
  assert.strictEqual(R.over(g, true).over, false);
  const t = fresh({ end: 'timed', minutes: 5 });
  assert.strictEqual(R.over(t, false).over, false);
  assert.deepStrictEqual(R.over(t, true), { over: true, reason: 'time' });
  hit(g, 1, 3); assert.strictEqual(R.over(g).over, false);
  hit(g, 2, 3); assert.deepStrictEqual(R.over(g), { over: true, reason: 'last' });
});

test('ranking: in by hearts then shields, shared ties; out by fall order, later fall higher', () => {
  const g = fresh({ teams: 6, hearts: 5, shields: 5 });
  g.teams[0].hearts = 4; g.teams[0].shields = 1;
  g.teams[1].hearts = 4; g.teams[1].shields = 2;
  g.teams[2].hearts = 4; g.teams[2].shields = 2;
  g.teams[3].hearts = 1;
  hit(g, 4, 5); hit(g, 5, 5); // 4 falls first, 5 second
  const r = R.ranking(g);
  assert.deepStrictEqual(r.map(x => x.team), [1, 2, 0, 3, 5, 4]);
  assert.deepStrictEqual(r.map(x => x.place), [1, 1, 3, 4, 5, 6]);
});

test('ranking: last standing is first even with fewer hearts than a fallen team had', () => {
  const g = fresh({ teams: 2 }); hit(g, 1, 3);
  assert.deepStrictEqual(R.ranking(g).map(x => x.team), [0, 1]);
});

test('host override: hearts within 0..max, 0 makes out, shields within 0..max', () => {
  const g = fresh({ hearts: 4, shields: 2 });
  assert.strictEqual(g.teams[0].hearts, 4);
  assert.ok(R.adjustHearts(g, 0, -1).ok); assert.strictEqual(g.teams[0].hearts, 3);
  g.teams[0].heartCrack = 0;
  assert.ok(R.adjustShields(g, 0, 5).ok); assert.strictEqual(g.teams[0].shields, 2);
  assert.ok(R.adjustShields(g, 0, -9).ok); assert.strictEqual(g.teams[0].shields, 0);
  assert.strictEqual(g.teams[0].shieldCrack, 0);
  assert.ok(R.adjustHearts(g, 0, -9).ok);
  assert.deepStrictEqual([g.teams[0].hearts, g.teams[0].out, g.teams[0].fell, g.teams[0].heartCrack], [0, true, 1, 0]);
  assert.strictEqual(R.adjustHearts(g, 0, 1).err, 'out');
  assert.strictEqual(R.adjustShields(g, 0, 1).err, 'out');
  assert.strictEqual(R.adjustHearts(g, 9, 1).err, 'team');
});

test('host override on the team whose turn it is: turn moves on if it goes out', () => {
  const g = fresh(); R.adjustHearts(g, 0, -3);
  assert.strictEqual(g.turn, 1);
});

test('bring back: out team returns with 1 heart, no shields, no crack, turns again', () => {
  const g = fresh(); hit(g, 1, 3);
  assert.strictEqual(R.bringBack(g, 0).err, 'in');
  assert.ok(R.bringBack(g, 1).ok);
  assert.deepStrictEqual(g.teams[1], { hearts: 1, shields: 0, shieldCrack: 0, heartCrack: 0, out: false, fell: null });
  assert.deepStrictEqual(R.targets(g, 0), [1, 2]);
  R.wrong(g); assert.strictEqual(g.turn, 1);
});

test('state stays plain JSON after a whole game; no Math.random', () => {
  const g = fresh({ hitsPerShield: 2 });
  R.right(g, 0, 'attack', 1); R.right(g, 1, 'shield'); R.wrong(g); R.adjustHearts(g, 2, -1);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(g)), g);
  assert.ok(!/Math\.random/.test(require('fs').readFileSync(require.resolve('./rules.js'), 'utf8').replace(/\/\/.*$/gm, '')));
});
