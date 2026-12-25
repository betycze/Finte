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
let mine = recall('finte-own', v => readOwn(v) && kitOf(v), ''), editing = false;
let myKit = recall('finte-kit', kitOf, 'red'), rival = recall('finte-foe', v => v === '?' || FENCERS[v], '0'), theirKit = 'green';
let rivalKit = recall('finte-foe-kit', v => KITS[v]?.flag && v, ''); // a country for the bot, or '' for its own colours
let picked = !!recall('finte-foe', v => v, '') || !!rivalKit; // until you have chosen an opponent, the poster shows the green one
let myNick = cleanNick(recall('finte-nick', v => v, '')); // only friends you play online see it
let dressing = false; // the whole team changes, in the line-up
let looks = [KITS.red, KITS.green], pickFrom, tab = 0, foeTab = 0, tellKit = () => { };

const worn = () => team?.kit || myKit; // online a teammate may have picked it
// Who wears what right now. Scores, lamps and marks take their colours from here too.
function foeKit(inTeam = !!team) {
  if (cup) return KITS[FENCERS[phase === 'start' ? cup.next() ?? foe : foe].kit];
  if (!inTeam && !net && phase === 'start' && (choosing ? pickFrom : document.body.dataset.lobby) === 'open') return SHADOW; // your friend is still on the way
  const solo = !inTeam && !pickFrom && document.body.dataset.lobby !== 'open' && document.body.dataset.lobby !== 'guest' && !net;
  return !solo ? KITS[inTeam ? team?.foeKit || 'green' : theirKit] : phase === 'start' && !choosing && !picked ? KITS.green : rivalKit ? KITS[rivalKit] : phase === 'start' && rival === '?' ? MYSTERY : KITS[FENCERS[phase === 'start' ? rival : foe].kit];
}
function setLooks() {
  const me = KITS[worn()];
  looks = [me, tale ? tale.kit : foeKit() === SHADOW ? SHADOW : against(me, foeKit())];
  const css = document.documentElement.style;
  ['me', 'foe'].forEach((n, i) => { css.setProperty('--' + n, looks[i].main); css.setProperty('--on-' + n, textOn(looks[i].main)); css.setProperty('--lamp-' + n, swatch(looks[i], 90, 96)); css.setProperty('--wide-' + n, swatch(looks[i], 120, 80)); css.setProperty('--flag-' + n, looks[i].flag ? swatch(looks[i], 42, 30) : 'none'); $('score' + i).classList.toggle('flag', !!looks[i].flag); });
  honours.chip();
}

function openPick() {
  const lobby = document.body.dataset.lobby, from = lobby === 'ask' ? undefined : lobby; pickFrom = from; choosing = picked = true; tab = KITS[myKit].flag ? 1 : 0; foeTab = rivalKit ? 1 : 0;
  document.body.dataset.lobby = 'pick'; document.body.classList.toggle('jacket', !!from); $('go').textContent = from ? tr('Done') : tr('Fight'); $('cancel').textContent = tr('Menu');
  fencers.forEach(f => { f.q = []; f.tw = { from: { ...f.shown || f.pose }, to: POSES.guard, t0: 0, dur: .3 }; }); duel.t = 0; duel.rest = 1; burst = null; bits = [];
  showPick(); measure(); $('go').focus({ preventScroll: true });
}
// In the team relay the line-up stays where it is and only the numbers make room for the jackets.
function openDress() {
  dressing = true; tab = KITS[worn()].flag ? 1 : 0; document.body.classList.add('dressing'); $('go').textContent = tr('Done');
  showPick(); measure(); $('go').focus({ preventScroll: true });
}
function closeDress() { dressing = false; document.body.classList.remove('dressing'); measure(); $('jacket').focus({ preventScroll: true }); }
function donePick() { choosing = editing = false; document.body.classList.remove('editing'); delete document.body.dataset.lobby; document.body.classList.remove('jacket'); $('cancel').textContent = tr('Cancel'); }
function closePick() {
  const from = pickFrom; donePick(); duel.t = 0; duel.by = 1; duel.hit = true; fencers.forEach(f => { f.q = []; f.tw = null; f.pose = { ...POSES.guard }; });
  if (from) document.body.dataset.lobby = from;
  pickFrom = undefined; setLooks(); measure();
}
function showTabs(el, on) { [...el.children].forEach((b, i) => { b.classList.toggle('on', i === on); b.setAttribute('aria-pressed', i === on); }); }
function showSwatches(grid, list, flags) {
  grid.classList.toggle('flags', flags);
  if (grid.dataset.list === '' + list) return;
  grid.dataset.list = list; grid.innerHTML = list.map(k => `<button data-k="${k}" aria-label="${tr(KITS[k].name)}" title="${tr(KITS[k].name)}"></button>`).join('');
  [...grid.children].forEach(b => { b.style.backgroundImage = swatch(KITS[b.dataset.k], 64, flags ? 45 : 64); });
}
function showPick() {
  const grid = $('kits').querySelector('.grid'), foes = $('rivals'), lands = $('lands');
  showTabs($('tabs'), tab); showSwatches(grid, tab ? COUNTRIES : COLOURS, !!tab);
  showTabs($('foetabs'), foeTab); showSwatches(lands, COUNTRIES, true);
  showOwn();
  foes.hidden = !!foeTab; lands.hidden = !foeTab; $('own').hidden = !rivalKit;
  if (!foes.children.length) {
    foes.innerHTML = [...FENCERS.map((f, i) => `<button data-k="${i}"><b></b>${tr(f.name.slice(4))}</button>`), `<button data-k="?"><b>?</b>${tr('Surprise')}</button>`].join('');
    FENCERS.forEach((f, i) => { foes.children[i].firstChild.style.backgroundImage = portrait(KITS[f.kit]); });
  }
  for (const [el, v] of [[grid, worn()], [$('mine'), worn()], [foes, rival], [lands, rivalKit]]) [...el.children].forEach(b => { b.classList.toggle('on', b.dataset.k === v); b.setAttribute('aria-pressed', b.dataset.k === v); });
  setLooks();
}
const nudge = i => { sfx.pick(); wobble(i, 9); }; // the one who changed shakes the blade
const wear = k => { myKit = k; keep('finte-kit', k); tellKit(); if (dressing) { if (team.kit) team.kit = k; team.sides[0].forEach(m => { m.up = .45; }); sfx.pick(); } else nudge(0); showPick(); };
$('tabs').onclick = e => { const i = [...$('tabs').children].indexOf(e.target); if (i >= 0) { tab = i; showPick(); } };
$('kits').querySelector('.grid').onclick = e => { const k = e.target.dataset.k; if (k) wear(k); };
$('rivals').onclick = e => { const b = e.target.closest('button'); if (b) { rival = b.dataset.k; keep('finte-foe', rival); dressRival(''); } }; // in its own colours again. A country goes on after the opponent
$('foetabs').onclick = e => { const i = [...$('foetabs').children].indexOf(e.target); if (i >= 0) { foeTab = i; showPick(); } };
const dressRival = k => { rivalKit = k; keep('finte-foe-kit', k); nudge(1); showPick(); };
$('lands').onclick = e => { const k = e.target.dataset.k; if (k) dressRival(k); };
$('own').onclick = () => { dressRival(''); $('foetabs').lastElementChild.focus({ preventScroll: true }); };
$('go').onclick = () => { wake(); if (editing) return closeOwn(); if (dressing) return closeDress(); if (pickFrom) return turn.back(); start(false); };
$('jacket').onclick = () => { wake(); team ? openDress() : turn.jacket(); };

function showKits(dt) { duel.t += dt; fencers.forEach(f => animate(f, duel.t, dt)); if (editing) { fencers[0].pose.x = GAP / 2 - 26; fencers[1].pose.x = -4000; fencers.forEach(f => { f.trail = []; }); } }
// Sets the font for a line on the poster, smaller when the words of some language would not fit.
function fitFont(t, size, room, face) {
  const set = s => { ctx.font = face ? `400 ${s}px "Ehmcke Federfraktur"` : `700 ${s}px Archivo, "Helvetica Neue", Arial, sans-serif`; };
  set(size); const w = ctx.measureText(t).width; if (w > room) set(size * room / w);
}
language.change(() => { $('rivals').textContent = ''; for (const g of [$('kits').querySelector('.grid'), $('lands')]) delete g.dataset.list; showPick(); });
function drawPickPoster() { // instead of the logo: a bill for the fight
  const wide = W > H, edge = Math.max(16, W * .036), foe = pickFrom ? { name: 'Friend', line: '' } : rival === '?' ? { name: 'Surprise', line: 'Any of the five.' } : FENCERS[rival], room = wide ? W * .44 - edge : W - 24;
  const text = (t, x, y, s, side, face) => { fitFont(t, s, room, face); ctx.textAlign = side; ctx.fillText(t, x, y); };
  ctx.fillStyle = INK; ctx.textBaseline = 'alphabetic';
  if (editing) {
    const [p, a, b] = KITS[mine].own, s = wide ? Math.min(H * .137, W * (H < 480 ? .062 : .074)) : Math.min(W * .165, H * .085), y = wide ? Math.max(s * 1.08, H * .147) : Math.max(46 + s * .7, H * .13), u = wide ? Math.max(13, s * .19) : Math.max(14, s * .23);
    text(tr('Your colours'), wide ? edge : W / 2, y, s, wide ? 'left' : 'center', true); return text(tr('{pattern}, {one} and {two}', { pattern: tr(OWN_PATTERNS[p][0]), one: tr(OWN_COLOURS[a][0]).toLowerCase(), two: tr(OWN_COLOURS[b][0]).toLowerCase() }), wide ? edge + 2 : W / 2, y + (wide ? u * 2 : Math.max(24, s * .5)), u, wide ? 'left' : 'center');
  }
  if (wide) {
    const s = Math.min(H * .137, W * (H < 480 ? .062 : .074)), y = Math.max(s * 1.08, H * .147), u = Math.max(13, s * .19), mine = KITS[myKit];
    text(tr('You'), edge, y, s, 'left', true); text(tr(foe.name), W - edge, y, s, 'right', true);
    text(mine.own ? tr('Your own') : tr(mine.name), edge + 2, y + u * 2, u, 'left'); text(tr(foe.line), W - edge - 2, y + u * 2, u, 'right');
  } else {
    const s = Math.min(W * .165, H * .085), y = Math.max(46 + s * .7, H * .13);
    text(tr(foe.name), W / 2, y, s, 'center', true); text(tr(foe.line), W / 2, y + Math.max(24, s * .5), Math.max(14, s * .23), 'center');
  }
}

// ---------- your own jacket ----------
// The first one starts from the kit you wear, so there is never an empty form.
const START = { red: 'xahga', green: 'xbdhb', yellow: 'xccha', blue: 'xgega', pink: 'xdfga', white: 'xhgha' };
function showOwn() {
  const el = $('mine'); el.hidden = !!tab || dressing && !mine; // in the line-up you can only put it on
  el.classList.toggle('made', !!mine); el.dataset.k = mine;
  el.innerHTML = mine ? `<button data-k="${mine}" aria-label="${tr('Your own jacket')}"></button><button data-edit>${tr('Edit yours')}</button>` : `<button data-edit>${tr('+ Make your own')}</button>`;
  if (mine) el.firstChild.style.backgroundImage = swatch(KITS[mine], 64, 45);
}
function wearOwn(v) { mine = 'x' + v.map(n => String.fromCharCode(97 + n)).join(''); kitOf(mine); myKit = mine; keep('finte-own', mine); keep('finte-kit', mine); tellKit(); }
function openOwn() {
  wearOwn(readOwn(KITS[myKit].own ? myKit : mine || START[myKit] || START.red)); editing = true; document.body.classList.add('editing');
  $('go').textContent = tr('Done'); showPick(); showEditor(); measure(); $('go').focus({ preventScroll: true });
}
function closeOwn() { editing = false; document.body.classList.remove('editing'); $('go').textContent = pickFrom ? tr('Done') : tr('Fight'); fencers.forEach(f => { f.pose = { ...POSES.guard }; f.trail = []; }); showPick(); measure(); $('mine').lastElementChild.focus({ preventScroll: true }); }
function showEditor() {
  const v = KITS[mine].own, rows = [['Pattern', OWN_PATTERNS], ['Colour', OWN_COLOURS], ['Second colour', OWN_COLOURS], ['Cut', CUTS.map(x => [x])]], order = [0, 3, 1, 2];
  $('editor').innerHTML = order.map(r => `<div class="row" data-r="${r}"><span>${tr(rows[r][0])}</span><div role="group" aria-label="${tr(rows[r][0])}">${rows[r][1].map((x, i) => `<button data-i="${i}" aria-label="${tr(x[0])}" title="${tr(x[0])}" aria-pressed="${v[r] === i}" class="${v[r] === i ? 'on' : ''}"></button>`).join('')}</div></div>`).join('');
  order.forEach((r, n) => [...$('editor').children[n].lastChild.children].forEach((b, i) => {
    if (r === 1 || r === 2) return b.style.backgroundColor = OWN_COLOURS[i][1];
    const q = [...v]; q[r] = i; const k = ownKit(...q, false);
    b.style.backgroundImage = r ? picture('cut' + k.look, 88, 62, c => { c.translate(44, 59); c.scale(.155, -.155); drawFencer(c, { ...POSES.guard, bl: -100 }, { ...dress(k, 1), gap: KEY, blade: KEY }); }) : swatch(k, 64, 64);
  }));
}
$('mine').onclick = e => { if ('edit' in e.target.dataset) return wake(), openOwn(); const k = e.target.dataset.k; if (k) wear(k); };
$('editor').onclick = e => {
  const b = e.target.closest('button'); if (!b) return; const r = +b.closest('.row').dataset.r, i = +b.dataset.i, v = [...KITS[mine].own];
  if (r === 1 && v[2] === i) v[2] = v[1]; if (r === 2 && v[1] === i) v[1] = v[2]; // the same colour twice: they trade places
  v[r] = i; wearOwn(v); sfx.pick(); showPick(); showEditor(); $('editor').querySelector(`[data-r="${r}"] [data-i="${i}"]`).focus({ preventScroll: true });
};
