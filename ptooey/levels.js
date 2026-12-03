'use strict';
/* PTOOEY! levels. World is 1600 x 900, ground top at y = 820.
   p(x, y, w, h)   wooden plank (centre x/y)
   box(x, y)       sneaker box 70x50
   esky(x, y)      esky 90x60
   acorn(x, y)     acorn r20 (dobber!)
   branch(x1, x2, top)  static gum-tree branch
   billy(x, top)   Billy standing on a surface whose top is at y = top
   Helpers below take the TOP of whatever they sit on, so stacks never overlap. */
const GY = 820;
const post = (x, top, h = 120) => ({ t: 'wood', x, y: top - h / 2, w: 20, h });
const beam = (x, top, w) => ({ t: 'wood', x, y: top - 10, w, h: 20 });
const box = (x, top) => ({ t: 'box', x, y: top - 25, w: 70, h: 50 });
const esky = (x, top) => ({ t: 'esky', x, y: top - 30, w: 90, h: 60 });
const acornAt = (x, top) => ({ t: 'acorn', x, y: top - 20, r: 20 });
const branch = (x1, x2, top) => ({ t: 'branch', x: (x1 + x2) / 2, y: top + 12, w: x2 - x1, h: 24 });
const billyAt = (x, top) => ({ t: 'billy', x, y: top - 85 });

const LEVELS = [
  { // 1 Brekkie Nook
    worms: 'WWW', look: [3.4, 2.4],
    parts: [post(1150, GY), post(1290, GY), beam(1220, GY - 120, 180), billyAt(1220, GY - 140), box(1040, GY)],
  },
  { // 2 Double Decker
    worms: 'WBW', look: [3.2, 2.4],
    parts: [post(1110, GY), post(1310, GY), beam(1210, GY - 120, 230),
      post(1150, 680, 100), post(1270, 680, 100), beam(1210, 580, 160), billyAt(1210, 560),
      esky(1000, GY), esky(1000, GY - 60)],
  },
  { // 3 Sneaker Box Stack
    worms: 'SWB', look: [3.0, 2.4],
    parts: [box(1110, GY), box(1182, GY), box(1254, GY), box(1326, GY),
      box(1146, 770), box(1218, 770), box(1290, 770),
      box(1182, 720), box(1254, 720), billyAt(1218, 670)],
  },
  { // 4 High Perch
    worms: 'WSB', look: [2.6, 2.6], tree: true,
    parts: [branch(1230, 1520, 540), post(1262, 540, 70), billyAt(1345, 540),
      esky(1080, GY), esky(1080, GY - 60), post(1180, GY)],
  },
  { // 5 Acorn Avalanche
    worms: 'WWS', look: [2.8, 2.4], tree: true,
    parts: [post(1150, GY), post(1290, GY), beam(1220, GY - 120, 200), billyAt(1220, GY - 140),
      acornAt(1140, GY - 140), acornAt(1300, GY - 140),
      branch(1170, 1520, 420), acornAt(1200, 420), acornAt(1245, 420), acornAt(1290, 420), acornAt(1335, 420),
      acornAt(1040, GY), acornAt(1085, GY)],
  },
  { // 6 The Esky Wall
    worms: 'BBW', look: [2.8, 2.6],
    parts: [esky(1060, GY), esky(1060, GY - 60), esky(1060, GY - 120), esky(1155, GY),
      post(1230, GY), post(1370, GY), beam(1300, GY - 120, 180), billyAt(1300, GY - 140)],
  },
  { // 7 Fort Billy
    worms: 'WSBW', look: [2.6, 2.6],
    parts: [post(1080, GY), post(1220, GY), post(1360, GY), beam(1220, GY - 120, 310),
      post(1095, 680, 190), post(1345, 680, 190), beam(1220, 490, 290),
      billyAt(1220, 680), acornAt(1220, 470), box(1000, GY)],
  },
  { // 8 Sky Tower
    worms: 'SBWB', look: [2.4, 2.6], tree: true,
    parts: [post(1120, GY), post(1320, GY), beam(1220, GY - 120, 230), box(1220, 680),
      post(1150, 680), post(1290, 680), beam(1220, 560, 180),
      post(1170, 540, 100), post(1270, 540, 100), beam(1220, 440, 140), billyAt(1220, 420),
      esky(1000, GY), esky(1000, GY - 60), esky(1000, GY - 120), acornAt(1080, GY)],
  },
];
