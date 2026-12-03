// PTOOEY! — all the cheeky lines. Picked with draw() so they don't repeat.
const P_WORDS = {
  launch: {
    wazza: ['WAAAAAAHHHH!', 'Tell Mum I was brave!', 'Wheee-ooo-ARGH!', 'Not the face! NOT THE FACE!', 'I can see me house from here!', 'This is NOT what I signed up for!'],
    bazza: ['BOWLING BALL, COMIN\' THROUGH!', 'Hold me schooner!', 'Righto, here comes the big fella!', 'Brace yerself, birdie!', 'Bazza SMASH!'],
    shazza: ['Catch, bird brain!', 'Yeah nah, YEAH!', 'Girl power, mate!', 'Hope ya like footy!', 'Fair dinkum, I\'m flyin\'!'],
  },
  power: {
    wazza: ['Wiggle wiggle!', 'Look ma, no legs!'],
    bazza: ['BOWLING BALL!', 'Gravity, do yer thing!', 'KABOOMBA!'],
    shazza: ['CATCH, BIRD BRAIN!', 'Head\'s up, Billy!', 'Kick to kick!'],
  },
  miss: [
    'Missed by a mile, ya noodle!', 'That all you got, spaghetti?', 'Ha! Ya couldn\'t hit a barn from inside it!',
    'Was that a worm or a wet noodle?', 'Ooh, so close. NOT!', 'Me nan throws better than that, and she\'s a pigeon!',
    'Try aimin\' with yer eyes open!', 'Swing and a miss, ya squiggle!', 'Ya throw like a sultana!',
    'Is that the best Wormsville\'s got?', 'Yeah nah. Nah. NAH.', 'Ya couldn\'t hit water if ya fell out of a boat!',
  ],
  hit: [
    'OOF!', 'Oi! Watch the goggles!', 'Me cap! Ya bent me cap!', 'Crikey, that smarted!', 'Hey! I just had that fixed!',
    'Strewth! Me tail feathers!', 'Rude!', 'Not the sneakers!',
  ],
  shield: ['I SEE YA!', 'Not today, wormy!', 'Frying pan, baby!', 'Ha! Saw that comin\' a mile off!', 'Ding! Brekkie\'s blocked!'],
  sneaky: ['SNEAKY!', 'Didn\'t see THAT one comin\'!', 'Ninja worm!', 'Sneaky as a dingo!'],
  out: [
    'Righto, I\'m off!', 'This is NOT over, worms!', 'I\'ll be back for brekkie!', 'Me tree! Me beautiful tree!',
    'I meant to do that!', 'Fine! I\'m goin\' to Maccas anyway!', 'Mummyyyyy!',
  ],
  gulp: ['Oh... bugger.', 'Is it dark in here or is it just me?', 'Note to self: look DOWN as well.', 'I\'ve made a terrible mistake.'],
  start: [
    'Come on then, worms! Give it yer best shot!', 'Brekkie\'s gonna deliver itself? Beauty!', 'Ha! Worms with a slingshot? Pull the other one!',
    'I\'ve got me telescope, I\'ve got me pan. Bring it!', 'Oi! Wormsville! Ya want a go, ya mug?', 'Fair warning: I\'m hungry AND bored.',
  ],
  win: [
    'Billy\'s outta here! Wormsville parties tonight!', 'Rule Number One: look up. Rule Number Two: DUCK!',
    'Too easy, Wormsville! Too easy!', 'Give that worm a sausage roll!', 'Ripper! Billy\'s gone bush!',
  ],
  lose: [
    'Billy\'s still up there, smug as a bug in a rug.', 'Outta worms! Billy\'s doing a little dance.', 'Billy wins this round. Tell Mum we tried.',
    'Billy reckons he\'s the king of the tree now.',
  ],
  dobber: ['OI BILLY! LOOK!', 'BILLY! THEY\'RE AIMIN\' AT YA!', 'Psst! Billy! Over there!', 'Dobber alert! I\'m tellin\'!'],
};
const P_LEVELS = [
  { name: 'Brekkie Nook', tip: 'Drag back on the big worm, aim, let go! PTOOEY!' },
  { name: 'Double Decker', tip: 'Bazza is HEAVY. Tap while he flies to slam him down!' },
  { name: 'Sneaker Box Stack', tip: 'Shazza kicks a footy when you tap. Aim for Billy!' },
  { name: 'High Perch', tip: 'Fire when Billy\'s telescope looks away for bonus points.' },
  { name: 'Acorn Avalanche', tip: 'Acorns tell on you if you take too long. Dobbers!' },
  { name: 'The Esky Wall', tip: 'Eskies are tough. Bring the big fella.' },
  { name: 'Fort Billy', tip: 'Knock him off ANY way you can. Even into the worm hole...' },
  { name: 'Sky Tower', tip: 'The tallest fort in Straya. Good luck, legend.' },
];
