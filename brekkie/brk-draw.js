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
  g.addColorStop(0, 'rgba(255,60,60,' + (0.35 + Math.sin(G.t * 8) * 0.1) + ')'); g.addColorStop(1, 'rgba(255,60,60,0)');
  ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
}
function wormSprite(w) {
  if (w.state === 'chew') return 'giant';
  if (!edible(w)) return 'giant_open';
  const near = Math.abs(B.x - w.x) < billyW(R.k) * 1.4 && Math.abs(B.y - (w.y || GYs)) < H * 0.4;
  return near || sizzling() || w.look ? 'wazza_scared' : w.spr;
}
function drawGroundWorm(w) {
  const name = wormSprite(w), danger = name === 'giant_open' || name === 'giant';
  const h = w.h * (danger ? 1.22 : 1), bottom = GYs + h * 0.04 + (1 - w.up) * h;
  const bob = w.type === 'crawl' && w.state === 'idle' ? Math.abs(Math.sin(G.t * 10 + w.x)) * U * 1.2 : 0;
  if (danger && w.up > 0.3) dangerGlow(w.x, bottom - h * 0.75, h * 0.6);
  const sway = w.state === 'idle' ? Math.sin(G.t * 3 + w.x) * 0.05 : 0;
  imgH(name, w.x, bottom - bob, h, { flip: danger ? B.x < w.x : w.dir < 0, rot: (w.rot || 0) + sway + (w.state === 'chew' ? Math.sin(w.t * 20) * 0.06 : 0) });
}
function drawLunge(w) {
  if (w.state === 'warn') return;
  const h = w.len * 1.15, bottom = GYs + h * 0.04 + (1 - w.up) * h;
  dangerGlow(w.x, bottom - h * 0.8, h * 0.45);
  imgH(w.state === 'chew' ? 'giant' : 'giant_open', w.x, bottom, h, { flip: B.x < w.x, rot: w.state === 'hold' ? Math.sin(w.t * 9) * 0.05 : 0 });
}
function drawFloater(w) {
  if (w.type === 'hotdog') {
    const s = w.h;
    ctx.save(); ctx.globalAlpha = 0.5 + Math.sin(G.t * 10) * 0.2; ctx.fillStyle = '#fff2a0'; ctx.beginPath(); ctx.arc(w.x, w.y, s * 0.7, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    img('hotdog', w.x, w.y, s * 1.3, { rot: Math.sin(G.t * 4) * 0.2 });
    txt('SIZZLE!', w.x, w.y - s * 0.75, U * 2.6, { comic: true, fill: '#ff8a3c', stroke: C.ink, lw: U * 0.7 });
    return;
  }
  const br = U * 4.5, by = w.y - w.h * 0.55;
  ctx.strokeStyle = C.ink; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(w.x, by + br); ctx.quadraticCurveTo(w.x + Math.sin(G.t * 3) * U, by + br * 2, w.x, w.y - w.h * 0.25); ctx.stroke();
  ctx.fillStyle = ['#ff6b8a', '#6fb8e8', '#ffd83a'][Math.floor(w.y0) % 3]; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(w.x, by, br * 0.85, br, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.beginPath(); ctx.ellipse(w.x - br * 0.3, by - br * 0.35, br * 0.2, br * 0.3, -0.4, 0, Math.PI * 2); ctx.fill();
  imgH('wazza_scared', w.x, w.y + w.h * 0.4, w.h * 0.75, { rot: Math.sin(G.t * 3) * 0.12 });
}
function drawJumper(w) {
  const name = wormSprite(w), danger = name !== 'wazza_scared' && !SPR.includes(name);
  const h = w.h * (danger ? 1.2 : 1);
  if (danger) dangerGlow(w.x, w.y, h * 0.6);
  ctx.save(); ctx.translate(w.x, w.y); ctx.rotate(w.rot || 0);
  imgH(name, 0, h / 2, h, { flip: w.vx < 0 });
  ctx.restore();
}

// ---------- Billy ----------
function drawBilly(x, y, w, o = {}) {
  const s = w / 660, flap = Math.sin(G.t * (o.fast ? 18 : 11));
  const wing = (name, px, py, ang) => { const i = IMG[name]; if (!i) return; ctx.save(); ctx.translate(px, py); ctx.rotate(ang); ctx.drawImage(i, -360, -330, 440, 400); ctx.restore(); };
  ctx.save(); ctx.translate(x, y); ctx.rotate(o.rot || 0); ctx.scale((o.face || 1) * s, s);
  if (o.chomp) ctx.scale(1 + o.chomp * 0.6, 1 - o.chomp * 0.3);
  ctx.translate(-330, -220);
  if (o.glow) { ctx.fillStyle = 'rgba(255,150,60,' + (0.3 + Math.sin(G.t * 12) * 0.15) + ')'; ctx.beginPath(); ctx.arc(330, 220, 260, 0, Math.PI * 2); ctx.fill(); }
  wing('billy_wing_back', 350, 168, flap * 0.45 - 0.15);
  if (IMG.billy_side) ctx.drawImage(IMG.billy_side, 0, 0, 660, 440);
  wing('billy_wing', 312, 186, flap * 0.5);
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
function drawHUD() {
  const m = clamp(U * 2, 8, 14), fs = fsz(3.4);
  const used = audioButtons();
  const s = clamp(U * 8, 34, 48);
  roundIcon(W - used - s - m * 0.6, m, s, () => { for (const [x, y] of [[-6, -6], [6, -6], [-6, 6], [6, 6]]) { rr(x - 4.5, y - 4.5, 9, 9, 2); ctx.fill(); } }, () => { Voice.stop(); setState('title'); });
  txt(R.score.toLocaleString(), m + 2, m + fs * 0.75, fs * 1.5, { comic: true, align: 'left', fill: C.yellow, stroke: C.ink, lw: 7 });
  // tummy / growth bar
  const bw = Math.min(W * 0.36, U * 40, 300), bh = clamp(U * 3.2, 14, 22), by = m + fs * 1.7;
  txt('SIZE ' + R.k + (R.k === MAXK ? ' (MAX)' : ''), m + 2, by + bh / 2, fs * 0.75, { comic: true, align: 'left', fill: '#fff', stroke: C.ink, lw: 4 });
  ctx.font = fontStr(fs * 0.75, { comic: true }); const lx = m + 2 + ctx.measureText('SIZE 6 (MAX)').width * (R.k === MAXK ? 1 : 0.5) + fs * 0.6;
  ctx.fillStyle = '#fff'; rr(lx, by, bw, bh, bh / 2); ctx.fill();
  const t = clamp(R.tummy / R.need, 0, 1);
  if (t > 0.01) { ctx.fillStyle = sizzling() ? '#ff8a3c' : C.green; rr(lx, by, bw * t, bh, bh / 2); ctx.fill(); }
  ctx.lineWidth = 2.5; ctx.strokeStyle = C.ink; rr(lx, by, bw, bh, bh / 2); ctx.stroke();
  txt(R.k === MAXK ? 'FULL TUMMY = DAY DONE' : 'TUMMY → GROW', lx + bw / 2, by + bh / 2 + 1, bh * 0.6, { bold: true, maxW: bw * 0.9 });
  // lives (Billy heads)
  const ly = by + bh + fs * 0.9, lr = fs * 0.75;
  for (let i = 0; i < 3; i++) { ctx.save(); if (i >= R.lives) ctx.globalAlpha = 0.25; img('billy_front', m + lr + i * lr * 2.1, ly, lr * 2.4); ctx.restore(); }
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
  drawBilly(B.x, B.y, billyW(3), { face: B.face });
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
    ['giant_open', 'RUN!', 'Big toothy worms eat BILLY. Dodge!', C.red],
    ['hole', 'LOOK DOWN!', 'A rumbling hole means a GIANT worm is coming.', '#e0902a'],
  ];
  const cols = LAND ? 3 : 1, cw = (w * 0.92) / cols, ch = LAND ? h * 0.48 : h * 0.2;
  items.forEach(([pic, head, body, col], i) => {
    const cx = x + w * 0.04 + (LAND ? i * cw + cw / 2 : cw * 0.2), cy = y + h * (LAND ? 0.35 : 0.27 + i * 0.2);
    const ih = LAND ? ch * 0.5 : ch * 0.85;
    if (pic === 'hole') {
      ctx.fillStyle = '#4a2a18'; ctx.beginPath(); ctx.ellipse(cx, cy + ih * 0.3, ih * 0.4, ih * 0.12, 0, 0, Math.PI * 2); ctx.fill();
      txt('!', cx, cy - ih * 0.1, ih * 0.6, { comic: true, fill: C.red, stroke: '#fff', lw: 6 });
    } else imgH(pic, cx, cy + ih * 0.45, ih * (pic === 'giant_open' ? 1.15 : 0.9));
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
  img('billy_front', W / 2, y + h * 0.53, h * 0.32);
  txt('SCORE ' + R.score.toLocaleString(), W / 2, y + h * 0.72, k * 0.055, { comic: true, fill: C.purple });
  button('NEXT DAY ▸', W / 2, y + h * 0.87, Math.min(w * 0.6, 300), Math.min(h * 0.15, 64), nextDay, { pulse: true, sub: 'More worms. Bigger worms.' });
  ctx.restore();
}
function drawOver() {
  const w = Math.min(W * 0.92, 560), h = Math.min(H * 0.9, 440), { x, y } = card(w, h), k = Math.min(w, h * 1.3);
  txt('GULPED!', W / 2, y + h * 0.13, k * 0.1, { comic: true, fill: C.red, stroke: C.ink, lw: 9 });
  wrap(R.overLine, w * 0.85, k * 0.038).slice(0, 2).forEach((l, i) => txt(l, W / 2, y + h * 0.27 + i * k * 0.048, k * 0.038, { bold: true }));
  imgH('giant', W / 2, y + h * 0.62, h * 0.26);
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
    ctx.save(); ctx.beginPath(); ctx.rect(-50, -50, W + 100, GYs + U * 0.6 + 50); ctx.clip();
    for (const w of R.worms) if (w.type === 'pop' || w.type === 'crawl') drawGroundWorm(w); else if (w.type === 'lunge') drawLunge(w);
    ctx.restore();
    holeLips();
    for (const w of R.worms) if (w.type === 'jump') drawJumper(w); else if (w.type === 'balloon' || w.type === 'hotdog') drawFloater(w);
    if (!R.gulp && G.state !== 'over') {
      const blink = R.inv > 0 && Math.floor(G.t * 12) % 2 === 0;
      ctx.save(); if (blink) ctx.globalAlpha = 0.35;
      drawBilly(B.x, B.y, billyW(R.k) * (1 + Math.sin(R.growT * 12) * R.growT * 0.25), { face: B.face, rot: B.tilt, chomp: B.chomp, fast: Math.hypot(B.vx, B.vy) > U * 50, glow: sizzling() });
      ctx.restore();
    }
  } else holeLips();
  for (const f of G.fx) {
    ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.r); ctx.globalAlpha = 1 - f.t / f.life;
    ctx.fillStyle = f.color; ctx.fillRect(-f.s / 2, -f.s / 2, f.s, f.s); ctx.restore();
  }
  for (const p of G.pops) {
    const k = p.t / 1.3;
    txt(p.s, clamp(p.x, U * 12, W - U * 12), p.y - k * U * 8, fsz(3.4) * p.size, { comic: true, fill: p.color, stroke: C.ink, lw: 6, a: 1 - Math.max(0, k - 0.65) / 0.35, sc: p.t < 0.12 ? eBack(p.t / 0.12) : 1, maxW: W * 0.6 });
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
