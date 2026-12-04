'use strict';
/* BILLY'S BIG BREKKIE — drawing, screens, input and the main loop. */

// ---------- backdrop ----------
const clouds = Array.from({ length: 6 }, () => ({ x: Math.random(), y: rnd(0.05, 0.35), s: rnd(0.7, 1.3), v: rnd(0.004, 0.012) }));
function drawBack() {
  const g = ctx.createLinearGradient(0, 0, 0, GYs);
  g.addColorStop(0, '#f1b0c8'); g.addColorStop(0.5, '#fbd8da'); g.addColorStop(1, '#fff0df');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const r = Math.min(W, H) * 0.07, sx = W * 0.8, sy = GYs * 0.22;
  const glow = ctx.createRadialGradient(sx, sy, 0, sx, sy, r * 5);
  glow.addColorStop(0, 'rgba(255,250,200,0.9)'); glow.addColorStop(1, 'rgba(255,250,200,0)');
  ctx.fillStyle = glow; ctx.fillRect(sx - r * 5, sy - r * 5, r * 10, r * 10);
  ctx.fillStyle = '#fff3a8'; ctx.beginPath(); ctx.arc(sx, sy, r, 0, Math.PI * 2); ctx.fill();
  for (const c of clouds) {
    c.x += c.v / 60; if (c.x > 1.2) c.x = -0.2;
    const s = c.s * U * 5, cx = c.x * W, cy = c.y * GYs;
    ctx.fillStyle = 'rgba(255,240,246,0.9)';
    for (const [ox, oy, q] of [[-1.4, 0.2, 0.8], [-0.5, -0.3, 1.1], [0.6, -0.1, 0.95], [1.5, 0.25, 0.7]]) { ctx.beginPath(); ctx.arc(cx + ox * s, cy + oy * s, q * s, 0, Math.PI * 2); ctx.fill(); }
  }
  // far hills, red rock, Billy's tree
  ctx.fillStyle = '#eab091';
  ctx.beginPath(); ctx.moveTo(0, GYs);
  for (let x = 0; x <= W + 20; x += 20) ctx.lineTo(x, GYs - U * 9 - Math.sin(x / W * 7) * U * 4 - Math.sin(x / W * 17 + 1) * U * 1.5);
  ctx.lineTo(W, GYs); ctx.closePath(); ctx.fill();
  const rx = W * 0.42, rw = Math.min(W * 0.3, U * 45), rh = rw * 0.33;
  ctx.fillStyle = '#d6785a'; ctx.strokeStyle = 'rgba(59,36,20,0.6)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(rx - rw / 2, GYs - U * 3); ctx.bezierCurveTo(rx - rw * 0.45, GYs - rh * 1.1, rx - rw * 0.2, GYs - rh * 1.15, rx, GYs - rh * 1.12);
  ctx.bezierCurveTo(rx + rw * 0.3, GYs - rh * 1.1, rx + rw * 0.45, GYs - rh, rx + rw / 2, GYs - U * 3); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.save(); ctx.globalAlpha = 0.9; imgH('tree', W - Math.min(W * 0.06, U * 8), GYs + U * 2, Math.min(GYs * 0.95, U * 75)); ctx.restore();
  // ground
  const gg = ctx.createLinearGradient(0, GYs, 0, H);
  gg.addColorStop(0, '#c98a4a'); gg.addColorStop(1, '#9c6034');
  ctx.fillStyle = gg; ctx.fillRect(0, GYs, W, H - GYs);
  ctx.fillStyle = '#8fcf5a'; ctx.fillRect(0, GYs - U * 0.6, W, U * 2);
  ctx.strokeStyle = C.ink; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, GYs - U * 0.6); ctx.lineTo(W, GYs - U * 0.6); ctx.stroke();
  ctx.fillStyle = '#6fb544';
  const st = U * 4;
  for (let x = 0; x < W; x += st) { ctx.beginPath(); ctx.moveTo(x, GYs); ctx.lineTo(x + st * 0.2, GYs - U * 2); ctx.lineTo(x + st * 0.4, GYs); ctx.fill(); }
  ctx.fillStyle = 'rgba(90,50,20,0.25)';
  for (let i = 0; i < 14; i++) { const x = (i * 0.137 * W + 31) % W, y = GYs + (H - GYs) * (0.3 + (i * 0.37 % 0.6)); ctx.beginPath(); ctx.ellipse(x, y, U * 1.2, U * 0.7, 0, 0, Math.PI * 2); ctx.fill(); }
}
const holeR = () => clamp(U * 6, 22, 70);
function drawHoles() {
  for (const h of HOLES) {
    const r = holeR(), j = h.shake ? rnd(-1, 1) * U * 0.6 : 0;
    ctx.fillStyle = '#4a2a18'; ctx.strokeStyle = C.ink; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(h.x + j, GYs + U * 0.5, r, r * 0.28, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    if (h.busy && h.busy.type === 'lunge' && h.busy.state === 'warn') {
      const k = Math.abs(Math.sin(G.t * 18));
      txt('!', h.x, GYs - U * 7 - k * U, U * 9, { comic: true, fill: C.red, stroke: '#fff', lw: U * 1.4 });
      ctx.fillStyle = 'rgba(60,20,10,' + (0.2 + k * 0.2) + ')'; ctx.beginPath(); ctx.ellipse(h.x, GYs + U * 0.5, r * 1.5, r * 0.4, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
}
function holeLips() {
  ctx.strokeStyle = '#7a4a26'; ctx.lineWidth = U * 0.9; ctx.lineCap = 'round';
  for (const h of HOLES) { const r = holeR(); ctx.beginPath(); ctx.ellipse(h.x, GYs + U * 0.5, r, r * 0.28, 0, 0.15, Math.PI - 0.15); ctx.stroke(); }
}

// ---------- worms ----------
function dangerGlow(x, y, r) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, 'rgba(255,50,70,' + (0.32 + Math.sin(G.t * 8) * 0.1) + ')'); g.addColorStop(1, 'rgba(255,50,70,0)');
  ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
}
function drawWormEntity(w) {
  if (w.type === 'hotdog') return drawSnag(w);
  if ((w.type === 'lunge' && w.state === 'warn') || !w.pts) return;
  if (w.danger && w.head.y < GYs) dangerGlow(w.head.x, w.head.y, w.R * 5);
  if (w.type === 'balloon') {
    const br = Math.max(U * 4.5, w.R * 2.4), bx = w.head.x + Math.sin(G.t * 2) * U, by = w.head.y - w.R * 1.4 - br * 1.6;
    ctx.strokeStyle = C.ink; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(bx, by + br); ctx.quadraticCurveTo(bx + Math.sin(G.t * 3) * U, (by + br + w.head.y) / 2, w.head.x, w.head.y - w.R); ctx.stroke();
    const bg = ctx.createRadialGradient(bx - br * 0.35, by - br * 0.4, br * 0.1, bx, by, br * 1.1);
    const col = ['#ff6b8a', '#6fb8e8', '#ffd83a'][w.col || 0];
    bg.addColorStop(0, '#fff'); bg.addColorStop(0.25, col); bg.addColorStop(1, col);
    ctx.fillStyle = bg; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(bx, by, br * 0.86, br, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(bx - br * 0.15, by + br); ctx.lineTo(bx + br * 0.15, by + br); ctx.lineTo(bx, by + br * 0.88); ctx.fill();
  }
  drawWorm(w);
}
function drawSnag(w) {
  const s = w.len, x = w.x, y = w.y;
  ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(G.t * 4) * 0.15);
  ctx.globalAlpha = 0.45 + Math.sin(G.t * 10) * 0.15; ctx.fillStyle = '#fff2a0'; ctx.beginPath(); ctx.arc(0, 0, s * 0.85, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
  ctx.strokeStyle = C.ink; ctx.lineWidth = Math.max(2, s * 0.05);
  const bun = ctx.createLinearGradient(0, -s * 0.3, 0, s * 0.4); bun.addColorStop(0, '#f7cf86'); bun.addColorStop(1, '#c98a3a');
  ctx.fillStyle = bun; ctx.beginPath(); ctx.ellipse(0, s * 0.12, s * 0.62, s * 0.26, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  const sg = ctx.createLinearGradient(0, -s * 0.2, 0, s * 0.15); sg.addColorStop(0, '#e0614a'); sg.addColorStop(1, '#9c2f20');
  ctx.fillStyle = sg; ctx.beginPath(); rr(-s * 0.72, -s * 0.16, s * 1.44, s * 0.3, s * 0.15); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = s * 0.04; ctx.beginPath(); ctx.moveTo(-s * 0.5, -s * 0.08); ctx.lineTo(s * 0.4, -s * 0.08); ctx.stroke();
  ctx.strokeStyle = '#ffd400'; ctx.lineWidth = s * 0.06; ctx.beginPath();
  for (let i = 0; i <= 8; i++) ctx.lineTo(-s * 0.5 + i * s * 0.125, -s * 0.02 + (i % 2 ? -1 : 1) * s * 0.06); ctx.stroke();
  ctx.restore();
  txt('SIZZLE!', x, y - s * 0.75, U * 2.8, { comic: true, fill: '#ff8a3c', stroke: C.ink, lw: U * 0.7 });
}
function drawSlurp(s) {
  const bp = beakPoint(), k = clamp(s.t / 0.3, 0, 1), w = s.w;
  const pts = s.pts.map((p, i) => { const q = clamp(k * 1.7 - (WN - 1 - i) / (WN - 1) * 0.7, 0, 1), e = q * q; return { x: lerp(p.x, bp.x, e), y: lerp(p.y, bp.y, e) + Math.sin(i * 1.3 + G.t * 40) * w.R * 0.25 * (1 - e) }; });
  const R0 = w.R; w.R = R0 * (1 - k * 0.35);
  drawWormBody(w, pts, w.danger ? WPAL.danger : WPAL.pink);
  w.R = R0;
}
// Billy being sucked into a big worm's mouth (first half-second of getting gulped)
function drawGulp() {
  const g = R.gulp; if (!g || g.t >= 0.45) return;
  const m = wormMouth(g.w), k = clamp((g.t - 0.12) / 0.33, 0, 1), e = k * k;
  const x = lerp(g.bx, m.x, e), y = lerp(g.by, m.y, e), s = 1 - e * 0.8, j = g.t < 0.12 ? rnd(-1, 1) * U * 0.9 : 0;
  // suction lines
  ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = Math.max(2, U * 0.4);
  for (let i = 0; i < 5; i++) { const a = i * 1.26 + G.t * 9, r = g.bw * 0.5 * (1 - e); ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * r * 1.3, y + Math.sin(a) * r * 1.3); ctx.lineTo(x + Math.cos(a) * r * 0.8, y + Math.sin(a) * r * 0.8); ctx.stroke(); }
  drawBillyP(x + j, y + j, g.bw * s, { face: g.face, rot: g.rot + e * 5 * g.face, scared: true, open: 0.7, flapPh: G.t * 45, look: { x: (m.x - x) * g.face, y: m.y - y } });
}
// spinning stars over a dizzy Billy
function drawDizzy(w) {
  if (!(B.dizzy > 0)) return;
  const top = billyLocal(B.x, B.y, w, B.face, B.tilt, 30, -48);
  ctx.globalAlpha = Math.min(1, B.dizzy * 2);
  for (let i = 0; i < 3; i++) {
    const a = G.t * 6 + i * 2.09, sx = top.x + Math.cos(a) * w * 0.18, sy = top.y + Math.sin(a) * w * 0.05, s = w * 0.05;
    ctx.fillStyle = '#ffe14a'; ctx.strokeStyle = C.ink; ctx.lineWidth = 2;
    ctx.beginPath(); for (let k = 0; k < 10; k++) { const b = k * Math.PI / 5, r = k % 2 ? s * 0.45 : s; ctx.lineTo(sx + Math.cos(b) * r, sy + Math.sin(b) * r); } ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  ctx.globalAlpha = 1;
}
// a worm for the menus, standing with its bottom at y
function demoWorm(x, bottom, len, o = {}) {
  const w = Object.assign({ type: 'pop', x, len, up: 1, wf: 3, ph: x * 0.01, lean: 0.15, shape: 'up', mood: 'happy', acc: 'none', dir: 1, layT: 1, cph: 0, lookAt: { x: x + 100, y: bottom - len } }, o);
  wormGeom(w);
  const dy = bottom - GYs - w.R;
  w.pts = w.pts.map(p => ({ x: p.x, y: p.y + dy })); w.head = { x: w.head.x, y: w.head.y + dy };
  drawWorm(w);
}

// ---------- Billy ----------
function drawBillyNow(x, y, w, extra = {}) {
  const st = Math.min(0.1, Math.hypot(B.vx, B.vy) / (U * 120) * 0.1);
  drawBillyP(x, y, w, Object.assign({ face: B.face, rot: B.tilt, open: B.open, excited: B.excited, scared: B.scared, blink: B.blinkT < 0, look: B.look,
    gulp: B.gulp, belly: B.belly, flapPh: B.flapPh, sx: 1 + B.sq * 0.2 + st, sy: 1 - B.sq * 0.15 - st * 0.6, glow: sizzling() }, extra));
}
function billyShadow(w) {
  const k = clamp(1 - (GYs - B.y) / GYs, 0.25, 1);
  ctx.fillStyle = 'rgba(60,25,10,' + 0.25 * k + ')'; ctx.beginPath(); ctx.ellipse(B.x, GYs + U * 0.5, w * 0.32 * k, w * 0.05 * k + 2, 0, 0, Math.PI * 2); ctx.fill();
}
// swaying grass and flowers in front of everything on the ground
const FLOWERS = Array.from({ length: 14 }, (_, i) => ({ x: (i * 0.0731 + 0.02) % 1, c: ['#fff', '#ffd83a', '#ff9ec0', '#b9a2ff'][i % 4], s: rnd(0.8, 1.3) }));
function drawFront() {
  const wind = G.t * 2;
  ctx.strokeStyle = '#4f9a32'; ctx.lineWidth = Math.max(1.5, U * 0.35); ctx.lineCap = 'round';
  const step = U * 1.6;
  for (let x = 0; x < W; x += step) {
    if (HOLES.some(h => Math.abs(h.x - x) < holeR() * 0.9)) continue;
    const hgt = U * (1.6 + ((x * 7.3) % 1.4)), sway = Math.sin(wind + x * 0.05) * U * 0.6;
    ctx.beginPath(); ctx.moveTo(x, GYs + U * 0.8); ctx.quadraticCurveTo(x + sway * 0.4, GYs - hgt * 0.4, x + sway, GYs - hgt); ctx.stroke();
  }
  for (const f of FLOWERS) {
    const x = f.x * W; if (HOLES.some(h => Math.abs(h.x - x) < holeR() * 1.2)) continue;
    const s = U * 1.1 * f.s, sway = Math.sin(wind * 0.8 + x) * U * 0.5, top = GYs - U * 3.2 * f.s;
    ctx.strokeStyle = '#4f9a32'; ctx.lineWidth = Math.max(1.5, U * 0.3); ctx.beginPath(); ctx.moveTo(x, GYs + U * 0.5); ctx.quadraticCurveTo(x, top + U, x + sway, top); ctx.stroke();
    ctx.fillStyle = f.c; ctx.strokeStyle = C.ink; ctx.lineWidth = 1.5;
    for (let p = 0; p < 5; p++) { const a = p * Math.PI * 0.4 + G.t * 0.3; ctx.beginPath(); ctx.arc(x + sway + Math.cos(a) * s, top + Math.sin(a) * s, s * 0.7, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
    ctx.fillStyle = '#f2a23a'; ctx.beginPath(); ctx.arc(x + sway, top, s * 0.6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
}

// ---------- HUD & screens ----------
function pill(s, cx, cy, size, o = {}) {
  size = fit(s, Math.min(W - 24, o.maxW || W) - size * 1.6, size, o);
  ctx.font = fontStr(size, o);
  const w = ctx.measureText(s).width + size * 1.6, h = size * 1.8;
  ctx.fillStyle = o.bg || 'rgba(255,255,255,0.92)'; rr(cx - w / 2, cy - h / 2, w, h, h / 2); ctx.fill();
  ctx.lineWidth = 2.5; ctx.strokeStyle = C.ink; ctx.stroke();
  txt(s, cx, cy + size * 0.05, size, o);
}
function card(w, h) {
  const x = (W - w) / 2, y = (H - h) / 2, sc = G.st < 0.3 ? eBack(G.st / 0.3) : 1;
  ctx.fillStyle = 'rgba(60,20,50,0.45)'; ctx.fillRect(0, 0, W, H);
  ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(sc, sc); ctx.translate(-W / 2, -H / 2);
  ctx.fillStyle = 'rgba(59,36,20,0.35)'; rr(x, y + 8, w, h, 24); ctx.fill();
  ctx.fillStyle = C.cream; rr(x, y, w, h, 24); ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = C.ink; ctx.stroke();
  return { x, y };
}
function drawHUD() {
  const m = clamp(U * 2, 8, 14), fs = fsz(3.4);
  const used = audioButtons();
  const s = clamp(U * 8, 34, 48);
  roundIcon(W - used - s - m * 0.6, m, s, () => { for (const [x, y] of [[-6, -6], [6, -6], [-6, 6], [6, 6]]) { rr(x - 4.5, y - 4.5, 9, 9, 2); ctx.fill(); } }, () => { Voice.stop(); setState('title'); });
  txt(Math.round(R.shown).toLocaleString(), m + 2, m + fs * 0.75, fs * 1.5 * (1 + (R.score - R.shown > 1 ? 0.12 : 0)), { comic: true, align: 'left', fill: C.yellow, stroke: C.ink, lw: 7 });
  // tummy / growth bar
  const bw = Math.min(W * 0.36, U * 40, 300), bh = clamp(U * 3.2, 14, 22), by = m + fs * 1.7;
  txt('SIZE ' + R.k + (R.k === MAXK ? ' (MAX)' : ''), m + 2, by + bh / 2, fs * 0.75, { comic: true, align: 'left', fill: '#fff', stroke: C.ink, lw: 4 });
  ctx.font = fontStr(fs * 0.75, { comic: true }); const lx = m + 2 + ctx.measureText('SIZE 6 (MAX)').width * (R.k === MAXK ? 1 : 0.5) + fs * 0.6;
  ctx.fillStyle = '#fff'; rr(lx, by, bw, bh, bh / 2); ctx.fill();
  const t = clamp(R.tummy / R.need, 0, 1);
  if (R.tummyPulse > 0) { ctx.fillStyle = 'rgba(255,255,255,' + R.tummyPulse + ')'; rr(lx - 4, by - 4, bw + 8, bh + 8, bh); ctx.fill(); }
  if (t > 0.01) { ctx.fillStyle = sizzling() ? '#ff8a3c' : C.green; rr(lx, by, bw * t, bh, bh / 2); ctx.fill(); }
  ctx.lineWidth = 2.5; ctx.strokeStyle = C.ink; rr(lx, by, bw, bh, bh / 2); ctx.stroke();
  txt(R.k === MAXK ? 'FULL TUMMY = DAY DONE' : 'TUMMY → GROW', lx + bw / 2, by + bh / 2 + 1, bh * 0.6, { bold: true, maxW: bw * 0.9 });
  // lives (Billy heads)
  const ly = by + bh + fs * 0.9, lr = fs * 0.75;
  for (let i = 0; i < 3; i++) { ctx.save(); if (i >= R.lives) ctx.globalAlpha = 0.25; drawBillyP(m + lr * 1.2 + i * lr * 2.6, ly, lr * 3, { flapPh: G.t * 6 + i }); ctx.restore(); }
  // day + combo
  const dx = W / 2;
  if (LAND || W > 500) txt(DAY_NAMES[R.day % 7].toUpperCase(), dx, m + fs * 0.7, fs * 0.9, { comic: true, fill: '#fff', stroke: C.ink, lw: 4 });
  if (R.comboT > 0 && R.combo > 1) txt('COMBO x' + R.combo, B.x, B.y + billyW(R.k) * 0.45, fsz(3.2) * (1 + Math.min(R.combo, 6) * 0.06), { comic: true, fill: '#ffb13b', stroke: C.ink, lw: 5 });
  if (sizzling()) pill('SAUSAGE SIZZLE! Eat EVERYTHING! ' + Math.ceil(R.sizzle), W / 2, H - fsz(3) * 1.5, fsz(3), { comic: true, bg: '#ffc27a' });
  else if (G.st < 6 && R.day === 0 && R.k === 1) pill(TOUCH ? 'Drag anywhere to fly. Eat the little worms!' : 'Move the mouse (or arrow keys) to fly. Eat the little worms!', W / 2, H - fsz(3) * 1.5, fsz(2.8), { bold: true, bg: '#fff3a8' });
}
function drawSay() {
  if (!G.say || !R || R.gulp) return;
  const w = billyW(R.k), size = fsz(3);
  const below = B.y - w * 0.22 - size * 5.5 < fsz(3.4) * 4.5;
  const tx = B.x + B.face * w * 0.15, ty = below ? B.y + w * 0.2 : B.y - w * 0.22;
  bubble(G.say.text, B.x, below ? ty + size * 3 : ty - size * 3, Math.min(W * 0.5, size * 15), size, [tx, ty], { name: 'BILLY', talking: G.say.t < G.say.dur, sc: G.say.t < 0.15 ? eBack(G.say.t / 0.15) : 1 });
}
function drawTitle() {
  ctx.fillStyle = 'rgba(255,240,246,0.25)'; ctx.fillRect(0, 0, W, H);
  const big = Math.min(fsz(14), W * 0.13), ty = H * (LAND ? 0.15 : 0.13);
  txt("BILLY'S", W / 2, ty, big * 0.7, { comic: true, fill: C.yellow, stroke: C.ink, lw: big * 0.14, rot: -0.04 });
  txt('BIG BREKKIE', W / 2, ty + big * 0.8, big, { comic: true, fill: C.yellow, stroke: C.ink, lw: big * 0.18, rot: 0.02, sc: 1 + Math.sin(G.t * 3) * 0.02, maxW: W * 0.92 });
  txt('Eat the little worms. Dodge the BIG ones!', W / 2, ty + big * 1.55, fsz(3.6), { comic: true, fill: '#fff', stroke: C.purple, lw: 6, maxW: W * 0.92 });
  billyShadow(billyW(3) * 1.3); drawBillyNow(B.x, B.y, billyW(3) * 1.3, { glow: false });
  const bw = Math.min(W * 0.7, 380), bh = clamp(U * 12, 50, 78);
  button('PLAY', W / 2, Math.min(GYs + (H - GYs) / 2, H - bh * 0.7), bw, bh, () => { if (seenHowTo()) newRun(); else setState('howto'); }, { pulse: true, sub: 'Best: ' + best.toLocaleString() });
  const s = clamp(U * 8, 34, 48), m = clamp(U * 2, 8, 14);
  button('HOW TO PLAY', m + s * 2, m + s / 2, s * 4, s, () => setState('howto'), { bg: '#fff', size: s * 0.34 });
  audioButtons();
}
const seenHowTo = () => { try { return localStorage.getItem('brk_seen') === '1'; } catch (e) { return false; } };
function drawHowTo() {
  const w = Math.min(W * 0.94, 760), h = Math.min(H * 0.92, LAND ? 460 : 640);
  const { x, y } = card(w, h);
  const k = Math.min(w, h * 1.4);
  txt('HOW TO EAT BREKKIE', W / 2, y + h * 0.09, k * 0.06, { comic: true, fill: C.yellow, stroke: C.ink, lw: 7, maxW: w * 0.9 });
  const items = [
    ['wazza', 'YUM!', 'Little worms are brekkie. Fly into them!', C.green],
    ['giant_open', 'RUN!', 'Big red worms bite with their MOUTH. Bump a body and you just bounce!', C.red],
    ['hole', 'LOOK DOWN!', 'A rumbling hole means a GIANT worm is coming.', '#e0902a'],
  ];
  const cols = LAND ? 3 : 1, cw = (w * 0.92) / cols, ch = LAND ? h * 0.48 : h * 0.2;
  items.forEach(([pic, head, body, col], i) => {
    const cx = x + w * 0.04 + (LAND ? i * cw + cw / 2 : cw * 0.2), cy = y + h * (LAND ? 0.35 : 0.27 + i * 0.2);
    const ih = LAND ? ch * 0.5 : ch * 0.85;
    if (pic === 'hole') {
      ctx.fillStyle = '#4a2a18'; ctx.beginPath(); ctx.ellipse(cx, cy + ih * 0.3, ih * 0.4, ih * 0.12, 0, 0, Math.PI * 2); ctx.fill();
      txt('!', cx, cy - ih * 0.1, ih * 0.6, { comic: true, fill: C.red, stroke: '#fff', lw: 6 });
    } else if (pic === 'wazza') demoWorm(cx, cy + ih * 0.45, ih * 0.8, { acc: 'cap' });
    else demoWorm(cx, cy + ih * 0.45, ih * 0.95, { danger: true, mood: 'angry', lean: -0.2 });
    const tx = LAND ? cx : x + w * 0.38, ty = LAND ? cy + ih * 0.75 : cy - ch * 0.18, tw = LAND ? cw * 0.9 : w * 0.58;
    txt(head, tx, ty, k * 0.045, { comic: true, fill: col, stroke: C.ink, lw: 5, align: LAND ? 'center' : 'left', maxW: tw });
    wrap(body, tw, k * 0.028).forEach((l, j) => txt(l, tx, ty + k * 0.045 + j * k * 0.034, k * 0.028, { bold: true, align: LAND ? 'center' : 'left' }));
  });
  txt('Eat enough to GROW. Then the big worms become brekkie too!', W / 2, y + h * 0.79, k * 0.03, { bold: true, fill: C.purple, maxW: w * 0.9 });
  button("LET'S EAT!", W / 2, y + h * 0.91, Math.min(w * 0.6, 320), Math.min(h * 0.12, 64), () => { try { localStorage.setItem('brk_seen', '1'); } catch (e) { } newRun(); }, { pulse: true });
}
function drawDayEnd() {
  const w = Math.min(W * 0.92, 560), h = Math.min(H * 0.86, 400), { x, y } = card(w, h), k = Math.min(w, h * 1.3);
  txt(DAY_NAMES[R.day % 7].toUpperCase() + ' DONE!', W / 2, y + h * 0.14, k * 0.075, { comic: true, fill: C.green, stroke: C.ink, lw: 8, maxW: w * 0.9 });
  wrap(R.dayLine, w * 0.85, k * 0.04).slice(0, 2).forEach((l, i) => txt(l, W / 2, y + h * 0.28 + i * k * 0.05, k * 0.04, { bold: true }));
  drawBillyP(W / 2, y + h * 0.52, h * 0.42, { belly: 1, blink: true, flapPh: G.t * 5 });
  txt('SCORE ' + R.score.toLocaleString(), W / 2, y + h * 0.72, k * 0.055, { comic: true, fill: C.purple });
  button('NEXT DAY ▸', W / 2, y + h * 0.87, Math.min(w * 0.6, 300), Math.min(h * 0.15, 64), nextDay, { pulse: true, sub: 'More worms. Bigger worms.' });
  ctx.restore();
}
function drawOver() {
  const w = Math.min(W * 0.92, 560), h = Math.min(H * 0.9, 440), { x, y } = card(w, h), k = Math.min(w, h * 1.3);
  txt('GULPED!', W / 2, y + h * 0.13, k * 0.1, { comic: true, fill: C.red, stroke: C.ink, lw: 9 });
  wrap(R.overLine, w * 0.85, k * 0.038).slice(0, 2).forEach((l, i) => txt(l, W / 2, y + h * 0.25 + i * k * 0.048, k * 0.038, { bold: true }));
  demoWorm(W / 2, y + h * 0.63, h * 0.19, { danger: true, mood: 'chew' });
  txt('SCORE ' + R.score.toLocaleString(), W / 2, y + h * 0.68, k * 0.06, { comic: true, fill: C.purple });
  txt(R.newBest ? 'NEW BEST!' : 'Best: ' + best.toLocaleString(), W / 2, y + h * 0.76, k * 0.035, { comic: true, fill: R.newBest ? '#ff8a3c' : C.ink });
  txt('Worms eaten: ' + R.eaten + '   •   Days: ' + (R.day + 1) + '   •   Biggest: size ' + R.biggest, W / 2, y + h * 0.82, k * 0.028, { bold: true, maxW: w * 0.9 });
  const bh = Math.min(h * 0.13, 64), bw = w * 0.42;
  button('MENU', W / 2 - bw * 0.55, y + h * 0.92, bw, bh, () => setState('title'), { bg: '#fff' });
  button('PLAY AGAIN', W / 2 + bw * 0.55, y + h * 0.92, bw, bh, newRun, { pulse: true });
  ctx.restore();
}

// ---------- render ----------
function render() {
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  BTN = [];
  ctx.save();
  if (G.shake > 0) ctx.translate(rnd(-1, 1) * G.shake * U * 1.5, rnd(-1, 1) * G.shake * U * 1.5);
  drawBack();
  drawHoles();
  if (R && G.state !== 'title') {
    for (const w of R.worms) wormShadow(w);
    if (!R.gulp && G.state !== 'over') billyShadow(billyW(R.k));
    ctx.save(); ctx.beginPath(); ctx.rect(-50, -H, W + 100, GYs + U * 0.6 + H); ctx.clip();
    for (const w of R.worms) if (w.type !== 'balloon' && w.type !== 'hotdog') drawWormEntity(w);
    ctx.restore();
    holeLips(); drawFront();
    for (const w of R.worms) if (w.type === 'balloon' || w.type === 'hotdog') drawWormEntity(w);
    for (const s of R.slurps) drawSlurp(s);
    if (R.gulp) drawGulp();
    if (!R.gulp && G.state !== 'over') {
      const blink = R.inv > 0 && Math.floor(G.t * 12) % 2 === 0;
      ctx.save(); if (blink) ctx.globalAlpha = 0.35;
      drawBillyNow(B.x, B.y, billyW(R.k) * (1 + Math.sin(R.growT * 12) * R.growT * 0.25), B.dizzy > 0 ? { scared: true, open: 0.2 } : {});
      ctx.restore();
      drawDizzy(billyW(R.k));
    }
  } else { holeLips(); drawFront(); }
  for (const f of G.fx) {
    ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.r); ctx.globalAlpha = 1 - f.t / f.life;
    ctx.fillStyle = f.color;
    if (f.kind === 'star') { ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5, rr2 = i % 2 ? f.s * 0.35 : f.s; ctx.lineTo(Math.cos(a) * rr2, Math.sin(a) * rr2); } ctx.fill(); }
    else { ctx.beginPath(); ctx.arc(0, 0, f.s * 0.55, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = 'rgba(59,36,20,0.5)'; ctx.lineWidth = 1.5; ctx.stroke(); }
    ctx.restore();
  }
  for (const p of G.pops) {
    const k = p.t / 1.3, half = Math.min(W * 0.3, p.s.length * fsz(3.4) * p.size * 0.33) + U * 2; // keep the whole word on screen
    txt(p.s, clamp(p.x, half, W - half), p.y - k * U * 8, fsz(3.4) * p.size, { comic: true, fill: p.color, stroke: C.ink, lw: 6, a: 1 - Math.max(0, k - 0.65) / 0.35, sc: p.t < 0.15 ? eBack(p.t / 0.15) * 1.1 : 1, rot: p.rot, maxW: W * 0.6 });
  }
  ctx.restore();
  switch (G.state) {
    case 'loading': txt('Loading…', W / 2, H / 2, fsz(6), { comic: true, fill: '#fff', stroke: C.ink, lw: 8 }); break;
    case 'title': drawTitle(); break;
    case 'howto': drawHowTo(); ctx.restore(); break;
    case 'play': drawSay(); drawHUD(); break;
    case 'dayend': drawHUD(); drawDayEnd(); break;
    case 'over': drawOver(); break;
  }
  if (G.stamp && (G.state === 'play')) {
    const t = G.stamp.t, sc = t < 0.25 ? eBack(t / 0.25) : 1, a = t > 1.5 ? 1 - (t - 1.5) / 0.5 : 1;
    txt(G.stamp.text, W / 2, H * 0.35, fsz(10), { comic: true, fill: G.stamp.color, stroke: C.ink, lw: 12, sc, a, rot: -0.05, maxW: W * 0.9 });
  }
}

// ---------- input ----------
const KEYS = new Set();
let TOUCH = !!(window.matchMedia && matchMedia('(pointer: coarse)').matches), drag = null;
cvs.addEventListener('pointerdown', e => {
  e.preventDefault(); audio();
  const x = e.clientX, y = e.clientY;
  if (e.pointerType !== 'mouse') TOUCH = true;
  for (let i = BTN.length - 1; i >= 0; i--) {
    const b = BTN[i];
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) { SFX.tap(); b.cb(); return; }
  }
  if (G.state === 'title') { SFX.tap(); if (seenHowTo()) newRun(); else setState('howto'); return; }
  if (G.state === 'play' && e.pointerType !== 'mouse') { drag = { x, y, tx: T.x, ty: T.y }; try { cvs.setPointerCapture(e.pointerId); } catch (er) { } }
});
cvs.addEventListener('pointermove', e => {
  if (G.state !== 'play') return;
  if (e.pointerType === 'mouse') { T.x = e.clientX; T.y = e.clientY; }
  else if (drag) { const k = 1.6; T.x = drag.tx + (e.clientX - drag.x) * k; T.y = drag.ty + (e.clientY - drag.y) * k; if (T.x < 0 || T.x > W || T.y < 0 || T.y > GYs) { T.x = clamp(T.x, 0, W); T.y = clamp(T.y, 0, GYs); drag = { x: e.clientX, y: e.clientY, tx: T.x, ty: T.y }; } }
});
const endDrag = () => { drag = null; };
cvs.addEventListener('pointerup', endDrag); cvs.addEventListener('pointercancel', endDrag);
addEventListener('keydown', e => {
  const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'w', 'a', 's', 'd'].includes(k)) { KEYS.add(k); e.preventDefault(); audio(); }
  if ((k === 'Enter' || k === ' ') && G.state === 'title') { audio(); seenHowTo() ? newRun() : setState('howto'); }
});
addEventListener('keyup', e => KEYS.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key));
addEventListener('blur', () => KEYS.clear());

// ---------- loop ----------
let last = 0;
function frame(ts) {
  const dt = Math.min(0.05, (ts - last) / 1000 || 0); last = ts;
  update(dt); render();
  requestAnimationFrame(frame);
}
window.step = s => { for (let i = 0; i < s * 60; i++) update(1 / 60); render(); }; // for testing
addEventListener('resize', resize);
resize();
requestAnimationFrame(frame);
const fontsReady = document.fonts
  ? Promise.race([Promise.all([document.fonts.load('40px "Luckiest Guy"'), document.fonts.load('20px "Short Stack"')]), new Promise(r => setTimeout(r, 2500))]).catch(() => { })
  : Promise.resolve();
Promise.all([loadAll(), fontsReady]).then(() => setState('title'));
