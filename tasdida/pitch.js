// PROTOTYPE - NOT FOR PRODUCTION
// Question: does a duel between two named lines, where the ball's place on the pitch says who answers next, make every person in the room play, not just the quickest?
// Date: 2026-12-04
// The pitch, drawn with PixiJS 8.23 (vendor/pixi.min.js, global PIXI; the user's choice, brief.md "Engine").
// A night pitch under four floodlights, seen from above. Draws only: grass, markings, the two goals, the ball in its zone,
// the two lines in the duel as dots in their team colours, the spotlight on a shot, and the goal moment.
// No text (Arabic stays in the HTML), no input, no rules (rules.js decides; the page passes the state).
// API (window.TasdidaPitch): await mount(hostEl, {fxTime, goalTime}) · show(view) · goal(side) · stop() · theme() · destroy().
// view: { at: 'centre'|'half'|'box', att: 0|1|null, half: 1|2, lines: [line0, line1], colors: [css0, css1], pen: bool, one: bool (shot or penalty: one attacker v the keeper) }.
// Side 0 attacks toward the left goal in the first half; sides swap at half time. Colours come from the page tokens on <body>.
(function (root) {
  const H = 300, M = 16;                               // logical height and touchline margin; the length W follows the host's shape
  const ZONE = { centre: 0, half: 0.5, box: 0.8 };     // ball offset from the centre, as a share of the half's length
  const DOTS = { gk: 1, def: 4, mid: 3, att: 3 };      // players shown for each line
  const PLAY = 60;                                     // a line stands this far from the ball, toward its own goal
  let W = 1000, app = null, world = null, layers = null, cur = null, tweens = [], glow = null, shade = null;
  const tune = { fxTime: 0.6, goalTime: 2.5 };
  const reduced = () => root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const css = (name, fallback) => (getComputedStyle(document.body).getPropertyValue(name).trim() || fallback);
  const compact = () => app && app.screen.height < 180; // the thin strip during a question: bigger dots and ball
  const paw = () => Math.min(150, W * 0.14);           // penalty area depth

  // +1: toward the right goal, -1: toward the left
  const dirOf = (side, half) => ((side === 0) === (half === 1) ? -1 : 1);
  function ballX(v) {
    if (v.att == null || v.at === 'centre') return W / 2;
    const d = dirOf(v.att, v.half);
    if (v.pen) return d < 0 ? M + paw() * 0.72 : W - M - paw() * 0.72; // the penalty spot
    return W / 2 + d * ZONE[v.at] * (W / 2 - M);
  }

  // soft round light (and its inverse, the vignette), drawn once on a 2D canvas
  function radial(stops) {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const x = c.getContext('2d'), g = x.createRadialGradient(128, 128, 0, 128, 128, 128);
    stops.forEach(([o, col]) => g.addColorStop(o, col));
    x.fillStyle = g; x.fillRect(0, 0, 256, 256);
    return PIXI.Texture.from(c);
  }

  async function mount(host, opts = {}) {
    Object.assign(tune, opts);
    const a = new PIXI.Application(); // `app` is set only once init resolves: show() before then just keeps the view
    await a.init({ backgroundAlpha: 0, antialias: true, resizeTo: host, autoDensity: true, resolution: Math.min(2, root.devicePixelRatio || 1) });
    app = a;
    host.appendChild(app.canvas);
    app.canvas.setAttribute('aria-hidden', 'true');
    app.canvas.style.display = 'block';
    glow = radial([[0, 'rgba(255,255,255,1)'], [0.45, 'rgba(255,255,255,.4)'], [1, 'rgba(255,255,255,0)']]);
    shade = radial([[0.55, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,1)']]);
    world = new PIXI.Container(); // the goal shake moves this one pivot, so ball, lines and grass stay together
    layers = { field: new PIXI.Container(), lights: new PIXI.Container(), spot: new PIXI.Container(), players: new PIXI.Container(), ball: new PIXI.Container(), fx: new PIXI.Container() };
    world.addChild(layers.field, layers.lights, layers.spot, layers.players, layers.ball, layers.fx);
    app.stage.addChild(world);
    app.ticker.add(t => step(t.deltaMS / 1000));
    app.renderer.on('resize', fit);
    fit();
    root.pitchApp = app; // smoke checks read pitchApp.renderer.name
    return app;
  }

  // the pitch keeps its height and takes the host's length, so the markings never stretch (the thin question strip gets a long pitch)
  let lastH = 0;
  function fit() {
    if (!app.screen.height) return;
    const w = Math.min(3000, Math.max(600, Math.round(H * app.screen.width / app.screen.height)));
    if (w !== W || app.screen.height !== lastH || !layers.field.children.length) { W = w; lastH = app.screen.height; theme(); }
    const s = app.screen.height / H;
    app.stage.scale.set(s);
    app.stage.position.set((app.screen.width - W * s) / 2, 0);
  }

  const sprite = (tex, x, y, w, h, tint, alpha, add) => {
    const s = new PIXI.Sprite(tex); s.anchor.set(0.5); s.position.set(x, y); s.width = w; s.height = h; s.tint = tint; s.alpha = alpha;
    if (add) s.blendMode = 'add';
    return s;
  };

  // redraws the field and its lights from the page tokens; call after a theme change
  function theme() {
    if (!app) return;
    const a = css('--grass1', '#1d4a2b'), b = css('--grass2', '#1a4227'), line = css('--chalk', '#f1f3ec');
    for (const k of ['field', 'lights']) layers[k].removeChildren().forEach(c => c.destroy());
    const g = new PIXI.Graphics(), n = Math.round(W / 100), stripe = (W - 2 * M) / n;
    for (let i = 0; i < n; i++) g.rect(M + i * stripe, M, stripe, H - 2 * M).fill(i % 2 ? b : a);
    const st = { width: 3, color: line, alpha: 0.85 };
    g.rect(M, M, W - 2 * M, H - 2 * M).stroke(st);
    g.moveTo(W / 2, M).lineTo(W / 2, H - M).stroke(st);
    g.circle(W / 2, H / 2, H * 0.18).stroke(st);
    g.circle(W / 2, H / 2, 4).fill(line);
    const pw = paw(), pah = H * 0.62, gaw = pw * 0.36, gah = H * 0.3;
    for (const x of [M, W - M]) {
      const d = x === M ? 1 : -1;
      g.rect(Math.min(x, x + d * pw), (H - pah) / 2, pw, pah).stroke(st);   // penalty area
      g.rect(Math.min(x, x + d * gaw), (H - gah) / 2, gaw, gah).stroke(st); // goal area
      g.circle(x + d * pw * 0.72, H / 2, 4).fill(line);                     // penalty spot
      g.rect(Math.min(x, x - d * 14), H * 0.38, 14, H * 0.24).stroke({ width: 4, color: line }); // goal frame, no net grid
    }
    layers.field.addChild(g);
    // four floodlights from the corners and a faint pool on the centre circle, then the night closing in at the edges
    const warm = css('--flood', '#fff3d6');
    for (const [fx, fy] of [[0.1, -0.15], [0.9, -0.15], [0.1, 1.15], [0.9, 1.15]]) layers.lights.addChild(sprite(glow, W * fx, H * fy, H * 1.7, H * 1.5, warm, 0.34, true));
    layers.lights.addChild(sprite(glow, W / 2, H / 2, H * 1.1, H * 1.1, warm, 0.11, true));
    layers.lights.addChild(sprite(shade, W / 2, H / 2, W * 1.15, H * 1.6, 0x000000, 0.78, false));
    layers.ball.removeChildren().forEach(c => c.destroy({ children: true }));
    if (cur) draw(cur, true);
  }

  function football(r) {
    const c = new PIXI.Container(), g = new PIXI.Graphics(), ink = '#10170f';
    g.circle(0, 0, r).fill('#f7f7f2').stroke({ width: 2, color: ink });
    const pent = [];
    for (let k = 0; k < 5; k++) { const a = -Math.PI / 2 + k * 2 * Math.PI / 5; pent.push(Math.cos(a) * r * 0.4, Math.sin(a) * r * 0.4); }
    g.poly(pent).fill(ink);
    c.addChild(g);
    return c;
  }

  function dots(side, v, x, big) {
    const n = v.one && v.lines[side] === 'att' ? 1 : (DOTS[v.lines[side]] || 1), c = new PIXI.Container(), g = new PIXI.Graphics(), gap = 48;
    const r = (compact() ? 18 : 13) * (big ? 1.25 : 1);
    for (let i = 0; i < n; i++) g.circle(0, (i - (n - 1) / 2) * gap, r).fill(v.colors[side]).stroke({ width: 3, color: css('--chalk', '#f1f3ec') });
    c.addChild(g);
    c.position.set(x, H / 2);
    return c;
  }

  // a line stands between the ball and its own goal; a keeper stands on its own goal line
  function lineX(side, v, bx) {
    if (v.lines[side] === 'gk') return dirOf(side, v.half) < 0 ? W - M - 22 : M + 22;
    return bx - dirOf(side, v.half) * PLAY;
  }

  function draw(v, instant) {
    const bx = ballX(v), shot = v.att != null && (v.at === 'box' || v.pen);
    layers.players.removeChildren().forEach(c => c.destroy({ children: true }));
    layers.spot.removeChildren().forEach(c => c.destroy());
    if (shot) { // the shot: the stadium dims, one light on the box under attack
      const gx = dirOf(v.att, v.half) < 0 ? M + paw() * 0.5 : W - M - paw() * 0.5;
      layers.spot.addChild(new PIXI.Graphics().rect(0, 0, W, H).fill({ color: 0x000000, alpha: 0.52 }));
      layers.spot.addChild(sprite(glow, gx, H / 2, H * 1.3, H * 1.3, css('--floodlit', '#7fd65a'), 0.55, true));
    }
    for (const side of [0, 1]) layers.players.addChild(dots(side, v, lineX(side, v, bx), shot));
    const r = compact() ? 20 : 15;
    if (layers.ball.children[0]?.r !== r) { layers.ball.removeChildren().forEach(c => c.destroy({ children: true })); const f = football(r); f.r = r; layers.ball.addChild(f); }
    if (!layers.ball.position.x) layers.ball.position.set(bx, H / 2);
    tweens = tweens.filter(t => t.obj !== layers.ball || t.pop); // a running pop (tackle, save) plays on while the ball runs
    if (instant || reduced()) layers.ball.position.set(bx, H / 2);
    else tweens.push({ obj: layers.ball, from: layers.ball.x, to: bx, t: 0, dur: tune.fxTime, spin: true });
  }

  function show(v) {
    cur = v;
    if (!app) return;
    match();
    draw(v, false);
  }
  // the host may have just been put back in the page, or changed height (the pitch grows between questions): match its size
  function match() {
    const h = app.canvas.parentElement;
    if (h && h.clientWidth && (h.clientWidth !== app.screen.width || h.clientHeight !== app.screen.height)) app.renderer.resize(h.clientWidth, h.clientHeight);
  }

  // goal: a held breath (the ball waits on the spot), then the shot into the net, the burst in the scorer's colour, the shake
  function goal(side) {
    if (!app || !cur) return;
    match();
    const gx = dirOf(side, cur.half) < 0 ? M - 7 : W - M + 7;
    tweens = tweens.filter(t => t.obj !== layers.ball);
    layers.ball.scale.set(1);
    if (reduced()) { layers.ball.position.set(gx, H / 2); return; }
    const hold = 0.12;
    tweens.push({ obj: layers.ball, from: layers.ball.x, to: gx, t: -hold, dur: tune.fxTime * 0.5, spin: true });
    for (let i = 0; i < 28; i++) {
      const p = new PIXI.Graphics().circle(0, 0, 3 + (i % 3) * 2).fill(cur.colors[side]);
      const a = (i / 28) * Math.PI * 2;
      p.position.set(gx, H / 2); p.alpha = 0;
      layers.fx.addChild(p);
      tweens.push({ obj: p, burst: true, vx: Math.cos(a) * (120 + (i % 5) * 35), vy: Math.sin(a) * (120 + (i % 4) * 35), t: -hold - tune.fxTime * 0.5, dur: tune.goalTime });
    }
    tweens.push({ obj: world, shake: true, t: -hold - tune.fxTime * 0.5, dur: 0.45 });
  }

  // a tackle or a save: the ball pops while it runs back to the centre
  function stop() {
    if (!app || reduced()) return;
    tweens.push({ obj: layers.ball, pop: true, t: 0, dur: 0.3 });
  }

  const ease = x => 1 - Math.pow(1 - x, 3);
  function step(dt) {
    for (const tw of tweens) {
      tw.t += dt;
      if (tw.t < 0) continue; // still waiting (the held breath before a goal)
      const k = Math.min(1, tw.t / tw.dur);
      if (tw.burst) {
        tw.obj.position.set(tw.obj.x + tw.vx * dt * (1 - k), tw.obj.y + tw.vy * dt * (1 - k));
        tw.obj.alpha = 1 - k;
      } else if (tw.shake) {
        const s = (1 - k) * 5;
        tw.obj.position.set(Math.sin(tw.t * 70) * s, Math.cos(tw.t * 55) * s * 0.5);
      } else if (tw.pop) {
        tw.obj.scale.set(1 + Math.sin(k * Math.PI) * 0.4);
      } else {
        tw.obj.x = tw.from + (tw.to - tw.from) * ease(k);
        if (tw.spin && tw.obj.children[0]) tw.obj.children[0].rotation += dt * 9 * (tw.to > tw.from ? 1 : -1) * (1 - k);
      }
      if (k >= 1) tw.done = true;
    }
    for (const tw of tweens) {
      if (!tw.done) continue;
      if (tw.burst) tw.obj.destroy();
      if (tw.shake) tw.obj.position.set(0, 0);
      if (tw.pop) tw.obj.scale.set(1);
    }
    tweens = tweens.filter(tw => !tw.done);
  }

  function destroy() {
    if (!app) return;
    app.destroy({ removeView: true }, { children: true });
    app = null; world = null; layers = null; tweens = []; cur = null;
  }

  root.TasdidaPitch = { mount, show, goal, stop, theme, destroy, dirOf, ballX };
})(typeof window !== 'undefined' ? window : globalThis);
