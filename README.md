# Bad Billy the Bird — "Bigger Worm, Mate!"

A one-tap web game prototype. Wazza the worm is riding on Bad Billy's back and has to keep fibbing about a "bigger worm" so Billy doesn't eat him.

- **Play:** open `index.html` from any web host (works on phones, tablets and desktops).
- **Words/jokes:** `js/words.js`
- **Music, sound effects & voices:** `js/audio.js` (all generated in the browser, no sound files)
- **Game:** `js/game.js`
- **Art:** vector sources in `art/`, rebuilt to `assets/*.png` with `node art/build.js` (needs `npm i sharp`)
- **Local test server:** `node serve.js` → http://localhost:8123

## Game 2 — "PTOOEY! The Worms Strike Back" (`ptooey/`)

The worms get revenge: drag back on the giant worm, aim, and let go to spit worms at Bad Billy's fort until he falls out of his tree.

- **Worms:** Wazza (tap mid-air: wiggle boost), Bazza (heavy, tap: bowling-ball slam), Shazza (tap: kicks a footy).
- **Billy's telescope:** fire while he's looking away for a SNEAKY bonus. Fire while he's watching and he blocks with a frying pan. Acorns dob on you if you take too long.
- **Trick shot:** knock Billy into the worm hole for a GULP (3 stars).
- **Files:** `ptooey/levels.js` (8 levels), `ptooey/ptooey-words.js` (heckles), `ptooey/ptooey.js` (physics/rules), `ptooey/ptooey-draw.js` (art), `ptooey/ptooey-main.js` (screens/input).
- Physics by [Matter.js](https://brm.io/matter-js/) (MIT), loaded from the jsDelivr CDN.
