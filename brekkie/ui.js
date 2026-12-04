'use strict';
// Shared drawing helpers (copied from the Bigger Worm game so both stay independent).
const cvs = document.getElementById('c'), ctx = cvs.getContext('2d');
let W = 0, H = 0, U = 1, DPR = 1, LAND = false;
const BG = {};
function resize() {
  DPR = Math.min(2, window.devicePixelRatio || 1);
  W = window.innerWidth; H = window.innerHeight;
  cvs.width = Math.round(W * DPR); cvs.height = Math.round(H * DPR);
  cvs.style.width = W + 'px'; cvs.style.height = H + 'px';
  U = Math.min(W, H) / 100; LAND = W > H * 1.05;
  if (typeof onResize === "function") onResize();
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
const ASSETS = ['billy_side', 'billy_wing', 'billy_wing_back', 'billy_front', 'wazza', 'wazza_scared', 'bazza', 'shazza', 'mohawk', 'giant', 'giant_open', 'hotdog', 'tree'];
function loadAll() {
  return Promise.all(ASSETS.map(n => new Promise(r => {
    const i = new Image(); i.onload = () => { IMG[n] = i; r(); }; i.onerror = () => { console.warn('missing', n); r(); }; i.src = '../assets/' + n + '.png';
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
