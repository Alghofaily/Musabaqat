// PROTOTYPE - NOT FOR PRODUCTION
// Question: does choosing what a right answer does (hurt a rival or protect yourself) make the room more involved than plain points?
// Date: 2026-11-29
// The rules of Sira al-Muharibin (design/originals/sira-al-muharibin.md "Rules for the new game"), no drawing, no clock, no UI text.
// No randomness at all, so no rng is taken. Failures return { ok: false, err: code } and leave the game untouched; the UI maps the codes to words.
// A game `g` is plain JSON: { s: settings, teams: [{ hearts, shields, shieldCrack, heartCrack, out, fell: n|null }],
//   turn: team on turn (turn by turn), roundsDone, fallCount }. rules.test.js checks all of it.
(function (root) {
  const DEFAULT_TUNE = {
    teams: [2, 6, 4], hearts: [3, 10, 3], shields: [0, 10, 3], hitsPerShield: [1, 5, 1], hitsPerHeart: [1, 5, 1], // [min, max, default]
    turnModes: ['turns', 'fastest'], ends: ['manual', 'timed', 'rounds'], rounds: [1, 99, 10], minutes: [1, 180, 15],
  };
  const clamp = (v, [lo, hi, d]) => { const n = Math.floor(Number(v)); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d; };
  const pick = (v, list) => (list.includes(v) ? v : list[0]);

  function cleanSettings(o = {}, T = DEFAULT_TUNE) {
    const s = { turnMode: pick(o.turnMode, T.turnModes), end: pick(o.end, T.ends) };
    for (const k of ['teams', 'hearts', 'shields', 'hitsPerShield', 'hitsPerHeart', 'rounds', 'minutes']) s[k] = clamp(o[k], T[k]);
    return s;
  }

  function newGame(o, T = DEFAULT_TUNE) {
    const s = cleanSettings(o, T);
    return { s, teams: Array.from({ length: s.teams }, () => ({ hearts: s.hearts, shields: 0, shieldCrack: 0, heartCrack: 0, out: false, fell: null })),
      turn: 0, roundsDone: 0, fallCount: 0 };
  }

  const fail = err => ({ ok: false, err });
  const valid = (g, t) => Number.isInteger(t) && t >= 0 && t < g.teams.length;
  const alive = g => g.teams.filter(t => !t.out).length;
  const targets = (g, team) => g.teams.map((t, i) => i).filter(i => i !== team && !g.teams[i].out);
  const knockOut = (g, t) => { t.out = true; t.fell = ++g.fallCount; t.hearts = 0; t.heartCrack = 0; t.shields = 0; t.shieldCrack = 0; };

  // one hit: shield counter first, otherwise heart counter; each counter resets when its piece breaks
  function hit(g, team) {
    if (!valid(g, team)) return fail('team');
    const t = g.teams[team];
    if (t.out) return fail('out');
    if (t.shields > 0) {
      if (++t.shieldCrack >= g.s.hitsPerShield) { t.shields--; t.shieldCrack = 0; }
    } else if (++t.heartCrack >= g.s.hitsPerHeart) {
      t.hearts--; t.heartCrack = 0;
      if (t.hearts <= 0) knockOut(g, t);
    }
    return { ok: true };
  }

  const availableMoves = (g, team) => {
    const t = g.teams[team];
    return { attack: !t.out && targets(g, team).length > 0, shield: !t.out && t.shields < g.s.shields, heal: !t.out && t.hearts < g.s.hearts };
  };

  // move the turn to the next team still in; a wrap past the end of the rotation (or any question in fastest mode) is a finished round
  function advance(g) {
    if (g.s.turnMode === 'fastest') { g.roundsDone++; return; }
    const n = g.teams.length;
    for (let k = 1; k <= n; k++) {
      const i = (g.turn + k) % n;
      if (i === 0) g.roundsDone++; // the wrap is counted once, however many out teams it skips
      if (!g.teams[i].out) { g.turn = i; return; }
    }
  }

  // a right answer: the team (on turn, or named by the host in fastest mode) makes one move, then play passes
  function right(g, team, move, target) {
    if (!valid(g, team)) return fail('team');
    if (g.teams[team].out) return fail('out');
    if (g.s.turnMode === 'turns' && team !== g.turn) return fail('turn');
    if (!['attack', 'shield', 'heal'].includes(move) || !availableMoves(g, team)[move]) return fail('disabled');
    if (move === 'attack') {
      if (!targets(g, team).includes(target)) return fail('target');
      hit(g, target);
    } else if (move === 'shield') g.teams[team].shields++; // a heart's crack stays under it
    else g.teams[team].hearts++;
    advance(g);
    return { ok: true };
  }

  function wrong(g) { advance(g); return { ok: true }; }

  const winner = g => (alive(g) === 1 ? g.teams.findIndex(t => !t.out) : null);

  // timeUp comes from the UI clock
  function over(g, timeUp) {
    if (alive(g) <= 1) return { over: true, reason: 'last' };
    if (g.s.end === 'rounds' && g.roundsDone >= g.s.rounds) return { over: true, reason: 'rounds' };
    if (g.s.end === 'timed' && timeUp) return { over: true, reason: 'time' };
    return { over: false, reason: null };
  }

  function ranking(g) {
    const rows = g.teams.map((t, team) => ({ team, t })).sort((a, b) =>
      a.t.out - b.t.out || (a.t.out ? b.t.fell - a.t.fell : b.t.hearts - a.t.hearts || b.t.shields - a.t.shields) || a.team - b.team);
    const same = (a, b) => !a.t.out && !b.t.out && a.t.hearts === b.t.hearts && a.t.shields === b.t.shields;
    rows.forEach((r, k) => { r.place = k && same(rows[k - 1], r) ? rows[k - 1].place : k + 1; });
    return rows.map(({ team, place }) => ({ team, place }));
  }

  // host override. If the team on turn goes out, the turn moves on without counting a round.
  function afterOverride(g) { if (g.teams[g.turn].out && alive(g) > 0) { const r = g.roundsDone; advance(g); g.roundsDone = r; } }
  function adjustHearts(g, team, delta) {
    if (!valid(g, team)) return fail('team');
    const t = g.teams[team];
    if (t.out) return fail('out');
    t.hearts = Math.min(g.s.hearts, Math.max(0, t.hearts + delta));
    t.heartCrack = 0;
    if (t.hearts === 0) knockOut(g, t);
    afterOverride(g);
    return { ok: true };
  }
  function adjustShields(g, team, delta) {
    if (!valid(g, team)) return fail('team');
    const t = g.teams[team];
    if (t.out) return fail('out');
    t.shields = Math.min(g.s.shields, Math.max(0, t.shields + delta));
    if (!t.shields) t.shieldCrack = 0;
    return { ok: true };
  }
  function bringBack(g, team) {
    if (!valid(g, team)) return fail('team');
    const t = g.teams[team];
    if (!t.out) return fail('in');
    Object.assign(t, { hearts: 1, shields: 0, shieldCrack: 0, heartCrack: 0, out: false, fell: null });
    return { ok: true };
  }

  const api = { DEFAULT_TUNE, cleanSettings, newGame, hit, targets, availableMoves, right, wrong, winner, over, ranking,
    adjustHearts, adjustShields, bringBack };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.SiraRules = api;
})(typeof window !== 'undefined' ? window : globalThis);
