// Maestro Baldo, the way into the game: four short lessons in the cellar under the hall and a match to three.
// The exchanges run on the real rules and the real animation of game.js. What he says, what he does and which moves you may pick is the list in STORY.
// Later the master in black who gives you the orders (orders.js) is the same man, which is why he puts on a black mask here.
const coach = (() => {
  // ---------- how he looks ----------
  const COAL = '#2b2733', LEATHER = '#3d3748', LAMP = '#d6caff', CONE = '#3a3160';
  const COLOURS_OF_HIM = { skin: '#eab38d', dark: '#cf8a66', light: '#f8d3b4', nose: '#e0966f', hair: '#e4dff0', strand: '#b3aac8' };
  const PRINTED = { skin: BONE, dark: '#cfc2f7', light: BONE, nose: '#cfc2f7', hair: BONE, strand: '#8a70e2' }; // while the screen is lilac after a hit
  // tip, tipl: the ends of the moustache. bl, br, ang: the eyebrows. look: the pupils. open, wink, shut: the eyes
  const PLAIN = { tip: 0, tipl: 0, bl: 0, br: 0, ang: 0, look: 6, open: 1, wink: 0 };
  const FACES = { calm: {}, lie: { bl: -10, br: -16, look: 9, wink: .35 }, cross: { bl: 14, br: 14, ang: .3, tip: 14, open: .8, mouth: 1 }, proud: { bl: -12, br: -12, tip: -14, tipl: -14, shut: 1, smile: 1 }, sly: { bl: 12, br: -22, look: 10, open: .75, smile: 1 } };

  // The head looking right and a little to us, y down, its centre at 0,0, about 290 tall. small: on a whole fencer, with thicker lines and fewer of them.
  function head(c, face, small, tint = COLOURS_OF_HIM) {
    const f = { ...PLAIN, ...face }, O = small ? 31 : 15, D = small ? 11 : 6.5;
    c.save(); c.lineJoin = c.lineCap = 'round';
    const shape = (p, col, o = O) => { c.beginPath(); p(); if (o) { c.lineWidth = o; c.strokeStyle = INK; c.stroke(); } c.fillStyle = col; c.fill(); };
    const line = (p, w = D, col = INK) => { c.beginPath(); p(); c.lineWidth = w; c.strokeStyle = col; c.stroke(); };
    shape(() => { c.moveTo(-58, -52); c.bezierCurveTo(-100, -84, -140, -52, -128, -26); c.bezierCurveTo(-158, -14, -156, 18, -136, 26); c.bezierCurveTo(-152, 48, -134, 76, -108, 70); c.bezierCurveTo(-96, 92, -60, 88, -50, 66); c.closePath(); }, tint.hair);
    const skull = () => { c.moveTo(-60, 112); c.bezierCurveTo(-92, 60, -112, 10, -108, -40); c.bezierCurveTo(-104, -120, -46, -152, 14, -150); c.bezierCurveTo(82, -148, 112, -98, 106, -34); c.bezierCurveTo(104, 0, 112, 40, 102, 84); c.bezierCurveTo(92, 130, 52, 146, 22, 144); c.bezierCurveTo(-14, 142, -44, 134, -60, 112); c.closePath(); };
    shape(skull, tint.skin); c.save(); c.beginPath(); skull(); c.clip();
    c.fillStyle = tint.dark; c.beginPath(); c.moveTo(-130, -90); c.bezierCurveTo(-92, -20, -84, 60, -20, 104); c.bezierCurveTo(10, 122, 60, 126, 112, 96); c.lineTo(112, 170); c.lineTo(-140, 170); c.fill();
    c.fillStyle = tint.light; c.beginPath(); c.ellipse(-14, -116, 32, 12, -.28, 0, 7); c.fill(); c.restore();
    shape(() => { c.moveTo(-104, -58); c.bezierCurveTo(-84, -66, -60, -52, -46, -34); c.lineTo(-38, 34); c.bezierCurveTo(-50, 64, -78, 70, -92, 54); c.bezierCurveTo(-112, 40, -106, 20, -112, 4); c.bezierCurveTo(-124, -14, -120, -42, -104, -58); c.closePath(); }, tint.hair, O * .72);
    shape(() => { c.moveTo(-50, -22); c.bezierCurveTo(-94, -46, -104, 6, -80, 26); c.bezierCurveTo(-76, 48, -52, 50, -46, 28); c.closePath(); }, tint.skin, O * .72);
    line(() => { c.moveTo(-60, -6); c.bezierCurveTo(-84, -14, -80, 14, -66, 18); });
    if (!small) for (const [y, a, b] of [[-88, 2, 84], [-68, 14, 88]]) line(() => { c.moveTo(a, y + 4); c.quadraticCurveTo((a + b) / 2, y - 7 + (f.bl + f.br) / 5, b, y + 3); }, 5, tint.dark);
    for (const [x, rx, wink] of [[20, 19, 0], [82, 14, f.wink]]) {
      const h = 15 * f.open * (1 - wink * .7);
      if (f.shut || h < 3) line(() => { c.moveTo(x - rx, -8); c.quadraticCurveTo(x, f.shut ? -24 : -4, x + rx, -8); }, D * 1.3);
      else { c.save(); shape(() => c.ellipse(x, -10, rx, h, 0, 0, 7), BONE, O * .6); c.clip(); c.fillStyle = INK; c.beginPath(); c.arc(x + f.look, -9, small ? 9 : 7.5, 0, 7); c.fill(); c.restore(); }
      if (!small) line(() => { c.moveTo(x - rx + 2, 17); c.quadraticCurveTo(x, 28, x + rx - 2, 16); }, 5, tint.dark);
    }
    if (f.mouth) shape(() => c.ellipse(56, 98, 20, 15, 0, 0, 7), '#6b2030', D * 2); else if (f.smile) line(() => { c.moveTo(26, 92); c.quadraticCurveTo(58, 120, 90, 90); }); else line(() => { c.moveTo(38, 101); c.quadraticCurveTo(58, 107, 78, 100); });
    shape(() => { c.moveTo(38, 122); c.quadraticCurveTo(58, 112, 78, 120); c.quadraticCurveTo(76, 152, 62, 172); c.quadraticCurveTo(44, 154, 38, 122); }, tint.hair, O * .72);
    const l = f.tipl, r = f.tip;
    shape(() => {
      c.moveTo(60, 56); c.bezierCurveTo(34, 40, 6, 58, -8, 72); c.bezierCurveTo(-26, 86, -44, 76 + l * .4, -46, 54 + l); c.bezierCurveTo(-68, 84 + l * .5, -46, 112, -10, 108); c.bezierCurveTo(26, 106, 50, 94, 60, 82);
      c.bezierCurveTo(74, 96, 98, 104, 120, 100 + r * .25); c.bezierCurveTo(150, 96 + r * .5, 160, 66 + r, 144, 44 + r); c.bezierCurveTo(142, 68 + r * .7, 126, 76 + r * .3, 112, 66); c.bezierCurveTo(98, 52, 76, 44, 60, 56); c.closePath();
    }, tint.hair, O * .85);
    if (!small) line(() => { c.moveTo(38, 72); c.quadraticCurveTo(12, 90, -14, 92); c.moveTo(82, 72); c.quadraticCurveTo(98, 86, 118, 86 + r * .2); }, 5, tint.strand);
    shape(() => { c.moveTo(50, -16); c.bezierCurveTo(62, -10, 60, 4, 74, 8); c.bezierCurveTo(104, 14, 124, 32, 116, 50); c.bezierCurveTo(110, 68, 84, 64, 76, 60); c.bezierCurveTo(62, 68, 42, 62, 44, 46); c.bezierCurveTo(46, 32, 52, 14, 50, -16); c.closePath(); }, tint.nose, D * 2);
    for (const [x, y, s, a, m] of [[14, -42 + f.bl, 1, -.06 + f.ang, 1], [86, -42 + f.br, .78, .1 - f.ang, -1]]) {
      c.save(); c.translate(x, y); c.rotate(a); c.scale(s * m, s);
      shape(() => { c.moveTo(34, 8); c.bezierCurveTo(30, -16, 4, -20, -14, -16); c.lineTo(-24, -24); c.lineTo(-28, -10); c.lineTo(-46, -8); c.lineTo(-36, 4); c.lineTo(-44, 16); c.bezierCurveTo(-20, 8, 8, 14, 34, 8); c.closePath(); }, tint.hair, O * .72); c.restore();
    }
    if (!small) line(() => { c.moveTo(-6, -84); c.lineTo(8, -26); }, 7, tint.nose); // an old scar
    c.restore();
  }
  function visor(c) { // the black mask, over the same head
    c.save(); c.lineJoin = 'round'; c.beginPath(); c.ellipse(4, 2, 136, 160, 0, 0, 7); c.lineWidth = 16; c.strokeStyle = INK; c.stroke(); c.fillStyle = COAL; c.fill(); c.clip();
    c.beginPath(); c.moveTo(-26, -170); c.bezierCurveTo(-52, -60, -46, 80, -8, 180); c.lineTo(180, 180); c.lineTo(180, -170); c.closePath(); c.fillStyle = BONE; c.fill();
    c.save(); c.clip(); c.strokeStyle = INK; c.lineWidth = 7; c.beginPath(); for (let i = -420; i < 420; i += 29) { c.moveTo(i, -180); c.lineTo(i + 180, 180); c.moveTo(i + 180, -180); c.lineTo(i, 180); } c.stroke(); c.restore(); c.lineWidth = 12; c.strokeStyle = INK; c.stroke(); c.restore();
  }
  function chest(c) {
    const shape = (p, col, w = 15) => { c.beginPath(); p(); c.closePath(); c.lineJoin = 'round'; c.lineWidth = w; c.strokeStyle = INK; c.stroke(); c.fillStyle = col; c.fill(); };
    shape(() => { c.moveTo(-70, 150); c.bezierCurveTo(-150, 186, -262, 190, -292, 270); c.bezierCurveTo(-322, 350, -330, 470, -336, 900); c.lineTo(330, 900); c.bezierCurveTo(326, 460, 314, 340, 280, 264); c.bezierCurveTo(250, 200, 150, 186, 84, 150); }, COAL);
    shape(() => { c.moveTo(-120, 196); c.bezierCurveTo(-60, 250, 110, 250, 150, 196); c.bezierCurveTo(170, 330, 196, 420, 190, 900); c.lineTo(-172, 900); c.bezierCurveTo(-172, 430, -146, 330, -120, 196); }, LEATHER, 11); // the leather a coach is hit on all day
    c.save(); c.setLineDash([16, 13]); c.lineWidth = 4; c.strokeStyle = '#6a6080'; c.beginPath(); c.moveTo(-104, 226); c.bezierCurveTo(-130, 340, -152, 440, -152, 900); c.moveTo(134, 226); c.bezierCurveTo(152, 340, 172, 440, 170, 900); c.stroke(); c.restore();
    c.beginPath(); c.arc(56, 300, 44, 0, 7); c.lineWidth = 11; c.strokeStyle = INK; c.stroke(); c.fillStyle = LILAC; c.fill(); c.beginPath(); c.arc(56, 300, 20, 0, 7); c.fillStyle = LEATHER; c.fill();
    shape(() => { c.moveTo(-66, 96); c.lineTo(-84, 176); c.bezierCurveTo(-30, 226, 76, 226, 108, 172); c.lineTo(84, 96); }, BONE);
  }
  // What he wears on the piste. Bare-headed in the lessons, masked in the match.
  const flipped = () => document.documentElement.classList.contains('flip');
  const MASKED = kit('Baldo', COAL, { main: '#8a80a6', arms: COAL, legs: COAL, shin: BONE, shoe: '#17141d', more: [], pat: (c, part) => { if (part === 'body') { c.fillStyle = shade(LILAC); c.fillRect(-3, -60, 5, 220); } } });
  const BARE = { ...MASKED, head: c => { c.save(); c.scale(.285, -.285); c.translate(0, -10); head(c, FACES[mood], true, flipped() ? PRINTED : undefined); c.restore(); } };
  const icon = () => picture('Baldo', 34, 40, c => { c.translate(18, 20); c.scale(-.112, .112); head(c, FACES.sly, true); });

  // ---------- the cellar, drawn in the space of the piste: y up, 0 is the floor ----------
  const LAMP_Y = 640, wall = new Path2D(), lit = new Path2D();
  for (let j = 0; j < 40; j++) for (let i = -16; i < 16; i++) {
    const x = i * 118 + j % 2 * 59, y = j * 39 + 5; if (((i * 7 + j * 5) % 4 + 4) % 4) wall.rect(x, y, 108, 30);
    if (((i * 5 + j * 3) % 5 + 5) % 5 === 0 && y < LAMP_Y - 80) { const half = 30 + (LAMP_Y - y - 30) * .72; if (x > -half && x + 108 < half) lit.rect(x, y, 108, 30); }
  }
  function cellar(c, flip) {
    c.fillStyle = flip ? '#b9a5ff' : '#17141d'; c.fillRect(-3000, 0, 6000, 4000); c.fillStyle = flip ? '#ab95f4' : '#211d2a'; c.fill(wall);
    c.fillStyle = flip ? '#cbbcff' : CONE; c.beginPath(); c.moveTo(-46, LAMP_Y); c.lineTo(46, LAMP_Y); c.lineTo(500, 0); c.lineTo(-500, 0); c.fill(); c.fillStyle = flip ? '#bfadff' : '#463a75'; c.fill(lit);
    const iron = flip ? '#8d76dd' : '#4b4560'; c.fillStyle = c.strokeStyle = iron; c.lineCap = 'round';
    c.lineWidth = 5; c.beginPath(); c.moveTo(0, LAMP_Y + 40); c.lineTo(0, 4000); c.stroke(); c.beginPath(); c.moveTo(-20, LAMP_Y + 42); c.lineTo(20, LAMP_Y + 42); c.lineTo(58, LAMP_Y); c.lineTo(-58, LAMP_Y); c.fill();
    c.fillStyle = LAMP; c.beginPath(); c.arc(0, LAMP_Y, 20, Math.PI, 0); c.fill(); c.fillStyle = iron;
    for (let i = 0; i < 4; i++) { const x = 610 + i * 50, y = 370; c.lineWidth = 7; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - 210 + i % 2 * 26); c.stroke(); c.beginPath(); c.moveTo(x - 19, y - 6); c.quadraticCurveTo(x, y - 36, x + 19, y - 6); c.quadraticCurveTo(x, y - 18, x - 19, y - 6); c.fill(); c.fillRect(x - 4, y - 6, 8, 34); }
    c.fillRect(580, 372, 210, 9);
    c.fillStyle = flip ? '#a08aec' : '#0b090e'; c.fillRect(-1700, 0, 960, 390); c.fillStyle = LAMP; c.fillRect(-1700, 136, 910, 254); // the door you came through
    for (let i = 0; i < 4; i++) { c.fillStyle = flip ? '#a08aec' : '#322c40'; c.fillRect(-1700, 102 - i * 34, 960 + i * 40, 34); c.fillStyle = flip ? '#8d76dd' : '#5b5470'; c.fillRect(-1700, 131 - i * 34, 960 + i * 40, 5); }
  }

  // ---------- the lessons ----------
  // say: his words. mood: his face. them: what he does, and you may pick from want. Without them it waits for a tap.
  // near: he is seen from close, 'face' or 'visor'. ok: what counts as done, else he says miss and it is played again.
  const beats = (r, p) => r.points[p] > 0 && !r.points[1 - p];
  const STORY = [
    { say: 'You’re late. Good. Let them think you’re slow.', mood: 'sly' },
    { say: 'Here’s the whole game. We both choose in secret. Then we both find out.' },
    { lesson: 'The Blade', say: 'I lunge, you parry. Even my cat gets this.', mood: 'cross', them: 'lunge', want: ['parry'] },
    { say: 'Now I wait with a parry. Fool me: feint.', mood: 'sly', them: 'parry', want: ['feint'] },
    { say: 'And this time I feint. Nothing behind it. Lunge!', mood: 'lie', them: 'feint', want: ['lunge'] },
    { say: 'Parry stops a lunge, a feint fools a parry, a lunge catches a feint. That’s most of it.', mood: 'proud' },
    { lesson: 'The Floor', say: 'I lunge again. This time, step back.', mood: 'cross', them: 'lunge', want: ['retreat'] },
    { say: 'I missed, so I can’t lunge now. Your feint is safe. Use it.', them: 'parry', want: ['feint'] },
    { say: 'Not bad. Here I come again. Step back.', mood: 'sly', them: 'feint', want: ['retreat'] },
    { say: 'Ha! That was a feint. You ran from nothing, and it cost you ground.', mood: 'proud' },
    { say: 'Nowhere left to run. Here a touch costs you two. And I lunge.', mood: 'cross', them: 'lunge', want: MOVES, ok: r => beats(r, 0), miss: 'No. I lunge, and you’re still in the corner. What stops a lunge?' },
    { say: 'A touch is one point. In the corner it’s two. If running were free, nobody would fight.' },
    { say: 'Now push me back. Feint, and I’ll run from it.', mood: 'sly', them: 'retreat', want: ['feint'] },
    { say: 'Now I’m the one in the corner. Lunge, and take your two.', mood: 'cross', them: 'feint', want: ['lunge'] },
    { lesson: 'The Face', say: 'Look at me, not at the buttons. My moustache twitches when I lie.', near: 'face', mood: 'lie', twitch: true },
    { say: 'It twitches: that’s a feint, so lunge. It doesn’t: I mean it, so parry. Three seconds.', near: 'face' },
    { near: 'face', timed: true, want: MOVES, reads: 3 },
    { lesson: 'The Visor', say: 'So you can read a face. Good for you.', near: 'visor', mood: 'proud' },
    { say: 'Out there, nobody shows you one. So watch what they repeat.', near: 'visor', masked: true },
    { say: 'First to three. When you hit me, I always answer the same way. Find it.', masked: true },
    { timed: true, want: MOVES, masked: true, bout: 3 },
    { say: 'You read me. Not bad.', mood: 'proud' },
    { say: 'Now go up there and make them believe.', mood: 'sly', end: true },
  ];
  const READ = ['One. Again.', 'Two. Once more.'], WRONG = ['Three seconds. A coat rack would have moved.', 'It twitched. That was a feint, so lunge.', 'It didn’t twitch. I meant that lunge, so parry.'], LOST = 'Mine. Look at the marked rounds: what do I do right after you hit me?', BLIND = 'Mine. You never saw my answer. Hit me once, then watch what I do next.';

  let at = 0, now = STORY[0], mood = 'calm', since = 0, wiped = 9, wipeCol = LILAC, face = { ...PLAIN }, aside = null, before = null, right = 0, them = null, tell = [], first = false, pane = { top: 0, bottom: 0 }, named = '';
  const bubble = $('bubble'), closeUp = () => !!now.near && phase !== 'reveal';
  const wipe = col => { if (!calm) { wiped = 0; wipeCol = col; sfx.whoosh(); } };

  function clean() { // back to guard, as at the start of a round
    document.documentElement.classList.remove('flip'); document.querySelectorAll('.lit').forEach(e => e.classList.remove('lit'));
    toGuard(); Object.assign(cam, { tx: ground, tz: 1, want: 1 }); scene = null; spark = null; burst = null; freeze = 0; slow = 1; slowLeft = 0; picks = [null, null]; say('', '');
  }
  // His voice, recorded: a file for each line, named after its first four words. Without the file there is still the bubble.
  const lines = () => [...STORY.flatMap(b => [b.say, b.miss]), ...READ, ...WRONG, LOST, BLIND].filter(Boolean), fileOf = words => words.toLowerCase().replace(/[^a-z ]/g, '').split(' ').slice(0, 4).join('-');
  // When each word starts in the recording, in seconds, so it can turn up in the bubble as he says it. 'I lunge, you parry' starts with a laugh and 'And this time' with a sigh.
  const HEARD = {
    'youre-late-good-let': [.01, .23, 1.21, 2.02, 2.25, 2.38, 2.79, 2.90], 'heres-the-whole-game': [.17, .55, .69, 1.06, 2.04, 2.14, 2.56, 2.95, 3.07, 4.17, 4.71, 4.81, 5.14, 5.54],
    'i-lunge-you-parry': [1.42, 1.69, 2.40, 2.69, 3.72, 3.98, 4.14, 4.60, 4.92], 'now-i-wait-with': [.02, .37, .61, .97, 1.21, 1.26, 2.27, 2.68, 3.23],
    'and-this-time-i': [1.02, 1.24, 1.52, 1.85, 2.02, 2.82, 3.31, 3.71, 4.17], 'parry-stops-a-lunge': [.01, 1.36, 1.90, 2.06, 2.97, 3.11, 3.58, 4.08, 4.14, 4.87, 5.03, 5.61, 6.04, 6.11, 7.07, 7.28, 7.60, 7.68],
    'i-lunge-again-this': [.01, .16, .68, 1.54, 1.85, 2.36, 2.88], 'i-missed-so-i': [.01, .14, .93, 1.10, 1.17, 1.55, 1.95, 2.64, 2.81, 3.21, 3.33, 4.12, 4.46],
    'not-bad-here-i': [.01, .37, 1.53, 1.72, 1.85, 2.09, 2.90, 3.33], 'ha-that-was-a': [.02, .83, 1.08, 1.25, 1.32, 2.23, 2.46, 2.75, 3.01, 3.58, 3.86, 4.02, 4.43, 4.58],
    'nowhere-left-to-run': [.01, .57, .81, .93, 1.84, 2.13, 2.19, 2.65, 3.05, 3.17, 4.04, 4.23, 4.35], 'no-i-lunge-and': [.01, 1.03, 1.22, 2.10, 2.28, 2.40, 2.79, 2.92, 2.98, 4.16, 4.36, 4.89, 4.97],
    'look-at-me-not': [.01, .39, .51, 1.02, 1.42, 1.62, 1.68, 2.73, 2.87, 3.62, 4.16, 4.32, 4.46], 'it-twitches-thats-a': [.01, .24, 1.25, 1.45, 1.51, 2.12, 2.33, 3.38, 3.61, 4.26, 4.50, 4.89, 5.23, 5.43, 6.46, 6.81],
    'one-again': [.02, 1.07], 'two-once-more': [.01, 1.04, 1.48],
    'it-twitched-that-was': [.01, .27, 1.34, 1.52, 1.66, 1.72, 2.37, 2.61], 'it-didnt-twitch-i': [.01, .18, .48, 1.58, 1.68, 1.93, 2.07, 2.94, 3.39],
    'three-seconds-a-coat': [.01, .30, 1.45, 1.50, 1.91, 2.25, 2.40, 2.55], 'so-you-can-read': [.01, .27, .46, .69, 1.06, 1.12, 2.33, 2.58, 2.77],
    'out-there-nobody-shows': [.00, .23, .94, 1.52, 1.90, 1.99, 2.83, 3.01, 3.42, 3.60, 3.71], 'first-to-three-when': [.01, .45, .58, 1.59, 1.78, 1.95, 2.21, 2.62, 3.01, 3.51, 3.86, 3.98, 4.49, 5.22, 5.67],
    'mine-look-at-the': [.01, .96, 1.30, 1.42, 1.47, 1.93, 3.02, 3.23, 3.42, 3.52, 3.83, 4.30, 4.62, 4.81, 5.04], 'mine-you-never-saw': [.02, 1.01, 1.35, 1.56, 1.92, 2.17, 3.01, 3.38, 3.48, 4.30, 4.54, 4.92, 5.11, 5.22, 5.44],
    'you-read-me-not': [.01, .38, .80, 1.50, 1.75], 'now-go-up-there': [.02, .35, .80, .98, 1.33, 1.70, 2.25, 2.46],
    'a-touch-is-one': [.01, .10, .74, .90, 1.24, 2.09, 2.21, 2.33, 2.83, 3.11, 3.98, 4.13, 4.61, 4.72, 5.60, 6.19, 6.39], 'now-push-me-back': [.01, .30, .52, .67, 1.42, 2.18, 2.32, 2.49, 2.83, 3.08],
    'now-im-the-one': [.01, .42, .73, .81, 1.07, 1.19, 1.27, 2.22, 2.91, 3.10, 3.39, 3.56],
  };
  const voice = {}, spans = bubble.firstElementChild.children; let speech = null, due = null, shown = 0; // due: the line that has not sounded yet. shown: how many of its words are in the bubble
  function learn(words) { const n = fileOf(words); voice[n] ??= fetch(`voice/baldo/${n}.mp3`).then(r => r.arrayBuffer()).then(b => new OfflineAudioContext(1, 1, 44100).decodeAudioData(b)).then(b => { voice[n] = b; }).catch(() => { voice[n] = null; }); }
  function show(n = spans.length) { while (shown < n) spans[shown++].className = 'on'; bubble.classList.toggle('mute', !shown); }
  function hush() { due = null; if (!speech) return; const { src, vol } = speech, t = ac.currentTime; speech = null; vol.gain.setTargetAtTime(0, t, .04); src.stop(t + .3); }
  function sound(dt) { // every frame
    if (!hears.sound || !hears.voice || phase === 'reveal') { hush(); show(); }
    if (due) {
      const n = fileOf(due), b = voice[n]; waited += dt;
      if (b instanceof AudioBuffer && audible()) { const src = ac.createBufferSource(), vol = ac.createGain(); src.buffer = b; src.connect(vol).connect(speaker('voice')); src.start(); speech = { src, vol, at: ac.currentTime, words: HEARD[n] }; due = null; waited = 0; }
      else if (!b || !audible() || waited > 1.2) { due = null; show(); } // no voice, so all of it at once. One that is still loading gets a moment
    } else if (speech && shown < spans.length) {
      const t = ac.currentTime - speech.at; waited += dt; if (!speech.words || !t && waited > 1) return show(); // the sound is stuck
      const now = t - (ac.outputLatency || 0) + .03, of = speech.words; show([...spans].filter((_, i) => of[Math.floor(i * of.length / spans.length)] < now).length); // a translation has another number of words, so they are spread over his
    }
  }
  let waited = 0;
  function speak(words) {
    hush(); shown = waited = 0; bubble.firstElementChild.innerHTML = tr(words || '').split(' ').map(w => `<i>${w}</i>`).join(' '); bubble.hidden = !words; placed = ''; bubble.style.width = '';
    if (words) { due = words; show(0); sound(0); }
  }
  function enter(i, words) {
    const was = closeUp() && now.near, wasMasked = now.masked; at = i; now = STORY[i]; mood = now.mood || 'calm'; since = 0; aside = null;
    if (now.lesson) { named = now.lesson; const n = STORY.slice(0, i + 1).filter(b => b.lesson).length; $('chapter').innerHTML = `<small>${tr('Lesson {n}', { n })}</small>${tr(named)}`; match = newMatch([0, 0], 99); right = 0; }
    if (now.bout) { match = newMatch([0, 0], now.bout); $('chapter').textContent = ''; } else if (now.end) $('chapter').textContent = '';
    if (now.lesson || now.bout || !!wasMasked !== !!now.masked) setLooks();
    before = structuredClone(match); document.body.dataset.tale = now.bout ? 'bout' : 'lesson'; document.body.classList.toggle('timed', !!now.timed);
    open(words ?? now.say, was);
  }
  function open(words, was) { // shows what he says and lets you pick, or waits for a tap
    const near = now.near || ''; document.body.classList.toggle('near', !!near);
    if (now.end) { clean(); setPhase('end'); idle = 0; go(0, 0, .5, 'salute'); go(1, 0, .5, 'salute'); hud(); measure(); $('hall').focus({ preventScroll: true }); }
    else if (now.want && !aside) newRound(); else { clean(); setPhase('talk'); hud(); measure(); }
    if (now.near === 'face') document.documentElement.classList.add('flip'); // dark letters on lilac
    if (near !== (was || '')) wipe(near === 'face' ? INK : LILAC);
    speak(words);
  }
  function talkFirst(words, m) { mood = m; since = 0; aside = words; open(words, now.near); } // a remark before the same thing is played again
  function next() { // a tap
    if (since < .35) return; if (shown < spans.length && !bubble.hidden) return show(); // the first tap is for those who read faster than he talks
    sfx.pick();
    if (aside) { aside = null; if (match.winner >= 0) match = newMatch([0, 0], now.bout); mood = now.mood || 'calm'; since = 0; open(now.say && now.miss, now.near); } else enter(at + 1);
  }
  function after(r) { // an exchange is over
    const good = beats(r, 0);
    if (now.reads) {
      const lied = r.moves[1] === 'feint'; match = newMatch([0, 0], 99); if (good) right++;
      if (right >= now.reads) return enter(at + 1);
      return talkFirst(good ? READ[right - 1] : WRONG[r.moves[0] === 'none' ? 0 : lied ? 1 : 2], good ? 'proud' : 'cross');
    }
    if (now.bout) {
      if (match.winner === 0) return enter(at + 1);
      if (match.winner === 1) return talkFirst(match.log.some((e, i) => i && match.log[i - 1].points[0]) ? LOST : BLIND, 'cross'); // the rounds stay on the screen until the tap
      return newRound();
    }
    if (now.ok && !now.ok(r)) { match = structuredClone(before); since = 0; return open(now.miss); }
    enter(at + 1);
  }
  function move() { // decided before you pick
    since = 0;
    if (now.reads) {
      const twice = tell.length > 1 && tell.at(-1) === tell.at(-2); them = !tell.length ? 'feint' : twice ? tell.at(-1) === 'feint' ? 'lunge' : 'feint' : Math.random() < .5 ? 'feint' : 'lunge'; tell.push(them); return them;
    }
    if (now.bout) {
      if (match.noLunge[0] || match.noLunge[1]) return botMove(0, match, 1, legal(match, 1));
      return situation(match.log, 1) === 'hit' ? 'lunge' : weighted({ parry: 4, feint: 4, lunge: 2, retreat: 1 }, legal(match, 1), Math.random);
    }
    return now.them;
  }

  // ---------- on the screen ----------
  // Two quick twitches, and once more in case you blinked. The eyebrows move every time, so only the moustache tells.
  const START = [.45, .7, 1.45, 1.7], jump = t => START.reduce((m, s) => Math.max(m, t > s && t < s + .2 ? Math.sin((t - s) / .2 * Math.PI) : 0), 0);
  function tick(dt) {
    if (!poster.on && document.body.dataset.lobby) delete document.body.dataset.lobby; // the question, once its box is cut and gone
    since += dt; wiped += dt; sound(dt); const lying = now.twitch && !aside || now.reads && phase === 'pick' && them === 'feint', want = { ...PLAIN, ...FACES[mood] }, k = 1 - Math.exp(-dt * 12);
    for (const n in PLAIN) face[n] += (want[n] - face[n]) * k;
    const t = now.reads ? since : since % 2.4, brow = now.near === 'face' && phase === 'pick' ? Math.max(0, Math.sin((t - .5) * 2.6)) * 12 : 0;
    seen = { ...face, shut: want.shut, smile: want.smile, mouth: want.mouth, br: face.br - brow, tip: face.tip + (lying ? calm ? -46 : -50 * jump(t) : 0) };
    if (!want.shut && clock % 3.7 < .11) seen.open = .05; // a blink
  }
  let seen = { ...PLAIN };
  function portraitOf(c) {
    const dark = now.near === 'visor', wide = W > H, h = pane.bottom, k = wide ? h / 400 : Math.min((h - 195) / 370, W / 350), x = W * (wide ? .63 : .5), y = wide ? h * .53 : h - 205 * k;
    c.fillStyle = dark ? CONE : LILAC; c.fillRect(0, 0, W, H); c.fillStyle = dark ? '#463a75' : '#a58ef2';
    for (let i = 0; i < 24; i++) { c.save(); c.translate(x, y); c.rotate(i * Math.PI / 12 + .06); c.beginPath(); c.moveTo(215 * k, -7 * k); c.lineTo(3000, -3); c.lineTo(3000, 3); c.lineTo(215 * k, 7 * k); c.fill(); c.restore(); }
    c.save(); c.beginPath(); c.rect(0, 0, W, h); c.clip(); c.translate(x, y + (calm ? 0 : Math.sin(clock * 1.9) * 1.5)); c.scale(-k, k); chest(c); head(c, seen);
    if (now.masked) { // he pulls it down with the hand we see behind it
      const d = calm ? 1 : inOut(clamp01((since - .15) / .6)), away = calm ? 1 : inOut(clamp01((since - .95) / .45)), dx = -40 * (1 - d), dy = -400 * (1 - d);
      c.save(); c.translate(dx, dy); c.rotate(-.4 * (1 - d)); visor(c); c.restore();
      if (away < 1) {
        const hx = -150 + dx - 60 * away, hy = -40 + dy + 620 * away, limb = (a, b, w, col) => { for (const [q, s] of [[w + 13, INK], [w, col]]) { c.lineCap = 'round'; c.lineWidth = q; c.strokeStyle = s; c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.stroke(); } };
        limb([-300, 480 + 300 * away], [hx - 80, hy + 130], 92, COAL); limb([hx - 76, hy + 112], [hx, hy], 66, BONE);
      }
    }
    if (seen.tip < -26 && !now.masked) { // the twitch, for those who look elsewhere
      c.strokeStyle = INK; c.lineWidth = 7; c.lineCap = 'round'; c.beginPath(); for (const a of [-.35, 0, .35]) { c.moveTo(176 + 26 * Math.cos(a), 22 + 26 * Math.sin(a)); c.lineTo(176 + 56 * Math.cos(a), 22 + 56 * Math.sin(a)); } c.stroke();
    }
    c.restore(); c.fillStyle = INK; c.fillRect(0, h, W, H); c.fillStyle = BONE; c.fillRect(0, h - 2, W, 3);
    return wide ? { x: x - 175 * k, y: y + 80 * k, side: true } : { x: x - 60 * k, y: y - 165 * k };
  }
  let placed = '';
  function place(spot) { // the bubble, with its tail to his mouth
    if (bubble.hidden || phase === 'reveal') return;
    if (!bubble.style.width) { const r = document.createRange(); r.selectNodeContents(bubble.firstElementChild); const w = r.getBoundingClientRect().width; if (w) bubble.style.width = Math.ceil(w) + 34 + 'px'; } // no wider than its lines
    const w = bubble.offsetWidth, h = bubble.offsetHeight, t = Math.max(8, spot.side ? spot.y - h * .75 : spot.y - h - 20), skip = $('quit').getBoundingClientRect(), edge = skip.width && t < skip.bottom ? skip.left - 8 : W - 16, l = spot.side ? Math.max(16, spot.x - w - 26) : Math.max(16, Math.min(edge - w, spot.x - w * .5));
    const css = `${Math.round(l)}px ${Math.round(t)}px ${Math.round(Math.max(24, Math.min(w - 24, spot.x - l)))}px`; if (css === placed) return; placed = css;
    bubble.style.left = Math.round(l) + 'px'; bubble.style.top = Math.round(t) + 'px'; bubble.style.setProperty('--tail', css.split(' ')[2]); bubble.classList.toggle('beside', !!spot.side);
  }
  function paint(c, z, ground0) { // over the arena, in pixels of the page
    if (closeUp()) place(portraitOf(c));
    else { const p = fencers[1].shown || fencers[1].pose, s = shoulderOf(p); place({ x: W / 2 + (worldX(1, p.x + s[0]) - cam.x) * z, y: ground0 - (s[1] + 84) * z }); }
    const u = wiped / .22; if (u < 1) { const l = Math.hypot(W, H); c.save(); c.translate(W / 2, H / 2); c.rotate(-.2); c.fillStyle = wipeCol; c.fillRect(-l, -l * .62 * (1 - u), l * 2, l * 1.24 * (1 - u)); c.restore(); }
  }

  // ---------- in and out ----------
  let met = false;
  const novice = () => !met && !recall('finte-tale', v => v, '') && !recall('finte-foe', v => v, '') && !recall('finte-wins', v => v, '');
  function ask() { // the first Play ever: lessons or straight to the opponents? Either answer is for good, the button on the poster stays
    if (turn.on) return; $('status').firstChild.textContent = tr('First time here?'); $('link').textContent = tr('Maestro Baldo can teach you'); turn.fold('ask');
  }
  function begin() {
    if (turn.on || net || team) return; wake(); lines().forEach(learn); first = novice(); met = true; keep('finte-tale', '1'); tell = []; right = 0; foe = 0; tale = self; wiped = 9; now = STORY[0];
    if (poster.on) { sfx.whoosh(); sfx.clash(); if (calm) poster.on = false; else document.body.classList.add('cut'); fencers.forEach(f => { if (f.shown) f.pose = f.shown; f.wob = 0; }); bits = []; }
    match = newMatch([0, 0], 99); $('chapter').textContent = ''; document.body.classList.add('tale'); enter(0); setLooks();
  }
  function stop() { if (!tale) return; tale = null; taught = true; keep('finte-corner', '1'); speak(''); $('chapter').textContent = ''; delete document.body.dataset.tale; document.body.classList.remove('tale', 'near', 'timed'); document.documentElement.classList.remove('flip'); }
  const self = { after, move, tick, paint, cellar, next, begin, stop,
    get timed() { return !!now.timed; }, get covers() { return closeUp(); }, get kit() { return now.masked ? MASKED : BARE; }, get bout() { return !!now.bout; },
    may: m => !now.want || now.want.includes(m), fit(v) { pane = { top: v.top, bottom: Math.round(v.bottom + (H < 480 ? 0 : 4)) }; placed = bubble.style.width = ''; } };
  if (novice()) learn(STORY[0].say); // he speaks right after the question
  const leave = pick => { stop(); turn.close(pick); };
  $('learn').onclick = begin; $('learn').firstElementChild.style.backgroundImage = icon();
  $('quit').onclick = () => { if (!turn.on && !poster.on) leave(first); };
  $('leave').addEventListener('click', stop, true);
  $('teach').onclick = $('retake').onclick = begin;
  $('straight').onclick = () => { if (turn.on) return; wake(); met = true; keep('finte-tale', '1'); turn.play(); };
  $('hall').onclick = () => { stop(); foe = 0; start(true); };
  return { ask, novice };
})();
