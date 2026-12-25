// Team relay: three against three, one after another, and the score is handed on. First to 5, then 10, then 15.
// Offline all others are bots; online friends take their places, see online.js. You fence one of the three bouts. In the others you call moves from the bench, and in yours the bench calls for you. Online a bot takes no calls.
const MATES = ['Ada', 'Max', 'Leo', 'Eva'], RIVALS = ['Nia', 'Tom', 'Zoe', 'Kai', 'Rex'];
const REST = [{ ...POSES.salute, bl: -62, ay: -60, ax: 40 }, { ...POSES.none, bl: -60 }]; // waiting, tip on the floor
const PATHS = Object.fromEntries(Object.entries(ICONS).map(([k, v]) => [k, new Path2D(v.match(/d="([^"]+)"/)[1])]));
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const blend = (a, b, k) => { const o = {}; for (const key in b) o[key] = typeof b[key] === 'number' ? a[key] + (b[key] - a[key]) * k : b[key]; return o; };

function newTeam() {
  const styles = shuffle(FOES.map((_, i) => i)), mates = shuffle([...MATES]), rivals = shuffle([...RIVALS]);
  const man = (name, foe, you) => ({ name, foe, you, up: 0, call: null, from: null, pose: null });
  const them = [0, 1, 2].map(i => man(rivals[i], styles[i]));
  return {
    sides: [[man(mates[0], styles[3]), man(tr('You'), 0, true), man(mates[1], styles[4])], them],
    shown: shuffle([...them]), // how they line up before the match, not the real order
    bout: 0, swap: 1, hints: [], note: '',
    get mine() { return this.sides[0][this.bout].you; },
    get watching() { return !!net && this.sides[0][this.bout].bot !== false; }, // a bot fences this bout alone
    get up() { return [this.sides[0][this.bout], this.sides[1][this.bout]]; },
    get quick() { return net ? this.sides.every(s => s[this.bout].bot !== false) : !this.mine; }, // only bots fence: no countdown, and it moves on faster
    span: () => team.mine ? RULES.seconds : 1.4,
  };
}

// ---------- the line-up on the poster ----------
function openTeam(crew = newTeam()) {
  team = crew; document.body.dataset.lobby = 'team'; document.body.classList.add('team'); setLooks(); burst = null; bits = [];
  lineUp(); measure();
}
function closeTeam() { // back to the logo
  team = null; delete document.body.dataset.lobby; document.body.classList.remove('team', 'room', 'pair');
  duel.t = 0; duel.by = 1; duel.hit = true; duel.rest = 0; fencers.forEach(f => { f.trail = []; f.q = []; f.tw = null; f.pose = { ...POSES.guard }; }); setLooks(); measure();
}
function freshOrder() { // the same people, but the opponents line up anew
  team.sides.flat().forEach(m => { m.call = m.from = m.was = null; m.up = 0; });
  shuffle(team.sides[1]); team.bout = 0; team.swap = 1; team.hints = [];
}
function lineUp() {
  const name = m => m.name + (team.online && m.bot ? ` <small>${tr('bot')}</small>` : ''), other = team.online ? 'button' : 'div';
  $('us').innerHTML = team.sides[0].map((m, k) => `<button data-k="${k}" ${m.you ? 'class="on"' : ''} aria-label="${tr('{name}, bout {n}', { name: m.name, n: k + 1 })}"><b>${k + 1}</b><span>${name(m)}</span></button>`).join('');
  $('them').innerHTML = team.shown.map(m => `<${other}><b>?</b><span>${name(m)}</span></${other}>`).join('');
}
$('us').onclick = e => { // take that place; whoever stood there takes yours
  const b = e.target.closest('button'); if (!b) return;
  if (team.online) { wake(); sfx.pick(); return team.online.place(+b.dataset.k); }
  const s = team.sides[0], k = +b.dataset.k, i = s.findIndex(m => m.you); [s[i], s[k]] = [s[k], s[i]];
  wake(); sfx.pick(); lineUp(); measure();
};
$('them').onclick = e => { if (team.online && e.target.closest('button')) { wake(); sfx.pick(); team.online.cross(); } };
// Where everyone stands on the poster, in screen pixels. Read once, the elements are gone after Ready.
function teamPlaces() {
  const wide = W > H;
  team.poster = [$('us'), $('them')].map((row, t) => [...row.children].map(el => {
    const r = el.getBoundingClientRect(), z = Math.min(r.width / (wide ? 215 : 250), H * (wide ? .5 : H < 600 ? .165 : .185) / 520);
    return { x: r.x + r.width / 2 - (t ? -14 : 14) * z, y: r.top - (wide ? 14 : 8), z, dim: 0 };
  }));
}
function drawTeamPoster() { // instead of the logo
  const wide = W > H, low = !wide && H < 720, s = wide ? Math.min(H * .15, W * .085) : low ? Math.min(W * .115, H * .065) : Math.min(W * .13, H * .075), y = wide ? H * .1 : Math.max(low ? 76 : 66, H * .095); // low: under the jacket button
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#121016';
  const title = dressing ? tr('Dress your team') : tr('Set your order'); fitFont(title, s, W - 24, true); ctx.fillText(title, W / 2, y);
  const note = dressing ? (team.online ? tr('One jacket for all. Anyone can change it.') : tr('All three wear the same.')) : team.note || (wide ? tr('Take a place. They won’t see it until the salute.') : tr('Take a place. They won’t see it.')), small = Math.max(14, s * .24), set = u => { ctx.font = `700 ${u}px Archivo, sans-serif`; };
  set(small); set(small * Math.min(1, (W - 24) / ctx.measureText(note).width)); ctx.fillText(note, W / 2, y + s * .8);
}

// ---------- places in the arena ----------
const benchPlace = (t, j) => {
  const z = base * .6, d = (100 + 200 * j) * z, off = W < 700 || W / base < 1150 ? -Math.max(120, 520 * z) : 0; // no room for a bench on a phone or an upright tablet: they wait outside
  return { x: t ? W - d - off : d + off, y: floor, z, dim: 1 };
};
const ringPlace = i => ({ x: W / 2 + worldX(i, 0) * base, y: floor, z: base, dim: 0 });
const waiting = t => team.sides[t].filter((_, k) => k !== team.bout);
const progress = () => poster.on ? (phase === 'start' ? 0 : inOut(poster.cut)) : inOut(team.swap);
function placeOf(m, t) {
  const j = waiting(t).indexOf(m), to = j < 0 ? ringPlace(t) : benchPlace(t, j), k = progress();
  return k < 1 && m.from ? blend(m.from, to, k) : to;
}
const standing = () => team.sides.map((side, t) => side.map(m => {
    const k = side.indexOf(m) === team.bout, f = fencers[t], p = placeOf(m, t);
    return { at: k ? { ...p, x: W / 2 + worldX(t, f.pose.x) * base } : p, pose: k ? { ...f.pose, x: 0 } : { ...m.pose || REST[0] } };
}));
// Everyone starts walking from where they are now.
function moveOut(change) {
  const now = standing();
  team.sides.forEach((side, t) => side.forEach((m, k) => { m.from = now[t][k].at; m.pose = m.was = now[t][k].pose; m.call = null; }));
  change(); team.swap = 0;
  [0, 1].forEach(t => { fencers[t].pose = { ...team.up[t].pose, x: 0 }; fencers[t].shown = null; });
}

// Everyone who is not fencing, or all six on the poster. Runs inside the arena's transform.
function drawSquad(zoom, ground0, bg, flip) {
  const moving = turn.figures(ground0);
  if (moving) return moving.forEach(f => {
    const s = f.z / zoom, h = handOf(f.pose), q = tipOf(f.pose), pale = '#a48df0';
    ctx.save(); ctx.translate(cam.x + (f.x - W / 2) / zoom, (ground0 - f.y) / zoom); ctx.scale(f.t ? -s : s, s);
    if (!f.ghost) { ctx.lineCap = 'round'; ctx.lineWidth = 15; ctx.strokeStyle = INK; ctx.beginPath(); ctx.moveTo(...h); ctx.lineTo(...q); ctx.stroke(); }
    drawFencer(ctx, f.pose, f.ghost ? { suit: pale, armF: pale, armB: pale, legs: pale, shin: pale, shoe: pale, light: pale, blade: pale, gap: pale } : { ...dress(turn.crew.looks[f.t], f.t ? -1 : 1, f.dim), gap: INK });
    ctx.restore();
  });
  const start = phase === 'start', k = progress();
  team.sides.forEach((side, t) => {
    const list = start ? side : waiting(t);
    list.forEach((m, j) => {
      const p = start ? team.poster[t][t ? team.shown.indexOf(m) : j] : placeOf(m, t), rest = start ? POSES.salute : REST[j % 2];
      let pose = m.pose = k < 1 && m.was && !start ? blend(m.was, rest, k) : { ...rest };
      if (m.up > .02) pose = blend(pose, POSES.raise, Math.min(1, m.up * 1.6));
      pose = { ...pose, x: 0, hy: pose.hy + Math.sin(clock * 2.1 + j * 1.7 + t) * 2.5 };
      if (k > 0 && k < 1) { pose.fy += 16 * Math.max(0, Math.sin(clock * 15)); pose.by += 16 * Math.max(0, -Math.sin(clock * 15)); }
      const s = p.z / zoom, pale = '#8d76dd', c = flip ? { suit: pale, armF: pale, armB: pale, legs: pale, shin: pale, shoe: pale, light: '#cfc2ff', blade: pale, pat: t && lilacBands } : dress(looks[t], t ? -1 : 1, p.dim);
      ctx.save(); ctx.translate(cam.x + (p.x - W / 2) / zoom, (ground0 - p.y) / zoom); ctx.scale(t ? -s : s, s);
      if (poster.on) { const h = handOf(pose), q = tipOf(pose); ctx.lineCap = 'round'; ctx.lineWidth = 15; ctx.strokeStyle = '#121016'; ctx.beginPath(); ctx.moveTo(...h); ctx.lineTo(...q); ctx.stroke(); }
      drawFencer(ctx, pose, { ...c, gap: poster.on ? '#121016' : bg });
      if (t) ctx.scale(-1, 1);
      if (!start && !poster.on && k === 1) {
        if (m.name === team.up[t].name && m.bot === false && !m.call) { ctx.restore(); return; } // the same person is on the piste now
        ctx.scale(1, -1); ctx.font = '700 38px Archivo, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#a9a3b8'; ctx.fillText(m.name, 0, 56);
        if (m.call) { // the move they would play
          ctx.fillStyle = '#f4f3f8'; ctx.beginPath(); ctx.roundRect(-60, -510, 120, 116, 22); ctx.moveTo(-20, -396); ctx.lineTo(20, -396); ctx.lineTo(0, -362); ctx.fill();
          ctx.translate(-42, -494); ctx.scale(3.5, 3.5); ctx.strokeStyle = '#121016'; ctx.lineWidth = 2.6; ctx.lineCap = ctx.lineJoin = 'round'; ctx.stroke(PATHS[m.call]);
        }
      }
      ctx.restore();
    });
  });
}
// How far the fencer on the piste still is from their place, in arena units.
function ringOffset(i, zoom, ground0) {
  const k = progress(); if (k >= 1) return null;
  const p = placeOf(team.up[i], i);
  return { x: (p.x - W / 2) / zoom - worldX(i, 0), y: (ground0 - p.y) / zoom, s: p.z / zoom, walk: k > 0 };
}

// ---------- the match ----------
function startTeam(again) {
  if (again) { shuffle(team.sides[1]); moveOut(() => { shuffle(team.sides[1]); team.bout = 0; }); }
  else {
    team.sides.forEach((side, t) => side.forEach((m, k) => { m.from = team.poster[t][t ? team.shown.indexOf(m) : k]; m.was = m.pose = { ...POSES.salute }; }));
    fencers.forEach(f => { f.pose = { ...POSES.salute }; f.shown = null; f.wob = 0; f.q = []; }); duel.rest = 1;
  }
  start(true);
}
const freshBout = score => newMatch(score, TEAM_GATES[team.bout]);
function handOver() {
  const score = [...match.score];
  document.documentElement.classList.remove('flip'); document.querySelectorAll('.lit').forEach(e => e.classList.remove('lit'));
  fencers.forEach(f => { f.pin = false; f.q = []; f.tw = null; f.trail = []; });
  moveOut(() => { team.bout++; }); match = freshBout(score);
  foe = team.up[1].foe; scene = null; spark = null; burst = null; freeze = 0; slow = 1; slowLeft = 0; picks = [null, null]; idle = 0;
  Object.assign(cam, { tx: ground, tz: 1, want: 1 });
  [0, 1].forEach(i => go(i, 0, .8, 'guard')); team.steps = 0;
  setPhase('hand'); const n = team.up[0].name, last = team.bout === TEAM_GATES.length - 1;
  say(tr('Hand over'), tr(`${team.mine ? 'You take' : '{name} takes'} it from {score}. First to {target} ${last ? 'wins the match' : 'ends the bout'}.`, { name: n, score: score.join('–'), target: match.target }));
  hud(); measure();
}
function teamFrame(dt) {
  if (team.swap < 1) { team.swap = Math.min(1, team.swap + dt / 1); const n = Math.floor(team.swap * 5); if (n !== team.steps && team.swap < 1) { team.steps = n; sfx.step(.7); } }
  team.sides.flat().forEach(m => { m.up *= Math.exp(-dt * 1.6); });
  if (phase === 'hand' && idle > 2.4) greet();
}
// The bench of the player's own bout says what it would do. It only knows what everybody has seen.
function askBench() {
  team.sides.flat().forEach(m => { m.call = null; });
  team.hints = net ? net.hints.map((h, i) => ({ m: team.sides[0].find(m => m.id === h.id), at: .35 + i * .3 + Math.random() * .8, move: h.move })) : team.mine ? waiting(0).map((m, i) => ({ m, at: .35 + i * .3 + Math.random() * .8, move: advise(match, 0, legal(match, 0)) })) : [];
}
function teamPick(gone) { // during a pick: hints arrive, a teammate decides alone if you say nothing
  let fresh = false;
  team.hints.forEach(h => { if (!h.m.call && gone >= h.at) { h.m.call = h.move; fresh = true; } });
  if (fresh) { sfx.tick(); hud(); }
  if (!net && !team.mine && gone > 1.2 && !picks[0]) { picks[0] = botMove(team.up[0].foe, match, 0, legal(match, 0)); reveal(); }
}
function teamHud() {
  [0, 1].forEach(p => {
    $('note' + p).parentNode.firstChild.data = team.up[p].you && net && myNick || team.up[p].name; $('bar' + p).style.width = match.score[p] / TEAM_GATES[2] * 100 + '%';
    if (!p && !team.mine && !$('note0').textContent && phase === 'pick') $('note0').textContent = picks[0] && picks[0] !== 'none' ? tr('You called ' + picks[0]) : team.watching ? tr('A bot, fencing alone') : team.up[0].bot === false ? tr('Call a move for them') : tr('Call a move or watch');
  });
  [...$('gates').children].forEach(e => e.classList.toggle('on', +e.textContent === match.target));
  MOVES.forEach(m => { $('m-' + m).dataset.calls = team.mine && phase === 'pick' ? waiting(0).filter(w => w.call === m).map(w => w.name[0]).join('') : ''; });
}
function teamWhy(r) { // the same as why(), for a bout somebody else fences
  const [A, B] = team.up.map(m => m.name), [a, b] = r.moves, two = Math.max(...r.points) > 1 ? ' ' + tr('Cornered: 2 points.') : '';
  if (r.cancelled) return tr('A double can’t finish it for both.');
  if (r.both) return tr('Both lunged. {score}.', { score: r.points.join('–') });
  if (r.points[0]) return (b === 'none' ? tr('{A} hesitated.', { A: B }) : tr(`{A}’s ${a} beats {B}’s ${b}.`, { A, B })) + two;
  if (r.points[1]) return (a === 'none' ? tr('{A} hesitated.', { A }) : tr(`{A}’s ${b} beats {B}’s ${a}.`, { A: B, B: A })) + two;
  if (r.pushed >= 0) return isCornered(r.state, r.pushed) ? tr('{A} fell for the feint and is cornered.', { A: [A, B][r.pushed] }) : tr('{A} fell for the feint.', { A: [A, B][r.pushed] });
  if (a === 'lunge' && b === 'retreat') return tr('Out of range. {A} can’t lunge next.', { A });
  if (b === 'lunge' && a === 'retreat') return tr('{A} missed and can’t lunge next.', { A: B });
  return tr('No touch.');
}

$('team').onclick = () => { wake(); turn.team(); };
$('ready').onclick = () => team.online ? team.online.go() : startTeam(false);
