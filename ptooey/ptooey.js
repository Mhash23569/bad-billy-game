'use strict';
/* PTOOEY! The Worms Strike Back — game logic (physics, launcher, Billy, powers, scoring).
   Drawing lives in ptooey-draw.js. Physics: Matter.js. */
const { Engine, Bodies, Body, Composite, Events } = Matter;
const WW = 1600, WH = 900;
const ANCH = { x: 252, y: 598 };          // the giant worm's mouth
const HOLE = { x1: 860, x2: 980 };         // worm hole in the ground — Billy falls in = GULP
const CAT = { block: 1, shot: 2, pan: 4 };
const VMAX = 24, PULL = 120;               // launch speed (px/step) and pull-back distance at full power
const GRAV = 0.001 * Math.pow(1000 / 60, 2); // Matter's gravity per step², for the aim preview
const SPEC = {
  wood: { hp: 6, pts: 300, dens: 0.002 },
  box: { hp: 4, pts: 200, dens: 0.0012 },
  esky: { hp: 14, pts: 500, dens: 0.004 },
  acorn: { hp: 3, pts: 100, dens: 0.002 },
};
const WORM = {
  W: { who: 'wazza', img: 'wazza_scared', r: 28, dens: 0.004, name: 'WAZZA', power: 'Tap mid-air: WIGGLE BOOST' },
  B: { who: 'bazza', img: 'bazza', r: 32, dens: 0.012, name: 'BAZZA', power: 'Tap mid-air: BOWLING BALL SLAM' },
  S: { who: 'shazza', img: 'shazza', r: 28, dens: 0.004, name: 'SHAZZA', power: 'Tap mid-air: KICK THE FOOTY' },
};

const G = { state: 'loading', t: 0, st: 0, level: 0, fx: [], pops: [], say: null, wsay: null, shake: 0, stamp: null };
let P = null; // the level being played

// ---------- save ----------
const SV = { stars: [], best: [] };
try { Object.assign(SV, JSON.parse(localStorage.getItem('ptooey_save') || '{}')); } catch (e) { }
for (let i = 0; i < LEVELS.length; i++) { SV.stars[i] = SV.stars[i] || 0; SV.best[i] = SV.best[i] || 0; }
function saveSV() { try { localStorage.setItem('ptooey_save', JSON.stringify(SV)); } catch (e) { } }
const unlocked = i => i === 0 || SV.stars[i - 1] > 0;

// ---------- camera: fixed 1600x900 world scaled to fit ----------
const CAM = { s: 1, ox: 0, oy: 0 };
function onResize() {
  const s = LAND ? Math.min(W / WW, H / 640) : W / WW;
  CAM.s = s; CAM.ox = (W - WW * s) / 2;
  CAM.oy = LAND ? H - WH * s : H * 0.6 - 600 * s;
}
const sx = x => CAM.ox + x * CAM.s, sy = y => CAM.oy + y * CAM.s;

function setState(s) { G.state = s; G.st = 0; }
function pop(s, x, y, color, big) { G.pops.push({ s, x, y, t: 0, color: color || C.yellow, big }); }
function billySay(text) { G.say = { text, t: 0, dur: Math.max(2.2, Voice.say(text, 'billy') || 2) }; }
function wormSay(text, who) { G.wsay = { text, t: 0 }; Voice.say(text, who); }
function burst(x, y, color, n = 10, sp = 6) {
  for (let i = 0; i < n; i++) G.fx.push({ x, y, vx: rnd(-sp, sp), vy: rnd(-sp * 1.3, sp * 0.4), r: rnd(0, 6.3), vr: rnd(-0.3, 0.3), t: 0, life: rnd(0.7, 1.3), color, s: rnd(6, 14) });
}

// ---------- level setup ----------
function startLevel(i) {
  G.level = i; Voice.stop();
  const L = LEVELS[i];
  const engine = Engine.create();
  engine.positionIterations = 10; engine.velocityIterations = 8;
  P = {
    engine, L, queue: L.worms.split(''), cur: null, phase: 'ready', pt: 0, acc: 0,
    score: 0, shot: null, blocks: [], billy: null, billyStart: null, billyOut: false, gulp: null,
    look: { s: 'away', t: 0, dur: L.look[0] }, pan: null, hitCool: 0, hitThisTurn: false,
    grace: 1.0, aimT: 0, dobbed: false, flyT: 0, settle: 0, powered: false, toBreak: new Set(), doneT: -1, win: false, drag: null,
  };
  Composite.add(engine.world, Bodies.rectangle(800, GY + 100, 5000, 200, { isStatic: true, friction: 0.9, label: 'ground' }));
  for (const p of L.parts) addPart(p);
  Events.on(engine, 'collisionStart', onCollide);
  G.fx = []; G.pops = []; G.say = null; G.wsay = null; G.stamp = null;
  loadNext();
  setState('play');
  if (AUD.ctx) Music.setMode('happy');
  P.startLineAt = 0.9;
}
function addPart(p) {
  let b;
  if (p.t === 'billy') {
    b = Bodies.rectangle(p.x, p.y, 86, 170, { chamfer: { radius: 30 }, density: 0.0035, friction: 0.9, label: 'billy' });
    P.billy = b; P.billyStart = { x: p.x, y: p.y };
  } else if (p.t === 'branch') b = Bodies.rectangle(p.x, p.y, p.w, p.h, { isStatic: true, friction: 0.9, label: 'branch' });
  else if (p.t === 'acorn') b = Bodies.circle(p.x, p.y, p.r, { density: SPEC.acorn.dens, friction: 0.6, restitution: 0.3, label: 'acorn' });
  else b = Bodies.rectangle(p.x, p.y, p.w, p.h, { density: SPEC[p.t].dens, friction: 0.7, label: p.t });
  b.plugin = { kind: p.t, w: p.w, h: p.h, r: p.r, hp: SPEC[p.t] ? SPEC[p.t].hp : null, max: SPEC[p.t] ? SPEC[p.t].hp : 1, flash: 0 };
  if (SPEC[p.t]) P.blocks.push(b);
  if (p.t === 'branch') (P.branches = P.branches || []).push(b);
  Composite.add(P.engine.world, b);
  return b;
}
function loadNext() {
  if (!P.queue.length) return false;
  P.cur = P.queue.shift(); P.phase = 'ready'; P.pt = 0;
  P.hitThisTurn = false; P.aimT = 0; P.dobbed = false; P.powered = false; P.shot = null;
  return true;
}

// ---------- damage ----------
function onCollide(ev) {
  if (!P) return;
  for (const pr of ev.pairs) {
    const a = pr.bodyA, b = pr.bodyB;
    const rv = Math.hypot(a.velocity.x - b.velocity.x, a.velocity.y - b.velocity.y);
    if ((a.label === 'pan' || b.label === 'pan') && rv > 2) { SFX.clang(); pop('CLANG!', (a.position.x + b.position.x) / 2, (a.position.y + b.position.y) / 2 - 40, '#fff'); continue; }
    if (P.grace > 0) continue;
    if ((a.label === 'shot' || b.label === 'shot') && rv > 4) SFX.thud();
    hurt(a, b, rv); hurt(b, a, rv);
  }
}
function hurt(self, other, rv) {
  const k = self.plugin && self.plugin.kind;
  if (!k || k === 'branch') return;
  const m = other.isStatic ? self.mass : other.mass;
  const dmg = Math.max(0, rv - 2.5) * 2 * m / (m + self.mass);
  if (dmg <= 0) return;
  if (k === 'billy') { if (dmg > 2) billyHit(); return; }
  if (self.plugin.hp == null) return;
  self.plugin.hp -= dmg; self.plugin.flash = 0.15;
  if (self.plugin.hp <= 0) P.toBreak.add(self);
}
function billyHit() {
  if (P.billyOut || P.hitCool > 0) return;
  P.hitCool = 1.4;
  const b = P.billy.position;
  burst(b.x, b.y - 40, '#ffd83a', 12, 7);
  if (!P.hitThisTurn) { P.hitThisTurn = true; P.score += 250; pop('+250', b.x, b.y - 120); }
  SFX.squawk();
  billySay(draw('p_hit', P_WORDS.hit));
}
function breakBody(b) {
  Composite.remove(P.engine.world, b);
  P.blocks.splice(P.blocks.indexOf(b), 1);
  const k = b.plugin.kind, s = SPEC[k];
  P.score += s.pts; pop('+' + s.pts, b.position.x, b.position.y - 20);
  const col = { wood: '#c98b4f', box: '#e8523f', esky: '#6fb8e8', acorn: '#a8692f' }[k];
  burst(b.position.x, b.position.y, col, k === 'esky' ? 16 : 10, k === 'esky' ? 8 : 6);
  if (k === 'esky') { burst(b.position.x, b.position.y, '#ffffff', 8, 7); pop('ICE ICE BABY', b.position.x, b.position.y - 60, '#bfe6ff'); }
  if (k === 'box') burst(b.position.x, b.position.y, '#ffffff', 5, 5);
  SFX.crack(k);
}

// ---------- launching ----------
function aimInfo() {
  const d = P.drag; if (!d) return { k: 0, px: ANCH.x, py: ANCH.y, vx: 0, vy: 0 };
  let dx = d.x - d.x0, dy = d.y - d.y0;
  const len = Math.hypot(dx, dy) || 1, full = clamp(Math.min(W, H) * 0.3, 80, 220);
  const k = Math.min(1, len / full); dx /= len; dy /= len;
  return { k, px: ANCH.x + dx * k * PULL, py: ANCH.y + dy * k * PULL, vx: -dx * k * VMAX, vy: -dy * k * VMAX };
}
function fire() {
  const a = aimInfo(); P.drag = null;
  if (a.k < 0.15) return;
  const w = WORM[P.cur];
  const b = Bodies.circle(ANCH.x, ANCH.y, w.r, {
    density: w.dens, friction: 0.5, restitution: 0.25, frictionAir: 0, label: 'shot',
    collisionFilter: { category: CAT.shot, mask: CAT.block | CAT.pan | CAT.shot },
  });
  b.plugin = { kind: 'shot', worm: P.cur, img: w.img };
  Body.setVelocity(b, { x: a.vx, y: a.vy });
  Body.setAngularVelocity(b, a.vx * 0.012);
  Composite.add(P.engine.world, b);
  P.shot = b; P.trail = []; P.phase = 'fly'; P.flyT = 0; P.settle = 0; P.chomp = 0.35;
  SFX.ptooey();
  pop('PTOOEY!', ANCH.x + 40, ANCH.y - 70, '#ff9ec0', true);
  wormSay(draw('p_l_' + w.who, P_WORDS.launch[w.who]), w.who);
  if (!P.billyOut) {
    if (P.look.s === 'watch') raisePan();
    else if (P.look.s === 'away') { P.score += 500; const bp = P.billy.position; pop(draw('p_sneaky', P_WORDS.sneaky) + ' +500', bp.x, bp.y + 150, '#b6f7a0', true); }
  }
}
function raisePan() {
  const bp = P.billy.position;
  const b = Bodies.circle(bp.x - 95, bp.y - 25, 50, { isStatic: true, restitution: 0.7, label: 'pan', collisionFilter: { category: CAT.pan, mask: CAT.shot } });
  Composite.add(P.engine.world, b);
  P.pan = { b, t: 0, dur: 2.6 };
  SFX.clang();
  setTimeout(() => { if (P && P.pan && P.pan.b === b) billySay(draw('p_shield', P_WORDS.shield)); }, 250);
}
function power() {
  const b = P.shot; if (!b || P.powered || P.flyT > 5) return;
  P.powered = true;
  const v = b.velocity, w = WORM[P.cur];
  wormSay(draw('p_p_' + w.who, P_WORDS.power[w.who]), w.who);
  if (P.cur === 'W') { Body.setVelocity(b, { x: v.x * 1.7 + 3, y: v.y * 1.2 - 3 }); burst(b.position.x, b.position.y, '#f7b6cf', 8, 4); SFX.rise(); }
  else if (P.cur === 'B') { Body.setVelocity(b, { x: v.x * 0.35, y: 26 }); Body.setDensity(b, 0.03); SFX.slam(); }
  else {
    const l = Math.hypot(v.x, v.y) || 1, dx = v.x / l, dy = v.y / l * 0.6; // footy goes where she's heading, a bit flatter
    const ball = Bodies.circle(b.position.x + dx * 45, b.position.y + dy * 45, 14, {
      density: 0.02, restitution: 0.8, frictionAir: 0, label: 'ball', collisionFilter: { category: CAT.shot, mask: CAT.block | CAT.pan | CAT.shot },
    });
    ball.plugin = { kind: 'ball' };
    Body.setVelocity(ball, { x: dx * 24, y: dy * 24 - 3 });
    Composite.add(P.engine.world, ball);
    Body.setVelocity(b, { x: -v.x * 0.3, y: v.y });
    SFX.kick();
  }
}

// ---------- per-frame update ----------
function physics(dt) {
  P.acc += dt; let n = 0;
  while (P.acc >= 1 / 60 && n < 4) { Engine.update(P.engine, 1000 / 60); P.acc -= 1 / 60; n++; postStep(); }
  if (n === 4) P.acc = 0;
}
function postStep() {
  for (const b of P.toBreak) breakBody(b);
  P.toBreak.clear();
  for (const b of Composite.allBodies(P.engine.world)) {
    if (b.isStatic) continue;
    const q = b.position;
    if (q.x < -250 || q.x > WW + 250 || q.y > WH + 150) {
      Composite.remove(P.engine.world, b);
      const i = P.blocks.indexOf(b); if (i >= 0) P.blocks.splice(i, 1);
      if (b === P.billy && !P.billyOut) billyOut('gone');
    }
  }
  if (P.pan) Body.setPosition(P.pan.b, { x: P.billy.position.x - 95, y: P.billy.position.y - 25 });
  if (P.grace > 0 || P.billyOut) return;
  const q = P.billy.position;
  if (q.x > HOLE.x1 && q.x < HOLE.x2 && q.y > GY - 140) return gulpBilly();
  if (q.y > P.billyStart.y + 150 || q.y > GY - 100) billyOut('fell');
}
function billyOut(how) {
  P.billyOut = true; P.score += 5000; G.shake = 0.5;
  G.stamp = { text: "BILLY'S OUT!", t: 0, color: C.green };
  SFX.win();
  if (how !== 'gulp') billySay(draw('p_out', P_WORDS.out));
  dropPan();
}
function gulpBilly() {
  Composite.remove(P.engine.world, P.billy);
  P.gulp = { t: 0, x: (HOLE.x1 + HOLE.x2) / 2 };
  P.score += 3000; pop('GULP! +3000', P.gulp.x, GY - 260, '#ff9ec0', true);
  billyOut('gulp');
  G.stamp = { text: 'GULP!!', t: 0, color: '#ff7fa6' };
  SFX.gulp();
  setTimeout(() => { if (P && P.gulp) billySay(draw('p_gulp', P_WORDS.gulp)); }, 700);
}
function dropPan() { if (P.pan) { Composite.remove(P.engine.world, P.pan.b); P.pan = null; } }
function stepLook(dt) {
  const L = P.look; L.t += dt;
  if (L.s === 'away' && L.t > L.dur) { L.s = 'turn'; L.t = 0; L.dur = 0.6; }
  else if (L.s === 'turn' && L.t > L.dur) { L.s = 'watch'; L.t = 0; L.dur = P.L.look[1] * rnd(0.85, 1.2); }
  else if (L.s === 'watch' && L.t > L.dur) { L.s = 'away'; L.t = 0; L.dur = P.L.look[0] * rnd(0.8, 1.25); }
}
function anyMoving() {
  for (const b of Composite.allBodies(P.engine.world)) {
    if (b.isStatic) continue;
    if (b.speed > 0.35 || Math.abs(b.angularVelocity) > 0.02) return true;
  }
  return false;
}
function endTurn() {
  P.shot = null; P.wsayDone = true;
  if (P.billyOut) return finish(true);
  if (!P.hitThisTurn) billySay(draw('p_miss', P_WORDS.miss));
  if (!loadNext()) finish(false);
}
function finish(win) {
  P.phase = 'done'; P.win = win; P.doneT = 0;
  const left = P.queue.length;
  if (win) {
    P.bonus = left * 2000; P.score += P.bonus;
    P.stars = P.gulp ? 3 : Math.min(3, 1 + (left >= 1) + (left >= 2));
    SV.stars[G.level] = Math.max(SV.stars[G.level], P.stars);
    SV.best[G.level] = Math.max(SV.best[G.level], P.score);
    saveSV();
  } else {
    P.stars = 0;
    if (AUD.ctx) Music.setMode('hungry');
    setTimeout(() => { if (P && P.phase === 'done' && !P.win) billySay(draw('p_brag', ['Ha! Too easy! Who\'s next?', 'Is that it? I\'ve had scarier brekkies!', 'Better luck next time, ya squiggles!', 'King of the tree, baby! KING!'])); }, 300);
  }
}
function update(dt) {
  G.t += dt; G.st += dt;
  if (G.stamp) G.stamp.t += dt;
  for (const f of G.fx) { f.t += dt; f.x += f.vx * dt * 60; f.y += f.vy * dt * 60; f.vy += 0.35 * dt * 60; f.r += f.vr; }
  G.fx = G.fx.filter(f => f.t < f.life);
  for (const p of G.pops) p.t += dt;
  G.pops = G.pops.filter(p => p.t < 1.4);
  if (G.say) { G.say.t += dt; if (G.say.t > G.say.dur + 0.4) G.say = null; }
  if (G.wsay) { G.wsay.t += dt; if (G.wsay.t > 1.8) G.wsay = null; }
  G.shake = Math.max(0, G.shake - dt * 3);
  if (G.state !== 'play' || !P) return;

  physics(dt);
  for (const b of P.blocks) b.plugin.flash = Math.max(0, b.plugin.flash - dt);
  P.grace = Math.max(0, P.grace - dt);
  if (P.grace === 0 && !P.graceDone) { P.graceDone = true; if (!P.billyOut) P.billyStart = { x: P.billy.position.x, y: P.billy.position.y }; }
  P.hitCool = Math.max(0, P.hitCool - dt);
  P.chomp = Math.max(0, (P.chomp || 0) - dt);
  if (P.startLineAt > 0) { P.startLineAt -= dt; if (P.startLineAt <= 0) billySay(draw('p_start', P_WORDS.start)); }
  if (P.gulp) P.gulp.t += dt;
  if (P.pan) { P.pan.t += dt; if (P.pan.t > P.pan.dur) dropPan(); }
  if (!P.billyOut) stepLook(dt);
  P.pt += dt;

  switch (P.phase) {
    case 'ready': case 'aim':
      if (P.billyOut && !P.drag) { P.settle += dt; if (P.settle > 1.2) { P.queue.unshift(P.cur); finish(true); } break; }
      if (P.phase === 'ready') { if (P.pt > 0.55) { P.phase = 'aim'; P.pt = 0; } break; }
      P.aimT += dt; // aiming: acorns dob on you if you dawdle
      if (P.aimT > 5 && !P.dobbed && !P.billyOut) {
        const ac = P.blocks.filter(b => b.plugin.kind === 'acorn');
        if (ac.length) {
          P.dobbed = true; const a = ac[Math.floor(Math.random() * ac.length)];
          P.dobber = { b: a, t: 0, text: draw('p_dob', P_WORDS.dobber) };
          Voice.say(P.dobber.text, 'shazza');
          P.look.s = 'turn'; P.look.t = 0; P.look.dur = 0.4;
        }
      }
      break;
    case 'fly':
      P.flyT += dt;
      if (P.shot && P.flyT < 4 && (P.tf = (P.tf || 0) + 1) % 4 === 0) P.trail.push({ x: P.shot.position.x, y: P.shot.position.y });
      if (P.flyT > 1.2 && !anyMoving()) P.settle += dt; else P.settle = 0;
      if (P.settle > 0.6 || P.flyT > 10) endTurn();
      break;
    case 'done':
      P.doneT += dt;
      if (P.doneT > (P.win ? 2.6 : 2.2)) { setState('end'); if (P.win) SFX.perfect(); }
      break;
  }
  if (P.dobber) { P.dobber.t += dt; if (P.dobber.t > 2.4) P.dobber = null; }
}
