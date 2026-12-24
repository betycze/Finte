// The way to the final, a film of fourteen seconds between Fight and the first exchange: the two of you come out of the dark, walk under the blades of the four who are out, and salute.
// Every shot is a function of t. The last one glides to where the arena stands, so the match begins under it. A tap or a key goes straight there.
const entrance = (() => {
  const T = { dark: 0, faces: 2.5, arch: 4.4, bow: 8.3, hall: 10, slam: 11.7, match: 12.6, open: 12.8, fade: 13.2, end: 13.5 }, SLASH = .3; // seconds. The recorded sound keeps to the same times, see tools/entrance.cjs
  const NIGHT = '#08070a', ease = k => inOut(clamp01(k)), part = (t, a, b) => clamp01((t - a) / (b - a)), mix = (a, b, k) => a + (b - a) * k, mixed = (a, b, k) => { const o = {}; for (const n in b) o[n] = mix(a[n] ?? 0, b[n], k); return o; };
  const el = $('film'), c = el.getContext('2d');
  let on = false, t = 0, cast = null, then = null, begun = false;

  // The picture is about 720 units tall and the action is round x = 640. L, R, U, D: what is seen of it, bar: the black above and below. An upright phone sees less to the sides and more of the height.
  let S = 1, L = 0, R = 1280, U = 0, D = 720, bar = 70, tall = false;
  const CY = () => tall ? 372 : 360;
  function frameIt() {
    tall = H > W; S = tall ? Math.min(W / 560, H / 900) : Math.min(H / 720, W / 1180);
    L = 640 - W / 2 / S; R = 640 + W / 2 / S; U = CY() - H / 2 / S; D = CY() + H / 2 / S; bar = tall ? (D - U) * .09 : (D - U - 580) / 2;
  }
  const rect = (x, y, w, h, k) => { c.fillStyle = k; c.fillRect(x, y, w, h); }, all = k => rect(L, U, R - L, D - U, k), shape = (k, ...p) => { c.fillStyle = k; c.beginPath(); p.forEach(q => c.lineTo(...q)); c.closePath(); c.fill(); };
  const flat = k => ({ suit: k, armF: k, armB: k, legs: k, shin: k, shoe: k, light: k, blade: k, gap: k });
  const side = (kit, x, y, z, face, pose, dim = 0, col) => { c.save(); c.translate(x, y); c.scale(z * face, -z); drawFencer(c, { ...pose, x: 0 }, col || { ...dress(kit, face, dim), gap: NIGHT }); c.restore(); };

  // A fencer from the front or from behind, walking. ph: where in the step. out: on which side of the screen the sword is.
  function facing(kit, x, y, z, ph, { back = false, dark = 0, out = 1, lean = 44 } = {}) {
    const col = { ...dress(kit, 1, dark), gap: NIGHT }, I = NIGHT; shade = col.shade;
    c.save(); c.translate(x + Math.sin(ph) * 5 * z, y); c.scale(z, -z); const up = Math.abs(Math.cos(ph)) * 7;
    const edge = () => { c.lineWidth = 9; c.strokeStyle = I; c.lineJoin = 'round'; c.stroke(); }, fill = k => { c.fillStyle = k; c.fill(); };
    const limb = (a, ra, b, rb, k, pat) => { const t = Math.atan2(b[1] - a[1], b[0] - a[0]), q = Math.PI / 2; c.beginPath(); c.arc(...a, ra, t + q, t - q); c.arc(...b, rb, t - q, t + q); c.closePath(); edge(); fill(k); if (pat) { c.save(); c.clip(); c.translate(...a); c.rotate(t); pat(c, 'limb', col); c.restore(); } };
    const legs = [-1, 1].map(s => { const w = ph + (s > 0 ? Math.PI : 0); return { s, fwd: Math.sin(w), lift: Math.max(0, Math.cos(w)) * 34 }; }).sort((a, b) => (a.fwd - b.fwd) * (back ? -1 : 1)); // the far one first
    for (const { s, fwd, lift } of legs) {
      const near = back ? -fwd : fwd, foot = [s * 27, 20 - near * 9 + lift], hip = [s * 19, 182 + up], knee = [s * (27 + lift * .2), 100 - near * 5 + lift * .75 + up * .5];
      limb(knee, 17, foot, 12, col.shin, col.pat); limb(hip, 28, knee, 20, col.legs, col.thigh && col.pat);
      c.beginPath(); c.ellipse(foot[0] + s * 3, foot[1] - 11, 18, back ? 11 + lift * .25 : 13, 0, 0, 7); edge(); fill(col.shoe);
    }
    const arm = s => { const w = Math.sin(ph + (s > 0 ? 0 : Math.PI)) * 7, sh = [s * 44, 290 + up], e = [s * 66, 236 + up], h = [s * (s === out ? 72 : 60), 186 + up + w], armed = s === out;
      if (armed) { const tip = [h[0] + out * lean, h[1] - 168]; c.lineCap = 'round'; c.beginPath(); c.moveTo(...h); c.lineTo(...tip); c.lineWidth = 14; c.strokeStyle = I; c.stroke(); c.lineWidth = 6; c.strokeStyle = col.blade; c.stroke(); }
      limb(e, 16, h, 12, s === out ? col.armF : col.armB, col.pat); limb(sh, 23, e, 17, s === out ? col.armF : col.armB, col.pat);
      c.beginPath(); c.arc(...h, 14, 0, 7); edge(); fill(col.light); if (armed) { c.beginPath(); c.ellipse(h[0] + out * 3, h[1] - 12, 22, 10, out * .25, 0, 7); edge(); fill(col.blade); } };
    if (back) { arm(-1); arm(1); }
    c.save(); c.translate(0, up); c.beginPath(); c.moveTo(-18, 318); c.lineTo(18, 318); c.lineTo(22, 290); c.lineTo(-22, 290); c.closePath(); edge(); fill(col.light);
    c.beginPath(); c.moveTo(0, 146); c.quadraticCurveTo(-40, 162, -37, 206); c.quadraticCurveTo(-34, 246, -52, 284); c.quadraticCurveTo(-52, 312, -20, 314); c.lineTo(20, 314); c.quadraticCurveTo(52, 312, 52, 284); c.quadraticCurveTo(34, 246, 37, 206); c.quadraticCurveTo(40, 162, 0, 146); c.closePath(); edge(); fill(col.suit);
    c.save(); c.clip(); if (col.pat) { c.save(); c.translate(0, 186); col.pat(c, 'body', col); c.restore(); } if (back) { c.lineWidth = 4; c.strokeStyle = I; c.beginPath(); c.moveTo(0, 330); c.lineTo(0, 140); c.stroke(); } c.restore();
    // the mask
    c.translate(0, 348); c.beginPath(); c.ellipse(0, 0, 33, 38, 0, 0, 7); edge(); fill(col.suit); if (col.flag) { c.save(); c.clip(); c.scale(1, -1); FLAGS[col.flag](c, 68, 78); c.restore(); }
    if (back) { c.lineWidth = 7; c.strokeStyle = I; c.beginPath(); c.moveTo(-34, -6); c.quadraticCurveTo(0, -20, 34, -6); c.stroke(); }
    else { c.beginPath(); c.ellipse(0, -3, 25, 31, 0, 0, 7); if (!col.flag) fill(col.light); c.save(); c.clip(); c.lineWidth = 2.6; c.strokeStyle = I; c.beginPath(); for (let i = -90; i < 90; i += 9) { c.moveTo(i, -40); c.lineTo(i + 46, 40); c.moveTo(i + 46, -40); c.lineTo(i, 40); } c.stroke(); c.restore(); c.beginPath(); c.ellipse(0, -3, 25, 31, 0, 0, 7); c.lineWidth = 4; c.strokeStyle = I; c.stroke(); }
    c.restore(); if (!back) { arm(-1); arm(1); }
    c.restore();
  }

  // ---------- the corridor: X across, Y up, Z away from the camera ----------
  const F = 900, HOR = 372, FAR = 4300, at = (X, Y, Z, eye) => { const s = F / Z; return [640 + X * s, HOR + (eye - Y) * s, s]; };
  function corridor(cam, glow, eye) {
    all('#0d0b11'); const q = (k, ...p) => shape(k, ...p.map(v => at(...v, eye))), N = 60, E = FAR - cam, w = 330;
    q('#1a1722', [-430, 0, N], [430, 0, N], [430, 0, E], [-430, 0, E]);
    for (let z = FAR - 400; z > cam + N; z -= 420) { const a = z - cam, b = Math.max(N, a - 170); for (const s of [-430, 430]) { q('#1d1927', [s, 0, b], [s, 1400, b], [s, 1400, a], [s, 0, a]); if (glow) q('#4a3f70', [s, 0, a], [s, 1400, a], [s * .935, 1400, a], [s * .935, 0, a]); } } // pillars
    if (glow) { // the hall at the end, and people waiting in its light
      q('#17141e', [-430, 0, E], [430, 0, E], [430, 1100, E], [-430, 1100, E]); q(LILAC, [-w, 0, E], [w, 0, E], [w, 760, E], [-w, 760, E]); c.fillStyle = '#8d76dd';
      for (let i = -5; i < 6; i++) { const [x, y, s] = at(i * 62, 0, E, eye); c.beginPath(); c.arc(x, y - (205 + i * i * 37 % 40) * s, 27 * s, 0, 7); c.fill(); c.beginPath(); c.ellipse(x, y - 90 * s, 46 * s, 90 * s, 0, 0, 7); c.fill(); }
      q('#3b3258', [-w, 0, E], [w, 0, E], [w * .95, 0, Math.max(N, E - 1500)], [-w * .95, 0, Math.max(N, E - 1500)]);
    }
    q(glow ? '#4b4170' : '#25212e', [-150, 0, N], [150, 0, N], [150, 0, E], [-150, 0, E]); for (const s of [-1, 1]) q(glow ? BONE : '#5b5470', [s * 150, 0, N], [s * 158, 0, N], [s * 158, 0, E], [s * 150, 0, E]);
    for (let z = Math.ceil((cam + N) / 300) * 300; z < FAR; z += 300) { const a = z - cam; q(glow ? '#6d5fa3' : '#38323f', [-150, 0, a], [150, 0, a], [150, 0, a + 12], [-150, 0, a + 12]); }
  }
  const PACE = Math.PI * 1.9, two = f => cast.two.forEach((k, i) => f(k, i ? 1 : -1)); // you on the left, the other one on the right

  function dark() { // a door opens far behind them, and they come out of its light towards us
    const eye = 150, z = mix(2300, 760, (t / T.faces) ** .9), door = 2900 + t * 60, open = ease(part(t, .1, 1)), w = 300 * open, near = 60, dim = mix(2.15, .15, ease(part(t, .7, 2.1)));
    const q = (k, ...p) => shape(k, ...p.map(v => at(...v, eye))), spread = 2.6; // how much wider the light is when it reaches us
    corridor(-t * 60, false, eye); q('#0d0b11', [-430, 0, door], [430, 0, door], [430, 1400, door], [-430, 1400, door]); q(LILAC, [-w, 0, door], [w, 0, door], [w, 720, door], [-w, 720, door]);
    c.save(); c.beginPath(); for (const v of [[-w, 0, door], [w, 0, door], [w * spread, 0, near], [-w * spread, 0, near]]) c.lineTo(...at(...v, eye)); c.clip(); // on the floor
    q('#2b2540', [-430, 0, near], [430, 0, near], [430, 0, door], [-430, 0, door]); q('#4b4170', [-150, 0, near], [150, 0, near], [150, 0, door], [-150, 0, door]); for (const s of [-1, 1]) q('#b5a9d6', [s * 150, 0, near], [s * 158, 0, near], [s * 158, 0, door], [s * 150, 0, door]);
    for (const s of [-1, 1]) { const from = z + 70, long = (door - near) / (door - from); q('#1a1722', [s * 76 - 33, 0, from], [s * 76 + 33, 0, from], [(s * 76 + 33) * long, 0, near], [(s * 76 - 33) * long, 0, near]); } c.restore(); // their shadows fall away from the door
    two((kit, s) => { const [x, y, k] = at(s * 78, 0, z, eye); facing(kit, x, y, k, t * PACE + (s > 0 ? .9 : 0), { dark: dim, out: s }); });
  }
  function faces() { // face to face, a blade between them
    const u = t - T.faces, k = out(clamp01(u / .32)), drift = u / (T.arch - T.faces) * 34, [me, foe] = cast.two, pose = { ...POSES.guard, ax: 60, ay: -120, bl: -60 }, bg = (kit, k) => mixHex(kit.main, INK, k);
    const A = tall ? [R, CY() - 110] : [700, U], B = tall ? [L, CY() + 110] : [580, D], mine = tall ? [[L, D], [R, D]] : [[L, D], [L, U]], other = tall ? [[L, U], [R, U]] : [[R, D], [R, U]];
    const half = (corners, paint) => { c.save(); c.beginPath(); [A, B, ...corners].forEach(q => c.lineTo(...q)); c.clip(); paint(); c.restore(); };
    half(mine, () => { all(bg(me, .74)); shape(bg(me, .64), [L, U], [330, U], [560, D], [L, D]); side(me, mix(L - 520, tall ? 500 : 262, k) + drift, tall ? 1720 : 1470, tall ? 3.2 : 3.6, 1, pose); });
    half(other, () => { all(bg(foe, .74)); shape(bg(foe, .64), [R, U], [tall ? 700 : 960, U], [760, D], [R, D]); side(foe, mix(R + 520, tall ? 780 : 1018, k) - drift, tall ? 1190 : 1470, tall ? 3.2 : 3.6, -1, pose); });
    const l = part(u, .1, .3), e = [mix(A[0], B[0], l), mix(A[1], B[1], l)], w = tall ? [0, 5] : [5, 0]; shape(BONE, [A[0] - w[0], A[1] - w[1]], [A[0] + w[0], A[1] + w[1]], [e[0] + w[0], e[1] + w[1]], [e[0] - w[0], e[1] - w[1]]);
  }
  function names() {
    c.font = `700 ${Math.max(28, 13 / S)}px Archivo, "Helvetica Neue", Arial, sans-serif`; c.fillStyle = BONE; c.textBaseline = 'middle'; c.globalAlpha = ease(part(t, T.faces + .3, T.faces + .6));
    c.textAlign = 'left'; c.fillText(cast.names[0], L + (tall ? 28 : 60), D - bar / 2); c.textAlign = 'right'; c.fillText(cast.names[1], R - (tall ? 28 : 60), tall ? U + bar / 2 : D - bar / 2); c.globalAlpha = 1;
  }
  const REST = { ...POSES.salute, bl: -62, ay: -60, ax: 40 }, ARCH = { ...POSES.salute, ax: 86, ay: 70, bl: 38, bx: -40, bh: -84 }, STAND = [1500, 2250], RAISE = [5.05, 5.75];
  function arch() { // behind them, under the blades of the beaten. These stand so far apart that nobody touches them on the way past, or they would jump from behind the two to the front
    const u = t - T.arch, eye = 215, cam = u * 270 + 100, ahead = mix(780, 1130, ease(u / (T.bow - T.arch))), list = [[ahead, () => two((kit, s) => { const [x, y, k] = at(s * 54, 0, ahead, eye); facing(kit, x, y, k, t * PACE + (s > 0 ? .9 : 0), { back: true, dark: .25, out: s, lean: 2 }); })]];
    corridor(cam, true, eye);
    STAND.forEach((far, i) => { const z = far - cam; if (z > 130) list.push([z, () => {
      const since = t - RAISE[i] - .3, pose = mixed(REST, ARCH, ease(part(t, RAISE[i], RAISE[i] + .3))), hit = part(since, -.03, .13); if (since > 0) pose.bl += Math.sin(since * 40) * 5 * Math.exp(-since * 7);
      [-1, 1].forEach((s, j) => { const [x, y, k] = at(s * 238, 0, z, eye); side(cast.beaten[i * 2 + j], x, y, k, -s, pose, .35 + i * .25); });
      if (hit > 0 && hit < 1) { const [x, y, k] = at(0, 496, z, eye); c.fillStyle = BONE; c.beginPath(); for (let n = 0; n < 16; n++) { const r = (n % 2 ? 20 : n % 4 ? 46 : 68) * k * (1 - hit * .7), a = n * .3927 + .2; c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } c.fill(); }
    }]); });
    list.sort((a, b) => b[0] - a[0]).forEach(q => q[1]());
  }
  function bow() { // the one you beat last goes down on a knee, the two of you pass in front
    const u = t - T.bow, k = ease(part(u, .25, 1.05)); all('#17141e');
    for (let i = -2; i < 7; i++) rect(i * 400 - 90 - u * 14, U, 150, D - U, '#211d2b'); shape('#2f2742', [700, U], [860, U], [1180, 720], [420, 720]); rect(L, 640, R - L, D - 640, '#0d0b11');
    side(cast.beaten[0], tall ? 680 : 730, mix(860, 648, k), 1.62 + u * .05, -1, { ...mixed(POSES.salute, { ...POSES.kneel, look: 16, ax: 66, ay: 2, bl: 86 }, k), kb: k > .5 ? 1 : -1 });
    [.35, .75].forEach((o, i) => { const w = Math.sin(u * 11 + i * 2); side(cast.two[0], mix(-500, 1900, part(u, o - .25, o + 1.15)), 1080, 3, 1, { ...POSES.guard, hy: 184, ff: 34 + 46 * w, bf: -34 - 46 * w, fy: 14 * Math.max(0, w), by: 14 * Math.max(0, -w), ax: 60, ay: -70, bl: -20, bx: -50, bh: -70 }, 0, flat(mixHex(cast.two[i].main, NIGHT, .86))); });
  }
  function hall() { // the piste. At the end it is where the arena has it, and as big
    const u = t - T.hall, slam = t - T.slam, flash = slam > 0 && slam < .14, home = begun ? ease(part(t, T.match + .05, T.fade)) : 0;
    const z = mix(mix(.8, .92, ease(u / 3.4)) * (tall ? .76 : 1), base / S, home), y = mix(tall ? 640 : 560, (floor - H / 2) / S + CY(), home), X = v => 640 + v * z, wide = mix(620, GAP / 2, ease(u / 1.25));
    all(flash ? LILAC : INK); if (!flash) for (const s of [-1, 1]) { const x = X(s * wide); shape('#2a2339', [x + s * 90 * z - 30, U], [x + s * 90 * z + 30, U], [x + 175 * z, y], [x - 175 * z, y]); }
    if (!flash) { const up = ease(slam / .3); c.fillStyle = c.strokeStyle = '#1f1b28'; c.lineCap = 'round'; c.lineWidth = 15 * z;
      for (let i = -32; i < 33; i++) { const j = Math.abs(i * i * 7 + i), x = X(i * 60 + j * 37 % 23), r = (24 + j * 29 % 9) * z, h = y - (178 + j * 53 % 34 + Math.abs(Math.sin(t * 8 + i * 1.3)) * 24 * up) * z; c.beginPath(); c.arc(x, h, r, 0, 7); c.fill(); c.beginPath(); c.ellipse(x, h + 92 * z, r * 1.9, 66 * z, 0, 0, 7); c.fill(); if (i % 3 === 0) { c.beginPath(); for (const s of [-1, 1]) { c.moveTo(x + s * 24 * z, h + 60 * z); c.lineTo(x + s * (32 + 6 * Math.sin(t * 7 + i)) * z, h - 48 * z); } c.stroke(); } } }
    rect(L, y - 88 * z, R - L, 88 * z, flash ? '#a08aec' : '#24202d'); const E = END, knee = { ...POSES.kneel, ax: 58, ay: -20, bl: 84, look: 12 };
    if (tall) cast.beaten.forEach((k, i) => side(k, X([-185, -62, 62, 185][i]), y - 84 * z, z * .62, i < 2 ? 1 : -1, knee, 1.1)); // no room at the sides, so they kneel behind
    rect(L, y, R - L, D - y, NIGHT); rect(X(-E), y, 2 * E * z, 26 * z, '#3a3643'); for (const x of [-E, E - STEP]) rect(X(x), y, STEP * z, 22 * z, '#5b5470'); rect(X(-E), y, 2 * E * z, 4 * z, BONE); for (const s of [-1, 1]) rect(X(s * E - 4), y - 36 * z, 8 * z, 62 * z, BONE); rect(X(-4), y, 8 * z, 26 * z, BONE);
    if (!tall) cast.beaten.forEach((k, i) => side(k, X([-640, -490, 490, 640][i]), y - 5 * z, z * .86, i < 2 ? 1 : -1, knee, .9));
    const w = Math.sin(t * 11), walk = { ...POSES.guard, hy: 180, lean: 4, ff: 40 + 34 * w, bf: -40 - 34 * w, fy: 16 * Math.max(0, w), by: 16 * Math.max(0, -w), ax: 62, ay: -70, bl: -22, bx: -60, bh: -60 };
    const pose = t > T.match ? mixed(POSES.salute, POSES.guard, ease(part(t, T.match, T.fade - .1))) : u < 1.25 ? walk : mixed(walk, POSES.salute, ease(part(u, 1.25, 1.6)));
    two((kit, s) => side(kit, X(s * wide), y, z, -s, pose, 0, flash ? { ...inkPrint(kit, -s), gap: LILAC, blade: INK } : { ...dress(kit, -s), gap: INK }));
    const gone = part(t, T.open, T.fade); if (slam > 0 && gone < 1) { const s = mix(1.5, 1, out(clamp01(slam / .16))) * (1 + slam * .02); c.save(); c.globalAlpha = 1 - ease(gone); c.translate(640, tall ? 210 : 196); c.scale(s, s); c.font = '400 150px "Ehmcke Federfraktur"'; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillStyle = flash ? INK : BONE; c.fillText('Final', 0, 40); c.restore(); }
  }

  function paint() {
    if (!on) return; const w = Math.round(W * dpr), h = Math.round(H * dpr); if (el.width !== w || el.height !== h) { el.width = w; el.height = h; }
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.globalAlpha = 1;
    if (t < 0) { const l = Math.hypot(W, H), k = 1 + t / SLASH; c.clearRect(0, 0, W, H); c.translate(W / 2, H / 2); c.rotate(-.2); return rect(-l, -l * .62 * k, l * 2, l * 1.24 * k, '#000'); } // a blade cuts the poster away
    frameIt(); c.setTransform(dpr * S, 0, 0, dpr * S, -L * S * dpr, -U * S * dpr); c.save();
    const slam = t - T.slam, sh = slam > 0 && slam < .4 ? 1 - slam / .4 : 0; if (sh) c.translate(Math.sin(t * 91) * 9 * sh, Math.cos(t * 77) * 6 * sh);
    (t < T.faces ? dark : t < T.arch ? faces : t < T.bow ? arch : t < T.hall ? bow : hall)(); c.restore();
    const b = bar * (1 - ease(part(t, T.open, T.fade))); rect(L, U - 1, R - L, b + 1, '#000'); rect(L, D - b, R - L, b + 1, '#000');
    if (t >= T.faces && t < T.arch) names();
    if (t < .35) { c.globalAlpha = 1 - t / .35; all('#000'); c.globalAlpha = 1; }
    el.style.opacity = 1 - part(t, T.fade, T.end);
  }

  // ---------- sound: one recording, and the film follows it ----------
  let tape = null, reel = null;
  function load() { tape ??= calm || fetch('entrance.mp3').then(r => r.arrayBuffer()).then(b => new OfflineAudioContext(2, 1, 44100).decodeAudioData(b)).then(b => { tape = b; }).catch(() => { tape = null; }); } // without it the film is silent
  function listen() {
    if (!reel && tape instanceof AudioBuffer && t >= 0 && !begun && audible() && ac.state === 'running') { const src = ac.createBufferSource(), vol = ac.createGain(); src.buffer = tape; src.connect(vol).connect(ac.destination); src.start(0, t); reel = { src, vol, from: ac.currentTime - t }; }
    if (!reel || ac.state !== 'running') return; const late = ac.currentTime - reel.from - t; if (late > .2) t += late; else t += late * .1;
  }
  function hush() { if (!reel) return; const { src, vol } = reel, now = ac.currentTime; reel = null; vol.gain.setTargetAtTime(0, now, .05); src.stop(now + .4); }

  return {
    get on() { return on; },
    get covers() { return on && t >= 0 && t < T.fade; }, // nothing behind it is seen
    load,
    // two: your kit and the other one's. beaten: the kits of the four who are out, first the one who bows. match: starts the match behind the film
    play(who, match) { cast = who; then = match; on = true; begun = false; t = -SLASH; load(); el.hidden = false; el.style.opacity = 1; sfx.whoosh(); paint(); },
    skip() { if (t < .4 || begun) return; hush(); t = T.match; sfx.clink(); }, // not at once: the hand is still on the button
    tick(dt) {
      if (!on) return; t += dt; listen();
      if (!begun && t >= T.match) { begun = true; const f = then; then = null; f(); }
      if (t >= T.end) { on = false; reel = null; el.hidden = true; return; }
      paint();
    },
    resize: paint,
  };
})();
