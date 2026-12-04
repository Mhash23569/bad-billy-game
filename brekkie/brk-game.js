'use strict';
/* BILLY'S BIG BREKKIE — game rules. Eat worms smaller than Billy, dodge the big ones, grow, repeat.
   Everything is in screen pixels; sizes scale with U (1% of the short screen side). */
const MAXK = 6;
const G = { state: 'loading', t: 0, st: 0, fx: [], pops: [], say: null, shake: 0, stamp: null };
let R = null;                      // the current run
const B = { x: 0, y: 0, vx: 0, vy: 0, face: 1, chomp: 0, tilt: 0 };
const T = { x: 0, y: 0 };          // where Billy is flying to
let GYs = 0, HOLES = [];
const BEST = (() => { try { return +localStorage.getItem('brk_best') || 0; } catch (e) { return 0; } })();
let best = BEST;

function onResize() {
  GYs = Math.round(H * (LAND ? 0.8 : 0.82));
  const n = clamp(Math.round(W / (U * 21)), 4, 8);
  HOLES = Array.from({ length: n }, (_, i) => ({ x: W * (0.09 + 0.82 * i / (n - 1)), busy: null, shake: 0 }));
  if (!B.x) { B.x = W * 0.3; B.y = H * 0.4; T.x = B.x; T.y = B.y; }
  B.x = clamp(B.x, 0, W); B.y = clamp(B.y, 0, GYs); T.x = clamp(T.x, 0, W); T.y = clamp(T.y, 0, GYs);
}
function setState(s) { G.state = s; G.st = 0; }

// ---------- sizes ----------
const billyW = k => Math.min(U * (16 + 6 * k), W * 0.38, H * 0.55);
const wormH = t => Math.min(U * (8 + 4.6 * t), H * 0.42);
const sizzling = () => R && R.sizzle > 0;
const edible = w => w.type === 'hotdog' || w.type === 'balloon' || (w.type !== 'lunge' && (sizzling() || w.tier < R.k));
function billyCircles() {
  const w = billyW(R.k), f = B.face;
  return [{ x: B.x - f * w * 0.04, y: B.y + w * 0.02, r: w * 0.24 }, { x: B.x + f * w * 0.3, y: B.y + w * 0.04, r: w * 0.1 }];
}
// hit box of a worm (rectangle)
function wormBox(w) {
  if (w.type === 'lunge') {
    const L = w.len * w.up, ww = w.len * 0.3;
    return { x: w.x - ww / 2, y: GYs - L + w.len * 0.06, w: ww, h: L };
  }
  if (w.type === 'balloon' || w.type === 'hotdog' || w.type === 'jump') {
    const s = w.h * 0.72;
    return { x: w.x - s * 0.3, y: w.y - s / 2, w: s * 0.6, h: s };
  }
  const vis = w.h * w.up;
  return { x: w.x - w.h * 0.16, y: GYs - vis + w.h * 0.05, w: w.h * 0.32, h: Math.max(0, vis - w.h * 0.05) };
}
function hitCR(c, b) {
  if (b.h <= 0) return false;
  const nx = clamp(c.x, b.x, b.x + b.w), ny = clamp(c.y, b.y, b.y + b.h);
  return (c.x - nx) ** 2 + (c.y - ny) ** 2 < c.r * c.r;
}

// ---------- effects ----------
function pop(s, x, y, color, size = 1) { G.pops.push({ s, x, y, t: 0, color: color || C.yellow, size }); }
function burst(x, y, color, n = 10, sp = 1) {
  for (let i = 0; i < n; i++) G.fx.push({ x, y, vx: rnd(-1, 1) * U * 40 * sp, vy: rnd(-1.4, 0.2) * U * 40 * sp, r: rnd(0, 6), vr: rnd(-8, 8), t: 0, life: rnd(0.5, 1.0), color, s: rnd(0.8, 1.8) * U });
}
function billySay(text, force) {
  if (!force && G.say && G.say.t < G.say.dur) return;
  if (!force && R && G.t - R.lastSay < 2.6) return;
  if (R) R.lastSay = G.t;
  G.say = { text, t: 0, dur: Math.max(1.6, Voice.say(text, 'billy') || 1.6) };
}

// ---------- run setup ----------
function newRun() {
  R = { day: 0, k: 1, tummy: 0, need: 8, score: 0, lives: 3, combo: 1, comboT: 0, eaten: 0, inv: 1.5, gulp: null, worms: [],
    spawnT: 0.6, lungeT: 12, sizzle: 0, lastSay: -9, growT: 0, biggest: 1, dayT: 0 };
  B.x = W * 0.3; B.y = H * 0.4; B.vx = B.vy = 0; T.x = B.x; T.y = B.y;
  HOLES.forEach(h => { h.busy = null; });
  G.fx = []; G.pops = []; G.stamp = { text: DAY_NAMES[0].toUpperCase() + ' BREKKIE!', t: 0, color: C.yellow };
  if (AUD.ctx) Music.setMode('happy');
  setState('play');
  setTimeout(() => { if (R && G.state === 'play') billySay('Brekkie time! Little worms only... the big ones bite!', true); }, 600);
}
function nextDay() {
  R.day++; R.k = 1; R.tummy = 0; R.need = 8; R.lives = Math.min(3, R.lives + 1); R.worms = []; R.inv = 1.5; R.lungeT = 9; R.sizzle = 0;
  HOLES.forEach(h => { h.busy = null; });
  G.stamp = { text: DAY_NAMES[R.day % 7].toUpperCase() + ' BREKKIE!', t: 0, color: C.yellow };
  setState('play');
}

// ---------- spawning ----------
function freeHole(nearX) {
  const free = HOLES.filter(h => !h.busy);
  if (!free.length) return null;
  if (nearX != null) return free.reduce((a, b) => Math.abs(a.x - nearX) < Math.abs(b.x - nearX) ? a : b);
  return free[Math.floor(Math.random() * free.length)];
}
function pickTier() {
  const dangerChance = Math.min(0.55, 0.3 + R.day * 0.05 + R.k * 0.02);
  if (Math.random() > dangerChance) return Math.max(0, R.k - 1 - (Math.random() < 0.35 ? 1 : 0));
  return Math.min(7, R.k + (Math.random() < 0.6 ? 0 : Math.random() < 0.7 ? 1 : 2));
}
const SPR = ['wazza', 'bazza', 'shazza', 'mohawk'];
function spawn() {
  const r = Math.random();
  const hasSnag = R.worms.some(w => w.type === 'hotdog');
  if (r < 0.06) return spawnFloater('balloon');
  if (r < 0.09 && !hasSnag && !sizzling() && R.k >= 2) return spawnFloater('hotdog');
  const type = r < 0.55 ? 'pop' : r < 0.78 ? 'crawl' : 'jump';
  const hole = freeHole(); if (!hole) return;
  const tier = pickTier();
  const w = { type, tier, x: hole.x, h: wormH(tier), up: 0, t: 0, state: 'rise', spr: SPR[Math.floor(Math.random() * SPR.length)], dir: Math.random() < 0.5 ? -1 : 1, look: 0, lookT: rnd(0.8, 1.8), fibbed: false, rot: 0 };
  if (type === 'jump') {
    if (tier > R.k + 1) w.tier = R.k; w.h = wormH(w.tier);
    const g = U * 130, peak = rnd(0.3, 0.55) * GYs, vy = -Math.sqrt(2 * g * peak), tAir = 2 * -vy / g;
    const tx = clamp(hole.x + w.dir * rnd(0.25, 0.5) * W, W * 0.05, W * 0.95);
    Object.assign(w, { y: GYs, vx: (tx - hole.x) / tAir, vy, g, state: 'air' });
    burst(hole.x, GYs, '#a96a38', 8, 0.6);
    SFX.boing();
  } else { hole.busy = w; w.hole = hole; w.dur = type === 'pop' ? rnd(2.2, 4) : rnd(5, 8); }
  R.worms.push(w);
}
function spawnFloater(type) {
  const dir = Math.random() < 0.5 ? 1 : -1, tier = Math.max(0, R.k - 1);
  R.worms.push({ type, tier, x: dir > 0 ? -U * 10 : W + U * 10, y0: rnd(0.15, 0.45) * GYs, y: 0, vx: dir * U * rnd(9, 14), h: type === 'hotdog' ? U * 14 : wormH(Math.min(tier, 2)) + U * 2, t: 0, state: 'float', dir, spr: 'wazza_scared' });
}
function spawnLunge() {
  const hole = freeHole(B.x); if (!hole) return;
  const len = Math.min(GYs * 0.78, U * 70);
  const w = { type: 'lunge', tier: 99, x: hole.x, hole, len, up: 0, t: 0, state: 'warn', h: len };
  hole.busy = w; R.worms.push(w);
  SFX.rumble(); G.shake = Math.max(G.shake, 0.25);
  billySay(draw('b_rumble', B_WORDS.rumble));
}

// ---------- eating & getting eaten ----------
function eat(w) {
  w.dead = true; if (w.hole && w.hole.busy === w) w.hole.busy = null;
  const box = wormBox(w), cx = box.x + box.w / 2, cy = box.y + Math.min(box.h, w.h) * 0.3;
  R.combo = R.comboT > 0 ? Math.min(9, R.combo + 1) : 1; R.comboT = 1.8;
  B.chomp = 0.25; R.eaten++;
  if (w.type === 'hotdog') {
    R.sizzle = 6.5; G.stamp = { text: 'SAUSAGE SIZZLE!', t: 0, color: '#ff8a3c' };
    billySay(draw('b_sizzle', B_WORDS.sizzle), true); SFX.perfect(); burst(cx, cy, '#c0502a', 14);
    return;
  }
  let pts = (w.tier + 1) * 10 * R.combo * (sizzling() ? 2 : 1);
  if (w.type === 'balloon') { pts += 300; billySay(draw('b_balloon', B_WORDS.balloon)); }
  R.score += pts;
  pop('+' + pts + (R.combo > 1 ? '  x' + R.combo : ''), cx, cy - U * 4, R.combo > 2 ? '#ffb13b' : C.yellow, R.combo > 2 ? 1.2 : 1);
  if (Math.random() < 0.5) pop(draw('b_scream', B_WORDS.scream), cx, cy - U * 10, '#ffc2d8', 0.75);
  burst(cx, cy, '#f7b6cf', 9); burst(cx, cy, '#ffffff', 4);
  SFX.chomp();
  if (Math.random() < 0.45) billySay(draw('b_yum', B_WORDS.yum));
  R.tummy += w.type === 'balloon' ? 3 : w.tier + 1;
  if (R.tummy >= R.need) grow();
}
function grow() {
  if (R.k >= MAXK) { // full size and full tummy: brekkie's done for today
    R.tummy = R.need; setState('dayend'); R.dayLine = draw('b_day', B_WORDS.day);
    SFX.win(); Voice.say(R.dayLine, 'billy');
    return;
  }
  R.k++; R.biggest = Math.max(R.biggest, R.k); R.tummy = 0; R.need = 6 + R.k * 3; R.growT = 0.9;
  G.stamp = { text: R.k === MAXK ? 'MAXIMUM BILLY!' : 'BIGGER BILLY!', t: 0, color: C.green };
  SFX.perfect(); billySay(draw('b_grow', B_WORDS.grow), true);
}
function gulped(w) {
  R.lives--; R.combo = 1; R.comboT = 0;
  const box = wormBox(w);
  R.gulp = { t: 0, w, x: w.x, y: box.y + U * 4 };
  w.state = 'chew'; w.t = 0;
  SFX.gulp(); G.shake = 0.6;
  pop('GULP!', w.x, box.y - U * 6, '#ff7fa6', 1.6);
  setTimeout(() => { if (R && R.gulp) billySay(draw('b_gulped', B_WORDS.gulped), true); }, 350);
}

// ---------- update ----------
function updateWorm(w, dt) {
  w.t += dt;
  const near = Math.abs(B.x - w.x) < billyW(R.k) * 1.2 && B.y < GYs;
  switch (w.type) {
    case 'pop': case 'crawl':
      if (w.state === 'rise') { w.up = Math.min(1, w.up + dt / 0.35); if (w.up >= 1) { w.state = 'idle'; w.t = 0; } }
      else if (w.state === 'idle') {
        if (w.type === 'crawl') {
          const ed = edible(w), sp = U * (ed ? 9 : 7) * (1 + R.day * 0.1);
          if (!ed) w.dir = Math.sign(B.x - w.x) || 1;               // big ones stalk Billy
          else if (near) w.dir = Math.sign(w.x - B.x) || 1;          // little ones run away
          w.x += w.dir * sp * dt * (ed && near ? 1.8 : 1);
          if (w.hole && Math.abs(w.x - w.hole.x) > U * 6) { if (w.hole.busy === w) w.hole.busy = null; w.hole = null; }
          if (w.x < -U * 15 || w.x > W + U * 15) w.dead = true;
        }
        // Rule Number One: little worms look up, and dive if they spot Billy overhead
        w.lookT -= dt;
        if (w.lookT <= 0) { w.look = w.look ? 0 : 1; w.lookT = w.look ? 0.8 : rnd(1.0, 2.2); }
        if (edible(w) && !sizzling() && w.look && near && B.y < GYs - wormH(w.tier) && w.type === 'pop') {
          w.state = 'hide'; w.t = 0; pop(draw('b_lookup', B_WORDS.lookup), w.x, GYs - w.h - U * 4, '#bfe6ff', 0.8); SFX.rise();
        } else if (edible(w) && !w.fibbed && near && Math.random() < dt * 1.2) {
          w.fibbed = true; pop(draw('b_fib', B_WORDS.fib), w.x, GYs - w.h - U * 6, '#fff', 0.7);
        }
        if (!edible(w)) w.rot = clamp((B.x - w.x) / W, -0.25, 0.25);
        if (w.t > w.dur && w.type === 'pop') { w.state = 'sink'; w.t = 0; }
        if (w.t > w.dur && w.type === 'crawl') {
          const h = HOLES.find(h => !h.busy && Math.abs(h.x - w.x) < U * 5);
          if (h) { w.x = h.x; w.hole = h; h.busy = w; w.state = 'sink'; w.t = 0; }
        }
      } else if (w.state === 'hide' || w.state === 'sink') {
        w.up = Math.max(0, w.up - dt / (w.state === 'hide' ? 0.14 : 0.3));
        if (w.up <= 0) { w.dead = true; if (w.hole && w.hole.busy === w) w.hole.busy = null; }
      } else if (w.state === 'chew' && w.t > 1.5) { w.state = 'sink'; w.t = 0; }
      break;
    case 'jump':
      w.vy += w.g * dt; w.x += w.vx * dt; w.y += w.vy * dt; w.rot = Math.atan2(w.vy, w.vx) * 0.5 * Math.sign(w.vx || 1);
      if (w.state === 'chew') { w.vy = Math.min(w.vy, 0); }
      if (w.y > GYs && w.vy > 0) { w.dead = true; burst(w.x, GYs, '#a96a38', 8, 0.6); }
      break;
    case 'balloon': case 'hotdog':
      w.x += w.vx * dt; w.y = w.y0 + Math.sin(w.t * 2.2) * U * 3;
      if (w.x < -U * 20 || w.x > W + U * 20) w.dead = true;
      break;
    case 'lunge':
      if (w.state === 'warn') { w.hole.shake = 1; if (Math.random() < dt * 25) burst(w.x + rnd(-1, 1) * U * 4, GYs, '#a96a38', 1, 0.5); if (w.t > Math.max(0.75, 1.15 - R.day * 0.06)) { w.state = 'up'; w.t = 0; SFX.bad(); G.shake = 0.4; burst(w.x, GYs, '#a96a38', 16, 1.2); } }
      else if (w.state === 'up') { w.up = eOut(w.t / 0.22); if (w.t > 0.22) { w.state = 'hold'; w.t = 0; } }
      else if (w.state === 'hold' || w.state === 'chew') { w.up = 1; if (w.t > (w.state === 'chew' ? 1.5 : 0.8)) { w.state = 'down'; w.t = 0; } }
      else if (w.state === 'down') { w.up = 1 - eOut(w.t / 0.4); if (w.t > 0.4) { w.dead = true; w.hole.busy = null; w.hole.shake = 0; } }
      break;
  }
}
function updateBilly(dt) {
  const w = billyW(R.k), vmax = U * (115 - R.k * 7);
  if (KEYS.size) {
    const kx = (KEYS.has('ArrowRight') || KEYS.has('d') ? 1 : 0) - (KEYS.has('ArrowLeft') || KEYS.has('a') ? 1 : 0);
    const ky = (KEYS.has('ArrowDown') || KEYS.has('s') ? 1 : 0) - (KEYS.has('ArrowUp') || KEYS.has('w') ? 1 : 0);
    if (kx || ky) { T.x = B.x + kx * U * 30; T.y = B.y + ky * U * 30; }
  }
  const minX = w * 0.4, maxX = W - w * 0.4, minY = Math.max(U * 14, w * 0.3), maxY = GYs - w * 0.22;
  T.x = clamp(T.x, minX, maxX); T.y = clamp(T.y, minY, maxY);
  let dvx = (T.x - B.x) * 7, dvy = (T.y - B.y) * 7;
  const m = Math.hypot(dvx, dvy); if (m > vmax) { dvx *= vmax / m; dvy *= vmax / m; }
  const a = Math.min(1, dt * 10);
  B.vx += (dvx - B.vx) * a; B.vy += (dvy - B.vy) * a;
  B.x = clamp(B.x + B.vx * dt, minX, maxX); B.y = clamp(B.y + B.vy * dt, minY, maxY);
  if (Math.abs(B.vx) > U * 4) B.face = Math.sign(B.vx);
  B.tilt = lerp(B.tilt, clamp(B.vy / vmax, -1, 1) * 0.35 * B.face, Math.min(1, dt * 8));
  B.chomp = Math.max(0, B.chomp - dt);
}
function update(dt) {
  G.t += dt; G.st += dt;
  if (G.stamp) { G.stamp.t += dt; if (G.stamp.t > 2) G.stamp = null; }
  for (const f of G.fx) { f.t += dt; f.x += f.vx * dt; f.y += f.vy * dt; f.vy += U * 120 * dt; f.r += f.vr * dt; }
  G.fx = G.fx.filter(f => f.t < f.life);
  for (const p of G.pops) p.t += dt;
  G.pops = G.pops.filter(p => p.t < 1.3);
  if (G.say) { G.say.t += dt; if (G.say.t > G.say.dur + 0.5) G.say = null; }
  G.shake = Math.max(0, G.shake - dt * 2.5);
  for (const h of HOLES) if (!(h.busy && h.busy.type === 'lunge' && h.busy.state === 'warn')) h.shake = 0;
  if (G.state === 'title') { // Billy flies about on his own
    B.x = W * 0.5 + Math.sin(G.t * 0.7) * W * 0.25; B.y = H * 0.58 + Math.sin(G.t * 1.3) * H * 0.05; B.face = Math.cos(G.t * 0.7) > 0 ? 1 : -1;
    return;
  }
  if (G.state !== 'play' || !R) return;

  R.comboT = Math.max(0, R.comboT - dt);
  R.inv = Math.max(0, R.inv - dt);
  R.sizzle = Math.max(0, R.sizzle - dt);
  R.growT = Math.max(0, R.growT - dt);
  if (R.gulp) {
    R.gulp.t += dt;
    if (R.gulp.t > 1.4) {
      if (R.lives <= 0) { finishRun(); return; }
      B.x = R.gulp.x; B.y = Math.max(U * 15, R.gulp.y - U * 6); B.vx = rnd(-1, 1) * U * 30; B.vy = -U * 60; T.x = B.x; T.y = B.y - U * 15;
      pop('PTOOEY!', R.gulp.x, R.gulp.y - U * 4, '#ff9ec0', 1.5); SFX.boing();
      pop(draw('b_spat', B_WORDS.spat), R.gulp.x, R.gulp.y - U * 13, '#fff', 0.8);
      R.gulp = null; R.inv = 2.2;
    }
  } else updateBilly(dt);

  R.spawnT -= dt;
  const cap = 4 + R.day + Math.floor(R.k / 2);
  if (R.spawnT <= 0) { R.spawnT = Math.max(0.4, 0.95 - R.day * 0.08 - R.k * 0.03) * rnd(0.7, 1.3); if (R.worms.filter(w => w.type !== 'lunge').length < cap) spawn(); }
  R.lungeT -= dt;
  if (R.lungeT <= 0) { R.lungeT = Math.max(3.5, rnd(7, 11) - R.day * 0.8 - R.k * 0.3); spawnLunge(); }

  for (const w of R.worms) updateWorm(w, dt);
  if (!R.gulp) {
    const cs = billyCircles();
    for (const w of R.worms) {
      if (w.dead || w.state === 'chew' || w.state === 'hide' || (w.type === 'lunge' && w.state === 'warn')) continue;
      const box = wormBox(w);
      if (!cs.some(c => hitCR(c, box))) continue;
      if (edible(w)) eat(w);
      else if (R.inv <= 0) { gulped(w); break; }
    }
  }
  R.worms = R.worms.filter(w => !w.dead);
}
function finishRun() {
  R.gulp = null; R.overLine = draw('b_over', B_WORDS.over);
  R.newBest = R.score > best;
  if (R.newBest) { best = R.score; try { localStorage.setItem('brk_best', best); } catch (e) { } }
  if (AUD.ctx) Music.setMode('hungry');
  setState('over'); SFX.bad();
  setTimeout(() => Voice.say(R.overLine, 'narrator'), 400);
}
