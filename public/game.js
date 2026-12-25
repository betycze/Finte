// ---------- setup ----------
const $ = id => document.getElementById(id);
const canvas = $('stage'), ctx = canvas.getContext('2d'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const NAMES = { lunge: 'Lunge', parry: 'Parry', feint: 'Feint', retreat: 'Retreat', none: 'Too late' };
const KEYS = { ArrowLeft: 'retreat', ArrowUp: 'parry', ArrowDown: 'feint', ArrowRight: 'lunge' };
const ICONS = {
  retreat: '<path d="M20 12H4M10 6l-6 6 6 6"/>',
  parry: '<path d="M5 21 19 3M8 6l9 11"/>',
  feint: '<path d="M3 8h9l-4 8h13M17 12l4 4-4 4"/>',
  lunge: '<path d="M2 12h19M15 6l6 6-6 6"/>',
  none: '<path d="M8 12h8"/>',
};
const icon = m => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[m]}</svg>`;
const GAP = 545;     // distance between the fencers
const STEP = 150;     // one step of ground
const END = GAP / 2 + 110 + STEP;  // the piste ends here
const SPEED = 0.78;   // pace of the exchange animation

var net = null; // the online duel, see online.js
var team = null; // the team relay, see team.js
var tale = null; // the lessons with Baldo, see coach.js
var cup = null; // the tournament, see cup.js
var choosing = false; // the screen where you pick a kit and an opponent, see pick.js
let match = newMatch(), foe = 0, phase = 'start', left = 0, picks = [null, null];

const showMoves = () => { $('moves').innerHTML = MOVES.map(m => `<button id="m-${m}" data-m="${m}">${icon(m)}${tr(NAMES[m])}<small></small></button>`).join(''); };
showMoves(); language.change(() => { showMoves(); hud(); });

// ---------- sound (all synthesized) ----------
let ac;
const hears = { sound: true, music: true, voice: true }; // what the player wants to hear. sound is all of it, the other two are parts of it
try { for (const k in hears) hears[k] = localStorage.getItem('finte-' + k) !== 'off'; } catch { }
function wake() { try { ac ??= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== 'running') ac.resume()?.catch(() => { }); /* an iPhone calls it 'interrupted' after a call or a locked screen */ } catch { } }
// How loud, 0 to 1, for the same three. Music and voice go through the volume of all sound.
const loud = { sound: 1, music: 1, voice: 1 }, bus = {};
try { for (const k in loud) { const v = parseFloat(localStorage.getItem(`finte-${k}-level`)); if (v > 0 && v <= 1) loud[k] = v; } } catch { }
const gainOf = k => loud[k] ** 2; // the ear hears half of the blade as about half as loud
function speaker(k = 'sound') { // where a sound goes instead of straight to the speakers
  if (!bus[k]) { bus[k] = ac.createGain(); bus[k].gain.value = gainOf(k); bus[k].connect(k === 'sound' ? ac.destination : speaker()); }
  return bus[k];
}
function setLevels() {
  for (const k in bus) bus[k].gain.setTargetAtTime(gainOf(k), ac.currentTime, .02);
  // An iPhone in silent mode mutes a page like this unless it says that it plays media (iOS 17 and later). That pauses music from other apps, so not with the sound off.
  try { if (navigator.audioSession) navigator.audioSession.type = hears.sound ? 'playback' : 'ambient'; } catch { }
}
// Back from another app an iPhone sometimes says that the sound is running while its clock stands still. Off and on again helps.
let checking = false;
function unstick() {
  if (checking || ac?.state !== 'running') return;
  const t = ac.currentTime; checking = true;
  setTimeout(() => { checking = false; if (ac.state === 'running' && ac.currentTime === t && !document.hidden) ac.suspend().then(() => ac.resume()).catch(() => { }); }, 400);
}
// Before the first tap the browser keeps sounds back, and they would all come at once with it.
const audible = () => ac && hears.sound && (ac.state === 'running' || navigator.userActivation?.hasBeenActive !== false);
function tone(f, dur, vol, type = 'sine', to = f, delay = 0) {
  if (!audible()) return;
  const t = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  o.connect(g).connect(speaker()); o.start(t); o.stop(t + dur);
}
function noise(dur, vol, freq, to = freq) {
  if (!audible()) return;
  const t = ac.currentTime, b = ac.createBuffer(1, ac.sampleRate * dur, ac.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = b; f.type = 'bandpass'; f.Q.value = 1.4; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  s.connect(f).connect(g).connect(speaker()); s.start();
}
const sfx = {
  tick: () => tone(620, .05, .06, 'triangle'),
  pick: () => tone(420, .08, .09, 'triangle', 640),
  whoosh: () => noise(.22, .35, 700, 2600),
  step: (v = 1) => { tone(105, .07, .16 * v, 'sine', 60); noise(.035, .1 * v, 420); },
  stomp: () => { tone(120, .13, .4, 'sine', 48); noise(.06, .3, 300); },
  fall: () => { tone(90, .22, .5, 'sine', 36); noise(.14, .35, 240); },
  heart: () => { tone(84, .13, .4, 'triangle', 52); tone(76, .15, .3, 'triangle', 46, .17); },
  crowd: big => { noise(big ? 2.2 : 1.1, big ? .3 : .17, 700, 1250); noise(big ? 1.8 : .8, big ? .16 : .08, 1700, 2300); },
  gasp: () => noise(.45, .13, 1500, 600),
  clink: () => { [2790, 4180, 6240].forEach((f, i) => tone(f, .75 - i * .15, .075, 'sine', f * .997)); noise(.03, .22, 6000); },
  clash: () => { [2310, 3470, 5120, 6890].forEach((f, i) => tone(f, .5 - i * .08, .09, 'sine', f * .995)); noise(.05, .5, 5000); },
  touch: () => { tone(150, .28, .6, 'sine', 45); noise(.07, .5, 900); [3100, 4650].forEach(f => tone(f, .7, .04)); tone(988, .5, .05, 'square', 988, .06); },
};

// ---------- animation ----------
const fencers = [0, 1].map(() => ({ pose: { ...POSES.guard }, q: [], tw: null, pin: false, trail: [], wob: 0, wt: 0, shown: null }));
const cam = { want: 1, x: 0, y: 150, z: 1, tx: 0, ty: 150, tz: 1 };
let scene = null, slow = 1, slowLeft = 0, shake = 0, clock = 0;
let freeze = 0, cheer = 0, tense = 0, beat = 0, stepAt = 0, bits = [], burst = null;
const clamp01 = t => Math.min(1, Math.max(0, t)), out = t => 1 - (1 - t) ** 3, inOut = t => t * t * (3 - 2 * t);

const go = (i, at, dur, pose, extra) => fencers[i].q.push({ at, dur, pose: { ...POSES[pose], ...extra } });
let ground = 0;      // where the pair stands on the piste
const worldX = (i, x) => ground + (i ? GAP / 2 - x : x - GAP / 2);
// How far forward attacker's root must be so the tip lands just inside the target.
const reach = (pose, targetPose) => GAP - chestOf(targetPose)[0] + 14 - tipOf({ ...POSES[pose], x: 0 })[0];

function buildScene(r) {
  const m = r.moves, ev = [], G = POSES;
  const at = (t, fn) => ev.push({ t, fn });
  let end = .9;
  if (r.both) {
    const x = (GAP + 14 - chestOf({ ...G.lunge, x: 0 })[0] - tipOf({ ...G.lunge, x: 0 })[0]) / 2;
    [0, 1].forEach(i => { go(i, 0, .2, 'lunge', { x }); });
    at(0, sfx.whoosh); at(.19, () => land(r, [0, 1])); end = .6;
  } else if (r.points[0] || r.points[1]) {
    const w = r.points[0] ? 0 : 1, l = 1 - w, slowFoe = m[l] === 'none';
    if (m[w] === 'lunge') {
      if (slowFoe) go(l, 0, .15, 'none'); else go(l, 0, .18, 'feint');
      go(w, .03, .2, 'lunge', { x: reach('lunge', slowFoe ? G.none : G.feint) });
      at(.03, sfx.whoosh); at(.22, () => { land(r, [w]); stomp(w); react(r, l, .22, 'hit'); }); end = .66;
    } else if (m[w] === 'parry') {
      const x = reach('lunge', G.guard) - 20;
      go(l, 0, .22, 'lunge', { x }); go(w, .03, .15, 'parry');
      at(0, sfx.whoosh);
      at(.18, () => { sfx.clash(); stomp(l); wobble(w, 14); wobble(l, 16); shake = 7; spark = { x: worldX(l, tipOf({ ...G.lunge, x })[0] - 40), y: 250, t: 0 }; go(l, .18, .1, 'lunge', { x, bl: 24, ax: 112, ay: 22 }); });
      go(w, .32, .14, 'riposte', { x: reach('riposte', { ...G.lunge, x }) });
      at(.45, () => { land(r, [w]); react(r, l, .45, 'hitLow', { x: x - 8 }); }); end = .88;
    } else {
      if (slowFoe) go(l, 0, .15, 'none'); else go(l, .08, .15, 'parry');
      go(w, 0, .15, 'feint'); go(w, .2, .11, 'dip');
      go(w, .33, .17, 'lunge', { x: reach('lunge', slowFoe ? G.none : G.parry), ay: -22, bl: 2 });
      at(0, sfx.whoosh); at(.34, sfx.whoosh);
      at(.49, () => { land(r, [w]); stomp(w); react(r, l, .49, 'hit', { x: -34 }); }); end = .93;
    }
  } else {
    m.forEach((v, i) => {
      if (v === 'lunge') { go(i, 0, .2, 'lunge', { x: reach('lunge', G.guard) - 20 }); at(0, sfx.whoosh); at(.19, () => { stomp(i); wobble(i, 13); }); }
      if (v === 'parry') { go(i, 0, .14, 'parry'); at(0, sfx.whoosh); at(.13, () => wobble(i, 8)); }
      if (v === 'feint') { go(i, 0, .15, 'feint'); go(i, .24, .13, 'dip'); go(i, .43, .25, 'guard'); at(0, sfx.whoosh); }
      if (v === 'retreat') { go(i, 0, .11, 'hop'); go(i, .11, .14, 'retreat'); at(.2, () => { sfx.step(1.6); wobble(i, 7); }); }
      if (v === 'none') go(i, 0, .2, 'none');
    });
    at(.25, () => { say('', why(r));
      if (lesson(r)) {
        say('', r.pushed ? tr('They retreated from a feint and lost ground. Cornered: no retreat, and a hit on them counts double.') : tr('You retreated from a feint and lost ground. Cornered: no retreat, and a hit on you counts double.'));
        taught = true; try { localStorage.setItem('finte-corner', '1'); } catch { }
      }
      if (r.pushed >= 0) { sfx.gasp(); cheer = .35; } });
    if (r.pushed >= 0) end = lesson(r) ? 2.4 : 1.05;
  }
  scene = { t: 0, end, ev: ev.sort((a, b) => a.t - b.t), r };
}
let spark = null;

const wobble = (i, a) => { fencers[i].wob = a; fencers[i].wt = 0; };
// Small flat shapes thrown from a point: chips from a hit, dust from a foot.
function scatter(x, y, n, dust) {
  if (calm) return;
  for (let i = 0; i < n; i++) {
    const a = dust ? .15 + Math.random() * 2.8 : Math.random() * 6.28, v = dust ? 60 + Math.random() * 90 : 260 + Math.random() * 520;
    bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * (dust ? .5 : 1), r: dust ? 7 + Math.random() * 7 : 5 + Math.random() * 9, a, dust, life: dust ? .4 : .75, t: 0 });
  }
}
const stomp = i => { sfx.stomp(); const p = fencers[i].pose; scatter(worldX(i, p.x + p.ff + 30), 6, 5, true); };
// How hard the loser takes it: knocked down when it costs two points, to a knee on the last one.
function react(r, i, at, pose, extra) {
  go(i, at, .16, pose, extra); wobble(i, 12);
  const final = r.state.winner >= 0, heavy = r.points[1 - i] > 1;
  if (!final && !heavy) return;
  const down = heavy ? 'fall' : 'kneel', x = (extra?.x ?? POSES[pose].x) + (heavy ? -34 : 0);
  go(i, at + .17, .34, down, { x });
  scene.ev.push({ t: at + .4, fn: () => { sfx.fall(); shake = 6; scatter(worldX(i, x - 60), 6, 7, true); } });
  scene.end = Math.max(scene.end, at + .75);
}

function land(r, scorers) {
  const final = r.state.winner >= 0;
  scorers.forEach(i => fencers[i].pin = true);
  freeze = calm ? 0 : final ? .12 : .07;                // everything stops for an instant
  slow = .1; slowLeft = final ? 1.3 : .85; shake = Math.max(...r.points) > 1 || final ? 24 : 16;
  scorers.forEach(i => { const c = chestOf(fencers[1 - i].pose), x = worldX(1 - i, c[0]); scatter(x, c[1], final ? 16 : 10); burst = { x, y: c[1], t: 0, big: final }; });
  cheer = final ? 1.6 : 1; sfx.crowd(final);
  if (team) scorers.forEach(i => waiting(i).forEach(m => { m.up = 1; }));
  sfx.touch(); try { navigator.vibrate?.(60); } catch { }
  document.documentElement.classList.add('flip');
  if (!calm && H >= 480) cam.want = final ? 1.3 : 1.2;
  if (!r.cancelled) scorers.forEach(p => document.querySelectorAll('.side')[p].classList.add('lit'));
  match = r.state; hud();
  scorers.forEach(p => pop($('score' + p), 1.45, 260));
  say(r.both ? tr('Double') : tr('Touch'), why(r));
}

// The piste rule is explained once per browser, at the moment it first matters.
let taught = false; try { taught = !!localStorage.getItem('finte-corner'); } catch { }
const lesson = r => !taught && !tale && !(team && !team.mine) && r.pushed >= 0 && isCornered(r.state, r.pushed);

function why(r) {
  if (team && !team.mine) return teamWhy(r);
  const [a, b] = r.moves, two = Math.max(...r.points) > 1 ? ' ' + tr('Cornered: 2 points.') : '';
  if (r.cancelled) return tr('A double can’t finish it for both.');
  if (r.both) return !two ? tr('Both of you lunged. A point each.') : r.points[0] > 1 ? tr('Both lunged. They were cornered: 2 for you, 1 for them.') : tr('Both lunged. You were cornered: 2 for them, 1 for you.');
  if (r.points[0]) return (b === 'none' ? tr('They hesitated.') : tr(`Your ${a} beats their ${b}.`)) + two;
  if (r.points[1]) return (a === 'none' ? tr('You hesitated.') : tr(`Their ${b} beats your ${a}.`)) + two;
  if (r.pushed === 0) return isCornered(r.state, 0) ? tr('You fell for the feint. You’re cornered.') : tr('You fell for the feint. Back to the centre.');
  if (r.pushed === 1) return isCornered(r.state, 1) ? tr('They fell for the feint. They’re cornered.') : tr('They fell for the feint. Back to the centre.');
  if (a === 'lunge' && b === 'retreat') return tr('Out of range. You can’t lunge next.');
  if (b === 'lunge' && a === 'retreat') return tr('They missed and can’t lunge next.');
  return tr('No touch.');
}

function animate(f, t, dt) {
  while (f.q.length) {
    const n = f.q.reduce((a, b) => b.at < a.at ? b : a);
    if (n.at > t) break;
    f.q.splice(f.q.indexOf(n), 1);
    f.tw = { from: { ...f.pose }, to: n.pose, t0: n.at, dur: n.dur, walk: 0 };
  }
  if (f.tw) {
    const k = Math.min(1, Math.max(0, (t - f.tw.t0) / f.tw.dur)), e = out(k);
    for (const key in f.pose) f.pose[key] = f.tw.from[key] + (f.tw.to[key] - f.tw.from[key]) * e;
    if (f.tw.walk) { // two short steps instead of a slide
      f.pose.fy += f.tw.walk * Math.max(0, Math.sin(k * 6.28)); f.pose.by += f.tw.walk * Math.max(0, -Math.sin(k * 6.28));
    }
    if (k === 1) f.tw = null;
  }
}

// ---------- drawing ----------
let W = 0, H = 0, dpr = 1, floor = 0, base = 1;
// The start poster. cut runs 0 to 1 after Play: a slash, then the halves fly apart and the arena is behind them.
const logo = new Image(), poster = { cut: 0, on: true, x: 0, floor: 0, base: 1, logo: null, box: null, cords: null };
const posterFloor = () => H * (choosing ? W < H ? (H < 600 ? .4 : H < 700 ? .42 : .45) : H < 480 ? .56 : document.body.classList.contains('editing') ? .66 : .68 : W > H || cup ? .74 : team ? .66 : .62);
logo.src = 'finte-ink.svg';
function fitBox() { // smaller letters on the buttons when the words of some language are too long for one row
  const box = $('buttons'), all = [...box.children]; all.forEach(b => { b.style.fontSize = ''; });
  const row = all.filter(b => b.offsetWidth), room = box.parentNode.getBoundingClientRect().right - parseFloat(getComputedStyle(box.parentNode).paddingRight) + 1; if (turn.on || row.length < 2 || row[0].offsetTop !== row[1].offsetTop) return;
  for (let size = parseFloat(getComputedStyle(row[0]).fontSize); size > 9 && (row.at(-1).getBoundingClientRect().right > room || row.some(b => b.scrollWidth > b.clientWidth + 1)); ) { size -= .5; row.forEach(b => { b.style.fontSize = size + 'px'; }); }
}
function measure() {
  const d = dpr = Math.min(2, devicePixelRatio || 1);
  W = innerWidth; H = innerHeight;
  const w = Math.floor(W * d), h = Math.floor(H * d); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; } // a new canvas costs a moment, and this runs before every exchange
  ctx.setTransform(d, 0, 0, d, 0, 0);
  const big = Math.max(1, Math.min(H / 1080, W / 1500)); document.documentElement.style.setProperty('--big', big); // on a screen above 1080p the match grows with it, buttons and all
  if (phase === 'start') {
    fitBox(); poster.floor = floor = posterFloor(); poster.box = $('box').getBoundingClientRect(); poster.logo = $('wordmark').getBoundingClientRect();
    poster.base = base = choosing ? Math.min(W > H ? H * (H < 480 ? .37 : .43) / 380 : H * (H < 600 ? .19 : H < 700 ? .22 : .25) / 380, W / (W > H ? 1050 : 860), (floor - 12) / 390) : W > H ? Math.min(H * .44 / 380, W / 1000) : Math.min(H * .34 / 380, W / 890);
    if (team) teamPlaces(); poster.x = 0; if (cup) cup.layout();
    return draw();
  }
  const v = $('view').getBoundingClientRect();
  floor = v.bottom - Math.min(46 * big, v.height * .1);
  const air = H < 480 ? 6 : W > 600 ? (team && phase !== 'end' || tale ? 130 : 70) : team && H < 640 ? 64 : H < 720 ? 104 : 150; // room for the call above the masks
  const told = phase === 'end' && $('habit').textContent ? $('call').getBoundingClientRect().bottom - v.top + (W < H ? 32 : 0) : 0; // the sentence about a habit needs more
  base = Math.max(.25, Math.min(W / 800, (floor - v.top - Math.max(air * big, told)) / 440, 1.25 * big));
  tale?.fit(v);
  draw();
}
const crowd = Array.from({ length: 64 }, (_, i) => [(i - 32) * 62 + (i * 37 % 23), 112 + (i * 53 % 34), 24 + (i * 29 % 9)]);

// Footwork on guard: a short step in, a short step out, feet one after the other.
function stance(p, t) {
  const u = t % 1, go = (a, d = .13) => inOut(Math.min(1, Math.max(0, (u - a) / d)));
  const f = go(.05) - go(.62), b = go(.15) - go(.52), lift = (a, d = .13) => 11 * Math.sin(Math.PI * Math.min(1, Math.max(0, (u - a) / d)));
  p.ff += 24 * f; p.bf += 24 * b; p.hx += 12 * (f + b); p.fy += lift(.05) + lift(.62); p.by += lift(.15) + lift(.52);
  p.hy += Math.sin(u * 12.566) * 3.5; p.bl += Math.sin(t * 9.1) * 3.5; p.ay += Math.cos(t * 7.3) * 4; p.bh += Math.sin(u * 6.283) * 5;
}

// An epee pointing right, pommel at 0. Built once per size, used for the fan behind the logo.
function sword(len, w) {
  const p = new Path2D(); p.roundRect(0, -w * 1.5, w * 17, w * 3, w * 1.5); p.arc(w, 0, w * 2.6, 0, 7);
  p.moveTo(w * 15, -w * 9); p.quadraticCurveTo(w * 27, 0, w * 15, w * 9); p.quadraticCurveTo(w * 18.5, 0, w * 15, -w * 9);
  p.moveTo(w * 17, -w * 1.7); p.lineTo(len, -w * .8); p.lineTo(len + w * 3, 0); p.lineTo(len, w * .8); p.lineTo(w * 17, w * 1.7); return p;
}
function drawFan() {
  const z = poster.base, wide = W > H, n = wide ? 13 : 11, r = 190 * z, len = W * (wide ? .47 : .8) - r;
  if (poster.fanFor !== W + 'x' + H) { poster.fan = sword(len, 5 * z); poster.fanFor = W + 'x' + H; }
  ctx.fillStyle = '#a48df0';
  for (let i = 0; i < n; i++) {
    ctx.save(); ctx.translate(W / 2, poster.floor - 110 * z);
    ctx.rotate(Math.PI * (1.03 + i * .94 / (n - 1)) + (calm ? 0 : Math.sin(clock * .5) * .025)); ctx.translate(r, 0); ctx.fill(poster.fan); ctx.restore();
  }
}
// The piste seen from the front row: a strip with a centre line, on-guard lines and a marked last step at each end.
function drawStrip() {
  const { floor: y, base: z } = poster, wide = W > H, b = y + (H - y) * (wide ? .3 : .2), vy = y - H * .45, E = wide ? 640 : 370;
  const at = (x, v) => [W / 2 + x * z * ((v - vy) / (y - vy)), v];
  const quad = (x0, x1, col) => { ctx.fillStyle = col; ctx.beginPath(); [at(x0, y), at(x1, y), at(x1, b), at(x0, b)].forEach(q => ctx.lineTo(...q)); ctx.fill(); };
  quad(-E, E, '#3a3643');
  for (const s of [-1, 1]) { quad(s * E, s * (E - 130), '#5b5470'); quad(s * E - 5, s * E + 5, '#f4f3f8'); const g = s * (wide ? 230 : 180); quad(g - 3, g + 3, '#8a80a6'); }
  quad(-4, 4, '#f4f3f8');
  const l = at(-E - 5, b)[0], w = W - 2 * l;
  ctx.fillStyle = '#f4f3f8'; ctx.fillRect(l, b, w, 6 * z); ctx.fillStyle = '#26222f'; ctx.fillRect(l, b + 6 * z, w, 16 * z);
}
// Body cords, from the back of each jacket to the scoring box. After Play they drop with the box.
function drawCords(shift) {
  const { floor: y, base: z, box } = poster, wide = W > H;
  if (!poster.cut || !poster.cords) poster.cords = fencers.map((f, i) => { const p = f.shown || f.pose; return [W / 2 + worldX(i, p.x + p.hx - 26) * z, y - (p.hy + 26) * z]; });
  ctx.save(); ctx.translate(0, shift); ctx.lineCap = 'round';
  poster.cords.forEach(([hx, hy], i) => {
    const s = i ? 1 : -1, sway = calm ? 0 : Math.sin(clock * 2.1 + i * 2) * 14 * z, out = s * (wide ? 215 : 90) * z + sway, gx = hx + s * (wide ? 120 : 45) * z, gy = y + H * .02;
    const aside = wide && box.width / 2 < 330 * z; // into the side of the box, or from above when it is too wide for that
    const ex = aside ? (i ? box.right - 6 : box.left + 6) : W / 2 + s * box.width * (wide ? .45 : .36), ey = aside ? box.top + box.height / 2 : box.top + 6;
    let q = [[hx + out, hy + 20 * z], [gx + s * 60 * z + sway, y - 70 * z], [gx, gy], [gx - s * 40 * z, y + (ey - y) * .6], [ex + (aside ? s * 150 * z : 0), ey - (aside ? 0 : 40 * z)], [ex, ey]];
    if (turn.loose) { // pulled out of the box: the end whips up and runs back to the jacket
      const u = turn.loose, k = 1 - (1 - clamp01(u * 2.4)) ** 3, l = z * (1 - clamp01((u - .45) / .55));
      q = [[150, -40], [210, 150], [290, 30], [330, -30], [370, -10], [372, 26]].map(([a, b], j) => [q[j][0] + (hx + s * a * l - q[j][0]) * k, q[j][1] + (hy + b * l - q[j][1]) * k]);
    }
    const c = new Path2D(); c.moveTo(hx, hy); c.bezierCurveTo(...q[0], ...q[1], ...q[2]); c.bezierCurveTo(...q[3], ...q[4], ...q[5]);
    ctx.strokeStyle = '#121016'; ctx.lineWidth = 12 * z; ctx.stroke(c); ctx.strokeStyle = '#f4f3f8'; ctx.lineWidth = 5 * z; ctx.stroke(c);
  });
  ctx.restore();
}

function drawPoster() {
  const { cut, floor: y, logo: r } = poster, open = clamp01((cut - .22) / .78), shift = open * open * H;
  const L = H * .57, R = H * .41; // the slash, left and right end
  for (const top of cut ? [true, false] : [true]) {
    ctx.save(); ctx.translate(0, top ? -shift : shift);
    if (cut) { ctx.beginPath(); ctx.moveTo(0, L); ctx.lineTo(W, R); ctx.lineTo(W, top ? 0 : H); ctx.lineTo(0, top ? 0 : H); ctx.clip(); }
    ctx.fillStyle = '#b9a5ff'; ctx.fillRect(0, 0, W, H); drawFan();
    if (choosing) turn.drawNames(drawPickPoster);
    else if (team) turn.drawNames(drawTeamPoster);
    else if (cup) turn.drawNames(cup.draw);
    else if (turn.word) turn.drawWord();
    else if (!calm && !logoArt.still) logoArt.draw(ctx, r, dpr, turn.closing ? 0 : clamp01(cut / .16)); // back to the plain logo before the halves part
    else if (logo.complete && logo.naturalWidth) ctx.drawImage(logo, r.x, r.y, r.width, r.height);
    ctx.fillStyle = '#121016'; ctx.fillRect(0, y, W, H); if (choosing || team ? turn.strip : true) { ctx.globalAlpha = turn.strip || 1; drawStrip(); ctx.globalAlpha = 1; } ctx.fillStyle = '#f4f3f8'; ctx.fillRect(0, y - 4 * poster.base, W, 4 * poster.base);
    if (cup?.over && phase === 'start') cup.people();
    if (team && W < H && !turn.closing) { const k = 1 - turn.strip; ctx.fillRect(W * (1 - k), team.poster[1][0].y - 2, W * k, 3); } // their line, drawn from their side
    ctx.restore();
  }
  team || choosing || cup || drawCords(shift); $('box').style.transform = cut ? `translateY(${shift}px)` : '';
  if (cut > 0 && open < .5 && !turn.closing) { // the blade passes: a thin wedge from left to right
    const a = clamp01(cut / .16), t = H * .012 * (1 - open * 2), x = W * a; ctx.fillStyle = '#f4f3f8';
    ctx.beginPath(); ctx.moveTo(0, L); ctx.lineTo(x, L + (R - L) * a - t); ctx.lineTo(x + t * 5, L + (R - L) * a); ctx.lineTo(x, L + (R - L) * a + t); ctx.fill();
  }
}

const lilacBands = c => { c.fillStyle = '#b9a5ff'; for (let x = 2; x < 130; x += 20) c.fillRect(x, -40, 9, 80); };
function draw() {
  const flip = document.documentElement.classList.contains('flip');
  const bg = flip ? '#b9a5ff' : '#121016', ink = '#121016', bone = '#f4f3f8';
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  // while the poster opens, the fencers glide from their place on it to their place in the arena
  const mix = poster.on ? poster.mix ?? inOut(poster.cut) : 1, zoom = poster.base + (base - poster.base) * mix, ground0 = poster.floor + (floor - poster.floor) * mix;
  const z = zoom * cam.z, sh = calm ? 0 : shake;
  ctx.save();
  ctx.translate(W / 2 + poster.x * (1 - mix) + Math.sin(clock * 91) * sh, ground0 + Math.cos(clock * 77) * sh * .6);
  ctx.scale(1, -1); ctx.scale(z, z); ctx.translate(-cam.x, -(cam.y - 150) * (1 - 1 / cam.z));

  // crowd, barrier, piste
  if (tale) tale.cellar(ctx, flip);
  if (tense > .02 && !flip && !tale) { // one light on the piste, the crowd fades into the dark
    ctx.globalAlpha = tense; ctx.fillStyle = '#211c2d'; ctx.beginPath();
    ctx.moveTo(ground - 130, 1500); ctx.lineTo(ground + 130, 1500); ctx.lineTo(ground + 470, 0); ctx.lineTo(ground - 470, 0); ctx.fill(); ctx.globalAlpha = 1;
  }
  ctx.fillStyle = flip ? '#ab95f4' : '#1c1923'; ctx.globalAlpha = flip ? 1 : 1 - tense * .75;
  if (!tale) for (let [x, y, r] of crowd) {
    if (!calm) y += Math.sin(clock * 1.7 + x) * 2 * (1 - tense) + Math.abs(Math.sin(clock * 9 + x * 1.3)) * 26 * Math.min(1, cheer); ctx.beginPath(); ctx.arc(x, y + 62, r, 0, 7); ctx.fill(); ctx.beginPath(); ctx.ellipse(x, y - 30, r * 1.9, 66, 0, 0, 7); ctx.fill(); }
  ctx.fillStyle = flip ? '#a08aec' : '#24202d'; if (!tale) ctx.fillRect(-3000, 0, 6000, 88); ctx.globalAlpha = 1;
  ctx.fillStyle = flip ? ink : '#08070a'; ctx.fillRect(-3000, -3000, 6000, 3000);
  // the piste: a raised strip with a marked last step at each end
  ctx.fillStyle = flip ? ink : '#3a3643'; ctx.fillRect(-END, -26, END * 2, 26);
  [-1, 1].forEach(d => {
    ctx.fillStyle = phase !== 'start' && match.pos === d ? '#b9a5ff' : flip ? '#3a3643' : '#5b5470';
    ctx.fillRect(d < 0 ? -END : END - STEP, -26, STEP, 22);
    ctx.fillStyle = flip ? ink : bone; ctx.fillRect(d * END - 4, -26, 8, 62);
  });
  ctx.fillStyle = flip ? ink : bone; ctx.fillRect(-END, -4, END * 2, 4);
  ctx.fillStyle = bone; ctx.fillRect(-4, -26, 8, 22);
  const over = cup?.over && phase === 'start', paper = () => { if (poster.on) { ctx.save(); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); drawPoster(); ctx.restore(); } };
  if (!over) paper(); // at the end of a tournament the poster has its own people and covers these

  if (team || turn.crew) drawSquad(zoom, ground0, bg, flip);
  const cols = looks.map((k, i) => (flip ? inkPrint : dress)(k, i ? -1 : 1)); // at the moment of a hit the colours go, the pattern stays
  const lead = scene && scene.r.points[1] ? [0, 1] : [1, 0];
  for (const i of team && phase === 'start' ? [] : lead) {
    const f = fencers[i], p = { ...f.pose }, off = team && ringOffset(i, zoom, ground0);
    if (phase !== 'reveal' && phase !== 'greet' && phase !== 'hand') { // breathing on the toes, identical for every move so it leaks nothing
      if (phase === 'start') { const q = { ...p }; stance(q, clock / (i ? 1.62 : 1.45) + i * .37); for (const k in p) p[k] += (q[k] - p[k]) * duel.rest; }
      else if (phase !== 'end') stance(p, clock / (i ? 1.62 : 1.45) + i * .37);
      else p.hy += Math.sin(clock * 2.4 + i) * 2;
    }
    if (f.wob > .2) { p.bl += Math.sin(f.wt * 34) * f.wob * .5; p.flex = Math.cos(f.wt * 34) * f.wob * 1.6; }
    f.shown = { ...p }; delete f.shown.flex;
    ctx.save(); ctx.translate(worldX(i, p.x), 0); if (i) ctx.scale(-1, 1);
    if (off) { // walking to the piste
      ctx.translate(i ? -off.x : off.x, off.y); ctx.scale(off.s, off.s); f.trail = [];
      if (off.walk) { p.fy += 16 * Math.max(0, Math.sin(clock * 15)); p.by += 16 * Math.max(0, -Math.sin(clock * 15)); }
    }
    // blade smear
    const tip = tipOf(p), h = handOf(p); f.trail.unshift([tip[0], tip[1], p.x + h[0], h[1], clock]);
    while (f.trail.length > 2 && clock - f.trail.at(-1)[4] > .07 || f.trail.length > 1 && clock - f.trail.at(-1)[4] > .12) f.trail.pop(); // by time and not by frames, or a slow phone smears a big triangle
    const l = f.trail[f.trail.length - 1];
    if (!f.pin && Math.hypot(l[0] - tip[0], l[1] - tip[1]) > 45) {
      ctx.globalAlpha = looks[i] === SHADOW ? .15 : .4; ctx.fillStyle = cols[i].suit; ctx.beginPath(); ctx.moveTo(h[0], h[1]);
      f.trail.forEach(q => ctx.lineTo(q[0] - p.x, q[1])); ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1;
    }
    let pin = null;
    if (f.pin) { const o = chestOf(fencers[1 - i].pose); pin = [GAP - o[0] - p.x, o[1]]; }
    if (poster.on && looks[i] !== SHADOW) { // an ink edge, or a white blade is lost on lilac
      ctx.lineCap = 'round'; ctx.lineWidth = 15; ctx.strokeStyle = ink; ctx.beginPath(); ctx.moveTo(h[0], h[1]);
      ctx.quadraticCurveTo((h[0] + tip[0] - p.x) / 2, (h[1] + tip[1]) / 2 + (p.flex || 0), tip[0] - p.x, tip[1]); ctx.stroke();
    }
    drawFencer(ctx, p, looks[i] === SHADOW ? { ...cols[i], gap: '#b9a5ff', blade: ink } : { ...cols[i], gap: bg, blade: flip ? ink : bone }, pin);
    ctx.restore();
  }
  if (over) paper();
  for (const b of bits) {
    const k = 1 - b.t / b.life; ctx.fillStyle = b.dust ? (flip ? '#8d76dd' : '#5b5470') : flip ? bone : '#b9a5ff';
    ctx.beginPath();
    if (b.dust) ctx.arc(b.x, Math.max(4, b.y), b.r * k, 0, 7);
    else for (let j = 0; j < 3; j++) { const q = b.a + b.t * 6 + j * 2.1; ctx.lineTo(b.x + Math.cos(q) * b.r * k, b.y + Math.sin(q) * b.r * k); }
    ctx.fill();
  }
  if (burst && burst.t < (burst.life || .16)) { // flat star at the point of contact
    const R = (burst.big ? 120 : poster.on ? 68 : 84) * (1 - burst.t / (burst.life || .16) * .7);
    const star = (R, col) => {
      ctx.fillStyle = col; ctx.beginPath();
      for (let j = 0; j < 16; j++) { const q = j * .3927 + .2, r = j % 2 ? R * .34 : R * (j % 4 ? .72 : 1); ctx.lineTo(burst.x + Math.cos(q) * r, burst.y + Math.sin(q) * r); }
      ctx.fill();
    };
    if (poster.on || flip) star(R * (flip ? 1.28 : 1.45), ink); // or it is lost on a white jacket
    star(R, bone);
  }
  if (spark && spark.t < .16) {
    const r = 18 + spark.t * 420; ctx.strokeStyle = bone; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.beginPath();
    for (let a = .3; a < 6.5; a += 1.047) { ctx.moveTo(spark.x + Math.cos(a) * r, spark.y + Math.sin(a) * r); ctx.lineTo(spark.x + Math.cos(a) * (r + 24), spark.y + Math.sin(a) * (r + 24)); }
    ctx.stroke();
  }
  ctx.restore();
  if (tale && !poster.on) tale.paint(ctx, z, ground0);

  if (phase === 'reveal') [0, 1].forEach(i => { // move names under the feet
    const el = $('tag' + i), v = $('view').getBoundingClientRect(), w = el.offsetWidth;
    const x = W / 2 + (worldX(i, fencers[i].pose.x + 20) - cam.x) * z;
    const lim = i ? [W / 2 + 4, W - w - 16] : [16, W / 2 - w - 4];
    el.style.transform = `translate(${Math.max(lim[0], Math.min(lim[1], x - w / 2)) - v.left}px,${floor - v.top + (H < 480 ? -40 : 10)}px)`;
  });
}

// ---------- match flow ----------
const setPhase = p => { document.body.dataset.phase = phase = p; if (p !== 'end') { honours.clear(); $('habit').textContent = ''; } };
const pop = (el, from, ms) => { if (!calm) el.animate?.([{ transform: `scale(${from})` }, { transform: 'scale(1)' }], { duration: ms, easing: 'cubic-bezier(.2,1.4,.4,1)' }); };
function say(big, small) {
  if (big) pop($('call').children[0], 1.7, 200);
  $('call').children[0].textContent = big; $('call').lastChild.textContent = small; }

// Time left. Clipped from both ends, so the round corners keep their shape.
function bar() { $('clock').firstChild.style.clipPath = `inset(0 ${50 * (1 - Math.max(0, left / (team ? team.span() : RULES.seconds)))}% round 4px)`; }

function hud() {
  [0, 1].forEach(p => {
    $('score' + p).textContent = match.score[p];
    const bad = isCornered(match, p);
    $('note' + p).textContent = [bad && tr('Cornered'), match.noLunge[p] && tr('can’t lunge'), phase === 'pick' && net && net.isReady(p) && tr('ready')].filter(Boolean).join(', ').replace(/^./u, l => l.toUpperCase());
    $('note' + p).parentNode.parentNode.classList.toggle('bad', bad);
  });
  [...$('strip').children].forEach((e, i) => { e.className = (i === match.pos + 1 ? 'on ' : '') + (i !== 1 ? 'bad' : ''); });
  const ok = legal(match, 0).filter(m => !tale || tale.may(m)); $('moves').classList.toggle('watch', !!team?.watching);
  MOVES.forEach(m => {
    const b = $('m-' + m), can = ok.includes(m);
    b.disabled = phase !== 'pick' || !can || !!picks[0] || !!team?.watching; b.classList.toggle('no', !can); b.classList.toggle('on', picks[0] === m);
    b.lastChild.textContent = m === 'retreat' ? (can ? tr('Dodges') : legal(match, 0).includes(m) ? tr('Not now') : tr('No room'))
      : !can ? tr('Not now') : tr('Beats ' + RULES.beats[m][0]);
  });
  $('note1').parentNode.firstChild.data = tale ? 'Baldo' : net ? net.them || tr('Opponent') : tr(FENCERS[foe].name); $('note0').parentNode.firstChild.data = net && myNick || tr('You');
  if (team) teamHud();
  const rows = match.log.slice(-8), mark = tale?.bout ? i => match.log[match.log.length - rows.length + i - 1]?.points[0] : () => 0; // Baldo marks the rounds after you hit him
  $('log').innerHTML = rows.length ? `<div><span>${team ? team.up[0].name : tr('You')}</span><span>${team ? team.up[1].name : tr('Them')}</span></div>` + rows.map((e, i) =>
    `<div${mark(i) ? ' class="mark"' : ''}>${e.moves.map((m, p) => icon(m).replace('<svg', `<svg class="${e.points[p] ? 'p' + p : ''}"`)).join('')}</div>`).join('') + (mark(rows.length) && match.winner < 0 ? '<div class="mark"><b></b><b>?</b></div>' : '') : '';
}

// How much this exchange matters. Only public facts, so it gives nothing away.
const tension = () => match.score.some(v => v === (match.target ?? RULES.target) - 1) ? 1 : match.pos ? .65 : 0;
let idle = 0;
function toGuard() {
  // move the pair's home without moving the fencers: they walk there from where they stand
  const d = match.pos * STEP - ground; ground += d;
  fencers[0].pose.x -= d; fencers[1].pose.x += d; fencers.forEach(f => { f.trail = []; });
  idle = 0; fencers.forEach(f => { f.pin = false; f.q = []; f.tw = { from: { ...f.pose }, to: POSES.guard, t0: 0, dur: .4, walk: 16 }; });
}

function newRound() {
  tale || honours.playing();
  document.documentElement.classList.remove('flip');
  document.querySelectorAll('.lit').forEach(e => e.classList.remove('lit'));
  toGuard(); Object.assign(cam, { tx: ground, tz: 1, want: 1 });
  scene = null; spark = null; burst = null; freeze = 0; beat = .25; stepAt = .5; slow = 1; slowLeft = 0;
  picks = [null, net ? null : tale ? tale.move() : botMove(cup ? cup.habits[foe] : foe, match, 1, legal(match, 1))]; // decided before the player picks
  left = net ? net.left() : team ? team.span() : RULES.seconds;
  if (team) { team.swap = 1; askBench(); }
  bar(); $('clock').style.visibility = team?.quick ? 'hidden' : ''; $('count').textContent = team?.quick ? '' : Math.max(1, Math.ceil(left)); // set before they become visible, or the old value flashes
  setPhase('pick'); say('', ''); hud(); measure();
}

function choose(m) {
  if (skipping || phase !== 'pick' || picks[0] || team?.watching || !legal(match, 0).includes(m) || tale && !tale.may(m)) return;
  picks[0] = m; sfx.pick();
  if (net) { net.pick(m); wobble(0, 5); return hud(); } // the server answers when both have picked
  reveal(); // the bot has already decided, so there is nothing to wait for
}

function reveal() {
  if (net) { if (!picks[0]) { picks[0] = 'none'; net.pick('none'); hud(); } return; }
  showReveal([picks[0] || 'none', picks[1]]);
}
function showReveal(moves, state) {
  const r = resolve(match, moves); if (state) r.state = state; // online, the server's word counts
  setPhase('reveal'); $('count').textContent = '';
  [0, 1].forEach(i => $('tag' + i).textContent = tr(NAMES[r.moves[i]]));
  fencers.forEach(f => { f.q = []; f.tw = null; if (f.shown) f.pose = f.shown; });
  buildScene(r); hud();
}

function finish() {
  if (team && team.bout < TEAM_GATES.length - 1) return handOver();
  const won = match.winner === 0;
  setPhase('end');
  const lose = 1 - match.winner, down = fencers[lose].pose.hy < 70 ? 'fall' : 'kneel';
  fencers.forEach(f => { f.pin = false; f.q = []; });
  idle = 0; go(match.winner, .1, .5, 'salute', { x: fencers[match.winner].pose.x * .4 }); go(lose, 0, .3, down, { x: fencers[lose].pose.x }); document.documentElement.classList.toggle('flip', won);
  document.querySelectorAll('.lit').forEach(e => e.classList.remove('lit'));
  Object.assign(cam, { tx: ground, tz: 1, want: 1 });
  say(won ? tr('Won') : tr('Lost'), won ? tr('You read them {score}.', { score: match.score.join('–') }) : tr('They read you {score}.', { score: `${match.score[1]}–${match.score[0]}` }));
  if (team) { const score = `${Math.max(...match.score)}–${Math.min(...match.score)}`; say(won ? tr('Won') : tr('Lost'), won ? tr('Your team won {score}.', { score }) : tr('Their team won {score}.', { score })); waiting(match.winner).forEach(m => { m.up = 3; }); }
  const first = won ? honours.won() : honours.lost(); if (first) $('call').lastChild.textContent = first; // this win earns an order
  showHabit(); $('call').classList.toggle('plain', !first && !net?.gone); cup?.record(match.score); hud(); measure();
  if (net?.gone) { net.gone = false; $('call').lastChild.textContent += ' ' + tr('They left.'); }
}

// On the poster they fence for show: one lunges, the other parries, then they swap. Silent.
const duel = { t: 9, by: 1, rest: 1, hit: true };
function showDuel(dt) {
  if (calm) { // reduced motion: hold the moment of the parry
    if (duel.rest) { duel.rest = 0; const x = reach('lunge', POSES.guard) - 20; fencers[0].pose = { ...POSES.lunge, x, bl: 24, ax: 112, ay: 22 }; fencers[1].pose = { ...POSES.parry }; burst = { ...clashAt(0, x), t: 0, life: 1e9 }; }
    return;
  }
  logoArt.tick(dt, document.documentElement.classList.contains('loading'));
  const before = duel.t; duel.t += dt;
  if (duel.by && before < 2.4 && duel.t >= 2.4) logoArt.play(); // between two attacks, so only one thing moves at a time
  if (duel.t > 3.3) {
    const a = duel.by = 1 - duel.by, x = reach('lunge', POSES.guard) - 20;
    duel.t = 0; duel.hit = false; duel.x = x; fencers.forEach(f => { f.q = []; });
    go(a, 1, .22, 'lunge', { x }); go(1 - a, 1.03, .15, 'parry'); go(a, 1.18, .1, 'lunge', { x, bl: 24, ax: 112, ay: 22 });
    [0, 1].forEach(i => go(i, 2.05, .5, 'guard'));
  }
  const busy = duel.t > .9 && duel.t < 2.5;
  duel.rest += ((busy ? 0 : 1) - duel.rest) * (1 - Math.exp(-dt * 12));
  if (!duel.hit && duel.t >= 1.18) { duel.hit = true; wobble(0, 14); wobble(1, 14); shake = 6; const c = clashAt(duel.by, duel.x); burst = { ...c, t: 0, life: .5 }; scatter(c.x, c.y, 7); }
  fencers.forEach(f => animate(f, duel.t, dt));
}
const clashAt = (i, x) => ({ x: worldX(i, tipOf({ ...POSES.lunge, x })[0] - 40), y: 274 });

function start(sameFoe) {
  wake();
  if (!sameFoe) foe = rival === '?' ? Math.floor(Math.random() * FOES.length) : +rival;
  if (poster.on) {
    sfx.whoosh(); sfx.clash(); if (calm) { poster.on = false; if (choosing) donePick(); cup?.hide(); } else document.body.classList.add('cut');
    fencers.forEach(f => { if (f.shown) f.pose = f.shown; }); bits = [];
  }
  if (team) foe = team.up[1].foe;
  match = team ? freshBout([0, 0]) : newMatch(); greet(); setLooks();
}

// Before the first exchange: both salute, then touch blades for luck. Any key or tap skips it.
let greeting = [];
function greet() {
  document.documentElement.classList.remove('flip');
  toGuard(); Object.assign(cam, { tx: ground, tz: 1, want: 1 });
  scene = null; spark = null; burst = null; picks = [null, null];
  fencers.forEach(f => { f.pin = false; f.q = []; f.tw = null; });
  [0, 1].forEach(i => { go(i, 0, .4, 'salute'); go(i, .8, .26, 'raise'); go(i, 1.1, .12, 'tap'); go(i, 1.5, .3, 'guard'); });
  greeting = [
    [.05, sfx.whoosh], [.5, () => say('', tr('Good luck.'))], [1.2, () => {
      sfx.clink(); wobble(0, 12); wobble(1, 12);
      const h = handOf(POSES.tap), d = GAP / 2 - POSES.tap.x - h[0];
      spark = { x: ground, y: h[1] + d * Math.tan(POSES.tap.bl * RAD), t: 0 };
    }], [1.8, () => net ? net.ready() : newRound()]];
  setPhase('greet'); hud(); measure();
}

function frame(dt) {
  clock += dt; music.update(); soundMenu.tick(dt); turn.tick(dt); honours.tick(dt); entrance.tick(dt); tale?.tick(dt); if (team) teamFrame(dt);
  if (poster.on && phase !== 'start' && (poster.cut += dt / .6) >= 1) { poster.on = false; document.body.classList.remove('cut'); if (choosing) donePick(); cup?.hide(); }
  if (phase === 'start') team || (choosing || cup ? showKits(dt) : showDuel(dt));
  else if (phase === 'pick') {
    idle += dt; fencers.forEach(f => animate(f, idle, dt));
    if (net) { net.shown(); left = net.left() + dt; } const t = tension(); cam.tz = calm ? 1 : Math.min(1 + .13 * t * (1 - left / RULES.seconds), W / base / (GAP + 225));
    beat -= dt; if (t && beat <= 0) { sfx.heart(); beat = t > .8 ? .72 : .95; }
    stepAt -= dt; if (stepAt <= 0) { sfx.step(.45); stepAt = .74; }
    const before = Math.ceil(left); if (!tale || tale.timed) left -= dt;
    if (Math.ceil(left) !== before && left > 0 && !picks[0] && !team?.quick) sfx.tick();
    $('count').textContent = phase !== 'pick' || left <= 0 || team?.quick ? '' : Math.max(1, Math.ceil(left));
    bar(); if (team && phase === 'pick') teamPick(team.span() - left);
    if (left <= 0 && phase === 'pick') reveal();
  } else if (phase === 'greet') {
    idle += dt; fencers.forEach(f => animate(f, idle, dt)); if (spark) spark.t += dt;
    while (greeting.length && greeting[0][0] <= idle) greeting.shift()[1]();
  } else if (phase === 'end' || phase === 'wait' || phase === 'hand' || phase === 'talk') {
    idle += dt; fencers.forEach(f => animate(f, idle, dt));
  } else if (phase === 'reveal') {
    let s = SPEED; if (team?.quick) dt *= 1.5;
    if (freeze > 0) { freeze -= dt; s = 0; }
    if (slowLeft > 0 && s) { slowLeft -= dt; s *= slow; }
    scene.t += dt * s;
    while (scene.ev.length && scene.ev[0].t <= scene.t) { const e = scene.ev.shift(); e.fn(); }
    fencers.forEach(f => animate(f, scene.t, dt));
    if (spark) spark.t += dt;
    if (scene.t >= scene.end) match = scene.r.state, tale ? tale.after(scene.r) : match.winner >= 0 ? finish() : net ? net.ready() : newRound();
  }
  if (phase === 'reveal' && scene) { // keep both fencers in frame
    const low = f => Math.max(0, 120 - f.pose.hy) * 1.7; // a fallen fencer takes up more room behind
    const a = worldX(0, fencers[0].pose.x - low(fencers[0])), b = worldX(1, fencers[1].pose.x - low(fencers[1]));
    cam.tx = (a + b) / 2; cam.tz = Math.min(cam.want, W / base / (b - a + 270));
  }
  net?.quiet(dt);
  const k = 1 - Math.exp(-dt * 11);
  cam.x += (cam.tx - cam.x) * k; cam.y += (cam.ty - cam.y) * k; cam.z += (cam.tz - cam.z) * k;
  shake *= Math.exp(-dt * 12); cheer *= Math.exp(-dt * 1.3);
  tense += ((phase === 'pick' ? tension() : phase === 'reveal' || phase === 'wait' ? tense : 0) - tense) * (1 - Math.exp(-dt * 5));
  if (burst) burst.t += dt;
  const bd = slowLeft > 0 ? dt * .45 : dt; bits.forEach(b => { b.t += bd; b.x += b.vx * bd; b.y += b.vy * bd; b.vy -= (b.dust ? 40 : 700) * bd; }); bits = bits.filter(b => b.t < b.life);
  fencers.forEach(f => { f.wt += dt; f.wob *= Math.exp(-dt * 6); });
}

// ---------- input ----------
// pointerdown reacts on press, not on release; click stays for keyboard focus + Enter
let held = false; // this press has had its say, so letting go of it in the next exchange must not pick again
$('moves').addEventListener('pointerdown', e => { held = phase === 'pick'; const b = e.target.closest('button'); if (b && !e.button) choose(b.dataset.m); });
$('moves').addEventListener('click', e => { if (held) { held = false; return; } const b = e.target.closest('button'); if (b) choose(b.dataset.m); });
addEventListener('pointerdown', e => { // a tap beside the sound menu closes it. Only a pick under the clock goes through at once
  if ($('mix').hidden || e.target.closest('#sound,#mix')) return;
  soundMenu.open(false); if (phase === 'talk' || phase === 'greet' || phase === 'hand') e.stopImmediatePropagation();
}, true);
let skipping = false; // the tap that skips the salute must not also pick a move
addEventListener('pointerdown', e => { if (entrance.on) { skipping = true; return entrance.skip(); } if (turn.on && !e.target.closest('#sound,#mix')) return turn.skip(); skipping = (phase === 'greet' || phase === 'hand' || phase === 'talk') && !net && !e.target.closest('#sound,#mix,#quit'); if (skipping) tale ? tale.next() : newRound(); }, true);
addEventListener('keydown', e => {
  skipping = held = false;
  if (entrance.on) { if (e.ctrlKey || e.metaKey) return; e.preventDefault(); if (!e.repeat && e.key !== 'Tab') entrance.skip(); return; }
  if (e.key === 'Escape' && !$('mix').hidden) { e.preventDefault(); soundMenu.open(false); return $('sound').focus(); }
  if (turn.on && !e.repeat && !e.ctrlKey && !e.metaKey && e.key !== 'Tab') { e.preventDefault(); return turn.skip(); }
  if (phase === 'talk' && !e.repeat && !e.ctrlKey && !e.metaKey && e.key !== 'Tab' && !e.target.closest?.('#sound,#mix,#quit')) { e.preventDefault(); return tale.next(); }
  if ((phase === 'greet' || phase === 'hand') && !net && !e.repeat && !e.ctrlKey && !e.metaKey && e.key !== 'Tab' && !e.target.closest?.('#sound,#mix')) { e.preventDefault(); return newRound(); }
  if (KEYS[e.key] && phase === 'pick' && !e.target.closest?.('#mix')) { e.preventDefault(); if (!e.repeat) choose(KEYS[e.key]); }
});
$('play').onclick = () => { wake(); coach.novice() ? coach.ask() : turn.play(); };
$('again').onclick = () => net ? net.again() : team ? startTeam(true) : start(true);
$('order').onclick = () => turn.order();
$('next').onclick = () => turn.close(true);

// ---------- boot ----------
let last = 0, manual = false;
// Online a slow or hung screen catches up in small steps, or the other side would wait for its slow motion.
function loop(t) { let gap = Math.min(net ? 2 : .05, (t - last) / 1000 || 0); last = t; requestAnimationFrame(loop); if (!manual) { do { frame(Math.min(.05, gap)); gap -= .05; } while (gap > .001 && ['reveal', 'greet', 'hand'].includes(phase)); if (!honours.covers && !entrance.covers) draw(); } } // the next frame is asked for first, so one bad frame cannot stop the game
function boot(d) { // a match in progress survives a new version of the page
  if (d?.match && d.phase !== 'start' && d.match.winner < 0 && 'pos' in d.match) { match = d.match; foe = d.foe; newRound(); }
  setLooks(); hud(); measure(); requestAnimationFrame(loop);
  setTimeout(() => { if (phase === 'start' && !choosing && !turn.on) showPick(); }, 700); // paint the small pictures ahead, or the way to them stutters
  logo.onload = () => { if (phase === 'start') draw(); };
  addEventListener('resize', () => { measure(); honours.resize(); entrance.resize(); }); new ResizeObserver(measure).observe($('view'));
}
window.claude?.hot?.snapshot?.(() => ({ match, foe, phase: tale ? 'start' : phase }));
addEventListener('DOMContentLoaded', () => window.claude?.hot?.ready ? window.claude.hot.ready(boot) : boot()); // after the other scripts
