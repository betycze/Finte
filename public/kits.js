// What the fencers wear: six colours, each with its own pattern, and fourteen countries with the flag on the mask.
// Patterns are painted inside a clipped part of the body: 'limb' (x runs along it) or 'body' (y up, x forward). Flags are w by h, centred, y down.
const INK = '#121016', BONE = '#f4f3f8', LILAC = '#b9a5ff', KEY = '#262230';
const mixHex = (a, b, k) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
let shade = x => x; // drawFencer sets this, so the bench is dimmer than the fencers on the piste

const box = (c, col, x, y, w, h) => { c.fillStyle = shade(col); c.fillRect(x, y, w, h); };
const poly = (c, col, pts) => { c.fillStyle = shade(col); c.beginPath(); pts.forEach(q => c.lineTo(...q)); c.closePath(); c.fill(); };
const disc = (c, col, x, y, r) => { c.fillStyle = shade(col); c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
const star = (c, col, x, y, r) => poly(c, col, Array.from({ length: 10 }, (_, i) => { const a = i * Math.PI / 5 - Math.PI / 2, q = i % 2 ? r * .42 : r; return [x + q * Math.cos(a), y + q * Math.sin(a)]; }));
const upright = (...cs) => (c, w, h) => cs.forEach((q, i) => box(c, q, -w / 2 + i * w / cs.length, -h / 2, w / cs.length + .6, h));
const level = (...cs) => (c, w, h) => cs.forEach((q, i) => box(c, q, -w / 2, -h / 2 + i * h / cs.length, w, h / cs.length + .6));

const wheel = (c, x, y, r) => { // the wheel of the flag of India
  c.strokeStyle = shade('#22388f'); c.lineWidth = r * .2; c.beginPath(); c.arc(x, y, r * .9, 0, 7); c.stroke(); c.lineWidth = r * .09; c.beginPath();
  for (let i = 0; i < 12; i++) { const a = i * Math.PI / 12, u = r * .85 * Math.cos(a), v = r * .85 * Math.sin(a); c.moveTo(x - u, y - v); c.lineTo(x + u, y + v); } c.stroke(); disc(c, '#22388f', x, y, r * .2);
};

const FLAGS = {
  cz: (c, w, h) => { level(BONE, '#e0232e')(c, w, h); poly(c, '#1f4fa3', [[-w / 2, -h / 2], [0, 0], [-w / 2, h / 2]]); },
  sk: (c, w, h) => {
    level(BONE, '#1f55b0', '#e8202a')(c, w, h);
    const shield = (col, k) => poly(c, col, [[-.36, -.25], [-.02, -.25], [-.02, .06], [-.07, .19], [-.19, .29], [-.31, .19], [-.36, .06]].map(([x, y]) => [(-.19 + (x + .19) * k) * w, (.02 + (y - .02) * k) * h]));
    shield(BONE, 1.14); shield('#e8202a', 1); box(c, BONE, -w * .21, -h * .17, w * .04, h * .32); box(c, BONE, -w * .27, -h * .1, w * .16, h * .05); box(c, BONE, -w * .29, 0, w * .2, h * .05);
  },
  pl: level(BONE, '#e0243f'), hu: level('#d8323f', BONE, '#3f8657'), de: level('#332e3d', '#e3222c', '#ffcb1f'), ua: level('#1f63c4', '#ffd91f'),
  fr: upright('#2447b2', BONE, '#ec2f3c'), it: upright('#0f9a50', BONE, '#dc2f3c'),
  se: (c, w, h) => { box(c, '#1467ae', -w / 2, -h / 2, w, h); box(c, '#ffd01f', -w * .2, -h / 2, w * .13, h); box(c, '#ffd01f', -w / 2, -h * .09, w, h * .18); },
  us: (c, w, h) => {
    for (let i = 0; i < 13; i++) box(c, i % 2 ? BONE : '#c8233a', -w / 2, -h / 2 + i * h / 13, w, h / 13 + .6);
    box(c, '#2b3f7f', -w / 2, -h / 2, w * .44, h * 7 / 13);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) star(c, BONE, -w / 2 + w * (.08 + i * .14), -h / 2 + h * (.09 + j * .18), Math.min(w, h) * .065);
  },
  br: (c, w, h) => { box(c, '#12a04a', -w / 2, -h / 2, w, h); poly(c, '#ffdc1f', [[-w * .42, 0], [0, -h * .4], [w * .42, 0], [0, h * .4]]); disc(c, '#22388f', 0, 0, Math.min(w, h) * .21); },
  jp: (c, w, h) => { box(c, BONE, -w / 2, -h / 2, w, h); disc(c, '#c8102e', 0, 0, Math.min(w, h) * .3); },
  kr: (c, w, h) => { // drawn on a field of 72 by 48. A trigram: three bars, 1 is a whole one, 0 a broken one, from the outside in
    box(c, BONE, -w / 2, -h / 2, w, h); c.save(); const u = Math.min(w / 72, h / 48); c.scale(u, u);
    for (const [x, y, bars] of [[-1, -1, '111'], [1, -1, '010'], [-1, 1, '101'], [1, 1, '000']]) {
      c.save(); c.rotate(Math.atan2(y * 2, x * 3)); [...bars].forEach((b, i) => { const q = 25 - i * 4; if (+b) box(c, INK, q, -6, 2.2, 12); else { box(c, INK, q, -6, 2.2, 5.4); box(c, INK, q, .6, 2.2, 5.4); } }); c.restore();
    }
    c.rotate(Math.atan2(2, 3)); disc(c, '#d8263c', 0, 0, 12); c.fillStyle = shade('#1f52b0'); c.beginPath(); c.arc(0, 0, 12, 0, Math.PI); c.arc(-6, 0, 6, Math.PI, 0, true); c.arc(6, 0, 6, Math.PI, 0); c.fill(); c.restore();
  },
  in: (c, w, h) => { level('#ff8a1f', BONE, '#12904a')(c, w, h); wheel(c, 0, 0, Math.min(w, h) * .15); },
};

const PATTERNS = {
  bands: (c, part) => { if (part === 'limb') for (let x = 2; x < 130; x += 20) box(c, INK, x, -40, 9, 80); },
  checks: (c, part) => { const s = part === 'limb' ? 12 : 16; for (let i = -4; i < 12; i++) for (let j = -4; j < 10; j++) if (i + j & 1) box(c, INK, i * s, j * s, s + .4, s + .4); },
  diamonds: (c, part) => {
    const w = part === 'limb' ? 15 : 16, h = part === 'limb' ? 14 : 25; c.lineWidth = 2.5; c.strokeStyle = shade(INK);
    for (let i = -3; i < 10; i++) for (let j = -4; j < 7; j++) if (i + j & 1) { const x = i * w, y = j * h; if (i & 1) poly(c, BONE, [[x - w, y], [x, y - h], [x + w, y], [x, y + h]]); c.beginPath(); c.moveTo(x - w, y); c.lineTo(x, y - h); c.lineTo(x + w, y); c.stroke(); }
  },
  sash: (c, part) => { if (part === 'limb') return box(c, BONE, 30, -40, 20, 80); c.save(); c.rotate(.62); box(c, BONE, -10, -60, 30, 240); c.restore(); },
  piping: (c, part) => part === 'limb' ? box(c, INK, 38, -40, 13, 80) : box(c, INK, -3, -60, 7, 220),
};
const onBody = f => (c, part, k) => { if (part === 'body') f(c, k); };
// main: the colour of the score, the lamp and the marks. more: other colours for them when two kits share one.
const kit = (name, suit, o) => ({ name, suit, main: suit, legs: suit, shoe: BONE, more: [BONE], ...o });
const KITS = {
  red: kit('Red', '#f23d27'),
  green: kit('Green', '#4fe0a0', { legs: BONE, shoe: '#4fe0a0', pat: PATTERNS.bands }),
  yellow: kit('Yellow', '#ffc933', { pat: PATTERNS.checks }),
  blue: kit('Blue', '#2d74ff', { pat: PATTERNS.sash }),
  pink: kit('Pink', '#ff74b8', { pat: PATTERNS.diamonds, thigh: true }),
  white: kit('White', BONE, { shoe: '#8a80a6', pat: PATTERNS.piping, more: ['#8a80a6'] }),

  cz: kit('Czechia', '#e0232e', { flag: 'cz', arms: BONE, front: '#1f4fa3', shin: BONE, more: ['#2f6bd8', BONE], pat: (c, part) => { // the wedge of the flag, on every part of the kit
    if (part === 'limb') { box(c, BONE, -30, -40, 170, 80); poly(c, '#e0232e', [[8, -40], [58, 0], [8, 40], [28, 40], [78, 0], [28, -40]]); return poly(c, '#1f4fa3', [[-26, -56], [44, 0], [-26, 56]]); }
    box(c, BONE, -60, 52, 120, 120); poly(c, '#1f4fa3', [[-60, 162], [24, 52], [-60, -52]]);
  } }),
  sk: kit('Slovakia', '#1f55b0', { flag: 'sk', arms: '#1f55b0', legs: BONE, shin: '#e8202a', more: ['#e8202a', BONE], pat: onBody(c => { box(c, '#e8202a', -60, -60, 120, 84); box(c, BONE, -60, 24, 120, 14); box(c, BONE, -2, 48, 8, 62); box(c, BONE, -14, 88, 32, 8); box(c, BONE, -18, 70, 40, 8); }) }),
  pl: kit('Poland', '#e0243f', { flag: 'pl', arms: BONE, more: [BONE], pat: onBody(c => box(c, BONE, -60, 48, 120, 120)) }),
  hu: kit('Hungary', '#d8323f', { flag: 'hu', legs: BONE, shin: '#3f8657', more: ['#4aa868', BONE], pat: onBody(c => { box(c, BONE, -60, 24, 120, 50); box(c, '#3f8657', -60, -60, 120, 84); }) }),
  de: kit('Germany', '#ffcb1f', { flag: 'de', arms: '#3f394c', legs: '#3f394c', shin: '#e3222c', more: ['#e3222c', BONE], pat: onBody(c => { box(c, '#3f394c', -60, 78, 120, 100); box(c, '#e3222c', -60, 30, 120, 48); }) }),
  ua: kit('Ukraine', '#ffd91f', { flag: 'ua', arms: '#1f63c4', more: ['#2f7ae0', BONE], pat: onBody(c => { box(c, '#1f63c4', -60, 28, 120, 120); for (let i = -3; i < 4; i++) poly(c, '#1f63c4', [[i * 18 - 9, 29], [i * 18, 8], [i * 18 + 9, 29]]); }) }),
  fr: kit('France', '#2447b2', { flag: 'fr', legs: BONE, shin: '#ec2f3c', more: ['#ec2f3c', BONE], pat: onBody((c, k) => { c.scale(k.face || 1, 1); box(c, BONE, -12, -60, 22, 240); box(c, '#ec2f3c', 10, -60, 60, 240); }) }),
  it: kit('Italy', '#0f9a50', { flag: 'it', front: '#dc2f3c', legs: BONE, more: ['#dc2f3c', BONE], pat: onBody(c => { box(c, BONE, -60, -60, 120, 240); c.rotate(.5); box(c, '#0f9a50', -80, 20, 160, 24); box(c, '#dc2f3c', -80, -6, 160, 24); }) }),
  se: kit('Sweden', '#1467ae', { flag: 'se', more: ['#ffd01f', BONE], pat: (c, part) => { if (part === 'limb') return box(c, '#ffd01f', 34, -40, 15, 80); box(c, '#ffd01f', -16, -60, 17, 240); box(c, '#ffd01f', -60, 58, 120, 17); } }),
  us: kit('USA', '#2b3f7f', { flag: 'us', main: '#c8233a', arms: '#c8233a', shin: '#c8233a', more: ['#4a63b8', BONE], pat: (c, part) => {
    if (part === 'limb') for (let x = 6; x < 130; x += 18) box(c, BONE, x, -40, 9, 80);
    else for (let j = 0; j < 7; j++) for (let i = -1; i < 2; i++) star(c, BONE, i * 24 + (j % 2 ? 12 : 0), -18 + j * 23, 7);
  } }),
  br: kit('Brazil', '#12a04a', { flag: 'br', arms: '#ffdc1f', shin: '#ffdc1f', more: ['#ffdc1f', BONE], pat: onBody(c => { poly(c, '#ffdc1f', [[-34, 54], [1, 110], [36, 54], [1, -2]]); disc(c, '#22388f', 1, 54, 17); }) }),
  jp: kit('Japan', BONE, { flag: 'jp', shoe: '#c8102e', more: ['#c8102e', '#8a80a6'], pat: (c, part) => part === 'limb' ? box(c, '#c8102e', 40, -40, 12, 80) : disc(c, '#c8102e', 2, 66, 25) }),
  kr: kit('South Korea', '#1f52b0', { flag: 'kr', main: '#d8263c', arms: BONE, legs: BONE, shin: BONE, more: ['#2f6bd8', BONE], pat: (c, part) => { // the wave of the flag, and its bars on the sleeves and socks
    if (part === 'limb') { box(c, INK, 27, -40, 6, 80); box(c, INK, 37, -40, 6, 38); box(c, INK, 37, 2, 6, 38); return box(c, INK, 47, -40, 6, 80); }
    c.fillStyle = shade('#d8263c'); c.beginPath(); c.moveTo(-60, 160); c.lineTo(-60, 56); c.lineTo(-33, 56); c.bezierCurveTo(-24, 24, -6, 28, 0, 54); c.bezierCurveTo(6, 80, 24, 84, 33, 52); c.lineTo(60, 52); c.lineTo(60, 160); c.fill();
  } }),
  in: kit('India', '#ff8a1f', { flag: 'in', legs: BONE, shin: '#12904a', more: ['#22b060', BONE], pat: onBody(c => { box(c, BONE, -60, 34, 120, 54); box(c, '#12904a', -60, -60, 120, 94); wheel(c, 1, 61, 23); }) }),
};
const MYSTERY = kit('?', '#4a4458', { main: '#a9a3b8', shoe: '#6d6485', light: '#8a80a6' }); // an opponent not yet known

const SHADOW = kit('Friend', INK, { main: '#a9a3b8', arms: INK, legs: INK, shin: INK, shoe: INK, light: INK }); // somebody who has not come yet: only an outline on the poster

// The other versions of each kit, for a match where the first one looks too much like yours. The cut and the flag stay, the colours trade places.
// swap: which colour turns into which, in the kit and in its pattern. The rest is set by hand.
const DARK = '#4a4459';
const version = (k, swap, o, n) => {
  const turn = typeof swap === 'function' ? swap : x => swap[x] || x, v = { ...k, from: k, turn, look: n + 1 };
  for (const f of ['suit', 'arms', 'front', 'legs', 'shin', 'shoe']) if (k[f]) v[f] = turn(k[f]);
  v.main = v.suit === DARK ? k.suit === BONE ? '#8a80a6' : k.suit : v.suit; // the score and the lamp must shine
  v.pat = k.pat && ((c, part, q) => { const was = shade; shade = x => was(turn(x, part)); k.pat(c, part, q); shade = was; });
  return Object.assign(v, o);
};
for (const [id, list] of Object.entries({
  red: [[{ '#f23d27': BONE }, { arms: '#f23d27', shin: '#f23d27', shoe: '#f23d27' }], [{ '#f23d27': DARK }, { arms: '#f23d27', shin: '#f23d27' }]],
  green: [[{ '#4fe0a0': BONE, [INK]: '#22b877' }, { legs: '#22b877', shoe: INK }], [{ '#4fe0a0': DARK, [INK]: '#4fe0a0' }, { legs: DARK, shoe: '#4fe0a0' }]],
  yellow: [[{ '#ffc933': BONE }, { shoe: '#ffc933' }], [{ '#ffc933': DARK, [INK]: '#ffc933' }]],
  blue: [[{ '#2d74ff': BONE, [BONE]: '#2d74ff' }], [{ '#2d74ff': DARK, [BONE]: '#2d74ff' }, { shoe: BONE }]],
  pink: [[{ '#ff74b8': BONE, [INK]: '#ff4fa5' }, { shoe: '#ff4fa5' }], [{ '#ff74b8': DARK, [BONE]: '#ff74b8' }, { shoe: BONE }]],
  white: [[{ [BONE]: '#7d5cf0', [INK]: BONE }, { shoe: BONE }], [{ [BONE]: DARK, [INK]: BONE }, { shoe: BONE }]],
  cz: [[{}, { suit: BONE, arms: BONE, front: BONE, legs: BONE, shin: BONE, shoe: '#e0232e', main: BONE, more: ['#2f6bd8', '#e0232e'], pat: (c, part) => { // an away kit of its own: a big arrow on white, stripes on the sleeves and socks
    if (part === 'limb') { box(c, '#e0232e', 44, -40, 11, 80); return box(c, '#1f4fa3', 60, -40, 11, 80); }
    c.translate(-34, 50); for (const [col, x, w] of [['#e0232e', 64, 15], ['#1f4fa3', 38, 90]]) poly(c, col, [[x - 70, 84], [x, 0], [x - 70, -84], [x - 70 - w, -84], [x - w, 0], [x - 70 - w, 84]]);
  } }]],
  sk: [[{ '#1f55b0': BONE, [BONE]: '#1f55b0' }, { legs: BONE }]],
  pl: [[{ '#e0243f': BONE, [BONE]: '#e0243f' }, { arms: BONE, shin: '#e0243f' }]],
  hu: [[{ '#d8323f': BONE, [BONE]: '#d8323f' }, { legs: BONE }], [{ '#d8323f': '#2f9a55', '#3f8657': '#d8323f' }, { legs: '#2f9a55' }]],
  de: [[{ '#3f394c': BONE, '#ffcb1f': '#3f394c' }, { main: BONE }], [{ '#3f394c': '#ffcb1f', '#ffcb1f': '#3f394c' }, { main: '#ffcb1f', shin: '#3f394c' }]],
  ua: [[{ '#ffd91f': '#1f63c4', '#1f63c4': '#ffd91f' }, { arms: '#1f63c4', shin: '#ffd91f' }], [{ '#ffd91f': '#1f63c4', '#1f63c4': BONE }, { legs: BONE, shin: '#ffd91f', main: BONE }]],
  fr: [[{ '#2447b2': BONE, [BONE]: '#2447b2' }, { legs: BONE, shin: '#2447b2' }], [{ '#2447b2': '#ec2f3c', '#ec2f3c': '#2447b2' }, { legs: '#ec2f3c' }]],
  it: [[{}, { suit: BONE, arms: BONE, front: BONE, shin: '#0f9a50', main: BONE }], [{}, { suit: '#2f74e0', arms: '#2f74e0', front: '#2f74e0', legs: '#2f74e0', shin: BONE, main: '#2f74e0' }]],
  se: [[{ '#1467ae': '#ffd01f', '#ffd01f': '#1467ae' }]],
  us: [[(x, part) => x === '#2b3f7f' ? BONE : x === BONE && part ? part === 'limb' ? '#c8233a' : '#2b3f7f' : x, { arms: BONE, shin: BONE, shoe: '#2b3f7f' }], [{ '#2b3f7f': '#c8233a', '#c8233a': '#2b3f7f' }]],
  br: [[{ '#12a04a': '#ffdc1f', '#ffdc1f': '#12a04a' }, { arms: '#ffdc1f', shin: BONE }], [{ '#12a04a': '#2748b8', '#22388f': '#12a04a' }, { arms: '#2748b8' }]],
  jp: [[{ [BONE]: '#c8102e', '#c8102e': BONE }]],
  kr: [[{ '#d8263c': '#1f52b0', '#1f52b0': '#d8263c' }, { main: '#2f6bd8' }], [{ '#d8263c': BONE, [BONE]: '#1f52b0', [INK]: BONE }, { main: BONE }]],
  in: [[{ '#ff8a1f': BONE, [BONE]: '#ff8a1f' }, { legs: '#ff8a1f', shoe: BONE }], [{ '#ff8a1f': '#2a63d6', '#12904a': '#ff8a1f' }, { legs: '#2a63d6' }]],
})) KITS[id].versions = [KITS[id], ...list.map(([swap, o], n) => version(KITS[id], swap, o, n))];
const COLOURS = Object.keys(KITS).filter(k => !KITS[k].flag), COUNTRIES = Object.keys(KITS).filter(k => KITS[k].flag);

// ---------- two kits in one match must never be mistaken for each other ----------
const apart = (a, b) => { const v = [1, 3, 5].map(i => parseInt(a.slice(i, i + 2), 16) - parseInt(b.slice(i, i + 2), 16)); return Math.hypot(v[0] * .55, v[1] * .77, v[2] * .33) * 1.7; };
const partsOf = k => [k.suit, k.front || k.arms || k.suit, k.legs];
const fromAfar = k => k.own ? partsOf(k).map((x, i) => [2, 3, 5].includes(k.own[0]) && (i < 2 || k.thigh) ? mixHex(k.suit, OWN_COLOURS[k.own[2]][1], .45) : x)
  : k.thigh ? Array(3).fill(mixHex(k.suit, k.turn ? k.turn(BONE) : BONE, .5)) // diamonds cover the whole kit, half of it is the other colour
  : k.flag === 'it' ? [BONE, k.front, k.legs] : partsOf(k); // the stripes cover the body
const unlike = (a, b) => { const p = fromAfar(a), q = fromAfar(b); return p.reduce((n, x, i) => n + apart(x, q[i]), 0) / 3; };
// The kit b as seen by a: its first version when that differs enough, else the version that differs most. The mark takes another colour of the kit when it is too close to a's.
function against(a, b) {
  const seen = (b.versions || [b]).map(k => {
    const main = apart(a.main, k.main) >= 75 ? k.main : [k.suit, k.arms || k.suit, ...k.more].filter(x => x !== DARK && x !== '#3f394c').sort((x, y) => apart(a.main, y) - apart(a.main, x))[0];
    return { k: main === k.main ? k : { ...k, main }, far: Math.min(unlike(a, k) / 110, apart(a.main, main) / 75) };
  });
  return (seen[0].far >= 1 ? seen[0] : seen.reduce((x, y) => y.far > x.far ? y : x)).k;
}
const textOn = col => apart(col, INK) > 150 ? INK : BONE;

// Colours for drawFencer. dim: 0 on the piste, 1 on the bench.
function dress(k, face, dim = 0) {
  const t = dim ? x => x === INK ? x : mixHex(x, INK, dim * .45) : x => x;
  return { ...k, light: t(k.light || BONE), suit: t(k.suit), armB: t(k.arms || k.suit), armF: t(k.front || k.arms || k.suit), legs: t(k.legs), shin: t(k.shin || k.suit), shoe: t(k.shoe), blade: t(BONE), face, shade: t };
}

// The same kit at the moment of a hit, when the screen turns lilac: a print in ink, violet and bone, so the cut and the pattern stay and only the colours go.
// Of two strong colours the darker one turns to ink and the lighter one to violet, so the shades keep their order.
const VIOLET = '#6a4fd0';
const glow = x => { const [r, g, b] = [1, 3, 5].map(i => parseInt(x.slice(i, i + 2), 16)); return r * .3 + g * .59 + b * .11; };
const probe = document.createElement('canvas').getContext('2d');
function coloursOf(k) { // every colour a country kit shows, its pattern too
  if (k.seen) return k.seen;
  const all = new Set([k.suit, k.arms, k.front, k.legs, k.shin].filter(Boolean)), was = shade; shade = x => (all.add(x), x);
  for (const part of ['limb', 'body']) if (k.pat) { probe.save(); k.pat(probe, part, k); probe.restore(); }
  shade = was; return k.seen = [...all];
}
function inkPrint(k, face) {
  if (k.own) { const t = x => (x === INK ? DARK : x) === k.suit ? INK : BONE; return { ...dress(k, face), light: BONE, suit: INK, armB: t(k.arms), armF: t(k.arms), legs: t(k.legs), shin: t(k.shin), shoe: BONE, shade: t }; }
  const rgb = x => [1, 3, 5].map(i => parseInt(x.slice(i, i + 2), 16)), pale = x => glow(x) > 165, hue = x => { const v = rgb(x); return v.indexOf(Math.max(...v)); };
  let lead = [k.main, k.arms, k.shin, ...k.more].find(x => x && !pale(x)) || INK; // the colour that turns to ink
  if (k.flag) for (const x of coloursOf(k)) if (x !== INK && glow(x) < glow(lead) - 10) lead = x;
  const top = k.flag ? Math.max(...coloursOf(k).filter(x => !pale(x)).map(glow)) : 0, mid = top - glow(lead) > 60 ? (top + glow(lead)) / 2 : 0; // with a third strong colour, as on India, the middle one goes to the nearer end
  const t = k.suit === DARK ? x => x === DARK || x === INK ? INK : BONE : x => x === INK ? (k.flag || k.suit === BONE ? INK : LILAC) : x === BONE ? BONE : !k.flag && x === k.suit ? INK : pale(x) ? BONE : k.flag && hue(x) !== hue(lead) && glow(x) >= mid ? VIOLET : INK;
  return { ...dress(k, face), light: BONE, suit: t(k.suit), armB: t(k.arms || k.suit), armF: t(k.front || k.arms || k.suit), legs: t(k.legs), shin: t(k.shin || k.suit), shoe: t(k.shoe), shade: t };
}

// ---------- small pictures for buttons and lamps ----------
const pictures = {};
function picture(id, w, h, paint) {
  if (!pictures[id]) { const el = document.createElement('canvas'), c = el.getContext('2d'); el.width = w * 2; el.height = h * 2; c.scale(2, 2); shade = x => x; paint(c); pictures[id] = `url(${el.toDataURL()})`; }
  return pictures[id];
}
const swatch = (k, w, h) => picture([k.name, k.look, w, h], w, h, c => {
  c.translate(w / 2, h / 2); if (k === SHADOW) return box(c, k.main, -w, -h, w * 2, h * 2);
  if (k.flag) return FLAGS[k.flag](c, w, h);
  if (k.own) { box(c, k.suit, -w, -h, w * 2, h * 2); const b = k.own[0]; if (b === 1) { const q = inkOf(OWN_COLOURS[k.own[2]][1]); for (let i = -3; i < 3; i++) box(c, q, i * w / 5 + w / 20, -h, w / 11, h * 2); return; } if (b === 6) c.translate(w * .2, h * .35); c.scale(w / 70, -w / 70); return k.pat(c, 'body', k); }
  if (k.turn) { shade = k.turn; k = k.from; }
  box(c, k.suit, -w, -h, w * 2, h * 2); if (!k.pat) return;
  if (k.pat === PATTERNS.bands) for (let i = -3; i < 3; i++) box(c, INK, i * w / 5 + w / 20, -h, w / 11, h * 2);
  else if (k.pat === PATTERNS.sash) { c.rotate(.7); box(c, BONE, -w * .13, -h * 2, w * .26, h * 4); }
  else if (k.pat === PATTERNS.piping) box(c, INK, -w * .06, -h, w * .12, h * 2);
  else { c.scale(w / 70, w / 70); k.pat(c, 'body', k); }
});
const portrait = k => picture('face ' + k.name, 72, 82, c => { // mask and shoulder, looking left
  const z = .61; c.translate(36 + 26 * z, 34 + 338 * z); c.scale(-z, -z); drawFencer(c, { ...POSES.guard }, { ...dress(k, -1), gap: KEY });
});
