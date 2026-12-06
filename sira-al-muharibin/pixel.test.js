// PROTOTYPE - NOT FOR PRODUCTION
// Checks pixel.js: sprites are clean rectangles of palette keys, seats sit apart inside the arena, every timeline ends at rest
// and names frames that exist, reduced motion shows the end at once, and no effect sprite is a plus or cross (house rule).
// Run: node --test prototypes/sira-al-muharibin/pixel.test.js
const test = require('node:test');
const assert = require('node:assert');
const PX = require('./pixel.js');

const ANIMS = ['idle', 'attack', 'hit', 'guard', 'heal', 'ko', 'win', 'rise'];
const REST = { frame: 'idle-0', dx: 0, dy: 0, flash: false, alpha: 1 };
const FRAMES = ['idle-0', 'idle-1', 'wind', 'throw', 'hit', 'guard', 'fall', 'win', 'spear', 'heart', 'heart-crack', 'heart-empty', 'shield', 'shield-crack', 'skull', 'spark', 'shard'];

for (const [name, st] of Object.entries(PX.STYLES)) {
  test(`${name}: every sprite is a rectangle of palette keys`, () => {
    for (const theme of ['light', 'dark']) {
      const pal = st.palette(theme, '#c0392b');
      for (const [n, m] of Object.entries(st.sprites)) {
        assert.ok(m.length > 0, n);
        for (const row of m) assert.strictEqual(row.length, m[0].length, `${n} row width`);
        for (const c of m.join('')) assert.ok(c === '.' || c in pal, `${n}: key ${c} has no colour`);
      }
    }
  });
  test(`${name}: has every frame the game draws`, () => { for (const f of FRAMES) assert.ok(f in st.sprites, f); });
  test(`${name}: no plus shape in the effect sprites`, () => {
    const plus = m => {
      const f = []; m.forEach((r, y) => [...r].forEach((c, x) => c !== '.' && f.push([x, y])));
      const cx = (m[0].length - 1) / 2, cy = (m.length - 1) / 2;
      return f.length >= 5 && f.every(([x, y]) => x === cx || y === cy);
    };
    assert.strictEqual(plus(st.sprites.spark), false);
    assert.strictEqual(plus(st.sprites.shard), false);
  });
}

test('seats: n seats inside the arena and apart; 4 sit in the corners', () => {
  for (let n = 2; n <= 6; n++) {
    const s = PX.seats(n);
    assert.strictEqual(s.length, n);
    for (const p of s) assert.ok(p.x >= .1 && p.x <= .9 && p.y >= .1 && p.y <= .9, JSON.stringify(p));
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) assert.ok(Math.hypot(s[i].x - s[j].x, s[i].y - s[j].y) >= .3, `n=${n} ${i}-${j}`);
  }
  assert.ok(PX.seats(4).every(p => (p.x < .35 || p.x > .65) && (p.y < .35 || p.y > .65)));
});

test('timelines end at rest; ko lies down; win raises the weapon', () => {
  for (const a of ['idle', 'attack', 'hit', 'guard', 'heal', 'rise']) assert.deepStrictEqual(PX.pose(a, 1), REST, a);
  assert.strictEqual(PX.pose('ko', 1).frame, 'fall');
  assert.strictEqual(PX.pose('win', 1).frame, 'win');
});

test('every frame a timeline names exists in both looks', () => {
  for (const a of ANIMS) for (let p = 0; p <= 1.0001; p += .05)
    for (const st of Object.values(PX.STYLES)) assert.ok(PX.pose(a, p).frame in st.sprites, `${a}@${p.toFixed(2)}`);
});

test('reduced motion: the end state at once', () => {
  for (const a of ANIMS.filter(a => a !== 'idle')) assert.deepStrictEqual(PX.pose(a, .3, true), PX.pose(a, 1), a);
  assert.deepStrictEqual(PX.pose('idle', .5, true), REST);
});

test('narrow column: every team keeps its side and its order down that side', () => {
  const side = p => (p.x > .55 ? 1 : p.x < .45 ? -1 : 0);
  for (let n = 2; n <= 6; n++) {
    const wide = PX.seats(n), tall = PX.seatsTall(n);
    assert.strictEqual(tall.length, n);
    for (let i = 0; i < n; i++) {
      assert.strictEqual(side(tall[i]), side(wide[i]), `n=${n} team ${i} side`);
      assert.ok(tall[i].x >= .1 && tall[i].x <= .9 && tall[i].y >= .1 && tall[i].y <= .9, `n=${n} team ${i} inside`);
      for (let j = 0; j < n; j++) if (i !== j && side(wide[i]) === side(wide[j]) && wide[i].y < wide[j].y) assert.ok(tall[i].y < tall[j].y, `n=${n} order ${i}<${j}`);
    }
  }
  assert.deepStrictEqual(PX.seatsTall(4), PX.seats(4)); // corners already stack
});
