'use strict';
/* BILLY'S FLYING BREKKIE — rules. Tap to flap. The world scrolls left; little worms leap out of holes (snatch them
   mid-air), Big Gazza rears up from the ground or dangles from branches (fly through the gaps).
   World coords: x grows to the right, CAM is the world x of the screen's left edge. */
const G = { state: 'loading', t: 0, st: 0, fx: [], pops: [], say: null, shake: 0, stamp: null, freeze: 0 };
let R = null;
const B = { x: 0, y: 0, vy: 0, face: 1, tilt: 0, open: 0, chew: 0, gulp: -1, belly: 0, flapPh: 0, flapK: 0, blinkT: 2, look: { x: 1, y: 0 }, excited: false, scared: false, sq: 0, dizzy: 0 };
let GYs = 0, CAM = 0, SLOT = 0, DECO = 0;
let best = (() => { try { return +localStorage.getItem('fly_best') || 0; } catch (e) { return 0; } })();
const say = k => draw('f_' + k, F_WORDS[k]);
const WPAL_GOLD = { ol: '#6b4a00', base: '#f0b818', mid: '#ffd95a', hi: '#fffbe0', ring: '#c98f00', saddle: '#ffe9a0', head: ['#fff6c8', '#ffd95a', '#e0a400'] };

function onResize() {
  GYs = Math.round(H * (LAND ? 0.84 : 0.86));
  SLOT = W * (LAND ? 0.3 : 0.27);
  if (!R || G.state !== 'play') { B.x = CAM + SLOT; B.y = GYs * 0.42; }
}
function setState(s) { G.state = s; G.st = 0; }

// ---------- sizes & physics (relative to the screen, so phones and monitors play alike) ----------
const billyW = () => Math.min(W * 0.22, GYs * 0.2);
const GRAV = () => GYs * 1.9, FLAP = () => GYs * 0.62, MAXFALL = () => GYs * 0.95;
const speed = () => Math.min(W * 0.3, GYs * 0.38) * (1 + Math.min(0.55, (R ? R.gates : 0) * 0.025));
const gateGapX = () => Math.max(W * 0.62, speed() * 2.3);
function billyCircles(k = 1) {
  const w = billyW(), u = BU(w) * k, L = (lx, ly, r) => { const p = billyLocal(B.x, B.y, w, 1, B.tilt, lx, ly); p.r = r * u; return p; };
  return [L(0, 6, 30), L(30, -14, 19), L(64, 2, 13)];
}
const beakPoint = () => billyLocal(B.x, B.y, billyW(), 1, B.tilt, 58, 2);

// ---------- effects ----------
function pop(s, wx, y, color, size = 1, chat) { // stored in screen space so the words don't scroll away
  if (chat && G.pops.some(p => p.chat && p.t < 1)) return;
  G.pops.push({ s, x: wx - CAM, y, t: 0, color: color || C.yellow, size, rot: rnd(-0.15, 0.15), chat });
}
function burst(x, y, color, n = 10, sp = 1, kind = 'chunk') {
  const u = GYs / 100;
  for (let i = 0; i < n; i++) G.fx.push({ x, y, vx: rnd(-1, 1) * u * 40 * sp, vy: rnd(-1.5, 0.3) * u * 40 * sp, r: rnd(0, 6), vr: rnd(-8, 8), t: 0, life: rnd(0.5, 1.0), color, s: rnd(0.8, 1.9) * u * 0.9, kind });
}
function speak(text, who, ref, force) {
  if (!force && G.say && G.say.t < G.say.dur) return;
  if (!force && R && G.t - R.lastSay < 3) return;
  if (R) R.lastSay = G.t;
  G.say = { text, who, ref, t: 0, dur: Math.max(1.5, Voice.say(text, who === 'giant' ? 'giant' : 'billy') || 1.5) };
}
SFX.flap = () => { const A = AUD.ctx; if (!A) return; noiseHit(A.currentTime, 0.1, 900, 0.8, 0.16); tone(420, 0.07, 'triangle', 0.05, 260); };
SFX.hop = () => tone(rnd(480, 620), 0.09, 'sine', 0.06, 320);

// ---------- run setup ----------
function newRun() {
  R = { score: 0, shown: 0, lives: 3, combo: 1, comboT: 0, eaten: 0, gates: 0, made: 0, lastGate: -1, inv: 0, gulp: null,
    ents: [], holes: [], slurps: [], nextGate: 0, lastSay: -9, groundT: 0, best: 0 };
  CAM = 0; B.x = SLOT; B.y = GYs * 0.42; B.vy = 0; B.tilt = 0; B.dizzy = 0; B.gulp = -1; B.open = 0;
  R.nextGate = W * 1.25;
  fillWorms(W * 0.5, R.nextGate - billyW() * 1.2); // a few easy snacks before the first big fella
  G.fx = []; G.pops = []; G.say = null; G.stamp = null;
  if (AUD.ctx) Music.setMode('happy');
  setState('ready');
}
function flap() { B.vy = -FLAP(); B.flapK = 1; B.sq = 1; SFX.flap(); }
function begin() { setState('play'); flap(); setTimeout(() => { if (G.state === 'play') speak(say('start'), 'billy', null, true); }, 300); }

// ---------- level generation ----------
function makeGate(x) {
  const n = R.made++, bw = billyW(), R0 = bw * 0.28, HR = R0 * 1.4;
  const gap = Math.max(bw * 2.4, GYs * (0.52 - Math.min(0.17, n * 0.008)));
  const kind = n < 2 ? 'ground' : n < 5 ? (Math.random() < 0.6 ? 'ground' : 'top') : ['ground', 'top', 'both', 'both'][Math.floor(Math.random() * 4)];
  const mk = (base, headY, dx = 0) => {
    const w = { type: 'giant', gate: n, base, x: x + dx, headY, R: R0, ph: rnd(0, 6), lean: 0, mood: 'idle', puff: 1, passed: false, greeted: false };
    if (base === 'ground') R.holes.push({ x: x + dx, r: R0 * 2.1, big: true });
    giantGeom(w); R.ents.push(w);
  };
  if (kind === 'ground') { const top = n < 2 ? rnd(0.6, 0.7) : rnd(0.38, 0.62); mk('ground', GYs * top + HR); }
  else if (kind === 'top') { const bot = rnd(0.32, 0.55); mk('top', GYs * bot - HR); }
  else {
    const lo = bw * 0.6 + gap / 2, hi = GYs - bw * 0.7 - gap / 2, c = rnd(lo, Math.max(lo, hi));
    mk('top', c - gap / 2 - HR, -R0 * 0.8); mk('ground', c + gap / 2 + HR, R0 * 0.8);
  }
}
function addJumper(x, o = {}) {
  const bw = billyW();
  R.holes.push({ x, r: bw * 0.2, big: false });
  const gold = o.gold != null ? o.gold : Math.random() < 0.07;
  R.ents.push({ type: 'jumper', x, len: bw * rnd(0.55, 0.72), state: 'wait', trig: o.trig != null ? o.trig : rnd(0.5, 0.85),
    apex: o.apex != null ? o.apex : (gold ? rnd(0.15, 0.35) : rnd(0.22, 0.75)) * GYs, gold, tier: 0,
    acc: ACC[Math.floor(Math.random() * ACC.length)], ph: rnd(0, 6), wf: rnd(2.5, 4), mood: 'happy', dir: -1, lean: 0, up: 0, layT: 1, cph: 0, shape: 'up', t: 0 });
}
function fillWorms(x0, x1) {
  const bw = billyW(), span = x1 - x0; if (span < bw * 0.6) return;
  if (span > bw * 2.6 && Math.random() < 0.25) { // a wave: three worms leap one after the other — catch them all for a combo
    const step = Math.min(bw * 0.95, span / 3.2), sx = x0 + (span - step * 2) * Math.random(), apex = rnd(0.3, 0.6) * GYs;
    for (let i = 0; i < 3; i++) addJumper(sx + i * step, { apex: apex + i * GYs * 0.04, trig: 0.75, gold: false });
  } else {
    const n = span > bw * 2 ? (Math.random() < 0.6 ? 2 : 1) : 1;
    for (let i = 0; i < n; i++) addJumper(x0 + span * (n === 1 ? rnd(0.25, 0.75) : (i + rnd(0.2, 0.8)) / n));
  }
  if (Math.random() < 0.1) { // a worm on a balloon, floating high up: big points
    const len = bw * 0.6;
    R.ents.push({ type: 'balloon', x: x0 + span * rnd(0.3, 0.7), y0: GYs * rnd(0.12, 0.35), y: 0, len, tier: 0, acc: 'none', ph: rnd(0, 6), wf: 3, mood: 'happy', shape: 'hang', up: 1, col: Math.floor(Math.random() * 3), t: 0, dir: -1, lean: 0, layT: 1, cph: 0 });
  }
}

// ---------- eating ----------
const edibleEnt = w => (w.type === 'jumper' && (w.state === 'peek' || w.state === 'air')) || w.type === 'balloon';
function eat(w) {
  w.dead = true;
  const bp = beakPoint();
  R.combo = R.comboT > 0 ? Math.min(9, R.combo + 1) : 1; R.comboT = 2.2;
  R.eaten++; B.open = 0; B.chew = 0.4; B.sq = 1;
  G.freeze = 0.05 + Math.min(R.combo, 5) * 0.01; G.shake = Math.max(G.shake, 0.15 + R.combo * 0.03);
  SFX.crunch(R.combo);
  burst(bp.x, bp.y, w.gold ? '#ffd95a' : '#f7a3c4', 10, 0.9); burst(bp.x, bp.y, '#fff', 6, 1.1, 'star');
  let pts = 10 * R.combo;
  if (w.gold) { pts *= 5; burst(bp.x, bp.y, '#ffe14a', 14, 1.4, 'star'); SFX.perfect(); pop('GOLDEN!', bp.x, bp.y - GYs * 0.12, '#ffd95a', 1.4); speak(say('golden'), 'billy', null); }
  if (w.type === 'balloon') { pts += 100; SFX.boing(); burst(w.head.x, w.head.y - w.R * 4, ['#ff6b8a', '#6fb8e8', '#ffd83a'][w.col], 12, 1); pop('POP!', w.head.x, w.head.y - w.R * 5, '#fff', 1.1); speak(say('balloon'), 'billy', null); }
  pop(R.combo > 2 ? 'CHOMP x' + R.combo + '!' : 'CHOMP!', bp.x, bp.y - GYs * 0.06, R.combo > 2 ? '#ffb13b' : '#fff', 1.2 + Math.min(R.combo, 6) * 0.06);
  pop('+' + pts, bp.x + GYs * 0.05, bp.y + GYs * 0.03, R.combo > 2 ? '#ffb13b' : C.yellow, 0.9);
  R.score += pts;
  w.mood = 'dead';
  R.slurps.push({ w, pts: w.pts.map(p => ({ ...p })), t: 0, gold: w.gold });
  setTimeout(() => SFX.slurp(), 40);
  if (R.combo === 3 || R.combo === 6) speak(say('combo'), 'billy', null);
  else if (Math.random() < 0.18) speak(say('yum'), 'billy', null);
}

// ---------- getting gulped by Big Gazza ----------
function gulped(w) {
  R.lives--; R.combo = 1; R.comboT = 0;
  R.gulp = { t: 0, w, bx: B.x, by: B.y, tilt: B.tilt, last: R.lives <= 0, ph: 0, mm: 0.4, lx: (B.x - w.head.x) * 0.6, ly: (B.y - w.head.y) * 0.6 };
  w.gulping = true; w.mood = 'gape'; w.puff = 1.25; w.lookAt = { x: B.x, y: B.y };
  SFX.gulp(); G.shake = 0.5; G.freeze = 0.08;
  burst(B.x, B.y, '#ffd83a', 10, 0.9);
  speak(say('chomp'), 'giant', w, true);
}
function updateGulp(dt) {
  const g = R.gulp, w = g.w;
  g.t += dt;
  const k = g.t < 0.15 ? eOut(g.t / 0.15) : Math.max(0, 1 - (g.t - 0.15) / 0.6); // head lunges at Billy, then settles back
  w.lunge = g.lx * k; w.lungeY = g.ly * k;
  const m = giantMouth(w);
  if (g.ph === 0 && g.t > 0.42) { // CHOMP: Billy is in
    g.ph = 1; w.mood = 'chew'; w.kick = true; w.puff = 1.4; w.lookAt = null;
    SFX.wormChomp(); G.shake = 0.9; G.freeze = 0.07;
    burst(m.x, m.y, '#ffd83a', 18, 1.3); burst(m.x, m.y, '#fff', 6, 1, 'star');
    pop('GULP!', m.x, m.y - w.R * 3.5, '#c9a0ff', 1.8);
  }
  if (g.ph === 1) {
    if ((g.mm -= dt) <= 0) { g.mm = 0.22; SFX.mmph(); burst(m.x, m.y, '#ffd83a', 2, 0.5); }
    if (g.t > 0.85 && !g.said) { g.said = true; const l = say('gulped'); pop('(' + l + ')', m.x, m.y + w.R * (w.base === 'top' ? 3.5 : -5.5), '#fff59a', 0.7, true); Voice.say(l, 'billy'); }
    if (g.t > 1.0) { w.kick = false; w.puff = lerp(w.puff, 1.1, Math.min(1, dt * 8)); w.bulge = clamp((g.t - 1.0) / 0.45, 0, 1); }
    if (g.t > 1.5) {
      g.ph = 2;
      if (g.last) { w.mood = 'burp'; w.bulge = null; SFX.burp(); pop('BURRRP!', m.x, m.y - w.R * 3, '#b9ff8a', 1.6); burst(m.x, m.y, '#ffd83a', 12, 0.8); speak(say('burp'), 'giant', w, true); }
      else { w.mood = 'yuck'; SFX.bad(); }
    }
  }
  if (g.ph === 2) {
    if (g.last) { if (g.t > 2.5) finishRun(); return; }
    w.bulge = clamp(1 - (g.t - 1.5) / 0.3, 0, 1); w.puff = lerp(w.puff, 1.35, Math.min(1, dt * 10)); // it's coming back UP
    if (g.t > 1.85) { // PTOOEY!
      w.bulge = null; w.gulping = false; w.puff = 1; w.lunge = w.lungeY = 0; w.yuckT = 1.2;
      const bw = billyW();
      B.x = m.x - bw * 0.2; B.y = clamp(m.y, bw * 0.6, GYs - bw * 0.6); B.vy = -FLAP() * 0.7; B.dizzy = 1.8; B.sq = 1; B.flapK = 1;
      pop('PTOOEY!', m.x, m.y - GYs * 0.05, '#ff9ec0', 1.6); SFX.boing();
      burst(m.x, m.y, '#ffd83a', 16, 1.2); burst(m.x, m.y, '#9fdcff', 8, 1);
      speak(say('spat'), 'giant', w, true);
      R.gulp = null; R.inv = 2.4;
    }
  }
}

// ---------- update ----------
function updateBilly(dt) {
  const bw = billyW();
  B.vy = Math.min(MAXFALL(), B.vy + GRAV() * dt);
  B.y += B.vy * dt;
  B.x += speed() * dt; B.x += (CAM + SLOT - B.x) * Math.min(1, dt * 3); // drift back to his spot after a spit
  B.tilt = lerp(B.tilt, clamp(B.vy / (GYs * 1.3), -0.42, 0.55), Math.min(1, dt * 10));
  const floor = GYs - bw * 0.3, ceil = bw * 0.35;
  if (B.y > floor) { // bounce off the hot dirt: no life lost, but the combo's gone
    B.y = floor; B.vy = -FLAP() * 1.1; B.sq = 1; B.flapK = 1; G.shake = Math.max(G.shake, 0.25);
    SFX.bonk(); burst(B.x, GYs, '#a96a38', 10, 0.8);
    if (R.comboT > 0 && R.combo > 1) pop('COMBO LOST', B.x, B.y - bw * 0.6, '#ffd0d0', 0.8);
    R.combo = 1; R.comboT = 0;
    if (R.groundT <= 0) { pop('OI!', B.x, GYs - bw * 0.5, '#fff', 1.2); speak(say('ground'), 'billy', null); R.groundT = 1.2; }
  }
  if (B.y < ceil) { B.y = ceil; B.vy = Math.max(B.vy, GYs * 0.15); }
}
function updateBillyFace(dt) {
  B.flapPh += dt * (9 + B.flapK * 45); B.flapK = Math.max(0, B.flapK - dt * 4);
  B.blinkT -= dt; if (B.blinkT < -0.12) B.blinkT = rnd(2, 4.5);
  B.chew = Math.max(0, B.chew - dt); B.sq = Math.max(0, B.sq - dt * 4);
  if (B.gulp >= 0) { B.gulp += dt / 0.45; if (B.gulp > 1) { B.gulp = -1; B.belly = 1; } }
  B.belly = Math.max(0, B.belly - dt * 1.5); B.dizzy = Math.max(0, B.dizzy - dt);
  if (!R || G.state !== 'play') { B.open = lerp(B.open, 0, Math.min(1, dt * 10)); B.look = { x: 1, y: 0 }; return; }
  const bp = beakPoint(), bw = billyW();
  let tgt = null, td = 1e9, danger = 1e9;
  for (const w of R.ents) {
    if (!w.head || w.dead) continue;
    if (edibleEnt(w)) { const d = Math.hypot(w.head.x - bp.x, w.head.y - bp.y); if (w.head.x > B.x - bw * 0.2 && d < td) { td = d; tgt = w.head; } }
    else if (w.type === 'giant') danger = Math.min(danger, Math.hypot(w.head.x - B.x, w.head.y - B.y));
  }
  const want = B.chew > 0 ? Math.abs(Math.sin(B.chew * 25)) * 0.35 : tgt ? clamp(1.6 - td / (bw * 1.1), 0, 1) : 0;
  B.open = lerp(B.open, want, Math.min(1, dt * 14));
  B.excited = B.open > 0.35; B.scared = danger < bw * 1.4 || B.dizzy > 0;
  B.look = tgt ? { x: tgt.x - B.x, y: tgt.y - B.y } : { x: 1, y: B.vy / (GYs * 1.5) };
}
function updateEnt(w, dt) {
  w.t = (w.t || 0) + dt;
  const bw = billyW();
  if (w.type === 'giant') {
    const dx = w.x - B.x;
    if (!w.gulping) {
      if (w.yuckT > 0) { w.yuckT -= dt; w.mood = 'yuck'; }
      else if (w.passed) w.mood = w.sadT > 0 ? 'sad' : 'idle';
      else w.mood = dx < W * 0.42 ? 'hungry' : 'idle';
      w.sadT = Math.max(0, (w.sadT || 0) - dt);
      const want = !w.passed && dx < W * 0.42 && dx > 0 ? -0.6 : 0; // leans a little toward Billy (you can see it coming)
      w.lean = lerp(w.lean, want, Math.min(1, dt * 2));
      if (!w.greeted && dx < W * 0.62) { w.greeted = true; if (Math.random() < 0.4) speak(say('giantHi'), 'giant', w); }
      if (!w.passed && w.x + w.R * 1.6 < B.x - bw * 0.45 && G.state === 'play' && !R.gulp) {
        w.passed = true; w.sadT = 1.6;
        if (R.lastGate !== w.gate) {
          R.lastGate = w.gate; R.gates++; R.score += 10;
          pop('+10', w.head.x, w.head.y + (w.base === 'top' ? w.R * 3 : -w.R * 3), '#c9a0ff', 0.9);
          if (R.gates % 5 === 0) { G.stamp = { text: R.gates + ' DODGED!', t: 0, color: '#c9a0ff' }; SFX.good(); }
          if (Math.random() < 0.3) Math.random() < 0.5 ? speak(say('dodge'), 'billy', null) : speak(say('giantMiss'), 'giant', w);
        }
      }
    }
    giantGeom(w);
    return;
  }
  if (w.type === 'balloon') { w.y = w.y0 + Math.sin(w.t * 2.2 + w.ph) * GYs * 0.02; wormGeom(w); w.lookAt = { x: B.x, y: B.y }; return; }
  // little jumping worms
  w.lookAt = { x: B.x, y: B.y };
  const near = Math.hypot(B.x - w.x, B.y - (w.head ? w.head.y : GYs)) < bw * 1.8;
  w.mood = near ? 'scared' : 'happy';
  if (w.state === 'wait') { if (w.x - CAM < W + bw) { w.state = 'peek'; w.t = 0; } }
  else if (w.state === 'peek') {
    w.up = Math.min(0.42, w.up + dt * 2.5);
    if (w.x - CAM < w.trig * W && G.state === 'play') { // LEAP!
      const gW = GYs * 1.15, h = Math.max(GYs * 0.1, GYs - w.apex);
      w.g = gW; w.vy = -Math.sqrt(2 * gW * h); w.vx = rnd(-1, 1) * bw * 0.35;
      const hy = GYs - w.len * w.up;
      w.y = hy; w.state = 'air'; w.shape = 'trail'; w.trail = [{ x: w.x, y: GYs + w.len }, { x: w.x, y: hy }];
      burst(w.x, GYs, '#a96a38', 6, 0.5); SFX.hop();
    }
  } else if (w.state === 'air') {
    w.vy += w.g * dt; w.x += w.vx * dt; w.y += w.vy * dt;
    w.trail.push({ x: w.x, y: w.y }); if (w.trail.length > 90) w.trail.shift();
    if (w.y > GYs + w.len * 1.1 && w.vy > 0) w.dead = true;
    if (w.y > GYs && w.vy > 0 && !w.splashed) { w.splashed = true; burst(w.x, GYs, '#a96a38', 6, 0.5); }
  }
  if (w.state !== 'wait') wormGeom(w);
}
function update(dt) {
  if (G.freeze > 0) { G.freeze -= dt; return; }
  G.t += dt; G.st += dt;
  if (G.stamp) { G.stamp.t += dt; if (G.stamp.t > 2) G.stamp = null; }
  for (const f of G.fx) { f.t += dt; f.x += f.vx * dt; f.y += f.vy * dt; f.vy += GYs * 1.1 * dt; f.r += f.vr * dt; }
  G.fx = G.fx.filter(f => f.t < f.life);
  for (const p of G.pops) p.t += dt;
  G.pops = G.pops.filter(p => p.t < 1.3);
  if (G.say) { G.say.t += dt; if (G.say.t > G.say.dur + 0.5) G.say = null; }
  G.shake = Math.max(0, G.shake - dt * 2.5);
  updateBillyFace(dt);
  if (G.state !== 'play') { // menus and "tap to start": Billy hovers on the spot
    DECO += speed() * 0.5 * dt;
    if (G.state !== 'over') {
      if (G.state === 'title' || G.state === 'howto') CAM = DECO;
      B.x = CAM + SLOT; B.y = GYs * 0.42 + Math.sin(G.t * 3) * GYs * 0.025; B.vy = 0; B.tilt = Math.sin(G.t * 3) * 0.06;
    }
    if (G.state === 'ready') for (const w of R.ents) updateEnt(w, dt);
    return;
  }
  R.comboT = Math.max(0, R.comboT - dt); R.inv = Math.max(0, R.inv - dt); R.groundT = Math.max(0, R.groundT - dt);
  R.shown += (R.score - R.shown) * Math.min(1, dt * 10); if (Math.abs(R.score - R.shown) < 1) R.shown = R.score;
  for (const s of R.slurps) { s.t += dt; if (s.t > 0.3 && !s.done) { s.done = true; B.gulp = 0; SFX.gulp2(); } }
  R.slurps = R.slurps.filter(s => s.t < 0.32);
  if (R.gulp) { updateGulp(dt); if (G.state !== 'play') return; }
  else { const d = speed() * dt; CAM += d; DECO += d; updateBilly(dt); }
  // build the world ahead
  const bw = billyW();
  while (R.nextGate < CAM + W * 1.6) {
    makeGate(R.nextGate);
    const nx = R.nextGate + gateGapX() * rnd(0.95, 1.15);
    fillWorms(R.nextGate + bw * 1.3, nx - bw * 1.3);
    R.nextGate = nx;
  }
  for (const w of R.ents) updateEnt(w, dt);
  if (!R.gulp) {
    const big = billyCircles(1.2), small = billyCircles(0.72);
    for (const w of R.ents) {
      if (w.dead || !w.pts) continue;
      if (edibleEnt(w)) { if (touches(big, w)) eat(w); continue; }
      if (w.type === 'giant' && R.inv <= 0 && touchGiant(small, w)) { gulped(w); break; }
    }
  }
  const gone = CAM - W * 0.4;
  R.ents = R.ents.filter(w => !w.dead && w.x > gone);
  R.holes = R.holes.filter(h => h.x > gone);
}
function touches(cs, w) {
  const hr = w.R * 1.25;
  for (const c of cs) {
    if (w.head.y < GYs + w.R && Math.hypot(c.x - w.head.x, c.y - w.head.y) < c.r + hr) return true;
    for (let i = 4; i < WN; i += 2) {
      const p = w.pts[i]; if (p.y > GYs) continue;
      if (Math.hypot(c.x - p.x, c.y - p.y) < c.r + radAt(w, i) * 0.9) return true;
    }
  }
  return false;
}
function touchGiant(cs, w) {
  const hr = w.R * 1.4 * 0.88;
  for (const c of cs) {
    if (Math.hypot(c.x - w.head.x, c.y - w.head.y) < c.r + hr) return true;
    for (let i = 3; i < WN - 1; i++) {
      const p = w.pts[i];
      if (Math.hypot(c.x - p.x, c.y - p.y) < c.r + radAt(w, i) * 0.85) return true;
    }
  }
  return false;
}
function finishRun() {
  R.gulp = null; R.overLine = say('over');
  R.newBest = R.score > best;
  if (R.newBest) { best = R.score; try { localStorage.setItem('fly_best', best); } catch (e) { } }
  if (AUD.ctx) Music.setMode('hungry');
  setState('over'); SFX.bad();
  setTimeout(() => Voice.say(R.overLine, 'narrator'), 500);
}
