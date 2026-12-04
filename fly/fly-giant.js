'use strict';
/* BIG GAZZA — the giant worm. Big, dopey and friendly-looking (sleepy eyes, buck teeth, a tuft of hair),
   not evil: he's just hungry. He rears up from a big hole, or dangles upside-down from a gum-tree branch.
   Built on the same tube renderer as the little worms (brk-worm.js), with his own lavender palette and face. */
const GPAL = { ol: '#4a2a5a', base: '#b48ad6', mid: '#d3b2ef', hi: '#fbf2ff', ring: '#9468bd', saddle: '#ecd0ff', head: ['#f6ebff', '#d6b6f0', '#a77bcc'] };

// spine: base is hidden (down the hole, or above the top of the screen), head is at w.headY
function giantGeom(w) {
  const top = w.base === 'top', dir = top ? 1 : -1;
  const baseY = top ? -w.R * 3 : GYs + w.R * 2.5, len = Math.abs(w.headY - baseY), pts = [];
  for (let i = 0; i < WN; i++) {
    const s = i / (WN - 1);
    const sway = Math.sin(G.t * 1.4 + s * 2.4 + w.ph) * w.R * 0.55 * s * s;
    pts.push({ x: w.x + sway + w.lean * s * s * w.R * 1.6 + (w.lunge || 0) * s * s * s, y: baseY + dir * s * len + (w.lungeY || 0) * s * s * s });
  }
  w.pts = pts; w.len = len;
  const a = pts[WN - 2], b = pts[WN - 1];
  w.ang = Math.atan2(b.y - a.y, b.x - a.x);
  w.head = { x: b.x, y: b.y };
  w.rot = w.ang + Math.PI / 2; // head tilts with the neck; upside-down when dangling
}
// local face coords -> world (face looks left, toward Billy)
function gLocal(w, lx, ly) { const c = Math.cos(w.rot), s = Math.sin(w.rot); return { x: w.head.x + lx * c - ly * s, y: w.head.y + lx * s + ly * c }; }
const gSx = w => w.base === 'top' ? 1 : -1;  // which local x points at Billy
function giantMouth(w) { const R = w.R * 1.4 * (w.puff || 1), p = gLocal(w, gSx(w) * R * 0.28, R * 0.42); p.sx = -1; return p; }

function bulgeOn(w, pal) { // a Billy-shaped lump travelling down the body (w.bulge 0 = head, 1 = gone down)
  if (w.bulge == null || w.bulge < 0 || w.bulge > 1) return;
  const f = (WN - 1) * (1 - w.bulge), i = Math.floor(f), j = Math.min(WN - 1, i + 1), q = f - i;
  const p = { x: lerp(w.pts[i].x, w.pts[j].x, q), y: lerp(w.pts[i].y, w.pts[j].y, q) }, r = radAt(w, i) * 1.6;
  const g = ctx.createRadialGradient(p.x - r * 0.35, p.y - r * 0.35, r * 0.1, p.x, p.y, r);
  g.addColorStop(0, pal.hi); g.addColorStop(0.5, pal.mid); g.addColorStop(1, pal.base);
  ctx.fillStyle = g; ctx.strokeStyle = pal.ol; ctx.lineWidth = Math.max(2, w.R * 0.22);
  ctx.beginPath(); ctx.ellipse(p.x, p.y, r, r * 0.9, w.ang, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = 'rgba(255,216,58,0.4)'; ctx.beginPath(); ctx.arc(p.x, p.y, r * 0.55, 0, Math.PI * 2); ctx.fill();
}

function drawGiant(w) {
  drawWormBody(w, w.pts, GPAL);
  bulgeOn(w, GPAL);
  drawGiantHead(w);
}

function drawGiantHead(w) {
  const R = w.R * 1.4 * (w.puff || 1), olw = Math.max(2.5, w.R * 0.2), sx = gSx(w), mood = w.mood || 'idle', t = G.t;
  ctx.save(); ctx.translate(w.head.x, w.head.y); ctx.rotate(w.rot);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  // tuft of hair
  ctx.strokeStyle = GPAL.ol; ctx.lineWidth = olw * 1.1;
  for (const k of [-0.35, 0, 0.3]) { ctx.beginPath(); ctx.moveTo(k * R, -R * 0.92); ctx.quadraticCurveTo(k * R + R * 0.3, -R * 1.45 + Math.sin(t * 3 + k * 5) * R * 0.06, k * R - R * 0.05, -R * 1.3); ctx.stroke(); }
  // head
  const g = ctx.createRadialGradient(-R * 0.35, -R * 0.45, R * 0.1, 0, 0, R * 1.05);
  g.addColorStop(0, GPAL.head[0]); g.addColorStop(0.55, GPAL.head[1]); g.addColorStop(1, GPAL.head[2]);
  ctx.fillStyle = g; ctx.strokeStyle = GPAL.ol; ctx.lineWidth = olw;
  ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  if (mood === 'yuck') { ctx.fillStyle = 'rgba(130,210,70,0.45)'; ctx.beginPath(); ctx.arc(0, R * 0.05, R * 0.92, 0.1, Math.PI - 0.1); ctx.fill(); }
  // freckles + big blush
  ctx.fillStyle = 'rgba(255,120,170,0.4)';
  for (const d of [-1, 1]) { ctx.beginPath(); ctx.ellipse(d * R * 0.55 + sx * R * 0.1, R * 0.2, R * 0.2, R * 0.13, 0, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = 'rgba(120,70,140,0.45)';
  for (const [fx, fy] of [[-0.62, 0.05], [-0.5, 0.12], [0.5, 0.06], [0.62, 0.14]]) { ctx.beginPath(); ctx.arc(fx * R, fy * R, R * 0.035, 0, Math.PI * 2); ctx.fill(); }
  // eyes: big, a bit droopy and dopey; they follow Billy
  const tgt = w.lookAt || { x: B.x, y: B.y }, c = Math.cos(-w.rot), s = Math.sin(-w.rot);
  const lx = (tgt.x - w.head.x) * c - (tgt.y - w.head.y) * s, ly = (tgt.x - w.head.x) * s + (tgt.y - w.head.y) * c;
  const eyes = [{ x: sx * R * 0.05 - R * 0.36, y: -R * 0.38, r: R * 0.3 }, { x: sx * R * 0.05 + R * 0.34, y: -R * 0.42, r: R * 0.34 }];
  const lid = mood === 'hungry' || mood === 'gape' ? 0.05 : mood === 'sad' ? 0.5 : 0.42 + Math.sin(t * 0.9 + w.ph) * 0.06;
  const blink = ((t + w.ph * 2) % 4.2) < 0.14;
  for (const e of eyes) {
    ctx.strokeStyle = GPAL.ol; ctx.lineWidth = olw * 0.85;
    if (mood === 'chew' || mood === 'burp' || mood === 'yuck') {
      ctx.lineWidth = olw * 1.2; ctx.beginPath();
      if (mood === 'yuck') { ctx.moveTo(e.x - e.r * 0.5, e.y - e.r * 0.45); ctx.lineTo(e.x + e.r * 0.35, e.y); ctx.lineTo(e.x - e.r * 0.5, e.y + e.r * 0.45); }
      else ctx.arc(e.x, e.y + e.r * 0.35, e.r * 0.6, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke(); continue;
    }
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(e.x, e.y, e.r, e.r * 1.1, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    const dl = Math.hypot(lx - e.x, ly - e.y) || 1, pr = e.r * (mood === 'gape' ? 0.32 : 0.55);
    const px = e.x + (lx - e.x) / dl * e.r * 0.35, py = e.y + (ly - e.y) / dl * e.r * 0.35 + e.r * 0.12;
    ctx.fillStyle = '#2a1430'; ctx.beginPath(); ctx.arc(px, py, pr, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(px - pr * 0.35, py - pr * 0.4, pr * 0.32, 0, Math.PI * 2); ctx.fill();
    const L = blink ? 1 : lid;
    if (L > 0.02) { // sleepy eyelid
      ctx.save(); ctx.beginPath(); ctx.ellipse(e.x, e.y, e.r, e.r * 1.1, 0, 0, Math.PI * 2); ctx.clip();
      ctx.fillStyle = GPAL.head[1]; ctx.fillRect(e.x - e.r * 1.2, e.y - e.r * 1.2, e.r * 2.4, e.r * 2.2 * L); ctx.restore();
      ctx.beginPath(); ctx.moveTo(e.x - e.r, e.y - e.r * 1.1 + e.r * 2.2 * L); ctx.lineTo(e.x + e.r, e.y - e.r * 1.1 + e.r * 2.2 * L + (mood === 'sad' ? e.r * 0.25 * Math.sign(e.x) : 0)); ctx.stroke();
    }
  }
  // friendly raised brows (worried ones when sad)
  ctx.lineWidth = olw * 1.1;
  for (const e of eyes) { const out = Math.sign(e.x - sx * R * 0.05) || 1; ctx.beginPath(); ctx.moveTo(e.x - out * e.r * 0.7, e.y - e.r * (mood === 'sad' ? 1.25 : 1.55)); ctx.quadraticCurveTo(e.x, e.y - e.r * 1.85, e.x + out * e.r * 0.8, e.y - e.r * (mood === 'sad' ? 1.65 : 1.5)); ctx.stroke(); }
  // mouth
  const mx = sx * R * 0.28, my = R * 0.42;
  const teeth = (y, w2) => { ctx.fillStyle = '#fff'; ctx.lineWidth = olw * 0.6; for (const d of [-1, 1]) { ctx.beginPath(); rr(mx + d * w2 * 0.5 - w2 * 0.45 + (d > 0 ? 0 : 0), y, w2 * 0.9, w2 * 1.05, w2 * 0.2); ctx.fill(); ctx.stroke(); } };
  ctx.strokeStyle = GPAL.ol; ctx.lineWidth = olw;
  if (mood === 'gape') { // huge round "AAAH" — a big friendly tunnel, two buck teeth
    const mw = R * 0.78, mh = R * 0.72;
    ctx.fillStyle = '#3a0f2e'; ctx.beginPath(); ctx.ellipse(mx, my, mw, mh, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ff8fb5'; ctx.beginPath(); ctx.ellipse(mx, my + mh * 0.55, mw * 0.6, mh * 0.35, 0, Math.PI, 0); ctx.fill();
    teeth(my - mh * 0.98, R * 0.2);
  } else if (mood === 'hungry') { // open grin, tongue licking, a drop of drool
    const mw = R * 0.6, mh = R * 0.42;
    ctx.fillStyle = '#3a0f2e'; ctx.beginPath(); ctx.moveTo(mx - mw, my - mh * 0.3); ctx.quadraticCurveTo(mx, my - mh * 0.55, mx + mw, my - mh * 0.3); ctx.quadraticCurveTo(mx, my + mh * 1.5, mx - mw, my - mh * 0.3); ctx.fill(); ctx.stroke();
    const lick = Math.sin(t * 6) * mw * 0.35;
    ctx.fillStyle = '#ff8fb5'; ctx.beginPath(); ctx.ellipse(mx + lick, my + mh * 0.55, mw * 0.32, mh * 0.42, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    teeth(my - mh * 0.45, R * 0.17);
    const dy = ((t * 0.8 + w.ph) % 1);
    ctx.fillStyle = 'rgba(180,230,255,0.9)'; ctx.strokeStyle = '#6aa8d0'; ctx.lineWidth = olw * 0.5;
    ctx.beginPath(); ctx.ellipse(mx - sx * mw * 0.8, my + mh * 0.4 + dy * R * 0.5, R * 0.07, R * 0.1 + dy * R * 0.06, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  } else if (mood === 'chew') { // puffed, munching, Billy's sneakers kicking out the side
    const ch = Math.abs(Math.sin(t * 13));
    if (w.kick) {
      const kx = mx + sx * R * 0.35, k1 = Math.sin(t * 22), k2 = Math.sin(t * 22 + 1.7);
      ctx.strokeStyle = '#d9902a'; ctx.lineWidth = Math.max(2, R * 0.08);
      ctx.beginPath(); ctx.moveTo(kx, my - R * 0.02); ctx.lineTo(kx + sx * R * 0.4, my - R * 0.15 + k1 * R * 0.14); ctx.moveTo(kx, my + R * 0.08); ctx.lineTo(kx + sx * R * 0.42, my + R * 0.28 + k2 * R * 0.14); ctx.stroke();
      ctx.strokeStyle = C.ink;
      ctx.save(); ctx.scale(1, 1); sneaker(kx + sx * R * 0.48, my - R * 0.18 + k1 * R * 0.14, R * 0.5, sx); sneaker(kx + sx * R * 0.5, my + R * 0.25 + k2 * R * 0.14, R * 0.5, sx); ctx.restore();
      ctx.strokeStyle = GPAL.ol; ctx.lineWidth = olw;
    }
    ctx.fillStyle = '#3a0f2e'; ctx.beginPath(); ctx.ellipse(mx, my, R * 0.38, R * (0.05 + ch * 0.13), 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    teeth(my - R * 0.1, R * 0.14);
  } else if (mood === 'yuck') {
    ctx.fillStyle = '#3a0f2e'; ctx.beginPath(); ctx.ellipse(mx, my, R * 0.36, R * 0.18, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ff8fb5'; ctx.beginPath(); ctx.ellipse(mx + sx * R * 0.15, my + R * 0.25, R * 0.17, R * 0.26 + Math.sin(t * 10) * R * 0.04, 0.3 * sx, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  } else if (mood === 'burp') {
    ctx.fillStyle = '#3a0f2e'; ctx.beginPath(); ctx.ellipse(mx, my, R * 0.3, R * 0.3, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  } else if (mood === 'sad') { // "aww" — little wobbly frown
    ctx.beginPath(); ctx.moveTo(mx - R * 0.35, my + R * 0.12); ctx.quadraticCurveTo(mx, my - R * 0.12, mx + R * 0.35, my + R * 0.12); ctx.stroke();
    teeth(my - R * 0.02, R * 0.13);
  } else { // idle: big goofy grin + buck teeth
    ctx.fillStyle = '#3a0f2e'; ctx.beginPath(); ctx.moveTo(mx - R * 0.5, my - R * 0.1); ctx.quadraticCurveTo(mx, my + R * 0.45, mx + R * 0.5, my - R * 0.1); ctx.quadraticCurveTo(mx, my + R * 0.05, mx - R * 0.5, my - R * 0.1); ctx.fill(); ctx.stroke();
    teeth(my - R * 0.03, R * 0.16);
  }
  ctx.restore();
}

// a Gazza for the menus: standing up, bottom of the neck at `bottom`, head at headY
function demoGiant(x, headY, bottom, R, o = {}) {
  const w = Object.assign({ x, R, headY, base: 'ground', ph: 1, lean: 0, mood: 'idle', lookAt: { x: x - 200, y: headY - 40 } }, o);
  const gys = GYs; GYs = bottom - R * 2.5; giantGeom(w); GYs = gys;
  ctx.save(); ctx.beginPath(); ctx.rect(x - R * 6, headY - R * 4, R * 12, bottom - headY + R * 4); ctx.clip();
  drawGiant(w); ctx.restore();
  return w;
}
