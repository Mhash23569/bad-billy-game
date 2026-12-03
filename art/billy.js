// Bad Billy — original vector art in the book's style (yellow bird, aviator cap + goggles,
// sleepy-mean eyes, long orange beak, red high-top sneakers).
const INK = '#4a2a18';
const defs = `
<defs>
  <radialGradient id="yb" cx="45%" cy="35%" r="70%"><stop offset="0" stop-color="#fff7a8"/><stop offset=".45" stop-color="#ffe43f"/><stop offset="1" stop-color="#f1ad17"/></radialGradient>
  <radialGradient id="yh" cx="40%" cy="40%" r="70%"><stop offset="0" stop-color="#fff59a"/><stop offset=".55" stop-color="#ffe23d"/><stop offset="1" stop-color="#eea918"/></radialGradient>
  <linearGradient id="yf" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff08a"/><stop offset="1" stop-color="#f7c524"/></linearGradient>
  <linearGradient id="yfb" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#f3c93a"/><stop offset="1" stop-color="#d9930f"/></linearGradient>
  <linearGradient id="bk" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffb347"/><stop offset=".6" stop-color="#ff8f1a"/><stop offset="1" stop-color="#e46a0c"/></linearGradient>
  <linearGradient id="cap" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a5693a"/><stop offset="1" stop-color="#6b3d1c"/></linearGradient>
  <radialGradient id="lens" cx="35%" cy="35%" r="70%"><stop offset="0" stop-color="#ffffff"/><stop offset=".35" stop-color="#c9eef8"/><stop offset="1" stop-color="#6fb7cf"/></radialGradient>
  <linearGradient id="brass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f3cf6a"/><stop offset="1" stop-color="#a9701c"/></linearGradient>
  <linearGradient id="shoe" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f2484f"/><stop offset="1" stop-color="#b5202b"/></linearGradient>
</defs>`;

// ---- pieces -------------------------------------------------------------
// sneaker drawn with ankle at (0,0), toe pointing +x, sole along y≈44
function sneaker(tx, ty, rot, flip = 1, s = 1) {
  return `<g transform="translate(${tx},${ty}) rotate(${rot}) scale(${flip * s},${s})" stroke="${INK}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
    <path d="M-16,-6 L18,-8 L22,12 Q52,14 66,26 Q74,32 72,40 L-20,40 Z" fill="url(#shoe)"/>
    <path d="M-22,36 L74,36 Q80,46 72,52 L-20,52 Q-28,46 -22,36 Z" fill="#fff"/>
    <path d="M-20,46 L74,46" stroke="#cfc8c8" stroke-width="3"/>
    <path d="M40,18 Q64,20 72,36 L44,36 Q40,28 40,18 Z" fill="#fff"/>
    <path d="M-12,-6 L-10,8 M2,-7 L4,8" stroke="#fff" stroke-width="3"/>
    <path d="M6,8 L30,14 M8,18 L30,22 M10,27 L30,29" stroke="#fff" stroke-width="3.5"/>
    <circle cx="-6" cy="20" r="6" fill="#fff" stroke-width="3"/>
  </g>`;
}
function goggle(cx, cy, r) {
  return `<g stroke="${INK}" stroke-width="4">
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#brass)"/>
    <circle cx="${cx}" cy="${cy}" r="${r * 0.68}" fill="url(#lens)"/>
    <ellipse cx="${cx - r * 0.25}" cy="${cy - r * 0.28}" rx="${r * 0.22}" ry="${r * 0.14}" fill="#fff" stroke="none" transform="rotate(-30 ${cx - r * 0.25} ${cy - r * 0.28})"/>
  </g>`;
}
// one long wing feather, base at (0,0) pointing along +x
function feather(len, wid, rot, fill = 'url(#yf)') {
  return `<g transform="rotate(${rot})"><path d="M0,0 Q${len * 0.45},${-wid} ${len},${-wid * 0.15} Q${len * 0.5},${wid * 0.9} 0,0 Z" fill="${fill}" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>
  <path d="M${len * 0.12},0 Q${len * 0.5},${-wid * 0.15} ${len * 0.92},${-wid * 0.12}" stroke="#e8a714" stroke-width="2.5" fill="none" stroke-linecap="round"/></g>`;
}
// a wing: shoulder at (0,0), arm to wrist, feather fan pointing towards angle `dir`
function wing(dir, back = false, scale = 1) {
  const f = back ? 'url(#yfb)' : 'url(#yf)';
  const wx = Math.cos(dir * Math.PI / 180) * 70, wy = Math.sin(dir * Math.PI / 180) * 70;
  let feathers = '';
  const lens = [150, 175, 185, 170, 140, 110];
  for (let i = 0; i < lens.length; i++) feathers += feather(lens[i], 30, dir - 40 + i * 16, f);
  return `<g transform="scale(${scale})">
    <path d="M0,0 L${wx},${wy}" stroke="${INK}" stroke-width="34" stroke-linecap="round"/>
    <path d="M0,0 L${wx},${wy}" stroke="${back ? '#e6b52a' : '#ffe23d'}" stroke-width="26" stroke-linecap="round"/>
    <g transform="translate(${wx},${wy})">${feathers}
      <circle r="20" fill="${back ? '#e6b52a' : '#ffe23d'}"/>
    </g></g>`;
}
function tailFeathers(x, y, dir) {
  let s = '';
  [[95, 18, -22], [110, 18, -4], [95, 17, 14], [70, 14, 30]].forEach(([l, w, a]) => s += feather(l, w, dir + a));
  return `<g transform="translate(${x},${y})">${s}</g>`;
}

// ---- side view (flying, facing right) -------------------------------------
// Wings are separate images so they can flap. Shoulder pivots documented in BILLY_META.
function billySide() {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="660" height="440" viewBox="0 0 660 440">${defs}
  <g stroke-linejoin="round" stroke-linecap="round">
    ${tailFeathers(190, 236, 180)}
    <!-- legs trailing back -->
    <path d="M270,290 Q230,330 168,348 M306,298 Q276,350 222,382" stroke="${INK}" stroke-width="16" fill="none"/>
    <path d="M270,290 Q230,330 168,348 M306,298 Q276,350 222,382" stroke="#f3c629" stroke-width="9" fill="none"/>
    ${sneaker(170, 350, 196, 1, 0.95)}
    ${sneaker(224, 384, 190, 1, 0.95)}
    <!-- body -->
    <ellipse cx="300" cy="222" rx="128" ry="88" transform="rotate(-12 300 222)" fill="url(#yb)" stroke="${INK}" stroke-width="5"/>
    <ellipse cx="332" cy="258" rx="82" ry="40" transform="rotate(-14 332 258)" fill="#fff6b0" opacity=".8"/>
    <path d="M300,292 l8,-14 l6,13 l8,-12 l5,12" fill="none" stroke="#e9ab1c" stroke-width="3"/>
    <!-- head -->
    <circle cx="420" cy="152" r="74" fill="url(#yh)" stroke="${INK}" stroke-width="5"/>
    <ellipse cx="380" cy="196" rx="44" ry="30" fill="#ffe23d"/>
    <path d="M352,214 l10,-10 l4,12 l9,-9" fill="none" stroke="#e9ab1c" stroke-width="3"/>
    <!-- crest -->
    <path d="M398,86 Q378,40 404,10 Q404,48 420,78 Z" fill="url(#yf)" stroke="${INK}" stroke-width="4"/>
    <path d="M384,92 Q350,62 360,26 Q372,62 400,86 Z" fill="url(#yf)" stroke="${INK}" stroke-width="4"/>
    <!-- aviator cap -->
    <path d="M346,156 C344,90 392,64 438,70 C482,76 500,108 496,140 C480,120 446,110 414,114 C386,118 364,134 356,160 Z" fill="url(#cap)" stroke="${INK}" stroke-width="5"/>
    <path d="M350,140 Q336,182 358,212 Q382,200 378,160 Z" fill="url(#cap)" stroke="${INK}" stroke-width="5"/>
    <path d="M362,176 Q368,196 362,206" stroke="#c48a55" stroke-width="3" fill="none"/>
    <path d="M370,92 Q420,80 470,88" stroke="#c48a55" stroke-width="3" fill="none" stroke-dasharray="6 7"/>
    <path d="M356,124 Q420,92 494,112" stroke="${INK}" stroke-width="14" fill="none"/>
    <path d="M356,124 Q420,92 494,112" stroke="#5a3418" stroke-width="8" fill="none"/>
    ${goggle(490, 112, 17)}
    ${goggle(452, 102, 23)}
    <!-- eye: sleepy & mean -->
    <ellipse cx="466" cy="154" rx="18" ry="16" fill="#fff" stroke="${INK}" stroke-width="4"/>
    <circle cx="472" cy="160" r="5.5" fill="#1d1410"/>
    <path d="M446,152 Q464,132 486,146 L486,156 Q466,146 446,158 Z" fill="#f4c12a" stroke="${INK}" stroke-width="4"/>
    <path d="M440,136 Q464,130 490,144" stroke="${INK}" stroke-width="6" fill="none"/>
    <!-- beak: long, pointing down-forward -->
    <path d="M468,168 C522,166 590,196 640,252 C584,222 524,206 470,200 Z" fill="url(#bk)" stroke="${INK}" stroke-width="5"/>
    <path d="M478,190 Q560,206 622,240" stroke="#c8580a" stroke-width="3" fill="none"/>
    <path d="M486,176 l6,2" stroke="${INK}" stroke-width="4"/>
    <path d="M500,172 Q560,180 600,210" stroke="#ffd08a" stroke-width="4" fill="none" opacity=".8"/>
  </g></svg>`;
}
function billyWing(back) {
  // shoulder at (330,300) in a 660x440 canvas, feathers fan up-left
  return `<svg xmlns="http://www.w3.org/2000/svg" width="440" height="400" viewBox="0 0 440 400">${defs}
  <g transform="translate(360,330)" stroke-linejoin="round">${wing(-150, back)}</g></svg>`;
}

// ---- front view close-up (wings raised, like the book) --------------------
function billyFront(open) {
  const beak = open
    ? `<path d="M276,262 Q306,262 330,260 C334,320 334,380 322,430 C306,380 296,320 276,262 Z" fill="#e86a10" stroke="${INK}" stroke-width="5"/>
       <path d="M282,276 C292,330 296,370 306,410 C280,370 262,320 272,280 Z" fill="#7a1d2a"/>
       <path d="M290,330 Q300,370 300,396 Q284,372 284,340 Z" fill="#ff7c9a"/>
       <path d="M270,250 Q300,262 326,252 C300,316 262,372 214,418 C240,360 252,304 270,250 Z" fill="url(#bk)" stroke="${INK}" stroke-width="5"/>
       <path d="M318,428 q4,22 -6,34" stroke="#9fd8f5" stroke-width="7" fill="none" stroke-linecap="round"/>`
    : `<path d="M270,250 Q300,264 332,252 C316,320 280,380 236,436 C258,370 264,310 270,250 Z" fill="url(#bk)" stroke="${INK}" stroke-width="5"/>
       <path d="M300,268 Q284,350 246,420" stroke="#c8580a" stroke-width="3" fill="none"/>
       <path d="M284,262 l4,6 M314,262 l-4,6" stroke="${INK}" stroke-width="4"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600" viewBox="0 0 600 600">${defs}
  <g stroke-linejoin="round" stroke-linecap="round">
    <!-- wings raised -->
    <g transform="translate(210,330)">${wing(-130, false)}</g>
    <g transform="translate(390,330)">${wing(-50, false)}</g>
    ${tailFeathers(340, 430, 20)}
    <!-- legs + sneakers -->
    <path d="M262,470 L250,520 M338,470 L350,520" stroke="${INK}" stroke-width="16"/>
    <path d="M262,470 L250,520 M338,470 L350,520" stroke="#f3c629" stroke-width="9"/>
    ${sneaker(258, 524, 0, -1, 0.95)}
    ${sneaker(342, 524, 0, 1, 0.95)}
    <!-- body -->
    <path d="M300,250 C392,250 420,350 400,420 C384,476 216,476 200,420 C180,350 208,250 300,250 Z" fill="url(#yb)" stroke="${INK}" stroke-width="5"/>
    <ellipse cx="300" cy="400" rx="70" ry="58" fill="#fff6b0" opacity=".85"/>
    <path d="M256,352 l8,-12 l6,12 l8,-12 l6,12 l8,-12 l6,12" stroke="#e9ab1c" stroke-width="3" fill="none"/>
    <!-- head -->
    <ellipse cx="300" cy="222" rx="96" ry="86" fill="url(#yh)" stroke="${INK}" stroke-width="5"/>
    <ellipse cx="300" cy="280" rx="70" ry="30" fill="#ffe23d"/>
    <!-- crest -->
    <path d="M292,128 Q272,72 300,40 Q304,84 316,124 Z" fill="url(#yf)" stroke="${INK}" stroke-width="4"/>
    <path d="M314,130 Q330,84 362,70 Q344,108 334,136 Z" fill="url(#yf)" stroke="${INK}" stroke-width="4"/>
    <!-- cap -->
    <path d="M206,214 C200,140 250,118 300,118 C350,118 400,140 394,214 C370,184 340,172 300,172 C260,172 230,184 206,214 Z" fill="url(#cap)" stroke="${INK}" stroke-width="5"/>
    <path d="M210,196 Q196,240 214,272 Q236,258 232,214 Z" fill="url(#cap)" stroke="${INK}" stroke-width="5"/>
    <path d="M390,196 Q404,240 386,272 Q364,258 368,214 Z" fill="url(#cap)" stroke="${INK}" stroke-width="5"/>
    <path d="M220,168 Q300,140 380,168" stroke="${INK}" stroke-width="14" fill="none"/>
    <path d="M220,168 Q300,140 380,168" stroke="#5a3418" stroke-width="8" fill="none"/>
    ${goggle(262, 158, 26)}
    ${goggle(338, 158, 26)}
    <path d="M286,158 Q300,150 314,158" stroke="${INK}" stroke-width="6" fill="none"/>
    <!-- eyes: sleepy & mean -->
    <ellipse cx="262" cy="232" rx="26" ry="22" fill="#fff" stroke="${INK}" stroke-width="4"/>
    <ellipse cx="338" cy="232" rx="26" ry="22" fill="#fff" stroke="${INK}" stroke-width="4"/>
    <circle cx="270" cy="240" r="7" fill="#1d1410"/><circle cx="330" cy="240" r="7" fill="#1d1410"/>
    <path d="M234,232 Q258,208 290,224 L290,236 Q262,224 234,240 Z" fill="#f4c12a" stroke="${INK}" stroke-width="4"/>
    <path d="M366,232 Q342,208 310,224 L310,236 Q338,224 366,240 Z" fill="#f4c12a" stroke="${INK}" stroke-width="4"/>
    <path d="M232,210 Q262,212 292,226 M368,210 Q338,212 308,226" stroke="${INK}" stroke-width="7" fill="none"/>
    ${beak}
  </g></svg>`;
}

module.exports = { billySide, billyWing, billyFront, INK, defs, sneaker };
