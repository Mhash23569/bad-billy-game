// Scenery & props: floating islands, the worms' oak tree, a hot dog, an acorn with eyes.
const INK = '#4a2a18';
const g = `<defs>
  <linearGradient id="grass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9be65a"/><stop offset="1" stop-color="#3f9f2c"/></linearGradient>
  <linearGradient id="rock" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b47a44"/><stop offset="1" stop-color="#5a3216"/></linearGradient>
  <linearGradient id="trunk" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#7a4a1e"/><stop offset=".45" stop-color="#d49a4a"/><stop offset="1" stop-color="#8a5422"/></linearGradient>
  <radialGradient id="leaf" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#8fe05c"/><stop offset="1" stop-color="#2f8a2a"/></radialGradient>
  <radialGradient id="glass" cx="35%" cy="35%" r="70%"><stop offset="0" stop-color="#d9f3ff"/><stop offset="1" stop-color="#4a87a8"/></radialGradient>
  <linearGradient id="nut" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffd25a"/><stop offset="1" stop-color="#c98a1c"/></linearGradient>
</defs>`;

// simple seeded random so the art is the same every build
let seed = 7; const R = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

function flower(x, y, s = 1) {
  let p = '';
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; p += `<ellipse cx="${x + Math.cos(a) * 15 * s}" cy="${y + Math.sin(a) * 15 * s}" rx="${9 * s}" ry="${9 * s}" fill="#ff7a52" stroke="${INK}" stroke-width="2.5"/>`; }
  return `<path d="M${x},${y + 14 * s} Q${x - 4},${y + 50 * s} ${x + 2},${y + 70 * s}" stroke="#2f7a24" stroke-width="5" fill="none"/>` + p +
    `<circle cx="${x}" cy="${y}" r="${12 * s}" fill="#ffd23a" stroke="${INK}" stroke-width="2.5"/>
     <circle cx="${x - 4 * s}" cy="${y - 3 * s}" r="${1.8 * s}" fill="${INK}"/><circle cx="${x + 4 * s}" cy="${y - 3 * s}" r="${1.8 * s}" fill="${INK}"/>
     <path d="M${x - 5 * s},${y + 3 * s} Q${x},${y + 8 * s} ${x + 5 * s},${y + 3 * s}" stroke="${INK}" stroke-width="2" fill="none"/>`;
}
function bush(x, y, s = 1) {
  let b = '';
  for (let i = 0; i < 9; i++) { const a = -Math.PI * (0.1 + 0.8 * i / 8); b += `<path d="M${x},${y} Q${x + Math.cos(a) * 30 * s},${y + Math.sin(a) * 50 * s} ${x + Math.cos(a) * 60 * s},${y + Math.sin(a) * 70 * s} Q${x + Math.cos(a) * 20 * s},${y + Math.sin(a) * 30 * s} ${x},${y}" fill="${i % 2 ? '#2f8a2a' : '#4fb535'}" stroke="${INK}" stroke-width="2.5"/>`; }
  return b;
}

function island(small) {
  seed = small ? 11 : 7;
  let fringe = '';
  for (let x = 24; x < 616; x += 16) {
    const y = 118 + Math.sin((x / 640) * Math.PI) * 18;
    fringe += `<path d="M${x - 9},${y} L${x + R() * 6 - 3},${y + 14 + R() * 14} L${x + 9},${y} Z" fill="#3f9f2c" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>`;
  }
  let blades = '';
  for (let i = 0; i < 40; i++) { const x = 40 + R() * 560, y = 70 + R() * 40; blades += `<path d="M${x},${y} q${R() * 6 - 3},-12 ${R() * 8 - 4},-18" stroke="#2f8a24" stroke-width="3" fill="none" stroke-linecap="round"/>`; }
  let roots = '';
  for (let i = 0; i < 6; i++) { const x = 140 + R() * 360; roots += `<path d="M${x},${230 + R() * 40} q${R() * 20 - 10},40 ${R() * 16 - 8},70" stroke="#4a2a12" stroke-width="3" fill="none" stroke-linecap="round"/>`; }
  const deco = small ? bush(460, 74, 0.7) : bush(470, 78) + flower(500, 22) + flower(540, 36, 0.85) + flower(452, 40, 0.8) +
    `<g stroke="${INK}" stroke-width="3"><ellipse cx="120" cy="74" rx="34" ry="12" fill="#8a5a2a"/><rect x="90" y="40" width="60" height="34" fill="#a5703a"/><ellipse cx="120" cy="40" rx="30" ry="10" fill="#d4a060"/><path d="M106,40 q14,6 28,0" stroke="#8a5a2a" fill="none"/></g>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="380" viewBox="0 0 640 380">${g}
  <g stroke-linejoin="round">
    ${roots}
    <path d="M30,118 Q70,200 170,250 Q250,330 320,360 Q392,322 470,250 Q566,196 612,118 Z" fill="url(#rock)" stroke="${INK}" stroke-width="5"/>
    <path d="M90,170 Q200,200 300,190 Q420,180 540,170 M160,232 Q260,262 380,250 Q440,240 480,236 M250,300 Q320,320 380,296" stroke="#4a2a12" stroke-width="3" fill="none" opacity=".55"/>
    <ellipse cx="230" cy="214" rx="20" ry="12" fill="#8c6a52" stroke="${INK}" stroke-width="3"/>
    <ellipse cx="400" cy="270" rx="14" ry="9" fill="#8c6a52" stroke="${INK}" stroke-width="3"/>
    ${fringe}
    <path d="M10,116 Q20,68 110,60 Q320,36 530,58 Q630,68 630,116 Q560,140 320,138 Q80,140 10,116 Z" fill="url(#grass)" stroke="${INK}" stroke-width="5"/>
    <path d="M60,84 Q320,52 590,82" stroke="#c8f59a" stroke-width="8" fill="none" opacity=".6" stroke-linecap="round"/>
    ${blades}
    ${deco}
  </g></svg>`;
}

function tree() {
  let canopy = '';
  seed = 3;
  const blobs = [[210, 150, 120], [110, 190, 85], [320, 190, 90], [160, 90, 80], [270, 80, 85], [70, 250, 55], [360, 250, 60], [210, 40, 60]];
  for (const [x, y, r] of blobs) canopy += `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#leaf)" stroke="${INK}" stroke-width="5"/>`;
  let leaves = '';
  for (let i = 0; i < 30; i++) { const x = 40 + R() * 340, y = 20 + R() * 260; leaves += `<path d="M${x},${y} q10,-12 20,0 q-10,12 -20,0 Z" fill="#a6ec6c" opacity=".7"/>`; }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="420" height="660" viewBox="0 0 420 660">${g}
  <g stroke-linejoin="round" stroke-linecap="round">
    <path d="M150,640 Q170,560 168,420 Q166,320 140,250 L290,250 Q252,330 252,420 Q250,560 280,640 Q330,650 370,660 L60,660 Q100,650 150,640 Z" fill="url(#trunk)" stroke="${INK}" stroke-width="5"/>
    <path d="M150,300 Q100,260 60,250 M270,300 Q320,262 360,250" stroke="${INK}" stroke-width="22"/>
    <path d="M150,300 Q100,260 60,250 M270,300 Q320,262 360,250" stroke="#b07a3a" stroke-width="14"/>
    <path d="M190,330 Q196,420 186,500 M236,350 Q230,440 240,540" stroke="#7a4a1e" stroke-width="4" fill="none"/>
    <circle cx="232" cy="410" r="26" fill="#6b4220" stroke="${INK}" stroke-width="5"/>
    <circle cx="232" cy="410" r="18" fill="url(#glass)" stroke="${INK}" stroke-width="3"/>
    <path d="M232,392 L232,428 M214,410 L250,410" stroke="#6b4220" stroke-width="3"/>
    <path d="M178,640 L178,580 Q178,540 212,540 Q246,540 246,580 L246,640 Z" fill="#4a9a9a" stroke="${INK}" stroke-width="5"/>
    <path d="M196,560 L196,640 M212,546 L212,640 M228,556 L228,640" stroke="#2f6a6a" stroke-width="3"/>
    <circle cx="236" cy="600" r="5" fill="#ffd23a" stroke="${INK}" stroke-width="2"/>
    ${canopy}${leaves}
  </g></svg>`;
}

function hotdog() {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="170" viewBox="0 0 320 170">
  <g stroke="${INK}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round">
    <path d="M20,90 Q30,150 160,150 Q290,150 300,90 Q260,120 160,120 Q60,120 20,90 Z" fill="#f2b766"/>
    <rect x="14" y="56" width="292" height="50" rx="25" fill="#e8594a"/>
    <path d="M40,66 Q240,60 290,70" stroke="#ff9a8a" stroke-width="6" fill="none"/>
    <path d="M34,82 l22,-12 l22,12 l22,-12 l22,12 l22,-12 l22,12 l22,-12 l22,12 l22,-12 l22,12 l22,-12" stroke="#ffd21f" stroke-width="9" fill="none"/>
    <path d="M24,80 Q30,30 160,32 Q290,30 296,80 Q250,62 160,62 Q70,62 24,80 Z" fill="#f6c578"/>
    <path d="M80,44 l4,2 M150,40 l4,2 M220,44 l4,2" stroke="#b07a30" stroke-width="4"/>
  </g></svg>`;
}

function acorn() {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="150" viewBox="0 0 120 150">${g}
  <g stroke="${INK}" stroke-width="4" stroke-linejoin="round">
    <path d="M18,60 Q14,128 60,144 Q106,128 102,60 Z" fill="url(#nut)"/>
    <path d="M10,62 Q12,22 60,20 Q108,22 110,62 Q60,74 10,62 Z" fill="#8a5a2a"/>
    <path d="M24,36 L40,64 M44,26 L58,66 M68,24 L80,66 M90,32 L100,60" stroke="#5a3a16" stroke-width="2.5"/>
    <path d="M60,20 Q62,4 74,2" stroke-width="6" fill="none"/>
    <ellipse cx="44" cy="92" rx="16" ry="18" fill="#fff"/><ellipse cx="76" cy="92" rx="16" ry="18" fill="#fff"/>
    <circle cx="48" cy="96" r="6" fill="#1d1410" stroke="none"/><circle cx="72" cy="96" r="6" fill="#1d1410" stroke="none"/>
    <path d="M28,80 Q44,72 60,82 Q76,72 92,80" fill="none" stroke-width="3"/>
  </g></svg>`;
}
module.exports = { island, tree, hotdog, acorn };
