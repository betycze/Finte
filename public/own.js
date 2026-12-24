// Your own jacket: a pattern, two colours and a cut. Five letters say it all (x + one letter each), so it fits in the same place as the name of any other kit.
const OWN_COLOURS = [['Red', '#f23d27'], ['Orange', '#ff8a1f'], ['Yellow', '#ffc933'], ['Green', '#4fe0a0'], ['Blue', '#2d74ff'], ['Pink', '#ff74b8'], ['White', BONE], ['Black', DARK]];
const CUTS = ['One piece', 'Breeches', 'Sleeves', 'Half and half'];
const OWN_PATTERNS = [
  ['Plain', () => { }],
  ['Bands', (c, part, b) => { if (part === 'limb') for (let x = 2; x < 130; x += 20) box(c, b, x, -40, 9, 80); }],
  ['Checks', (c, part, b) => { const s = part === 'limb' ? 12 : 16; for (let i = -4; i < 12; i++) for (let j = -4; j < 10; j++) if (i + j & 1) box(c, b, i * s, j * s, s + .4, s + .4); }],
  ['Diamonds', (c, part, b) => { const w = part === 'limb' ? 15 : 16, h = part === 'limb' ? 14 : 25; for (let i = -3; i < 10; i += 2) for (let j = -4; j < 7; j++) if (j & 1) poly(c, b, [[i * w - w, j * h], [i * w, j * h - h], [i * w + w, j * h], [i * w, j * h + h]]); }],
  ['Chevrons', (c, part, b) => { if (part === 'limb') for (let x = -4; x < 130; x += 24) poly(c, b, [[x, -30], [x + 24, 0], [x, 30], [x + 11, 30], [x + 35, 0], [x + 11, -30]]); else for (let y = -40; y < 170; y += 36) poly(c, b, [[-40, y + 30], [1, y], [42, y + 30], [42, y + 47], [1, y + 17], [-40, y + 47]]); }],
  ['Dots', (c, part, b) => { const s = part === 'limb' ? 13 : 15; for (let i = -4; i < 12; i++) for (let j = -4; j < 12; j++) if (i + j & 1) disc(c, b, i * s + 2, j * s, s * .45); }],
  ['Sash', (c, part, b) => { if (part === 'limb') return box(c, b, 30, -40, 20, 80); c.save(); c.rotate(.62); box(c, b, -10, -60, 30, 240); c.restore(); }],
  ['Piping', (c, part, b) => part === 'limb' ? box(c, b, 38, -40, 13, 80) : box(c, b, -3, -60, 7, 220)],
];
const inkOf = x => x === DARK ? INK : x; // black is a shade lighter as cloth, or it would be lost on the dark piste
function ownKit(p, a, b, cut, versions = true) {
  const A = OWN_COLOURS[a][1], B = OWN_COLOURS[b][1], paint = OWN_PATTERNS[p][1], [suit, arms, legs, shin] = [A, cut === 2 ? B : A, cut === 1 || cut === 3 ? B : A, cut === 3 ? B : A];
  const code = 'x' + [p, a, b, cut].map(n => String.fromCharCode(97 + n)).join('');
  const k = { name: OWN_PATTERNS[p][0], look: code, own: [p, a, b, cut], suit, arms, legs, shin, shoe: b === 7 ? BONE : B, main: A === DARK ? B : A, more: [B, BONE, '#8a80a6'], thigh: p === 3,
    pat: (c, part) => paint(c, part, inkOf(c.fillStyle === shade(B) ? A : B)) }; // on cloth of the second colour the pattern takes the first
  if (versions) k.versions = [k, ownKit(p, b, a, cut, false), ownKit(p, 6, a === 6 ? b : a, cut, false), ownKit(p, 7, a === 7 ? b : a, cut, false), ownKit(p, 6, 7, 0, false), ownKit(p, 7, 6, 0, false), ownKit(0, 6, 7, 0, false), ownKit(0, 7, 6, 0, false)];
  return k;
}
const readOwn = code => /^x[a-h]{3}[a-d]$/.test(code || '') && code[2] !== code[3] ? [...code.slice(1)].map(x => x.charCodeAt(0) - 97) : null;
// Any kit by its name, also one a friend has made. Whatever is no kit gives undefined.
const kitOf = k => { if (Object.hasOwn(KITS, k || '')) return KITS[k]; const v = readOwn(k); return v ? KITS[k] = ownKit(...v) : undefined; };
