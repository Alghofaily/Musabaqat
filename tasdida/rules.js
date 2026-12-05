// PROTOTYPE - NOT FOR PRODUCTION
// Question: does a duel between two named lines, where the ball's place on the pitch says who answers next, make every person in the room play, not just the quickest?
// Date: 2026-12-04
// The rules of تسديدة (brief.md; the user's design at Gate 1, design/originals/haddaf.md). No drawing, no clock, no UI text, no randomness.
// Failures return { ok: false, err: code } and leave the game untouched. Undo is the page's: it keeps JSON snapshots.
// A game `g` is plain JSON: { s: settings, fixtures: [[a, b]], results: [{a, b, ga, gb, pens}], fi, m: match | null, done, finalResult }.
// A match `m`: { home, away, final, score: [h, a], ball, half, phase, duels, pens: [[bool], [bool]] }; side 0 = home, 1 = away.
// ball: { at: 'centre' } or { at: 'half' | 'box', att: side }. phase: 'play' | 'halftime' | 'penalties' | 'done'.
(function (root) {
  const LINES = ['gk', 'def', 'mid', 'att'];
  const PENS = 5; // kicks each before sudden death
  const DEFAULT_TUNE = { teams: [3, 6, 4], halves: [1, 2, 2], goalTarget: [0, 20, 0], modes: ['match', 'league'] };
  const clamp = (v, [lo, hi, d]) => { const n = Math.floor(Number(v)); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d; };

  function cleanSettings(o = {}, T = DEFAULT_TUNE) {
    const mode = T.modes.includes(o.mode) ? o.mode : T.modes[0];
    return { mode, teams: mode === 'match' ? 2 : clamp(o.teams ?? T.teams[2], T.teams), halves: clamp(o.halves ?? T.halves[2], T.halves),
      goalTarget: clamp(o.goalTarget ?? 0, T.goalTarget), penalties: o.penalties !== false, final: mode === 'league' && o.final === true };
  }

  // single round robin by the circle method; rounds are joined so a team does not play twice running when that can be avoided
  function fixtures(n) {
    const ids = Array.from({ length: n + (n % 2) }, (_, i) => i), half = ids.length / 2, rounds = [];
    for (let r = 0; r < ids.length - 1; r++) {
      const round = [];
      for (let i = 0; i < half; i++) {
        const a = ids[i], b = ids[ids.length - 1 - i];
        if (a < n && b < n) round.push(r % 2 ? [b, a] : [a, b]);
      }
      rounds.push(round);
      ids.splice(1, 0, ids.pop());
    }
    const out = [];
    for (const round of rounds) {
      const left = round.slice();
      while (left.length) {
        const last = out[out.length - 1] || [];
        const k = Math.max(0, left.findIndex(f => !f.some(t => last.includes(t))));
        out.push(left.splice(k, 1)[0]);
      }
    }
    return out;
  }

  function newGame(o, T = DEFAULT_TUNE) {
    const s = cleanSettings(o, T);
    return { s, fixtures: s.mode === 'match' ? [[0, 1]] : fixtures(s.teams), results: [], fi: 0, m: null, done: false, finalResult: null };
  }

  const fail = err => ({ ok: false, err });
  const isFinal = g => g.s.final && g.fi === g.fixtures.length;
  function startMatch(g) {
    if (g.m || g.done) return fail('phase');
    const final = isFinal(g);
    const [home, away] = final ? table(g).slice(0, 2).map(r => r.team) : g.fixtures[g.fi];
    g.m = { home, away, final, score: [0, 0], ball: { at: 'centre' }, half: 1, phase: 'play', duels: 0, pens: [[], []] };
    return { ok: true };
  }

  const penKicker = m => (m.pens[0].length > m.pens[1].length ? 1 : 0);

  // the duel on stage: kind, the attacking side (null at kick-off), and the line each side sends, [side 0, side 1]
  function duel(g) {
    const m = g.m;
    if (!m) return null;
    if (m.phase === 'penalties') { const k = penKicker(m); return { kind: 'penalty', att: k, lines: k ? ['gk', 'att'] : ['att', 'gk'], shooter: true }; }
    const b = m.ball;
    if (b.at === 'centre') return { kind: 'mid', att: null, lines: ['mid', 'mid'] };
    const def = b.at === 'half' ? 'def' : 'gk';
    const d = { kind: b.at === 'half' ? 'attack' : 'shot', att: b.att, lines: b.att ? [def, 'att'] : ['att', def] };
    if (d.kind === 'shot') d.shooter = true; // one attacker, nominated by the attackers, races the keeper
    return d;
  }

  // the host taps the side that answered right first, or null (nobody: another question in the same duel)
  function verdict(g, side) {
    const m = g.m;
    if (!m || (m.phase !== 'play' && m.phase !== 'penalties')) return fail('phase');
    if (side !== null && side !== 0 && side !== 1) return fail('side');
    if (m.phase === 'penalties') return penalty(m, side);
    m.duels++;
    if (side === null) return { ok: true, event: 'again' };
    const b = m.ball;
    if (b.at === 'centre') { m.ball = { at: 'half', att: side }; return { ok: true, event: 'advance', side }; }
    if (side !== b.att) { m.ball = { at: 'centre' }; return { ok: true, event: b.at === 'half' ? 'tackle' : 'save', side }; }
    if (b.at === 'half') { m.ball = { at: 'box', att: side }; return { ok: true, event: 'advance', side }; }
    m.score[side]++;
    m.ball = { at: 'centre' };
    if (g.s.goalTarget && m.score[side] >= g.s.goalTarget) { m.phase = 'done'; return { ok: true, event: 'goal', side, over: true }; }
    return { ok: true, event: 'goal', side };
  }

  function penalty(m, side) {
    m.duels++;
    if (side === null) return { ok: true, event: 'again' };
    const k = penKicker(m), scored = side === k;
    m.pens[k].push(scored);
    const decided = penDecided(m);
    if (decided) m.phase = 'done';
    return { ok: true, event: scored ? 'scored' : 'miss', side: k, decided };
  }
  function penDecided(m) {
    const [a, b] = m.pens, ga = a.filter(Boolean).length, gb = b.filter(Boolean).length;
    if (a.length < PENS || b.length < PENS) return ga + (PENS - a.length) < gb || gb + (PENS - b.length) < ga; // can't catch up
    return a.length === b.length && ga !== gb; // the first five done, then sudden death: after each pair
  }

  // the half's clock ran out (or the host ended the half): half time, or 'full' when no half is left
  function halfTime(g) {
    const m = g.m;
    if (!m || m.phase !== 'play') return fail('phase');
    if (m.half >= g.s.halves) return { ok: true, next: 'full' };
    m.phase = 'halftime';
    return { ok: true, next: 'halftime' };
  }
  function secondHalf(g) {
    const m = g.m;
    if (!m || m.phase !== 'halftime') return fail('phase');
    m.half++; m.phase = 'play'; m.ball = { at: 'centre' };
    return { ok: true };
  }
  // full time: a draw goes to penalties in a single match or a final (when on); a league match keeps its draw
  function fullTime(g) {
    const m = g.m;
    if (!m || (m.phase !== 'play' && m.phase !== 'halftime')) return fail('phase');
    const shootout = m.score[0] === m.score[1] && g.s.penalties && (g.s.mode === 'match' || m.final);
    m.phase = shootout ? 'penalties' : 'done';
    return { ok: true, next: m.phase };
  }

  // the winning side (0 or 1), or null for a draw
  function matchWinner(m) {
    if (m.score[0] !== m.score[1]) return m.score[0] > m.score[1] ? 0 : 1;
    const ga = m.pens[0].filter(Boolean).length, gb = m.pens[1].filter(Boolean).length;
    return ga === gb ? null : ga > gb ? 0 : 1;
  }

  // -> { next: 'match' | 'final' | 'over' }
  function finishMatch(g) {
    const m = g.m;
    if (!m || m.phase !== 'done') return fail('phase');
    const pens = m.pens[0].length ? m.pens.map(p => p.filter(Boolean).length) : null;
    if (m.final) g.finalResult = { a: m.home, b: m.away, ga: m.score[0], gb: m.score[1], pens, winner: matchWinner(m) };
    else { g.results.push({ a: m.home, b: m.away, ga: m.score[0], gb: m.score[1], pens }); g.fi++; }
    g.m = null;
    const next = g.fi < g.fixtures.length ? 'match' : g.s.final && !g.finalResult ? 'final' : 'over';
    if (next === 'over') g.done = true;
    return { ok: true, next };
  }

  // league table: points (3/1/0), goal difference, goals scored, head-to-head points among the tied, then team order
  function table(g) {
    const rows = Array.from({ length: g.s.teams }, (_, team) => ({ team, p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, gd: 0, pts: 0 }));
    for (const r of g.results) {
      const A = rows[r.a], B = rows[r.b];
      A.p++; B.p++; A.gf += r.ga; A.ga += r.gb; B.gf += r.gb; B.ga += r.ga;
      if (r.ga > r.gb) { A.w++; B.l++; } else if (r.ga < r.gb) { B.w++; A.l++; } else { A.d++; B.d++; }
    }
    for (const r of rows) { r.gd = r.gf - r.ga; r.pts = 3 * r.w + r.d; }
    const key = r => [r.pts, r.gd, r.gf];
    const same = (x, y) => key(x).every((v, i) => v === key(y)[i]);
    const h2h = (r, group) => g.results.reduce((s, x) => {
      if (!group.includes(x.a) || !group.includes(x.b)) return s;
      if (x.a === r.team) return s + (x.ga > x.gb ? 3 : x.ga === x.gb ? 1 : 0);
      if (x.b === r.team) return s + (x.gb > x.ga ? 3 : x.ga === x.gb ? 1 : 0);
      return s;
    }, 0);
    const out = rows.slice();
    return out.sort((x, y) => {
      for (let i = 0; i < 3; i++) if (key(x)[i] !== key(y)[i]) return key(y)[i] - key(x)[i];
      const group = rows.filter(r => same(r, x)).map(r => r.team);
      return h2h(y, group) - h2h(x, group) || x.team - y.team;
    });
  }

  // the winning team index, or null (a drawn single match without penalties, or a drawn final without them)
  function champion(g) {
    const pick = r => {
      if (r.ga !== r.gb) return r.ga > r.gb ? r.a : r.b;
      return r.pens && r.pens[0] !== r.pens[1] ? (r.pens[0] > r.pens[1] ? r.a : r.b) : null;
    };
    if (g.s.mode === 'match') return g.results[0] ? pick(g.results[0]) : null;
    if (g.finalResult) return pick(g.finalResult);
    return table(g)[0].team;
  }

  const api = { LINES, PENS, DEFAULT_TUNE, cleanSettings, fixtures, newGame, startMatch, duel, verdict, halfTime, secondHalf, fullTime,
    matchWinner, finishMatch, table, champion };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.TasdidaRules = api;
})(typeof window !== 'undefined' ? window : globalThis);
