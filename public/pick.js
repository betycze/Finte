// The screen after Play: your jacket on the left, your opponent on the right. Both are remembered on this device.
// Each opponent is one row of FOES in bot.js. The line hints at its character, never at a move. (No k in the names, it reads as t in the display font.)
const FENCERS = [
  { name: 'The Hothead', kit: 'yellow', line: 'Hit it and it gets angry.' },
  { name: 'The Wall', kit: 'blue', line: 'Nothing gets through. Almost.' },
  { name: 'The Jester', kit: 'pink', line: 'Never trust its first move.' },
  { name: 'The Ghost', kit: 'white', line: 'Scores and disappears.' },
  { name: 'The Wolf', kit: 'green', line: 'Can smell a lead.' },
];
const recall = (k, ok, or) => { try { const v = localStorage.getItem(k); return ok(v) ? v : or; } catch { return or; } }, keep = (k, v) => { try { localStorage.setItem(k, v); } catch { } };
let myKit = recall('finte-kit', v => KITS[v] && v, 'red'), rival = recall('finte-foe', v => v === '?' || FENCERS[v], '0'), theirKit = 'green';
let rivalKit = recall('finte-foe-kit', v => KITS[v]?.flag && v, ''); // a country for the bot, or '' for its own colours
let picked = !!recall('finte-foe', v => v, '') || !!rivalKit; // until you have chosen an opponent, the poster shows the green one
let myNick = cleanNick(recall('finte-nick', v => v, '')); // only friends you play online see it
let dressing = false; // the whole team changes, in the line-up
let looks = [KITS.red, KITS.green], pickFrom, tab = 0, foeTab = 0, tellKit = () => { };

const worn = () => team?.kit || myKit; // online a teammate may have picked it
// Who wears what right now. Scores, lamps and marks take their colours from here too.
function foeKit(inTeam = !!team) {
  const solo = !inTeam && !pickFrom && document.body.dataset.lobby !== 'open' && document.body.dataset.lobby !== 'guest' && !net;
  return !solo ? KITS[inTeam ? team?.foeKit || 'green' : theirKit] : phase === 'start' && !choosing && !picked ? KITS.green : rivalKit ? KITS[rivalKit] : phase === 'start' && rival === '?' ? MYSTERY : KITS[FENCERS[phase === 'start' ? rival : foe].kit];
}
function setLooks() {
  const me = KITS[worn()];
  looks = [me, tale ? tale.kit : against(me, foeKit())];
  const css = document.documentElement.style;
  ['me', 'foe'].forEach((n, i) => { css.setProperty('--' + n, looks[i].main); css.setProperty('--on-' + n, textOn(looks[i].main)); css.setProperty('--lamp-' + n, swatch(looks[i], 60, 64)); css.setProperty('--flag-' + n, looks[i].flag ? swatch(looks[i], 42, 30) : 'none'); $('score' + i).classList.toggle('flag', !!looks[i].flag); });
  honours.chip();
}

function openPick() {
  const from = document.body.dataset.lobby; pickFrom = from; choosing = picked = true; tab = KITS[myKit].flag ? 1 : 0; foeTab = rivalKit ? 1 : 0;
  document.body.dataset.lobby = 'pick'; document.body.classList.toggle('jacket', !!from); $('go').textContent = from ? 'Done' : 'Fight'; $('cancel').textContent = 'Menu';
  fencers.forEach(f => { f.q = []; f.tw = { from: { ...f.shown || f.pose }, to: POSES.guard, t0: 0, dur: .3 }; }); duel.t = 0; duel.rest = 1; burst = null; bits = [];
  showPick(); measure(); $('go').focus({ preventScroll: true });
}
// In the team relay the line-up stays where it is and only the numbers make room for the jackets.
function openDress() {
  dressing = true; tab = KITS[worn()].flag ? 1 : 0; document.body.classList.add('dressing'); $('go').textContent = 'Done';
  showPick(); measure(); $('go').focus({ preventScroll: true });
}
function closeDress() { dressing = false; document.body.classList.remove('dressing'); measure(); $('jacket').focus({ preventScroll: true }); }
function donePick() { choosing = false; delete document.body.dataset.lobby; document.body.classList.remove('jacket'); $('cancel').textContent = 'Cancel'; }
function closePick() {
  const from = pickFrom; donePick(); duel.t = 0; duel.by = 1; duel.hit = true; fencers.forEach(f => { f.q = []; f.tw = null; f.pose = { ...POSES.guard }; });
  if (from) document.body.dataset.lobby = from;
  pickFrom = undefined; setLooks(); measure();
}
function showTabs(el, on) { [...el.children].forEach((b, i) => { b.classList.toggle('on', i === on); b.setAttribute('aria-pressed', i === on); }); }
function showSwatches(grid, list, flags) {
  grid.classList.toggle('flags', flags);
  if (grid.dataset.list === '' + list) return;
  grid.dataset.list = list; grid.innerHTML = list.map(k => `<button data-k="${k}" aria-label="${KITS[k].name}" title="${KITS[k].name}"></button>`).join('');
  [...grid.children].forEach(b => { b.style.backgroundImage = swatch(KITS[b.dataset.k], 64, flags ? 45 : 64); });
}
function showPick() {
  const grid = $('kits').lastElementChild, foes = $('rivals'), lands = $('lands');
  showTabs($('tabs'), tab); showSwatches(grid, tab ? COUNTRIES : COLOURS, !!tab);
  showTabs($('foetabs'), foeTab); showSwatches(lands, COUNTRIES, true);
  foes.hidden = !!foeTab; lands.hidden = !foeTab; $('own').hidden = !rivalKit;
  if (!foes.children.length) {
    foes.innerHTML = [...FENCERS.map((f, i) => `<button data-k="${i}"><b></b>${f.name.slice(4)}</button>`), '<button data-k="?"><b>?</b>Surprise</button>'].join('');
    FENCERS.forEach((f, i) => { foes.children[i].firstChild.style.backgroundImage = portrait(KITS[f.kit]); });
  }
  for (const [el, v] of [[grid, worn()], [foes, rival], [lands, rivalKit]]) [...el.children].forEach(b => { b.classList.toggle('on', b.dataset.k === v); b.setAttribute('aria-pressed', b.dataset.k === v); });
  setLooks();
}
const nudge = i => { sfx.pick(); wobble(i, 9); }; // the one who changed shakes the blade
$('tabs').onclick = e => { const i = [...$('tabs').children].indexOf(e.target); if (i >= 0) { tab = i; showPick(); } };
$('kits').lastElementChild.onclick = e => { const k = e.target.dataset.k; if (k) { myKit = k; keep('finte-kit', k); tellKit(); if (dressing) { if (team.kit) team.kit = k; team.sides[0].forEach(m => { m.up = .45; }); sfx.pick(); } else nudge(0); showPick(); } };
$('rivals').onclick = e => { const b = e.target.closest('button'); if (b) { rival = b.dataset.k; keep('finte-foe', rival); nudge(1); showPick(); } };
$('foetabs').onclick = e => { const i = [...$('foetabs').children].indexOf(e.target); if (i >= 0) { foeTab = i; showPick(); } };
const dressRival = k => { rivalKit = k; keep('finte-foe-kit', k); nudge(1); showPick(); };
$('lands').onclick = e => { const k = e.target.dataset.k; if (k) dressRival(k); };
$('own').onclick = () => { dressRival(''); $('foetabs').lastElementChild.focus({ preventScroll: true }); };
$('go').onclick = () => { wake(); if (dressing) return closeDress(); if (pickFrom) return closePick(); start(false); };
$('jacket').onclick = () => { wake(); team ? openDress() : openPick(); };

function showKits(dt) { duel.t += dt; fencers.forEach(f => animate(f, duel.t, dt)); }
function drawPickPoster() { // instead of the logo: a bill for the fight
  const wide = W > H, edge = Math.max(16, W * .036), foe = pickFrom ? { name: 'Friend', line: '' } : rival === '?' ? { name: 'Surprise', line: 'Any of the five.' } : FENCERS[rival];
  const text = (t, x, y, s, side, face) => { ctx.font = face ? `400 ${s}px "Ehmcke Federfraktur"` : `700 ${s}px Archivo, "Helvetica Neue", Arial, sans-serif`; ctx.textAlign = side; ctx.fillText(t, x, y); };
  ctx.fillStyle = INK; ctx.textBaseline = 'alphabetic';
  if (wide) {
    const s = Math.min(H * .137, W * (H < 480 ? .062 : .074)), y = Math.max(s * 1.08, H * .147), u = Math.max(13, s * .19), mine = KITS[myKit];
    text('You', edge, y, s, 'left', true); text(foe.name, W - edge, y, s, 'right', true);
    text(mine.name, edge + 2, y + u * 2, u, 'left'); text(foe.line, W - edge - 2, y + u * 2, u, 'right');
  } else {
    const s = Math.min(W * .165, H * .085), y = Math.max(46 + s * .7, H * .13);
    text(foe.name, W / 2, y, s, 'center', true); text(foe.line, W / 2, y + Math.max(24, s * .5), Math.max(14, s * .23), 'center');
  }
}
