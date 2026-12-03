'use strict';
/* BAD BILLY THE BIRD — "Bigger Worm, Mate!"  (prototype)
   One tap: stop the Lie-o-meter in the green to keep Billy fooled. Push your luck for bigger endings. */

const cvs = document.getElementById('c'), ctx = cvs.getContext('2d');
let W = 0, H = 0, U = 1, DPR = 1, LAND = false;
const BG = {};
function resize() {
  DPR = Math.min(2, window.devicePixelRatio || 1);
  W = window.innerWidth; H = window.innerHeight;
  cvs.width = Math.round(W * DPR); cvs.height = Math.round(H * DPR);
  cvs.style.width = W + 'px'; cvs.style.height = H + 'px';
  U = Math.min(W, H) / 100; LAND = W > H * 1.05;
  buildBackground();
}

const FB = '"Short Stack", "Comic Sans MS", "Chalkboard SE", cursive';
const FC = '"Luckiest Guy", Impact, "Arial Black", sans-serif';
const C = { ink: '#3b2414', cream: '#fff8ec', yellow: '#ffd83a', pink: '#f7b6cf', green: '#5cc84a', red: '#e8523f', blue: '#8fa4e0', purple: '#9b3c8f' };

// ---------- helpers ----------
const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const eOut = t => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
const eBack = t => { t = clamp(t, 0, 1); const c = 1.70158, c3 = c + 1; return 1 + c3 * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
// UI font size: scales with the screen but never too tiny on phones or too huge on big monitors
const fsz = k => clamp(k * U, 12, k * 8.5);

// ---------- assets ----------
const IMG = {};
const ASSETS = ['billy_side', 'billy_wing', 'billy_wing_back', 'billy_front', 'billy_front_open', 'wazza', 'wazza_rider', 'wazza_scared',
  'bazza', 'shazza', 'mohawk', 'giant', 'hotdog', 'island', 'island_small', 'tree', 'acorn'];
function loadAll() {
  return Promise.all(ASSETS.map(n => new Promise(r => {
    const i = new Image(); i.onload = () => { IMG[n] = i; r(); }; i.onerror = () => { console.warn('missing', n); r(); }; i.src = 'assets/' + n + '.png';
  })));
}
function img(name, cx, cy, w, o = {}) {
  const i = IMG[name]; if (!i) return 0;
  const h = w * i.height / i.width;
  ctx.save(); ctx.translate(cx, cy);
  if (o.rot) ctx.rotate(o.rot);
  ctx.scale((o.flip ? -1 : 1) * (o.sx || 1), o.sy || 1);
  if (o.a != null) ctx.globalAlpha *= clamp(o.a, 0, 1);
  ctx.drawImage(i, -w / 2, -h / 2, w, h);
  ctx.restore(); return h;
}
function imgH(name, cx, bottom, h, o = {}) {
  const i = IMG[name]; if (!i) return 0;
  const w = h * i.width / i.height; img(name, cx, bottom - h / 2, w, o); return w;
}
function fontStr(size, o) { return (o.bold ? 'bold ' : '') + size + 'px ' + (o.comic ? FC : FB); }
// shrink a font size until the text fits maxW
function fit(s, maxW, size, o = {}) {
  if (!maxW) return size;
  ctx.font = fontStr(size, o);
  const w = ctx.measureText(s).width;
  return w > maxW ? size * maxW / w : size;
}
function txt(s, x, y, size, o = {}) {
  if (o.maxW) size = fit(s, o.maxW, size, o);
  ctx.save(); ctx.translate(x, y);
  if (o.rot) ctx.rotate(o.rot);
  if (o.sc != null) ctx.scale(o.sc, o.sc);
  if (o.a != null) ctx.globalAlpha *= clamp(o.a, 0, 1);
  ctx.font = fontStr(size, o);
  ctx.textAlign = o.align || 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  if (o.stroke) { ctx.lineWidth = o.lw ? Math.min(o.lw, size * 0.35) : size * 0.2; ctx.strokeStyle = o.stroke; ctx.strokeText(s, 0, 0); }
  ctx.fillStyle = o.fill || C.ink; ctx.fillText(s, 0, 0);
  ctx.restore();
}
function wrap(s, maxW, size, o = {}) {
  ctx.font = fontStr(size, o);
  const out = [];
  for (const para of s.split('\n')) {
    let cur = '';
    for (const w of para.split(' ')) {
      const t = cur ? cur + ' ' + w : w;
      if (ctx.measureText(t).width > maxW && cur) { out.push(cur); cur = w; } else cur = t;
    }
    out.push(cur);
  }
  return out;
}
function rr(x, y, w, h, r) {
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
// speech bubble centred on (x,y), tail pointing at tail=[tx,ty]; never leaves the screen
function bubble(s, x, y, maxW, size, tail, o = {}) {
  maxW = Math.min(maxW, W - 40);
  let lines = wrap(s, maxW, size);
  ctx.font = fontStr(size, {});
  const tw = Math.max(...lines.map(l => ctx.measureText(l).width));
  const pad = size * 0.75, lh = size * 1.3, bw = tw + pad * 2, bh = lines.length * lh + pad * 1.2;
  const bx = clamp(x - bw / 2, 8, W - bw - 8), by = clamp(y - bh / 2, 8 + size, H - bh - 8);
  const sc = o.sc == null ? 1 : o.sc;
  ctx.save();
  ctx.translate(bx + bw / 2, by + bh / 2); ctx.scale(sc, sc); ctx.translate(-(bx + bw / 2), -(by + bh / 2));
  ctx.lineWidth = Math.max(2.5, size * 0.13); ctx.strokeStyle = C.ink; ctx.fillStyle = o.bg || '#fff';
  let tailPath = null;
  if (tail) {
    const below = tail[1] > by + bh / 2;
    const baseY = below ? by + bh - 1 : by + 1;
    const tx = clamp(tail[0], bx + bw * 0.22, bx + bw * 0.78);
    const tipX = lerp(tx, tail[0], 0.85), tipY = below ? Math.max(baseY + size * 0.8, lerp(baseY, tail[1], 0.55)) : Math.min(baseY - size * 0.8, lerp(baseY, tail[1], 0.55));
    tailPath = () => { ctx.beginPath(); ctx.moveTo(tx - size * 0.55, baseY); ctx.lineTo(tipX, tipY); ctx.lineTo(tx + size * 0.55, baseY); ctx.closePath(); };
    tailPath(); ctx.fill(); ctx.stroke();
  }
  ctx.shadowColor = 'rgba(60,20,40,0.25)'; ctx.shadowOffsetY = size * 0.18; ctx.shadowBlur = size * 0.3;
  rr(bx, by, bw, bh, size * 0.9); ctx.fill(); ctx.shadowColor = 'transparent'; ctx.stroke();
  if (tailPath) { tailPath(); ctx.fill(); }
  if (o.name) {
    ctx.font = (size * 0.78) + 'px ' + FC;
    const nw = ctx.measureText(o.name).width + size * 0.9, nh = size * 1.2;
    rr(bx + size * 0.5, by - nh * 0.62, nw, nh, nh / 2); ctx.fillStyle = o.nameBg || C.yellow; ctx.fill(); ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = C.ink; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(o.name, bx + size * 0.95, by - nh * 0.62 + nh / 2 + size * 0.06);
    if (o.talking) { // little "speaking" dots next to the name tag
      for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(bx + size * 0.5 + nw + size * (0.5 + i * 0.45), by - nh * 0.1 - Math.abs(Math.sin(G.t * 10 + i)) * size * 0.25, size * 0.14, 0, Math.PI * 2); ctx.fillStyle = C.ink; ctx.fill(); }
    }
  }
  ctx.fillStyle = C.ink; ctx.font = fontStr(size, {}); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  lines.forEach((l, i) => ctx.fillText(l, bx + bw / 2, by + pad * 0.6 + lh * (i + 0.5)));
  ctx.restore();
  return { x: bx, y: by, w: bw, h: bh };
}

// ---------- buttons (text always fits inside) ----------
let BTN = [];
function button(label, cx, cy, w, h, cb, o = {}) {
  const x = cx - w / 2, y = cy - h / 2;
  const pulse = o.pulse ? 1 + Math.sin(G.t * 6) * 0.03 : 1;
  ctx.save(); ctx.translate(cx, cy); ctx.scale(pulse, pulse); ctx.translate(-cx, -cy);
  ctx.fillStyle = 'rgba(59,36,20,0.35)'; rr(x, y + h * 0.1, w, h, h * 0.45); ctx.fill();
  ctx.fillStyle = o.bg || C.yellow; rr(x, y, w, h, h * 0.45); ctx.fill();
  ctx.lineWidth = clamp(h * 0.07, 2.5, 4.5); ctx.strokeStyle = C.ink; ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.35)'; rr(x + h * 0.25, y + h * 0.12, w - h * 0.5, h * 0.22, h * 0.11); ctx.fill();
  const inner = w - Math.min(h * 0.7, w * 0.16);
  const fs = o.size || h * 0.42;
  if (o.sub) {
    txt(label, cx, cy - h * 0.12, fs * 0.9, { comic: true, maxW: inner });
    txt(o.sub, cx, cy + h * 0.24, fs * 0.5, { maxW: inner, bold: true });
  } else txt(label, cx, cy + h * 0.04, fs, { comic: true, maxW: inner });
  ctx.restore();
  BTN.push({ x, y, w, h, cb });
}
function roundIcon(x, y, s, draw, cb, off) {
  ctx.fillStyle = 'rgba(255,255,255,0.9)'; rr(x, y, s, s, s / 2); ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = C.ink; ctx.stroke();
  ctx.save(); ctx.translate(x + s / 2, y + s / 2); const k = s / 36; ctx.scale(k, k);
  ctx.fillStyle = C.ink; ctx.strokeStyle = C.ink; ctx.lineWidth = 2.5; ctx.lineCap = 'round'; draw();
  if (off) { ctx.strokeStyle = C.red; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.moveTo(-11, -11); ctx.lineTo(11, 11); ctx.stroke(); }
  ctx.restore();
  BTN.push({ x, y, w: s, h: s, cb });
}
function audioButtons() {
  const s = clamp(U * 8, 34, 48), m = clamp(U * 2, 8, 14), y = m;
  roundIcon(W - s - m, y, s, () => { // speaker = sound effects + voices
    ctx.beginPath(); ctx.moveTo(-10, -4); ctx.lineTo(-5, -4); ctx.lineTo(1, -10); ctx.lineTo(1, 10); ctx.lineTo(-5, 4); ctx.lineTo(-10, 4); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.arc(2, 0, 6, -0.9, 0.9); ctx.stroke(); ctx.beginPath(); ctx.arc(2, 0, 10, -0.9, 0.9); ctx.stroke();
  }, () => { audio(); setSound(!AUD.soundOn); }, !AUD.soundOn);
  roundIcon(W - 2 * s - m * 1.6, y, s, () => { // note = music
    ctx.beginPath(); ctx.ellipse(-5, 7, 5, 4, -0.4, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.ellipse(7, 4, 5, 4, -0.4, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(-1, 6); ctx.lineTo(-1, -10); ctx.lineTo(11, -13); ctx.lineTo(11, 3); ctx.stroke();
  }, () => { audio(); setMusic(!AUD.musicOn); }, !AUD.musicOn);
  return 2 * s + m * 2.6; // width used
}

// ---------- save ----------
const SAVE = { found: [], best: 0 };
try { Object.assign(SAVE, JSON.parse(localStorage.getItem('bbb_save') || '{}')); } catch (e) { }
function save() { try { localStorage.setItem('bbb_save', JSON.stringify(SAVE)); } catch (e) { } }

// ---------- game state ----------
const G = {
  state: 'loading', t: 0, st: 0, pt: 0,
  skyX: 0, speed: 0, islandX: 0,
  fib: 0, strikes: 0, score: 0, dist: 0, tummy: 1, rumbled: false,
  phase: '', meter: null, res: null, ending: 0, intro: 0, firstRun: true, runId: 0,
  shake: 0, stamp: null, fx: [], talk: null,
};
const clouds = [], streaks = [], farIslands = [], birds = [];
function newCloud(x) { const d = rnd(0.25, 1); return { x, y: rnd(0.04, 0.62) * H, s: lerp(3, 8, d) * U, d }; }
function initWorld() {
  clouds.length = 0; for (let i = 0; i < 7; i++) clouds.push(newCloud(rnd(-0.1, 1.1) * W));
  clouds.sort((a, b) => a.d - b.d);
  streaks.length = 0; for (let i = 0; i < 10; i++) streaks.push({ x: rnd(0, W), y: rnd(0.1, 0.9) * H, l: rnd(6, 16) * U });
  farIslands.length = 0; for (let i = 0; i < 4; i++) farIslands.push({ x: rnd(0, W * 1.2), y: rnd(0.22, 0.55), s: rnd(0.5, 1), tree: Math.random() < 0.5 });
  birds.length = 0; for (let i = 0; i < 5; i++) birds.push({ x: rnd(0, W), y: rnd(0.08, 0.35), s: rnd(0.6, 1.2), p: rnd(0, 6) });
  G.islandX = W * 0.7;
}
function setState(s) { G.state = s; G.st = 0; }
function stamp(text, color, opts = {}) { G.stamp = { text, color, t: 0, rot: rnd(-0.12, 0.12), ...opts }; }
function popFx(s, x, y, color) { G.fx.push({ s, x, y, t: 0, color }); }
// start a voiced line; G.talk tracks who is speaking so bubbles can show "talking" dots
function speak(text, who, then) {
  const id = Symbol();
  G.talk = { who, id, done: false };
  Voice.say(text, who, () => { if (G.talk && G.talk.id === id) G.talk.done = true; then && then(); });
}

function startRun() {
  Object.assign(G, { fib: 0, strikes: 0, score: 0, dist: 0, tummy: 1, rumbled: false, stamp: null, fx: [], ending: 0 });
  G.runId++; Voice.stop(); Music.setMode('happy');
  setState('flight');
}
function flightDur() { return G.fib === 0 && G.strikes === 0 ? 3.4 : Math.max(2.2, 3.8 - G.fib * 0.3); }

function enterHungry() {
  setState('hungry'); G.phase = 'rise'; G.pt = 0;
  const tier = G.fib; // 0..4
  const zw = [0.34, 0.28, 0.23, 0.19, 0.16][tier];
  const c = rnd(0.24 + zw / 2, 0.76 - zw / 2);
  G.meter = { pos: 0, dir: 1, speed: [0.7, 0.9, 1.1, 1.35, 1.6][tier], c, w: zw, stopped: false };
  G.billyLine = draw('hungry', BILLY_HUNGRY);
  G.res = null; SFX.rise(); Music.setMode('hungry');
  speak(G.billyLine, 'billy');
}
function stopMeter() {
  const m = G.meter; m.stopped = true;
  const d = Math.abs(m.pos - m.c);
  let kind;
  if (d <= m.w * 0.14) kind = 'perfect'; else if (d <= m.w / 2) kind = 'good'; else kind = m.pos < m.c ? 'small' : 'big';
  const r = { kind };
  if (kind === 'good' || kind === 'perfect') {
    G.fib++;
    r.worm = draw('fib' + G.fib, FIBS[G.fib]);
    r.billy = kind === 'perfect' ? draw('perfect', BILLY_PERFECT) : draw('good', BILLY_GOOD);
    const pts = 100 * G.fib + (kind === 'perfect' ? 100 : 0);
    G.score += pts; G.tummy = 1; G.rumbled = false;
    if (kind === 'perfect') {
      if (G.strikes > 0) { G.strikes--; r.healed = true; }
      stamp('FAIR DINKUM!', C.green, { big: true }); SFX.perfect();
    } else { stamp(['BEAUT!', 'RIPPER!', 'TOO EASY!'][Math.floor(Math.random() * 3)], C.green); SFX.good(); }
    r.pts = pts;
  } else {
    G.strikes++;
    r.worm = draw(kind, kind === 'small' ? FIB_SMALL : FIB_BIG);
    r.billy = draw('billy_' + kind, kind === 'small' ? BILLY_SMALL : BILLY_BIG);
    G.tummy = 0.55; G.rumbled = false;
    stamp(kind === 'small' ? 'TOO SMALL!' : 'PORKIES!', C.red); SFX.bad(); G.shake = 10;
  }
  G.res = r; G.phase = 'verdict'; G.pt = 0; G.vstep = 'worm'; G.vt = 0;
  speak(r.worm, 'wazza');
}
function endVerdict() {
  Voice.stop();
  if (G.strikes >= 3) { setState('gulped'); G.shake = 22; SFX.gulp(); G.stamp = null; finishScore(); Music.setMode('happy'); sayEnding(GAMEOVER); return; }
  if (G.fib >= 5) { startReveal(5); return; }
  G.phase = 'sink'; G.pt = 0; Music.setMode('happy');
}
function startReveal(e) {
  Voice.stop();
  G.ending = e; setState('reveal'); G.stamp = null; Music.setMode('happy');
  G.newEnding = !SAVE.found.includes(e);
  if (G.newEnding) SAVE.found.push(e);
  G.score += ENDINGS[e].bonus; finishScore();
  if (e === 5) { SFX.gulp(); G.shake = 25; } else SFX.win();
  sayEnding(ENDINGS[e]);
}
function sayEnding(E) {
  const run = G.runId, st = G.state;
  setTimeout(() => {
    if (G.runId !== run || G.state !== st) return;
    speak(E.say[1], E.say[0], () => setTimeout(() => { if (G.runId === run && G.state === st) speak(E.line, 'narrator'); }, 250));
  }, 900);
}
function finishScore() {
  G.score += Math.floor(G.dist);
  G.newBest = G.score > SAVE.best; if (G.newBest) SAVE.best = G.score;
  save();
}

// ---------- input ----------
function onTap() {
  audio();
  switch (G.state) {
    case 'title': SFX.tap(); G.intro = 0; G.introAt = performance.now(); setState('intro'); speak(INTRO[0].text, 'narrator'); break;
    case 'intro':
      if (performance.now() - (G.introAt || 0) < 300) return;
      SFX.tap(); G.introAt = performance.now(); G.intro++; G.st = 0;
      if (G.intro >= INTRO.length) startRun(); else speak(INTRO[G.intro].text, 'narrator');
      break;
    case 'hungry':
      if (G.phase === 'meter') stopMeter();
      else if (G.phase === 'verdict') {
        if (G.vstep === 'worm' && G.vt > 0.5) { G.vt = 99; }        // skip to Billy's reply
        else if (G.vstep !== 'worm' && G.vt > 0.4) endVerdict();
      }
      break;
  }
}
cvs.addEventListener('pointerdown', e => {
  e.preventDefault(); audio();
  const x = e.clientX, y = e.clientY;
  for (let i = BTN.length - 1; i >= 0; i--) {
    const b = BTN[i];
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) { SFX.tap(); b.cb(); return; }
  }
  onTap();
});
addEventListener('keydown', e => {
  if (e.repeat) return;
  if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); onTap(); }
});

// ---------- layout ----------
// Billy's side-view art is 660 units wide; w is its on-screen width.
function riderFlight() {
  return LAND ? { x: W * 0.44, y: H * 0.52, w: Math.min(W * 0.46, H * 0.95, 620) }
    : { x: W * 0.5, y: H * 0.47, w: Math.min(W * 0.95, H * 0.5) };
}
function riderHungry() {
  const f = riderFlight();
  return LAND ? { x: W * 0.2, y: H * 0.5, w: f.w * 0.6 } : { x: W * 0.42, y: H * 0.2, w: f.w * 0.55 };
}
function bigBilly() { // front close-up (square art, head at ~.37)
  if (LAND) { const s = Math.min(H * 1.0, W * 0.48); return { x: W - s * 0.36, y: H - s * 0.47, s }; }
  const s = Math.min(W * 1.05, H * 0.5);
  return { x: W * 0.56, y: H - s * 0.44, s };
}
function bubbleSlot(who) {
  if (LAND) return { x: W * 0.46, y: H * 0.17, mw: Math.min(W * 0.36, 460) };
  return who === 'billy' ? { x: W * 0.5, y: H * 0.6, mw: W * 0.82 } : { x: W * 0.5, y: H * 0.34, mw: W * 0.82 };
}
function meterBox() {
  if (LAND) { const w = Math.min(W * 0.55, 640); return { x: W * 0.04, y: H * 0.78, w, h: clamp(H * 0.08, 26, 54) }; }
  return { x: W * 0.06, y: H * 0.455, w: W * 0.88, h: clamp(H * 0.05, 28, 50) };
}

// ---------- update ----------
function update(dt) {
  G.t += dt; G.st += dt; G.pt += dt;
  G.shake = Math.max(0, G.shake - dt * 40);
  if (G.stamp) G.stamp.t += dt;
  G.fx = G.fx.filter(f => (f.t += dt) < 1.2);

  let target = 3 * U;
  if (G.state === 'flight') target = (10 + G.fib * 1.2) * U;
  else if (G.state === 'hungry') target = 1.2 * U;
  else if (G.state === 'intro') target = 2 * U;
  else if (G.state === 'gulped') target = 0.5 * U;
  G.speed = lerp(G.speed, target, Math.min(1, dt * 3));
  G.skyX += G.speed * dt;
  G.islandX -= G.speed * 0.45 * dt;
  if (G.islandX < -W * 1.2) G.islandX = W + rnd(W * 1.5, W * 3.5);
  for (const f of farIslands) { f.x -= G.speed * 0.15 * f.s * dt; if (f.x < -W * 0.25) { f.x = W + rnd(0, W * 0.6); f.y = rnd(0.22, 0.55); f.tree = Math.random() < 0.5; } }
  for (const b of birds) { b.x -= (G.speed * 0.2 + U * 2) * dt; if (b.x < -20) { b.x = W + rnd(0, W * 0.3); b.y = rnd(0.08, 0.35); } }
  for (const c of clouds) { c.x -= G.speed * (0.25 + c.d * 0.9) * dt; if (c.x < -c.s * 4) Object.assign(c, newCloud(W + c.s * 4)); }
  for (const s of streaks) { s.x -= G.speed * 3.2 * dt; if (s.x < -s.l) { s.x = W + rnd(0, W * 0.5); s.y = rnd(0.1, 0.9) * H; } }

  if (G.state === 'flight') {
    G.dist += G.speed * dt / U * 1.5;
    G.tummy -= dt / flightDur();
    if (G.tummy < 0.3 && !G.rumbled) { G.rumbled = true; SFX.rumble(); const r = riderFlight(); popFx('GRUMBLE...', r.x, r.y + r.w * 0.3, '#b0602a'); }
    if (G.tummy <= 0) enterHungry();
  } else if (G.state === 'hungry') {
    const m = G.meter;
    if (G.phase === 'rise' && G.pt > 0.7) { G.phase = 'meter'; G.pt = 0; }
    if (G.phase === 'meter') {
      m.pos += m.dir * m.speed * dt;
      if (m.pos > 1) { m.pos = 2 - m.pos; m.dir = -1; }
      if (m.pos < 0) { m.pos = -m.pos; m.dir = 1; }
    }
    if (G.phase === 'verdict') {
      G.vt += dt;
      const said = G.talk && G.talk.done;
      if (G.vstep === 'worm' && ((said && G.vt > 1.0) || G.vt > 6)) { G.vstep = 'billy'; G.vt = 0; speak(G.res.billy, 'billy'); }
      else if (G.vstep === 'billy' && ((said && G.vt > 0.8) || G.vt > 6)) { G.vstep = 'wait'; G.vt = 0; }
      else if (G.vstep === 'wait' && G.vt > 0.6) endVerdict();
    }
    if (G.phase === 'sink' && G.pt > 0.55) setState('flight');
  }
}

// ---------- background (pre-rendered layers, rebuilt on resize) ----------
function makeLayer(w, h, paint) { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); paint(c.getContext('2d'), c.width, c.height); return c; }
function buildBackground() {
  const tw = Math.max(W, 900);
  // distant outback ranges with a big friendly rock and gum trees (seamless tile)
  BG.mtn = makeLayer(tw, Math.max(H * 0.34, 160), (g, w, h) => {
    const per = x => (Math.sin(x / w * Math.PI * 2 * 3) * 0.5 + Math.sin(x / w * Math.PI * 2 * 7 + 1) * 0.25 + Math.sin(x / w * Math.PI * 2 * 11 + 2) * 0.12);
    g.fillStyle = '#e2c4e8'; g.beginPath(); g.moveTo(0, h);
    for (let x = 0; x <= w; x += 6) g.lineTo(x, h * 0.42 - per(x) * h * 0.18); g.lineTo(w, h); g.fill();
    // the big rock
    const rx = w * 0.62, rw = w * 0.22, rh = h * 0.42, base = h * 0.78;
    const rg = g.createLinearGradient(0, base - rh, 0, base); rg.addColorStop(0, '#f2a08a'); rg.addColorStop(1, '#d97a6c');
    g.fillStyle = rg; g.beginPath(); g.moveTo(rx - rw / 2, base);
    g.bezierCurveTo(rx - rw / 2, base - rh * 0.7, rx - rw * 0.42, base - rh, rx - rw * 0.25, base - rh);
    g.lineTo(rx + rw * 0.3, base - rh * 0.97); g.bezierCurveTo(rx + rw * 0.46, base - rh * 0.95, rx + rw / 2, base - rh * 0.6, rx + rw / 2, base); g.fill();
    g.strokeStyle = 'rgba(255,220,200,0.55)'; g.lineWidth = 3;
    for (let i = 0; i < 5; i++) { const xx = rx - rw * 0.3 + i * rw * 0.14; g.beginPath(); g.moveTo(xx, base - rh * 0.9); g.quadraticCurveTo(xx + 6, base - rh * 0.5, xx, base - rh * 0.1); g.stroke(); }
    // nearer rolling hills
    g.fillStyle = '#efb7cb'; g.beginPath(); g.moveTo(0, h);
    for (let x = 0; x <= w; x += 6) g.lineTo(x, h * 0.74 - (Math.sin(x / w * Math.PI * 2 * 2) * 0.5 + Math.sin(x / w * Math.PI * 2 * 5 + 0.5) * 0.3) * h * 0.1);
    g.lineTo(w, h); g.fill();
    // gum trees
    g.fillStyle = '#cf93b6';
    for (let i = 0; i < 6; i++) {
      const x = (i + 0.3) * w / 6, y = h * 0.74 - (Math.sin(x / w * Math.PI * 4) * 0.5 + Math.sin(x / w * Math.PI * 10 + 0.5) * 0.3) * h * 0.1;
      const s = h * 0.09; g.fillRect(x - s * 0.08, y - s * 1.2, s * 0.16, s * 1.2);
      for (const [ox, oy, r] of [[0, -1.5, 0.55], [-0.45, -1.2, 0.4], [0.45, -1.25, 0.42]]) { g.beginPath(); g.arc(x + ox * s, y + oy * s, r * s, 0, Math.PI * 2); g.fill(); }
    }
  });
  // sea of fluffy clouds along the bottom (seamless tile)
  BG.floor = makeLayer(tw, Math.max(H * 0.2, 90), (g, w, h) => {
    const n = 14, step = w / n;
    g.fillStyle = '#c9b6e6';
    for (let i = -1; i <= n; i++) { const r = step * (0.55 + 0.2 * Math.sin(i * 2.1)); g.beginPath(); g.arc(i * step + step / 2, h * 0.5 + r * 0.25, r, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = '#fbe3ec';
    for (let i = -1; i <= n; i++) { const r = step * (0.5 + 0.2 * Math.sin(i * 2.1)); g.beginPath(); g.arc(i * step + step / 2, h * 0.5, r, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = 'rgba(255,250,215,0.7)';
    for (let i = -1; i <= n; i++) { const r = step * (0.22 + 0.08 * Math.sin(i * 3.3)); g.beginPath(); g.arc(i * step + step * 0.35, h * 0.38, r, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = '#fbe3ec'; g.fillRect(0, h * 0.62, w, h);
  });
}
function tile(layer, offset, y) {
  if (!layer) return;
  const w = layer.width; let x = -(offset % w); if (x > 0) x -= w;
  for (; x < W; x += w) ctx.drawImage(layer, x, y);
}
function skyGradient(x, y, w, h) {
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, '#f1b0c8'); g.addColorStop(0.4, '#fbd8da'); g.addColorStop(0.72, '#fff0df'); g.addColorStop(1, '#f8cfe0');
  ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
}
function drawSun(x, y, r) {
  const glow = ctx.createRadialGradient(x, y, 0, x, y, r * 5);
  glow.addColorStop(0, 'rgba(255,250,200,0.9)'); glow.addColorStop(1, 'rgba(255,250,200,0)');
  ctx.fillStyle = glow; ctx.fillRect(x - r * 5, y - r * 5, r * 10, r * 10);
  ctx.save(); ctx.translate(x, y); ctx.rotate(G.t * 0.05); ctx.fillStyle = 'rgba(255,240,170,0.35)';
  for (let i = 0; i < 12; i++) { ctx.rotate(Math.PI / 6); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(r * 4, -r * 0.35); ctx.lineTo(r * 4, r * 0.35); ctx.fill(); }
  ctx.restore();
  ctx.fillStyle = '#fff3a8'; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
}
function drawCloud(c) {
  const s = c.s;
  ctx.save(); ctx.translate(c.x, c.y);
  ctx.fillStyle = '#a7acdc';
  ctx.beginPath(); ctx.ellipse(0, s * 0.5, s * 2.5, s * 0.26, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.rect(-s * 4, -s * 3, s * 8, s * 3.45); ctx.clip();
  ctx.fillStyle = c.d < 0.6 ? '#f6dbe3' : '#fde3ea';
  for (const [ox, oy, r] of [[-1.5, 0.15, 0.8], [-0.6, -0.35, 1.1], [0.55, -0.15, 0.95], [1.5, 0.2, 0.7]]) { ctx.beginPath(); ctx.arc(ox * s, oy * s, r * s, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = 'rgba(255,248,190,0.65)';
  ctx.beginPath(); ctx.arc(-0.75 * s, -0.75 * s, 0.6 * s, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(0.4 * s, -0.55 * s, 0.45 * s, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
function drawBirds() {
  ctx.strokeStyle = 'rgba(120,80,120,0.55)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
  for (const b of birds) {
    const s = U * 1.4 * b.s, f = Math.sin(G.t * 8 + b.p) * s * 0.5, x = b.x, y = b.y * H;
    ctx.beginPath(); ctx.moveTo(x - s, y - f); ctx.quadraticCurveTo(x - s * 0.4, y - s * 0.4, x, y); ctx.quadraticCurveTo(x + s * 0.4, y - s * 0.4, x + s, y - f); ctx.stroke();
  }
}
// the worms' home island: island + oak tree + worms + the famous sign
function drawHomeIsland(x, bottom, w, o = {}) {
  const ih = w * (IMG.island ? IMG.island.height / IMG.island.width : 0.6);
  const top = bottom - ih;
  imgH('tree', x - w * 0.22, top + ih * 0.3, w * 0.75);
  img('island', x, top + ih / 2, w);
  const gy = top + ih * 0.3;
  if (o.worms) {
    const wh = w * 0.2, hop = k => Math.abs(Math.sin(G.t * 6 + k)) * wh * 0.12;
    imgH('mohawk', x + w * 0.02, gy - hop(0), wh);
    imgH('bazza', x + w * 0.14, gy - hop(1), wh * 1.05);
    imgH('shazza', x + w * 0.26, gy - hop(2), wh * 0.95);
    imgH('wazza', x - w * 0.08, gy - hop(3), wh);
  }
  const sx = x + w * 0.43, sy = gy - w * 0.14, sw = w * 0.17, sh = w * 0.075;
  ctx.fillStyle = '#6b4220'; ctx.fillRect(sx - w * 0.006, sy, w * 0.012, w * 0.11);
  ctx.fillStyle = '#b07a3a'; ctx.strokeStyle = C.ink; ctx.lineWidth = Math.max(1.5, w * 0.004);
  rr(sx - sw / 2, sy - sh / 2, sw, sh, sh * 0.2); ctx.fill(); ctx.stroke();
  txt('Look UP in the tree', sx, sy - sh * 0.18, sh * 0.27, { fill: '#fff4d8', bold: true, maxW: sw * 0.92 });
  txt('before having FUN!', sx, sy + sh * 0.2, sh * 0.27, { fill: '#fff4d8', bold: true, maxW: sw * 0.92 });
}
function drawWorld(streak) {
  skyGradient(0, 0, W, H);
  drawSun(W * 0.78, H * 0.18, Math.min(W, H) * 0.07);
  drawBirds();
  if (BG.mtn) tile(BG.mtn, G.skyX * 0.08, H - BG.floor.height * 0.55 - BG.mtn.height);
  for (const f of farIslands) {
    const w = Math.min(W, H) * 0.2 * f.s, x = f.x, y = f.y * H;
    ctx.save(); ctx.globalAlpha = 0.75;
    if (f.tree) imgH('tree', x - w * 0.12, y - w * 0.12, w * 0.75);
    img('island_small', x, y, w);
    ctx.restore();
  }
  for (const c of clouds) if (c.d < 0.6) drawCloud(c);
  const iw = Math.min(W * 0.75, H * 0.9);
  if (G.islandX < W + iw && G.islandX > -iw) drawHomeIsland(G.islandX + iw / 2, H + iw * 0.18, iw, { worms: true });
  if (BG.floor) tile(BG.floor, G.skyX * 0.6, H - BG.floor.height);
  for (const c of clouds) if (c.d >= 0.6) drawCloud(c);
  if (streak) {
    ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineCap = 'round'; ctx.lineWidth = Math.max(2, U * 0.5);
    for (const s of streaks) { ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x + s.l, s.y); ctx.stroke(); }
    ctx.restore();
  }
}
// Billy flying side-on, wings flapping, Wazza riding on his back. Returns Wazza's head position.
function drawBilly(x, y, w, o = {}) {
  const s = w / 660, bob = Math.sin(G.t * 5) * w * 0.02;
  const flap = Math.sin(G.t * (o.fast ? 16 : 9));
  const rot = (o.rot || 0) + Math.sin(G.t * 2.5) * 0.03;
  const wing = (name, px, py, ang) => {
    const i = IMG[name]; if (!i) return;
    ctx.save(); ctx.translate(px, py); ctx.rotate(ang); ctx.drawImage(i, -360, -330, 440, 400); ctx.restore();
  };
  ctx.save(); ctx.translate(x, y + bob); ctx.rotate(rot); ctx.scale(s, s); ctx.translate(-330, -220);
  wing('billy_wing_back', 350, 168, flap * 0.45 - 0.15);
  if (IMG.billy_side) ctx.drawImage(IMG.billy_side, 0, 0, 660, 440);
  const wz = IMG[o.rider === 'scared' ? 'wazza_scared' : 'wazza_rider'];
  const wh = 190, ww = wz ? wh * wz.width / wz.height : 0;
  if (o.rider !== false && wz) {
    const wob = o.wiggle ? Math.sin(G.t * 30) * 4 : 0, talkBob = o.talking ? Math.abs(Math.sin(G.t * 14)) * 6 : 0;
    ctx.drawImage(wz, 262 - ww / 2 + wob, 196 - wh - talkBob, ww, wh);
  }
  wing('billy_wing', 312, 186, flap * 0.5);
  ctx.restore();
  const lx = (275 - 330) * s, ly = (196 - wh * 0.72 - 220) * s;
  return { wx: x + lx * Math.cos(rot) - ly * Math.sin(rot), wy: y + bob + lx * Math.sin(rot) + ly * Math.cos(rot) };
}

// ---------- HUD ----------
function drawHUD() {
  const pad = clamp(U * 3, 10, 22), fs = fsz(3.4);
  const used = audioButtons();
  const bw = Math.min(W * 0.4, 260), bh = clamp(U * 3.6, 14, 22);
  txt("BILLY'S TUMMY", pad, pad + fs * 0.6, fs * 0.9, { comic: true, align: 'left', fill: '#fff', stroke: C.ink, lw: 4, maxW: bw });
  const by = pad + fs * 1.3;
  ctx.fillStyle = '#fff'; rr(pad, by, bw, bh, bh / 2); ctx.fill();
  const t = clamp(G.tummy, 0, 1);
  ctx.fillStyle = t > 0.5 ? C.green : t > 0.3 ? '#f2a23a' : C.red;
  if (t > 0.01) { rr(pad, by, bw * t, bh, bh / 2); ctx.fill(); }
  ctx.lineWidth = 3; ctx.strokeStyle = C.ink; rr(pad, by, bw, bh, bh / 2); ctx.stroke();
  const py = by + bh + fs * 1.0, r = fs * 0.48;
  txt('PATIENCE', pad, py, fs * 0.8, { comic: true, align: 'left', fill: '#fff', stroke: C.ink, lw: 4 });
  ctx.font = fontStr(fs * 0.8, { comic: true }); const pw = ctx.measureText('PATIENCE').width;
  for (let i = 0; i < 3; i++) {
    const cx = pad + pw + r * 2 + i * r * 2.6, lost = i >= 3 - G.strikes;
    ctx.beginPath(); ctx.arc(cx, py, r, 0, Math.PI * 2);
    ctx.fillStyle = lost ? '#c9b9c2' : C.yellow; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = C.ink; ctx.stroke();
    if (lost) txt('✕', cx, py + 1, r * 1.4, { fill: C.red, bold: true });
  }
  const rx = W - pad - used, rw = Math.max(80, W - pad - used - bw - pad * 3);
  txt('SCORE ' + (G.score + Math.floor(G.dist)), rx, pad + fs * 0.6, fs * 0.9, { comic: true, align: 'right', fill: '#fff', stroke: C.ink, lw: 4, maxW: rw });
  txt('FIB LEVEL ' + G.fib + '/5', rx, pad + fs * 1.85, fs * 0.8, { comic: true, align: 'right', fill: C.yellow, stroke: C.ink, lw: 4, maxW: rw });
  if (G.fib > 0) txt(TIER_NAME[G.fib], rx, pad + fs * 3.0, fs * 0.75, { align: 'right', fill: '#fff', stroke: C.ink, lw: 3.5, bold: true, maxW: rw });
}

// ---------- Lie-o-meter ----------
function drawMeter(k) {
  const m = G.meter, b = meterBox();
  const yOff = (1 - eBack(k)) * (H - b.y + 60);
  const x = b.x, y = b.y + yOff, w = b.w, h = b.h;
  const fs = clamp(h * 0.42, 12, 22);
  const tip = G.phase === 'meter' && G.fib === 0 && G.strikes === 0;
  const top = y - fs * 2.3, bot = y + h + fs * (tip ? 2.4 : 1.2);
  ctx.fillStyle = 'rgba(59,36,20,0.88)'; rr(x - 10, top, w + 20, bot - top, 16); ctx.fill();
  txt('LIE-O-METER', x + w / 2, y - fs * 1.4, fs * 1.2, { comic: true, fill: C.yellow, stroke: C.ink, lw: 3, maxW: w * 0.8 });
  const z0 = (m.c - m.w / 2), z1 = (m.c + m.w / 2);
  ctx.save(); rr(x, y, w, h, h * 0.35); ctx.clip();
  ctx.fillStyle = C.blue; ctx.fillRect(x, y, w * z0, h);
  ctx.fillStyle = C.green; ctx.fillRect(x + w * z0, y, w * m.w, h);
  ctx.fillStyle = '#3ea42f'; ctx.fillRect(x + w * (m.c - m.w * 0.14), y, w * m.w * 0.28, h);
  ctx.fillStyle = C.red; ctx.fillRect(x + w * z1, y, w * (1 - z1), h);
  ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(x, y, w, h * 0.3);
  ctx.restore();
  ctx.lineWidth = 3; ctx.strokeStyle = C.ink; rr(x, y, w, h, h * 0.35); ctx.stroke();
  const lfs = clamp(h * 0.32, 10, 18);
  txt('TOO SMALL', x + w * z0 / 2, y + h / 2, lfs, { comic: true, fill: '#fff', maxW: w * z0 * 0.85 });
  txt('TOO BIG', x + w * (z1 + 1) / 2, y + h / 2, lfs, { comic: true, fill: '#fff', maxW: w * (1 - z1) * 0.85 });
  txt('JUST RIGHT', x + w * m.c, y + h / 2, lfs * 0.9, { comic: true, fill: '#fff', maxW: w * m.w * 0.85 });
  const nx = x + w * m.pos;
  const fl = m.stopped && Math.floor(G.pt * 10) % 2 === 0;
  const tsz = Math.min(h * 0.3, fs * 0.7);
  ctx.fillStyle = fl ? '#fff' : C.ink; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(nx, y + h * 0.15); ctx.lineTo(nx - tsz, y - tsz * 1.1); ctx.lineTo(nx + tsz, y - tsz * 1.1); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillRect(nx - 2, y, 4, h + 4);
  ctx.beginPath(); ctx.moveTo(nx, y + h * 0.85); ctx.lineTo(nx - tsz, y + h + tsz * 1.1); ctx.lineTo(nx + tsz, y + h + tsz * 1.1); ctx.closePath(); ctx.fill(); ctx.stroke();
  if (tip) txt('TAP when the needle is in the GREEN!', x + w / 2, y + h + fs * 1.5, fs * 0.85, { fill: '#fff', bold: true, a: 0.6 + Math.sin(G.t * 8) * 0.4, maxW: w * 0.95 });
}

function drawStamp() {
  const s = G.stamp; if (!s || s.t > 1.6) return;
  const k = eBack(s.t / 0.35);
  const a = s.t > 1.2 ? 1 - (s.t - 1.2) / 0.4 : 1;
  let fs = clamp(U * (s.big ? 12 : 10.5), 34, 110);
  let x = W / 2, y = H * 0.42, maxW = W * 0.88;
  if (G.state === 'hungry') { if (LAND) { x = W * 0.32; y = H * 0.6; maxW = W * 0.55; } else { y = H * 0.73; } }
  fs = fit(s.text, maxW, fs, { comic: true });
  txt(s.text, x, y, fs, { comic: true, fill: s.color, stroke: '#fff', lw: fs * 0.22, sc: k, rot: s.rot, a });
  txt(s.text, x, y, fs, { comic: true, fill: s.color, sc: k, rot: s.rot, a });
}
function drawFx() {
  for (const f of G.fx) txt(f.s, f.x, f.y - f.t * 40, fsz(4), { comic: true, fill: f.color || C.yellow, stroke: C.ink, lw: 4, a: 1 - f.t / 1.2 });
}

// ---------- scenes ----------
function drawTitle() {
  drawWorld(false);
  const fs = LAND ? Math.min(H * 0.12, W * 0.07, 110) : Math.min(W * 0.13, H * 0.07, 90);
  const ty = Math.max(H * 0.1, fs * 0.9);
  const wob = Math.sin(G.t * 2) * 0.03;
  txt('BAD BILLY', W / 2, ty, fs, { comic: true, fill: '#f6c935', stroke: '#6b4512', lw: fs * 0.22, rot: -0.04 + wob, maxW: W * 0.9 });
  txt('THE BIRD', W / 2, ty + fs * 0.95, fs * 0.8, { comic: true, fill: '#f6c935', stroke: '#6b4512', lw: fs * 0.2, rot: 0.03 - wob, maxW: W * 0.8 });
  txt('"BIGGER WORM, MATE!"', W / 2, ty + fs * 1.95, fs * 0.5, { comic: true, fill: C.pink, stroke: C.ink, lw: fs * 0.12, maxW: W * 0.9 });
  const bh = clamp(U * 12, 50, 76), by = H - bh * (LAND ? 1.1 : 1.6);
  const titleBottom = ty + fs * 2.4, space = by - bh * 0.6 - titleBottom;
  const bw = Math.min(W * 0.9, space * 1.45, LAND ? 640 : 520);
  if (bw > 60) drawBilly(W * 0.5, titleBottom + space * 0.55, bw);
  button('TAP TO PLAY', W / 2, by, Math.min(W * 0.72, 340), bh, () => onTap(), { pulse: true });
  if (SAVE.found.length || SAVE.best) txt('Endings found ' + SAVE.found.length + '/5   ·   Best ' + SAVE.best, W / 2, by + bh * 0.85, fsz(3), { fill: '#fff', stroke: C.ink, lw: 3.5, bold: true, maxW: W * 0.9 });
  // link to the second game
  const ih = clamp(U * 8, 34, 48), im = clamp(U * 2, 8, 14);
  button('PTOOEY! ▸', im + ih * 2, im + ih / 2, ih * 4, ih, () => { Voice.stop(); location.href = 'ptooey/'; }, { bg: '#ff9ec0', size: ih * 0.42 });
  txt('NEW!', im + ih * 3.85, im + ih * 0.12, ih * 0.32, { comic: true, fill: C.yellow, stroke: C.ink, lw: 4, rot: 0.25 });
  audioButtons();
}

function introScene(kind, x, y, w, h) {
  ctx.save(); rr(x, y, w, h, 12); ctx.clip();
  skyGradient(x, y, w, h);
  const m = Math.min(w, h);
  if (kind === 'caught') {
    drawHomeIsland(x + w * 0.42, y + h * 1.12, w * 1.05, { worms: false });
    img('billy_front_open', x + w * 0.66, y + h * 0.5 + Math.sin(G.t * 2) * 4, m * 0.95);
    imgH('wazza_scared', x + w * 0.24, y + h * 0.9 - Math.abs(Math.sin(G.t * 12)) * 4, m * 0.36);
    txt('EEK!', x + w * 0.2, y + h * 0.4, m * 0.09, { comic: true, fill: C.pink, stroke: C.ink, lw: 4, rot: -0.15 });
  } else {
    drawBilly(x + w * 0.5, y + h * 0.52, Math.min(w * 0.9, h * 1.3), { talking: G.talk && !G.talk.done });
    txt('?', x + w * 0.8, y + h * 0.2, m * 0.12, { comic: true, fill: C.yellow, stroke: C.ink, lw: 4 });
  }
  ctx.restore();
  ctx.lineWidth = 3; ctx.strokeStyle = C.ink; rr(x, y, w, h, 12); ctx.stroke();
}
// pick the biggest font size at which `text` wraps into width w and height h
function fitBlock(text, w, h, maxFs, lh) {
  for (let fs = maxFs; fs > 10; fs -= 1) { const lines = wrap(text, w, fs, { bold: true }); if (lines.length * fs * lh <= h) return { fs, lines }; }
  return { fs: 10, lines: wrap(text, w, 10, { bold: true }) };
}
function drawIntro() {
  drawWorld(false);
  const p = INTRO[Math.min(G.intro, INTRO.length - 1)];
  const k = eOut(G.st / 0.4);
  ctx.save(); ctx.globalAlpha = k;
  const cw = LAND ? Math.min(W * 0.9, H * 1.7, 1300) : W * 0.92, ch = LAND ? H * 0.86 : Math.min(H * 0.84, W * 1.8);
  const cx = W / 2 - cw / 2, cy = H / 2 - ch / 2 + (1 - k) * 30;
  ctx.fillStyle = 'rgba(59,36,20,0.3)'; rr(cx + 6, cy + 10, cw, ch, 18); ctx.fill();
  ctx.fillStyle = C.cream; rr(cx, cy, cw, ch, 18); ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = C.ink; ctx.stroke();
  const pad = clamp(U * 3, 12, 24), hint = fsz(2.8);
  if (LAND) {
    introScene(p.scene, cx + pad, cy + pad, cw * 0.5, ch - pad * 2);
    const tx = cx + cw * 0.5 + pad * 2, tw = cw - cw * 0.5 - pad * 4, th = ch - pad * 2 - hint * 2.5;
    const { fs, lines } = fitBlock(p.text, tw, th, clamp(H * 0.05, 14, 30), 1.55);
    const top = cy + pad + (th - lines.length * fs * 1.55) / 2;
    lines.forEach((l, i) => txt(l, tx + tw / 2, top + fs * 0.78 + i * fs * 1.55, fs, { bold: true }));
  } else {
    const ph = ch * 0.56;
    introScene(p.scene, cx + pad, cy + pad, cw - pad * 2, ph);
    const tw = cw - pad * 3, th = ch - ph - pad * 3 - hint * 2;
    const { fs, lines } = fitBlock(p.text, tw, th, clamp(W * 0.05, 14, 24), 1.5);
    const top = cy + pad * 2 + ph + (th - lines.length * fs * 1.5) / 2;
    lines.forEach((l, i) => txt(l, cx + cw / 2, top + fs * 0.75 + i * fs * 1.5, fs, { bold: true }));
  }
  txt('tap to continue ▶', cx + cw - pad, cy + ch - hint * 1.2, hint, { align: 'right', fill: '#b06a8a', a: 0.5 + Math.sin(G.t * 5) * 0.5 });
  ctx.restore();
  audioButtons();
}

function drawFlight() {
  drawWorld(true);
  const r = riderFlight();
  drawBilly(r.x, r.y, r.w, { rot: G.tummy < 0.3 ? Math.sin(G.t * 40) * 0.03 : 0, fast: true });
  drawHUD();
  if (G.fib > 0) {
    const bh = clamp(U * 13, 56, 84), bw = Math.min(W * 0.84, 420);
    button("HE'S RIGHT HERE!", W / 2, H - bh * 0.75 - clamp(U * 2, 8, 16), bw, bh, () => startReveal(G.fib),
      { sub: 'show Billy now · ' + TIER_NAME[G.fib] + ' fib', bg: C.pink, pulse: G.fib >= 3 });
  } else if (G.firstRun && G.st < 3.8) {
    bubble("Billy's tummy is emptying... when it's empty, he gets HUNGRY. Have a fib ready!", W / 2, LAND ? H * 0.86 : H * 0.82, LAND ? W * 0.5 : W * 0.84, fsz(3.4), null, { name: 'HOW TO PLAY', nameBg: '#fff' });
  }
  drawFx(); drawStamp();
}

function drawHungry() {
  drawWorld(false);
  const k = G.phase === 'rise' ? eOut(G.pt / 0.6) : G.phase === 'sink' ? 1 - eOut(G.pt / 0.5) : 1;
  ctx.fillStyle = 'rgba(70,25,60,' + (0.4 * k) + ')'; ctx.fillRect(0, 0, W, H);
  const f = riderFlight(), h = riderHungry();
  const r = G.res;
  const bad = r && (r.kind === 'small' || r.kind === 'big') && G.phase === 'verdict';
  const wormTalking = G.phase === 'verdict' && G.vstep === 'worm';
  const billyTalking = !wormTalking && G.talk && G.talk.who === 'billy' && !G.talk.done;
  const worm = drawBilly(lerp(f.x, h.x, k), lerp(f.y, h.y, k), lerp(f.w, h.w, k), { rider: bad || G.phase === 'meter' ? 'scared' : true, wiggle: bad, talking: wormTalking && !(G.talk && G.talk.done) });
  const b = bigBilly();
  let by = lerp(H + b.s * 0.6, b.y, k), rot = Math.sin(G.t * 2) * 0.02, bs = b.s;
  if (G.phase === 'verdict' && r) {
    if (bad) { rot += Math.sin(G.pt * 18) * 0.06 * Math.max(0, 1 - G.pt / 1.5); bs *= 1 + 0.06 * eOut(G.pt / 0.3); }
    else by -= Math.abs(Math.sin(G.pt * 9)) * b.s * 0.04 * Math.max(0, 1 - G.pt / 2);
  }
  // beak flaps open/shut while Billy is talking
  const open = billyTalking ? Math.floor(G.t * 7) % 2 === 0 : (G.phase !== 'verdict' || bad);
  img(open ? 'billy_front_open' : 'billy_front', b.x, by, bs, { rot });
  const head = { x: b.x, y: by - bs * 0.1 };
  const s = bubbleSlot('billy'), sw = bubbleSlot('wazza'), fs = fsz(LAND ? 3.9 : 4.2);
  if ((G.phase === 'rise' && G.pt > 0.3) || G.phase === 'meter') {
    bubble(G.billyLine, s.x, s.y, s.mw, fs, [head.x, head.y], { name: 'BAD BILLY', talking: billyTalking, sc: eBack(G.phase === 'meter' ? 1 : (G.pt - 0.3) / 0.25) });
  } else if (G.phase === 'verdict' && r) {
    if (G.vstep === 'worm') bubble(r.worm, sw.x, sw.y, sw.mw, fs, [worm.wx, worm.wy], { name: 'WAZZA', nameBg: C.pink, talking: G.talk && !G.talk.done, sc: eBack(G.vt / 0.25) });
    else bubble(r.billy, s.x, s.y, s.mw, fs, [head.x, head.y], { name: 'BAD BILLY', talking: billyTalking, sc: eBack(G.vt / 0.25 + (G.vstep === 'wait' ? 1 : 0)) });
    if (r.pts && !r.popped) { r.popped = true; popFx('+' + r.pts, worm.wx + 40, worm.wy, C.yellow); }
    if (r.healed && G.pt > 0.4 && G.pt < 1.8) txt('+1 PATIENCE!', W / 2, LAND ? H * 0.7 : H * 0.58 + fs * 3, fs, { comic: true, fill: C.yellow, stroke: C.ink, lw: 4 });
  }
  if (G.phase !== 'sink') drawMeter(G.phase === 'rise' ? G.pt / 0.6 : 1);
  if (G.phase === 'verdict' && G.vt > 0.5) txt('tap to skip', W / 2, H - fs * 1.1, fs * 0.75, { fill: '#fff', a: 0.4 + Math.sin(G.t * 6) * 0.3, bold: true, stroke: C.ink, lw: 3 });
  drawHUD(); drawFx(); drawStamp();
}

// ---------- endings ----------
function artBox() { return LAND ? { x: W * 0.03, y: H * 0.05, w: W * 0.5, h: H * 0.9 } : { x: W * 0.04, y: H * 0.03, w: W * 0.92, h: H * 0.43 }; }
const sfxOnce = new Set();
function onceSfx(key) { const k = G.runId + ':' + G.state + G.ending + key; if (!sfxOnce.has(k)) { sfxOnce.add(k); SFX[key](); } }
function drawRevealArt(e, t) {
  const a = artBox();
  ctx.save(); rr(a.x, a.y, a.w, a.h, 18); ctx.clip();
  skyGradient(a.x, a.y, a.w, a.h);
  drawSun(a.x + a.w * 0.8, a.y + a.h * 0.18, Math.min(a.w, a.h) * 0.06);
  const cx = a.x + a.w / 2, cy = a.y + a.h / 2, m = Math.min(a.w, a.h);
  const sfs = clamp(m * 0.12, 24, 90);
  const ground = () => img('island', cx, a.y + a.h + m * 0.12, a.w * 1.25);
  const talking = G.talk && !G.talk.done;
  if (e === 1) { // THE SNAG
    ground();
    const eaten = t > 1.4;
    const s = eaten ? Math.max(0, 1 - (t - 1.4) / 0.25) : eBack(t / 0.5);
    img('hotdog', cx - m * 0.15, cy + m * 0.12, m * 0.5 * s);
    const bx = lerp(a.x + a.w + m * 0.4, cx + m * 0.22, eOut((t - 0.6) / 0.6));
    const open = (t > 1.2 && t < 1.7) || (talking && G.talk.who === 'billy' && Math.floor(G.t * 7) % 2 === 0);
    img(open ? 'billy_front_open' : 'billy_front', bx, cy - m * 0.02, m * 0.75, { rot: Math.sin(G.t * 3) * 0.04 });
    if (t > 0.3 && t < 1.4) txt('TA-DA!', cx - m * 0.15, a.y + m * 0.14, sfs, { comic: true, fill: C.yellow, stroke: C.ink, lw: 5, rot: -0.08 });
    if (eaten) { onceSfx('chomp'); txt('CHOMP!', cx - m * 0.15, cy + m * 0.1, sfs * eBack((t - 1.4) / 0.3), { comic: true, fill: C.red, stroke: '#fff', lw: 7, rot: 0.1 }); }
    if (t > 2.0) { txt('*BURP*', cx + m * 0.3, a.y + m * 0.12, sfs * 0.7, { comic: true, fill: C.pink, stroke: C.ink, lw: 4 }); imgH('wazza', a.x + m * 0.14 - (t - 2) * m * 0.08, a.y + a.h - m * 0.02, m * 0.28, { flip: true }); }
  } else if (e === 2) { // BIG BAZZA
    ground();
    img('billy_front', cx + m * 0.22, cy - m * 0.05, m * 0.72, { rot: Math.sin(G.t * 1.5) * 0.12 });
    const by = lerp(a.y + a.h + m * 0.5, a.y + a.h - m * 0.03, eBack((t - 0.2) / 0.6)) - (talking ? Math.abs(Math.sin(G.t * 12)) * m * 0.015 : 0);
    imgH('bazza', cx - m * 0.2, by, m * 0.5);
    imgH('wazza', cx - m * 0.38, by, m * 0.3);
    if (t > 1) {
      bubble("G'day. I'm Bazza. I'm... medium.", cx - m * 0.1, a.y + m * 0.12, m * 0.7, clamp(m * 0.045, 13, 22), [cx - m * 0.18, by - m * 0.45], { name: 'BAZZA', nameBg: C.pink, sc: eBack((t - 1) / 0.25) });
      txt('?', cx + m * 0.38, cy - m * 0.3 + Math.sin(G.t * 4) * 5, sfs, { comic: true, fill: C.yellow, stroke: C.ink, lw: 5 });
      txt('?', cx + m * 0.46, cy - m * 0.38 + Math.cos(G.t * 4) * 5, sfs * 0.7, { comic: true, fill: C.yellow, stroke: C.ink, lw: 4 });
    }
  } else if (e === 3) { // THE BONK
    ground();
    imgH('shazza', cx - m * 0.28, a.y + a.h - m * 0.03, m * 0.45);
    const hit = t > 1.1, ft = hit ? t - 1.1 : 0;
    img('billy_front', cx + m * 0.24 + ft * m * 0.25, cy - m * 0.08 - ft * m * 0.35, m * 0.65, { rot: hit ? ft * 10 : Math.sin(G.t * 3) * 0.05 });
    if (t > 0.5 && !hit) {
      const p = (t - 0.5) / 0.6, x0 = cx - m * 0.12, y0 = cy + m * 0.12, x1 = cx + m * 0.24, y1 = cy - m * 0.25;
      ctx.fillStyle = '#ffad2e'; ctx.strokeStyle = C.ink; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(lerp(x0, x1, p), lerp(y0, y1, p) - Math.sin(p * Math.PI) * m * 0.25, m * 0.04, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    if (hit) { onceSfx('bonk'); if (t < 2.6) txt('BONK!', cx + m * 0.15, a.y + m * 0.15, sfs * eBack((t - 1.1) / 0.3), { comic: true, fill: C.yellow, stroke: C.ink, lw: 6, rot: -0.12 }); }
  } else if (e === 4) { // WORMSVILLE
    drawHomeIsland(cx, a.y + a.h + m * 0.12 + (1 - eOut(t / 0.8)) * m * 0.4, a.w * 1.1, { worms: true });
    const fly = t > 1.3 ? (t - 1.3) : 0;
    img('billy_front_open', cx + m * 0.25 + fly * m * 0.5, a.y + m * 0.28 - fly * m * 0.4, m * 0.5, { rot: fly * 1.5 });
    if (t > 0.6) txt('OI!!', cx - m * 0.2, a.y + m * 0.16, sfs * eBack((t - 0.6) / 0.3), { comic: true, fill: C.pink, stroke: C.ink, lw: 6, rot: -0.1 });
    if (t > 0.9) txt('OI!', cx - m * 0.36, a.y + m * 0.32, sfs * 0.6 * eBack((t - 0.9) / 0.3), { comic: true, fill: '#fff', stroke: C.ink, lw: 4, rot: 0.15 });
  } else if (e === 5) { // GULP — the book's ending
    ground();
    const z = lerp(1.4, 1, eOut(t / 0.9)) * (talking ? 1 + Math.abs(Math.sin(G.t * 8)) * 0.02 : 1);
    imgH('giant', cx, a.y + a.h + m * 0.02, a.h * 0.9 * z, { rot: Math.sin(G.t * 2) * 0.02 });
    const gs = fit('GULP!', a.w * 0.8, sfs * 1.6, { comic: true }) * eBack((t - 0.2) / 0.35);
    txt('GULP!', cx, a.y + m * 0.14, gs, { comic: true, fill: '#5ec8f0', stroke: '#5ec8f0', lw: gs * 0.32, rot: -0.06 });
    txt('GULP!', cx, a.y + m * 0.14, gs, { comic: true, fill: '#b0337f', stroke: '#fff', lw: gs * 0.12, rot: -0.06 });
  } else if (e === 0) { // gulped (game over)
    const kk = eBack(t / 0.5);
    const open = talking && G.talk.who === 'billy' && Math.floor(G.t * 7) % 2 === 0;
    img(open ? 'billy_front_open' : 'billy_front', cx, cy + m * 0.08, m * 0.95 * kk, { rot: Math.sin(G.t * 2) * 0.03 });
    if (t > 0.5 && !open) {
      const tx = cx - m * 0.09 * kk, ty = cy + m * 0.08 + m * 0.33 * kk;
      ctx.strokeStyle = '#7b3a5c'; ctx.lineCap = 'round'; ctx.lineWidth = m * 0.035;
      ctx.beginPath(); ctx.moveTo(tx, ty); ctx.quadraticCurveTo(tx - m * 0.04, ty + m * 0.06 + Math.sin(G.t * 12) * m * 0.02, tx - m * 0.02, ty + m * 0.1); ctx.stroke();
      ctx.strokeStyle = '#f7c3dd'; ctx.lineWidth = m * 0.022; ctx.stroke();
    }
    txt('GULP!', cx, a.y + m * 0.13, sfs * 1.2 * eBack((t - 0.3) / 0.3), { comic: true, fill: C.purple, stroke: '#fff', lw: 8, rot: -0.08 });
  }
  ctx.restore();
  ctx.lineWidth = 4; ctx.strokeStyle = C.ink; rr(a.x, a.y, a.w, a.h, 18); ctx.stroke();
}
function drawEndingsRow(cx, cy, size, hi) {
  const gap = size * 1.25;
  for (let i = 1; i <= 5; i++) {
    const x = cx + (i - 3) * gap, found = SAVE.found.includes(i);
    const pulse = i === hi ? 1 + Math.sin(G.t * 8) * 0.08 : 1;
    ctx.beginPath(); ctx.arc(x, cy, size * 0.48 * pulse, 0, Math.PI * 2);
    ctx.fillStyle = found ? (i === 5 ? '#c86fd0' : C.yellow) : '#d9ccd3'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = C.ink; ctx.stroke();
    txt(found ? String(i) : '?', x, cy + 1, size * 0.5, { comic: true, fill: found ? C.ink : '#8a7884' });
  }
}
function drawEnd() {
  drawWorld(false);
  ctx.fillStyle = 'rgba(70,25,60,0.25)'; ctx.fillRect(0, 0, W, H);
  const e = G.state === 'gulped' ? 0 : G.ending, t = G.st;
  ctx.save(); if (G.shake > 0) ctx.translate(rnd(-G.shake, G.shake), rnd(-G.shake, G.shake));
  drawRevealArt(e, t);
  ctx.restore();
  const iconBand = clamp(U * 8, 34, 48) + clamp(U * 2, 8, 14) * 1.5, pTop = LAND ? (H < 600 ? iconBand : H * 0.05) : 0;
  const P = LAND ? { x: W * 0.56, y: pTop, w: W * 0.41, h: H * 0.95 - pTop } : { x: W * 0.04, y: H * 0.48, w: W * 0.92, h: H * 0.49 };
  const k = eOut((t - 0.5) / 0.5);
  if (k > 0) {
    ctx.save(); ctx.globalAlpha = k;
    ctx.fillStyle = C.cream; rr(P.x, P.y, P.w, P.h, 18); ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = C.ink; ctx.stroke();
    const bh = clamp(P.h * 0.13, 46, 70);
    const caption = e === 0 ? GAMEOVER.line : ENDINGS[e].line;
    // shrink everything together until the whole panel's content fits above the buttons
    const avail = P.h - bh * 1.5, iw = P.w * 0.86;
    let fs = clamp(Math.min(P.w * 0.055, 26), 12, 26), lines;
    for (; fs > 11; fs -= 0.5) {
      lines = wrap(caption, iw, fs, { bold: true });
      const need = fs * (e === 0 ? 1.6 + 2.0 : 1.6 + 1.7 + 2.0) + lines.length * fs * 1.4 + fs * (0.5 + 1.8 + 1.5 + 1.4) + Math.min(fs * 2.4, P.w / 7) + (e > 0 && e < 5 ? fs * 1.8 : 0);
      if (need <= avail) break;
    }
    let y = P.y + fs * 1.4;
    const cxp = P.x + P.w / 2;
    if (e === 0) {
      txt('WAZZA GOT GULPED!', cxp, y, fs * 1.6, { comic: true, fill: C.red, stroke: C.ink, lw: 3, maxW: iw });
      y += fs * 2.0;
    } else {
      txt('ENDING ' + e + ' OF 5' + (G.newEnding ? '  ·  NEW!' : ''), cxp, y, fs * 0.9, { comic: true, fill: e === 5 ? C.purple : '#c0607e', maxW: iw });
      y += fs * 1.7;
      txt(ENDINGS[e].name, cxp, y, fs * 2.1, { comic: true, fill: C.yellow, stroke: C.ink, lw: 5, maxW: iw });
      y += fs * 2.0;
    }
    lines.forEach(l => { txt(l, cxp, y, fs, { bold: true }); y += fs * 1.4; });
    y += fs * 0.5;
    txt('SCORE ' + G.score + (G.newBest ? '  ·  NEW BEST!' : ''), cxp, y, fs * 1.2, { comic: true, maxW: iw });
    y += fs * 1.8;
    txt('Endings found:', cxp, y, fs * 0.85, { fill: '#8a6a5a', bold: true });
    const rs = Math.min(fs * 2.4, P.w / 7);
    y += fs * 0.6 + rs * 0.6;
    drawEndingsRow(cxp, y, rs, e);
    if (e > 0 && e < 5) { y += rs * 0.6 + fs * 1.0; txt(e < 4 ? 'Fib bigger to find the bigger endings...' : 'Only one ending left. Go big or go home!', cxp, y, fs * 0.8, { fill: '#8a6a5a', maxW: iw }); }
    ctx.restore();
    if (t > 1.0) {
      const gap = bh * 0.25, menuW = Math.min(P.w * 0.28, 140), playW = Math.min(P.w * 0.9 - menuW - gap, 300);
      const total = playW + gap + menuW, x0 = cxp - total / 2, byy = P.y + P.h - bh * 0.8;
      button('PLAY AGAIN', x0 + playW / 2, byy, playW, bh, () => { G.firstRun = false; startRun(); }, { pulse: true });
      button('MENU', x0 + playW + gap + menuW / 2, byy, menuW, bh * 0.85, () => { Voice.stop(); setState('title'); }, { bg: '#fff', size: bh * 0.32 });
    }
  }
  audioButtons();
}

// ---------- main loop ----------
let last = 0;
function render() {
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  BTN = [];
  ctx.save();
  if (G.shake > 0 && G.state !== 'reveal' && G.state !== 'gulped') ctx.translate(rnd(-G.shake, G.shake), rnd(-G.shake, G.shake));
  switch (G.state) {
    case 'loading':
      skyGradient(0, 0, W, H);
      txt('Loading Bad Billy...', W / 2, H / 2, fsz(5), { comic: true, fill: C.yellow, stroke: C.ink, lw: 5 }); break;
    case 'title': drawTitle(); break;
    case 'intro': drawIntro(); break;
    case 'flight': drawFlight(); break;
    case 'hungry': drawHungry(); break;
    case 'reveal': case 'gulped': drawEnd(); break;
  }
  ctx.restore();
}
function frame(ts) {
  const dt = Math.min(0.05, (ts - last) / 1000 || 0); last = ts;
  update(dt); render();
  requestAnimationFrame(frame);
}
addEventListener('resize', () => { resize(); for (const c of clouds) c.y = clamp(c.y, 0, H * 0.7); });
resize();
requestAnimationFrame(frame);
const fontsReady = document.fonts
  ? Promise.race([Promise.all([document.fonts.load('40px "Luckiest Guy"'), document.fonts.load('20px "Short Stack"')]), new Promise(r => setTimeout(r, 2500))]).catch(() => { })
  : Promise.resolve();
Promise.all([loadAll(), fontsReady]).then(() => { initWorld(); setState('title'); });
