// PROTOTYPE - NOT FOR PRODUCTION
// Question: does a board where a right answer means shoving someone off a cliff make a group quiz louder and more tactical than plain points?
// Date: 2026-12-03
// Checks the rules of Tadafu' (design/originals/ala-al-hafa.md, prototypes/tadafu/brief.md). Run: node prototypes/tadafu/rules.test.js
const test = require('node:test');
const assert = require('node:assert');
const R = require('./rules.js');

const K = (q, r) => q + ',' + r;
// an empty game to set marbles by hand: no start layout, no zone, no specials
function blank(o = {}) {
  const g = R.newGame(Object.assign({ teams: 2, side: 5, perTeam: 1, hole: -1, zone: false, heavy: 0, bomb: 0, shield: 0, king: 0 }, o));
  g.board = {}; g.spec = {};
  return g;
}
function put(g, team, cells, kind) {
  for (const c of cells) { g.board[c] = team; if (kind) g.spec[c] = kind; }
  R.recount(g);
}
const E = 0; // direction 0 = +q (east)

test('board: cell counts per side, rings, hole', () => {
  assert.deepStrictEqual([5, 7, 9].map(s => R.cells(s).length), [61, 127, 217]);
  const g = blank({ side: 7, hole: 1 });
  assert.strictEqual(R.playable(g, 0, 0), false);       // the hole
  assert.strictEqual(R.playable(g, 1, 0), false);       // ring 1 is in a 7-cell hole
  assert.strictEqual(R.playable(g, 2, 0), true);
  assert.strictEqual(R.playable(g, 6, 0), true);        // the outer ring
  assert.strictEqual(R.playable(g, 7, 0), false);       // off the board
});

test('settings: defaults, suggested rows, clamps, junk falls back', () => {
  const d = R.cleanSettings({});
  assert.deepStrictEqual([d.teams, d.side, d.perTeam, d.target, d.hole, d.zone], [4, 7, 9, 5, 0, true]);
  assert.deepStrictEqual([d.turnMoves, d.maxSel, d.heavy, d.bomb, d.shield, d.king], [2, 3, 1, 0, 1, 1]);
  assert.deepStrictEqual([d.zoneFirst, d.zoneEvery, d.zoneWarn, d.zoneRings], [8, 6, 2, 3]);
  assert.strictEqual(d.end, 'target'); assert.strictEqual(d.turnMode, 'turns');
  const two = R.suggested(2);
  assert.deepStrictEqual([two.side, two.perTeam, two.target, two.hole, two.zone], [5, 14, 6, -1, false]);
  const six = R.suggested(6);
  assert.deepStrictEqual([six.side, six.perTeam, six.target, six.hole, six.zone], [7, 6, 4, 0, true]);
  assert.strictEqual(R.cleanSettings({ teams: 5 }).teams, 4);   // 5 groups don't split the hexagon fairly
  assert.strictEqual(R.cleanSettings({ teams: 6 }).teams, 6);
  assert.strictEqual(R.cleanSettings({ side: 8 }).side, 7);
  const hi = R.cleanSettings({ turnMoves: 9, maxSel: 9, heavy: 9, king: 9, hole: 7, end: 'x', turnMode: 'y' });
  assert.deepStrictEqual([hi.turnMoves, hi.maxSel, hi.heavy, hi.king, hi.hole, hi.end, hi.turnMode], [4, 4, 3, 1, -1, 'target', 'turns']);
});

test('start layouts: every group gets the same count, no overlaps, all on playable cells', () => {
  for (const teams of [2, 3, 4, 6]) {
    const s = R.suggested(teams);
    const g = R.newGame(Object.assign({ teams }, s));
    const counts = Array(teams).fill(0);
    for (const k in g.board) {
      const [q, r] = k.split(',').map(Number);
      assert.ok(R.playable(g, q, r), `${teams} groups: ${k} playable`);
      counts[g.board[k]]++;
    }
    assert.ok(counts.every(c => c === counts[0] && c > 0), `${teams} groups: ${counts}`);
    assert.strictEqual(counts[0], g.perTeam);
    g.teams.forEach(t => { assert.strictEqual(t.left, g.perTeam); assert.strictEqual(t.outs, 0); });
    // the zone skips the outer ring at the start
    if (s.zone) for (const k in g.board) { const [q, r] = k.split(',').map(Number); assert.ok(R.ring(q, r) < s.side - 1); }
  }
});

test('start layouts: suggested counts fit (2 → 14, 3 → 9, 4 → 9, 6 → 6) and a too-big count is clamped', () => {
  assert.deepStrictEqual([2, 3, 4, 6].map(n => R.newGame(Object.assign({ teams: n }, R.suggested(n))).perTeam), [14, 9, 9, 6]);
  const g = R.newGame({ teams: 4, side: 5, perTeam: 30, hole: -1, zone: false });
  assert.ok(g.perTeam < 30 && g.perTeam >= 1);
});

test('start layouts: specials are placed once each per group, the king at most once', () => {
  const g = R.newGame({ teams: 4, side: 7, perTeam: 9, hole: 0, zone: true, heavy: 1, bomb: 1, shield: 2, king: 1 });
  for (let t = 0; t < 4; t++) assert.deepStrictEqual(R.specialCounts(g, t), { heavy: 1, bomb: 1, shield: 2, king: 1 });
});

test('selection: one straight touching line of own marbles, at most maxSel', () => {
  const g = blank({ maxSel: 3 });
  put(g, 0, [K(0, 0), K(1, 0), K(2, 0), K(3, 0), K(0, 1)]);
  put(g, 1, [K(-1, 0)]);
  assert.ok(R.validSelection(g, 0, [K(1, 0), K(0, 0), K(2, 0)]));  // any order
  assert.ok(!R.validSelection(g, 0, [K(0, 0), K(2, 0)]));           // a gap
  assert.ok(!R.validSelection(g, 0, [K(0, 0), K(1, 0), K(0, 1)]));  // not a line
  assert.ok(!R.validSelection(g, 0, [K(0, 0), K(1, 0), K(2, 0), K(3, 0)])); // longer than maxSel
  assert.ok(!R.validSelection(g, 0, [K(-1, 0)]));                   // not own
  assert.ok(!R.validSelection(g, 0, []));
});

test('moves: step, sideways, and every rejection', () => {
  const g = blank();
  put(g, 0, [K(0, 0), K(1, 0)]);
  assert.strictEqual(R.analyze(g, 0, [K(0, 0), K(1, 0)], E).kind, 'move');
  assert.strictEqual(R.analyze(g, 0, [K(0, 0), K(1, 0)], 5).kind, 'side');            // (0,+1): sideways
  put(g, 0, [K(0, 1)]);
  assert.strictEqual(R.analyze(g, 0, [K(0, 0), K(1, 0)], 5).err, 'occupied');          // sideways into an own marble
  const edge = blank(); put(edge, 0, [K(4, 0)]);
  assert.strictEqual(R.analyze(edge, 0, [K(4, 0)], E).err, 'ownOff');                  // never off the board by its own group
  const blocked = blank(); put(blocked, 0, [K(0, 0), K(1, 0), K(2, 0)]);
  assert.strictEqual(R.analyze(blocked, 0, [K(0, 0), K(1, 0)], E).err, 'ownAhead');
});

test('push: only with more weight; one never pushes; ties fail; own marble behind the run blocks', () => {
  const g = blank();
  put(g, 0, [K(0, 0), K(1, 0)]); put(g, 1, [K(2, 0)]);
  const ok = R.analyze(g, 0, [K(0, 0), K(1, 0)], E);
  assert.strictEqual(ok.kind, 'push'); assert.deepStrictEqual(ok.pushed, [K(2, 0)]); assert.strictEqual(ok.ejected, null);
  assert.strictEqual(R.analyze(g, 0, [K(1, 0)], E).err, 'single');
  const tie = blank(); put(tie, 0, [K(0, 0), K(1, 0)]); put(tie, 1, [K(2, 0), K(3, 0)]);
  assert.strictEqual(R.analyze(tie, 0, [K(0, 0), K(1, 0)], E).err, 'weak');
  const behind = blank(); put(behind, 0, [K(-1, 0), K(0, 0), K(1, 0), K(3, 0)]); put(behind, 1, [K(2, 0)]);
  assert.strictEqual(R.analyze(behind, 0, [K(-1, 0), K(0, 0), K(1, 0)], E).err, 'ownBehind');
});

test('push: marbles of different rivals count together', () => {
  const g = blank({ teams: 3 });
  put(g, 0, [K(-1, 0), K(0, 0), K(1, 0)]); put(g, 1, [K(2, 0)]); put(g, 2, [K(3, 0)]);
  assert.strictEqual(R.analyze(g, 0, [K(0, 0), K(1, 0)], E).err, 'weak');
  assert.deepStrictEqual(R.analyze(g, 0, [K(-1, 0), K(0, 0), K(1, 0)], E).pushed, [K(2, 0), K(3, 0)]);
});

test('heavy weighs 2: pushing and being pushed', () => {
  const g = blank();
  put(g, 0, [K(0, 0)], 'heavy'); put(g, 0, [K(1, 0)]); put(g, 1, [K(2, 0), K(3, 0)]);
  assert.strictEqual(R.analyze(g, 0, [K(0, 0), K(1, 0)], E).kind, 'push');           // 3 > 2
  const h = blank(); put(h, 0, [K(0, 0), K(1, 0)]); put(h, 1, [K(2, 0)], 'heavy');
  assert.strictEqual(R.analyze(h, 0, [K(0, 0), K(1, 0)], E).err, 'heavy');            // 2 vs 2
});

test('ejection off the edge scores 1 for the pusher, the owner loses a marble', () => {
  const g = blank();
  put(g, 0, [K(2, 0), K(3, 0)]); put(g, 1, [K(4, 0), K(-3, 0)]);
  R.grant(g, 0);
  const r = R.move(g, 0, [K(2, 0), K(3, 0)], E);
  assert.ok(r.ok); assert.deepStrictEqual(r.fell.map(f => [f.cell, f.team, f.into]), [[K(4, 0), 1, 'edge']]);
  assert.strictEqual(g.teams[0].outs, 1); assert.strictEqual(g.teams[1].left, 1);
  assert.strictEqual(g.board[K(4, 0)], 0); assert.strictEqual(g.board[K(3, 0)], 0); assert.strictEqual(g.board[K(2, 0)], undefined);
});

test('ejection into the hole scores; own marble can never enter the hole', () => {
  const g = blank({ hole: 0 });
  put(g, 0, [K(-3, 0), K(-2, 0)]); put(g, 1, [K(-1, 0), K(3, 0)]);
  R.grant(g, 0);
  const r = R.move(g, 0, [K(-3, 0), K(-2, 0)], E);
  assert.deepStrictEqual(r.fell.map(f => f.into), ['hole']);
  assert.strictEqual(g.teams[0].outs, 1);
  assert.strictEqual(R.analyze(g, 0, [K(-2, 0), K(-1, 0)], E).err, 'ownHole');
});

test('shield: the first push that would eject it is cancelled and the shield breaks', () => {
  const g = blank();
  put(g, 0, [K(2, 0), K(3, 0)]); put(g, 1, [K(4, 0)], 'shield'); put(g, 1, [K(-3, 0)]);
  R.grant(g, 0);
  const r = R.move(g, 0, [K(2, 0), K(3, 0)], E);
  assert.ok(r.ok && r.shield === K(4, 0)); assert.deepStrictEqual(r.fell, []);
  assert.strictEqual(g.board[K(4, 0)], 1); assert.strictEqual(g.spec[K(4, 0)], undefined); assert.strictEqual(g.board[K(2, 0)], 0);
  R.move(g, 0, [K(2, 0), K(3, 0)], E);
  assert.strictEqual(g.teams[0].outs, 1);
});

test('king: ejected = 3; specials travel with their marble', () => {
  const g = blank();
  put(g, 0, [K(1, 0), K(2, 0)]); put(g, 1, [K(3, 0)], 'king'); put(g, 1, [K(-4, 0)]);
  R.grant(g, 0);
  R.move(g, 0, [K(1, 0), K(2, 0)], E);
  assert.strictEqual(g.spec[K(4, 0)], 'king');                                            // moved with it
  R.move(g, 0, [K(2, 0), K(3, 0)], E);
  assert.strictEqual(g.teams[0].outs, 3);
});

test('bomb: ejected, its non-owner neighbours fall too (the pusher too; shields break instead), points to the bomb owner', () => {
  const g = blank({ teams: 3 });
  put(g, 0, [K(2, 0), K(3, 0), K(0, -4)]);
  put(g, 1, [K(4, 0)], 'bomb'); put(g, 1, [K(4, -1), K(-4, 0)]);     // (4,-1): the bomb owner's own neighbour survives
  put(g, 2, [K(3, 1)], 'shield'); put(g, 2, [K(-4, 4)]);
  R.grant(g, 0);
  const r = R.move(g, 0, [K(2, 0), K(3, 0)], E);
  assert.ok(r.blast);
  // around (4,0) after the move: (4,0) and (3,0) hold team 0's pushed line (not the owner's: both fall), (3,1)'s shield breaks
  assert.deepStrictEqual(r.blast.removed.map(x => x.cell).sort(), [K(3, 0), K(4, 0)].sort());
  assert.deepStrictEqual(r.blast.shields, [K(3, 1)]);
  assert.strictEqual(g.teams[0].outs, 1);           // the bomb itself
  assert.strictEqual(g.teams[1].outs, 2);           // the blast's two marbles go to the bomb's owner
  assert.deepStrictEqual([g.teams[0].left, g.teams[1].left, g.teams[2].left], [1, 2, 2]);
  assert.strictEqual(g.board[K(4, -1)], 1); assert.strictEqual(g.board[K(3, 1)], 2); assert.strictEqual(g.spec[K(3, 1)], undefined);
});

test('turns: a right answer grants turnMoves moves, then the turn passes; a wrong answer passes at once', () => {
  const g = R.newGame(Object.assign({ teams: 3 }, R.suggested(3), { turnMoves: 2 }));
  assert.strictEqual(g.turn, 0);
  assert.ok(R.grant(g, 0).ok); assert.strictEqual(g.movesLeft, 2); assert.strictEqual(g.active, 0);
  assert.strictEqual(R.grant(g, 1).err, 'turn');
  const m = R.legal(g, 0)[0];
  assert.ok(R.move(g, 0, m.sel, m.dir).ok); assert.strictEqual(g.movesLeft, 1);
  assert.strictEqual(R.move(g, 1, m.sel, m.dir).err, 'notActive');
  const m2 = R.legal(g, 0)[0]; R.move(g, 0, m2.sel, m2.dir);
  assert.strictEqual(g.movesLeft, 0);
  assert.strictEqual(R.move(g, 0, m2.sel, m2.dir).err, 'noMoves');
  R.endTurn(g); assert.strictEqual(g.turn, 1); assert.strictEqual(g.active, null);
  R.wrong(g); assert.strictEqual(g.turn, 2);
  R.wrong(g); assert.strictEqual(g.turn, 0); assert.strictEqual(g.roundsDone, 1);
});

test('turns: a group with no marbles is skipped; fastest mode lets the host name any group', () => {
  const g = R.newGame(Object.assign({ teams: 3 }, R.suggested(3)));
  g.teams[1].left = 0;
  R.wrong(g); assert.strictEqual(g.turn, 2);
  const f = R.newGame(Object.assign({ teams: 3, turnMode: 'fastest' }, R.suggested(3)));
  assert.ok(R.grant(f, 2).ok); assert.strictEqual(f.active, 2);
});

test('grant: a group with no legal move gets no moves and is told', () => {
  const g = blank();
  put(g, 0, [K(4, 0)]); put(g, 1, [K(3, 0), K(3, 1), K(4, -1), K(-3, 0)]);   // boxed in at the edge: every way is off-board or blocked
  const r = R.grant(g, 0);
  assert.ok(r.ok && r.stuck); assert.strictEqual(g.movesLeft, 0);
});

test('zone: counts questions, warns, waits for the moves, shrinks one ring, no one scores', () => {
  const g = R.newGame({ teams: 2, side: 5, perTeam: 3, hole: -1, zone: true, zoneFirst: 3, zoneEvery: 2, zoneWarn: 1, zoneRings: 3, heavy: 0, shield: 0, king: 0 });
  g.board = {}; g.spec = {};
  put(g, 0, [K(4, 0), K(0, 0)]); put(g, 1, [K(-4, 0), K(1, 0)]);
  assert.strictEqual(g.zone, 4);
  R.question(g); R.question(g);
  assert.strictEqual(g.zoneLeft, 1); assert.deepStrictEqual(R.threatened(g).sort(), [K(-4, 0), K(4, 0)].sort());
  R.grant(g, 0);
  R.question(g);
  assert.strictEqual(g.zoneLeft, 0); assert.strictEqual(g.zone, 4);            // due, but the active group still has moves
  const r = R.endTurn(g);
  assert.strictEqual(g.zone, 3); assert.deepStrictEqual(r.shrink.removed.map(x => x.cell).sort(), [K(-4, 0), K(4, 0)].sort());
  assert.deepStrictEqual([g.teams[0].left, g.teams[1].left, g.teams[0].outs, g.teams[1].outs], [1, 1, 0, 0]);
  assert.strictEqual(g.zoneLeft, 2);
  R.question(g); R.question(g); R.endTurn(g);
  assert.strictEqual(g.zone, 2); assert.strictEqual(g.zoneLeft, null);          // zoneRings 3 around no hole: the wall stops at ring 2
  R.question(g); assert.strictEqual(g.zone, 2);
});

test('endings: target (the mover wins), last group standing, rounds, time, manual', () => {
  const g = blank({ end: 'target', target: 1 });
  put(g, 0, [K(2, 0), K(3, 0), K(0, 2)]); put(g, 1, [K(4, 0), K(-3, 0)]);
  R.grant(g, 0); R.move(g, 0, [K(2, 0), K(3, 0)], E);
  assert.deepStrictEqual(R.over(g), { over: true, reason: 'target', winners: [0] });
  const last = blank({ end: 'manual' });
  put(last, 0, [K(2, 0), K(3, 0)]); put(last, 1, [K(4, 0)]);
  R.grant(last, 0); R.move(last, 0, [K(2, 0), K(3, 0)], E);
  assert.deepStrictEqual(R.over(last), { over: true, reason: 'last', winners: [0] });
  const rd = R.newGame(Object.assign({ teams: 2 }, R.suggested(2), { end: 'rounds', rounds: 1 }));
  assert.strictEqual(R.over(rd).over, false); R.wrong(rd); R.wrong(rd);
  assert.strictEqual(R.over(rd).reason, 'rounds');
  const tm = R.newGame(Object.assign({ teams: 2 }, R.suggested(2), { end: 'timed' }));
  assert.strictEqual(R.over(tm, true).reason, 'time');
  const mn = R.newGame(Object.assign({ teams: 2 }, R.suggested(2), { end: 'manual' }));
  assert.strictEqual(R.over(mn, true).over, false);
});

test('endings: no group can move ends the game', () => {
  const g = blank({ end: 'manual' });
  put(g, 0, [K(4, 0), K(3, 0)]); put(g, 1, [K(-4, 0)]);
  g.s.maxSel = 2;
  // two marbles can still push the lone one: not over
  assert.strictEqual(R.over(g).over, false);
  // one marble each and the edge done crumbling: nobody can knock anything off any more
  delete g.board[K(3, 0)]; R.recount(g);
  assert.strictEqual(R.over(g).reason, 'stuck');
  // while the edge can still crumble, the lone marbles may still fall: not over
  g.zoneLeft = 3;
  assert.strictEqual(R.over(g).over, false);
  const st = blank({ end: 'manual' }); st.side = 2; st.zone = 1;   // a 7-cell board (side 2, below the setup's sizes); fill it so nothing can move
  put(st, 0, [K(0, 0), K(1, 0), K(-1, 1)]); put(st, 1, [K(1, -1), K(0, -1), K(-1, 0), K(0, 1)]);
  st.s.maxSel = 1;   // single marbles never push, and no cell is free
  assert.strictEqual(R.over(st).reason, 'stuck');
});

test('ranking: outs, then marbles left, ties share the place; winners are the top place', () => {
  const g = blank({ teams: 3 });
  put(g, 0, [K(0, 0), K(1, 0)]); put(g, 1, [K(0, 2)]); put(g, 2, [K(-2, 0), K(-2, 1)]);
  g.teams[0].outs = 2; g.teams[1].outs = 2; g.teams[2].outs = 2;
  assert.deepStrictEqual(R.ranking(g), [{ team: 0, place: 1 }, { team: 2, place: 1 }, { team: 1, place: 3 }]);
  assert.deepStrictEqual(R.winners(g), [0, 2]);
});

test('game state is plain JSON (for undo snapshots and a refresh)', () => {
  const g = R.newGame(Object.assign({ teams: 6 }, R.suggested(6)));
  assert.deepStrictEqual(JSON.parse(JSON.stringify(g)), g);
});
