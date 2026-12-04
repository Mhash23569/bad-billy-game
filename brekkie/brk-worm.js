'use strict';
/* Procedural worms: a spine of points drawn as a shaded, segmented tube with a cartoon face.
   Shapes: 'up' (sticking out of a hole), 'crawl' (humping along the ground), 'trail' (body follows the head's path), 'hang' (under a balloon). */
const WN = 16;
const WPAL = {
  pink: { ol: '#6e2448', base: '#dc7aa4', mid: '#f5aac9', hi: '#fff3f8', ring: '#c25d8b', saddle: '#f7c0d6', head: ['#ffe3ee', '#f5aac9', '#d8749f'] },
  danger: { ol: '#3e0c27', base: '#9c2c58', mid: '#cf4c7c', hi: '#ffb3cf', ring: '#701c42', saddle: '#d96894', head: ['#f39cbd', '#cf4c7c', '#8f2652'] },
};
const ACC = ['none', 'cap', 'bow', 'mohawk'];

// ----- geometry -----
function wormR(w) { return Math.max(U * 1.3, w.len * (w.type === 'lunge' ? 0.14 : 0.16)); }
function radAt(w, i) { const s = i / (WN - 1); return w.R * (s > 0.82 ? 1 : 0.5 + 0.5 * Math.sin(Math.min(1, s / 0.82) * Math.PI / 2)); }
function upPts(w) {
  const L = w.len, R = w.R, y0 = GYs + R + L * (1 - w.up), pts = [];
  const tremble = w.mood === 'scared' ? Math.sin(G.t * 45) * R * 0.25 : 0;
  for (let i = 0; i < WN; i++) {
    const s = i / (WN - 1);
    const sway = Math.sin(G.t * w.wf + s * 2.6 + w.ph) * R * 1.3 * s * s;
    pts.push({ x: w.x + sway + tremble * s + w.lean * s * s * L * 0.4, y: y0 - s * L });
  }
  return pts;
}
function crawlPts(w) {
  const L = w.len * 0.95, R = w.R, pts = [];
  for (let i = 0; i < WN; i++) {
    const s = i / (WN - 1), d = (1 - s) * L;
    const hump = Math.max(0, Math.sin((1 - s) * Math.PI * 2 - w.cph)) * L * 0.14;
    let y = GYs - R * 0.9 - hump;
    if (s > 0.8) y -= (s - 0.8) / 0.2 * R * 1.6;
    pts.push({ x: w.x - w.dir * d, y });
  }
  return pts;
}
function trailPts(w) {
  const tr = w.trail, sp = w.len / (WN - 1), pts = [];
  let j = tr.length - 1, cur = { x: tr[j].x, y: tr[j].y }, need = 0;
  pts.push({ ...cur });
  while (pts.length < WN) {
    need += sp;
    let moved = 0, px = cur.x, py = cur.y;
    while (j > 0) {
      const a = tr[j - 1], dd = Math.hypot(a.x - px, a.y - py);
      if (moved + dd >= sp) { const k = (sp - moved) / dd; px += (a.x - px) * k; py += (a.y - py) * k; moved = sp; break; }
      moved += dd; px = a.x; py = a.y; j--;
    }
    if (moved < sp) py += sp - moved; // ran out of trail: the rest is still down the hole
    cur = { x: px, y: py }; pts.push({ ...cur });
  }
  return pts.reverse();
}
function hangPts(w) {
  const pts = [];
  for (let i = 0; i < WN; i++) {
    const s = i / (WN - 1);
    pts.push({ x: w.x + Math.sin(G.t * 3.5 + (1 - s) * 2.4) * w.R * 1.6 * (1 - s), y: w.y + (1 - s) * w.len });
  }
  return pts;
}
function wormGeom(w) {
  w.R = wormR(w);
  let pts;
  if (w.shape === 'crawl') {
    pts = crawlPts(w);
    if (w.layT < 1) { const up = upPts(w), k = eOut(w.layT); pts = pts.map((p, i) => ({ x: lerp(up[i].x, p.x, k), y: lerp(up[i].y, p.y, k) })); }
  } else if (w.shape === 'trail') pts = trailPts(w);
  else if (w.shape === 'hang') pts = hangPts(w);
  else pts = upPts(w);
  w.pts = pts;
  const a = pts[WN - 2], b = pts[WN - 1];
  w.ang = Math.atan2(b.y - a.y, b.x - a.x);
  w.head = { x: b.x + Math.cos(w.ang) * w.R * 0.25, y: b.y + Math.sin(w.ang) * w.R * 0.25 };
}

// where the mouth is (Billy gets sucked in here)
function wormMouth(w) {
  const h = w.head, R = w.R * 1.25 * (w.puff || 1), tgt = w.lookAt || B, sx = w.shape === 'crawl' ? w.dir : (Math.sign(tgt.x - h.x) || 1);
  return { x: h.x + sx * R * 0.45, y: h.y + R * 0.3, sx };
}

// ----- drawing -----
function tubePass(w, pts, widthK, color, ox = 0, oy = 0, from = 0, to = WN - 1, extra = 0) {
  ctx.strokeStyle = color;
  for (let i = from + 1; i <= to; i++) {
    const r = (radAt(w, i - 1) + radAt(w, i)) / 2;
    ctx.lineWidth = r * 2 * widthK + extra;
    ctx.beginPath(); ctx.moveTo(pts[i - 1].x + ox * r, pts[i - 1].y + oy * r); ctx.lineTo(pts[i].x + ox * r, pts[i].y + oy * r); ctx.stroke();
  }
}
function drawWormBody(w, pts, pal) {
  const R = w.R, olw = Math.max(2, R * 0.26);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  tubePass(w, pts, 1, pal.ol, 0, 0, 0, WN - 1, olw * 2);
  tubePass(w, pts, 1, pal.base);
  const sa = Math.round(WN * 0.62), sb = Math.round(WN * 0.74);
  tubePass(w, pts, 1.08, pal.ol, 0, 0, sa, sb, olw);
  tubePass(w, pts, 1.08, pal.saddle, 0, 0, sa, sb);
  tubePass(w, pts, 0.7, pal.mid, -0.16, -0.2);
  // segment rings
  ctx.strokeStyle = pal.ring; ctx.lineWidth = Math.max(1.2, R * 0.13);
  for (let i = 2; i < WN - 2; i += 1) {
    if (i >= sa && i <= sb) continue;
    const p = pts[i], q = pts[i + 1], tx = q.x - p.x, ty = q.y - p.y, l = Math.hypot(tx, ty) || 1, nx = -ty / l, ny = tx / l, r = radAt(w, i) * 0.88;
    ctx.beginPath(); ctx.moveTo(p.x + nx * r, p.y + ny * r); ctx.quadraticCurveTo(p.x + tx / l * r * 0.35, p.y + ty / l * r * 0.35, p.x - nx * r, p.y - ny * r); ctx.stroke();
  }
  ctx.globalAlpha = 0.75; tubePass(w, pts, 0.22, pal.hi, -0.42, -0.5, 1, WN - 2); ctx.globalAlpha = 1;
}
function drawWormHead(w, pal) {
  const h = w.head, R = w.R * 1.25 * (w.puff || 1), olw = Math.max(2, w.R * 0.26);
  const tgt = w.lookAt || B, sx = w.shape === 'crawl' ? w.dir : (Math.sign(tgt.x - h.x) || 1);
  const g = ctx.createRadialGradient(h.x - R * 0.4, h.y - R * 0.45, R * 0.1, h.x, h.y, R * 1.05);
  g.addColorStop(0, pal.head[0]); g.addColorStop(0.55, pal.head[1]); g.addColorStop(1, pal.head[2]);
  ctx.fillStyle = g; ctx.strokeStyle = pal.ol; ctx.lineWidth = olw;
  ctx.beginPath(); ctx.arc(h.x, h.y, R, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  // cheek
  ctx.fillStyle = 'rgba(255,90,140,0.35)'; ctx.beginPath(); ctx.ellipse(h.x + sx * R * 0.45, h.y + R * 0.15, R * 0.22, R * 0.14, 0, 0, Math.PI * 2); ctx.fill();
  const mood = w.mood, er = R * (mood === 'angry' ? 0.4 : mood === 'gape' ? 0.52 : mood === 'chew' ? 0.42 : 0.48);
  const eyes = [{ x: h.x + sx * R * 0.08 - R * 0.4, y: h.y - R * 0.62 }, { x: h.x + sx * R * 0.08 + R * 0.42, y: h.y - R * 0.7 }];
  const blink = (G.t + w.ph * 3) % 3.4 < 0.12 && mood !== 'dead';
  for (const e of eyes) {
    ctx.fillStyle = '#fff'; ctx.strokeStyle = pal.ol; ctx.lineWidth = olw * 0.8;
    ctx.beginPath(); ctx.ellipse(e.x, e.y, er, er * 1.12, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    if (mood === 'dead') {
      ctx.lineWidth = olw; ctx.beginPath(); ctx.moveTo(e.x - er * 0.5, e.y - er * 0.5); ctx.lineTo(e.x + er * 0.5, e.y + er * 0.5); ctx.moveTo(e.x + er * 0.5, e.y - er * 0.5); ctx.lineTo(e.x - er * 0.5, e.y + er * 0.5); ctx.stroke();
      continue;
    }
    if (mood === 'chew' || mood === 'yuck') { // ^ ^ blissed out, or > < disgusted
      ctx.lineWidth = olw * 1.2; ctx.beginPath();
      if (mood === 'chew') ctx.arc(e.x, e.y + er * 0.35, er * 0.6, Math.PI * 1.15, Math.PI * 1.85);
      else { ctx.moveTo(e.x - er * 0.5, e.y - er * 0.4); ctx.lineTo(e.x + er * 0.3, e.y); ctx.lineTo(e.x - er * 0.5, e.y + er * 0.4); }
      ctx.stroke(); continue;
    }
    if (blink) { ctx.fillStyle = pal.head[1]; ctx.beginPath(); ctx.ellipse(e.x, e.y, er * 1.05, er * 1.15, 0, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.moveTo(e.x - er, e.y); ctx.lineTo(e.x + er, e.y); ctx.stroke(); continue; }
    const dx = tgt.x - e.x, dy = tgt.y - e.y, dl = Math.hypot(dx, dy) || 1, pr = er * (mood === 'scared' || mood === 'gape' ? 0.26 : mood === 'angry' ? 0.5 : 0.46);
    const px = e.x + dx / dl * er * 0.42, py = e.y + dy / dl * er * 0.45;
    ctx.fillStyle = '#2a1420'; ctx.beginPath(); ctx.arc(px, py, pr, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(px - pr * 0.35, py - pr * 0.4, pr * 0.35, 0, Math.PI * 2); ctx.fill();
  }
  // brows
  ctx.strokeStyle = pal.ol; ctx.lineWidth = olw * 1.3; ctx.lineCap = 'round';
  if (mood === 'angry' || mood === 'gape') for (const [i, e] of eyes.entries()) { const toC = i === 0 ? 1 : -1; ctx.beginPath(); ctx.moveTo(e.x - toC * er * 1.0, e.y - er * 1.45); ctx.lineTo(e.x + toC * er * 0.6, e.y - er * 0.95); ctx.stroke(); }
  if (mood === 'scared') for (const [i, e] of eyes.entries()) { const toC = i === 0 ? 1 : -1; ctx.beginPath(); ctx.moveTo(e.x - toC * er * 0.8, e.y - er * 1.15); ctx.lineTo(e.x + toC * er * 0.5, e.y - er * 1.55); ctx.stroke(); }
  // mouth
  const mx = h.x + sx * R * (mood === 'angry' ? 0.42 : 0.5), my = h.y + R * (mood === 'angry' ? 0.3 : 0.22);
  ctx.lineWidth = olw;
  if (mood === 'angry') {
    const open = 0.7 + Math.sin(G.t * 7 + w.ph) * 0.25, mw = R * 0.85, mh = R * 0.7 * open;
    ctx.fillStyle = '#3d0a1f'; ctx.beginPath(); ctx.ellipse(mx, my + mh * 0.3, mw, mh, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ff7fa6'; ctx.beginPath(); ctx.ellipse(mx + sx * mw * 0.1, my + mh * 0.85, mw * 0.55, mh * 0.35, 0, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.lineWidth = Math.max(1, olw * 0.5);
    for (let k = -2; k <= 2; k++) { const tx = mx + k * mw * 0.36, ty = my + mh * 0.3 - mh * 0.92 * Math.sqrt(1 - (k * 0.36) ** 2); ctx.beginPath(); ctx.moveTo(tx - mw * 0.14, ty); ctx.lineTo(tx, ty + mh * 0.5); ctx.lineTo(tx + mw * 0.14, ty); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  } else if (mood === 'gape') { // HUGE open mouth: Billy is going in
    const mw = R * 1.05, mh = R * 0.95;
    ctx.fillStyle = '#2a0614'; ctx.beginPath(); ctx.ellipse(mx, my + mh * 0.25, mw, mh, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ff7fa6'; ctx.beginPath(); ctx.ellipse(mx, my + mh * 0.95, mw * 0.6, mh * 0.3, 0, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.lineWidth = Math.max(1, olw * 0.5);
    for (let k = -2; k <= 2; k++) for (const d of [-1, 1]) {
      const tx = mx + k * mw * 0.34, ty = my + mh * 0.25 + d * mh * 0.95 * Math.sqrt(1 - (k * 0.34) ** 2);
      ctx.beginPath(); ctx.moveTo(tx - mw * 0.13, ty); ctx.lineTo(tx, ty - d * mh * 0.32); ctx.lineTo(tx + mw * 0.13, ty); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
  } else if (mood === 'chew') { // chomping, with Billy's sneakers kicking out the side
    const c = Math.abs(Math.sin(G.t * 14)), kick = Math.sin(G.t * 22);
    if (w.kick) {
      ctx.strokeStyle = '#d9902a'; ctx.lineWidth = Math.max(2, R * 0.1);
      const lx = mx + sx * R * 0.2, k2 = Math.sin(G.t * 22 + 1.7);
      ctx.beginPath(); ctx.moveTo(lx, my - R * 0.02); ctx.lineTo(lx + sx * R * 0.42, my - R * 0.2 + kick * R * 0.16); ctx.moveTo(lx, my + R * 0.1); ctx.lineTo(lx + sx * R * 0.45, my + R * 0.3 + k2 * R * 0.16); ctx.stroke();
      ctx.strokeStyle = C.ink;
      sneaker(lx + sx * R * 0.5, my - R * 0.24 + kick * R * 0.16, R * 0.62, sx); sneaker(lx + sx * R * 0.53, my + R * 0.27 + k2 * R * 0.16, R * 0.62, sx);
      ctx.strokeStyle = pal.ol;
    }
    ctx.fillStyle = '#3d0a1f'; ctx.lineWidth = olw;
    ctx.beginPath(); ctx.ellipse(mx, my + R * 0.05, R * 0.42, R * (0.06 + c * 0.16), 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  } else if (mood === 'yuck') { // tongue out, bleurgh
    ctx.fillStyle = '#3d0a1f'; ctx.beginPath(); ctx.ellipse(mx, my + R * 0.05, R * 0.4, R * 0.22, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ff7fa6'; ctx.beginPath(); ctx.ellipse(mx + sx * R * 0.1, my + R * 0.32, R * 0.2, R * 0.3 + Math.sin(G.t * 10) * R * 0.05, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(120,200,60,0.45)'; ctx.beginPath(); ctx.arc(h.x, h.y + R * 0.1, R * 0.85, 0, Math.PI); ctx.fill();
  } else if (mood === 'scared' || mood === 'dead') {
    ctx.fillStyle = '#3d0a1f'; ctx.beginPath(); ctx.ellipse(mx, my + R * 0.05, R * 0.2, R * 0.28, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    if (mood === 'scared') { // sweat drop
      const dx = h.x - sx * R * 0.95, dy = h.y - R * 0.2 + ((G.t * 2 + w.ph) % 1) * R * 0.5;
      ctx.fillStyle = '#9fdcff'; ctx.strokeStyle = '#3a7aa8'; ctx.lineWidth = olw * 0.5;
      ctx.beginPath(); ctx.moveTo(dx, dy - R * 0.3); ctx.quadraticCurveTo(dx + R * 0.2, dy, dx, dy + R * 0.12); ctx.quadraticCurveTo(dx - R * 0.2, dy, dx, dy - R * 0.3); ctx.fill(); ctx.stroke();
    }
  } else {
    ctx.beginPath(); ctx.arc(mx, my - R * 0.1, R * 0.32, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  }
  // accessories (little worms only)
  if (mood !== 'angry' && mood !== 'chew' && mood !== 'gape' && mood !== 'yuck') {
    const top = { x: h.x, y: h.y - R * 0.95 };
    if (w.acc === 'cap') {
      ctx.fillStyle = '#3f9a4a'; ctx.strokeStyle = pal.ol; ctx.lineWidth = olw * 0.8;
      ctx.beginPath(); ctx.ellipse(top.x - sx * R * 0.1, top.y + R * 0.05, R * 0.75, R * 0.5, 0, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(top.x + sx * R * 0.7, top.y + R * 0.05, R * 0.55, R * 0.14, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else if (w.acc === 'bow') {
      ctx.fillStyle = '#ff4f86'; ctx.strokeStyle = pal.ol; ctx.lineWidth = olw * 0.7;
      const bx = top.x - sx * R * 0.55, by = top.y + R * 0.2;
      for (const d of [-1, 1]) { ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + d * R * 0.55, by - R * 0.32); ctx.lineTo(bx + d * R * 0.55, by + R * 0.32); ctx.closePath(); ctx.fill(); ctx.stroke(); }
      ctx.beginPath(); ctx.arc(bx, by, R * 0.15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else if (w.acc === 'mohawk') {
      ctx.fillStyle = '#8a4fd8'; ctx.strokeStyle = pal.ol; ctx.lineWidth = olw * 0.7;
      ctx.beginPath(); ctx.moveTo(top.x - R * 0.6, top.y + R * 0.3);
      for (let k = 0; k < 4; k++) { ctx.lineTo(top.x - R * 0.5 + k * R * 0.35, top.y - R * 0.55 - (k % 2) * R * 0.1); ctx.lineTo(top.x - R * 0.35 + k * R * 0.35, top.y + R * 0.05); }
      ctx.closePath(); ctx.fill(); ctx.stroke();
    }
  }
}
function sneaker(x, y, s, dir) {
  ctx.save(); ctx.translate(x, y); ctx.scale(dir * s / 40, s / 40);
  ctx.strokeStyle = C.ink; ctx.lineWidth = 3;
  ctx.fillStyle = '#e8473a'; ctx.beginPath(); ctx.moveTo(-18, 6); ctx.lineTo(-16, -12); ctx.quadraticCurveTo(-4, -16, 2, -6); ctx.quadraticCurveTo(16, -4, 22, 4); ctx.lineTo(22, 8); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.beginPath(); rr(-20, 5, 44, 8, 4); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-6, -9); ctx.lineTo(0, -4); ctx.moveTo(-10, -6); ctx.lineTo(-4, -1); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
  ctx.restore();
}
function drawWorm(w) {
  const pal = w.danger ? WPAL.danger : WPAL.pink;
  drawWormBody(w, w.pts, pal);
  if (w.bulge != null && w.bulge >= 0 && w.bulge <= 1) { // a Billy-shaped lump going down
    const f = (WN - 1) * (1 - w.bulge), i = Math.floor(f), j = Math.min(WN - 1, i + 1), q = f - i;
    const p = { x: lerp(w.pts[i].x, w.pts[j].x, q), y: lerp(w.pts[i].y, w.pts[j].y, q) }, r = radAt(w, i) * 1.65;
    const g = ctx.createRadialGradient(p.x - r * 0.35, p.y - r * 0.35, r * 0.1, p.x, p.y, r);
    g.addColorStop(0, pal.hi); g.addColorStop(0.5, pal.mid); g.addColorStop(1, pal.base);
    ctx.fillStyle = g; ctx.strokeStyle = pal.ol; ctx.lineWidth = Math.max(2, w.R * 0.26);
    ctx.beginPath(); ctx.ellipse(p.x, p.y, r, r * 0.9, w.ang, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,216,58,0.35)'; ctx.beginPath(); ctx.arc(p.x, p.y, r * 0.55, 0, Math.PI * 2); ctx.fill();
  }
  drawWormHead(w, pal);
}
function wormShadow(w) {
  if (!w.pts) return;
  const h = w.head, hgt = Math.max(0, GYs - h.y);
  if (w.shape === 'crawl') { ctx.fillStyle = 'rgba(60,25,10,0.22)'; ctx.beginPath(); ctx.ellipse(w.x - w.dir * w.len * 0.45, GYs + U * 0.4, w.len * 0.55, w.R * 0.5, 0, 0, Math.PI * 2); ctx.fill(); return; }
  if (w.shape === 'trail' || w.shape === 'hang') {
    const k = clamp(1 - hgt / (H * 0.8), 0.2, 1);
    ctx.fillStyle = 'rgba(60,25,10,' + 0.2 * k + ')'; ctx.beginPath(); ctx.ellipse(h.x, GYs + U * 0.4, w.R * 2.2 * k, w.R * 0.5 * k, 0, 0, Math.PI * 2); ctx.fill();
  }
}
