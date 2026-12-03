'use strict';
/* All the jokes live here. Edit freely — the game never repeats a line until the whole list is used up. */

const TIER_NAME = ['', 'Snag-sized', 'Wombat-sized', 'Road-train-sized', 'Harbour-Bridge-sized', 'ULURU-sized'];

// Wazza's fibs, one list per fib level (they get bigger and sillier)
const FIBS = [null,
  [ // 1 — snag-sized
    "He's as big as a snag at a sausage sizzle!",
    "He's longer than a cricket bat, I reckon!",
    "He's bigger than your nan's handbag!",
    "He's as long as a garden hose, mate!",
    "He's chunkier than a meat pie with sauce!",
    "He's as big as a footy, only wigglier!",
    "He's longer than a thong. The shoe kind!",
    "He's as big as a baguette with a moustache!",
    "He's longer than the queue at a sausage sizzle!",
    "He's the size of a fully grown possum!",
  ],
  [ // 2 — wombat-sized
    "He's chunkier than a wombat after Christmas lunch!",
    "He's as big as a roo on a trampoline!",
    "He's bigger than a ute full of pumpkins!",
    "He's the size of an esky full of prawns!",
    "He's heavier than a koala on a cake diet!",
    "He's as big as a surfboard with legs!",
    "He's longer than a crocodile's yawn!",
    "He's as big as your uncle's barbie!",
    "He's as round as a Christmas ham in a tutu!",
    "He's the size of a caravan's mum!",
  ],
  [ // 3 — road-train-sized
    "He's as long as a road train, mate!",
    "He's bigger than a croc in a bathtub!",
    "He's the size of a footy oval!",
    "He's longer than a five-day cricket match!",
    "He's as big as a house. With a granny flat!",
    "He's bigger than a whale wearing a jumper!",
    "He's as long as the drive to Perth!",
    "He's taller than a giraffe on stilts!",
    "He's as big as a school bus full of emus!",
    "He's the size of a shopping centre car park!",
  ],
  [ // 4 — Harbour-Bridge-sized
    "He's bigger than the Harbour Bridge!",
    "He's taller than the Big Banana!",
    "He's longer than a Melbourne tram!",
    "He's bigger than the Opera House, and he sings!",
    "He's taller than the Big Pineapple stacked twice!",
    "He's longer than the Great Ocean Road!",
    "He's as big as a cruise ship doing a bellyflop!",
    "He's bigger than the MCG on grand final day!",
    "He's as big as a mountain wearing a hat!",
    "He's taller than three skyscrapers in a trench coat!",
  ],
  [ // 5 — ULURU-sized
    "He's bigger than ULURU, mate!",
    "He's so big he's got his own postcode!",
    "He had the Great Barrier Reef for brekkie!",
    "He's so big he can see Tasmania from his couch!",
    "He's so big his shadow has its own weather!",
    "He's so big the moon goes round HIM!",
    "He's so big he wears Australia as a hat!",
    "He's bigger than the whole outback, and twice as dusty!",
    "He's so big his burps cause earthquakes!",
    "He's so big he needs two time zones!",
  ],
];
// fibs that are TOO SMALL (needle stopped left of the green)
const FIB_SMALL = [
  "He's... about as big as a jelly bean?",
  "He's tiny, but he's got a great personality!",
  "He's roughly the size of... a sultana?",
  "He's as big as a grain of rice. A BIG grain!",
  "He's about the length of a Tic Tac?",
  "He's tiny, but he does a lot of push-ups!",
  "He's the size of a crumb. A really confident crumb!",
  "He's about as big as a baby's sock?",
  "He's small... but he's got heaps of mates!",
  "He's as long as an ant's eyelash!",
];
// fibs that are TOO BIG (needle stopped right of the green)
const FIB_BIG = [
  "He's bigger than the MOON and three of its mates!",
  "He's bigger than Australia AND New Zealand!",
  "He's so big he's got his own weather!",
  "He's bigger than the universe and its cousin!",
  "He's so big the sun lives in his pocket!",
  "He's bigger than infinity plus one!",
  "He's so big that space is just his garage!",
  "He's bigger than every ocean stacked up!",
  "He's bigger than the galaxy, give or take a galaxy!",
  "He's so big, scientists think he's a planet!",
];

const BILLY_HUNGRY = [
  "Oi... you look a bit tasty, mate.",
  "My tummy's rumblin', worm. Talk fast.",
  "Remind me why I'm not eatin' you?",
  "This big worm real, or are ya tellin' porkies?",
  "Righto worm, convince me you're not lunch.",
  "I can hear my tummy. It's sayin' 'worm'.",
  "My belly's emptier than a fridge after a footy party.",
  "You're lookin' more like a snack every minute.",
  "Where's this big fella then? I'm STARVIN'.",
  "Hurry up or you're on the menu, mate.",
];
const BILLY_GOOD = [
  "Strewth! Keep flappin'!",
  "Crikey, I'm droolin' already!",
  "Righto, lead the way!",
  "Ooh, that's a feed and a half!",
  "Bewdy! Keep goin'!",
  "I'm gonna need a bigger beak!",
  "Ooh, napkins at the ready!",
  "Now we're talkin'!",
  "Lead on, little legend!",
  "My tummy just did a happy dance!",
];
const BILLY_PERFECT = [
  "FAIR DINKUM?! Best. Day. Ever!",
  "Shut the front door! Let's GO!",
  "Stone the crows! That's a FEED!",
  "Best news since sliced bread, mate!",
  "Ripper! I could hug ya. But I won't. Or eat ya.",
];
const BILLY_SMALL = [
  "Pfft. That's barely a snack.",
  "Lick... you'll do instead.",
  "Yeah nah, not worth the flap.",
  "That's not a worm, that's a crumb.",
  "Is that it? Pathetic.",
  "I've had bigger sneezes.",
  "You're makin' me hungrier, worm.",
  "Tiny worm? I'll just have YOU then.",
];
const BILLY_BIG = [
  "Ya pullin' my tail feathers?",
  "Yeah nah. That's bull dust.",
  "Pull the other wing, it's got bells on.",
  "Even I'm not that dumb, mate.",
  "Bigger than the moon? Get out.",
  "Righto, Pinocchio.",
  "You're full of it, ya little wriggler.",
  "And I'm the Queen of England, am I?",
];

const ENDINGS = [null,
  { name: 'THE SNAG', say: ['billy', "Mmm, a snag! Burp."], line: "The 'giant worm' was a snag in bread. Billy scoffed it, burped, and Wazza wriggled off home. Classic.", bonus: 100 },
  { name: 'BIG BAZZA', say: ['bazza', "G'day. I'm Bazza. I'm... medium."], line: "Wazza's big brother Bazza rocked up. He was... medium. Billy got so confused, both worms got away.", bonus: 250 },
  { name: 'THE BONK', say: ['shazza', "Catch this, bird brain!"], line: "Shazza wasn't big, but she had a cracking arm. BONK! Billy flew home with a lump on his noggin.", bonus: 500 },
  { name: 'WORMSVILLE', say: ['wazza', "Oi! Everyone! LOOK UP!"], line: "Wazza flew Billy straight home. Every worm in Wormsville looked up and yelled 'OI!' Billy legged it.", bonus: 900 },
  { name: 'GULP!', say: ['giant', "Gulp. Mmm. Birdy."], line: "The bigger worm was REAL. Really, REALLY real. GULP! Bad Billy became the snack. The End.", bonus: 1500 },
];
const GAMEOVER = { say: ['billy', "Gulp. Mmm. Worm on toast."], line: "Billy saw straight through ya. Wazza went down a treat. Fib better next time, mate!" };

const INTRO = [
  { scene: 'caught', text: "Bad Billy was back with a rumbly old tum,\nAnd he'd just caught a worm. Little Wazza. Oh, crumbs!\nBut Wazza the worm had a cheeky idea..." },
  { scene: 'flying', text: "\"Don't eat me!\" squeaked Wazza. \"I'm skinny and small!\nI know a worm BIGGER, the biggest of all!\"\nSo keep Billy fooled... or poor Wazza goes IN!" },
];

// ---- no-repeat picker: a shuffled "bag" per list, remembered between games ----
const BAG = (() => { try { return JSON.parse(localStorage.getItem('bbb_bag') || '{}'); } catch (e) { return {}; } })();
function draw(key, list) {
  let b = BAG[key];
  if (!Array.isArray(b) || !b.length || b.some(i => i >= list.length)) {
    b = list.map((_, i) => i);
    for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
    if (BAG[key + '_last'] != null && b.length > 1 && b[b.length - 1] === BAG[key + '_last']) b.unshift(b.pop());
  }
  const i = b.pop(); BAG[key] = b; BAG[key + '_last'] = i;
  try { localStorage.setItem('bbb_bag', JSON.stringify(BAG)); } catch (e) { }
  return list[i];
}
