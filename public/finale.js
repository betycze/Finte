// What follows the last touch of the tournament: a film for the winner, one for the one who lost, and then the medals, which end in the podium of cup.js.
// Like in entrance.js every shot is a function of time, and the recorded sound keeps to the same times, see tools/finale.cjs. A tap or a key goes to the next of the films.
const finale = (() => {
  const NIGHT = '#08070a', DARK = '#17141e', HALL = '#2f2742', ease = k => inOut(clamp01(k)), part = (t, a, b) => clamp01((t - a) / (b - a)), mix = (a, b, k) => a + (b - a) * k, mixed = (a, b, k) => { const o = {}; for (const n in b) o[n] = typeof b[n] === 'number' ? mix(a[n] ?? 0, b[n], k) : b[n]; return o; };
  const el = $('film'), c = el.getContext('2d');
  // What Baldo says about the last touch: when each word sounds, and how long it all takes.
  const LINES = {
    believed: ['You believed him.', [.03, .24, .7], 1.25, 'you-believed-him'], // your parry, their feint
    doubted: ['He didn’t believe you.', [.05, .18, .54, .84], 1.4, 'he-didnt-believe-you'], // your feint, their lunge
    saw: ['He saw you coming.', [.03, .2, .46, .66], 1.4, 'he-saw-you-coming'], // your lunge, their parry
    traded: ['You were behind. Never trade when you’re behind.', [.03, .18, .32, 1.6, 1.95, 2.28, 2.45, 2.85], 3.5, 'you-were-behind-never'], // two lunges, and one touch was enough for them
    slept: ['Three seconds. A coat rack would have moved.', [.01, .3, 1.45, 1.5, 1.91, 2.25, 2.4, 2.55], 3.25, 'three-seconds-a-coat'],
  };
  const lineFor = ([mine, theirs]) => LINES[mine === 'none' ? 'slept' : mine === 'feint' ? 'doubted' : mine === 'lunge' ? theirs === 'lunge' ? 'traded' : 'saw' : 'believed'], SPEAKS = .75; // after the cut to him
  const PHOTO = 7.2; // when the medals turn into the podium

  let reel = [], show = null, t = 0, who = null, line = LINES.believed, spoken = false, end = null, S = 1, L = 0, R = 1280, U = -70, D = 650, bar = 70, tall = false;
  // The picture is 1280 by 580 with black above and below, the action round 640, 290. An upright phone sees 560 of the width and far more of the height.
  function frameIt() {
    tall = H > W; S = tall ? Math.min(W / 560, H / 900) : Math.min(H / 720, W / 1180);
    L = 640 - W / 2 / S; R = 640 + W / 2 / S; U = 290 - H / 2 / S; D = 290 + H / 2 / S; bar = tall ? (D - U) * .09 : (D - U - 580) / 2;
  }
  const cam = (x, y, z, turn = 0) => { c.translate(640, 290); c.rotate(turn); c.scale(z, z); c.translate(-x, -y); };
  const rect = (x, y, w, h, k) => { c.fillStyle = k; c.fillRect(x, y, w, h); }, all = k => rect(-3000, -3000, 7280, 6580, k), shape = (k, ...p) => { c.fillStyle = k; c.beginPath(); p.forEach(q => c.lineTo(...q)); c.closePath(); c.fill(); };
  const line2 = (k, w, ...p) => { c.strokeStyle = k; c.lineWidth = w; c.beginPath(); p.forEach(q => c.lineTo(...q)); c.stroke(); }, blob = (k, w, f) => { c.beginPath(); f(); c.lineJoin = 'round'; c.lineWidth = w; c.strokeStyle = INK; c.stroke(); c.fillStyle = k; c.fill(); };
  const NONE = { blade: 'rgba(0,0,0,0)' }; // empty hands
  const side = (kit, x, y, z, face, pose, { dim = 0, gap = NIGHT, col, pin } = {}) => { c.save(); c.translate(x, y); c.scale(z * face, -z); drawFencer(c, { ...pose, x: 0 }, { ...dress(kit, face, dim), gap, ...col }, pin); c.restore(); };

  function burst(x, y, r, edge) { blob(BONE, r * .15, () => { for (let i = 0; i < 20; i++) { const a = i * Math.PI / 10 + .1, q = r * (i % 2 ? .28 : [1, .65, .83][i % 3]); c.lineTo(x + q * Math.cos(a), y + q * Math.sin(a)); } c.closePath(); }); if (edge !== INK) { c.lineWidth = r * .05; c.strokeStyle = edge; c.stroke(); } }
  function crowd(y, z, cols, up = 0) { // up: how high the arms are
    cols.forEach((col, r) => {
      c.fillStyle = c.strokeStyle = col; c.lineCap = 'round'; c.lineWidth = 15 * z; const n = Math.ceil(1500 / 62 / z);
      for (let i = -n; i <= n; i++) {
        const j = Math.abs(i * i * 7 + i + r * 13), x = 640 + (i * 62 + j * 37 % 23 + r * 31) * z, q = (24 + j * 29 % 9) * z, h = y + (r * 62 - j * 53 % 34 - Math.abs(Math.sin(t * 7 + i * 1.3)) * 14 * Math.min(1, up)) * z;
        c.beginPath(); c.arc(x, h, q, 0, 7); c.fill(); c.beginPath(); c.ellipse(x, h + 92 * z, q * 1.9, 70 * z, 0, 0, 7); c.fill();
        if (up > .05 && (i + r) % 2 === 0) { c.beginPath(); for (const s of [-1, 1]) { c.moveTo(x + s * 24 * z, h + 60 * z); c.lineTo(x + s * (34 + j % 9) * z, h + (60 - (110 + j % 31) * up) * z); } c.stroke(); }
      }
      rect(-3000, y + (r * 62 + 120) * z, 7280, 3000, col); // no gap below them
    });
  }
  const lamps = lit => { rect(-3000, 36, 7280, 8, INK); for (let i = -12; i < 21; i++) { const x = 70 + i * 142; rect(x - 34, 44, 68, 16, INK); rect(x - 28, 60, 56, 9, lit > Math.abs(i - 4) / 6 ? BONE : '#3a3643'); } };
  // A limb between two circles, and a glove made of them.
  const capsule = (a, b, ra, rb, k, w = 9, kit) => {
    const q = Math.PI / 2, d = Math.atan2(b[1] - a[1], b[0] - a[0]); blob(k, w * 2, () => { c.arc(...a, ra, d + q, d - q); c.arc(...b, rb, d - q, d + q); c.closePath(); });
    if (kit?.pat) { c.save(); c.clip(); c.translate(...a); c.rotate(d); c.scale(ra / 20, ra / 20); shade = x => x; kit.pat(c, 'limb', kit); c.restore(); }
  };

  // ---------- medals ----------
  const METAL = [null, ['#ffc933', '#d9930f'], [BONE, '#bcb4d2'], ['#e08a4f', '#b05f2b']];
  function ribbon(g, a, b, w, e) { g.lineCap = 'butt'; for (const [d, k] of [[w + 2 * e, INK], [w, LILAC], [w * .3, INK]]) { g.lineWidth = d; g.strokeStyle = k; g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); } } // in the colours of Finte, so nobody takes it for an order
  function medal(g, x, y, r, n) { // y down. The guard of an epee from the front, with the place on it
    const m = METAL[n], e = Math.max(4, r * .1), big = r > 40, ring = (y, r, w, k) => { g.beginPath(); g.arc(0, y, r, 0, 7); g.lineWidth = w; g.strokeStyle = k; g.stroke(); };
    g.save(); g.translate(x, y); ring(-r * 1.12, r * .17, r * .12 + e * 1.4, INK); ring(-r * 1.12, r * .17, r * .12, m[0]); ring(0, r, 2 * e, INK);
    g.fillStyle = m[1]; g.fill(); g.save(); g.clip(); g.beginPath(); g.arc(-r * .1, -r * .1, r, 0, 7); g.fillStyle = m[0]; g.fill(); g.restore();
    if (big) { ring(0, r * .68, r * .045, m[1]); g.beginPath(); for (let i = 0; i < 24; i++) { const a = i * Math.PI / 12; g.moveTo(Math.cos(a) * r * .74, Math.sin(a) * r * .74); g.lineTo(Math.cos(a) * r * .9, Math.sin(a) * r * .9); } g.stroke(); }
    g.font = `400 ${r * (big ? 1.2 : 1.5)}px "Ehmcke Federfraktur"`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = INK; g.fillText(n, 0, r * (big ? .41 : .52)); g.restore();
  }

  // ---------- somebody from the front or from behind, standing ----------
  // hands: { -1: [elbow, hand, tip of the blade], 1: ... }, y up. holds: the hand with the mask and where the mask is from there: [hand, x, y, turn]. bare: no mask on; hair, and a face in the dark. medal: the place, drop: how far above the chest it still is.
  function facing(g, kit, x, y, z, { back = false, dim = 0, bare = false, holds, hands = {}, medal: won = 0, drop = 0, hair = 0, gap = NIGHT } = {}) {
    const col = { ...dress(kit, 1, dim), gap }; shade = col.shade; g.save(); g.translate(x, y); g.scale(z, -z);
    const edge = () => { g.lineWidth = 9; g.strokeStyle = gap; g.lineJoin = 'round'; g.stroke(); }, fill = k => { g.fillStyle = k; g.fill(); }, path = (k, p) => { g.beginPath(); p.forEach(q => q.length === 2 ? g.lineTo(...q) : q.length === 4 ? g.quadraticCurveTo(...q) : g.bezierCurveTo(...q)); g.closePath(); edge(); fill(k); };
    const limb = (a, ra, b, rb, k, pat) => { const d = Math.atan2(b[1] - a[1], b[0] - a[0]), q = Math.PI / 2; g.beginPath(); g.arc(...a, ra, d + q, d - q); g.arc(...b, rb, d - q, d + q); g.closePath(); edge(); fill(k); if (pat) { g.save(); g.clip(); g.translate(...a); g.rotate(d); pat(g, 'limb', col); g.restore(); } };
    const oval = (x, y, a, b, k, turn = 0) => { g.beginPath(); g.ellipse(x, y, a, b, turn, 0, 7); edge(); fill(k); };
    for (const s of [-1, 1]) { const knee = [s * 33, 100]; limb(knee, 17, [s * 40, 20], 12, col.shin, col.pat); limb([s * 19, 182], 28, knee, 20, col.legs, col.thigh && col.pat); oval(s * 44, 9, 20, 13, col.shoe); }
    const mask = (x, y, turn) => {
      g.save(); g.translate(x, y); g.rotate(turn); oval(0, 0, 33, 38, col.suit); if (col.flag) { g.save(); g.clip(); g.scale(1, -1); FLAGS[col.flag](g, 68, 78); g.restore(); }
      if (back) { g.lineWidth = 7; g.strokeStyle = gap; g.beginPath(); g.moveTo(-34, -6); g.quadraticCurveTo(0, -20, 34, -6); g.stroke(); }
      else { const front = () => { g.beginPath(); g.ellipse(0, -3, 25, 31, 0, 0, 7); }; front(); if (!col.flag) fill(col.light); g.save(); g.clip(); g.lineWidth = 2.6; g.strokeStyle = gap; g.beginPath(); for (let i = -90; i < 90; i += 9) { g.moveTo(i, -40); g.lineTo(i + 46, 40); g.moveTo(i + 46, -40); g.lineTo(i, 40); } g.stroke(); g.restore(); front(); g.lineWidth = 4; g.strokeStyle = gap; g.stroke(); }
      g.restore();
    };
    const arm = s => {
      if (!hands[s]) return; const [e, h, tip] = hands[s];
      if (tip) { g.lineCap = 'round'; for (const [w, k] of [[14, gap], [6, col.blade]]) { g.lineWidth = w; g.strokeStyle = k; g.beginPath(); g.moveTo(...h); g.lineTo(...tip); g.stroke(); } }
      if (holds?.[0] === s) mask(h[0] + holds[1], h[1] + holds[2], holds[3]);
      limb(e, 16, h, 12, s > 0 ? col.armF : col.armB, col.pat); limb([s * 44, 290], 23, e, 17, s > 0 ? col.armF : col.armB, col.pat); oval(...h, 14, 14, col.light);
      if (tip) { const a = Math.atan2(tip[1] - h[1], tip[0] - h[0]); oval(h[0] + 12 * Math.cos(a), h[1] + 12 * Math.sin(a), 10, 22, col.blade, a); }
    };
    if (back) for (const s of [-1, 1]) if (holds?.[0] !== s) arm(s);
    path(col.light, [[-18, 318], [18, 318], [22, 290], [-22, 290]]);
    path(col.suit, [[0, 146], [-40, 162, -37, 206], [-34, 246, -52, 284], [-52, 312, -20, 314], [20, 314], [52, 312, 52, 284], [34, 246, 37, 206], [40, 162, 0, 146]]);
    g.save(); g.clip(); if (col.pat) { g.save(); g.translate(0, 186); col.pat(g, 'body', col); g.restore(); } if (back) { g.lineWidth = 4; g.strokeStyle = gap; g.beginPath(); g.moveTo(0, 330); g.lineTo(0, 140); g.stroke(); } g.restore();
    if (bare) {
      g.save(); g.translate(0, 350); g.scale(hair % 2 ? -1 : 1, 1 + .05 * (hair >> 1)); const skin = back ? '#2b2535' : '#1b1722'; // everybody has other hair
      path(skin, [[-14, -46], [14, -46], [13, -20], [-13, -20]]); path(skin, [[-25, -4], [-27, -26, -12, -38, 0, -38], [12, -38, 27, -26, 25, -4], [26, 14], [-26, 14]]);
      path('#2b2535', [...back ? [[-27, -10], [-18, -24], [-10, -19], [-2, -28], [7, -20], [17, -25], [27, -10]] : [[-28, -2], [-20, 8], [-10, 14], [2, 6], [12, 13], [22, 6], [28, -2]], [35, 18, 30, 36, 14, 38], [8, 46], [0, 39], [-12, 43], [-32, 36, -35, 14, back ? -27 : -28, back ? -10 : -2]]); g.restore();
    } else mask(0, 348, 0);
    if (won) { g.save(); g.scale(1, -1); g.translate(0, -drop); for (const s of [-1, 1]) ribbon(g, [s * 22, -312], [0, -236], 13, 5); medal(g, 0, -216, 24, won); g.restore(); }
    if (!back) { arm(-1); arm(1); } else if (holds) arm(holds[0]);
    g.restore();
  }

  // ---------- the winner's film ----------
  const HIT = { ...POSES.hit, x: 0, look: -8, ax: 72, ay: 52, bl: 74 }, THRUST = { ...POSES.lunge, x: 0 };
  function touch(a, b, x, y, z, f, k, style, edge) { // a lunges from the side f (1: the left) and touches b at x, y. k: how deep, 0 to 1
    const h = handOf(THRUST), far = mix(200, 164, k) * z, ax = x - f * (far + h[0] * z), fy = y + (h[1] + 4) * z, victim = { ...HIT, lean: mix(-12, -20, k), hx: mix(-10, -17, k) }, g = chestOf(victim);
    side(b, x + f * (g[0] - 12) * z, y + (g[1] - 22) * z, z, -f, victim, style(b, -f)); return () => { burst(x, y, z * mix(52, 34, k), edge); side(a, ax, fy, z, f, THRUST, { ...style(a, f), pin: [(x - ax) * f / z, (fy - y) / z] }); };
  }
  function hit(a, b, f, u, bg, heads, style, edge) { // the picture nearly stands still
    const k = .55 * out(clamp01(u / .16)) + .45 * clamp01(u / 1.6), sh = Math.exp(-u * 9) * 14; all(bg); cam(640, 290, (tall ? .74 : 1) + u * .05, -f * (.045 + u * .012)); c.translate(Math.sin(u * 90) * sh, Math.cos(u * 77) * sh * .6);
    crowd(330, 1.9, [heads]); touch(a, b, 640 + f * 130, 268, 2.35, f, k, style, edge)();
  }
  const won1 = u => hit(who.me, who.foe, 1, u, LILAC, '#a792f2', (k, f) => ({ gap: LILAC, col: { ...inkPrint(k, f), blade: INK } }), INK);
  const REST = { ...POSES.salute, bl: -62, ay: -60, ax: 40, hy: 172 };
  const RINGS = [.2, .52, .72]; // the blade meets the floor
  function won2(u) { // the other one's epee falls and rings
    all(INK); cam(640, tall ? 330 : 290, (tall ? .57 : 1) + u * .03); crowd(130, 1.5, ['#1c1824']); rect(-3000, 385, 7280, 3000, '#2a2534'); rect(-3000, 380, 7280, 7, BONE);
    side(who.me, 300, 386, 2.05, 1, { ...POSES.guard, hy: 176, ff: 52, bf: -52, ax: 70, ay: -80, bl: -34 }, { dim: .55 }); side(who.foe, 1010, 386, 2.05, -1, { ...POSES.none, ax: 50, ay: -90, bl: -90, hy: 178 }, { dim: .55, col: NONE });
    const [a, b, e] = RINGS, hop = (u, a, b, h) => u > a && u < b ? 4 * h * (u - a) * (b - u) / (b - a) ** 2 : 0, up = u < a ? 430 * (1 - (u / a) ** 2) : hop(u, a, b, 74) + hop(u, b, e, 20), since = u - (u > e ? e : u > b ? b : a);
    const near = 1 - Math.min(1, up / 300); shape('#15121b', [mix(420, 250, near), 520], [mix(880, 1010, near), 556], [mix(900, 1030, near), 566], [mix(420, 250, near), 528]);
    c.save(); c.translate(905, 496 - up); c.rotate(Math.PI + .09 + up * .0011 * (u < a ? 1 : -1)); const buzz = u > a ? Math.sin(u * 95) * 9 * Math.exp(-(u - a) * 2.6) : 0; // the blade trembles
    blob(BONE, 16, () => { c.moveTo(0, -9); c.quadraticCurveTo(380, buzz * 2 - 6, 690, -3); c.lineTo(690, 3); c.quadraticCurveTo(380, buzz * 2 + 6, 0, 9); c.closePath(); }); blob(BONE, 12, () => c.arc(694, 0, 9, 0, 7));
    blob('#6d5fa3', 12, () => c.roundRect(-150, -15, 150, 30, 10)); blob(BONE, 12, () => c.arc(-160, 0, 21, 0, 7)); blob(BONE, 14, () => { c.moveTo(-34, -74); c.quadraticCurveTo(66, 0, -34, 74); c.quadraticCurveTo(-14, 0, -34, -74); c.closePath(); }); c.restore();
    if (u > a && since < .3) { const k = out(since / .3); c.lineCap = 'round'; for (let i = 0; i < 7; i++) { const a = Math.PI + .25 + i * .44, r = 34 + 50 * k; line2(LILAC, 7 * (1 - k) + 1, [213 + Math.cos(a) * r, 436 + Math.sin(a) * r], [213 + Math.cos(a) * (r + (i % 2 ? 22 : 40) * (1 - k * .5)), 436 + Math.sin(a) * (r + (i % 2 ? 22 : 40) * (1 - k * .5))]); } }
  }
  function won3(u) { // the mask comes off in front of a hall that holds its breath
    const k = ease(part(u, .25, 1.05)), put = (a, b) => [mix(a[0], b[0], k), mix(a[1], b[1], k)]; all(INK); cam(tall ? 545 : 640, 290, (tall ? .78 : 1) + u * .035); crowd(250, 1.25, ['#211c2c', '#1a1622']);
    facing(c, who.me, 600, 1072, 2.35, { back: true, bare: k > .04, holds: [-1, mix(34, -2, k), mix(-6, 34, k), mix(0, .28, k)], hands: { '-1': [put([-88, 322], [-112, 300]), put([-34, 354], [-122, 372])], 1: [[78, 236], [92, 184], [128, 20]] } });
  }
  const ROAR = .12; // the lights come on
  function won4(u) {
    const lit = u > ROAR, k = out(part(u, ROAR, ROAR + .45)), jump = lit ? Math.abs(Math.sin((u - ROAR) * 6)) * 10 * Math.exp(-(u - ROAR) * 1.5) : 0, put = (a, b) => [mix(a[0], b[0], k), mix(a[1], b[1], k) + jump * .4]; all(lit ? LILAC : INK); cam(640, mix(380, 290, k), (tall ? 1.25 : 1) * mix(1.7, 1.02, k) + u * .02);
    const up = 1.2 * k; lamps(lit ? 9 : -1); if (lit) for (const [y, z, col] of [[205, .72, '#a08aec'], [262, .95, '#8d76dd'], [335, 1.25, '#7560c8']]) crowd(y, z, [col], up); else crowd(335, 1.25, ['#1a1622']);
    rect(-3000, 470, 7280, 3000, INK); rect(-3000, 467, 7280, 5, BONE);
    facing(c, who.me, 640, 540 - jump, 1.06, { back: true, bare: true, gap: INK, holds: [-1, -4, 36, .3], hands: { '-1': [put([-112, 300], [-92, 338]), put([-122, 372], [-112, 400])], 1: [put([78, 236], [90, 340]), put([92, 184], [108, 402]), put([128, 20], [170, 590])] } });
  }
  const SALUTE = i => .2 + i * .3; // the far one first, the one from the final last
  function won5(u) {
    const x = mix(980, tall ? 330 : 600, ease(u / 1.9)); all(DARK); cam(x, 290, tall ? 1 : 1.04); crowd(215, 1.1, [HALL, '#251f34'], 1);
    [[1130, 1.35, who.beaten[3]], [985, 1.55, who.beaten[2]], [800, 1.8, who.beaten[1]], [565, 2.12, who.beaten[0]], [255, 2.55, who.foe]].forEach(([x, z, k], i) => side(k, x, 168 + 338 * z, z, 1, mixed(REST, { ...POSES.salute, hy: 172 }, ease(part(u, SALUTE(i), SALUTE(i) + .22))), { dim: .8 - i * .2 }));
  }

  // ---------- the film of the one who lost ----------
  const lost1 = u => hit(who.foe, who.me, -1, u, DARK, '#211d2b', () => ({}), INK);
  const DROP = .5; // the knee is down
  function lost2(u) {
    const k = ease(part(u, .1, DROP)) ** 1.5, sh = u > DROP ? Math.exp((DROP - u) * 12) * 7 : 0; all(INK); cam(tall ? 720 : 650, 290 + sh, (tall ? .54 : 1) + u * .025); crowd(190, 1.5, ['#1a1622']); rect(-3000, 505, 7280, 3000, '#2a2534'); rect(-3000, 501, 7280, 6, BONE);
    side(who.foe, 1105, 503, 2.35, -1, { ...POSES.none, hy: 180, ff: 46, bf: -46, ax: 46, ay: -96, bl: -62 }, { dim: 1.25 });
    side(who.me, 440, 512, 1.72, 1, { ...mixed(POSES.hit, { ...POSES.kneel, hy: 112 - 6 * sh / 7, lean: 27 + 2 * Math.sin(u * 5), look: 26, ax: 62, ay: -52, bl: -41 }, k), kb: k > .5 ? 1 : -1 });
  }
  const BARE = { shoulder: [600, 330], hand: [520, 392] };
  function lost3(u) { // through your own mask
    const near = ease(u / 1), z = mix(1.15, 1.95, near), walk = u < 1 ? Math.sin(u * 12) : 0, k = ease(part(u, .95, 1.35)), breath = Math.sin(u * 3.4) * 5; all(HALL); c.save(); cam(tall ? 660 : 640, 290 - breath, 1); crowd(250, 1.2, ['#251f34']);
    facing(c, who.foe, 690 + walk * 5, mix(560, 820, near) - Math.abs(walk) * 9, z, { gap: INK, hands: { 1: [[74, 236], [86, 184], [104, 20]], ...k > .04 ? {} : { '-1': [[-74, 236], [-84, 182]] } } });
    if (k > .04) { // the hand comes at you
      const s = mix(.45, 1, k); c.save(); c.translate(590, 255); c.scale(s, s); c.rotate(.5 * (1 - k)); c.translate(-600, -330); capsule(BARE.shoulder, BARE.hand, 50, 66, who.foe.arms || who.foe.suit, 8.5, who.foe);
      for (const [a, b] of [[[500, 468], [398, 498]], [[508, 494], [404, 540]], [[528, 514], [440, 574]], [[552, 520], [490, 590]]]) capsule(a, b, 27, 22, BONE, 7.5); capsule([560, 452], [634, 506], 28, 22, BONE, 7.5);
      const palm = () => c.ellipse(532, 446, 74, 66, .35, 0, 7); c.save(); c.beginPath(); c.rect(300, 200, 500, 230); c.clip(); blob(BONE, 15, palm); c.restore(); c.beginPath(); palm(); c.fillStyle = BONE; c.fill(); c.restore();
    }
    c.restore(); c.save(); c.translate(0, breath); c.strokeStyle = INK; c.lineWidth = 6; c.beginPath(); for (let i = -3000; i < 3600; i += 62) { c.moveTo(i, U - 40); c.lineTo(i + (D - U + 80) * .557, D + 40); c.moveTo(i + (D - U + 80) * .557, U - 40); c.lineTo(i, D + 40); } c.stroke();
    const rx = tall ? 330 : Math.max(690, (R - L) * .54), ry = tall ? (D - U) * .47 : 372; c.fillStyle = NIGHT; c.beginPath(); c.rect(L - 40, U - 40, R - L + 80, D - U + 80); c.moveTo(640 + rx, 290); c.ellipse(640, 290, rx, ry, 0, 0, 2 * Math.PI); c.fill('evenodd'); c.lineWidth = 26; c.strokeStyle = who.me.suit; c.beginPath(); c.ellipse(640, 290, rx + 12, ry + 12, 0, 0, 7); c.stroke(); c.restore();
  }
  const CLASP = .16;
  function lost4(u) {
    const d = 330 * (1 - part(u, 0, CLASP) ** 2), shut = ease(part(u, CLASP, CLASP + .1)), pull = ease(part(u, .45, 1)), me = who.me, foe = who.foe; all('#3b3258'); cam(640, 300, tall ? .82 : 1); crowd(260, 1.7, ['#322a4c']); c.translate(pull * 60, -pull * 70 + Math.sin(Math.max(0, u - CLASP) * 26) * 16 * Math.exp(-u * 5)); c.rotate(-pull * .1);
    c.save(); c.translate(d, -d * .45); capsule([1650, -130], [850, 250], 130, 92, foe.arms || foe.suit, 10, foe); capsule([870, 240], [760, 290], 96, 84, BONE); c.restore();
    c.save(); c.translate(-d, d * .45); capsule([-370, 685], [440, 345], 130, 92, me.front || me.arms || me.suit, 10, me); capsule([420, 354], [560, 300], 96, 86, BONE); c.restore();
    c.save(); c.translate(d, -d * .45); blob(BONE, 18, () => c.ellipse(655, 290, 120, 88, -.25, 0, 7)); for (let i = 0; i < 4; i++) capsule([700 - i * 8, 232 + i * 42], [mix(600, 556, shut) + i * 3, mix(240, 262, shut) + i * 42], 25, 22, BONE, 7); capsule([565, 226], [668, 196], 29, 24, BONE, 7); c.restore();
  }
  const COLD = { skin: '#15121b', dark: '#0e0c12', light: '#1e1a27', nose: '#1e1a27', hair: '#d9d2ea', strand: '#a79dc0' };
  function lost5(u) { // Baldo out of the dark. His moustache stays still, so it is true
    const open = u > SPEAKS + line[2] + .15 && u < SPEAKS + line[2] + .27 ? 0 : ease(part(u, .12, .4)), [x, y, z] = tall ? [610, 130, 1.45] : [330, 285, 1.5]; all(NIGHT); c.save(); c.globalAlpha = ease(part(u, .05, .6)); c.translate(x, y + u * 4); c.scale(z, z); coach.head(c, { bl: 4, br: -4, look: 7, open: .85 * open }, false, COLD); c.restore();
    const words = line[0].split(' '), rows = [[]]; const size = tall ? 78 : 104, room = tall ? 490 : 660; c.font = `400 ${size}px "Ehmcke Federfraktur"`; c.textBaseline = 'alphabetic'; c.textAlign = 'left';
    words.forEach((w, i) => { const row = rows.at(-1); if (row.length && (c.measureText([...row, [w]].map(q => q[0]).join(' ')).width > room || /\.$/.test(words[i - 1]))) rows.push([[w, i]]); else row.push([w, i]); });
    const mid = tall ? 575 : 325, cx = tall ? 640 : 890, gap = size * 1.05; rows.forEach((row, r) => { let x = cx - c.measureText(row.map(q => q[0]).join(' ')).width / 2; for (const [w, i] of row) { c.globalAlpha = part(u, SPEAKS + line[1][i] - .02, SPEAKS + line[1][i] + .06); c.fillStyle = BONE; c.fillText(w, x, mid + (r - (rows.length - 1) / 2) * gap); x += c.measureText(w + ' ').width; } }); c.globalAlpha = 1;
  }

  // ---------- the medals. who.top: the first three, { kit, hair }, who.mine: your place, from 0 ----------
  const MASTER = { suit: '#2b2733', main: LILAC, legs: '#2b2733', shin: BONE, shoe: '#17141d', more: [], pat: (g, part) => { if (part === 'body') { g.fillStyle = LILAC; g.fillRect(-3, -60, 5, 220); } } }; // the same who gives the orders
  const glove = (x, y, z, f) => { c.save(); c.translate(x, y); c.scale(z * f, z); capsule([-150, 150], [-62, 60], 54, 48, MASTER.suit, 7); capsule([-66, 62], [-20, 24], 44, 40, BONE, 6.5); blob(BONE, 13, () => c.ellipse(4, 2, 48, 36, -.3, 0, 7)); c.restore(); };
  function medals1(u) {
    const up = 260 * (1 - out(part(u, 0, .5))), sway = Math.sin(u * 9) * .06 * Math.exp(-u * 2); all(HALL); cam(640, 340, (tall ? .46 : 1) + u * .03); crowd(150, 1.6, ['#261f36']); c.translate(0, up);
    blob('#5b46a8', 20, () => { c.moveTo(150, 250); c.quadraticCurveTo(640, 205, 1130, 250); c.quadraticCurveTo(1190, 400, 1150, 505); c.quadraticCurveTo(640, 560, 130, 505); c.quadraticCurveTo(90, 400, 150, 250); c.closePath(); });
    c.lineWidth = 7; c.strokeStyle = '#8a70e2'; c.beginPath(); c.moveTo(168, 482); c.quadraticCurveTo(640, 532, 1112, 482); c.stroke();
    [[345, 2, 96], [640, 1, 112], [935, 3, 96]].forEach(([x, n, r], i) => { ribbon(c, [x - 70, 170], [x, 300 - r * .35], 40, 9); ribbon(c, [x + 70, 170], [x, 300 - r * .35], 40, 9); c.save(); c.translate(x, 372); c.rotate(sway * (i % 2 ? -1 : 1)); medal(c, 0, 0, r, n);
      const g = part(u, .55 + i * .13, .95 + i * .13); if (g > 0 && g < 1) { c.beginPath(); c.arc(0, 0, r, 0, 7); c.clip(); const q = mix(-1.6, 1.6, g) * r; c.globalAlpha = .75; shape('#fff', [q - 12, -r], [q + 16, -r], [q - 24, r], [q - 52, r]); } c.restore(); }); // a glint runs over them
    glove(118, 470, 1.25, 1); glove(1162, 470, 1.25, -1);
  }
  const STEP_UP = [.75, .45, .12], LAND = .34; // first, second, third: when they start, and how long it takes
  function medals2(u) {
    all(INK); cam(640, tall ? 210 : 290, (tall ? .43 : 1) + u * .02); crowd(150, 1.5, ['#1c1824']); const P = [[640, 250, 440], [205, 336, 400], [1075, 396, 400]];
    for (const i of [2, 1, 0]) { const k = part(u, STEP_UP[i], STEP_UP[i] + LAND); if (!k) continue; const [x, y] = P[i], q = Math.sin(k * Math.PI), dip = k === 1 ? Math.exp((STEP_UP[i] + LAND - u) * 14) * 9 : 0, face = i === 2 ? -1 : 1;
      side(who.top[i].kit, x - face * 150 * (1 - ease(k)), y + 2 + 190 * (1 - out(k)), 1.75, face, { ...POSES.none, hy: 184 - dip - 10 * q, lean: 1 + 10 * q, ff: 38 + 26 * q, fy: 46 * q, bf: -38 - 12 * q, ax: 40, ay: -92, bl: -84 }, { col: NONE }); }
    P.forEach(([x, y, w], i) => { if (i) return; rect(x - w / 2, y, w, 3000, '#2a2534'); }); for (const i of [2, 1, 0]) { const [x, y, w] = P[i]; if (i) rect(x - w / 2, y, w, 3000, INK); rect(x - w / 2, y, w, 6, BONE); c.font = '400 184px "Ehmcke Federfraktur"'; c.textAlign = 'center'; c.fillStyle = i ? BONE : LILAC; c.fillText(i + 1, x, y + 200); }
  }
  const HUNG = [.42, .82]; // the other two get theirs
  function medals3(u) {
    const A = tall ? [R + 9, 180] : [700, U - 9], B = tall ? [L - 9, 400] : [580, D + 9], half = (corners, paint) => { c.save(); c.beginPath(); [A, B, ...corners].forEach(q => c.lineTo(...q)); c.clip(); paint(); c.restore(); };
    const others = [2, 1, 0].filter(i => i !== who.mine), one = (i, n, x, y, z) => { const { kit, hair } = who.top[i], k = ease(part(u, HUNG[n] - .36, HUNG[n])), off = ease(part(u, HUNG[n] + .12, HUNG[n] + .5)), lift = -190 * (1 - k); all(mixHex(kit.suit, INK, .7)); c.save(); c.translate(x, y); c.scale(z, z); c.translate(-310, -290);
      facing(c, kit, 310, 1010, 2.4, { bare: true, hair, medal: k ? i + 1 : 0, drop: 80 * (1 - k), gap: INK, hands: { '-1': [[-78, 236], [-84, 170]], 1: [[78, 236], [84, 170]] } }); if (k) for (const f of [1, -1]) glove(310 - f * (105 + 90 * off), 205 + lift - 330 * off, .8, f); c.restore(); };
    half(tall ? [[L - 9, U - 9], [R + 9, U - 9]] : [[L - 9, D + 9], [L - 9, U - 9]], () => one(others[0], 0, tall ? 640 : 310, tall ? 30 : 290, tall ? .82 : 1)); half(tall ? [[L - 9, D + 9], [R + 9, D + 9]] : [[R + 9, D + 9], [R + 9, U - 9]], () => one(others[1], 1, tall ? 640 : 965, tall ? 560 : 290, tall ? .82 : 1));
    const w = tall ? [0, 5] : [5, 0]; shape(BONE, [A[0] - w[0], A[1] - w[1]], [A[0] + w[0], A[1] + w[1]], [B[0] + w[0], B[1] + w[1]], [B[0] - w[0], B[1] - w[1]]);
  }
  const PROFILE = g => { // against the light, as in orders.js
    g.fillStyle = INK; g.beginPath(); for (const q of [[-15, -38], [-22, -22], [-33, -8]]) g.lineTo(...q); g.bezierCurveTo(-41, 22, -24, 45, 2, 44); g.bezierCurveTo(18, 44, 27, 35, 25, 21);
    for (const q of [[23, 10], [34, -5], [26, -9], [29, -15], [25, -19], [27, -28]]) g.lineTo(...q); g.quadraticCurveTo(24, -38, 10, -37); g.lineTo(12, -60); g.lineTo(-13, -60); g.closePath(); g.fill();
  };
  function medals4(u) { // you bow, and the master lays the ribbon round your neck
    const n = who.mine + 1, bow = ease(part(u, .05, .6)) - .55 * ease(part(u, 1.4, 1.8)), over = ease(part(u, .25, .8)), down = ease(part(u, .8, 1.15)), away = ease(part(u, 1.25, 1.6)); all(HALL); cam(tall ? 690 : 640, 290, (tall ? .74 : 1) + u * .03); crowd(330, 1.35, ['#261f36', '#201a2e']); rect(-3000, 733, 7280, 3000, DARK);
    const you = { ...POSES.none, hy: 180, ff: 34, bf: -34, lean: 2 + 20 * bow, look: 12 * bow, ax: 18, ay: -112, bl: -95, bx: -20, bh: -100 }, z = 1.62, X = 480, Y = 700, sh = shoulderOf(you), neck = [X + (sh[0] + 14) * z, Y - (sh[1] + 14) * z];
    const at = [mix(mix(neck[0] + 170, neck[0] + 58, over), neck[0] + 46, down), mix(mix(330, neck[1] - 128, over), neck[1] + 16, down)], M = { ...POSES.none, hy: 187, hx: 12 * over, ff: 40, bf: -40, lean: 6 + 5 * over, look: 8 + 14 * Math.sin(Math.PI * part(u, 1.3, 1.75)) }, mz = 1.75, mx = 905, my = 735, ms = shoulderOf(M);
    const reach = [mix(at[0], 800, away), mix(at[1], 420, away)], ax = (mx - reach[0]) / mz - ms[0], ay = (my - reach[1]) / mz - ms[1], hang = u > 1.2, hold = (x, y) => blob(BONE, 14, () => c.arc(x, y, 25, 0, 7));
    side(who.me, X, Y, z, 1, you, { gap: INK, col: { ...NONE, head: PROFILE } }); hold(X + (handOf(you)[0] - 4) * z, Y - handOf(you)[1] * z); rect(X - 210, Y, 420, 900, INK);
    side(MASTER, mx, my, mz, -1, { ...M, ax, ay, bl: 90, bx: ax + 6, bh: ay + 14 }, { gap: INK, col: NONE });
    const back = [mix(at[0] - 104, neck[0] - 22, down), mix(at[1] + 4, neck[1] - 6, down)], front = hang ? [neck[0] + 34, neck[1] + 18] : at, low = [front[0] - (hang ? 6 : 14) + Math.sin(u * 7) * 5, front[1] + 104]; ribbon(c, front, back, 15, 6); ribbon(c, front, low, 15, 6); medal(c, low[0], low[1] + 34, 34, n); hold(...reach);
  }
  const THUD = .13;
  function medals5(u) { // it drops on your chest
    const k = part(u, 0, THUD) ** 2, since = Math.max(0, u - THUD), hop = u > THUD ? Math.abs(Math.sin(since * 15)) * 34 * Math.exp(-since * 9) : 0, y = 365 - 480 * (1 - k) - hop, swing = since ? Math.sin(since * 11) * .07 * Math.exp(-since * 3) : 0, flip = u >= THUD && u < THUD + .07, kit = who.me, col = flip ? inkPrint(kit, 1) : dress(kit, 1), sh = since ? Math.exp(-since * 14) * 12 : 0;
    all(LILAC); cam(640, 290, (tall ? .82 : 1) + u * .06); c.translate(0, sh); c.save(); c.beginPath(); c.moveTo(195, -900); c.lineTo(195, -40); c.quadraticCurveTo(120, 250, 92, 640); c.lineTo(60, 1500); c.lineTo(1240, 1500); c.lineTo(1208, 640); c.quadraticCurveTo(1180, 250, 1105, -40); c.lineTo(1105, -900); c.closePath(); c.lineWidth = 40; c.lineJoin = 'round'; c.strokeStyle = INK; c.stroke(); c.fillStyle = col.suit; c.fill(); c.clip();
    if (kit.pat) { c.save(); shade = col.shade; c.translate(640, 250 + 90 * 15); c.scale(15, -15); kit.pat(c, 'body', { ...col, face: 1 }); c.restore(); } c.fillStyle = 'rgba(18,16,22,.14)'; c.beginPath(); c.moveTo(870, -900); c.lineTo(870, 0); c.quadraticCurveTo(900, 300, 900, 1500); c.lineTo(1400, 1500); c.lineTo(1400, -900); c.fill(); c.restore();
    c.save(); c.translate(640, -30); c.rotate(swing); c.translate(-640, 30); for (const s of [-1, 1]) ribbon(c, [640 + s * 340, y - 500], [640, y - 160], 84, 15); medal(c, 640, y, 180, who.mine + 1); c.restore();
    if (since && since < .35) { const q = out(since / .35); c.lineCap = 'round'; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6 + .26, r = 226 + 90 * q; if (Math.sin(a) > -.6) line2(BONE, 13 * (1 - q) + 1, [640 + Math.cos(a) * r, 365 + Math.sin(a) * r], [640 + Math.cos(a) * (r + (i % 2 ? 36 : 64)), 365 + Math.sin(a) * (r + (i % 2 ? 36 : 64))]); } }
  }

  const FILMS = { // [when it starts, shot], and the end
    won: { shots: [[0, won1], [1.6, won2], [3, won3], [4.8, won4], [6.6, won5]], end: 8.6 }, short: { tape: 'won', shots: [[0, won1], [1.6, won2]], end: 3 }, // short: an order comes next
    lost: { shots: [[0, lost1], [1.4, lost2], [3.2, lost3], [5.2, lost4], [6.2, lost5]], get end() { return 6.2 + SPEAKS + line[2] + .6; } }, medals: { shots: [[0, medals1], [1.4, medals2], [2.8, medals3], [4.6, medals4], [6.4, medals5]], end: PHOTO },
  };
  function paint() {
    if (!show) return; const w = Math.round(W * dpr), h = Math.round(H * dpr); if (el.width !== w || el.height !== h) { el.width = w; el.height = h; }
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.globalAlpha = 1; const f = FILMS[show];
    if (t >= f.end) { c.fillStyle = '#fff'; c.fillRect(0, 0, W, H); el.style.opacity = 1 - part(t, f.end + .04, f.end + FLASH); return; } // the flash of a camera, and the podium is behind it
    frameIt(); const [from, shot] = f.shots.findLast(q => q[0] <= t); c.setTransform(dpr * S, 0, 0, dpr * S, -L * S * dpr, -U * S * dpr); c.save(); shot(t - from); c.restore();
    rect(L - 1, U - 1, R - L + 2, bar + 1, '#000'); rect(L - 1, D - bar, R - L + 2, bar + 1, '#000');
    if (show === 'medals' && t < .16) { const l = Math.hypot(W, H), k = 1 - t / .16; c.setTransform(dpr, 0, 0, dpr, 0, 0); c.translate(W / 2, H / 2); c.rotate(-.2); c.fillStyle = LILAC; c.fillRect(-l, -l * .62 * k, l * 2, l * 1.24 * k); } // a blade has cut to it
  }

  // ---------- sound: a recording for each film, and Baldo ----------
  const tapes = {}; let run = null, speech = null; const FLASH = .7;
  const fetchTape = (n, url, ch) => { tapes[n] ??= fetch(url).then(r => r.arrayBuffer()).then(b => new OfflineAudioContext(ch, 1, 44100).decodeAudioData(b)).then(b => { tapes[n] = b; }).catch(() => { tapes[n] = null; }); }; // without it the film is silent
  function load() { if (calm) return; for (const n of ['won', 'lost', 'medals']) fetchTape(n, `finale-${n}.mp3`, 2); for (const l of Object.values(LINES)) fetchTape(l[3], `voice/baldo/${l[3]}.mp3`, 1); }
  function sound(name, bus, at) { const b = tapes[name]; if (!(b instanceof AudioBuffer) || at >= b.duration) return null; const src = ac.createBufferSource(), vol = ac.createGain(); src.buffer = b; src.connect(vol).connect(speaker(bus)); src.start(0, at); return { src, vol, from: ac.currentTime - at }; }
  function listen() {
    const f = FILMS[show]; if (t >= f.end) return; if (!run && audible() && ac.state === 'running') run = sound(f.tape || show, 'sound', t);
    if (show === 'lost' && !spoken && t >= 6.2 + SPEAKS) { spoken = true; if (audible() && hears.voice) speech = sound(line[3], 'voice', 0); }
    if (!run || ac.state !== 'running') return; const late = ac.currentTime - run.from - t; if (late > .2) t += late; else t += late * .1;
  }
  function hush(slow = .05) { for (const s of [run, speech]) if (s) { const now = ac.currentTime; s.vol.gain.setTargetAtTime(0, now, slow); try { s.src.stop(now + slow * 8); } catch { } } run = speech = null; }

  function next() { // the next film, or what comes after the last one
    const last = show; if (!reel.length) { if (last !== 'medals') { const f = end; end = null; hush(); show = null; el.hidden = true; f?.(); } return; }
    hush(); show = reel.shift(); t = 0; spoken = false; el.hidden = false; el.style.opacity = 1; paint();
  }
  return {
    get on() { return !!show; },
    get covers() { return !!show && t < FILMS[show].end; }, // nothing behind it is seen
    load, facing, medal,
    // films: which ones, in a row. cast: { me, foe, beaten } the kits for the first two, { me, top, mine } for the medals. moves: the last exchange. after: what is behind the flash of the medals, or follows the last film
    play(films, cast, moves, after) { if (show) return; who = cast; if (moves) line = lineFor(moves); reel = [...films]; end = after; load(); next(); },
    skip() { if (!show || t < .5 || t >= FILMS[show].end) return; if (show === 'medals') { hush(); t = PHOTO; sfx.crowd(true); } else next(); sfx.clink(); }, // not at once: the hand is still on the button
    tick(dt) {
      if (!show) return; t += dt; listen(); const f = FILMS[show];
      if (t >= f.end && show !== 'medals') { next(); if (!show) return; }
      else if (t >= f.end) { if (end) { const go = end; end = null; go(); } if (t >= f.end + FLASH) { run = null; show = null; el.hidden = true; return; } }
      paint();
    },
    resize: paint,
  };
})();
