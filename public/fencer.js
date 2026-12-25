// One skeleton for both fencers. A pose is a flat list of numbers, so any two poses blend.
// Units: a fencer is about 380 tall. x points forward, y points up, 0 is the floor.
const POSES = {
  guard:   { x: 0,    hx: -5,  hy: 166, lean: 5,   ff: 80,  fy: 0,  bf: -80, by: 0,  ax: 90,  ay: -36, bx: -84,  bh: 34,  bl: 9 },
  lunge:   { x: 0,    hx: 85,  hy: 122, lean: 25,  ff: 205, fy: 0,  bf: -62, by: 0,  ax: 122, ay: 6,   bx: -112, bh: -34, bl: -3 },
  parry:   { x: -24,  hx: -14, hy: 160, lean: -3,  ff: 78,  fy: 0,  bf: -84, by: 0,  ax: 76,  ay: -22, bx: -84,  bh: 40,  bl: 66 },
  riposte: { x: -44,  hx: 14,  hy: 156, lean: 14,  ff: 92,  fy: 0,  bf: -84, by: 0,  ax: 122, ay: -4,  bx: -100, bh: 0,   bl: -4 },
  feint:   { x: 14,   hx: 18,  hy: 158, lean: 15,  ff: 112, fy: 16, bf: -76, by: 0,  ax: 116, ay: 8,   bx: -92,  bh: 24,  bl: 7 },
  dip:     { x: 22,   hx: 22,  hy: 150, lean: 17,  ff: 116, fy: 0,  bf: -74, by: 0,  ax: 92,  ay: -46, bx: -92,  bh: 20,  bl: -24 },
  hop:     { x: -80,  hx: -22, hy: 178, lean: -8,  ff: 50,  fy: 26, bf: -76, by: 18, ax: 74,  ay: -30, bx: -72,  bh: 44,  bl: 24 },
  retreat: { x: -150, hx: -14, hy: 158, lean: -5,  ff: 76,  fy: 0,  bf: -88, by: 0,  ax: 84,  ay: -40, bx: -84,  bh: 34,  bl: 14 },
  hit:     { x: -22,  hx: -14, hy: 158, lean: -17, ff: 80,  fy: 0,  bf: -88, by: 0,  ax: 78,  ay: -54, bx: -88,  bh: 58,  bl: 46 },
  hitLow:  { x: 0,    hx: 62,  hy: 130, lean: 3,   ff: 200, fy: 0,  bf: -66, by: 0,  ax: 92,  ay: 30,  bx: -100, bh: 24,  bl: 42 },
  none:    { x: 0,    hx: -4,  hy: 172, lean: 1,   ff: 66,  fy: 0,  bf: -66, by: 0,  ax: 54,  ay: -84, bx: -56,  bh: -64, bl: -34 },
  // after a heavy hit, and after the match
  kneel:   { x: -10,  hx: -10, hy: 110, lean: 24,  ff: 70,  fy: 0,  bf: -105, by: 4, ax: 52,  ay: -74, bx: -46,  bh: -78, bl: -39, kb: 1 },
  fall:    { x: -56,  hx: -60, hy: 50,  lean: -30, ff: 66,  fy: 0,  bf: 18,  by: 0,  ax: 74,  ay: 44,  bx: -52,  bh: -100, bl: 58, kb: 1 },
  salute:  { x: 0,    hx: 0,   hy: 186, lean: 0,   ff: 34,  fy: 0,  bf: -36, by: 0,  ax: 48,  ay: 6,   bx: -34,  bh: -96, bl: 87 },
  raise:   { x: 0,    hx: 0,   hy: 178, lean: 3,   ff: 58,  fy: 0,  bf: -58, by: 0,  ax: 96,  ay: -14, bx: -70,  bh: -40, bl: 42 },
  tap:     { x: 6,    hx: 4,   hy: 174, lean: 6,   ff: 64,  fy: 0,  bf: -60, by: 0,  ax: 104, ay: -20, bx: -74,  bh: -30, bl: 15 },
};
for (const k in POSES) POSES[k].kb ??= -1; // which way the back knee bends
const BLADE = 205, TORSO = 122, RAD = Math.PI / 180;
const shoulderOf = p => [p.hx + TORSO * Math.sin(p.lean * RAD), p.hy + TORSO * Math.cos(p.lean * RAD)];
const chestOf = p => { const s = shoulderOf(p); return [p.x + s[0] * .8 + p.hx * .2 + 24, p.hy + (s[1] - p.hy) * .72]; };
const handOf = p => { const s = shoulderOf(p); return [s[0] + p.ax, s[1] + p.ay]; };
const tipOf = p => { const h = handOf(p); return [p.x + h[0] + BLADE * Math.cos(p.bl * RAD), h[1] + BLADE * Math.sin(p.bl * RAD)]; };

// Two-bone IK: where the knee or elbow goes. side picks the bend direction.
function joint(a, b, l1, l2, side) {
  const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.min(Math.hypot(dx, dy), l1 + l2 - .5);
  const t = Math.atan2(dy, dx) + side * Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))));
  return [a[0] + l1 * Math.cos(t), a[1] + l1 * Math.sin(t)];
}

// col: { suit, armF, armB, legs, shin, shoe, light, blade, gap, pat, flag }, see dress() in kits.js. For the ceremony in orders.js also neck: paints what hangs round it, head: paints one without a mask, edge: an outline round the blade. pin: point (own space) the blade tip is stuck to.
function drawFencer(c, p, col, pin) {
  shade = col.shade || (x => x);
  const S = shoulderOf(p), H = [p.hx, p.hy], hand = handOf(p), back = [S[0] + p.bx - 8, S[1] + p.bh - 10];
  const edge = () => { c.lineWidth = 9; c.strokeStyle = col.gap; c.lineJoin = 'round'; c.stroke(); };
  const fill = f => { c.fillStyle = f; c.fill(); };
  const path = (pts) => { c.beginPath(); pts.forEach((q, i) => i ? c.lineTo(...q) : c.moveTo(...q)); c.closePath(); };

  const solid = (rim, f) => { c.lineWidth = 9; c.strokeStyle = col.gap; c.lineJoin = 'round'; c.stroke(rim); c.fillStyle = f; c.fill(rim); };
  // A pattern inside a part of the body. The cloth under it would shine through along the rim as a thin line of another colour, so the outline goes over the rim once more.
  const print = (rim, paint) => { c.save(); c.clip(rim); paint(c); c.restore(); c.lineWidth = 2; c.strokeStyle = col.gap; c.stroke(rim); };

  // Tapered limb from circle a,ra to circle b,rb. The sides touch both circles, so there is no corner where they meet.
  function limb(a, ra, b, rb, color, pat, square) {
    const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.atan2(dy, dx), q = Math.acos(Math.max(-1, Math.min(1, (ra - rb) / (Math.hypot(dx, dy) || 1))));
    const rim = new Path2D();
    rim.arc(...a, ra, t + q, t - q);
    if (square) { rim.lineTo(b[0] + rb * Math.cos(t - q), b[1] + rb * Math.sin(t - q)); rim.lineTo(b[0] + rb * Math.cos(t + q), b[1] + rb * Math.sin(t + q)); }
    else rim.arc(...b, rb, t - q, t + q);
    rim.closePath(); solid(rim, color);
    if (pat) print(rim, g => { g.translate(...a); g.rotate(t); pat(g, 'limb', col); });
  }
  function leg(fx, fy, side, bend) {
    const ankle = [fx, fy + 20], hip = [H[0] + side * 9, H[1]], k = joint(hip, ankle, 98, 96, bend);
    limb(k, 15, ankle, 10, col.shin, col.pat, true);
    limb(hip, 25, k, 18, col.legs, col.thigh && col.pat);
    path([[fx - 17, fy], [fx - 19, fy + 17], [fx - 13, fy + 25], [fx + 11, fy + 25], [fx + 17, fy + 17], [fx + 43, fy + 10], [fx + 46, fy + 1]]);
    edge(); fill(col.shoe);
  }

  // back arm
  const be = joint(S, back, 66, 62, 1);
  limb(be, 12, back, 9, col.armB, col.pat); limb(S, 18, be, 13, col.armB, col.pat);
  c.beginPath(); c.arc(...back, 11, 0, 7); edge(); fill(col.light);

  leg(p.bf, p.by, -1, p.kb); leg(p.ff, p.fy, 1, 1);

  // torso, neck and head share one rotated space
  c.save(); c.translate(...H); c.rotate(-p.lean * RAD);
  c.beginPath(); c.moveTo(-8, 118); c.lineTo(20, 116); c.lineTo(24, 152); c.lineTo(-6, 150); c.closePath(); edge(); fill(col.light);
  const trunk = new Path2D(); trunk.moveTo(-6, -34); trunk.quadraticCurveTo(-34, -10, -31, 18); trunk.bezierCurveTo(-26, 48, -32, 78, -32, 100);
  trunk.bezierCurveTo(-32, 120, -18, 134, 2, 134); trunk.bezierCurveTo(20, 134, 33, 116, 33, 92); trunk.quadraticCurveTo(31, 52, 29, 16);
  trunk.quadraticCurveTo(24, -12, -6, -34); trunk.closePath(); solid(trunk, col.suit);
  if (col.pat) print(trunk, g => col.pat(g, 'body', col));
  if (col.neck) col.neck(c);
  c.translate(8, 174); c.rotate((p.lean * .75 + (p.look || 0)) * RAD);
  if (col.head) { col.head(c); c.restore(); } else {
  const mask = new Path2D(); mask.ellipse(0, 0, 31, 36, 0, 0, 7); solid(mask, col.suit);
  print(mask, () => {
  c.beginPath(); c.moveTo(4, 40); c.lineTo(-3, -40); c.lineTo(50, -40); c.lineTo(50, 40); c.closePath();
  if (col.flag) { c.save(); c.scale(1, -1); FLAGS[col.flag](c, 64, 74); c.restore(); } else fill(col.light);
  c.lineWidth = 2.6; c.strokeStyle = col.gap; c.beginPath();
  c.moveTo(4, 40); c.lineTo(-3, -40);
  c.save(); c.beginPath(); c.moveTo(4, 40); c.lineTo(-3, -40); c.lineTo(50, -40); c.lineTo(50, 40); c.clip();
  c.beginPath(); for (let i = -90; i < 90; i += 9) { c.moveTo(i, -40); c.lineTo(i + 46, 40); c.moveTo(i + 46, -40); c.lineTo(i, 40); }
  c.stroke(); c.restore();
  c.lineWidth = 4; c.beginPath(); c.moveTo(4, 40); c.lineTo(-3, -40); c.stroke();
  }); c.restore(); }

  // blade: straight, or bent when the tip is stuck in a target
  let tip = [hand[0] + BLADE * Math.cos(p.bl * RAD), hand[1] + BLADE * Math.sin(p.bl * RAD)], sag = p.flex || 0;
  if (pin) {
    const dx = pin[0] - hand[0], dy = pin[1] - hand[1], d = Math.hypot(dx, dy), r = Math.min(1, (BLADE + 14) / d);
    tip = [hand[0] + dx * r, hand[1] + dy * r];
    sag = d < BLADE ? Math.min(70, 2 * Math.sqrt(.375 * d * (BLADE - d))) : 0;
  }
  c.beginPath(); c.moveTo(...hand); c.quadraticCurveTo((hand[0] + tip[0]) / 2, (hand[1] + tip[1]) / 2 + sag, ...tip); c.lineCap = 'round';
  if (col.edge) { c.lineWidth = 15; c.strokeStyle = col.gap; c.stroke(); }
  c.lineWidth = 5.5; c.strokeStyle = col.blade; c.stroke();
  c.beginPath(); c.arc(...tip, 4.5, 0, 7); fill(col.blade);

  // front arm, glove, guard
  const e = joint(S, hand, 63, 62, -1), t = Math.atan2(hand[1] - e[1], hand[0] - e[0]);
  const cuff = [hand[0] - 30 * Math.cos(t), hand[1] - 30 * Math.sin(t)];
  // The forearm is so short between the elbow and the glove that only its corners would peek out, as specks beside the hand. It is painted only when the arm is stretched further than it can reach.
  const far = Math.hypot(hand[0] - S[0], hand[1] - S[1]) > 125; limb(e, 15, cuff, 13, far ? col.armF : col.gap, far && col.pat, true); limb(S, 23, e, 16, col.armF, col.pat);
  limb(cuff, 14, hand, 10, col.light, false, true);
  c.save(); c.translate(...hand); c.rotate(pin ? Math.atan2(tip[1] - hand[1], tip[0] - hand[0]) : p.bl * RAD);
  c.beginPath(); c.moveTo(-6, -19); c.quadraticCurveTo(16, 0, -6, 19); c.quadraticCurveTo(-1, 0, -6, -19); c.closePath(); edge(); fill(col.blade);
  c.restore();
}
