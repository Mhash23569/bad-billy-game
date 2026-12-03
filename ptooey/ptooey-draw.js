'use strict';
/* PTOOEY! — drawing the world (in world units, 1600x900) and the scene backdrop. */

// extra sound effects for this game
Object.assign(SFX, {
  clang: () => { tone(1250, 0.3, 'square', 0.06, -250); tone(1870, 0.35, 'sine', 0.08, -120, 0.01); },
  thud: () => tone(130, 0.14, 'sine', 0.25, -70),
  squawk: () => { tone(850, 0.16, 'sawtooth', 0.07, 450); tone(1250, 0.16, 'sawtooth', 0.06, -500, 0.12); },
  crack: k => { if (!AUD.ctx) return; noiseHit(AUD.ctx.currentTime, k === 'esky' ? 0.25 : 0.14, k === 'esky' ? 2600 : k === 'box' ? 700 : 1300, 1.5, 0.5); tone(k === 'esky' ? 500 : 220, 0.12, 'square', 0.06, -120); },
  ptooey: () => { if (!AUD.ctx) return; tone(320, 0.1, 'square', 0.1, -220); noiseHit(AUD.ctx.currentTime + 0.04, 0.16, 900, 1, 0.45); tone(500, 0.28, 'sine', 0.16, 600, 0.08); },
  slam: () => { tone(260, 0.45, 'sawtooth', 0.07, -220); tone(90, 0.5, 'sine', 0.2, -40, 0.1); },
  kick: () => { tone(600, 0.07, 'square', 0.12, -380); if (AUD.ctx) noiseHit(AUD.ctx.currentTime, 0.06, 1800, 2, 0.4); },
});

// ---------- backdrop ----------
const clouds = Array.from({ length: 6 }, (_, i) => ({ x: Math.random(), y: rnd(0.05, 0.4), s: rnd(0.7, 1.3), v: rnd(0.004, 0.012) }));
function drawSky() {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#f1b0c8'); g.addColorStop(0.45, '#fbd8da'); g.addColorStop(0.8, '#fff0df'); g.addColorStop(1, '#fde2c8');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const r = Math.min(W, H) * 0.07, x = W * 0.62, y = Math.min(H * 0.2, sy(330));
  const glow = ctx.createRadialGradient(x, y, 0, x, y, r * 5);
  glow.addColorStop(0, 'rgba(255,250,200,0.9)'); glow.addColorStop(1, 'rgba(255,250,200,0)');
  ctx.fillStyle = glow; ctx.fillRect(x - r * 5, y - r * 5, r * 10, r * 10);
  ctx.fillStyle = '#fff3a8'; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  for (const c of clouds) {
    c.x += c.v / 60; if (c.x > 1.2) c.x = -0.2;
    const s = c.s * U * 5, cx = c.x * W, cy = c.y * H;
    ctx.fillStyle = 'rgba(255,240,246,0.9)';
    for (const [ox, oy, rr2] of [[-1.4, 0.2, 0.8], [-0.5, -0.3, 1.1], [0.6, -0.1, 0.95], [1.5, 0.25, 0.7]]) { ctx.beginPath(); ctx.arc(cx + ox * s, cy + oy * s, rr2 * s, 0, Math.PI * 2); ctx.fill(); }
  }
}
const worldLeft = () => -CAM.ox / CAM.s - 20, worldRight = () => (W - CAM.ox) / CAM.s + 20, worldBottom = () => (H - CAM.oy) / CAM.s + 20;
function drawLand() {
  const x0 = worldLeft(), x1 = worldRight(), yb = worldBottom();
  // far hills + the big red rock
  ctx.fillStyle = '#e9a37f';
  ctx.beginPath(); ctx.moveTo(x0, GY);
  for (let x = x0; x <= x1; x += 40) ctx.lineTo(x, GY - 90 - Math.sin(x * 0.004) * 40 - Math.sin(x * 0.011 + 1) * 18);
  ctx.lineTo(x1, GY); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#d0674a'; ctx.strokeStyle = C.ink; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(520, GY - 60); ctx.bezierCurveTo(540, GY - 190, 610, GY - 205, 700, GY - 200); ctx.bezierCurveTo(790, GY - 200, 840, GY - 170, 860, GY - 60); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = 'rgba(120,40,30,0.4)'; ctx.lineWidth = 3;
  for (const x of [580, 640, 720, 790]) { ctx.beginPath(); ctx.moveTo(x, GY - 180); ctx.quadraticCurveTo(x + 10, GY - 120, x - 4, GY - 70); ctx.stroke(); }
  // Billy's gum tree
  imgH('tree', 1520, GY + 25, 780);
  // ground
  const g = ctx.createLinearGradient(0, GY, 0, GY + 80);
  g.addColorStop(0, '#c98a4a'); g.addColorStop(1, '#a96a38');
  ctx.fillStyle = g; ctx.fillRect(x0, GY, x1 - x0, yb - GY);
  ctx.fillStyle = '#8fcf5a'; ctx.fillRect(x0, GY - 6, x1 - x0, 22);
  ctx.strokeStyle = C.ink; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x0, GY - 6); ctx.lineTo(x1, GY - 6); ctx.stroke();
  ctx.fillStyle = '#6fb544';
  for (let x = Math.floor(x0 / 46) * 46; x < x1; x += 46) { ctx.beginPath(); ctx.moveTo(x, GY - 4); ctx.lineTo(x + 8, GY - 22); ctx.lineTo(x + 16, GY - 4); ctx.fill(); }
  ctx.fillStyle = 'rgba(90,50,20,0.25)';
  for (let x = Math.floor(x0 / 90) * 90; x < x1; x += 90) { ctx.beginPath(); ctx.ellipse(x + 30, GY + 50 + (x % 180 ? 20 : 0), 10, 6, 0, 0, Math.PI * 2); ctx.fill(); }
}
function drawHole() {
  const cx = (HOLE.x1 + HOLE.x2) / 2, w = HOLE.x2 - HOLE.x1;
  ctx.fillStyle = '#4a2a18'; ctx.strokeStyle = C.ink; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.ellipse(cx, GY + 4, w / 2, 20, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  const gu = P && P.gulp;
  if (gu) {
    const t = gu.t, up = t < 0.4 ? eBack(t / 0.4) : t < 2.6 ? 1 : 1 - eOut((t - 2.6) / 0.6);
    if (up > 0) {
      ctx.save(); ctx.beginPath(); ctx.rect(cx - 300, -500, 600, GY + 4 + 500); ctx.clip();
      imgH('giant', cx, GY + 10 + (1 - up) * 480, 480, { rot: Math.sin(t * 6) * 0.04 });
      ctx.restore();
    }
    return;
  }
  // a pair of eyes watching from the dark… blinking
  const blink = (G.t % 4) > 3.85;
  for (const dx of [-16, 16]) {
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(cx + dx, GY + 2, 11, blink ? 1.5 : 9, 0, 0, Math.PI * 2); ctx.fill();
    if (!blink) { ctx.fillStyle = C.ink; ctx.beginPath(); ctx.arc(cx + dx + 4, GY + 3, 4, 0, Math.PI * 2); ctx.fill(); }
  }
}

// ---------- blocks ----------
function drawBlock(b) {
  const p = b.plugin, k = p.kind;
  ctx.save(); ctx.translate(b.position.x, b.position.y); ctx.rotate(b.angle);
  ctx.lineWidth = 3.5; ctx.strokeStyle = C.ink; ctx.lineJoin = 'round';
  const w = p.w, h = p.h;
  if (k === 'wood' || k === 'branch') {
    rr(-w / 2, -h / 2, w, h, Math.min(w, h) * 0.3);
    ctx.fillStyle = k === 'branch' ? '#8a5a35' : '#dda066'; ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(110,60,25,0.45)'; ctx.lineWidth = 2;
    const long = w > h;
    for (let i = -1; i <= 1; i += 2) {
      ctx.beginPath();
      if (long) { ctx.moveTo(-w / 2 + 10, i * h * 0.2); ctx.lineTo(w / 2 - 10, i * h * 0.15); }
      else { ctx.moveTo(i * w * 0.2, -h / 2 + 10); ctx.lineTo(i * w * 0.15, h / 2 - 10); }
      ctx.stroke();
    }
    if (k === 'branch') {
      ctx.fillStyle = '#6fae4a'; ctx.strokeStyle = C.ink; ctx.lineWidth = 3;
      for (const lx of [-0.35, 0.05, 0.4]) { ctx.beginPath(); ctx.ellipse(lx * w, h / 2 + 8, 26, 11, 0.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
    }
  } else if (k === 'box') {
    rr(-w / 2, -h / 2, w, h, 5); ctx.fillStyle = '#e8523f'; ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.fillRect(-w / 2 + 2, -h / 2 + 2, w - 4, h * 0.22);
    ctx.beginPath(); ctx.moveTo(-w / 2, -h / 2 + h * 0.26); ctx.lineTo(w / 2, -h / 2 + h * 0.26); ctx.strokeStyle = C.ink; ctx.lineWidth = 2.5; ctx.stroke();
    txt('KICKS', 0, h * 0.12, h * 0.36, { comic: true, fill: '#fff' });
  } else if (k === 'esky') {
    rr(-w / 2, -h / 2, w, h, 9); ctx.fillStyle = '#3f93d6'; ctx.fill(); ctx.stroke();
    rr(-w / 2, -h / 2, w, h * 0.32, 9); ctx.fillStyle = '#fff'; ctx.fill(); ctx.stroke();
    ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-w * 0.22, -h / 2); ctx.quadraticCurveTo(0, -h / 2 - 16, w * 0.22, -h / 2); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(-w / 2 + 8, -h * 0.05, w * 0.18, h * 0.42);
  } else if (k === 'acorn') {
    const i = IMG.acorn; if (i) { const hh = p.r * 2.7, ww = hh * i.width / i.height; ctx.drawImage(i, -ww / 2, -hh * 0.55, ww, hh); }
  }
  if (p.max && p.hp < p.max * 0.55 && k !== 'acorn') { // cracks
    ctx.strokeStyle = 'rgba(40,20,10,0.7)'; ctx.lineWidth = 2.5; ctx.beginPath();
    ctx.moveTo(-w * 0.1, -h * 0.5); ctx.lineTo(w * 0.05, -h * 0.1); ctx.lineTo(-w * 0.08, h * 0.15); ctx.lineTo(w * 0.06, h * 0.45); ctx.stroke();
  }
  if (p.flash > 0) { ctx.globalAlpha = p.flash / 0.15 * 0.6; ctx.fillStyle = '#fff'; if (k === 'acorn') { ctx.beginPath(); ctx.arc(0, 0, p.r, 0, Math.PI * 2); ctx.fill(); } else ctx.fillRect(-w / 2, -h / 2, w, h); }
  ctx.restore();
}

// ---------- launcher + worms ----------
function wormImg(c) { return WORM[c].img; }
function drawLauncher() {
  const sq = P && P.chomp > 0 ? 1 - Math.sin(P.chomp / 0.35 * Math.PI) * 0.06 : 1 + Math.sin(G.t * 2.4) * 0.012;
  ctx.save(); ctx.translate(190, GY + 30); ctx.scale(2 - sq, sq); ctx.translate(-190, -(GY + 30));
  imgH('giant_open', 190, GY + 30, 400);
  ctx.restore();
}
function drawQueue() {
  if (!P) return;
  P.queue.forEach((c, i) => {
    const x = 380 + i * 62, hop = Math.abs(Math.sin(G.t * 5 + i)) * 6;
    imgH(c === 'W' ? 'wazza' : wormImg(c), x, GY - 2 - hop, 72);
  });
}
function drawLoaded() {
  if (!P || !(P.phase === 'ready' || P.phase === 'aim')) return;
  const w = WORM[P.cur];
  let x = ANCH.x, y = ANCH.y;
  if (P.phase === 'ready') { // hop from the queue into the mouth
    const t = clamp(P.pt / 0.55, 0, 1);
    x = lerp(380, ANCH.x, t); y = lerp(GY - 40, ANCH.y, t) - Math.sin(t * Math.PI) * 140;
  }
  const a = aimInfo();
  if (P.drag) {
    x = a.px; y = a.py;
    // tongue
    ctx.strokeStyle = '#7a2d55'; ctx.lineCap = 'round'; ctx.lineWidth = 20;
    ctx.beginPath(); ctx.moveTo(ANCH.x, ANCH.y + 8); ctx.lineTo(x, y); ctx.stroke();
    ctx.strokeStyle = '#ff7fa6'; ctx.lineWidth = 13; ctx.stroke();
    // aim dots
    let px = ANCH.x, py = ANCH.y, vx = a.vx, vy = a.vy;
    for (let i = 0; i < 70; i++) {
      vy += GRAV; px += vx; py += vy;
      if (i % 4 === 3) { ctx.fillStyle = 'rgba(255,255,255,' + (0.95 - i / 90) + ')'; ctx.strokeStyle = 'rgba(59,36,20,0.5)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(px, py, Math.max(3, 9 - i / 10), 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
      if (py > GY) break;
    }
  }
  ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.beginPath(); ctx.arc(x, y, w.r * 1.9, 0, Math.PI * 2); ctx.fill();
  imgH(w.img, x, y + w.r * 2.1, w.r * 4.2, { rot: P.drag ? Math.atan2(a.vy, a.vx) * 0.2 : Math.sin(G.t * 4) * 0.08 });
}
function drawShots() {
  if (P.trail) for (const [i, q] of P.trail.entries()) { ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.strokeStyle = 'rgba(59,36,20,0.35)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(q.x, q.y, i % 3 === 0 ? 7 : 4, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
  for (const b of Composite.allBodies(P.engine.world)) {
    if (b.label === 'shot') {
      const w = WORM[b.plugin.worm];
      ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.beginPath(); ctx.arc(b.position.x, b.position.y, w.r * 1.9, 0, Math.PI * 2); ctx.fill();
      ctx.save(); ctx.translate(b.position.x, b.position.y); ctx.rotate(b.angle);
      const i = IMG[w.img]; if (i) { const hh = w.r * 4.2, ww = hh * i.width / i.height; ctx.drawImage(i, -ww / 2, -hh / 2, ww, hh); }
      ctx.restore();
      if (b === P.shot && P.phase === 'fly' && !P.powered && P.flyT < 5) {
        txt('TAP!', b.position.x, b.position.y - 95, 38 + Math.sin(G.t * 12) * 4, { comic: true, fill: C.yellow, stroke: C.ink, lw: 8 });
      }
    } else if (b.label === 'ball') { // footy
      ctx.save(); ctx.translate(b.position.x, b.position.y); ctx.rotate(b.angle);
      ctx.fillStyle = '#b5532b'; ctx.strokeStyle = C.ink; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(0, 0, 20, 14, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(-8, 0); ctx.lineTo(8, 0);
      for (const x of [-5, 0, 5]) { ctx.moveTo(x, -3); ctx.lineTo(x, 3); }
      ctx.stroke(); ctx.restore();
    }
  }
}

// ---------- Billy ----------
function drawBilly() {
  if (!P || !P.billy || P.gulp) return;
  const b = P.billy, L = P.look;
  // vision cone when he's watching the launcher
  if (!P.billyOut && L.s === 'watch') {
    const ex = b.position.x - 40, ey = b.position.y - 55;
    ctx.save(); ctx.globalAlpha = 0.18 + Math.sin(G.t * 8) * 0.05;
    const g = ctx.createLinearGradient(ex, ey, ANCH.x, ANCH.y);
    g.addColorStop(0, 'rgba(255,230,80,0.9)'); g.addColorStop(1, 'rgba(255,230,80,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(ex, ey); ctx.lineTo(ANCH.x + 60, ANCH.y - 200); ctx.lineTo(ANCH.x + 60, ANCH.y + 120); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  ctx.save(); ctx.translate(b.position.x, b.position.y); ctx.rotate(b.angle);
  const flip = !P.billyOut && L.s === 'away' ? -1 : 1;
  ctx.scale(flip, 1);
  const i = IMG[P.billyOut || P.hitCool > 0.6 ? 'billy_front_open' : 'billy_front'];
  if (i) ctx.drawImage(i, -115, -17 - 115 - 20, 230, 230);
  // brass telescope at his eye
  if (!P.billyOut) {
    let ang = L.s === 'watch' ? Math.PI - 0.08 : L.s === 'away' ? Math.PI + 0.9 : Math.PI + 0.5;
    if (L.s === 'turn') ang += Math.sin(L.t * 30) * 0.15;
    ctx.save(); ctx.translate(-14, -60); ctx.rotate(ang - Math.PI);
    ctx.scale(-1, 1);
    ctx.fillStyle = '#d9a441'; ctx.strokeStyle = C.ink; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(70, -12); ctx.lineTo(70, 12); ctx.lineTo(0, 8); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#b07d26'; ctx.fillRect(22, -10, 8, 20); ctx.strokeRect(22, -10, 8, 20);
    ctx.fillStyle = '#bfe6ff'; ctx.beginPath(); ctx.ellipse(70, 0, 4, 12, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
  if (P.billyOut) return;
  // mood mark over his head
  const hx = b.position.x, hy = b.position.y - 150 + Math.sin(G.t * 5) * 5;
  if (L.s === 'watch') txt('!', hx, hy, 60, { comic: true, fill: C.red, stroke: '#fff', lw: 10 });
  else if (L.s === 'turn') txt('?', hx, hy, 54, { comic: true, fill: C.yellow, stroke: C.ink, lw: 9 });
  else { txt('♪', hx + 30 + Math.sin(G.t * 3) * 10, hy - (G.t * 30 % 40), 40, { fill: C.purple, a: 0.8 }); txt('la la', hx - 30, hy + 10, 26, { fill: C.purple, a: 0.7 }); }
  // frying pan
  if (P.pan) {
    const pp = P.pan.b.position, s = P.pan.t < 0.15 ? eBack(P.pan.t / 0.15) : 1;
    ctx.save(); ctx.translate(pp.x, pp.y); ctx.scale(s, s);
    ctx.strokeStyle = C.ink; ctx.lineWidth = 14; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(30, 30); ctx.lineTo(80, 60); ctx.stroke();
    ctx.strokeStyle = '#7a4b2a'; ctx.lineWidth = 9; ctx.stroke();
    ctx.fillStyle = '#2d2d36'; ctx.strokeStyle = C.ink; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(0, 0, 50, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(0, 0, 36, 3.6, 4.6); ctx.stroke();
    ctx.restore();
  }
}

// the whole play-field, in world units
function drawWorld() {
  ctx.save(); ctx.translate(CAM.ox, CAM.oy); ctx.scale(CAM.s, CAM.s);
  drawLand();
  drawHole();
  if (P) {
    for (const b of Composite.allBodies(P.engine.world)) if (b.plugin && (SPEC[b.plugin.kind] || b.plugin.kind === 'branch')) drawBlock(b);
    drawBilly();
  }
  drawQueue();
  drawLauncher();
  if (P) { drawLoaded(); drawShots(); }
  for (const f of G.fx) {
    ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.r); ctx.globalAlpha = 1 - f.t / f.life;
    ctx.fillStyle = f.color; ctx.strokeStyle = C.ink; ctx.lineWidth = 2; ctx.fillRect(-f.s / 2, -f.s / 4, f.s, f.s / 2); ctx.strokeRect(-f.s / 2, -f.s / 4, f.s, f.s / 2);
    ctx.restore();
  }
  for (const p of G.pops) {
    const k = p.t / 1.4;
    txt(p.s, p.x, p.y - k * 70, p.big ? 52 : 38, { comic: true, fill: p.color, stroke: C.ink, lw: p.big ? 11 : 8, a: 1 - Math.max(0, k - 0.7) / 0.3, sc: p.t < 0.15 ? eBack(p.t / 0.15) : 1 });
  }
  if (G.wsay && P && P.shot) {
    const q = P.shot.position;
    txt(G.wsay.text, q.x, q.y + 85, 34, { comic: true, fill: '#fff', stroke: C.purple, lw: 8, a: 1 - Math.max(0, G.wsay.t - 1.3) / 0.5 });
  }
  ctx.restore();
}
