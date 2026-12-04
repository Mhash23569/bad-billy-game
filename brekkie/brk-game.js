'use strict';
/* BILLY'S BIG BREKKIE — game rules. Eat worms smaller than Billy, dodge the big ones, grow, repeat.
   Everything is in screen pixels; sizes scale with U (1% of the short screen side). */
const MAXK = 6;
const G = { state: 'loading', t: 0, st: 0, fx: [], pops: [], say: null, shake: 0, stamp: null, freeze: 0 };
let R = null;                      // the current run
const B = { x: 0, y: 0, vx: 0, vy: 0, face: 1, tilt: 0, open: 0, chew: 0, gulp: -1, belly: 0, flapPh: 0, blinkT: 2, look: { x: 1, y: 0 }, excited: false, scared: false, sq: 0 };
const T = { x: 0, y: 0 };          // where Billy is flying to
let GYs = 0, HOLES = [];
let best = (() => { try { return +localStorage.getItem('brk_best') || 0; } catch (e) { return 0; } })();

function onResize() {
  GYs = Math.round(H * (LAND ? 0.8 : 0.82));
  const n = clamp(Math.round(W / (U * 21)), 4, 8);
  HOLES = Array.from({ length: n }, (_, i) => ({ x: W * (0.09 + 0.82 * i / (n - 1)), busy: null, shake: 0 }));
  if (!B.x) { B.x = W * 0.3; B.y = H * 0.4; T.x = B.x; T.y = B.y; }
  B.x = clamp(B.x, 0, W); B.y = clamp(B.y, 0, GYs); T.x = clamp(T.x, 0, W); T.y = clamp(T.y, 0, GYs);
}
function setState(s) { G.state = s; G.st = 0; }

// ---------- sizes ----------
const billyW = k => Math.min(U * (18 + 6 * k), W * 0.4, H * 0.55);
const wormH = t => Math.min(U * (8 + 4.6 * t), H * 0.42);
const sizzling = () => R && R.sizzle > 0;
const edible = w => w.type === 'hotdog' || w.type === 'balloon' || (w.type !== 'lunge' && (sizzling() || w.tier < R.k));
// k scales the circles: generous for eating, forgiving (smaller) for getting bitten
function billyCircles(k = 1) {
  const w = billyW(R.k), u = BU(w) * k, L = (lx, ly, r) => { const p = billyLocal(B.x, B.y, w, B.face, B.tilt, lx, ly); p.r = r * u; return p; };
  return [L(0, 6, 30), L(30, -14, 19), L(64, 2, 13)];
}
const beakPoint = () => billyLocal(B.x, B.y, billyW(R ? R.k : 3), B.face, B.tilt, 58, 2);

// ---------- effects ----------
function pop(s, x, y, color, size = 1) { G.pops.push({ s, x, y, t: 0, color: color || C.yellow, size, rot: rnd(-0.15, 0.15) }); }
// worm chatter: only one line on screen at a time so the jokes can be read
function chat(s, x, y, color, size) { if (G.pops.some(p => p.chat && p.t < 1)) return; pop(s, x, y, color, size); G.pops[G.pops.length - 1].chat = true; }
function burst(x, y, color, n = 10, sp = 1, kind = 'chunk') {
  for (let i = 0; i < n; i++) G.fx.push({ x, y, vx: rnd(-1, 1) * U * 45 * sp, vy: rnd(-1.5, 0.3) * U * 45 * sp, r: rnd(0, 6), vr: rnd(-8, 8), t: 0, life: rnd(0.5, 1.0), color, s: rnd(0.8, 1.9) * U, kind });
}
function billySay(text, force) {
  if (!force && G.say && G.say.t < G.say.dur) return;
  if (!force && R && G.t - R.lastSay < 3.5) return;
  if (R) R.lastSay = G.t;
  G.say = { text, t: 0, dur: Math.max(1.6, Voice.say(text, 'billy') || 1.6) };
}

// ---------- run setup ----------
function newRun() {
  R = { day: 0, k: 1, tummy: 0, need: 8, score: 0, shown: 0, lives: 3, combo: 1, comboT: 0, eaten: 0, inv: 1.5, gulp: null, worms: [], slurps: [],
    spawnT: 0.5, lungeT: 12, sizzle: 0, lastSay: -9, growT: 0, biggest: 1, tummyPulse: 0 };
  B.x = W * 0.3; B.y = H * 0.4; B.vx = B.vy = 0; T.x = B.x; T.y = B.y; B.open = 0; B.gulp = -1;
  HOLES.forEach(h => { h.busy = null; });
  G.fx = []; G.pops = []; G.stamp = { text: DAY_NAMES[0].toUpperCase() + ' BREKKIE!', t: 0, color: C.yellow };
  if (AUD.ctx) Music.setMode('happy');
  setState('play');
  setTimeout(() => { if (R && G.state === 'play') billySay('Brekkie time! Little worms only... the big ones bite!', true); }, 600);
}
function nextDay() {
  R.day++; R.k = 1; R.tummy = 0; R.need = 8; R.lives = Math.min(3, R.lives + 1); R.worms = []; R.slurps = []; R.inv = 1.5; R.lungeT = 9; R.sizzle = 0;
  HOLES.forEach(h => { h.busy = null; });
  G.stamp = { text: DAY_NAMES[R.day % 7].toUpperCase() + ' BREKKIE!', t: 0, color: C.yellow };
  if (AUD.ctx) Music.setMode('happy');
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
function baseWorm(type, tier, x) {
  return { type, tier, x, len: wormH(tier), up: 0, t: 0, state: 'rise', shape: 'up', acc: ACC[Math.floor(Math.random() * ACC.length)], dir: Math.random() < 0.5 ? -1 : 1,
    look: 0, lookT: rnd(0.8, 1.8), fibbed: false, wf: rnd(2.5, 4), ph: rnd(0, 6), lean: 0, mood: 'happy', cph: 0, layT: 0 };
}
function spawn() {
  const r = Math.random();
  const hasSnag = R.worms.some(w => w.type === 'hotdog');
  if (r < 0.06) return spawnFloater('balloon');
  if (r < 0.09 && !hasSnag && !sizzling() && R.k >= 2) return spawnFloater('hotdog');
  const type = r < 0.55 ? 'pop' : r < 0.78 ? 'crawl' : 'jump';
  let tier = pickTier();
  if (type === 'jump') tier = Math.max(0, Math.min(tier, R.k - 1)); // leapers are always brekkie: no surprise bites from the sky
  const danger = tier >= R.k;
  // big worms never pop up right underneath Billy
  const holes = HOLES.filter(h => !h.busy && (!danger || Math.abs(h.x - B.x) > billyW(R.k) * 0.85));
  if (!holes.length) return;
  const hole = holes[Math.floor(Math.random() * holes.length)];
  const w = baseWorm(type, tier, hole.x);
  if (danger) { w.state = 'peek'; w.R = wormR(w); } // angry eyes peek out first, THEN it rises
  if (type === 'jump') {
    const g = U * 130, peak = rnd(0.3, 0.55) * GYs, vy = -Math.sqrt(2 * g * peak), tAir = 2 * -vy / g;
    const tx = clamp(hole.x + w.dir * rnd(0.25, 0.5) * W, W * 0.05, W * 0.95);
    Object.assign(w, { y: GYs, vx: (tx - hole.x) / tAir, vy, g, state: 'air', shape: 'trail', trail: [{ x: hole.x, y: GYs + w.len * 1.2 }, { x: hole.x, y: GYs }] });
    burst(hole.x, GYs, '#a96a38', 8, 0.6);
    SFX.boing();
  } else { hole.busy = w; w.hole = hole; w.dur = type === 'pop' ? rnd(2.4, 4.2) : rnd(5, 8); }
  R.worms.push(w);
}
function spawnFloater(type) {
  const dir = Math.random() < 0.5 ? 1 : -1, tier = Math.max(0, Math.min(2, R.k - 1));
  const w = baseWorm(type, tier, dir > 0 ? -U * 10 : W + U * 10);
  Object.assign(w, { y0: rnd(0.15, 0.42) * GYs, y: 0, vx: dir * U * rnd(9, 14), state: 'float', shape: 'hang', up: 1, len: wormH(tier) * 0.85, col: Math.floor(Math.random() * 3) });
  if (type === 'hotdog') w.len = U * 12;
  R.worms.push(w);
}
function spawnLunge() {
  const hole = freeHole(B.x); if (!hole) return;
  const w = baseWorm('lunge', 99, hole.x);
  Object.assign(w, { hole, len: Math.min(GYs * 0.78, U * 70), state: 'warn', danger: true, acc: 'none', lean0: 0 });
  hole.busy = w; R.worms.push(w);
  SFX.rumble(); G.shake = Math.max(G.shake, 0.25);
  billySay(draw('b_rumble', B_WORDS.rumble));
}

// ---------- eating & getting eaten ----------
function eat(w) {
  w.dead = true; if (w.hole && w.hole.busy === w) w.hole.busy = null;
  const bp = beakPoint();
  R.combo = R.comboT > 0 ? Math.min(9, R.combo + 1) : 1; R.comboT = 1.8;
  R.eaten++; B.open = 0; B.chew = 0.4; B.sq = 1; R.tummyPulse = 0.4;
  G.freeze = 0.06 + Math.min(R.combo, 5) * 0.01; G.shake = Math.max(G.shake, 0.18 + R.combo * 0.03);
  SFX.crunch(R.combo);
  burst(bp.x, bp.y, '#f7a3c4', 10, 0.9); burst(bp.x, bp.y, '#ffffff', 6, 1.1, 'star');
  pop(R.combo > 2 ? 'CHOMP x' + R.combo + '!' : 'CHOMP!', bp.x, bp.y - U * 6, R.combo > 2 ? '#ffb13b' : '#fff', 1.25 + Math.min(R.combo, 6) * 0.06);
  if (w.type === 'hotdog') {
    R.sizzle = 6.5; G.stamp = { text: 'SAUSAGE SIZZLE!', t: 0, color: '#ff8a3c' }; if (AUD.ctx) Music.setMode('sizzle');
    billySay(draw('b_sizzle', B_WORDS.sizzle), true); SFX.perfect(); burst(bp.x, bp.y, '#c0502a', 14);
    B.gulp = 0;
    return;
  }
  // the worm gets slurped in like spaghetti
  w.mood = 'dead';
  R.slurps.push({ w, pts: w.pts.map(p => ({ ...p })), t: 0 });
  setTimeout(() => SFX.slurp(), 40);
  let pts = (w.tier + 1) * 10 * R.combo * (sizzling() ? 2 : 1);
  if (w.type === 'balloon') { pts += 300; billySay(draw('b_balloon', B_WORDS.balloon)); }
  R.score += pts;
  pop('+' + pts, bp.x + B.face * U * 6, bp.y + U * 3, R.combo > 2 ? '#ffb13b' : C.yellow, 0.95);
  if (Math.random() < 0.5) chat(draw('b_scream', B_WORDS.scream), w.head.x, w.head.y - U * 8, '#ffc2d8', 0.7);
  if (Math.random() < 0.3) billySay(draw('b_yum', B_WORDS.yum));
  R.tummy += w.type === 'balloon' ? 3 : w.tier + 1;
  if (R.tummy >= R.need && !(R.growWait > 0)) R.growWait = 0.45; // grow in game time, just after the gulp lands
}
function grow() {
  if (R.k >= MAXK) { // full size and full tummy: brekkie's done for today
    R.tummy = R.need; setState('dayend'); R.dayLine = draw('b_day', B_WORDS.day);
    SFX.win(); Voice.say(R.dayLine, 'billy');
    return;
  }
  R.k++; R.biggest = Math.max(R.biggest, R.k); R.tummy = 0; R.need = 6 + R.k * 3; R.growT = 0.9;
  G.stamp = { text: R.k === MAXK ? 'MAXIMUM BILLY!' : 'BIGGER BILLY!', t: 0, color: C.green };
  burst(B.x, B.y, C.yellow, 18, 1.3, 'star');
  SFX.perfect(); billySay(draw('b_grow', B_WORDS.grow), true);
}
// a big worm's BODY is just in the way: Billy bounces off it (only the mouth eats him)
function bump(p, w) {
  const dx = B.x - p.x, dy = B.y - p.y, l = Math.hypot(dx, dy) || 1;
  B.vx = dx / l * U * 95; B.vy = dy / l * U * 95 - U * 25; B.sq = 1; R.knock = 0.3;
  SFX.bonk(); G.shake = Math.max(G.shake, 0.2);
  pop('BOINK!', p.x, p.y - U * 3, '#fff', 0.8);
  if (Math.random() < 0.4) chat(draw('b_bump', B_WORDS.bump), w.head.x, w.head.y - w.R * 2.5, '#ffc2d8', 0.7);
}
// Billy gets eaten: the worm gapes, sucks him in, chews (sneakers kicking), swallows, then spits him out (or burps)
function gulped(w) {
  R.lives--; R.combo = 1; R.comboT = 0; R.knock = 0;
  R.gulp = { t: 0, w, bx: B.x, by: B.y, bw: billyW(R.k), face: B.face, rot: B.tilt, last: R.lives <= 0, ph: 0, mm: 0.5 };
  w.state = 'chew'; w.t = 0; w.gmood = 'gape'; w.puff = 1.2; w.lookAt = { x: B.x, y: B.y };
  SFX.gulp(); G.shake = 0.5; G.freeze = 0.1;
  burst(B.x, B.y, '#ffd83a', 10, 0.9);
  const line = draw('b_chomp', B_WORDS.chomp);
  pop(line, w.head.x, w.head.y - w.R * 5.5, '#ffc2d8', 0.8); G.pops[G.pops.length - 1].chat = true;
  Voice.say(line, 'giant');
}
function updateGulp(dt) {
  const g = R.gulp, w = g.w, m = wormMouth(w);
  g.t += dt;
  if (g.ph === 0 && g.t > 0.45) { // CHOMP: Billy is in
    g.ph = 1; w.gmood = 'chew'; w.kick = true; w.puff = 1.4; w.lookAt = null;
    SFX.wormChomp(); G.shake = 0.9; G.freeze = 0.08;
    burst(m.x, m.y, '#ffd83a', 18, 1.3); burst(m.x, m.y, '#fff', 6, 1, 'star');
    pop('GULP!', m.x, m.y - w.R * 3.2, '#ff7fa6', 1.8);
  }
  if (g.ph === 1) {
    if ((g.mm -= dt) <= 0) { g.mm = 0.22; SFX.mmph(); burst(m.x, m.y, '#ffd83a', 2, 0.5); }
    if (g.t > 0.9 && !g.said) { g.said = true; const l = draw('b_gulped', B_WORDS.gulped); pop('(' + l + ')', m.x + m.sx * w.R * 5, m.y - w.R * 0.5, '#fff59a', 0.7); G.pops[G.pops.length - 1].chat = true; Voice.say(l, 'billy'); }
    if (g.t > 1.0) { w.kick = false; w.puff = lerp(w.puff, 1.1, Math.min(1, dt * 8)); w.bulge = clamp((g.t - 1.0) / 0.45, 0, 1); }
    if (g.t > 1.5) {
      g.ph = 2;
      if (g.last) { w.gmood = 'chew'; w.bulge = null; SFX.burp(); pop('BURRRP!', m.x, m.y - w.R * 3, '#b9ff8a', 1.6); burst(m.x, m.y, '#ffd83a', 12, 0.8); const b = draw('b_burp', B_WORDS.burp); Voice.say(b, 'giant'); }
      else { w.gmood = 'yuck'; SFX.bad(); }
    }
  }
  if (g.ph === 2) {
    if (g.last) { if (g.t > 2.4) finishRun(); return; }
    w.bulge = clamp(1 - (g.t - 1.5) / 0.3, 0, 1); w.puff = lerp(w.puff, 1.35, Math.min(1, dt * 10)); // it's coming back UP
    if (g.t > 1.85) { // PTOOEY!
      w.bulge = null; w.gmood = null; w.puff = 1; w.t = 0;
      B.x = clamp(m.x, W * 0.08, W * 0.92); B.y = clamp(m.y - U * 4, U * 15, GYs - U * 8);
      B.face = m.sx; B.vx = m.sx * U * 85; B.vy = -U * 75; R.knock = 0.45; B.dizzy = 1.8; B.sq = 1;
      T.x = B.x + m.sx * U * 25; T.y = B.y - U * 15;
      pop('PTOOEY!', m.x, m.y - U * 5, '#ff9ec0', 1.6); SFX.boing();
      burst(m.x, m.y, '#ffd83a', 16, 1.2); burst(m.x, m.y, '#9fdcff', 8, 1);
      chat(draw('b_spat', B_WORDS.spat), m.x, m.y - U * 14, '#fff', 0.8);
      R.gulp = null; R.inv = 2.2;
    }
  }
}

// ---------- update ----------
function wormMood(w) {
  if (w.gmood) return w.gmood;
  if (w.state === 'chew') return 'chew';
  if (w.state === 'peek') return 'angry';
  if (w.dead) return 'dead';
  if (!edible(w)) return 'angry';
  const near = Math.hypot(B.x - w.x, B.y - (w.head ? w.head.y : GYs)) < billyW(R.k) * 1.6;
  return near || sizzling() || w.state === 'hide' ? 'scared' : 'happy';
}
function updateWorm(w, dt) {
  w.t += dt;
  const bw = billyW(R.k), near = Math.abs(B.x - w.x) < bw * 1.2 && B.y < GYs;
  // the sizzle is about to end: worms that will turn dangerous flash red as a warning
  const ending = sizzling() && R.sizzle < 1.8 && w.tier >= R.k && w.type !== 'balloon' && w.type !== 'hotdog';
  w.danger = !edible(w) || (ending && Math.floor(G.t * 8) % 2 === 0);
  w.mood = wormMood(w);
  w.lean = w.danger ? clamp((B.x - w.x) / (W * 0.25), -1, 1) * 0.7 : w.mood === 'scared' ? -Math.sign(B.x - w.x) * 0.4 : Math.sin(G.t * 0.8 + w.ph) * 0.2;
  switch (w.type) {
    case 'pop': case 'crawl':
      if (w.state === 'peek') { // just the angry eyes poke out, the hole shakes: you've been warned
        w.up = Math.min(1, w.R * 2.6 / w.len) * eOut(Math.min(1, w.t / 0.2));
        if (w.hole) w.hole.shake = 1;
        if (Math.random() < dt * 12) burst(w.x + rnd(-1, 1) * U * 3, GYs, '#a96a38', 1, 0.4);
        if (w.t > 0.8) { w.state = 'rise'; w.t = 0; SFX.rise(); }
      } else if (w.state === 'rise') { w.up = Math.min(1, w.up + dt / 0.35); if (w.up >= 1) { w.state = 'idle'; w.t = 0; if (w.type === 'crawl') w.shape = 'crawl'; } }
      else if (w.state === 'idle') {
        if (w.type === 'crawl') {
          w.layT = Math.min(1, w.layT + dt / 0.35);
          const ed = !w.danger, sp = U * (ed ? 10 : 7.5) * (1 + R.day * 0.1);
          if (!ed) w.dir = Math.sign(B.x - w.x) || w.dir;            // big ones stalk Billy
          else if (near) w.dir = Math.sign(w.x - B.x) || w.dir;       // little ones run away
          const fast = ed && near ? 1.8 : 1;
          w.cph += dt * 7 * fast; w.x += w.dir * sp * dt * fast * (0.6 + 0.4 * Math.max(0, Math.sin(w.cph)));
          if (w.hole && Math.abs(w.x - w.hole.x) > w.len * 0.6) { if (w.hole.busy === w) w.hole.busy = null; w.hole = null; }
          if (w.x < -w.len || w.x > W + w.len) w.dead = true;
        }
        // Rule Number One: little worms look up, and dive if they spot Billy overhead
        w.lookT -= dt;
        if (w.lookT <= 0) { w.look = w.look ? 0 : 1; w.lookT = w.look ? 0.8 : rnd(1.0, 2.2); }
        if (!w.danger && !sizzling() && w.look && near && B.y < GYs - w.len * 1.8 && w.type === 'pop') { // swoop in LOW and they don't see you
          w.state = 'hide'; w.t = 0; chat(draw('b_lookup', B_WORDS.lookup), w.x, GYs - w.len - U * 6, '#bfe6ff', 0.8); SFX.rise();
        } else if (!w.danger && !w.fibbed && near && Math.random() < dt * 1.2) {
          w.fibbed = true; chat(draw('b_fib', B_WORDS.fib), w.x, GYs - w.len - U * 8, '#fff', 0.7);
        }
        if (w.t > w.dur && w.type === 'pop') { w.state = 'sink'; w.t = 0; }
        if (w.t > w.dur && w.type === 'crawl') {
          const h = HOLES.find(h => !h.busy && Math.abs(h.x - w.x) < U * 5);
          if (h) { w.x = h.x; w.hole = h; h.busy = w; w.state = 'sink'; w.t = 0; w.shape = 'up'; }
        }
      } else if (w.state === 'hide' || w.state === 'sink') {
        w.up = Math.max(0, w.up - dt / (w.state === 'hide' ? 0.14 : 0.3));
        if (w.up <= 0) { w.dead = true; if (w.hole && w.hole.busy === w) w.hole.busy = null; }
      } else if (w.state === 'chew' && !(R.gulp && R.gulp.w === w) && w.t > 0.7) { w.state = 'sink'; w.t = 0; w.shape = 'up'; w.up = 1; }
      break;
    case 'jump':
      if (w.state === 'chew') { if (!(R.gulp && R.gulp.w === w) && w.t > 0.4) w.state = 'air'; break; }
      w.vy += w.g * dt; w.x += w.vx * dt; w.y += w.vy * dt;
      w.trail.push({ x: w.x, y: w.y }); if (w.trail.length > 90) w.trail.shift();
      if (w.y > GYs + w.len * 1.1 && w.vy > 0) w.dead = true;
      if (w.y > GYs && w.vy > 0 && !w.splashed) { w.splashed = true; burst(w.x, GYs, '#a96a38', 8, 0.6); }
      break;
    case 'balloon': case 'hotdog':
      w.x += w.vx * dt; w.y = w.y0 + Math.sin(w.t * 2.2) * U * 3;
      if (w.x < -U * 25 || w.x > W + U * 25) w.dead = true;
      break;
    case 'lunge':
      // a full second+ of rumbling first; then it shoots up in ONE direction (no homing)
      if (w.state === 'warn') { w.hole.shake = 1; if (Math.random() < dt * 25) burst(w.x + rnd(-1, 1) * U * 4, GYs, '#a96a38', 1, 0.5); if (w.t > Math.max(1.0, 1.4 - R.day * 0.06)) { w.state = 'up'; w.t = 0; w.lean0 = clamp((B.x - w.x) / (w.len * 0.8), -1, 1) * 0.6; SFX.bad(); SFX.whoosh(); G.shake = 0.45; burst(w.x, GYs, '#a96a38', 18, 1.3); } }
      else if (w.state === 'up') { w.lean = w.lean0; w.up = eOut(w.t / 0.22); if (w.t > 0.22) { w.state = 'hold'; w.t = 0; } }
      else if (w.state === 'hold' || w.state === 'chew') { w.up = 1; w.lean = w.lean0; if (w.state === 'chew' ? !(R.gulp && R.gulp.w === w) && w.t > 0.6 : w.t > 0.8) { w.state = 'down'; w.t = 0; } }
      else if (w.state === 'down') { w.up = 1 - eOut(w.t / 0.4); if (w.t > 0.4) { w.dead = true; w.hole.busy = null; w.hole.shake = 0; } }
      break;
  }
  if (w.type !== 'hotdog') wormGeom(w);
  else w.head = { x: w.x, y: w.y };
}
function updateBilly(dt) {
  const w = billyW(R.k), vmax = U * (115 - R.k * 7);
  if (R.knock > 0) { // bounced or spat out: fly with the knock for a moment
    R.knock -= dt; B.vx *= Math.pow(0.05, dt); B.vy = B.vy * Math.pow(0.05, dt) + U * 60 * dt;
    B.x = clamp(B.x + B.vx * dt, w * 0.45, W - w * 0.45); B.y = clamp(B.y + B.vy * dt, Math.max(U * 14, w * 0.35), GYs - w * 0.3);
    B.tilt = lerp(B.tilt, 0.4 * Math.sign(B.vx || 1), Math.min(1, dt * 8));
    return;
  }
  if (KEYS.size) {
    const kx = (KEYS.has('ArrowRight') || KEYS.has('d') ? 1 : 0) - (KEYS.has('ArrowLeft') || KEYS.has('a') ? 1 : 0);
    const ky = (KEYS.has('ArrowDown') || KEYS.has('s') ? 1 : 0) - (KEYS.has('ArrowUp') || KEYS.has('w') ? 1 : 0);
    if (kx || ky) { T.x = B.x + kx * U * 30; T.y = B.y + ky * U * 30; }
  }
  const minX = w * 0.45, maxX = W - w * 0.45, minY = Math.max(U * 14, w * 0.35), maxY = GYs - w * 0.3;
  T.x = clamp(T.x, minX, maxX); T.y = clamp(T.y, minY, maxY);
  let dvx = (T.x - B.x) * 7, dvy = (T.y - B.y) * 7;
  const m = Math.hypot(dvx, dvy); if (m > vmax) { dvx *= vmax / m; dvy *= vmax / m; }
  const a = Math.min(1, dt * 10);
  B.vx += (dvx - B.vx) * a; B.vy += (dvy - B.vy) * a;
  B.x = clamp(B.x + B.vx * dt, minX, maxX); B.y = clamp(B.y + B.vy * dt, minY, maxY);
  if (Math.abs(B.vx) > U * 4) B.face = Math.sign(B.vx);
  B.tilt = lerp(B.tilt, clamp(B.vy / vmax, -1, 1) * 0.35 * B.face, Math.min(1, dt * 8));
}
function updateBillyFace(dt) {
  const speed = Math.hypot(B.vx, B.vy);
  B.flapPh += dt * (10 + speed / U * 0.12);
  B.blinkT -= dt; if (B.blinkT < -0.12) B.blinkT = rnd(2, 4.5);
  B.chew = Math.max(0, B.chew - dt); B.sq = Math.max(0, B.sq - dt * 4);
  if (B.gulp >= 0) { B.gulp += dt / 0.45; if (B.gulp > 1) { B.gulp = -1; B.belly = 1; } }
  B.belly = Math.max(0, B.belly - dt * 1.5);
  B.dizzy = Math.max(0, (B.dizzy || 0) - dt);
  if (!R || G.state !== 'play') { B.open = lerp(B.open, 0, Math.min(1, dt * 10)); return; }
  // look at (and open up for) the nearest snack; widen eyes if something big is close
  const bp = beakPoint(), bw = billyW(R.k);
  let tgt = null, td = 1e9, danger = 1e9;
  for (const w of R.worms) {
    if (!w.head || w.dead || w.state === 'hide') continue;
    const d = Math.hypot(w.head.x - bp.x, w.head.y - bp.y);
    if (edible(w)) { if (d < td) { td = d; tgt = w.head; } } else if (w.type !== 'lunge' || w.state !== 'warn') danger = Math.min(danger, d);
  }
  const want = B.chew > 0 ? Math.abs(Math.sin(B.chew * 25)) * 0.35 : tgt ? clamp(1.5 - td / (bw * 0.9), 0, 1) : 0;
  B.open = lerp(B.open, want, Math.min(1, dt * 14));
  B.excited = B.open > 0.35; B.scared = danger < bw * 0.9;
  if (tgt) B.look = { x: (tgt.x - B.x) * B.face, y: tgt.y - B.y }; else B.look = { x: 1, y: B.vy / (U * 100) };
}
function update(dt) {
  if (G.freeze > 0) { G.freeze -= dt; return; } // hit-stop: freeze the world for a split second on a chomp
  G.t += dt; G.st += dt;
  if (G.stamp) { G.stamp.t += dt; if (G.stamp.t > 2) G.stamp = null; }
  for (const f of G.fx) { f.t += dt; f.x += f.vx * dt; f.y += f.vy * dt; f.vy += U * 120 * dt; f.r += f.vr * dt; }
  G.fx = G.fx.filter(f => f.t < f.life);
  for (const p of G.pops) p.t += dt;
  G.pops = G.pops.filter(p => p.t < 1.3);
  if (G.say) { G.say.t += dt; if (G.say.t > G.say.dur + 0.5) G.say = null; }
  G.shake = Math.max(0, G.shake - dt * 2.5);
  for (const h of HOLES) if (!(h.busy && h.busy.type === 'lunge' && h.busy.state === 'warn')) h.shake = 0;
  updateBillyFace(dt);
  if (G.state === 'title') { // Billy flies about on his own
    const px = B.x;
    B.x = W * 0.5 + Math.sin(G.t * 0.7) * W * 0.25; B.y = H * 0.56 + Math.sin(G.t * 1.3) * H * 0.05; B.face = B.x > px ? 1 : -1;
    B.open = Math.max(0, Math.sin(G.t * 1.7)) * 0.8; B.excited = B.open > 0.4;
    return;
  }
  if (G.state !== 'play' || !R) return;

  R.comboT = Math.max(0, R.comboT - dt);
  R.inv = Math.max(0, R.inv - dt);
  if (R.sizzle > 0) { R.sizzle -= dt; if (R.sizzle <= 0) { R.inv = Math.max(R.inv, 1.2); G.stamp = { text: 'SIZZLE OVER!', t: 0, color: '#ff8a3c' }; if (AUD.ctx) Music.setMode('happy'); } }
  R.growT = Math.max(0, R.growT - dt);
  R.tummyPulse = Math.max(0, R.tummyPulse - dt);
  if (R.growWait > 0 && (R.growWait -= dt) <= 0 && R.tummy >= R.need) grow();
  R.shown += (R.score - R.shown) * Math.min(1, dt * 10); if (Math.abs(R.score - R.shown) < 1) R.shown = R.score;
  for (const s of R.slurps) { s.t += dt; if (s.t > 0.3 && !s.done) { s.done = true; B.gulp = 0; SFX.gulp2(); } }
  R.slurps = R.slurps.filter(s => s.t < 0.32);
  if (R.gulp) { updateGulp(dt); if (G.state !== 'play') return; }
  else updateBilly(dt);

  R.spawnT -= dt;
  const cap = 4 + R.day + Math.floor(R.k / 2);
  if (R.spawnT <= 0) { R.spawnT = Math.max(0.4, 0.95 - R.day * 0.08 - R.k * 0.03) * rnd(0.7, 1.3); if (R.worms.filter(w => w.type !== 'lunge').length < cap) spawn(); }
  R.lungeT -= dt;
  if (R.lungeT <= 0) { R.lungeT = Math.max(3.5, rnd(7, 11) - R.day * 0.8 - R.k * 0.3); spawnLunge(); }

  for (const w of R.worms) updateWorm(w, dt);
  if (!R.gulp) {
    const big = billyCircles(1.12), small = billyCircles(0.72);
    for (const w of R.worms) {
      if (w.dead || w.state === 'chew' || w.state === 'hide' || w.state === 'peek' || (w.type === 'lunge' && w.state === 'warn')) continue;
      if (edible(w)) { if (touches(big, w)) eat(w); continue; }
      if (R.inv > 0) continue;
      if (touchHead(small, w)) { gulped(w); break; }
      if (!(R.knock > 0)) { const p = touchBody(small, w); if (p) bump(p, w); }
    }
  }
  R.worms = R.worms.filter(w => !w.dead);
}
// does Billy touch this worm? (worm = chain of circles along its spine + its head)
function touches(cs, w) {
  if (w.type === 'hotdog') return cs.some(c => Math.hypot(c.x - w.x, c.y - w.y) < c.r + w.len * 0.5);
  const hr = w.R * 1.25;
  for (const c of cs) {
    if (w.head.y < GYs + w.R && Math.hypot(c.x - w.head.x, c.y - w.head.y) < c.r + hr * 0.9) return true;
    for (let i = 2; i < WN; i += 2) {
      const p = w.pts[i]; if (p.y > GYs + w.R * 0.3) continue;
      if (Math.hypot(c.x - p.x, c.y - p.y) < c.r + radAt(w, i) * 0.85) return true;
    }
  }
  return false;
}
// only a big worm's head (its mouth) can eat Billy
function touchHead(cs, w) {
  if (!w.head || w.head.y > GYs + w.R) return false;
  const hr = w.R * 1.25 * 0.85;
  return cs.some(c => Math.hypot(c.x - w.head.x, c.y - w.head.y) < c.r + hr);
}
function touchBody(cs, w) {
  if (!w.pts) return null;
  for (let i = 2; i < WN - 3; i++) {
    const p = w.pts[i]; if (p.y > GYs + w.R * 0.3) continue;
    for (const c of cs) if (Math.hypot(c.x - p.x, c.y - p.y) < c.r + radAt(w, i) * 0.8) return p;
  }
  return null;
}
function finishRun() {
  R.gulp = null; R.overLine = draw('b_over', B_WORDS.over);
  R.newBest = R.score > best;
  if (R.newBest) { best = R.score; try { localStorage.setItem('brk_best', best); } catch (e) { } }
  if (AUD.ctx) Music.setMode('hungry');
  setState('over'); SFX.bad();
  setTimeout(() => Voice.say(R.overLine, 'narrator'), 400);
}
