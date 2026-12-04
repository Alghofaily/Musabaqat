// PROTOTYPE - NOT FOR PRODUCTION
// Question: does a board where a right answer means shoving someone off a cliff make a group quiz louder and more tactical than plain points?
// Date: 2026-12-03
// The rules of Tadafu' (design/originals/ala-al-hafa.md, measured from the original; brief.md for the quiz flow and 6 groups).
// No drawing, no clock, no UI text, no randomness. Failures return { ok: false, err: code } and leave the game untouched.
// Board: axial hex cells "q,r"; ring = hex distance from the centre; a cell is playable when hole < ring <= zone.
// A game `g` is plain JSON: { s: settings, side, hole, zone, zoneMin, zoneLeft, perTeam, board: {cell: team}, spec: {cell: kind},
//   teams: [{ left, outs }], turn, active, movesLeft, roundsDone, questions }. rules.test.js checks all of it.
(function (root) {
  const DIRS = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]];
  const SPECIALS = ['heavy', 'bomb', 'shield', 'king'];
  const KING_POINTS = 3;
  // the original's suggested setups (2-4), plus 6 groups (brief)
  const SUGGESTED = {
    2: { side: 5, perTeam: 14, target: 6, hole: -1, zone: false },
    3: { side: 5, perTeam: 9, target: 4, hole: -1, zone: false },
    4: { side: 7, perTeam: 9, target: 5, hole: 0, zone: true },
    6: { side: 7, perTeam: 6, target: 4, hole: 0, zone: true },
  };
  const DEFAULT_TUNE = { // [min, max, default], or a list of allowed values
    teams: [2, 3, 4, 6], sides: [5, 7, 9], holes: [-1, 0, 1, 2], // hole: the ring it reaches (-1 none, 0: 1 cell, 1: 7 cells, 2: 19 cells)
    perTeam: [1, 40, 9], target: [1, 50, 5], turnMoves: [1, 4, 2], maxSel: [2, 4, 3],
    heavy: [0, 3, 1], bomb: [0, 3, 0], shield: [0, 3, 1], king: [0, 1, 1],
    zoneFirst: [1, 40, 8], zoneEvery: [1, 40, 6], zoneWarn: [0, 10, 2], zoneRings: [1, 6, 3],
    turnModes: ['turns', 'fastest'], ends: ['target', 'manual', 'timed', 'rounds'], rounds: [1, 99, 10], minutes: [1, 180, 15],
  };
  const DEFAULT_TEAMS = 4;
  const key = (q, r) => q + ',' + r;
  const parse = k => k.split(',').map(Number);
  const ring = (q, r) => Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r));
  const onBoard = (side, q, r) => ring(q, r) <= side - 1;
  const clamp = (v, [lo, hi, d]) => { const n = Math.floor(Number(v)); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d; };
  const pick = (v, list) => (list.includes(v) ? v : list[0]);
  const within = (v, list, d) => (list.includes(Number(v)) ? Number(v) : d);

  // 5 (not symmetric) falls back to 4, the original's default
  const teamCount = n => within(n, DEFAULT_TUNE.teams, DEFAULT_TEAMS);
  function suggested(teams) { return Object.assign({}, SUGGESTED[teamCount(teams)]); }

  // missing values come from the suggested row for the group count, then from the tune
  function cleanSettings(o = {}, T = DEFAULT_TUNE) {
    const teams = within(o.teams, T.teams, DEFAULT_TEAMS), sug = SUGGESTED[teams], src = Object.assign({}, sug);
    for (const k in o) if (o[k] !== undefined) src[k] = o[k];
    const s = { teams, side: within(src.side, T.sides, sug.side), hole: within(src.hole, T.holes, -1), zone: !!src.zone,
      turnMode: pick(src.turnMode, T.turnModes), end: pick(src.end, T.ends) };
    for (const k of ['perTeam', 'target', 'turnMoves', 'maxSel', 'heavy', 'bomb', 'shield', 'king', 'zoneFirst', 'zoneEvery', 'zoneWarn', 'zoneRings', 'rounds', 'minutes']) s[k] = clamp(src[k], T[k]);
    return s;
  }

  function cells(side) {
    const n = side - 1, out = [];
    for (let r = -n; r <= n; r++) for (let q = -n; q <= n; q++) if (onBoard(side, q, r)) out.push([q, r]);
    return out;
  }
  const playable = (g, q, r) => onBoard(g.side, q, r) && ring(q, r) > g.hole && ring(q, r) <= g.zone;

  // ---- start layout (the original's startPositions): group 0's cells near its edge, then mapped onto the others by symmetry
  const edgeDist = (s, q, r, i) => { const z = -q - r; return [r + s, s - q, z + s, s - r, q + s, s - z][i]; };
  const rot1 = ([q, r]) => { const z = -q - r; return [-r, -z]; };
  const rot = (c, k) => { for (let i = 0; i < ((k % 6) + 6) % 6; i++) c = rot1(c); return c; };
  const mirror = ([q, r]) => [-r, -q];
  function symmetry(n) {
    if (n === 2) return { edges: [0, 3], maps: [c => c, c => rot(c, 3)] };
    if (n === 3) return { edges: [0, 2, 4], maps: [c => c, c => rot(c, 2), c => rot(c, 4)] };
    if (n === 4) return { edges: [0, 1, 3, 4], maps: [c => c, mirror, c => rot(c, 3), c => rot(mirror(c), 3)] };
    return { edges: [0, 1, 2, 3, 4, 5], maps: [0, 1, 2, 3, 4, 5].map(k => c => rot(c, k)) };
  }
  function candidatesPass(n, side, pass, hole, skipOuter) {
    const s = side - 1, { edges } = symmetry(n);
    const margin = pass === 0 ? 2 : 1, reach = pass === 0 ? s - 2 : pass === 1 ? s - 1 : 2 * s, out = [];
    for (const [q, r] of cells(side)) {
      const d = edgeDist(s, q, r, 0);
      if (d > reach) continue;
      const g = ring(q, r);
      if ((hole >= 0 && g <= hole + 1) || g > s - skipOuter || edges.slice(1).some(m => d + margin > edgeDist(s, q, r, m))) continue;
      out.push({ c: [q, r], d, off: q - (-q - r) });
    }
    out.sort((a, b) => a.d - b.d || Math.abs(a.off) - Math.abs(b.off) || a.off - b.off);
    return out.map(x => x.c);
  }
  function candidates(n, side, hole, skipOuter) {
    const seen = new Set(), out = [];
    for (let pass = 0; pass < 3; pass++) for (const c of candidatesPass(n, side, pass, hole, skipOuter)) {
      const k = key(c[0], c[1]);
      if (!seen.has(k)) { seen.add(k); out.push(c); }
    }
    return out;
  }
  // the original's special placement: king at the back middle, heavies and bombs at the front, shields on the flanks
  function placeSpecials(cs, want) {
    const out = {};
    if (!cs.length) return out;
    const xy = c => [c[0] + c[1] / 2, (c[1] * Math.sqrt(3)) / 2];
    const p = cs.map(xy), mx = p.reduce((a, v) => a + v[0], 0) / p.length, my = p.reduce((a, v) => a + v[1], 0) / p.length;
    const len = Math.hypot(mx, my), ux = len > 1e-6 ? mx / len : 1, uy = len > 1e-6 ? my / len : 0;
    const depth = p.map(v => (v[0] - mx) * ux + (v[1] - my) * uy), across = p.map(v => -(v[0] - mx) * uy + (v[1] - my) * ux);
    const hexd = (a, b) => { const x = a[0] - b[0], y = a[1] - b[1]; return (Math.abs(x) + Math.abs(y) + Math.abs(x + y)) / 2; };
    const used = [];
    const best = score => {
      for (const sep of [3, 2, 1]) {
        let at = -1, lo = Infinity;
        cs.forEach((c, i) => {
          if (out[i] || used.some(u => hexd(cs[u], c) < sep)) return;
          const v = score(i);
          if (v < lo - 1e-9) { lo = v; at = i; }
        });
        if (at >= 0) return at;
      }
      return -1;
    };
    const set = (i, kind) => { if (i >= 0) { out[i] = kind; used.push(i); } };
    const wide = Math.max(1, ...across.map(Math.abs));
    if ((want.king || 0) > 0) set(best(i => Math.abs(across[i]) * 2 + Math.abs(depth[i] - 0.9)), 'king');
    const front = [];
    for (let i = 0; i < Math.max(want.heavy || 0, want.bomb || 0); i++) {
      if (i < (want.heavy || 0)) front.push('heavy');
      if (i < (want.bomb || 0)) front.push('bomb');
    }
    front.forEach((kind, i) => { const x = i === 0 ? 0 : (i % 2 ? 1 : -1) * wide * 0.6; set(best(j => depth[j] * 3 + Math.abs(across[j] - x)), kind); });
    for (let i = 0; i < (want.shield || 0); i++) { const sgn = i % 2 ? -1 : 1; set(best(j => -sgn * across[j] * 2 + Math.abs(depth[j]) * 0.5), 'shield'); }
    return out;
  }
  function startLayout(s) {
    const cand = candidates(s.teams, s.side, s.hole, s.zone ? 1 : 0);
    const count = Math.max(Math.min(s.perTeam, cand.length), Math.min(1, cand.length));
    const mine = cand.slice(0, count), kinds = placeSpecials(mine, s), { maps } = symmetry(s.teams);
    const board = {}, spec = {};
    for (let t = 0; t < s.teams; t++) mine.forEach((c, i) => {
      const [q, r] = maps[t](c), k = key(q, r);
      board[k] = t;
      if (kinds[i]) spec[k] = kinds[i];
    });
    return { board, spec, count };
  }

  const zoneMinOf = s => Math.min(s.side - 1, Math.max(s.hole + 1, s.hole + s.zoneRings));

  function newGame(o, T = DEFAULT_TUNE) {
    const s = cleanSettings(o, T), lay = startLayout(s), zoneMin = zoneMinOf(s);
    const zoneOn = s.zone && zoneMin < s.side - 1;
    return { s, side: s.side, hole: s.hole, zone: s.side - 1, zoneMin, zoneLeft: zoneOn ? s.zoneFirst : null, perTeam: lay.count,
      board: lay.board, spec: lay.spec, teams: Array.from({ length: s.teams }, () => ({ left: lay.count, outs: 0 })),
      turn: 0, active: null, movesLeft: 0, roundsDone: 0, questions: 0 };
  }
  // the marbles left per group, from the board (after a test edits it)
  function recount(g) { g.teams.forEach((t, i) => { t.left = Object.values(g.board).filter(v => v === i).length; }); }

  const fail = err => ({ ok: false, err });
  const valid = (g, t) => Number.isInteger(t) && t >= 0 && t < g.teams.length;
  const weight = (g, k) => (g.spec[k] === 'heavy' ? 2 : 1);

  // the selection as a line: its cells sorted along the axis, or null
  function lineOf(sel) {
    if (sel.length === 1) return { cells: sel.slice(), axis: -1 };
    const p = sel.map(parse);
    for (let a = 0; a < 3; a++) {
      const [dq, dr] = DIRS[a], along = c => c[0] * dq + c[1] * dr;
      const o = p.slice().sort((x, y) => along(x) - along(y) || x[0] - y[0] || x[1] - y[1]);
      if (o.every((c, i) => !i || (c[0] - o[i - 1][0] === dq && c[1] - o[i - 1][1] === dr))) return { cells: o.map(c => key(c[0], c[1])), axis: a };
    }
    return null;
  }
  function validSelection(g, team, sel) {
    return Array.isArray(sel) && sel.length > 0 && sel.length <= g.s.maxSel && new Set(sel).size === sel.length && sel.every(k => g.board[k] === team) && !!lineOf(sel);
  }

  // one move of `team`'s selected line in direction `dir` (the original's analyzeMove)
  function analyze(g, team, sel, dir) {
    if (!validSelection(g, team, sel)) return fail('selection');
    if (!(dir >= 0 && dir < 6)) return fail('dir');
    const line = lineOf(sel), [dq, dr] = DIRS[dir];
    const inline = sel.length === 1 || line.axis === dir || line.axis === (dir + 3) % 6;
    const res = (kind, pushed = [], ejected = null) => ({ ok: true, team, sel: line.cells, dir, kind, pushed, ejected });
    const offWhy = (q, r) => (onBoard(g.side, q, r) && ring(q, r) <= g.hole ? 'ownHole' : 'ownOff');
    if (!inline) {
      for (const k of line.cells) {
        const [q, r] = parse(k), q2 = q + dq, r2 = r + dr;
        if (!playable(g, q2, r2)) return fail(offWhy(q2, r2));
        if (g.board[key(q2, r2)] !== undefined) return fail('occupied');
      }
      return res('side');
    }
    const set = new Set(line.cells);
    const [hq, hr] = parse(line.cells.find(k => { const [q, r] = parse(k); return !set.has(key(q + dq, r + dr)); })); // the head of the line
    let q = hq + dq, r = hr + dr;
    if (!playable(g, q, r)) return fail(offWhy(q, r));
    const first = g.board[key(q, r)];
    if (first === undefined) return res('move');
    if (first === team) return fail('ownAhead');
    const run = [];
    while (playable(g, q, r) && g.board[key(q, r)] !== undefined && g.board[key(q, r)] !== team) { run.push(key(q, r)); q += dq; r += dr; }
    const mine = line.cells.reduce((a, k) => a + weight(g, k), 0), theirs = run.reduce((a, k) => a + weight(g, k), 0);
    if (theirs >= mine) return fail(mine === 1 ? 'single' : theirs > run.length ? 'heavy' : 'weak');
    if (!playable(g, q, r)) {
      const last = run[run.length - 1];
      return res('push', run, { cell: last, team: g.board[last], into: onBoard(g.side, q, r) && ring(q, r) <= g.hole ? 'hole' : 'edge' });
    }
    if (g.board[key(q, r)] === team) return fail('ownBehind');
    return res('push', run);
  }

  // every selection of `team` (single marbles and lines up to maxSel along the three axes)
  function selections(g, team) {
    const out = [];
    for (const k in g.board) {
      if (g.board[k] !== team) continue;
      out.push([k]);
      const [q, r] = parse(k);
      for (let a = 0; a < 3; a++) {
        const [dq, dr] = DIRS[a], line = [k];
        for (let i = 1; i < g.s.maxSel; i++) {
          const n = key(q + dq * i, r + dr * i);
          if (g.board[n] !== team) break;
          line.push(n); out.push(line.slice());
        }
      }
    }
    return out;
  }
  function legal(g, team) {
    const out = [];
    for (const sel of selections(g, team)) for (let d = 0; d < 6; d++) { const m = analyze(g, team, sel, d); if (m.ok) out.push(m); }
    return out;
  }
  function canMove(g, team) {
    if (g.teams[team].left <= 0) return false;
    for (const sel of selections(g, team)) for (let d = 0; d < 6; d++) if (analyze(g, team, sel, d).ok) return true;
    return false;
  }
  const directions = (g, team, sel) => [0, 1, 2, 3, 4, 5].map(d => analyze(g, team, sel, d)).filter(m => m.ok);

  const neighbours = k => { const [q, r] = parse(k); return DIRS.map(([dq, dr]) => key(q + dq, r + dr)); };
  const points = (g, k) => (g.spec[k] === 'king' ? KING_POINTS : 1);

  // apply an analysed move; -> { fell: [{cell, team, into, by, kind, points}], shield: cell|null, blast: {...}|null }
  function apply(g, m) {
    const fell = [], e = m.ejected, kind = e ? g.spec[e.cell] : null;
    if (e && kind === 'shield') { delete g.spec[e.cell]; return { fell, shield: e.cell, blast: null }; }
    const [dq, dr] = DIRS[m.dir], moving = m.sel.concat(m.pushed);
    const teams = moving.map(k => g.board[k]), kinds = moving.map(k => g.spec[k]);
    if (e) fell.push({ cell: e.cell, team: e.team, into: e.into, by: m.team, kind: kind || null, points: points(g, e.cell) });
    for (const k of moving) { delete g.board[k]; delete g.spec[k]; }
    moving.forEach((k, i) => {
      if (e && k === e.cell) return;
      const [q, r] = parse(k), n = key(q + dq, r + dr);
      g.board[n] = teams[i];
      if (kinds[i]) g.spec[n] = kinds[i];
    });
    let blast = null;
    if (e) {
      g.teams[e.team].left--;
      g.teams[m.team].outs += fell[0].points;
      if (kind === 'bomb') {
        const owner = e.team;
        blast = { center: e.cell, owner, removed: [], shields: [], points: 0 };
        for (const k of [e.cell, ...neighbours(e.cell)]) {
          const t = g.board[k];
          if (t === undefined || t === owner) continue;
          if (g.spec[k] === 'shield') { delete g.spec[k]; blast.shields.push(k); continue; }
          const p = points(g, k);
          blast.removed.push({ cell: k, team: t, kind: g.spec[k] || null, points: p });
          delete g.board[k]; delete g.spec[k];
          g.teams[t].left--; g.teams[owner].outs += p; blast.points += p;
        }
      }
    }
    return { fell, shield: null, blast };
  }

  // ---- the quiz flow
  const alive = g => g.teams.map((t, i) => i).filter(i => g.teams[i].left > 0);

  // move the turn to the next group with marbles; a wrap past the end of the rotation (any question in fastest mode) is a finished round
  function advance(g) {
    if (g.s.turnMode === 'fastest') { g.roundsDone++; return; }
    const n = g.teams.length;
    for (let k = 1; k <= n; k++) {
      const i = (g.turn + k) % n;
      if (i === 0) g.roundsDone++;
      if (g.teams[i].left > 0) { g.turn = i; return; }
    }
  }
  // a question was asked: count it toward the zone
  function question(g) {
    g.questions++;
    if (g.zoneLeft !== null && g.zone > g.zoneMin) g.zoneLeft = Math.max(0, g.zoneLeft - 1);
    return { ok: true, due: g.zoneLeft === 0 };
  }
  const outside = g => Object.keys(g.board).filter(k => { const [q, r] = parse(k); return ring(q, r) > g.zone - 1; });
  // the marbles the next shrink would take (shown while the warning runs)
  function threatened(g) {
    if (g.zoneLeft === null || g.zone <= g.zoneMin || g.zoneLeft > g.s.zoneWarn) return [];
    return outside(g);
  }
  function shrink(g) {
    if (g.zoneLeft === null || g.zone <= g.zoneMin) return null;
    const removed = outside(g).map(k => ({ cell: k, team: g.board[k] }));
    g.zone--;
    for (const x of removed) { delete g.board[x.cell]; delete g.spec[x.cell]; g.teams[x.team].left--; }
    g.zoneLeft = g.zone > g.zoneMin ? g.s.zoneEvery : null;
    return { zone: g.zone, removed };
  }

  // a right answer: the group (on turn, or named by the host in fastest mode) gets its moves; stuck: no legal move, so none
  function grant(g, team) {
    if (!valid(g, team)) return fail('team');
    if (g.teams[team].left <= 0) return fail('out');
    if (g.s.turnMode === 'turns' && team !== g.turn) return fail('turn');
    g.active = team;
    const stuck = !canMove(g, team);
    g.movesLeft = stuck ? 0 : g.s.turnMoves;
    return { ok: true, stuck };
  }
  function move(g, team, sel, dir) {
    if (g.active !== team) return fail('notActive');
    if (g.movesLeft <= 0) return fail('noMoves');
    const m = analyze(g, team, sel, dir);
    if (!m.ok) return m;
    const r = apply(g, m);
    g.movesLeft--;
    if (g.movesLeft > 0 && !canMove(g, team)) g.movesLeft = 0;
    return Object.assign({ ok: true, move: m }, r);
  }
  // the active group is done (or a wrong answer): a due zone closes now, then the turn passes
  function endTurn(g) {
    g.active = null; g.movesLeft = 0;
    const sh = g.zoneLeft === 0 ? shrink(g) : null;
    advance(g);
    return { ok: true, shrink: sh };
  }
  const wrong = g => endTurn(g);

  function ranking(g) {
    const rows = g.teams.map((t, team) => ({ team, t })).sort((a, b) => b.t.outs - a.t.outs || b.t.left - a.t.left || a.team - b.team);
    rows.forEach((r, k) => { r.place = k && rows[k - 1].t.outs === r.t.outs && rows[k - 1].t.left === r.t.left ? rows[k - 1].place : k + 1; });
    return rows.map(({ team, place }) => ({ team, place }));
  }
  const winners = g => ranking(g).filter(r => r.place === 1).map(r => r.team);

  // timeUp comes from the UI clock; the manual end is the host's button
  function over(g, timeUp) {
    const live = alive(g);
    if (g.s.end === 'target') {
      const hit = g.teams.map((t, i) => i).filter(i => g.teams[i].outs >= g.s.target);
      if (hit.length) {
        const mover = g.active !== null && hit.includes(g.active) ? g.active : hit.sort((a, b) => g.teams[b].outs - g.teams[a].outs)[0];
        return { over: true, reason: 'target', winners: [mover] };
      }
    }
    if (live.length === 1) return { over: true, reason: 'last', winners: live };
    if (live.length === 0) return { over: true, reason: 'zone', winners: winners(g) };
    if (!live.some(t => canMove(g, t))) return { over: true, reason: 'stuck', winners: winners(g) };
    // one marble never pushes: with no group above one marble and the edge done crumbling, nothing can change any more
    if (g.zoneLeft === null && live.every(t => g.teams[t].left <= 1)) return { over: true, reason: 'stuck', winners: winners(g) };
    if (g.s.end === 'rounds' && g.roundsDone >= g.s.rounds) return { over: true, reason: 'rounds', winners: winners(g) };
    if (g.s.end === 'timed' && timeUp) return { over: true, reason: 'time', winners: winners(g) };
    return { over: false, reason: null };
  }

  function specialCounts(g, team) {
    const c = { heavy: 0, bomb: 0, shield: 0, king: 0 };
    for (const k in g.spec) if (g.board[k] === team) c[g.spec[k]]++;
    return c;
  }

  const api = { DIRS, SPECIALS, KING_POINTS, SUGGESTED, DEFAULT_TUNE, key, parse, ring, cells, playable, suggested, cleanSettings, newGame, recount,
    lineOf, validSelection, analyze, legal, directions, canMove, question, threatened, grant, move, endTurn, wrong, ranking, winners, over, specialCounts };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.TadafuRules = api;
})(typeof window !== 'undefined' ? window : globalThis);
