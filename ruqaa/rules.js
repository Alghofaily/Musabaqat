// PROTOTYPE - NOT FOR PRODUCTION
// Question: does a board where every right answer can take back ground from a rival keep every group in the game until the last question?
// Date: 2026-12-04
// The rules of Ruq'a (design/originals/trabee3.md, measured from the original; brief.md for the quiz flow, the seal rule and the twists).
// Centres: by default only an empty square can be stamped (its neighbours still flip); anyCentre lets coloured squares be centres,
// and then the seal rule (a seal can't be a centre again) applies.
// No drawing, no clock, no UI text, no randomness. Failures return { ok: false, err: code } and leave the game untouched.
// Board: n x n squares, index i = row * n + col; row 0 is أ (top), col 0 is 1 (the right edge: the board reads right to left).
// A game `g` is plain JSON: { s: settings, n, owner: [team|-1], seal: [0|1], bonus: [0|1],
//   teams: [{ tiles, seals, score }], turn, active, stampsLeft, roundsDone, questions }. rules.test.js checks all of it.
(function (root) {
  const ROWS = ['أ', 'ب', 'ج', 'د', 'هـ', 'و', 'ز', 'ح', 'ط', 'ي', 'ك', 'ل'];
  const BONUS_EXTRA = 2; // a bonus tile counts 1 + 2 = 3
  const SUGGESTED_SIZE = { 2: 8, 3: 10, 4: 10, 5: 12, 6: 12 };
  const DEFAULT_TUNE = { // [min, max, default], or a list of allowed values
    teams: [2, 6, 4], sizes: [8, 10, 12], stamps: [1, 2, 1], rounds: [1, 99, 10], minutes: [1, 180, 20],
    turnModes: ['turns', 'fastest'], ends: ['timed', 'rounds', 'manual'],
  };
  const clamp = (v, [lo, hi, d]) => { const n = Math.floor(Number(v)); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d; };
  const pick = (v, list) => (list.includes(v) ? v : list[0]);
  const within = (v, list, d) => (list.includes(Number(v)) ? Number(v) : d);

  function cleanSettings(o = {}, T = DEFAULT_TUNE) {
    const n = Math.floor(Number(o.teams));
    const teams = n >= T.teams[0] && n <= T.teams[1] ? n : T.teams[2];
    return { teams, size: within(o.size, T.sizes, SUGGESTED_SIZE[teams]), anyCentre: o.anyCentre === true, sealRule: o.sealRule !== false, bonus: o.bonus === true,
      stamps: clamp(o.stamps ?? 1, T.stamps), rounds: clamp(o.rounds ?? T.rounds[2], T.rounds), minutes: clamp(o.minutes ?? T.minutes[2], T.minutes),
      turnMode: pick(o.turnMode, T.turnModes), end: pick(o.end, T.ends) };
  }
  const suggestedSize = teams => SUGGESTED_SIZE[teams] || 10;

  // four bonus tiles, a third of the way in from each corner: the same for every group under mirroring
  function bonusTiles(n) {
    const a = Math.floor((n - 1) / 3), b = n - 1 - a, out = new Array(n * n).fill(0);
    for (const r of [a, b]) for (const c of [a, b]) out[r * n + c] = 1;
    return out;
  }

  function newGame(o, T = DEFAULT_TUNE) {
    const s = cleanSettings(o, T), n = s.size;
    return { s, n, owner: new Array(n * n).fill(-1), seal: new Array(n * n).fill(0), bonus: s.bonus ? bonusTiles(n) : new Array(n * n).fill(0),
      teams: Array.from({ length: s.teams }, () => ({ tiles: 0, seals: 0, score: 0 })),
      turn: 0, active: null, stampsLeft: 0, roundsDone: 0, questions: 0 };
  }
  // tiles, seals and score per group, from the board
  function recount(g) {
    for (const t of g.teams) { t.tiles = 0; t.seals = 0; t.score = 0; }
    g.owner.forEach((v, i) => {
      if (v < 0) return;
      const t = g.teams[v];
      t.tiles++; t.score += 1 + (g.bonus[i] ? BONUS_EXTRA : 0); if (g.seal[i]) t.seals++;
    });
  }

  const label = (g, i) => ROWS[Math.floor(i / g.n)] + '-' + ((i % g.n) + 1);
  // the centre and its side neighbours on the board (the original's button 46, edges checked both ways)
  function footprint(g, i) {
    const n = g.n, r = Math.floor(i / n), c = i % n, out = [i];
    if (c > 0) out.push(i - 1);
    if (c < n - 1) out.push(i + 1);
    if (r > 0) out.push(i - n);
    if (r < n - 1) out.push(i + n);
    return out;
  }

  const fail = err => ({ ok: false, err });
  const valid = (g, t) => Number.isInteger(t) && t >= 0 && t < g.teams.length;
  const onBoard = (g, i) => Number.isInteger(i) && i >= 0 && i < g.n * g.n;
  // why `team` may not stamp centre i, or null when it may
  function check(g, team, i) {
    if (!onBoard(g, i)) return 'cell';
    if (!g.s.anyCentre && g.owner[i] >= 0) return 'coloured'; // the default: only an empty square can be a centre
    if (g.s.anyCentre && g.s.sealRule && g.seal[i]) return 'sealed';
    if (!footprint(g, i).some(k => g.owner[k] !== team)) return 'noGain';
    return null;
  }
  const canStamp = (g, team) => g.owner.some((_, i) => check(g, team, i) === null);

  // -> { ok, cells, taken: [{cell, from}], gained }
  function stamp(g, team, i) {
    if (g.active !== team) return fail('notActive');
    if (g.stampsLeft <= 0) return fail('noStamps');
    const why = check(g, team, i);
    if (why) return fail(why);
    const cells = footprint(g, i), taken = [];
    let gained = 0;
    for (const k of cells) {
      const from = g.owner[k];
      if (from === team) continue;
      gained++;
      if (from >= 0) taken.push({ cell: k, from });
      g.owner[k] = team;
    }
    g.seal[i] = 1;
    recount(g);
    g.stampsLeft--;
    if (g.stampsLeft > 0 && !canStamp(g, team)) g.stampsLeft = 0;
    return { ok: true, cells, taken, gained };
  }

  // ---- the quiz flow
  function advance(g) {
    if (g.s.turnMode === 'fastest') { g.roundsDone++; return; }
    g.turn = (g.turn + 1) % g.teams.length;
    if (g.turn === 0) g.roundsDone++;
  }
  function question(g) { g.questions++; return { ok: true }; }
  // a right answer: the group (on turn, or named by the host in fastest mode) gets its stamps; stuck: nothing it can gain
  function grant(g, team) {
    if (!valid(g, team)) return fail('team');
    if (g.s.turnMode === 'turns' && team !== g.turn) return fail('turn');
    g.active = team;
    const stuck = !canStamp(g, team);
    g.stampsLeft = stuck ? 0 : g.s.stamps;
    return { ok: true, stuck };
  }
  function endTurn(g) { g.active = null; g.stampsLeft = 0; advance(g); return { ok: true }; }
  const wrong = g => endTurn(g);

  function ranking(g) {
    const rows = g.teams.map((t, team) => ({ team, t })).sort((a, b) => b.t.score - a.t.score || b.t.seals - a.t.seals || a.team - b.team);
    rows.forEach((r, k) => { r.place = k && rows[k - 1].t.score === r.t.score && rows[k - 1].t.seals === r.t.seals ? rows[k - 1].place : k + 1; });
    return rows.map(({ team, place }) => ({ team, place }));
  }
  const winners = g => ranking(g).filter(r => r.place === 1).map(r => r.team);

  // timeUp comes from the UI clock; the manual end is the host's button
  function over(g, timeUp) {
    if (!g.teams.some((_, t) => canStamp(g, t))) return { over: true, reason: 'full', winners: winners(g) };
    if (g.s.end === 'rounds' && g.roundsDone >= g.s.rounds) return { over: true, reason: 'rounds', winners: winners(g) };
    if (g.s.end === 'timed' && timeUp) return { over: true, reason: 'time', winners: winners(g) };
    return { over: false, reason: null };
  }

  const api = { ROWS, BONUS_EXTRA, DEFAULT_TUNE, SUGGESTED_SIZE, cleanSettings, suggestedSize, bonusTiles, newGame, recount, label, footprint,
    check, canStamp, stamp, question, grant, endTurn, wrong, ranking, winners, over };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.RuqaaRules = api;
})(typeof window !== 'undefined' ? window : globalThis);
