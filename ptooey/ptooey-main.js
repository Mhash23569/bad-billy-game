'use strict';
/* PTOOEY! — screens (title, level select, HUD, end), input and the main loop. */

function star(x, y, r, on, sc = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc);
  ctx.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rad = i % 2 ? r * 0.48 : r; ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad); }
  ctx.closePath(); ctx.fillStyle = on ? C.yellow : 'rgba(255,255,255,0.55)'; ctx.fill();
  ctx.lineWidth = Math.max(2, r * 0.14); ctx.lineJoin = 'round'; ctx.strokeStyle = C.ink; ctx.stroke();
  ctx.restore();
}
function pill(s, cx, cy, size, o = {}) {
  const maxW = Math.min(W - 24, o.maxW || W);
  size = fit(s, maxW - size * 1.6, size, o);
  ctx.font = fontStr(size, o);
  const w = ctx.measureText(s).width + size * 1.6, h = size * 1.8;
  ctx.save(); if (o.a != null) ctx.globalAlpha = clamp(o.a, 0, 1);
  ctx.fillStyle = o.bg || 'rgba(255,255,255,0.92)'; rr(cx - w / 2, cy - h / 2, w, h, h / 2); ctx.fill();
  ctx.lineWidth = 2.5; ctx.strokeStyle = C.ink; ctx.stroke();
  txt(s, cx, cy + size * 0.05, size, { ...o, a: null });
  ctx.restore();
}
// icons
const icoRetry = () => { ctx.lineWidth = 3.5; ctx.beginPath(); ctx.arc(0, 1, 10, -0.4, Math.PI * 1.55); ctx.stroke(); ctx.beginPath(); ctx.moveTo(6, -14); ctx.lineTo(11, -5); ctx.lineTo(1, -4); ctx.closePath(); ctx.fill(); };
const icoGrid = () => { for (const [x, y] of [[-6, -6], [6, -6], [-6, 6], [6, 6]]) { rr(x - 4.5, y - 4.5, 9, 9, 2); ctx.fill(); } };

function drawHUD() {
  const m = clamp(U * 2, 8, 14), s = clamp(U * 8, 34, 48);
  const used = audioButtons();
  const x1 = W - used - s - m * 0.6;
  roundIcon(x1, m, s, icoRetry, () => startLevel(G.level));
  roundIcon(x1 - s - m * 0.6, m, s, icoGrid, () => { Voice.stop(); setState('levels'); });
  const left = m + 4, room = x1 - s - m * 2 - left;
  txt('LEVEL ' + (G.level + 1) + ': ' + P_LEVELS[G.level].name, left, m + s * 0.3, fsz(3.6), { comic: true, align: 'left', fill: '#fff', stroke: C.ink, lw: 6, maxW: room });
  txt('SCORE ' + P.score.toLocaleString(), left, m + s * 0.95, fsz(3.2), { comic: true, align: 'left', fill: C.yellow, stroke: C.ink, lw: 6, maxW: room });
  let y = m + s + fsz(3) * 1.6;
  if (!LAND) { pill('Turn your phone sideways for a bigger view ↻', W / 2, y, fsz(2.8), { bold: true }); y += fsz(3) * 2.2; }
  // bottom hint
  const by = H - fsz(3) * 1.6;
  if (G.state === 'play') {
    if (G.st < 5 && P.phase !== 'fly') pill('TIP: ' + P_LEVELS[G.level].tip, W / 2, by, fsz(2.9), { bold: true, bg: '#fff3a8' });
    else if (P.phase === 'aim' && !P.drag) pill(WORM[P.cur].name + ' is loaded. Drag back, aim, let go!', W / 2, by, fsz(2.8), { bold: true, bg: 'rgba(255,248,236,0.95)' });
    else if (P.phase === 'fly' && !P.powered && P.shot && P.flyT < 5) pill(WORM[P.cur].power, W / 2, by, fsz(3), { comic: true, bg: C.yellow });
  }
  // speech bubbles
  const size = fsz(3.2);
  if (G.say && P.billy) {
    const b = P.gulp ? { x: P.gulp.x, y: GY - 300 } : P.billy.position;
    const tx = sx(b.x), ty = sy(b.y - 150);
    const minY = y + size * 2, low = ty - size * 3.2 < minY;
    bubble(G.say.text, tx - size * (low ? 9 : 4), Math.max(minY, ty - size * 3.2), Math.min(W * 0.42, size * 16), size, [tx, ty], { name: 'BILLY', talking: G.say.t < G.say.dur, sc: G.say.t < 0.15 ? eBack(G.say.t / 0.15) : 1 });
  }
  if (P.dobber && P.dobber.b) {
    const a = P.dobber.b.position, tx = sx(a.x), ty = sy(a.y - 30);
    bubble(P.dobber.text, tx - size * 3, ty - size * 3, Math.min(W * 0.36, size * 12), size * 0.9, [tx, ty], { name: 'ACORN', nameBg: '#e0b066' });
  }
  if (G.stamp && G.stamp.t < 1.8) {
    const t = G.stamp.t, sc = t < 0.25 ? eBack(t / 0.25) * 1 : 1, a = t > 1.4 ? 1 - (t - 1.4) / 0.4 : 1;
    txt(G.stamp.text, W / 2, H * 0.4, fsz(12), { comic: true, fill: G.stamp.color, stroke: C.ink, lw: 14, sc, a, rot: -0.06, maxW: W * 0.9 });
  }
}

function drawTitle() {
  const big = Math.min(fsz(20), W * 0.16);
  const ty = LAND ? H * 0.2 : H * 0.17;
  ctx.fillStyle = 'rgba(255,240,246,0.35)'; ctx.fillRect(0, 0, W, H);
  txt('PTOOEY!', W / 2, ty, big, { comic: true, fill: C.yellow, stroke: C.ink, lw: big * 0.2, rot: -0.04, sc: 1 + Math.sin(G.t * 3) * 0.025, maxW: W * 0.9 });
  txt('The Worms Strike Back!', W / 2, ty + big * 0.75, fsz(5), { comic: true, fill: '#fff', stroke: C.purple, lw: 8, maxW: W * 0.9 });
  const bw = Math.min(W * 0.6, fsz(5) * 9), bh = clamp(fsz(5) * 2, 48, 84);
  const y0 = ty + big * 0.75 + fsz(5) * 1.2 + bh * 0.8;
  button('PLAY', W / 2, y0, bw, bh, () => setState('levels'), { pulse: true, sub: 'Knock Bad Billy out of his tree!' });
  button('BIGGER WORM, MATE!', W / 2, y0 + bh * 1.25, bw * 0.85, bh * 0.75, () => { location.href = '../'; }, { bg: '#fff', sub: 'Play the other game' });
  audioButtons();
}

function drawLevels() {
  ctx.fillStyle = 'rgba(60,20,50,0.45)'; ctx.fillRect(0, 0, W, H);
  const m = clamp(U * 2, 8, 14), s = clamp(U * 8, 34, 48);
  audioButtons();
  button('◂ BACK', m + s * 1.3, m + s / 2, s * 2.6, s, () => setState('title'), { bg: '#fff', size: s * 0.38 });
  txt('PICK A LEVEL', W / 2, m + s * 1.6, fsz(7), { comic: true, fill: C.yellow, stroke: C.ink, lw: 10, maxW: W * 0.6 });
  const cols = LAND ? 4 : 2, rows = Math.ceil(LEVELS.length / cols);
  const top = m + s * 1.6 + fsz(7), gap = clamp(U * 2.5, 8, 22);
  const aw = Math.min(W * 0.94, 1100), ah = H - top - m * 2;
  const cw = (aw - gap * (cols - 1)) / cols, ch = Math.min((ah - gap * (rows - 1)) / rows, cw * 0.95);
  const x0 = (W - (cw * cols + gap * (cols - 1))) / 2, y0 = top + (ah - (ch * rows + gap * (rows - 1))) / 2;
  LEVELS.forEach((L, i) => {
    const x = x0 + (i % cols) * (cw + gap), y = y0 + Math.floor(i / cols) * (ch + gap), open = unlocked(i);
    ctx.fillStyle = 'rgba(59,36,20,0.35)'; rr(x, y + ch * 0.05, cw, ch, ch * 0.16); ctx.fill();
    ctx.fillStyle = open ? C.cream : '#c9b8c4'; rr(x, y, cw, ch, ch * 0.16); ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = C.ink; ctx.stroke();
    const k = Math.min(cw, ch * 1.2);
    txt(String(i + 1), x + cw / 2, y + ch * 0.3, k * 0.32, { comic: true, fill: open ? C.yellow : '#9a8794', stroke: C.ink, lw: 7 });
    txt(P_LEVELS[i].name, x + cw / 2, y + ch * 0.6, k * 0.11, { comic: true, maxW: cw * 0.88 });
    if (open) for (let j = 0; j < 3; j++) star(x + cw / 2 + (j - 1) * k * 0.2, y + ch * 0.82, k * 0.08, SV.stars[i] > j);
    else txt('LOCKED', x + cw / 2, y + ch * 0.82, k * 0.09, { bold: true, fill: '#6d5a66' });
    BTN.push({ x, y, w: cw, h: ch, cb: () => { if (open) startLevel(i); else SFX.bad(); } });
  });
}

function drawEnd() {
  ctx.fillStyle = 'rgba(60,20,50,0.4)'; ctx.fillRect(0, 0, W, H);
  if (!P.endLine) P.endLine = draw(P.win ? 'p_win' : 'p_lose', P.win ? P_WORDS.win : P_WORDS.lose);
  const w = Math.min(W * 0.92, 600), h = Math.min(H * 0.9, 470), x = (W - w) / 2, y = (H - h) / 2;
  const sc = G.st < 0.3 ? eBack(G.st / 0.3) : 1;
  ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(sc, sc); ctx.translate(-W / 2, -H / 2);
  ctx.fillStyle = 'rgba(59,36,20,0.35)'; rr(x, y + 8, w, h, 26); ctx.fill();
  ctx.fillStyle = C.cream; rr(x, y, w, h, 26); ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = C.ink; ctx.stroke();
  const k = Math.min(w, h * 1.3);
  txt(P.win ? (P.gulp ? 'GULP! WHAT A SHOT!' : "BILLY'S OUTTA HERE!") : 'OUTTA WORMS!', W / 2, y + h * 0.12, k * 0.075, { comic: true, fill: P.win ? C.yellow : C.red, stroke: C.ink, lw: 9, maxW: w * 0.9 });
  const lines = wrap(P.endLine, w * 0.84, k * 0.04);
  lines.slice(0, 2).forEach((l, i) => txt(l, W / 2, y + h * 0.24 + i * k * 0.05, k * 0.04, { bold: true }));
  for (let j = 0; j < 3; j++) {
    const t = G.st - 0.35 - j * 0.3, on = P.stars > j && t > 0;
    star(W / 2 + (j - 1) * k * 0.16, y + h * 0.45 - (j === 1 ? k * 0.02 : 0), k * 0.065, on, on && t < 0.25 ? eBack(t / 0.25) * 1.15 : 1);
    if (on && t > 0 && t < 0.03) SFX.good();
  }
  txt('SCORE ' + P.score.toLocaleString(), W / 2, y + h * 0.6, k * 0.06, { comic: true, fill: C.purple });
  const sub = P.win ? (P.bonus ? 'Worms left over: +' + P.bonus.toLocaleString() + '   •   ' : '') + 'Best: ' + SV.best[G.level].toLocaleString() : 'Tip: ' + P_LEVELS[G.level].tip;
  txt(sub, W / 2, y + h * 0.69, k * 0.033, { bold: true, maxW: w * 0.9 });
  const next = P.win && G.level < LEVELS.length - 1;
  const bh = Math.min(h * 0.15, 70), n = next ? 3 : 2, gap = w * 0.03, bw = (w * 0.9 - gap * (n - 1)) / n;
  let bx = W / 2 - (bw * n + gap * (n - 1)) / 2 + bw / 2;
  const by = y + h * 0.85;
  button('LEVELS', bx, by, bw, bh, () => setState('levels'), { bg: '#fff' }); bx += bw + gap;
  button('RETRY', bx, by, bw, bh, () => startLevel(G.level), { bg: next ? '#fff' : C.yellow, pulse: !next }); bx += bw + gap;
  if (next) button('NEXT ▸', bx, by, bw, bh, () => startLevel(G.level + 1), { pulse: true });
  ctx.restore();
}

function render() {
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  BTN = [];
  ctx.save();
  if (G.shake > 0) ctx.translate(rnd(-1, 1) * G.shake * 10, rnd(-1, 1) * G.shake * 10);
  drawSky(); drawWorld();
  ctx.restore();
  switch (G.state) {
    case 'loading': txt('Loading…', W / 2, H / 2, fsz(6), { comic: true, fill: '#fff', stroke: C.ink, lw: 8 }); break;
    case 'title': drawTitle(); break;
    case 'levels': drawLevels(); break;
    case 'play': drawHUD(); break;
    case 'end': drawHUD(); drawEnd(); break;
  }
}

// ---------- input ----------
cvs.addEventListener('pointerdown', e => {
  e.preventDefault(); audio();
  const x = e.clientX, y = e.clientY;
  for (let i = BTN.length - 1; i >= 0; i--) {
    const b = BTN[i];
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) { SFX.tap(); b.cb(); return; }
  }
  if (G.state === 'title') { SFX.tap(); setState('levels'); return; }
  if (G.state !== 'play' || !P) return;
  if (P.phase === 'aim') { P.drag = { x0: x, y0: y, x, y }; try { cvs.setPointerCapture(e.pointerId); } catch (er) { } }
  else if (P.phase === 'fly') power();
});
cvs.addEventListener('pointermove', e => { if (P && P.drag) { P.drag.x = e.clientX; P.drag.y = e.clientY; } });
cvs.addEventListener('pointerup', e => { if (P && P.drag && G.state === 'play' && P.phase === 'aim') { P.drag.x = e.clientX; P.drag.y = e.clientY; fire(); } else if (P) P.drag = null; });
cvs.addEventListener('pointercancel', () => { if (P) P.drag = null; });
addEventListener('keydown', e => {
  if (e.key === 'Escape' && (G.state === 'play' || G.state === 'end')) { Voice.stop(); setState('levels'); }
  if (e.key === 'r' && G.state !== 'loading' && P) startLevel(G.level);
});

// ---------- loop ----------
let last = 0;
function frame(ts) {
  const dt = Math.min(0.05, (ts - last) / 1000 || 0); last = ts;
  update(dt);
  if (G.state !== 'play' && P && !P.billyOut) stepLook(dt);
  render();
  requestAnimationFrame(frame);
}
window.step = s => { for (let i = 0; i < s * 60; i++) { update(1 / 60); if (G.state !== 'play' && P && !P.billyOut) stepLook(1 / 60); } render(); }; // for testing
addEventListener('resize', resize);
resize();
requestAnimationFrame(frame);
const fontsReady = document.fonts
  ? Promise.race([Promise.all([document.fonts.load('40px "Luckiest Guy"'), document.fonts.load('20px "Short Stack"')]), new Promise(r => setTimeout(r, 2500))]).catch(() => { })
  : Promise.resolve();
Promise.all([loadAll(), fontsReady]).then(() => { startLevel(0); P.startLineAt = 0; setState('title'); });
