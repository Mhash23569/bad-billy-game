'use strict';
/* BILLY'S FLYING BREKKIE — drawing, screens, input and the main loop. */

// ---------- backdrop (parallax: the further away, the slower it scrolls) ----------
const clouds = Array.from({ length: 7 }, (_, i) => ({ x: i / 7 + rnd(0, 0.1), y: rnd(0.05, 0.4), s: rnd(0.7, 1.3) }));
const wrapX = (x, span) => ((x % span) + span) % span;
function drawBack() {
  const g = ctx.createLinearGradient(0, 0, 0, GYs);
  g.addColorStop(0, '#f1b0c8'); g.addColorStop(0.5, '#fbd8da'); g.addColorStop(1, '#fff0df');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const r = Math.min(W, H) * 0.07, sx = W * 0.78, sy = GYs * 0.2;
  const glow = ctx.createRadialGradient(sx, sy, 0, sx, sy, r * 5);
  glow.addColorStop(0, 'rgba(255,250,200,0.9)'); glow.addColorStop(1, 'rgba(255,250,200,0)');
  ctx.fillStyle = glow; ctx.fillRect(sx - r * 5, sy - r * 5, r * 10, r * 10);
  ctx.fillStyle = '#fff3a8'; ctx.beginPath(); ctx.arc(sx, sy, r, 0, Math.PI * 2); ctx.fill();
  const span = W * 1.4;
  for (const c of clouds) {
    const s = c.s * U * 5, cx = wrapX(c.x * span - DECO * 0.06, span) - W * 0.2, cy = c.y * GYs;
    ctx.fillStyle = 'rgba(255,240,246,0.9)';
    for (const [ox, oy, q] of [[-1.4, 0.2, 0.8], [-0.5, -0.3, 1.1], [0.6, -0.1, 0.95], [1.5, 0.25, 0.7]]) { ctx.beginPath(); ctx.arc(cx + ox * s, cy + oy * s, q * s, 0, Math.PI * 2); ctx.fill(); }
  }
  // far hills
  const o1 = DECO * 0.15;
  ctx.fillStyle = '#eab091'; ctx.beginPath(); ctx.moveTo(0, GYs);
  for (let x = 0; x <= W + 20; x += 20) { const X = (x + o1) / Math.max(W, 400); ctx.lineTo(x, GYs - GYs * 0.1 - Math.sin(X * 7) * GYs * 0.04 - Math.sin(X * 17 + 1) * GYs * 0.015); }
  ctx.lineTo(W, GYs); ctx.closePath(); ctx.fill();
  // red rocks
  const rw = Math.min(W * 0.32, GYs * 0.55), rs = rw * 2.6, o2 = DECO * 0.35;
  for (let i = -1; i < W / rs + 2; i++) {
    const idx = Math.floor(o2 / rs) + i, rx = idx * rs - o2 + rs * 0.5 + Math.sin(idx * 12.9) * rs * 0.2, k = 0.75 + (Math.sin(idx * 7.7) + 1) * 0.2, rh = rw * 0.3 * k, ww = rw * k;
    ctx.fillStyle = '#d6785a'; ctx.strokeStyle = 'rgba(59,36,20,0.55)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(rx - ww / 2, GYs - 2); ctx.bezierCurveTo(rx - ww * 0.45, GYs - rh * 1.1, rx - ww * 0.2, GYs - rh * 1.15, rx, GYs - rh * 1.12);
    ctx.bezierCurveTo(rx + ww * 0.3, GYs - rh * 1.1, rx + ww * 0.45, GYs - rh, rx + ww / 2, GYs - 2); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(120,50,30,0.35)'; ctx.lineWidth = 2;
    for (const q of [-0.2, 0.05, 0.25]) { ctx.beginPath(); ctx.moveTo(rx + q * ww, GYs - rh * 1.05); ctx.quadraticCurveTo(rx + q * ww + ww * 0.03, GYs - rh * 0.5, rx + q * ww - ww * 0.02, GYs - 4); ctx.stroke(); }
  }
  // gum trees, nearer
  const th = Math.min(GYs * 0.62, U * 60), ts = Math.max(W * 0.9, th * 2.2), o3 = DECO * 0.6;
  for (let i = -1; i < W / ts + 2; i++) {
    const idx = Math.floor(o3 / ts) + i; if (Math.sin(idx * 3.3) < -0.3) continue;
    const tx = idx * ts - o3 + ts * (0.4 + Math.sin(idx * 5.1) * 0.2);
    ctx.save(); ctx.globalAlpha = 0.85; imgH('tree', tx, GYs + U * 1.5, th * (0.85 + Math.sin(idx * 2.1) * 0.15)); ctx.restore();
  }
  // ground
  const gg = ctx.createLinearGradient(0, GYs, 0, H);
  gg.addColorStop(0, '#c98a4a'); gg.addColorStop(1, '#9c6034');
  ctx.fillStyle = gg; ctx.fillRect(0, GYs, W, H - GYs);
  ctx.fillStyle = '#8fcf5a'; ctx.fillRect(0, GYs - U * 0.6, W, U * 2);
  ctx.strokeStyle = C.ink; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, GYs - U * 0.6); ctx.lineTo(W, GYs - U * 0.6); ctx.stroke();
  const st = U * 4, o4 = wrapX(CAM, st);
  ctx.fillStyle = '#6fb544';
  for (let x = -o4; x < W + st; x += st) { ctx.beginPath(); ctx.moveTo(x, GYs); ctx.lineTo(x + st * 0.2, GYs - U * 2); ctx.lineTo(x + st * 0.4, GYs); ctx.fill(); }
  ctx.fillStyle = 'rgba(90,50,20,0.25)';
  const ps = W * 0.37, o5 = wrapX(CAM, ps);
  for (let x = -o5; x < W + ps; x += ps) for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.ellipse(x + k * ps * 0.27, GYs + (H - GYs) * (0.3 + k * 0.15), U * 1.2, U * 0.7, 0, 0, Math.PI * 2); ctx.fill(); }
}

// ---------- world pieces (drawn in world coords, inside translate(-CAM)) ----------
function drawHoles() {
  for (const h of R.holes) {
    if (h.x < CAM - h.r * 2 || h.x > CAM + W + h.r * 2) continue;
    ctx.fillStyle = '#4a2a18'; ctx.strokeStyle = C.ink; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(h.x, GYs + U * 0.5, h.r, h.r * 0.28, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
}
function holeLips() {
  ctx.strokeStyle = '#7a4a26'; ctx.lineWidth = U * 0.9; ctx.lineCap = 'round';
  for (const h of R.holes) { ctx.beginPath(); ctx.ellipse(h.x, GYs + U * 0.5, h.r, h.r * 0.28, 0, 0.15, Math.PI - 0.15); ctx.stroke(); }
}
function drawFrontGrass() {
  const step = U * 1.6, x0 = Math.floor(CAM / step) * step;
  ctx.strokeStyle = '#4f9a32'; ctx.lineWidth = Math.max(1.5, U * 0.35); ctx.lineCap = 'round';
  for (let x = x0; x < CAM + W + step; x += step) {
    if (R && R.holes.some(h => Math.abs(h.x - x) < h.r * 0.9)) continue;
    const hgt = U * (1.6 + ((x * 7.3) % 1.4 + 1.4) % 1.4), sway = Math.sin(G.t * 2 + x * 0.05) * U * 0.6;
    ctx.beginPath(); ctx.moveTo(x, GYs + U * 0.8); ctx.quadraticCurveTo(x + sway * 0.4, GYs - hgt * 0.4, x + sway, GYs - hgt); ctx.stroke();
  }
}
function drawBranch(w) { // a gum-tree branch poking in from the top; Gazza hangs off it
  const x = w.x, R0 = w.R;
  ctx.strokeStyle = C.ink; ctx.lineWidth = R0 * 1.25 + 6; ctx.lineCap = 'round';
  const path = () => { ctx.beginPath(); ctx.moveTo(x - R0 * 7, -R0 * 0.6); ctx.quadraticCurveTo(x - R0 * 1, R0 * 1.4, x + R0 * 5, R0 * 0.2); };
  path(); ctx.stroke(); ctx.strokeStyle = '#8a5a34'; ctx.lineWidth = R0 * 1.25; path(); ctx.stroke();
  ctx.strokeStyle = '#a87448'; ctx.lineWidth = R0 * 0.3; ctx.beginPath(); ctx.moveTo(x - R0 * 5, R0 * 0.05); ctx.quadraticCurveTo(x - R0 * 1, R0 * 1.1, x + R0 * 3, R0 * 0.35); ctx.stroke();
  for (const [lx, ly, s, a] of [[-6, 0.4, 1.2, 0.4], [-3.5, 1.8, 1, 1.2], [3.2, 1.2, 1.1, 0.9], [5, -0.2, 1.3, 0.2], [1.2, 1.9, 0.9, 1.6]]) {
    ctx.save(); ctx.translate(x + lx * R0, ly * R0); ctx.rotate(a + Math.sin(G.t * 1.5 + lx) * 0.08);
    ctx.fillStyle = '#5f9d47'; ctx.strokeStyle = '#2f5a25'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(0, R0 * s, R0 * 0.45 * s, R0 * 1.1 * s, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.restore();
  }
}
function drawBalloonWorm(w) {
  const br = Math.max(U * 4.5, w.R * 2.4), bx = w.head.x + Math.sin(G.t * 2) * U, by = w.head.y - w.R * 1.4 - br * 1.6;
  ctx.strokeStyle = C.ink; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(bx, by + br); ctx.quadraticCurveTo(bx + Math.sin(G.t * 3) * U, (by + br + w.head.y) / 2, w.head.x, w.head.y - w.R); ctx.stroke();
  const col = ['#ff6b8a', '#6fb8e8', '#ffd83a'][w.col || 0], bg = ctx.createRadialGradient(bx - br * 0.35, by - br * 0.4, br * 0.1, bx, by, br * 1.1);
  bg.addColorStop(0, '#fff'); bg.addColorStop(0.25, col); bg.addColorStop(1, col);
  ctx.fillStyle = bg; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(bx, by, br * 0.86, br, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  drawWormBody(w, w.pts, WPAL.pink); drawWormHead(w, WPAL.pink);
}
function drawJumper(w) {
  const pal = w.gold ? WPAL_GOLD : WPAL.pink;
  if (w.gold) { // sparkle
    const k = 0.35 + Math.sin(G.t * 8) * 0.15, gg = ctx.createRadialGradient(w.head.x, w.head.y, 0, w.head.x, w.head.y, w.R * 5);
    gg.addColorStop(0, 'rgba(255,235,120,' + k + ')'); gg.addColorStop(1, 'rgba(255,235,120,0)');
    ctx.fillStyle = gg; ctx.fillRect(w.head.x - w.R * 5, w.head.y - w.R * 5, w.R * 10, w.R * 10);
  }
  drawWormBody(w, w.pts, pal); drawWormHead(w, pal);
}
function drawSlurp(s) {
  const bp = beakPoint(), k = clamp(s.t / 0.3, 0, 1), w = s.w;
  const pts = s.pts.map((p, i) => { const q = clamp(k * 1.7 - (WN - 1 - i) / (WN - 1) * 0.7, 0, 1), e = q * q; return { x: lerp(p.x, bp.x, e), y: lerp(p.y, bp.y, e) + Math.sin(i * 1.3 + G.t * 40) * w.R * 0.25 * (1 - e) }; });
  const R0 = w.R; w.R = R0 * (1 - k * 0.35);
  drawWormBody(w, pts, s.gold ? WPAL_GOLD : WPAL.pink);
  w.R = R0;
}
function drawGulpBilly() { // Billy being sucked into Gazza's mouth
  const g = R.gulp; if (!g || g.t >= 0.42) return;
  const m = giantMouth(g.w), k = clamp((g.t - 0.1) / 0.32, 0, 1), e = k * k, bw = billyW();
  const x = lerp(g.bx, m.x, e), y = lerp(g.by, m.y, e), s = 1 - e * 0.8, j = g.t < 0.1 ? rnd(-1, 1) * U * 0.9 : 0;
  ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = Math.max(2, U * 0.4);
  for (let i = 0; i < 6; i++) { const a = i * 1.05 + G.t * 9, r = bw * 0.55 * (1 - e); ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * r * 1.3, y + Math.sin(a) * r * 1.3); ctx.lineTo(x + Math.cos(a) * r * 0.8, y + Math.sin(a) * r * 0.8); ctx.stroke(); }
  drawBillyP(x + j, y + j, bw * s, { rot: g.tilt + e * 5, scared: true, open: 0.7, flapPh: G.t * 45, look: { x: m.x - x, y: m.y - y } });
}
function drawBillyNow() {
  const bw = billyW();
  drawBillyP(B.x, B.y, bw, { rot: B.tilt, open: B.open, excited: B.excited, scared: B.scared, blink: B.blinkT < 0, look: B.look,
    gulp: B.gulp, belly: B.belly, flapPh: B.flapPh, sx: 1 - B.sq * 0.1, sy: 1 + B.sq * 0.14 });
  if (B.dizzy > 0) {
    const top = billyLocal(B.x, B.y, bw, 1, B.tilt, 30, -50);
    ctx.globalAlpha = Math.min(1, B.dizzy * 2);
    for (let i = 0; i < 3; i++) {
      const a = G.t * 6 + i * 2.09, x = top.x + Math.cos(a) * bw * 0.18, y = top.y + Math.sin(a) * bw * 0.05, s = bw * 0.05;
      ctx.fillStyle = '#ffe14a'; ctx.strokeStyle = C.ink; ctx.lineWidth = 2;
      ctx.beginPath(); for (let q = 0; q < 10; q++) { const b = q * Math.PI / 5, r = q % 2 ? s * 0.45 : s; ctx.lineTo(x + Math.cos(b) * r, y + Math.sin(b) * r); } ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
}
function billyShadow() {
  const bw = billyW(), k = clamp(1 - (GYs - B.y) / GYs, 0.25, 1);
  ctx.fillStyle = 'rgba(60,25,10,' + 0.25 * k + ')'; ctx.beginPath(); ctx.ellipse(B.x, GYs + U * 0.5, bw * 0.32 * k, bw * 0.05 * k + 2, 0, 0, Math.PI * 2); ctx.fill();
}
function drawWorld() {
  ctx.save(); ctx.translate(-CAM, 0);
  const vis = w => w.x > CAM - W * 0.3 && w.x < CAM + W * 1.3;
  if (R) {
    drawHoles();
    if (!R.gulp && G.state !== 'over') billyShadow();
    for (const w of R.ents) if (w.type === 'jumper' && w.head && w.state === 'air' && vis(w)) { const k = clamp(1 - (GYs - w.head.y) / GYs, 0.2, 1); ctx.fillStyle = 'rgba(60,25,10,' + 0.18 * k + ')'; ctx.beginPath(); ctx.ellipse(w.head.x, GYs + U * 0.4, w.R * 2 * k, w.R * 0.5 * k, 0, 0, Math.PI * 2); ctx.fill(); }
    // things that come out of the ground are hidden below it
    ctx.save(); ctx.beginPath(); ctx.rect(CAM - W, -H, W * 3, GYs + U * 0.6 + H); ctx.clip();
    for (const w of R.ents) if (vis(w) && w.pts && ((w.type === 'giant' && w.base === 'ground') || w.type === 'jumper')) w.type === 'giant' ? drawGiant(w) : drawJumper(w);
    ctx.restore();
    holeLips();
  }
  drawFrontGrass();
  if (R) {
    for (const w of R.ents) if (vis(w) && w.type === 'giant' && w.base === 'top') { drawGiant(w); drawBranch(w); }
    for (const w of R.ents) if (vis(w) && w.type === 'balloon' && w.pts) drawBalloonWorm(w);
    for (const s of R.slurps) drawSlurp(s);
    if (R.gulp) drawGulpBilly();
  }
  if (G.state !== 'over' && !(R && R.gulp)) {
    ctx.save(); if (R && R.inv > 0 && Math.floor(G.t * 12) % 2 === 0) ctx.globalAlpha = 0.4;
    drawBillyNow(); ctx.restore();
  }
  for (const f of G.fx) {
    ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.r); ctx.globalAlpha = 1 - f.t / f.life; ctx.fillStyle = f.color;
    if (f.kind === 'star') { ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5, r2 = i % 2 ? f.s * 0.35 : f.s; ctx.lineTo(Math.cos(a) * r2, Math.sin(a) * r2); } ctx.fill(); }
    else { ctx.beginPath(); ctx.arc(0, 0, f.s * 0.55, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = 'rgba(59,36,20,0.5)'; ctx.lineWidth = 1.5; ctx.stroke(); }
    ctx.restore();
  }
  ctx.restore();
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
function menuIcon() {
  const used = audioButtons(), s = clamp(U * 8, 34, 48), m = clamp(U * 2, 8, 14);
  roundIcon(W - used - s - m * 0.6, m, s, () => { for (const [x, y] of [[-6, -6], [6, -6], [-6, 6], [6, 6]]) { rr(x - 4.5, y - 4.5, 9, 9, 2); ctx.fill(); } }, () => { Voice.stop(); setState('title'); R = null; });
}
function drawHUD() {
  const m = clamp(U * 2, 8, 14), fs = fsz(3.4);
  menuIcon();
  txt(Math.round(R.shown).toLocaleString(), m + 2, m + fs * 0.8, fs * 1.6 * (R.score - R.shown > 1 ? 1.12 : 1), { comic: true, align: 'left', fill: C.yellow, stroke: C.ink, lw: 7 });
  const ly = m + fs * 2.3, lr = fs * 0.75;
  for (let i = 0; i < 3; i++) { ctx.save(); if (i >= R.lives) ctx.globalAlpha = 0.25; drawBillyP(m + lr * 1.2 + i * lr * 2.6, ly, lr * 3, { flapPh: G.t * 6 + i }); ctx.restore(); }
  txt('WORMS ' + R.eaten + '   •   DODGED ' + R.gates, m + 2, ly + lr * 1.9, fs * 0.6, { comic: true, align: 'left', fill: '#fff', stroke: C.ink, lw: 4 });
  if (R.comboT > 0 && R.combo > 1) txt('COMBO x' + R.combo, B.x - CAM, B.y + billyW() * 0.5, fsz(3.2) * (1 + Math.min(R.combo, 6) * 0.06), { comic: true, fill: '#ffb13b', stroke: C.ink, lw: 5 });
}
function drawSay() {
  if (!G.say || !R || G.state !== 'play') return;
  const s = G.say, size = fsz(2.9), bw = billyW();
  let ax, ay, name, bg;
  if (s.ref && s.ref.head) { ax = s.ref.head.x - CAM; ay = s.ref.head.y; name = 'BIG GAZZA'; bg = '#d9bcf5'; }
  else if (R.gulp) return;
  else { ax = B.x - CAM; ay = B.y - bw * 0.25; name = 'BILLY'; bg = C.yellow; }
  if (ax < -50 || ax > W + 50) return;
  const above = ay - size * 6 > fsz(3.4) * 5;
  const by = above ? ay - size * 3.4 - bw * 0.2 : ay + size * 3.4 + bw * 0.25;
  bubble(s.text, clamp(ax, W * 0.2, W * 0.8), by, Math.min(W * 0.55, size * 15), size, [ax, ay], { name, nameBg: bg, talking: s.t < s.dur, sc: s.t < 0.15 ? eBack(s.t / 0.15) : 1 });
}
function drawReady() {
  const k = 1 + Math.sin(G.t * 6) * 0.05, y = GYs * 0.2;
  txt(TOUCH ? 'TAP TO FLAP!' : 'CLICK OR SPACE TO FLAP!', W / 2, y, Math.min(fsz(8), W * 0.09), { comic: true, fill: C.yellow, stroke: C.ink, lw: 10, sc: k, maxW: W * 0.9 });
  pill('Eat the little PINK worms. Fly AROUND big purple Gazza!', W / 2, y + fsz(8), fsz(2.8), { bold: true, bg: '#fff3a8', maxW: W * 0.94 });
  // a little tapping finger by Billy
  const fx = B.x - CAM + billyW() * 0.9, fy = B.y + billyW() * 0.35 + Math.abs(Math.sin(G.t * 5)) * -U * 2.5, s = U * 1.6;
  ctx.save(); ctx.translate(fx, fy); ctx.fillStyle = '#ffe0c8'; ctx.strokeStyle = C.ink; ctx.lineWidth = 3;
  ctx.beginPath(); rr(-s * 0.9, -s * 1.2, s * 1.8, s * 3, s * 0.9); ctx.fill(); ctx.stroke();
  ctx.beginPath(); rr(-s * 0.45, -s * 3.2, s * 0.9, s * 2.6, s * 0.45); ctx.fill(); ctx.stroke(); ctx.restore();
  if (Math.sin(G.t * 5) > 0.7) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; for (let i = 0; i < 3; i++) { const a = -2.2 + i * 0.6; ctx.beginPath(); ctx.moveTo(fx + Math.cos(a) * s * 4, fy - s * 3 + Math.sin(a) * s * 4); ctx.lineTo(fx + Math.cos(a) * s * 5.5, fy - s * 3 + Math.sin(a) * s * 5.5); ctx.stroke(); } }
  drawHUD();
}
function drawTitle() {
  ctx.fillStyle = 'rgba(255,240,246,0.2)'; ctx.fillRect(0, 0, W, H);
  const big = Math.min(fsz(13), W * 0.12), ty = H * (LAND ? 0.13 : 0.12);
  txt("BILLY'S", W / 2, ty, big * 0.7, { comic: true, fill: C.yellow, stroke: C.ink, lw: big * 0.14, rot: -0.04 });
  txt('FLYING BREKKIE', W / 2, ty + big * 0.8, big, { comic: true, fill: C.yellow, stroke: C.ink, lw: big * 0.18, rot: 0.02, sc: 1 + Math.sin(G.t * 3) * 0.02, maxW: W * 0.94 });
  txt('Snatch the jumping worms. Dodge Big Gazza!', W / 2, ty + big * 1.55, fsz(3.4), { comic: true, fill: '#fff', stroke: C.purple, lw: 6, maxW: W * 0.92 });
  // Gazza peeking in, hungry
  const gR = Math.min(GYs * 0.075, W * 0.07);
  demoGiant(W * (LAND ? 0.8 : 0.78), GYs - GYs * 0.3, GYs + U * 0.6, gR, { mood: Math.sin(G.t * 0.8) > 0 ? 'hungry' : 'idle', lookAt: { x: B.x - CAM, y: B.y }, lean: -0.3 });
  const bw = Math.min(W * 0.7, 380), bh = clamp(U * 12, 50, 78);
  button('PLAY', W / 2, Math.min(GYs + (H - GYs) / 2, H - bh * 0.7), bw, bh, startFromTitle, { pulse: true, sub: 'Best: ' + best.toLocaleString() });
  const s = clamp(U * 8, 34, 48), m = clamp(U * 2, 8, 14);
  button('HOW TO PLAY', m + s * 2, m + s / 2, s * 4, s, () => setState('howto'), { bg: '#fff', size: s * 0.34 });
  audioButtons();
}
const seenHowTo = () => { try { return localStorage.getItem('fly_seen') === '1'; } catch (e) { return false; } };
function startFromTitle() { if (seenHowTo()) newRun(); else setState('howto'); }
function demoWorm(x, bottom, len, o = {}) {
  const w = Object.assign({ type: 'pop', x, len, up: 1, wf: 3, ph: x * 0.01, lean: 0.15, shape: 'up', mood: 'happy', acc: 'cap', dir: 1, layT: 1, cph: 0, lookAt: { x: x - 100, y: bottom - len } }, o);
  wormGeom(w);
  const dy = bottom - GYs - w.R;
  w.pts = w.pts.map(p => ({ x: p.x, y: p.y + dy })); w.head = { x: w.head.x, y: w.head.y + dy };
  drawWormBody(w, w.pts, o.gold ? WPAL_GOLD : WPAL.pink); drawWormHead(w, o.gold ? WPAL_GOLD : WPAL.pink);
}
function drawHowTo() {
  const w = Math.min(W * 0.94, 780), h = Math.min(H * 0.92, LAND ? 470 : 660);
  const { x, y } = card(w, h), k = Math.min(w, h * 1.4);
  txt('HOW TO FLY FOR BREKKIE', W / 2, y + h * 0.08, k * 0.055, { comic: true, fill: C.yellow, stroke: C.ink, lw: 7, maxW: w * 0.9 });
  const items = [
    ['tap', TOUCH ? 'TAP = FLAP!' : 'CLICK / SPACE = FLAP!', 'Billy falls all the time. Keep flapping to stay up.', '#e0902a'],
    ['worm', 'EAT \'EM!', 'Little pink worms leap out of holes. Snatch them in mid-air. Gold ones = 5x!', C.green],
    ['gazza', 'DODGE GAZZA!', 'Big purple Gazza is hungry. Fly through the gaps. He gulps = you lose a life.', C.purple],
  ];
  const cols = LAND ? 3 : 1, cw = (w * 0.92) / cols, ch = LAND ? h * 0.5 : h * 0.215;
  items.forEach(([pic, head, body, col], i) => {
    const cx = x + w * 0.04 + (LAND ? i * cw + cw / 2 : cw * 0.18), cy = y + h * (LAND ? 0.36 : 0.26 + i * 0.205);
    const ih = LAND ? ch * 0.5 : ch * 0.85;
    if (pic === 'tap') { drawBillyP(cx, cy, ih * 0.85, { flapPh: G.t * 30, excited: true }); txt('TAP!', cx + ih * 0.15, cy - ih * 0.5 - Math.abs(Math.sin(G.t * 5)) * ih * 0.08, ih * 0.22, { comic: true, fill: '#fff', stroke: C.ink, lw: 5, rot: -0.1 }); }
    else if (pic === 'worm') { demoWorm(cx - ih * 0.2, cy + ih * 0.45, ih * 0.75); demoWorm(cx + ih * 0.3, cy + ih * 0.2, ih * 0.6, { gold: true, acc: 'bow' }); }
    else demoGiant(cx, cy - ih * 0.15, cy + ih * 0.5, ih * 0.16, { mood: 'hungry', lookAt: { x: cx - 200, y: cy - 60 } });
    const tx = LAND ? cx : x + w * 0.36, ty = LAND ? cy + ih * 0.75 : cy - ch * 0.2, tw = LAND ? cw * 0.9 : w * 0.6;
    txt(head, tx, ty, k * 0.042, { comic: true, fill: col, stroke: C.ink, lw: 5, align: LAND ? 'center' : 'left', maxW: tw });
    wrap(body, tw, k * 0.027).forEach((l, j) => txt(l, tx, ty + k * 0.043 + j * k * 0.033, k * 0.027, { bold: true, align: LAND ? 'center' : 'left' }));
  });
  txt('Hit the ground? You bounce, but your combo is lost!', W / 2, y + h * 0.8, k * 0.028, { bold: true, fill: C.purple, maxW: w * 0.9 });
  button("LET'S FLY!", W / 2, y + h * 0.91, Math.min(w * 0.6, 320), Math.min(h * 0.12, 64), () => { try { localStorage.setItem('fly_seen', '1'); } catch (e) { } newRun(); }, { pulse: true });
}
function drawOver() {
  const w = Math.min(W * 0.92, 560), h = Math.min(H * 0.9, 460), { x, y } = card(w, h), k = Math.min(w, h * 1.3);
  txt("BREKKIE'S OVER!", W / 2, y + h * 0.11, k * 0.085, { comic: true, fill: C.red, stroke: C.ink, lw: 9, maxW: w * 0.9 });
  wrap(R.overLine, w * 0.85, k * 0.036).slice(0, 2).forEach((l, i) => txt(l, W / 2, y + h * 0.22 + i * k * 0.046, k * 0.036, { bold: true }));
  demoGiant(W / 2, y + h * 0.42, y + h * 0.6, h * 0.06, { mood: Math.sin(G.t * 1.5) > 0 ? 'burp' : 'idle', lookAt: { x: W / 2, y: y } });
  txt('SCORE ' + R.score.toLocaleString(), W / 2, y + h * 0.67, k * 0.06, { comic: true, fill: C.purple });
  txt(R.newBest ? 'NEW BEST!' : 'Best: ' + best.toLocaleString(), W / 2, y + h * 0.745, k * 0.035, { comic: true, fill: R.newBest ? '#ff8a3c' : C.ink });
  txt('Worms eaten: ' + R.eaten + '   •   Gazzas dodged: ' + R.gates, W / 2, y + h * 0.81, k * 0.028, { bold: true, maxW: w * 0.9 });
  const bh = Math.min(h * 0.12, 64), bw = w * 0.42;
  button('MENU', W / 2 - bw * 0.55, y + h * 0.915, bw, bh, () => { setState('title'); R = null; }, { bg: '#fff' });
  button('PLAY AGAIN', W / 2 + bw * 0.55, y + h * 0.915, bw, bh, newRun, { pulse: true });
  ctx.restore();
}

// ---------- render ----------
function render() {
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  BTN = [];
  ctx.save();
  if (G.shake > 0) ctx.translate(rnd(-1, 1) * G.shake * U * 1.5, rnd(-1, 1) * G.shake * U * 1.5);
  drawBack();
  drawWorld();
  for (const p of G.pops) {
    const k = p.t / 1.3, half = Math.min(W * 0.3, p.s.length * fsz(3.4) * p.size * 0.33) + U * 2;
    txt(p.s, clamp(p.x, half, W - half), p.y - k * U * 8, fsz(3.4) * p.size, { comic: true, fill: p.color, stroke: C.ink, lw: 6, a: 1 - Math.max(0, k - 0.65) / 0.35, sc: p.t < 0.15 ? eBack(p.t / 0.15) * 1.1 : 1, rot: p.rot, maxW: W * 0.7 });
  }
  ctx.restore();
  switch (G.state) {
    case 'loading': txt('Loading…', W / 2, H / 2, fsz(6), { comic: true, fill: '#fff', stroke: C.ink, lw: 8 }); break;
    case 'title': drawTitle(); break;
    case 'howto': drawHowTo(); ctx.restore(); break;
    case 'ready': drawReady(); break;
    case 'play': drawSay(); drawHUD(); break;
    case 'over': drawOver(); break;
  }
  if (G.stamp && G.state === 'play') {
    const t = G.stamp.t, sc = t < 0.25 ? eBack(t / 0.25) : 1, a = t > 1.5 ? 1 - (t - 1.5) / 0.5 : 1;
    txt(G.stamp.text, W / 2, H * 0.3, fsz(9), { comic: true, fill: G.stamp.color, stroke: C.ink, lw: 12, sc, a, rot: -0.05, maxW: W * 0.9 });
  }
}

// ---------- input: one button ----------
let TOUCH = !!(window.matchMedia && matchMedia('(pointer: coarse)').matches);
function press() {
  if (G.state === 'title') { SFX.tap(); startFromTitle(); }
  else if (G.state === 'ready') begin();
  else if (G.state === 'play' && !R.gulp) flap();
}
cvs.addEventListener('pointerdown', e => {
  e.preventDefault(); audio();
  const x = e.clientX, y = e.clientY;
  if (e.pointerType !== 'mouse') TOUCH = true;
  for (let i = BTN.length - 1; i >= 0; i--) {
    const b = BTN[i];
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) { SFX.tap(); b.cb(); return; }
  }
  if (G.state !== 'howto' && G.state !== 'over') press();
});
addEventListener('keydown', e => {
  if ([' ', 'ArrowUp', 'w', 'W', 'Enter'].includes(e.key)) { e.preventDefault(); if (e.repeat) return; audio(); if (G.state === 'howto') { try { localStorage.setItem('fly_seen', '1'); } catch (er) { } newRun(); } else if (G.state === 'over') newRun(); else press(); }
});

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
