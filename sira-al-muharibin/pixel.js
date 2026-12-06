// PROTOTYPE - NOT FOR PRODUCTION
// Question: does choosing what a right answer does (hurt a rival or protect yourself) make the room more involved than plain points?
// Date: 2026-12-05
// The pixel arena (docs/superpowers/specs/2026-12-05-sira-pixel-arena-design.md): sprites as pixel maps, palettes, where each team stands,
// the animation timelines, and the arena painter. All art is drawn here in code; nothing is traced from the original (design/originals).
// A sprite is an array of equal-length strings; '.' is transparent, every other character is a palette key. Figures face right.
// The look: gladiators in a Roman stone arena (user, Gate 2, 2026-12-05; a desert look with Arab warriors was compared and not picked).
// pixel.test.js checks the sprites, seats and timelines.
(function (root) {
  // ---- building blocks -----------------------------------------------------------------------------------------
  const W = 20, H = 24; // figure size in art pixels (the spear needs room in front)
  const blank = (w = W, h = H) => Array.from({ length: h }, () => '.'.repeat(w));
  const grid = rows => blank().map((r, y) => (rows[y] || '').padEnd(W, '.').slice(0, W));
  function put(base, over, ox = 0, oy = 0) { // a copy of base with over's opaque pixels on top
    const out = base.map(r => r.split(''));
    over.forEach((r, y) => [...r].forEach((c, x) => { if (c !== '.' && out[y + oy] && x + ox >= 0 && x + ox < out[0].length) out[y + oy][x + ox] = c; }));
    return out.map(r => r.join(''));
  }
  const at = (pts, key) => { const rows = blank().map(r => r.split('')); for (const [x, y] of pts) if (rows[y]) rows[y][x] = key; return rows.map(r => r.join('')); };
  const sink = (m, rows) => [m[0].replace(/./g, '.'), ...m.slice(0, rows - 1), ...m.slice(rows)]; // breathe: the top rows sink by one
  const lieDown = m => { // a quarter turn, then padded back to W×H so every frame shares one box (feet at the left, head right)
    const r = Array.from({ length: m[0].length }, (_, x) => m.map(row => row[x]).reverse().join(''));
    return blank().map((_, y) => { const src = r[y - (H - r.length)]; return src ? src.slice(0, W).padEnd(W, '.') : '.'.repeat(W); });
  };
  const line = (x0, y0, x1, y1) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)), p = []; for (let i = 0; i <= n; i++) p.push([Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n)]); return p; };

  // weapons and arms, shared by both looks ('a' is the arm, 's' the hand, 'b' wood, 'm' metal)
  const SPEAR_UP = put(at(line(14, 3, 14, 23), 'b'), at([[14, 0], [13, 1], [14, 1], [15, 1], [13, 2], [14, 2], [15, 2]], 'm'));
  const ARM_HOLD = put(at([[10, 11], [11, 11], [12, 12]], 'a'), at([[13, 12], [13, 13]], 's'));
  const SPEAR_BACK = put(at(line(0, 8, 15, 8), 'b'), at([[16, 7], [16, 8], [17, 8], [18, 8], [16, 9]], 'm'));
  const ARM_BACK = put(at([[9, 10], [8, 9], [8, 8]], 'a'), at([[8, 7], [9, 7]], 's'));
  const ARM_THROW = put(at(line(10, 11, 14, 11), 'a'), at([[15, 11], [15, 10]], 's'));
  const ARM_FLINCH = put(at([[10, 10], [11, 9], [11, 8]], 'a'), at([[12, 7], [12, 6]], 's'));
  const ARM_RAISE = put(at([[10, 10], [11, 9], [12, 8]], 'a'), at([[12, 7], [13, 7]], 's'));
  const SPEAR_HIGH = put(at(line(13, 3, 13, 19).filter(([, y]) => y !== 7), 'b'), at([[13, 0], [12, 1], [13, 1], [14, 1], [12, 2], [13, 2], [14, 2]], 'm'));

  // icons and effects (8-bit, hard outlines). spark is a hollow diamond and shard a chip: never a plus (house rule)
  const ICONS = {
    heart: ['.kk...kk.', 'krrk.krrk', 'krwrkrrrk', 'krrrrrrRk', '.krrrrRk.', '..krrRk..', '...kRk...', '....k....'],
    'heart-crack': ['.kk...kk.', 'krrk.krrk', 'krwrkrrrk', 'krrrkRRRk', '.krrrkRk.', '..krkRk..', '...kRk...', '....k....'], // the half past the crack goes dark: readable from the back
    'heart-empty': ['.kk...kk.', 'keek.keek', 'keeekeeek', 'keeeeeeek', '.keeeeek.', '..keeek..', '...kek...', '....k....'],
    skull: ['.kkkkkk.', 'kwwwwwwk', 'kwkwwkwk', 'kwkwwkwk', 'kwwwwwwk', '.kwkkwk.', '.kwwwwk.', '..kkkk..'],
    spark: ['..h..', '.h.h.', 'h...h', '.h.h.', '..h..'],
    'spark-gold': ['..g..', '.g.g.', 'g...g', '.g.g.', '..g..'],
    shard: ['rr.', 'rRr', '.R.'],
    spear: ['...........mm.', 'bbbbbbbbbbbmmm', '...........mm.'],
  };

  // ---- the two looks ---------------------------------------------------------------------------------------------
  // roman: crested helmet (team colour), steel, tunic in the team colour, greaves
  const ROMAN_BODY = grid([
    '.......ttt', '......tTttt', '.....kkkkkk', '....kmmmmmmk', '....kmmwmmmk', '....kmmmkkkk', '....kmmkssk', '....kmmkssk', '.....kmkkk', '......kssk',
    '.....kttttk', '....kttttttk', '....kmmmmmmk', '....ktmtmtmk', '....kttttttk', '.....ktTtTk', '.....ktTtTk', '.....kk..kk', '.....ks..sk', '.....km..mk',
    '.....km..mk', '.....km..mk', '....kmk..kmk', '....kkk..kkk']);
  const ROMAN_SHIELD = ['kkkkkk', 'kGGGGk', 'kGggGk', 'kGgwGk', 'kGggGk', 'kGtgGk', 'kGggGk', 'kGggGk', 'kGGGGk', 'kkkkkk']; // a scutum
  const ROMAN_ICON = ['kkkkkkk', 'kgggggk', 'kgwgggk', 'kgggGgk', 'kgggGgk', '.kgGgk.', '..kGk..', '...k...'];
  // a cracked shield: a black split down the middle and the far half in shadow (two tones, so the crack reads at a distance)
  const crack = m => m.map((r, y) => (y >= 1 && y <= m.length - 2 ? r.slice(0, 3) + 'k' + r.slice(4).replace(/[gw]/g, 'G') : r));
  const empty = m => m.map(r => r.replace(/[gGwt]/g, 'e')); // an empty slot: the same shield, solid grey

  function figures(body, shield, shieldAt) {
    const idle = put(put(body, SPEAR_UP), ARM_HOLD);
    return {
      'idle-0': idle,
      'idle-1': put(put(sink(body, 17), SPEAR_UP), sink(ARM_HOLD, 17)),
      wind: put(put(body, SPEAR_BACK), ARM_BACK),
      throw: put(body, ARM_THROW),
      hit: put(body, ARM_FLINCH),
      guard: put(idle, shield, shieldAt[0], shieldAt[1]),
      fall: lieDown(put(body, ARM_FLINCH)),
      win: put(put(body, SPEAR_HIGH), ARM_RAISE),
    };
  }

  const shade = (hex, k = .62) => '#' + [1, 3, 5].map(i => Math.round(parseInt(hex.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
  const BASE = { k: '#1e140d', s: '#e2a878', S: '#b57a50', m: '#b9bdc6', M: '#7c818b', w: '#f6f2e7', g: '#e2b33c', G: '#9a7218', b: '#7a4e2a', r: '#d9302d', R: '#8e1c1a', h: '#5fd36a', e: '#857a6e', B: '#2a1d14' };
  const STYLES = {
    roman: {
      sprites: Object.assign(figures(ROMAN_BODY, ROMAN_SHIELD, [11, 9]), ICONS, { shield: ROMAN_ICON, 'shield-crack': crack(ROMAN_ICON), 'shield-empty': empty(ROMAN_ICON) }),
      palette: (theme, team) => Object.assign({}, BASE, { t: team, T: shade(team), a: BASE.s }),
    },
  };

  // ---- where each team stands (unit square of the arena floor; index = team) ---------------------------------------
  function seats(n) {
    if (n === 2) return [{ x: .74, y: .5 }, { x: .26, y: .5 }];
    if (n === 3) return [{ x: .5, y: .25 }, { x: .76, y: .72 }, { x: .24, y: .72 }];
    if (n === 4) return [{ x: .76, y: .28 }, { x: .24, y: .28 }, { x: .76, y: .72 }, { x: .24, y: .72 }];
    const r = .34, a0 = n === 6 ? -60 : -90;
    return Array.from({ length: n }, (_, i) => { const a = (a0 + i * 360 / n) * Math.PI / 180; return { x: +(.5 + r * Math.cos(a)).toFixed(3), y: +(.5 + r * Math.sin(a)).toFixed(3) }; });
  }

  // the question layout's narrow column: 5-6 teams stack in two columns, each team on the same side and in the same order down it as on the ring
  // (a team on the centre line stays centred, at the top); 2-4 teams already stack, so they keep their seats
  function seatsTall(n) {
    const pts = seats(n); if (n < 5) return pts;
    const side = p => (p.x > .55 ? 1 : p.x < .45 ? -1 : 0), top = pts.some(p => !side(p)), y0 = top ? .42 : .16;
    return pts.map(p => {
      const s = side(p); if (!s) return { x: .5, y: .14 };
      const col = pts.filter(q => side(q) === s).sort((a, b) => a.y - b.y), k = col.indexOf(p);
      return { x: s > 0 ? .74 : .26, y: +(y0 + (.86 - y0) * (col.length > 1 ? k / (col.length - 1) : .5)).toFixed(3) };
    });
  }

  // ---- animation timelines: keyframes [p, frame, dx, dy, flash]; a pose holds until the next key (pixel-art steps) ------
  const T = {
    idle: [[0, 'idle-0'], [.5, 'idle-1']],
    attack: [[0, 'wind', -2], [.3, 'wind', -3], [.45, 'throw', 3], [.75, 'throw', 1], [1, 'idle-0']],
    hit: [[0, 'hit', -4, 0, true], [.12, 'hit', -4], [.24, 'hit', -3, 0, true], [.36, 'hit', -2], [.6, 'idle-0', -1], [1, 'idle-0']],
    guard: [[0, 'guard', 0, -2], [.2, 'guard'], [.85, 'guard'], [1, 'idle-0']],
    heal: [[0, 'idle-1', 0, -1], [.25, 'idle-0', 0, -2], [.5, 'idle-1', 0, -1], [.75, 'idle-0'], [1, 'idle-0']],
    ko: [[0, 'hit', -3, 0, true], [.2, 'hit', -5], [.45, 'fall'], [1, 'fall']],
    win: [[0, 'idle-0'], [.2, 'win', 0, -3], [.4, 'win'], [.6, 'win', 0, -3], [.8, 'win'], [1, 'win']],
    rise: [[0, 'fall'], [.4, 'hit', 0, -2], [.7, 'idle-0', 0, -1], [1, 'idle-0']],
  };
  function pose(anim, p, still) {
    const keys = T[anim] || T.idle;
    if (still && anim === 'idle') return { frame: 'idle-0', dx: 0, dy: 0, flash: false, alpha: 1 };
    const q = still ? 1 : Math.min(1, Math.max(0, p));
    let k = keys[0];
    for (const key of keys) if (key[0] <= q) k = key;
    if (anim === 'idle' && q >= 1) k = keys[0];
    return { frame: k[1], dx: k[2] || 0, dy: k[3] || 0, flash: !!k[4], alpha: 1 };
  }

  // ---- drawing (browser only) ----------------------------------------------------------------------------------------
  function draw(ctx, map, x, y, scale, pal, o = {}) { // o: { flip, flash }; x, y = top-left in canvas pixels
    const w = map[0].length;
    for (let j = 0; j < map.length; j++) for (let i = 0; i < w; i++) {
      const c = map[j][i]; if (c === '.') continue;
      ctx.fillStyle = o.flash && c !== 'k' ? '#ffffff' : pal[c];
      ctx.fillRect(x + (o.flip ? w - 1 - i : i) * scale, y + j * scale, scale, scale);
    }
  }
  const hash = (x, y, s = 0) => { let h = (x * 374761393 + y * 668265263 + s * 2246822519) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

  const LOOK = {
    roman: {
      light: { out: '#6d3f26', tierA: '#9a5a36', tierB: '#7e4a2d', crowd: ['#c9a27a', '#8c5a3c', '#e0c49c', '#6a4a36', '#b55a3c'], wall: '#d8c3a0', wallD: '#a18760', sand: '#e2c28e', sandD: '#cfa86f', sandL: '#ecd3a5', gate: '#3b2618', prop: '#7a4e2a' },
      dark: { out: '#1c1418', tierA: '#3a2a2a', tierB: '#2e2224', crowd: ['#5a4a48', '#463634', '#6a5a50', '#3a2c2c', '#704036'], wall: '#7a6c5c', wallD: '#544a3e', sand: '#8a7656', sandD: '#73624a', sandL: '#9c8662', gate: '#120c0a', prop: '#4a3222' },
    },
  };
  // The arena in art pixels (1 art pixel = 1 canvas pixel; the caller scales it up crisp). w×h, t = seconds (torches flicker).
  // The floor ellipse is FLOOR of the box, so seats() map to the floor by floorRect().
  const FLOOR = { x: .37, y: .34 };
  const floorRect = (w, h) => ({ x: w / 2 - w * FLOOR.x, y: h / 2 - h * FLOOR.y, w: w * FLOOR.x * 2, h: h * FLOOR.y * 2 });
  function paintArena(ctx, w, h, style, theme, t = 0) {
    const L = LOOK[style][theme], cx = w / 2, cy = h / 2, rx = w * .48, ry = h * .47, fx = w * FLOOR.x, fy = h * FLOOR.y;
    const inE = (x, y, a, b) => ((x + .5 - cx) / a) ** 2 + ((y + .5 - cy) / b) ** 2 <= 1;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let c;
      if (inE(x, y, fx, fy)) {
        const n = hash(x, y, 1);
        c = n < .06 ? L.sandD : n > .96 ? L.sandL : L.sand;
      } else if (inE(x, y, fx + 3, fy + 3)) c = (x + y) % 2 ? L.wall : L.wallD; // the low wall round the floor
      else if (inE(x, y, rx, ry)) {
        const d = Math.hypot((x - cx) / rx, (y - cy) / ry), tier = Math.floor(d * 16);
        c = tier % 2 ? L.tierA : L.tierB;
        if (hash(x, y, 2) < .34 && (x + tier) % 2 === 0) c = L.crowd[Math.floor(hash(x, y, 3) * L.crowd.length)];
      } else c = L.out;
      ctx.fillStyle = c; ctx.fillRect(x, y, 1, 1);
    }
    const gate = (gx, gy, gw, gh) => { const x0 = Math.round(gx - gw / 2), y0 = Math.round(gy - gh / 2); ctx.fillStyle = L.gate; ctx.fillRect(x0, y0, gw, gh); ctx.fillStyle = L.wallD; for (let i = 1; i < gw; i += 3) ctx.fillRect(x0 + i, y0, 1, gh); };
    const gy = (ry + fy) / 2, gx = (rx + fx) / 2;
    gate(cx, cy - gy, 14, 9); gate(cx, cy + gy, 14, 9); gate(cx - gx, cy, 9, 14); gate(cx + gx, cy, 9, 14);
    // props in a row across the middle of the floor, clear of every seat layout: wooden barricades
    for (const [px, py] of [[.38, .5], [.5, .5], [.62, .5]]) {
      const x0 = Math.round(cx + (px - .5) * fx * 2), y0 = Math.round(cy + (py - .5) * fy * 2);
      ctx.fillStyle = L.prop; ctx.fillRect(x0 - 4, y0, 9, 2); ctx.fillRect(x0 - 3, y0 - 2, 1, 6); ctx.fillRect(x0 + 3, y0 - 2, 1, 6);
    }
    if (theme === 'dark') { // torches beside each gate, flickering
      const f = [[cx - 10, cy - gy], [cx + 10, cy - gy], [cx - 10, cy + gy], [cx + 10, cy + gy], [cx - gx, cy - 10], [cx - gx, cy + 10], [cx + gx, cy - 10], [cx + gx, cy + 10]];
      f.forEach(([x, y], i) => { x = Math.round(x); y = Math.round(y); const fl = Math.sin(t * 9 + i * 1.7) > 0; ctx.fillStyle = 'rgba(255,170,70,.22)'; ctx.fillRect(x - 3, y - 3, 7, 7); ctx.fillStyle = '#ffb347'; ctx.fillRect(x, y - 1, 1, fl ? 2 : 1); ctx.fillStyle = '#fff1a8'; ctx.fillRect(x, y, 1, 1); });
    }
  }

  const api = { STYLES, seats, seatsTall, pose, draw, paintArena, floorRect, shade, W, H };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.PX = api;
})(typeof window !== 'undefined' ? window : this);
