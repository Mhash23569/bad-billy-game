// The worms — original vector art in the book's style: pink, segmented, huge pale-blue eyes on top,
// buck teeth, white cartoon gloves, and a hat/hair accessory each.
const { defs: billyDefs, sneaker } = require('./billy.js');
const WI = '#7b3a5c';           // worm outline
const PINK = '#f7c3dd', PINK_L = '#fde4f0', PINK_D = '#e49bc2';

const bez = (p0, p1, p2, p3, t) => {
  const u = 1 - t;
  return [0, 1].map(i => u * u * u * p0[i] + 3 * u * u * t * p1[i] + 3 * u * t * t * p2[i] + t * t * t * p3[i]);
};
const SEG1 = [[140, 372], [110, 320], [126, 252], [150, 204]];
const SEG2 = [[150, 204], [168, 162], [160, 138], [174, 116]];
const TUBE = `M140,372 C110,320 126,252 150,204 C168,162 160,138 174,116`;

function glove(x, y, rot, s = 1) {
  return `<g transform="translate(${x},${y}) rotate(${rot}) scale(${s})" stroke="${WI}" stroke-width="3.5" stroke-linejoin="round" fill="#fff">
    <rect x="-6" y="-12" width="12" height="24" rx="5" fill="#f1eef6"/>
    <ellipse cx="18" cy="0" rx="17" ry="15"/>
    <rect x="22" y="-15" width="22" height="10" rx="5"/>
    <rect x="26" y="-5" width="22" height="10" rx="5"/>
    <rect x="22" y="5" width="20" height="10" rx="5"/>
    <ellipse cx="14" cy="-15" rx="6" ry="9" transform="rotate(-30 14 -15)"/>
    <path d="M10,-4 L18,-2 M10,4 L18,4" stroke="#cfc6dc" stroke-width="2.5"/>
  </g>`;
}
function arm(from, ctrl, to) {
  const d = `M${from} Q${ctrl} ${to}`;
  return `<path d="${d}" stroke="${WI}" stroke-width="22" fill="none" stroke-linecap="round"/>
          <path d="${d}" stroke="${PINK}" stroke-width="14" fill="none" stroke-linecap="round"/>`;
}
const POSES = {
  wave:   { arms: [['118,236', '84,214', '74,176', -110], ['170,244', '220,250', '256,222', -30]] },
  hips:   { arms: [['116,250', '78,262', '100,290', 150], ['170,256', '214,262', '196,292', 30]] },
  ball:   { arms: [['118,236', '84,214', '74,176', -110], ['170,244', '210,272', '248,262', -35]], ball: [276, 238] },
  rider:  { arms: [['118,236', '84,214', '74,176', -110], ['170,244', '216,236', '244,232', 10]] },
  scared: { arms: [['120,232', '100,190', '128,160', -60], ['172,232', '262,214', '262,168', -110]] },
};

function eyes(kind) {
  const eye = (cx, cy, rx, ry) => {
    if (kind === 'happy') return `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#fff" stroke="${WI}" stroke-width="4"/>
      <path d="M${cx - rx * 0.6},${cy + 4} Q${cx},${cy - ry * 0.6} ${cx + rx * 0.6},${cy + 4}" stroke="#2a1a22" stroke-width="5" fill="none" stroke-linecap="round"/>`;
    const small = kind === 'scared';
    return `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#fff" stroke="${WI}" stroke-width="4"/>
      <circle cx="${cx + 4}" cy="${cy - 6}" r="${small ? 9 : 15}" fill="#bfe3f6" stroke="#7fb4d6" stroke-width="2"/>
      <circle cx="${cx + 5}" cy="${cy - 7}" r="${small ? 4 : 6.5}" fill="#1a1216"/>
      <circle cx="${cx + 1}" cy="${cy - 11}" r="3" fill="#fff"/>`;
  };
  return eye(170, 60, 25, 30) + eye(218, 66, 23, 28) +
    `<path d="M160,22 l4,-9 M172,20 l2,-10 M212,30 l3,-9 M223,32 l5,-8" stroke="#3a2230" stroke-width="4" stroke-linecap="round"/>`;
}
function mouth(kind) {
  if (kind === 'scared') return `<ellipse cx="226" cy="160" rx="13" ry="17" fill="#6a2858" stroke="${WI}" stroke-width="4"/>
    <rect x="219" y="144" width="7" height="9" rx="2" fill="#fff" stroke="${WI}" stroke-width="2.5"/><rect x="227" y="144" width="7" height="9" rx="2" fill="#fff" stroke="${WI}" stroke-width="2.5"/>
    <path d="M262,92 q8,14 0,20 q-8,-6 0,-20 Z" fill="#bfe8ff" stroke="#6aa6cc" stroke-width="2"/>`;
  if (kind === 'gulp') return `<path d="M176,146 Q230,250 296,144 Q236,166 176,146 Z" fill="#5c1f4c" stroke="${WI}" stroke-width="5"/>
    ${[190, 206, 222, 238, 254, 270].map((x, i) => `<path d="M${x},${150 + Math.abs(i - 2.5) * -1} l7,14 l7,-13 Z" fill="#fff" stroke="${WI}" stroke-width="2.5"/>`).join('')}
    <g transform="translate(0,0)">${sneaker(210, 184, 100, 1, 0.55)}${sneaker(244, 186, 80, -1, 0.55)}</g>`;
  if (kind === 'open') return `<path d="M180,140 Q230,250 296,138 Q236,160 180,140 Z" fill="#5c1f4c" stroke="${WI}" stroke-width="5"/>
    ${[192, 208, 224, 240, 256, 272].map(x => `<path d="M${x},146 l7,13 l7,-12 Z" fill="#fff" stroke="${WI}" stroke-width="2.5"/>`).join('')}
    <path d="M204,184 Q236,232 276,176 Q268,212 240,218 Q212,214 204,184 Z" fill="#ff7fa6" stroke="${WI}" stroke-width="4"/>
    <path d="M238,192 L240,212" stroke="#e0567f" stroke-width="3"/>`;
  return `<path d="M204,150 Q226,186 254,148 Q230,160 204,150 Z" fill="#6a2858" stroke="${WI}" stroke-width="4"/>
    <path d="M222,155 Q228,174 238,154" fill="#ff8fb4"/>
    <rect x="214" y="150" width="9" height="11" rx="2" fill="#fff" stroke="${WI}" stroke-width="2.5"/>
    <rect x="224" y="151" width="9" height="11" rx="2" fill="#fff" stroke="${WI}" stroke-width="2.5"/>`;
}
function accessory(kind) {
  if (kind === 'cap') return `<g stroke="${WI}" stroke-width="4" stroke-linejoin="round">
    <path d="M118,96 Q92,104 72,132 Q108,126 134,106 Z" fill="#6e6a2c"/>
    <path d="M120,98 C118,46 176,24 214,42 C228,50 232,62 230,70 C196,58 154,68 120,100 Z" fill="#8a8436"/>
    <path d="M150,48 Q170,40 196,44" stroke="#b5ae5a" stroke-width="3" fill="none"/>
    <circle cx="176" cy="38" r="6" fill="#6e6a2c"/></g>`;
  if (kind === 'hair') return `<path d="M150,62 L112,40 L140,46 L118,14 L152,40 L158,6 L172,42 L186,20 L180,54 Z" fill="#ffe14a" stroke="${WI}" stroke-width="4" stroke-linejoin="round"/>
    <path d="M128,30 L148,44 M160,20 L164,40" stroke="#f2b51c" stroke-width="3"/>`;
  if (kind === 'mohawk') return `<path d="M128,90 L104,66 L132,70 L118,40 L148,58 L146,24 L168,52 L178,22 L188,54 L156,70 Z" fill="#ff8a2a" stroke="${WI}" stroke-width="4" stroke-linejoin="round"/>`;
  return '';
}

function worm({ pose = 'wave', acc = 'none', mouth: mk = 'smile', eyes: ek = 'normal' } = {}) {
  const P = POSES[pose];
  // segment rings across the tube
  let rings = '';
  for (const t of [0.18, 0.4, 0.62, 0.84]) {
    const c = bez(...SEG1, t), c2 = bez(...SEG1, t + 0.01);
    let dx = c2[0] - c[0], dy = c2[1] - c[1]; const L = Math.hypot(dx, dy); dx /= L; dy /= L;
    const nx = -dy, ny = dx, r = 36;
    rings += `<path d="M${c[0] - nx * r},${c[1] - ny * r} Q${c[0] - dx * 9},${c[1] - dy * 9} ${c[0] + nx * r},${c[1] + ny * r}" stroke="${PINK_D}" stroke-width="3.5" fill="none" stroke-linecap="round"/>`;
  }
  const silhouette = (fill, stroke, sw) => `
    <path d="M150,402 Q236,412 270,372 Q280,356 266,358 Q240,388 160,376 Z" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>
    <ellipse cx="138" cy="382" rx="62" ry="28" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>
    <path d="${TUBE}" stroke="${stroke === 'none' ? fill : stroke}" stroke-width="${84 + (stroke === 'none' ? 0 : sw)}" fill="none" stroke-linecap="round"/>
    <ellipse cx="178" cy="106" rx="58" ry="54" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>
    <ellipse cx="228" cy="128" rx="36" ry="32" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
  const armsBack = P.arms.map(([a, c, b]) => arm(a, c, b)).join('');
  const gloves = P.arms.map(([, , b, rot]) => { const [x, y] = b.split(',').map(Number); return glove(x, y, rot); }).join('');
  const ball = P.ball ? `<g stroke="${WI}" stroke-width="4"><circle cx="${P.ball[0]}" cy="${P.ball[1]}" r="30" fill="#ffad2e"/>
      <path d="M${P.ball[0] - 22},${P.ball[1] - 8} Q${P.ball[0]},${P.ball[1] + 6} ${P.ball[0] + 24},${P.ball[1] - 10}" stroke="#e0731a" stroke-width="3" fill="none"/>
      <path d="M${P.ball[0] - 8},${P.ball[1] - 26} Q${P.ball[0] + 4},${P.ball[1]} ${P.ball[0] - 4},${P.ball[1] + 28}" stroke="#e0731a" stroke-width="3" fill="none"/>
      <ellipse cx="${P.ball[0] - 10}" cy="${P.ball[1] - 12}" rx="8" ry="5" fill="#ffe0a0" stroke="none"/></g>` : '';
  const stripes = pose === 'ball' ? `<path d="M196,394 Q206,384 204,372 M214,394 Q226,384 222,370 M232,390 Q244,380 240,368" stroke="#9b3d76" stroke-width="7" fill="none" stroke-linecap="round"/>` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="340" height="440" viewBox="0 0 340 440">${billyDefs}
  <defs><radialGradient id="wh" cx="40%" cy="30%" r="70%"><stop offset="0" stop-color="#fff0f7"/><stop offset="1" stop-color="${PINK}"/></radialGradient></defs>
  <g stroke-linejoin="round" stroke-linecap="round">
    ${armsBack}
    ${silhouette(WI, WI, 10)}
    ${silhouette(PINK, 'none', 0)}
    <path d="M128,372 C100,320 112,252 134,206" stroke="${PINK_D}" stroke-width="16" fill="none" opacity=".6"/>
    <path d="M156,360 C130,318 144,256 166,212" stroke="${PINK_L}" stroke-width="22" fill="none" opacity=".75"/>
    ${stripes}
    ${rings}
    <ellipse cx="176" cy="92" rx="40" ry="30" fill="url(#wh)"/>
    <ellipse cx="236" cy="118" rx="16" ry="12" fill="${PINK_L}" opacity=".8"/>
    ${accessory(acc)}
    ${eyes(mk === 'scared' ? 'scared' : ek)}
    ${mouth(mk)}
    ${ball}
    ${gloves}
  </g></svg>`;
}
module.exports = { worm };
