// Orders: a decoration for 10, 25, 50, 100, 250 and 500 wins. Wins are counted on this device, against bots, friends and in the team relay alike, so an order is for show and never a rank.
// After the match that earns one the hall goes dark, a master in black lays the blade on both your shoulders and ties the order round your neck. Then it goes into the case, which the menu opens. Nobody wears it in a match.
const honours = (() => {
  const AT = [10, 25, 50, 100, 250, 500], NAMED = ['Point', 'Bind', 'Guard', 'Fan', 'Visor', 'Finte'], split = n => tr(n === 5 ? 'Grand Order|of Finte' : `Order of|the ${NAMED[n]}`).split('|'), full = n => split(n).join(' '); // no k in the names, it reads as t in the display font
  const wins = () => +recall('finte-wins', v => /^\d{1,7}$/.test(v), '0'), earned = (w = wins()) => AT.filter(a => a <= w).length;
  const mine = () => KITS[worn()], soft = (t, a, b) => inOut(clamp01((t - a) / (b - a))), mixed = (a, b, k) => a + (b - a) * k;

  // ---------- the orders ----------
  // Ribbons in the colours of your jacket. These are the stripes; three jackets with a pattern show it on the short ribbon.
  const RIBBON = { red: ['#f23d27'], green: ['#4fe0a0', INK, '#4fe0a0'], yellow: ['#ffc933', INK, '#ffc933'], blue: ['#2d74ff', BONE, '#2d74ff'], pink: ['#ff74b8', BONE, '#ff74b8'], white: [BONE, INK, BONE],
    cz: ['#e0232e', BONE, '#1f4fa3'], sk: [BONE, '#1f55b0', '#e8202a'], pl: [BONE, '#e0243f'], hu: ['#d8323f', BONE, '#3f8657'], de: ['#3f394c', '#e3222c', '#ffcb1f'], ua: ['#1f63c4', '#ffd91f'],
    fr: ['#2447b2', BONE, '#ec2f3c'], it: ['#0f9a50', BONE, '#dc2f3c'], se: ['#1467ae', '#ffd01f', '#1467ae'], us: ['#c8233a', BONE, '#2b3f7f', BONE, '#c8233a'], br: ['#12a04a', '#ffdc1f', '#22388f', '#ffdc1f', '#12a04a'], jp: [BONE, '#c8102e', BONE], kr: [BONE, '#d8263c', '#1f52b0', BONE], in: ['#ff8a1f', BONE, '#12904a'] };
  const stripes = k => k.own ? [k.suit, OWN_COLOURS[k.own[2]][1], k.suit].map(inkOf) : RIBBON[Object.keys(KITS).find(id => KITS[id] === k)];
  const SILVER = [BONE, '#bcb4d2'], GOLD = ['#ffc933', '#d9930f'], ENAMEL = [LILAC, '#8a70e2'];
  let letter = null; fetch('favicon.svg').then(r => r.text()).then(t => { letter = new Path2D(t.match(/ d="([^"]+)"/)[1]); chip(); }).catch(() => { }); // the F of the logo

  // One order, y down, its centre at 0,0, about 380 tall with the ribbon. kit: whose colours the ribbon has. flat: all in one colour. bare: without the ribbon.
  function order(c, n, kit, { flat, bare } = {}) {
    const tint = x => flat || x, out = () => { c.lineWidth = 11; c.strokeStyle = tint(INK); c.stroke(); }, fill = x => { c.fillStyle = tint(x); c.fill(); };
    const shape = pts => { c.beginPath(); pts.forEach(q => c.lineTo(...q)); c.closePath(); };
    const ball = (x, y, r, col) => { c.beginPath(); c.arc(x, y, r, 0, 7); out(); fill(col); };
    const ray = (a, r0, r1, w, m) => { // a blade seen from above, pointing down at a = 0
      const e = r1 - 6; c.save(); c.rotate(a); shape([[-w, r0], [-2.5, e], [2.5, e], [w, r0]]); out(); c.beginPath(); c.arc(0, e, 7, 0, 7); out();
      shape([[-w, r0], [-2.5, e], [0, e], [0, r0]]); fill(m[0]); shape([[w, r0], [2.5, e], [0, e], [0, r0]]); fill(m[1]); c.beginPath(); c.arc(0, e, 7, 0, 7); fill(m[0]); c.restore();
    };
    const epee = (a, x, y, len) => {
      c.save(); c.translate(x, y); c.rotate(a); shape([[-6, -46], [6, -46], [6, 0], [-6, 0]]); out(); fill(SILVER[1]); ball(0, -50, 10, SILVER[0]); ray(0, 8, len, 9, SILVER);
      c.beginPath(); c.moveTo(-34, -8); c.quadraticCurveTo(0, 40, 34, -8); c.quadraticCurveTo(0, 10, -34, -8); c.closePath(); out(); fill(SILVER[0]); c.restore();
    };
    const bell = (r, m) => { ball(0, 0, r, m[0]); c.save(); c.beginPath(); c.arc(0, 0, r, 0, 7); c.clip(); c.beginPath(); c.rect(-200, -200, 400, 400); c.arc(-r * .13, -r * .13, r, 0, 7); c.fillStyle = tint(m[1]); c.fill('evenodd'); c.restore(); };
    const hang = () => {
      if (!bare) {
        shape([[-46, -262], [46, -262], [46, -150], [0, -112], [-46, -150]]); out(); c.save(); c.clip();
        const s = flat ? [flat] : stripes(kit); s.forEach((col, i) => { c.fillStyle = col; c.fillRect(-46 + i * 92 / s.length, -262, 92 / s.length + 1, 160); });
        if (!flat && [PATTERNS.checks, PATTERNS.diamonds, PATTERNS.bands].includes(kit.pat)) {
          shade = x => x; c.fillStyle = kit.suit; c.fillRect(-46, -262, 92, 160);
          if (kit.pat === PATTERNS.bands) for (let y = -250; y < -110; y += 32) { c.fillStyle = INK; c.fillRect(-46, y, 92, 15); } else { c.translate(0, -198); kit.pat(c, 'body', kit); }
        }
        c.restore();
      }
      c.lineWidth = 19; c.strokeStyle = tint(INK); c.beginPath(); c.arc(0, -106, 13, 0, 7); c.stroke(); c.lineWidth = 8; c.strokeStyle = tint((n > 3 ? GOLD : SILVER)[0]); c.stroke();
    };
    c.save(); c.lineJoin = 'round'; c.lineCap = 'butt';
    if (n < 4) hang();
    if (n === 0) epee(0, 0, -36, 205);
    if (n === 1) { ball(0, -20, 62, ENAMEL[1]); epee(.62, 56, -72, 215); epee(-.62, -56, -72, 215); }
    if (n === 2) { for (const a of [-1.15, 0, 1.15]) ray(a, 30, 150, 13, SILVER); c.translate(0, -14); bell(70, SILVER); ball(0, 0, 44, ENAMEL[1]); ball(0, 0, 20, SILVER[0]); }
    if (n === 3) {
      c.translate(0, -46); for (let i = 0; i < 7; i++) ray((i - 3) * .46, 40, i % 2 ? 172 : 190, 12, SILVER);
      c.beginPath(); c.arc(0, 0, 98, -.13, Math.PI + .13); c.lineWidth = 30; c.strokeStyle = tint(INK); c.stroke(); c.lineWidth = 18; c.strokeStyle = tint(GOLD[0]); c.stroke(); bell(42, GOLD); ball(0, 0, 19, ENAMEL[1]);
    }
    if (n === 4) {
      c.save(); c.translate(0, 6); for (let i = 0; i < 12; i++) ray(i * Math.PI / 6, 60, i % 2 ? 132 : 154, 14, i % 2 ? GOLD : SILVER); bell(80, GOLD);
      c.beginPath(); c.ellipse(0, 2, 47, 58, 0, 0, 7); out(); fill(SILVER[0]); c.clip(); mesh(c, 80, 70, 17, 4, tint(INK)); c.fillStyle = tint(ENAMEL[1]); c.fillRect(-60, 34, 120, 60); c.fillStyle = tint(INK); c.fillRect(-60, 30, 120, 7); c.restore(); hang();
    }
    if (n === 5) {
      c.save(); c.translate(0, 16); for (let i = 0; i < 16; i++) ray(i * Math.PI / 8, 66, i % 2 ? 134 : 178, 15, GOLD); bell(92, GOLD); ball(0, 0, 74, ENAMEL[0]);
      if (letter) { c.translate(-45, 38); c.scale(.128, -.128); c.fillStyle = tint(INK); c.fill(letter); } c.restore(); hang();
    }
    c.restore();
  }
  // The mesh of a mask, inside whatever is clipped. dx: how far a wire leans over the height 2h.
  function mesh(c, dx, h, gap, w, col) { c.lineWidth = w; c.strokeStyle = col; c.beginPath(); for (let i = -dx * 3; i < dx * 2; i += gap) { c.moveTo(i, -h); c.lineTo(i + dx, h); c.moveTo(i + dx, -h); c.lineTo(i, h); } c.stroke(); }

  // The ribbon round the neck: the stripes along a straight line from a to b.
  function strap(c, a, b, w, s, edge) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]); c.save(); c.translate(...a); c.rotate(Math.atan2(b[1] - a[1], b[0] - a[0])); c.lineJoin = 'round'; c.lineWidth = edge; c.strokeStyle = INK; c.strokeRect(0, -w / 2, l, w);
    s.forEach((col, i) => { c.fillStyle = col; c.fillRect(0, -w / 2 + i * w / s.length, l, w / s.length + .4); }); c.restore();
  }
  // The same on a whole fencer, see col.neck in drawFencer.
  const worn1 = (n, kit) => c => { const s = stripes(kit); strap(c, [-20, 127], [20, 64], 9, s, 5); strap(c, [25, 122], [20, 64], 9, s, 5); c.save(); c.translate(20, 44); c.scale(.17, -.17); order(c, n, kit, { bare: true }); c.restore(); };

  // ---------- the ceremony, a function of time ----------
  const T = { from: 1.35, kneel: 3.2, right: 5, left: 6.55, rise: 8.15, near: 9.4 }; // seconds: the cut from the arena; the knee goes down; the blade on one shoulder, on the other; up; the close-up
  // What the master says: [from, to, words, recording]. The last line depends on the order and is said while he ties the ribbon.
  const SAYS = [[3, 4.4, 'Kneel!', 'kneel'], [T.right, 6.5, 'For the hand.', 'hand'], [T.left, 8.05, 'For the lie!', 'lie'], [T.rise, T.near - .15, 'Rise.', 'rise']], LAST = T.near + .5;
  const PRAISE = ['Ten believed you. It’s a start.', 'Twenty-five. They should know better by now.', 'Fifty. They watch your hand now. Good.', 'A hundred believed you. I almost did.', 'They never saw your face. They never will.', 'Five hundred. I have nothing left to teach you. You are a Finte!'],
    BEAT = [[1.3, 2.82], [0, 2.06], [.18, 1.56, 3.68], [0, 2.55], [2, 4.15], [0, 2.1, 4.46]], LONG = [3.65, 4.05, 4.6, 3.75, 5.67, 6]; // seconds into the recording: where each sentence begins, and where he is done
  const light = () => LAST + LONG[n] + .5; // the hall lights up and it waits for you
  const WAIT = 1.9, STOW = 2.3, CUT = .13; // seconds: the result stays on the screen first; the order goes into the case; half a cut
  const MASTER = { suit: '#2b2733', legs: '#2b2733', shin: BONE, shoe: '#17141d', pat: (c, part) => { if (part === 'body') { c.fillStyle = LILAC; c.fillRect(-3, -60, 5, 220); } } };
  const TALL = { ...POSES.none, hy: 187, ff: 44, bf: -42, bh: -90, bx: -38 };
  const P = {
    salute: { ...POSES.salute }, knee: { ...POSES.kneel, hy: 116, lean: 14, look: 10, bl: -47 }, bow: { ...POSES.none, hx: -2, hy: 170, lean: 9, look: 16 }, rest: { ...POSES.none, hy: 184, ff: 48, bf: -46, bl: -68 },
    up: { ...TALL, ax: 62, ay: -24, bl: 84, lean: 1 }, over: { ...TALL, hx: 4, lean: 2, ax: 78, ay: 12, bl: 46, look: 6 },
    right: { ...TALL, hx: 6, lean: 5, ax: 100, ay: -69, bl: -1, look: 8 }, left: { ...TALL, hx: 12, lean: 6, ax: 104, ay: -66, bl: -1, look: 8 },
    high: { ...POSES.none, hy: 190, ff: 38, bf: -36, ax: 94, ay: 42, bl: 20, bh: -62, bx: -66, lean: -3, look: -6 },
  };
  for (const k in P) P[k].look ??= 0;
  const pose = (t, list) => { // list: [when it is there, pose, how long it takes]
    let i = 0; while (i < list.length - 1 && t >= list[i + 1][0]) i++;
    const [, a] = list[i], n = list[i + 1]; if (!n) return { ...a };
    const k = soft(t, n[0] - n[2], n[0]); return { ...blend(a, n[1], k), kb: (k < .5 ? a : n[1]).kb };
  };
  const walk = (p, way, k) => { const a = way / 34; return { ...p, ff: mixed(p.ff, 46 * Math.cos(a), k), bf: mixed(p.bf, -46 * Math.cos(a), k), fy: p.fy + k * 15 * Math.max(0, -Math.sin(a)), by: p.by + k * 15 * Math.max(0, Math.sin(a)) }; };
  const FLOOR = 496; // the scenes are drawn on a picture 768 tall

  function heads(c, col, y0, up, t) { // the crowd. up: how high the arms are
    c.fillStyle = c.strokeStyle = col; c.lineCap = 'round'; c.lineWidth = 11;
    for (let i = -12; i < 46; i++) {
      const j = (i * 37 % 19 + 19) % 19, x = i * 42 + j, y = y0 + (i * 53 % 23 + 23) % 23 - Math.abs(Math.sin(t * 6 + j)) * 14 * up, k = clamp01(up * 1.6 - j * .03);
      c.beginPath(); c.arc(x, y, 23, 0, 7); c.fill(); c.fillRect(x - 36, y + 10, 72, 120);
      if (k > 0 && j % 3 !== 1) for (const s of [-1, 1]) { c.beginPath(); c.moveTo(x + s * 20, y + 36); c.lineTo(x + s * (29 + j % 5), y + 36 - k * (68 + j)); c.stroke(); }
    }
  }
  function rays(c, x, y, r) { c.fillStyle = '#a58ef2'; for (let i = 0; i < 24; i++) { c.save(); c.translate(x, y); c.rotate(i * Math.PI / 12 + .06); c.beginPath(); c.moveTo(r, -9); c.lineTo(2600, -2); c.lineTo(2600, 2); c.lineTo(r, 9); c.fill(); c.restore(); } }

  function dubbing(c, t) {
    const k = Math.min(W / 720, H / 768), close = soft(t, 3.7, 4.7) - .4 * soft(t, T.rise, T.near - .1), z = Math.min(1 + .42 * close, Math.max(1, W / 620 / k)), q = clamp01(close * 1.5);
    c.save(); c.translate(W / 2, H * (W > H ? .5 : .57)); c.scale(k * z, k * z); c.translate(-mixed(683, 715, q), -mixed(384, 351, q));
    heads(c, '#17141e', 352, 0, t);
    c.fillStyle = '#3a3160'; c.beginPath(); c.moveTo(640, -500); c.lineTo(790, -500); c.lineTo(1080, FLOOR); c.lineTo(350, FLOOR); c.fill();
    c.fillStyle = '#08070a'; c.fillRect(-2000, FLOOR, 6000, 2000); c.fillStyle = '#231d38'; c.beginPath(); c.ellipse(715, FLOOR + 12, 370, 34, 0, 0, 7); c.fill();
    for (const [col, x, y, w, h] of [['#2c2933', 270, 498, 826, 18], ['#413c50', 270, 498, 116, 18], ['#413c50', 980, 498, 116, 18], ['#a5a4a9', 270, 494, 826, 4], ['#a5a4a9', 268, 472, 5, 44], ['#a5a4a9', 1093, 472, 5, 44], ['#a5a4a9', 680, 498, 5, 18]]) { c.fillStyle = col; c.fillRect(x, y, w, h); }
    const man = (x, dir, p, look, dim) => { c.save(); c.translate(x, FLOOR); c.scale(dir, -1); drawFencer(c, p, { ...dress(look, dir, dim), gap: INK, edge: true }); c.restore(); };
    const back = soft(t, 1.3, 2.4), step = soft(t, 1.6, 2.5), come = soft(t, 1.7, 3.3), x = mixed(1560, 884, come);
    man(960 + 235 * back, -1, walk(P.rest, 235 * back, Math.sin(Math.PI * back)), looks[1], 1.35); // the loser steps out of the light, facing you
    const master = () => man(x, -1, walk(pose(t, [[0, P.up], [T.right, P.right, .65], [5.8, P.over, .4], [T.left, P.left, .42], [T.rise + .25, P.up, .55]]), 1560 - x, Math.sin(Math.PI * Math.min(1, come * 1.02)) ** .6 || 0), MASTER);
    const you = () => man(470 + 90 * step, 1, walk(pose(t, [[0, P.rest], [T.kneel + .75, P.knee, .75], [T.rise + .85, P.bow, .8]]), 90 * step, Math.sin(Math.PI * step)), looks[0]);
    for (const [at, dx] of [[T.right, 0], [T.left, -20]]) { // the blade touches the shoulder
      const u = (t - at) / .5; if (u < 0 || u >= 1) continue; const e = out(u), r = 34 + 34 * e, l = r + 22 * (1 - e) + 3;
      c.globalAlpha = 1 - u; c.strokeStyle = LILAC; c.lineWidth = 5 * (1 - e) + 1; c.lineCap = 'round'; c.beginPath();
      for (let i = 0; i < 9; i++) { const a = -Math.PI * (i + .5) / 9; c.moveTo(576 + dx + r * Math.cos(a), 250 + r * Math.sin(a)); c.lineTo(576 + dx + l * Math.cos(a), 250 + l * Math.sin(a)); } c.stroke(); c.globalAlpha = 1;
    }
    if (t > 5.77 && t < T.rise + .05) { master(); you(); } else { you(); master(); } // over the mask to the far shoulder
    c.restore();
    const now = SAYS.find(([a, b]) => t >= a && t < b); if (!now) return;
    const line = H * (W > H ? .5 : .57) + (FLOOR - mixed(384, 351, q)) * k * z, f = Math.min(W * .125, H * .115), y = W > H ? (line + 18 * k * z + H) / 2 + f * .3 : line + f * 2; // in the dark under the piste
    c.globalAlpha = Math.min(soft(t, now[0] - .02, now[0] + .05), 1 - soft(t, now[1] - .2, now[1])); print(c, tr(now[2]), W / 2, y, f, BONE, 'center', 1); c.globalAlpha = 1;
  }

  // Collar to waist, the mask under the arm. The master ties the ribbon from behind.
  function closeUp(c, t, n) {
    const u = t - T.near, kit = looks[0], arm = kit.arms || kit.suit, front = kit.front || arm, s = stripes(kit.from || kit), wide = W > H, pane = wide ? H : H * .66;
    const k = wide ? Math.min(H / 768, W / 1230) : pane / 768, x = wide ? W / 2 - 243 * k : W / 2;
    const shape = (f, col) => { c.beginPath(); f(); c.closePath(); c.lineWidth = 11; c.strokeStyle = INK; c.lineJoin = 'round'; c.stroke(); c.fillStyle = col; c.fill(); };
    c.fillStyle = LILAC; c.fillRect(0, 0, W, H); shade = q => q;
    c.save(); c.beginPath(); c.rect(0, 0, W, pane); c.clip(); c.translate(x, 0); c.scale(k, k); rays(c, 0, 330, 330); c.translate(0, Math.sin(u * 2) * 2);
    const sleeve = (f, col, side) => { shape(f, col); if (kit.pat) { c.save(); c.clip(); c.translate(side * 236, 150); c.rotate(Math.PI / 2 - side * .1); c.scale(3.6, 3.6); kit.pat(c, 'limb', kit); c.restore(); } };
    sleeve(() => { c.moveTo(-190, 150); c.bezierCurveTo(-262, 176, -276, 240, -286, 340); c.lineTo(-340, 1300); c.lineTo(-196, 1300); c.lineTo(-176, 380); }, arm, -1);
    sleeve(() => { c.moveTo(190, 150); c.bezierCurveTo(262, 176, 284, 240, 300, 340); c.lineTo(352, 566); c.lineTo(246, 600); c.lineTo(176, 380); }, front, 1);
    const body = () => { c.moveTo(-74, 64); c.bezierCurveTo(-120, 112, -190, 128, -222, 160); c.bezierCurveTo(-196, 300, -186, 420, -176, 800); c.lineTo(-176, 1300); c.lineTo(176, 1300); c.lineTo(176, 800); c.bezierCurveTo(186, 420, 196, 300, 222, 160); c.bezierCurveTo(190, 128, 120, 112, 74, 64); };
    shape(body, kit.suit); c.save(); c.clip();
    if (kit.pat) { c.save(); c.translate(0, 800); c.scale(6.2, -5.6); kit.pat(c, 'body', { ...kit, face: 1 }); c.restore(); }
    c.fillStyle = 'rgba(18,16,22,.14)'; c.beginPath(); c.moveTo(110, 60); c.bezierCurveTo(150, 300, 120, 560, 130, 1300); c.lineTo(400, 1300); c.lineTo(400, 60); c.fill();
    c.strokeStyle = INK; c.lineWidth = 5; c.beginPath(); for (const d of [-1, 1]) { c.moveTo(d * 222, 160); c.bezierCurveTo(d * 150, 190, d * 128, 280, d * 140, 400); } c.moveTo(66, 100); c.bezierCurveTo(86, 300, 84, 560, 90, 1300); c.stroke(); c.restore();
    shape(() => { c.moveTo(-70, -30); c.lineTo(-78, 84); c.quadraticCurveTo(0, 136, 78, 84); c.lineTo(70, -30); }, BONE); // the collar runs out of the picture, so nobody sees a face
    c.lineWidth = 5; c.beginPath(); c.moveTo(44, -30); c.lineTo(50, 103); c.stroke();
    c.save(); c.translate(262, 628); c.rotate(.16); c.scale(3.6, 3.66); mask(c, kit); c.restore();
    const limb = (a, b, w, col) => { for (const [d, q] of [[w + 11, INK], [w, col]]) { c.lineCap = 'round'; c.lineWidth = d; c.strokeStyle = q; c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.stroke(); } };
    limb([318, 560], [322, 742], 92, front); limb([322, 742], [214, 764], 80, BONE);
    const high = 1 - soft(u, .15, 1.25), lift = -430 * high, y = 330 + lift, w = mixed(76, 104, high), swing = u > 1.1 ? Math.sin((u - 1.1) * 5.2) * .2 * Math.exp((1.1 - u) * 1.25) : Math.sin(u * 4) * .05;
    strap(c, [-w, 78 + lift], [0, y], 46, s, 10); strap(c, [w, 78 + lift], [0, y], 46, [...s].reverse(), 10);
    c.beginPath(); c.moveTo(-27, y - 30); c.lineTo(27, y - 30); c.lineTo(15, y + 18); c.lineTo(-15, y + 18); c.closePath(); c.lineWidth = 10; c.strokeStyle = INK; c.lineJoin = 'round'; c.stroke(); c.fillStyle = s[1] || s[0]; c.fill();
    c.save(); c.translate(0, y + 22); c.rotate(swing); c.translate(0, 122); order(c, n, kit, { bare: true }); c.restore();
    const away = soft(u, 1.55, 2.15);
    if (away < 1) for (const d of [-1, 1]) {
      const h = [d * (w + 16 + 60 * away), 72 + lift * .98 - 330 * away]; limb([d * (210 + 60 * away), h[1] - 250], h, 70, MASTER.suit); limb([d * (w + 34 + 60 * away), h[1] - 44], h, 56, BONE);
      c.lineWidth = 5; c.strokeStyle = INK; c.beginPath(); for (const q of [-9, 8]) { c.moveTo(h[0] - d * 20, h[1] + q); c.lineTo(h[0] + d * 2, h[1] + q - 3); } c.stroke();
    }
    c.restore();
    c.globalAlpha = soft(u, 1.2, 1.55); const [one, two] = split(n), d = 20 * (1 - c.globalAlpha) * k;
    if (wide) { const X = x + 410 * k; print(c, one, X, 330 * k + d, 88 * k, INK, 'left', 1); print(c, two, X, 436 * k + d, 116 * k, INK, 'left', 1); print(c, tr('{n} wins', { n: AT[n] }), X + 4, 492 * k + d, Math.max(14, 30 * k), INK, 'left'); c.globalAlpha = 1; praise(c, u, n, X + 4, 580 * k, Math.max(16, 34 * k), W - X - 24, INK, 'left'); }
    c.globalAlpha = 1;
    if (!wide) {
      c.fillStyle = INK; c.fillRect(0, pane, W, H); c.fillStyle = BONE; c.fillRect(0, pane - 2, W, 4); c.globalAlpha = soft(u, 1.2, 1.55); const f = Math.min(W * .17, H * .075), Y = pane + (H - pane) * .27 + (/^[A-Z]/.test(one) ? 0 : f * .12), m = Math.min(19, H * .025);
      print(c, one, W / 2, Y - f * .35 + d, f, BONE, 'center', 1); print(c, two, W / 2, Y + f * .65 + d, f, BONE, 'center', 1); print(c, tr('{n} wins', { n: AT[n] }), W / 2, Y + f * 1.25 + d, 16, BONE, 'center'); c.globalAlpha = 1; praise(c, u, n, W / 2, Y + f * 1.25 + 12 + m * 1.35, m, W - 40, BONE, 'center');
    }
  }
  function praise(c, u, n, x, y, size, room, col, side) { // one sentence a line
    const all = tr(PRAISE[n]).match(/[^.!]+[.!]/g).map(p => p.trim()); print(c, '', x, y, size, col, side); size *= Math.min(1, room / Math.max(...all.map(p => c.measureText(p).width)));
    all.forEach((p, i) => { c.globalAlpha = soft(u, LAST - T.near + BEAT[n][i] - .02, LAST - T.near + .05 + BEAT[n][i]); print(c, p, x, y + i * size * 1.35, size, col, side); }); c.globalAlpha = 1;
  }
  function mask(c, k) { // from the front, y down
    c.save(); c.beginPath(); c.ellipse(0, 0, 31, 36, 0, 0, 7); c.lineWidth = 3.2; c.strokeStyle = INK; c.stroke(); c.clip(); c.lineCap = 'butt';
    if (k.flag) FLAGS[k.flag](c, 66, 76); else { c.fillStyle = k.suit; c.fillRect(-40, -40, 80, 80); }
    mesh(c, 46, 40, 7, 1.5, k.suit === INK ? BONE : INK); c.restore();
  }
  const print = (c, text, x, y, size, col, side, display) => { c.font = display ? `400 ${size}px "Ehmcke Federfraktur"` : `700 ${size}px Archivo, "Helvetica Neue", Arial, sans-serif`; c.fillStyle = col; c.textAlign = side; c.textBaseline = 'alphabetic'; c.fillText(text, x, y); };

  // Against the light: only the order and the mask keep their colours. The buttons are the ones every match ends with.
  const PROFILE = c => {
    c.fillStyle = INK; c.beginPath(); for (const q of [[-15, -38], [-22, -22], [-33, -8]]) c.lineTo(...q); c.bezierCurveTo(-41, 22, -24, 45, 2, 44); c.bezierCurveTo(18, 44, 27, 35, 25, 21);
    for (const q of [[23, 10], [34, -5], [26, -9], [29, -15], [25, -19], [27, -28]]) c.lineTo(...q); c.quadraticCurveTo(24, -38, 10, -37); c.lineTo(12, -60); c.lineTo(-13, -60); c.closePath(); c.fill();
  };
  function hero(c, u, n) {
    const top = $('menu').getBoundingClientRect().top, f = Math.min(H * .1, W * (n === 5 ? .095 : .115)), y = Math.min(H * .646, top - f * 1.75), k = Math.min(y / FLOOR, W / 640), kit = looks[0];
    c.fillStyle = LILAC; c.fillRect(0, 0, W, H); c.save(); c.translate(W / 2, y); c.scale(k, k); c.translate(-690, -FLOOR);
    rays(c, 700, 250, 250); c.fillStyle = '#d6caff'; c.beginPath(); c.arc(700, 250, 262, 0, 7); c.fill(); heads(c, '#7d63dc', 400, calm ? .6 : soft(u, .05, .6), calm ? 0 : u);
    c.fillStyle = INK; c.fillRect(-3000, FLOOR, 7000, 3000); c.fillStyle = BONE; c.fillRect(-3000, FLOOR - 2, 7000, 4);
    const p = pose(u, [[0, P.rest], [.7, P.high, .6]]), s = shoulderOf(p); if (!calm) p.hy += Math.sin(u * 2.4) * 1.5;
    c.translate(640, FLOOR); c.scale(1.08, -1.08); c.save(); c.translate(p.x + s[0] + p.bx - 10, s[1] + p.bh - 36); c.rotate(.25); c.scale(1, -1); mask(c, kit); c.restore();
    drawFencer(c, p, { suit: INK, armF: INK, armB: INK, legs: INK, shin: INK, shoe: INK, light: INK, blade: INK, gap: INK, head: PROFILE, neck: worn1(n, kit.from || kit) }); c.restore();
    c.globalAlpha = soft(u, .6, 1); print(c, full(n), W / 2, y + (top - y) / 2 + f * .3, f, BONE, 'center', 1); c.globalAlpha = 1;
  }

  // ---------- the case ----------
  const beds = {};
  function bed(n, k) { // the shape of an order pressed into the velvet
    const id = n + (letter ? 'f' : '') + k.toFixed(2);
    if (!beds[id]) { const el = document.createElement('canvas'), c = el.getContext('2d'); el.width = 460 * k; el.height = 560 * k; c.scale(k, k); c.translate(230, 290); order(c, n, null, { flat: '#291e58' }); beds[id] = el; }
    return beds[id];
  }
  const plate = (c, x, y, w, h, r, col) => { c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
  // u: seconds since it opened. fresh: the order that is being laid in, or -1.
  function theCase(c, u, fresh) {
    const cols = W > H ? 6 : 3, rows = 6 / cols, cell = 207, w = cols * cell + 16, lid = W > H ? 200 : 170, h = lid + 12 + rows * 344 + 16, foot = Math.max(H < 480 ? 84 : 108, H * .13), k = Math.min(W * .94 / w, (H - foot - H * .04) / h, 1.5);
    const won = earned(), kit = mine(), S = .49; c.fillStyle = INK; c.fillRect(0, 0, W, H);
    c.save(); c.translate((W - w * k) / 2, Math.max(H * .04, (H - foot - h * k) / 2)); c.scale(k, k);
    plate(c, 0, 0, w, lid, 18, '#2b2535'); plate(c, 14, 14, w - 28, lid - 28, 10, BONE); print(c, tr('Orders'), w / 2, lid * .62, 96, INK, 'center', 1); const count = wins(); print(c, tr('{n} wins', { n: count }), w / 2, lid * .62 + 40, 28, INK, 'center');
    plate(c, 0, lid + 12, w, h - lid - 12, 18, '#2b2535');
    for (const x of [w * .14, w * .86 - 60]) { plate(c, x, lid - 10, 60, 32, 4, GOLD[1]); plate(c, x, lid - 10, 60, 13, 4, GOLD[0]); }
    const late = []; // what is falling in goes over everything
    for (let i = 0; i < 6; i++) {
      const x = 8 + cell * (i % cols + .5), y = lid + 28 + 344 * Math.floor(i / cols), down = i === fresh ? soft(u, .35, 1.05) : 1, got = i < won;
      plate(c, x - 98, y, 196, 250, 10, '#3d2e7c');
      if (!got || down < 1) { const b = bed(i, Math.min(2, k * dpr * S)); c.drawImage(b, x - 230 * S, y + 137 - 290 * S, 460 * S, 560 * S); }
      if (got && (i !== fresh || u > .3)) late.push(() => { c.save(); c.translate(x, y + 137 - 150 * (1 - down)); c.rotate(.12 * (1 - down)); const s = S * (1.5 - .5 * down); c.scale(s, s); order(c, i, kit); c.restore(); });
      const lit = got && down === 1; print(c, AT[i], x, y + 294, 46, lit ? BONE : '#8a80a6', 'center', 1); print(c, tr(NAMED[i]), x, y + 324, 24, lit ? BONE : '#8a80a6', 'center');
    }
    late.forEach(f => f()); c.restore();
  }
  function toGo() { const w = wins(), n = earned(w), left = AT[n] - w; return n === 6 ? tr('All six. Nothing left to prove.') : tr('Next: {order}, {n} wins to go.', { order: full(n), n: left }); }

  // ---------- what is on the screen ----------
  const box = $('honour'), screen = box.firstElementChild, ctx2 = screen.getContext('2d');
  let show = null, t = 0, n = -1, then = null, cues = [], open = false; // show: 'wait' for the result to sink in, then 'rite', 'hero', 'stow', or 'case' from the menu, 'shut' on its way back
  const steel = v => { [1155, 2310, 3470, 5120].forEach((f, i) => tone(f, 1.6 - i * .25, [.03, .06, .036, .018][i] * v, 'sine', f * .997)); };
  const RITE = [[T.from, () => sfx.whoosh()], ...[0, 1, 2, 3, 4].map(i => [T.from + .55 + i * .3, () => sfx.step(1.2)]), [T.kneel + .72, () => sfx.stomp()], [T.right - .3, () => noise(.3, .08, 900, 2800)], [T.right, () => steel(1)], [T.left - .3, () => noise(.3, .08, 900, 2800)], [T.left, () => steel(1.15)],
    [T.near - CUT, () => sfx.whoosh()], [T.near + 1.2, () => { [587, 740, 880, 1175].forEach((f, i) => tone(f, 1.8, .05, 'triangle', f, i * .09)); }], [LAST, () => speak(AT[n])], ...SAYS.map(([at, , , name]) => [at, () => speak(name)])].sort((a, b) => a[0] - b[0]);
  // The voice of the master, recorded: one file for each order and one for each short line, loaded before the match that may earn it.
  const voice = {}; let speech = null;
  function learn(name) { voice[name] ??= fetch(`voice/${name}.mp3`).then(r => r.arrayBuffer()).then(b => new OfflineAudioContext(1, 1, 44100).decodeAudioData(b)).then(b => { voice[name] = b; }).catch(() => { voice[name] = null; }); } // without it there are still the captions
  function speak(name) { const b = voice[name]; if (!(b instanceof AudioBuffer) || !audible() || !hears.voice) return; const src = ac.createBufferSource(), vol = ac.createGain(); src.buffer = b; src.connect(vol).connect(speaker('voice')); src.start(); speech = { src, vol }; }
  function hush() { if (!speech) return; const { src, vol } = speech, t = ac.currentTime; speech = null; vol.gain.setTargetAtTime(0, t, .04); src.stop(t + .3); }
  function to(what, at = 0) {
    hush();
    show = what; t = at; box.hidden = !what || what === 'wait'; cues = what === 'rite' ? [...RITE, [light() - CUT, () => sfx.whoosh()]] : what === 'stow' ? [[CUT, () => sfx.whoosh()], [1.05, () => { sfx.fall(); steel(.3); }], [STOW - CUT, () => { $('honour-next').textContent = ''; }]] : [];
    if (what) document.body.dataset.honour = what; else delete document.body.dataset.honour;
    $('honour-next').textContent = what === 'case' || what === 'stow' ? toGo() : ''; if (what === 'hero' && !at) { sfx.crowd(true); cheer = 1.6; } if (what) paint();
  }
  function paint() {
    if (!show || show === 'wait') return;
    const w = Math.round(W * dpr), h = Math.round(H * dpr); if (screen.width !== w || screen.height !== h) { screen.width = w; screen.height = h; }
    const c = ctx2; c.setTransform(dpr, 0, 0, dpr, 0, 0); c.globalAlpha = 1; c.clearRect(0, 0, W, H);
    if (show === 'rite') { if (t >= T.near) closeUp(c, t, n); else if (t >= T.from + CUT) { c.fillStyle = INK; c.fillRect(0, 0, W, H); dubbing(c, t); } cut(c, t - T.from - CUT, INK); cut(c, t - T.near, LILAC); cut(c, t - light(), INK); }
    if (show === 'hero') { hero(c, t, n); cut(c, t, INK); }
    if (show === 'stow') { if (t < CUT) hero(c, 9, n); else if (t < STOW) theCase(c, t - CUT, n); cut(c, t - CUT, LILAC); cut(c, t - STOW, LILAC); }
    if (show === 'case') { if (t >= CUT || calm) theCase(c, 9, -1); cut(c, t - CUT, INK); }
    if (show === 'shut') { if (t < CUT) theCase(c, 9, -1); cut(c, t - CUT, LILAC); }
  }
  function cut(c, u, col) { // a blade cuts from one picture to the next, u = 0 is the moment nothing else is seen
    const k = 1 - Math.abs(u) / CUT; if (k <= 0 || calm) return; const l = Math.hypot(W, H);
    c.save(); c.translate(W / 2, H / 2); c.rotate(-.2); c.fillStyle = col; c.fillRect(-l, -l * .62 * k, l * 2, l * 1.24 * k); c.restore();
  }
  function stow(after) { then = after; if (calm) return done(); to('stow'); }
  function done() { const f = then; then = null; if (calm) to(null); else to('shut', CUT); f?.(); }
  function shut() { if (show !== 'case') return; $('poster').inert = $('sound').inert = false; if (calm) to(null); else { to('shut'); sfx.whoosh(); } $('orders').focus({ preventScroll: true }); }
  function chip() { $('orders').firstElementChild.style.backgroundImage = medal(); }
  function medal() { const w = earned(), k = mine(); return picture(['order', w, k.name, !!letter], 34, 40, c => { c.translate(17, 26); c.scale(.094, .094); order(c, Math.max(0, w - 1), k, w ? {} : { flat: '#8a80a6' }); }); }

  $('orders').onclick = () => { if (turn.on || show) return; wake(); sfx.whoosh(); $('poster').inert = $('sound').inert = true; to('case'); $('honour-close').focus({ preventScroll: true }); };
  $('honour-close').onclick = shut;
  // On the way a tap or a key goes straight to the end of it. Not at once: the hand is still on the buttons of the match.
  const skip = () => { if (show === 'rite' && t > T.from + .7) { to('hero'); return true; } if (show === 'stow' && t > CUT) { done(); return true; } return show === 'wait' || show === 'rite' || show === 'stow' || show === 'shut'; };
  addEventListener('pointerdown', e => { if (show && show !== 'hero' && show !== 'case') skip(); }, true);
  addEventListener('keydown', e => {
    if (!show || e.repeat || e.ctrlKey || e.metaKey) return;
    if (show === 'case') { if (e.key === 'Escape') { e.preventDefault(); shut(); } return; }
    if (e.key !== 'Tab' && show !== 'hero' && skip()) { e.preventDefault(); e.stopPropagation(); }
  }, true);
  // Whatever comes next, the order is put away first. Online the other one hears about the rematch at once.
  $('menu').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || show !== 'hero') return;
    if (net && b.id === 'again') return stow(null);
    e.stopPropagation(); e.preventDefault(); stow(() => b.click());
  }, true);

  return {
    // A match counts once, and only if some of it was played on this page: a reload after the end must not count it again.
    playing() { open = true; const w = wins() + 1; if (AT.includes(w)) [w, ...SAYS.map(l => l[3])].forEach(learn); },
    won() { // returns what to say when this win earned an order
      if (!open) return ''; open = false; const w = wins() + 1; keep('finte-wins', w); chip(); n = AT.indexOf(w); if (n < 0 || wins() !== w) return ''; to('wait'); return tr('Your {n}th win.', { n: w });
    },
    lost() { open = false; },
    clear() { if (show && show !== 'case' && show !== 'shut') { then = null; to(null); } }, // the next match has begun
    chip,
    get covers() { return show === 'hero' || show === 'rite' && t > T.from + CUT || show === 'stow' && t < STOW || show === 'case' && (calm || t > CUT); }, // nothing of the arena is seen
    tick(dt) {
      if (!show) return; t += dt; if (!hears.sound || !hears.voice) hush(); while (cues.length && cues[0][0] <= t) cues.shift()[1]();
      if (show === 'wait' && t >= WAIT) calm ? to('hero', 9) : to('rite', T.from);
      else if (show === 'rite' && t >= light()) to('hero');
      else if (show === 'stow' && t >= STOW && then) { const f = then; then = null; to('shut', CUT); f(); } // the other half of the cut opens on what comes next
      else if (show === 'stow' && t >= STOW + CUT || show === 'shut' && t >= CUT * 2) to(null);
      paint();
    },
    resize: paint,
  };
})();
