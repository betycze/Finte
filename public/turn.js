// The ways between the screens, all of them made by a blade.
// Play: the blade of the logo runs on and takes the whole word with it, a second one uncovers the names, and the box deals the jackets.
// The first Play ever: the box claps shut and opens with the question whether you want the lessons.
// Play a friend: the box claps shut and opens as the lobby, the opponent leaves and the shadow of a friend comes. Your jacket, from there: like Play.
// Team relay: the same blade, but the rest of both teams run in and the box deals the numbers.
// Menu, from those screens: the same backwards. Menu, from a match: the two halves of the poster close again, which is the slash after Fight backwards.
// Tournament: like Play, but the table opens where the word was. After a bout the halves close on it.
// New order: the halves close, all six run to their places, and the opponents change theirs before your eyes.
const turn = (() => {
  const SWAP = .66, END = 1.4, SHUT = .9, BACK = 1.35, FOLD = .42, TRACE = '#8f78e2'; // seconds: the word is gone and the other screen takes over; all done; the halves meet. The way back runs BACK times as fast
  let way = 0, p = 0, last = null, word = null, home = null, tiles = [], shut = null, relay = false, march = null, stepIn = 0, folding = null, guest = null, toCup = false; // way: 1 to the jackets, -1 back. p: the moment on the way there, also when it runs backwards
  const soft = k => k * k * k * (k * (k * 6 - 15) + 10); // starts and stops gently
  const part = (a, b) => clamp01((p - a) / (b - a)), mixed = (a, b, k) => a + (b - a) * k;

  function sprite(r) { // the plain logo once in ink and once as a trace of itself
    const make = tint => {
      const el = document.createElement('canvas'), c = el.getContext('2d'); el.width = r.width * dpr; el.height = r.height * dpr;
      if (logo.complete && logo.naturalWidth) c.drawImage(logo, 0, 0, el.width, el.height);
      if (tint) { c.globalCompositeOperation = 'source-in'; c.fillStyle = tint; c.fillRect(0, 0, el.width, el.height); } return el;
    };
    return { ink: make(), trace: make(TRACE), r };
  }
  const place = () => ({ x: poster.x, floor: poster.floor, base: poster.base, box: poster.box, logo: poster.logo });

  // ---------- Play, and back ----------
  const fade = delay => ['buttons', 'status'].forEach(id => tiles.push($(id).animate([{ opacity: 1 }, { opacity: 0 }], { duration: 150, delay, fill: 'forwards' }))); // before the box changes its buttons
  function begin(dir, toTeam, crew, open) { // crew, open: a team that is already there, and what shows it
    way = dir; relay = toTeam; document.body.classList.add('turning'); burst = null; bits = [];
    if (dir > 0) {
      p = 0; home = place(); word = sprite(home.logo); sfx.clink(); setTimeout(sfx.whoosh, 180);
      fade(480);
      Object.assign(duel, { t: 0, by: 1, hit: true }); fencers.forEach((f, i) => { f.wob = 0; f.q = []; f.tw = null; if (f.shown) f.pose = { ...f.shown }; f.tw = { from: { ...f.pose }, to: { ...POSES.hop, x: -38 }, t0: .1, dur: .5 }; });
      if (relay) gather(crew, open);
    } else { p = END; last = place(); if (relay) { gather(); dealTeam(true); } else if (toCup) dealCup(true); else deal(true); fade(390); sfx.whoosh(); }
  }
  function swap() {
    tiles.forEach(a => a.cancel()); tiles = [];
    const was = $('box').getBoundingClientRect(), from = place();
    if (way > 0) { if (relay) { join(); march.open ? march.open() : openTeam(march.crew); } else if (toCup) { cup = tournament.enter(); cup.open(); } else openPick(); last = place(); sfx.whoosh(); relay ? dealTeam() : toCup ? dealCup() : deal(); }
    else { if (relay) { closeTeam(); march.stranger.forEach((s, i) => { if (s) enterStranger(i); }); } else if (toCup) tournament.close(); else closePick(); home = place(); word = sprite(home.logo); } // the window may have changed since
    const now = $('box').getBoundingClientRect(), css = getComputedStyle($('box')), size = r => ({ width: r.width + 'px', height: r.height + 'px', minWidth: 0, top: `${parseFloat(css.top) + (r.top + r.height / 2) - (now.top + now.height / 2)}px` });
    tiles.push($('box').animate([size(was), size(now)], { duration: 380, easing: 'cubic-bezier(.45,0,.2,1)' }), ...['buttons', 'status'].map(id => $(id).animate([{ opacity: 0 }, { opacity: 0, offset: .45 }, { opacity: 1 }], 460)));
    if (way > 0) { poster.x = from.x; poster.floor = from.floor; poster.base = from.base; if (!relay) fencers.forEach(f => { f.tw.dur = .6; }); }
  }
  function deal(back) { // from the box to their places, the far ones first
    const b = $('box').getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2;
    [$('kits').querySelector('.grid'), $('mine'), $('rivals'), $('lands')].forEach(grid => { if (!grid.hidden) fly([...grid.children], x, y, back); });
    for (const el of document.querySelectorAll('#kits>.tabs,#foes>.tabs')) tiles.push(el.animate(back ? [{ opacity: 1 }, { opacity: 0 }] : [{ opacity: 0 }, { opacity: 1 }], { duration: back ? 220 : 420, delay: back ? 0 : 200, fill: 'both' }));
  }
  function dealCup(back) { // the table slides in from the side row by row, the bracket card by card
    const n = W > H ? -60 : 0; if (calm) return;
    tiles.push($('cup').animate(back ? [{ opacity: 1 }, { opacity: 0 }] : [{ opacity: 0 }, { opacity: 1 }], { duration: 240, fill: 'both' }));
    if (!back) [...$('cup').querySelectorAll('tr,.card,.last')].forEach((el, i) => tiles.push(el.animate([{ opacity: 0, transform: `translate(${n}px,${n ? 0 : 24}px)` }, { opacity: 1, transform: 'none' }], { duration: 340, delay: 60 + i * 55, fill: 'backwards', easing: 'cubic-bezier(.2,.8,.25,1)' })));
  }
  function fly(all, x, y, back, late = 260) {
    const n = all.length;
    all.forEach(el => {
      const r = el.getBoundingClientRect(), dx = x - r.left - r.width / 2, dy = y - r.top - r.height / 2, s = dx > 0 ? -1 : 1, at = (k, up) => `translate(${dx * k}px,${dy * k - up}px) rotate(${s * 170 * k}deg)`;
      const order = all.filter(o => Math.abs(o.getBoundingClientRect().left - r.left) > 2 && Math.abs(x - o.getBoundingClientRect().left) > Math.abs(x - r.left)).length / n;
      const steps = [{ transform: at(1, 0) }, { transform: at(.45, Math.min(70, H * .1)) }, { transform: 'none' }];
      tiles.push(el.animate(back ? steps.reverse() : steps, back ? { duration: 340, delay: (1 - order) * 130, fill: 'both', easing: 'cubic-bezier(.5,0,.7,.4)' } : { duration: 480, delay: 60 + order * late, fill: 'backwards', easing: 'cubic-bezier(.25,.6,.3,1)' }));
    });
  }
  function done() {
    const far = way > 0; way = 0; march = null; tiles.forEach(a => a.cancel()); tiles = []; word = null; document.body.classList.remove('turning'); measure();
    if (!far) { if (relay) fencers.forEach(f => { f.tw = null; f.pose = { ...POSES.guard }; }); $(document.body.dataset.lobby ? 'jacket' : 'play').focus({ preventScroll: true }); logoArt.seek(9); sfx.clink(); shake = 4; }
    else if (relay) $('ready').focus({ preventScroll: true });
  }

  // ---------- six fencers on their way to the line-up ----------
  const RUN = [.3, 1.4], MIX = [1.45, 2.05], SET = .25, RUSH = { ...POSES.guard, lean: 14, bl: -20 }, YIELD = { ...POSES.guard, lean: -4, bl: 14 }, LEAP = { ...POSES.hop, x: 0, fy: 40, by: 52, bl: 40 }; // seconds after New order: running, changing places, and the salute
  // Team relay from the menu, and back. The pair on the poster are two of the six, the others come from outside.
  function gather(crew = team || newTeam(), open) {
    const colours = open ? crew.looks : team ? looks : [KITS[myKit], against(KITS[myKit], KITS.green)], from = new Map(), z = poster.base * .85, far = 340 * z; // so far out that not even a blade shows
    if (!team) { // where will they stand? The page knows once it has the line-up
      const was = document.body.dataset.lobby; team = crew; document.body.dataset.lobby = 'team'; document.body.classList.add('team'); lineUp(); teamPlaces();
      team = null; if (was) document.body.dataset.lobby = was; else delete document.body.dataset.lobby; document.body.classList.remove('team');
    }
    const stranger = (way > 0 ? looks : [KITS[myKit], against(KITS[myKit], foeKit(false))]).map((k, i) => unlikeKit(k, colours[i])); // whoever wears other colours on the poster is not in this team
    crew.sides.forEach((side, t) => side.forEach((m, j) => {
      const s = t ? crew.shown.indexOf(m) : j, back = t ? s : 2 - s; // how far behind the first one
      if (back || stranger[t]) from.set(m, { x: t ? W + far + back * 150 * z : -far - back * 150 * z, z, out: true, pose: POSES.guard, at: .3 });
      else if (way < 0) from.set(m, { x: W / 2 + worldX(t, 0) * poster.base, z: poster.base, pose: POSES.guard, at: SWAP, pair: true });
      else m.first = true;
    }));
    march = { crew, from, looks: colours, run: [SWAP, 1.15], stranger, open };
    if (way > 0) stranger.forEach((s, i) => { if (s) sendAway(i); });
  }
  const away = () => W / 2 / poster.base + 160, unlikeKit = (a, b) => a.name !== b.name || a.look !== b.look;
  const sendAway = i => { fencers[i].tw = { from: { ...fencers[i].pose }, to: { ...POSES.guard, x: -away() }, t0: .05, dur: .55, walk: 26 }; };
  function join() { march.crew.sides.forEach((side, t) => side.forEach(m => { if (!m.first) return; delete m.first; const q = { ...fencers[t].shown || fencers[t].pose }; march.from.set(m, { x: W / 2 + worldX(t, q.x) * poster.base, z: poster.base, pose: { ...q, x: 0 }, at: SWAP, lead: 0, pair: true }); })); }
  function enterStranger(i) { const f = fencers[i]; f.pose = { ...POSES.guard, x: -away() }; f.tw = { from: { ...f.pose }, to: POSES.guard, t0: 0, dur: .45, walk: 26 }; }
  // Everybody on their way at this moment, in screen pixels. Runs backwards as well.
  function figures(ground0) {
    if (!march) return null;
    const { crew, from, run, mix } = march, now = march.t ?? p, dir = way < 0 ? -1 : 1, list = [];
    crew.sides.forEach((side, t) => side.forEach((m, j) => {
      const a = from.get(m); if (!a || a.pair && !team) return; // the pair is on the poster by itself until the logo is gone
      const s = t ? crew.shown.indexOf(m) : j, P = crew.poster[t][t && mix ? 2 - s : s], F = crew.poster[t][s], ahead = t ? -1 : 1;
      const e = clamp01((now - a.at) / (run[1] - a.at)), k = soft(e);
      const v = mix ? clamp01((now - mix[0]) / (mix[1] - mix[0])) : 1, set = soft(clamp01((now - (t && mix ? mix[1] : run[1])) / SET));
      const steps = (pose, w, dx) => { pose = blend(pose, { ...pose, ...dx * ahead * dir > 0 ? RUSH : YIELD }, w); // nobody turns his back: the way back is a retreat
         pose.fy += 20 * w * Math.max(0, Math.sin(clock * 15 + j)); pose.by += 20 * w * Math.max(0, -Math.sin(clock * 15 + j)); return pose; };
      const still = soft(clamp01((now - a.at + (a.lead ?? .3)) / .3));
      let pose = blend(blend(a.pose, { ...a.pose, ...POSES.guard }, still), POSES.salute, set);
      const f = { t, x: a.x + (P.x - a.x) * k, y: ground0 + (P.y - poster.floor) * (a.out ? 1 : k), z: a.z + (P.z - a.z) * k, dim: (a.dim || 0) * (1 - k) };
      if (e > 0 && e < 1) pose = steps(pose, Math.min(1, 6 * e * (1 - e)), P.x - a.x);
      if (t && mix && v > 0 && v < 1) {
        const at = v => { const q = inOut(v); return { ...f, x: P.x + (F.x - P.x) * q, y: f.y - (s === 2 ? 760 * F.z * q * (1 - q) : 0) }; }, up = Math.min(1, 5 * v * (1 - v));
        if (s === 2) { // over the others
          pose = blend(pose, { ...pose, ...LEAP }, up);
          for (const lag of [.2, .1]) if (v > lag) list.push({ ...at(v - lag), pose, ghost: true, top: -1 });
          return list.push({ ...at(v), pose, top: 1 });
        }
        return list.push({ ...at(v), pose: s ? blend(pose, { ...pose, ...POSES.dip, x: 0 }, up * .6) : steps(pose, up, F.x - P.x) });
      }
      pose.hy += Math.sin(clock * 2.1 + j * 1.7 + t) * 2.5 * set; list.push({ ...f, pose });
    }));
    return list.sort((a, b) => (a.top || 0) - (b.top || 0));
  }
  function dealTeam(back) {
    const b = $('box').getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2, all = id => [...document.querySelectorAll(`#${id} b`)], mix = march?.mix;
    fly(all('us'), x, y, back, 120); fly(all('them'), x, y, back, 120);
    for (const id of ['us', 'them']) for (const el of document.querySelectorAll(`#${id} span`)) tiles.push(el.animate(back ? [{ opacity: 1 }, { opacity: 0 }] : [{ opacity: 0 }, { opacity: 1 }], { duration: 220, delay: back ? 0 : mix && id === 'them' ? (mix[1] - SHUT) * 1000 : 420, fill: 'both' }));
    if (!mix) return;
    const [one, , three] = all('them'), d = three.getBoundingClientRect().left - one.getBoundingClientRect().left; // the question marks go with their fencers
    [[one, d, 0], [three, -d, -Math.min(46, H * .07)]].forEach(([el, dx, up]) => tiles.push(el.animate([{ transform: `translate(${dx}px,0)` }, { transform: `translate(${dx / 2}px,${up}px) rotate(${up ? 20 : -8}deg)` }, { transform: 'none' }], { duration: (mix[1] - mix[0]) * 1000, delay: (mix[0] - SHUT) * 1000, easing: 'ease-in-out' })));
  }
  function settle() { march = null; tiles.forEach(a => a.cancel()); tiles = []; measure(); $('ready').focus({ preventScroll: true }); }

  // ---------- the lobby of a duel, and back ----------
  // The box claps shut until its two lamps touch, and opens again as another one. The opponent leaves meanwhile and somebody else comes:
  // the shadow of a friend, or on the way back the opponent from before. to: the lobby, or nothing for the menu.
  const NARROW = .34, WIDE = .46, EDGES = ['self', 'orders', 'learn'];
  function relabel(to) { if (to) document.body.dataset.lobby = to; else delete document.body.dataset.lobby; }
  function fold(to) {
    const change = () => { relabel(to); setLooks(); measure(); $(to === 'ask' ? 'teach' : to ? 'copy' : 'play').focus({ preventScroll: true }); };
    if (calm) return change();
    const was = document.body.dataset.lobby, old = looks; relabel(to); setLooks(); const next = looks; relabel(was); setLooks();
    if (unlikeKit(old[1], next[1])) swapFoe(next); else folding = { t: 0, next: null };
    Object.assign(folding, { change, to, till: NARROW + WIDE + .1 }); looks = old;
    const c = clap(); tiles.push($('box').animate([c.open, c.shut], { duration: NARROW * 1000, easing: 'cubic-bezier(.55,0,.8,.45)', fill: 'forwards' }), $('buttons').animate([{ opacity: 1 }, { opacity: 0 }], { duration: 130, fill: 'forwards' }));
    for (const el of [$('status'), ...EDGES.map($), document.querySelector('#poster>p')]) tiles.push(el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: 'forwards' }));
    document.body.classList.add('folding'); sfx.whoosh();
  }
  function clap() { // the box as it is now, and shut
    const r = $('box').getBoundingClientRect(), lamp = $('box').firstElementChild.getBoundingClientRect(), pad = lamp.left - r.left, top = parseFloat(getComputedStyle($('box')).top);
    const h = lamp.height + 2 * pad, size = (w, h, y) => ({ width: w + 'px', minWidth: 0, height: h + 'px', top: y + 'px' });
    return { open: size(r.width, r.height, top), shut: size(2 * lamp.width + 2.6 * pad, h, top - (r.height - h) / 2) };
  }
  function reopen() {
    const { change, to } = folding, keepLooks = folding.next && looks; folding.change = null; tiles.forEach(a => a.cancel()); tiles = []; change(); if (keepLooks) looks = keepLooks; // the one who is leaving keeps his jacket on
    if (calm) return;
    const c = clap(); sfx.clink(); shake = 4;
    tiles.push($('box').animate([c.shut, c.open], { duration: WIDE * 1000, easing: 'cubic-bezier(.2,.75,.25,1)' }), $('buttons').animate([{ opacity: 0 }, { opacity: 0, offset: .4 }, { opacity: 1 }], WIDE * 1000 + 80), $('status').animate([{ opacity: 0 }, { opacity: 0, offset: .5 }, { opacity: 1 }], WIDE * 1000 + 160));
    if (to) [...$('self').children].forEach((el, i) => tiles.push(el.animate([{ transform: `translateY(-90px)` }, { transform: 'none' }], { duration: 420, delay: 80 + i * 80, easing: 'cubic-bezier(.2,.8,.25,1)', fill: 'backwards' })));
    for (const el of [$('orders'), $('learn'), document.querySelector('#poster>p')]) tiles.push(el.animate([{ opacity: 0 }, { opacity: 1 }], 300));
    logoArt.play();
  }
  function swapFoe(next) {
    folding = { t: 0, next }; Object.assign(duel, { t: 0, by: 1, hit: true });
    fencers.forEach(f => { f.q = []; if (f.shown) f.pose = { ...f.shown }; f.tw = { from: { ...f.pose }, to: POSES.guard, t0: 0, dur: .4 }; }); sendAway(1);
  }
  function comeIn() { folding.next = null; setLooks(); enterStranger(1); Object.assign(duel, { t: 0, by: 1, hit: true }); }
  function folded() { if (folding.change) reopen(); if (folding.next) comeIn(); folding = null; tiles.forEach(a => a.cancel()); tiles = []; document.body.classList.remove('folding'); measure(); }

  // ---------- Menu after a match ----------
  function close(pick) { // pick: straight to the next opponent
    const arena = { floor, base }, d = ground;
    document.documentElement.classList.remove('flip'); document.querySelectorAll('.lit').forEach(e => e.classList.remove('lit'));
    fencers[0].pose.x += d; fencers[1].pose.x -= d; ground = 0; Object.assign(cam, { tx: 0, tz: 1, want: 1 });
    scene = null; spark = null; burst = null; bits = []; freeze = 0; slowLeft = 0; say('', '');
    poster.on = true; poster.cut = 0; setPhase('start'); $('box').style.transform = '';
    const old = looks[1]; if (pick === 'cup') { cup.open(); if (!cup.over && !calm && unlikeKit(old, looks[1])) { guest = looks; looks = [looks[0], old]; } } else if (pick) openPick(); else { setLooks(); if (!march && !calm && unlikeKit(old, looks[1])) { guest = looks; looks = [looks[0], old]; } measure(); } // a friend stays until the poster is shut, then he makes room
    Object.assign(duel, { t: 0, by: 1, rest: 0, hit: true });
    fencers.forEach(f => { f.pin = false; f.wob = 0; f.trail = []; f.q = []; f.tw = calm ? null : { from: { ...f.pose }, to: POSES.guard, t0: 0, dur: SHUT, walk: 16 }; if (calm) f.pose = { ...POSES.guard }; });
    if (calm) { cam.x = 0; measure(); return; }
    shut = { t: 0, ...arena }; floor = arena.floor; base = arena.base; poster.cut = 1; poster.mix = 1; document.body.classList.add('cut', 'turning'); logoArt.seek(1); sfx.whoosh();
  }
  function land() { // the halves meet
    poster.cut = 0; poster.mix = undefined; document.body.classList.remove('turning', 'cut'); document.body.classList.add('lamps'); Object.assign(shut, { landed: true, t: SHUT }); shake = 4; sfx.clash(); measure();
    if (choosing) deal(); else if (cup) { dealCup(); $('bout').focus({ preventScroll: true }); } else if (march) dealTeam(); else $('play').focus({ preventScroll: true });
    if (guest) { swapFoe(guest); guest = null; }
  }

  return {
    get on() { return !!way || !!folding || !!shut && !shut.landed || !!march; },
    get crew() { return march; }, // more than the pair on the poster
    figures,
    get closing() { return !!shut && !shut.landed; },
    play() { if (calm) return openPick(); if (!this.on) { toCup = false; begin(1); } },
    cup() { if (calm) { cup = tournament.enter(); return cup.open(); } if (!this.on) { toCup = true; begin(1); } },
    deal: dealCup,
    team() { if (calm) return openTeam(); if (!this.on) begin(1, true); },
    join(crew, open) { begin(1, true, crew, open); },
    back() { if (calm) return choosing ? closePick() : cup ? tournament.close() : closeTeam(); if (!this.on) { toCup = !!cup; begin(-1, !choosing && !cup); } },
    fold(to) { if (!this.on) fold(to); },
    get shutting() { return !!folding?.change; },
    jacket() { if (calm) return openPick(); if (!this.on) { toCup = false; begin(1); } }, // in the lobby of a duel
    order() {
      if (this.on) return;
      const from = new Map(); standing().forEach((side, t) => side.forEach(({ at, pose }, k) => {
        const up = k === team.bout, out = !up && (at.x < 0 || at.x > W); // no bench on a phone, they come from outside
        from.set(team.sides[t][k], { x: at.x - (up ? cam.x * base : 0) + (out ? t ? 130 : -130 : 0), out, z: at.z, dim: at.dim, pose, at: RUN[0] });
      }));
      freshOrder(); team.shown.sort((a, b) => from.get(b).x - from.get(a).x); // so they run in without crossing and then change places
      document.body.dataset.lobby = 'team'; lineUp();
      if (!calm) march = { crew: team, from, looks, run: RUN, mix: MIX, t: 0 };
      close();
    },
    close(pick) { if (!this.on) close(pick); },
    skip() { // a tap or a key on the way: be there at once
      if (way) { if ((way > 0) === (p < SWAP)) swap(); done(); }
      else if (shut && !shut.landed) land();
      if (folding) { if (folding.next) { comeIn(); fencers[1].tw = null; fencers[1].pose = { ...POSES.guard }; } folded(); }
      if (march) settle();
    },
    tick(dt) {
      if (march && !calm) {
        fencers[1].trail = [];
        const u = march.t ?? p, [a, b] = march.run; stepIn -= dt; if (u > a && u < b && stepIn <= 0) { sfx.step(.6); stepIn = .13; }
        if (march.mix) { march.t += dt; if (u < MIX[0] && march.t >= MIX[0]) sfx.whoosh(); if (march.t >= MIX[1] + SET) settle(); }
      }
      if (shut) {
        shut.t += dt;
        if (!shut.landed) {
          floor = shut.floor; base = shut.base; // a measure on the way must not move the arena
          const k = clamp01(shut.t / SHUT), open = Math.sqrt(.6 * (1 - soft(k))); // from just outside the screen, slowing down before they meet
          poster.cut = .22 + .78 * open; poster.mix = inOut(1 - k); logoArt.seek(1); if (k === 1) land();
        } else if (shut.t > SHUT + .2) { shut = null; document.body.classList.remove('lamps'); } // the lamps stay lit for a moment
        return;
      }
      if (folding) {
        fencers[1].trail = []; folding.t += dt; poster.box = $('box').getBoundingClientRect(); // the cords hold on to it
        if (folding.change && folding.t >= NARROW) reopen();
        if (folding.next && folding.t >= .6) comeIn(); else if (!folding.next && !folding.change && folding.t >= (folding.till || FOLD)) folded();
      }
      if (!way) return;
      if (relay) fencers.forEach(f => { f.trail = []; });
      const was = p; p += dt * (way > 0 ? 1 : -BACK);
      if ((was < SWAP) !== (p < SWAP)) swap();
      if (p >= SWAP) { const k = soft(part(SWAP, SWAP + .45)); poster.x = mixed(home?.x ?? last.x, last.x, k); poster.floor = mixed(home?.floor ?? last.floor, last.floor, k); poster.base = mixed(home?.base ?? last.base, last.base, k); }
      if (p >= END || p <= 0) done();
    },
    // the word on its way out, drawn instead of the logo
    get word() { return way && p < SWAP && word; },
    drawWord() {
      const { r, ink, trace } = word, by = r.y + r.height * .4258, right = r.x + r.width;
      const at = (t, img) => { // t: seconds after the tap
        const a = inOut(clamp01(t / .16)) - inOut(clamp01((t - .16) / .2)), b = clamp01((t - .16) / (SWAP - .16)) ** 2.4, dx = -r.width * .02 * a + (W - r.x + r.width * .25) * b; // a breath back, then faster and faster
        ctx.save(); ctx.translate(right + dx, by); ctx.transform(1 - .1 * b, 0, .05 * a - .3 * Math.sqrt(b), 1, 0, 0); ctx.drawImage(img, -r.width, r.y - by, r.width, r.height); ctx.restore(); return dx;
      };
      if (p > .02) { at(p - .05, trace); at(p - .025, trace); }
      const x = right + at(p, ink) - r.width * .035, tip = right + (W * 1.1 - right) * soft(clamp01((p - .1) / .3)), w = r.width * .0052;
      if (tip > x) { ctx.fillStyle = INK; ctx.beginPath(); ctx.moveTo(x, by - w); ctx.lineTo(tip, by - w * .6); ctx.lineTo(tip + w * 4, by); ctx.lineTo(tip, by + w * .6); ctx.lineTo(x, by + w); ctx.fill(); }
    },
    // the names appear behind the second blade
    drawNames(paint) {
      if (!way) return paint();
      const x = W * 1.5 * inOut(part(SWAP - .1, SWAP + .42)), y = H * (W > H ? .115 : .11), t = Math.max(3, H * .006);
      ctx.save(); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(x + H * .05, 0); ctx.lineTo(x - H * .1, H * .4); ctx.lineTo(0, H * .4); ctx.clip(); paint(); ctx.restore();
      if (x < W * 1.5) { ctx.fillStyle = BONE; ctx.beginPath(); ctx.moveTo(x - W * .5, y); ctx.lineTo(x + W * .06, y - t); ctx.lineTo(x + W * .06 + t * 6, y); ctx.lineTo(x + W * .06, y + t); ctx.fill(); }
    },
    // how far the cords are pulled out of the box: they whip free, then run back into the jackets
    get loose() { return way && p < SWAP ? part(.12, SWAP) : 0; },
    // the painted strip sinks away with the poster and comes back with it
    get strip() { return way && p >= SWAP ? 1 - soft(part(SWAP, SWAP + .3)) : 0; },
  };
})();
