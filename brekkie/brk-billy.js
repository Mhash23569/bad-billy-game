'use strict';
/* Billy, drawn from shapes so every bit moves: flapping wings, wagging tail, dangling sneakers,
   blinking cheeky eye, and a beak that opens wide and SNAPS shut. Local units: Billy is ~154 units long, facing right. */
const BU = w => w / 154;
const BCOL = { ink: '#3b2414', y0: '#fff6a8', y1: '#ffd83a', y2: '#e9a90f', belly: '#fff1b0', beak0: '#ffb347', beak1: '#e8701a', cap: '#8a4b22', cap2: '#a8622f' };
function billyLocal(x, y, w, face, rot, lx, ly) { // local -> world
  const u = BU(w), c = Math.cos(rot), s = Math.sin(rot), px = lx * u * face, py = ly * u;
  return { x: x + px * c - py * s, y: y + px * s + py * c };
}
function feather(len, wid, col) {
  ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(len * 0.5, -wid, len, 0); ctx.quadraticCurveTo(len * 0.5, wid, 0, 0); ctx.fill(); ctx.stroke();
}
function drawBillyP(x, y, w, o = {}) {
  const u = BU(w), face = o.face || 1, t = G.t;
  const flap = Math.sin(o.flapPh != null ? o.flapPh : t * 11);
  const open = clamp(o.open || 0, 0, 1);
  ctx.save(); ctx.translate(x, y); ctx.rotate(o.rot || 0); ctx.scale(face * u * (o.sx || 1), u * (o.sy || 1));
  ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.strokeStyle = BCOL.ink; ctx.lineWidth = 3.2;
  if (o.glow) { ctx.fillStyle = 'rgba(255,150,60,' + (0.28 + Math.sin(t * 12) * 0.12) + ')'; ctx.beginPath(); ctx.arc(10, 0, 95, 0, Math.PI * 2); ctx.fill(); }
  // tail feathers
  ctx.save(); ctx.translate(-32, 2); ctx.rotate(Math.PI + Math.sin(t * 7) * 0.12);
  for (const a of [-0.45, -0.15, 0.15, 0.42]) { ctx.save(); ctx.rotate(a); feather(30, 7, a ? BCOL.y1 : BCOL.y2); ctx.restore(); }
  ctx.restore();
  // back wing
  ctx.save(); ctx.translate(6, -6); ctx.rotate(-2.3 - flap * 0.6);
  for (const a of [-0.35, 0, 0.35]) { ctx.save(); ctx.rotate(a); feather(42, 9, BCOL.y2); ctx.restore(); }
  ctx.restore();
  // legs + sneakers (dangle and kick)
  const sw = Math.sin(t * 6) * 4, kick = Math.sin(t * 6 + 1.5) * 4;
  ctx.lineWidth = 3.5; ctx.strokeStyle = '#d9902a';
  ctx.beginPath(); ctx.moveTo(-6, 28); ctx.lineTo(-14 + sw, 46); ctx.moveTo(8, 30); ctx.lineTo(0 + kick, 50); ctx.stroke();
  ctx.strokeStyle = BCOL.ink; ctx.lineWidth = 3.2;
  sneaker(-12 + sw, 50, 17, 1); sneaker(2 + kick, 54, 17, 1);
  // body + head: one merged outline
  ctx.lineWidth = 7;
  ctx.beginPath(); ctx.ellipse(0, 6, 36, 27, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(30, -14, 21, 0, Math.PI * 2); ctx.stroke();
  const g = ctx.createRadialGradient(-6, -14, 4, 4, 2, 52);
  g.addColorStop(0, BCOL.y0); g.addColorStop(0.5, BCOL.y1); g.addColorStop(1, BCOL.y2);
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.ellipse(0, 6, 36, 27, 0, 0, Math.PI * 2); ctx.fill();
  const gh = ctx.createRadialGradient(24, -26, 2, 30, -14, 24);
  gh.addColorStop(0, BCOL.y0); gh.addColorStop(0.6, BCOL.y1); gh.addColorStop(1, BCOL.y2);
  ctx.fillStyle = gh; ctx.beginPath(); ctx.arc(30, -14, 21, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = BCOL.belly; ctx.beginPath(); ctx.ellipse(10 + (o.belly || 0) * 2, 15, 22 + (o.belly || 0) * 4, 12 + (o.belly || 0) * 3, -0.1, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(200,140,20,0.6)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(4, 14); ctx.lineTo(7, 10); ctx.lineTo(10, 14); ctx.lineTo(13, 10); ctx.stroke();
  // gulp bulge travelling down the throat
  if (o.gulp != null && o.gulp >= 0 && o.gulp <= 1) {
    const k = o.gulp, bx = lerp(46, 6, k), by = lerp(-4, 16, k), br = 9 * Math.sin(Math.PI * Math.min(1, k * 1.2)) + 2;
    ctx.fillStyle = '#ffe36a'; ctx.strokeStyle = BCOL.ink; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(bx, by + 4, br, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.arc(bx, by + 4, br, 0.2, Math.PI - 0.2); ctx.stroke();
  }
  ctx.strokeStyle = BCOL.ink; ctx.lineWidth = 3.2;
  // crest
  ctx.fillStyle = BCOL.y1;
  ctx.save(); ctx.translate(20, -30); ctx.rotate(-1.9 + Math.sin(t * 5) * 0.08); feather(26, 6, BCOL.y1); ctx.rotate(0.35); feather(22, 5, BCOL.y1); ctx.restore();
  // aviator cap with ear flap + goggles
  const cg = ctx.createLinearGradient(10, -40, 40, -20);
  cg.addColorStop(0, BCOL.cap2); cg.addColorStop(1, BCOL.cap);
  ctx.fillStyle = cg;
  ctx.beginPath(); ctx.arc(30, -14, 22.5, Math.PI * 1.05, Math.PI * 1.9); ctx.quadraticCurveTo(40, -24, 22, -22); ctx.quadraticCurveTo(16, -18, 14, -6); ctx.lineTo(16, 4); ctx.quadraticCurveTo(10, 2, 8.5, -10); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.setLineDash([3, 3]); ctx.strokeStyle = '#d9a46a'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(30, -14, 18, Math.PI * 1.15, Math.PI * 1.75); ctx.stroke(); ctx.setLineDash([]);
  ctx.strokeStyle = BCOL.ink; ctx.lineWidth = 3.2;
  for (const [gx, gy] of [[25, -35], [38, -33]]) {
    ctx.fillStyle = '#d9a441'; ctx.beginPath(); ctx.arc(gx, gy, 6.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#9fdcff'; ctx.beginPath(); ctx.arc(gx, gy, 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(gx - 1.5, gy - 1.5, 1.4, 0, Math.PI * 2); ctx.fill();
  }
  // cheek
  ctx.fillStyle = 'rgba(255,120,60,0.35)'; ctx.beginPath(); ctx.ellipse(34, -4, 6, 4, 0, 0, Math.PI * 2); ctx.fill();
  // eye: cheeky half-lidded, wide open when he's about to chomp
  const ex = 40, ey = -14, lid = o.blink ? 1 : o.excited ? 0.05 : o.scared ? 0 : 0.42;
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(ex, ey, 6.5, 7.8, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  const look = o.look || { x: 1, y: 0 }, ll = Math.hypot(look.x, look.y) || 1;
  const pr = o.scared ? 1.8 : o.excited ? 3.6 : 3;
  ctx.fillStyle = '#2a1420'; ctx.beginPath(); ctx.arc(ex + look.x / ll * 2.5 * face, ey + look.y / ll * 2.5 + 1, pr, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ex - 1 + look.x / ll * 2.5 * face, ey - 0.5 + look.y / ll * 2.5, 1.1, 0, Math.PI * 2); ctx.fill();
  if (lid > 0) {
    ctx.save(); ctx.beginPath(); ctx.ellipse(ex, ey, 6.5, 7.8, 0, 0, Math.PI * 2); ctx.clip();
    ctx.fillStyle = BCOL.y1; ctx.fillRect(ex - 8, ey - 9, 16, 16 * lid + 1); ctx.restore();
    ctx.beginPath(); ctx.moveTo(ex - 6.5, ey - 7.8 + 15.6 * lid); ctx.lineTo(ex + 6.5, ey - 7.8 + 15.6 * lid - 1); ctx.stroke();
  }
  ctx.lineWidth = 3.5; ctx.beginPath();
  if (o.scared) { ctx.moveTo(34, -26); ctx.lineTo(46, -28); } else if (o.excited) { ctx.moveTo(34, -27); ctx.lineTo(47, -25); } else { ctx.moveTo(33, -22); ctx.lineTo(47, -24); }
  ctx.stroke(); ctx.lineWidth = 3.2;
  // beak: upper and lower jaw hinge at (45,-8)
  const hx = 45, hy = -8;
  if (open > 0.03) { // inside of the mouth
    ctx.save(); ctx.translate(hx, hy);
    ctx.fillStyle = '#7a1d1d'; ctx.beginPath(); ctx.moveTo(0, -2);
    ctx.lineTo(Math.cos(-open * 0.3) * 46, Math.sin(-open * 0.3) * 46); ctx.lineTo(Math.cos(open * 0.6 + 0.15) * 40, Math.sin(open * 0.6 + 0.15) * 40); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ff7f8a'; ctx.beginPath(); ctx.ellipse(Math.cos(open * 0.4) * 18, Math.sin(open * 0.4) * 18 + 2, 12, 4 + open * 3, open * 0.4, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  const bg = ctx.createLinearGradient(hx, hy - 10, hx + 50, hy + 15);
  bg.addColorStop(0, BCOL.beak0); bg.addColorStop(1, BCOL.beak1);
  ctx.save(); ctx.translate(hx, hy); ctx.rotate(open * 0.6 + 0.02); // lower jaw
  ctx.fillStyle = bg; ctx.beginPath(); ctx.moveTo(-1, 1); ctx.quadraticCurveTo(22, 4, 44, 14); ctx.quadraticCurveTo(20, 12, -1, 8); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
  ctx.save(); ctx.translate(hx, hy); ctx.rotate(-open * 0.3); // upper jaw
  ctx.fillStyle = bg; ctx.beginPath(); ctx.moveTo(-3, -9); ctx.quadraticCurveTo(30, -8, 52, 16); ctx.quadraticCurveTo(26, 2, -1, 2); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(4, -5); ctx.quadraticCurveTo(24, -4, 38, 6); ctx.stroke();
  ctx.fillStyle = BCOL.ink; ctx.beginPath(); ctx.arc(8, -3, 1.3, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // front wing
  ctx.strokeStyle = BCOL.ink; ctx.lineWidth = 3.2;
  ctx.save(); ctx.translate(-2, 2); ctx.rotate(-2.5 + flap * 0.75);
  for (const a of [-0.45, -0.15, 0.15, 0.45]) { ctx.save(); ctx.rotate(a); feather(40 - Math.abs(a) * 10, 9, BCOL.y1); ctx.restore(); }
  ctx.fillStyle = BCOL.y1; ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.restore();
  ctx.restore();
}
