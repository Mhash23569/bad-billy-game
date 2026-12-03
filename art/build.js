// Renders the vector art to PNG sprites for the game:  node art/build.js [previewDir]
// Needs the 'sharp' package (npm i sharp) — set SHARP_PATH if it lives elsewhere.
const path = require('path'), fs = require('fs');
const sharp = require(process.env.SHARP_PATH || 'sharp');
const B = require('./billy.js');
const Wm = require('./worms.js');
const S = require('./scenery.js');
const OUT = path.join(__dirname, '..', 'assets');
const PREV = process.argv[2];

const sprites = {
  billy_side: [B.billySide(), 1.25],
  billy_wing: [B.billyWing(false), 1.25],
  billy_wing_back: [B.billyWing(true), 1.25],
  billy_front: [B.billyFront(false), 1.2],
  billy_front_open: [B.billyFront(true), 1.2],
  wazza: [Wm.worm({ pose: 'wave', acc: 'none' }), 1.2],
  wazza_rider: [Wm.worm({ pose: 'rider', acc: 'none' }), 1.2],
  wazza_scared: [Wm.worm({ pose: 'scared', acc: 'none', mouth: 'scared' }), 1.2],
  bazza: [Wm.worm({ pose: 'hips', acc: 'cap' }), 1.2],
  shazza: [Wm.worm({ pose: 'ball', acc: 'hair' }), 1.2],
  mohawk: [Wm.worm({ pose: 'wave', acc: 'mohawk' }), 1.0],
  giant: [Wm.worm({ pose: 'wave', acc: 'none', mouth: 'gulp', eyes: 'happy' }), 2.0],
  giant_open: [Wm.worm({ pose: 'wave', acc: 'none', mouth: 'open' }), 1.6],
  hotdog: [S.hotdog(), 1.0],
  island: [S.island(false), 1.3],
  island_small: [S.island(true), 0.8],
  tree: [S.tree(), 1.2],
  acorn: [S.acorn(), 1.0],
};

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  for (const [name, [svg, scale]] of Object.entries(sprites)) {
    fs.writeFileSync(path.join(__dirname, 'svg', name + '.svg'), svg);
    const png = await sharp(Buffer.from(svg), { density: 72 * scale }).png({ compressionLevel: 9 }).toBuffer();
    const trimmed = name.startsWith('billy_') || name === 'giant_open' ? png : await sharp(png).trim({ background: { r: 0, g: 0, b: 0, alpha: 0 }, threshold: 1 }).png().toBuffer();
    fs.writeFileSync(path.join(OUT, name + '.png'), trimmed);
    if (PREV) {
      const m = await sharp(trimmed).metadata();
      await sharp({ create: { width: m.width, height: m.height, channels: 4, background: '#8fb3e8' } })
        .composite([{ input: trimmed }]).png().toFile(path.join(PREV, name + '.png'));
    }
    console.log(name, 'ok');
  }
})().catch(e => { console.error(e); process.exit(1); });
