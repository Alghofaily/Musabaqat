// PROTOTYPE - NOT FOR PRODUCTION
// Question: does a board where every cell is a route (block the rival, or build your own chain) make a two-team quiz more tense than plain points?
// Date: 2026-12-01
// The rules of Khaliyat al-Huroof (design/originals/huroof.md, prototypes/khaliyat-al-huroof/brief.md). Pure functions,
// no DOM: index.html draws and asks, this decides. Works in the browser (window.KhaliyaRules) and in Node (rules.test.js).
// Board: size x size hexagons (pointy top) in rows; odd rows sit half a cell to the left, as the original board.
// index = row * size + col. Cells: 0 open, 1 orange (team 1: links the left and right sides), 2 blue (team 2: top and bottom).
(function (root) {
  'use strict';
  const LETTERS = [...'أبتثجحخدذرزسشصضطظعغفقكلمنهوي'];   // the original's 28 files, in order
  const SIZES = [4, 5, 6], ROUNDS = [0, 1, 3, 5];         // rounds 0: no limit
  const NAMES = ['البرتقالي', 'الأزرق'];

  /** A typed letter -> one of LETTERS, or null. Tatweel and spaces dropped; ا إ آ are أ; هـ is ه. */
  function normLetter(s) {
    const t = String(s || '').replace(/[\sـ]/g, '').replace(/^[اإآ]$/, 'أ');
    return LETTERS.includes(t) ? t : null;
  }

  /** How a letter is drawn on screen: ه alone looks like the digit ٥, so it shows as هـ (user, 2026-12-01). Data keeps ه. */
  const showLetter = l => (l === 'ه' ? 'هـ' : l);

  /** The setup screen's values, kept to the allowed ones (anything else falls back to the default). */
  function cleanSettings(o) {
    o = o || {};
    const at = Number(o.answerTime);
    const names = Array.isArray(o.names) ? o.names : [];
    return {
      size: SIZES.includes(Number(o.size)) ? Number(o.size) : 5,
      rounds: ROUNDS.includes(Number(o.rounds)) ? Number(o.rounds) : 3,
      answerTime: at >= 5 && at <= 180 ? Math.round(at) : 30, // the standard 5–180 s; an old 0 («بلا مؤقت») or junk is the default
      names: NAMES.map((d, i) => (String(names[i] || '').trim().slice(0, 20) || d)),
    };
  }

  /** The cells touching cell i. Odd rows are shifted left, so their up/down neighbours are columns c-1 and c; even rows c and c+1. */
  function neighbours(size, i) {
    const r = Math.floor(i / size), c = i % size, d = r % 2 ? -1 : 0, out = [];
    for (const [rr, cc] of [[r, c - 1], [r, c + 1], [r - 1, c + d], [r - 1, c + d + 1], [r + 1, c + d], [r + 1, c + d + 1]])
      if (rr >= 0 && rr < size && cc >= 0 && cc < size) out.push(rr * size + cc);
    return out;
  }

  // the shortest chain of `team` cells from one of its sides to the other (breadth-first), or null
  function chain(size, cells, team) {
    const startSide = i => (team === 1 ? i % size === 0 : i < size);
    const endSide = i => (team === 1 ? i % size === size - 1 : i >= size * (size - 1));
    const prev = new Map(), queue = [];
    cells.forEach((v, i) => { if (v === team && startSide(i)) { prev.set(i, -1); queue.push(i); } });
    for (let k = 0; k < queue.length; k++) {
      const i = queue[k];
      if (endSide(i)) { const path = []; for (let j = i; j !== -1; j = prev.get(j)) path.unshift(j); return path; }
      for (const j of neighbours(size, i)) if (cells[j] === team && !prev.has(j)) { prev.set(j, i); queue.push(j); }
    }
    return null;
  }

  /** { team, path } when a team links its two sides, else null. (A full board always has exactly one: rules.test.js.) */
  function winner(size, cells) {
    for (const team of [1, 2]) { const path = chain(size, cells, team); if (path) return { team, path }; }
    return null;
  }

  function shuffled(a, rng) {
    a = a.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }

  /** The letters of a new board: no repeats while they fit (4x4, 5x5); at 6x6 all 28 plus 8 others once more. */
  function drawLetters(size, rng) {
    const n = size * size;
    const pick = n <= LETTERS.length ? shuffled(LETTERS, rng).slice(0, n) : LETTERS.concat(shuffled(LETTERS, rng).slice(0, n - LETTERS.length));
    return shuffled(pick, rng);
  }

  /** A new round: fresh letters, an empty board, `firstPick` (1 or 2) chooses the first letter. */
  function newRound(size, rng, firstPick) {
    return { size, letters: drawLetters(size, rng), cells: Array(size * size).fill(0), picker: firstPick, winner: null };
  }

  /** The host's verdict on cell i: team 1 or 2 takes it (and picks next), 0 (لا أحد) leaves it open. */
  function verdict(g, i, team) {
    if (g.winner || !(i >= 0 && i < g.cells.length) || ![0, 1, 2].includes(team)) return { ok: false };
    if (team === 0) return { ok: true };
    if (g.cells[i] !== 0) return { ok: false };
    g.cells[i] = team; g.picker = team; g.winner = winner(g.size, g.cells);
    return { ok: true };
  }

  /** The host's override: set any cell to 0, 1 or 2 (also after a win); the win is checked again. */
  function setCell(g, i, v) {
    if (!(i >= 0 && i < g.cells.length) || ![0, 1, 2].includes(v)) return { ok: false };
    g.cells[i] = v; g.winner = winner(g.size, g.cells);
    return { ok: true };
  }

  const firstPicker = roundIndex => (roundIndex % 2 ? 2 : 1);

  function randomOpenCell(cells, rng) {
    const open = cells.map((v, i) => (v ? -1 : i)).filter(i => i >= 0);
    return open.length ? open[Math.floor(rng() * open.length)] : -1;
  }

  /** wins = [orange, blue]. Best of N ends when a team has a majority (it can't be caught) or all N are played; 0 never. */
  function matchOver(wins, rounds) {
    if (!rounds) return false;
    return Math.max(wins[0], wins[1]) > rounds / 2 || wins[0] + wins[1] >= rounds;
  }

  const matchResult = wins => (wins[0] > wins[1] ? 1 : wins[1] > wins[0] ? 2 : 0);

  /** «أربعة خيارات» for bank row bi ([letter, question, answer]): the answer plus three other answers, same letter first
      (so the wrong ones are just as plausible), then any letter when the letter runs short. Distinct after trimming. */
  function choicesFor(bank, bi, rng) {
    const right = String(bank[bi][2]).trim(), seen = new Set([right]), pick = [];
    const shuffled = rows => { const a = rows.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const take = rows => { for (const r of shuffled(rows)) { const x = String(r[2]).trim(); if (pick.length < 3 && x && !seen.has(x)) { seen.add(x); pick.push(x); } } };
    take(bank.filter((r, j) => j !== bi && r[0] === bank[bi][0]));
    if (pick.length < 3) take(bank.filter(r => r[0] !== bank[bi][0]));
    const k = Math.floor(rng() * (pick.length + 1)), choices = pick.slice(0, k).concat([right], pick.slice(k));
    return { choices, right: k };
  }

  const api = { LETTERS, SIZES, ROUNDS, normLetter, showLetter, cleanSettings, neighbours, winner, drawLetters, newRound, verdict, setCell,
    firstPicker, randomOpenCell, matchOver, matchResult, choicesFor };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.KhaliyaRules = api;
})(typeof window !== 'undefined' ? window : globalThis);
