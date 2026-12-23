// The ways between the screens, all of them made by a blade.
// Play: the blade of the logo runs on and takes the whole word with it, a second one uncovers the names, and the box deals the jackets.
// Menu, from that screen: the same backwards. Menu, from a match: the two halves of the poster close again, which is the slash after Fight backwards.
const turn = (() => {
  const SWAP = .3, END = .68, SHUT = .42, TRACE = '#8f78e2'; // seconds: the word is gone and the other screen takes over; all done; the halves meet
  let way = 0, p = 0, last = null, word = null, home = null, tiles = [], shut = null, then = null; // way: 1 to the jackets, -1 back. p: the moment on the way there, also when it runs backwards
  const part = (a, b) => clamp01((p - a) / (b - a)), mixed = (a, b, k) => a + (b - a) * k;

  function sprite(r) { // the plain logo once in ink and once as a trace of itself
    const make = tint => {
      const el = document.createElement('canvas'), c = el.getContext('2d'); el.width = r.width * dpr; el.height = r.height * dpr;
      if (logo.complete && logo.naturalWidth) c.drawImage(logo, 0, 0, el.width, el.height);
      if (tint) { c.globalCompositeOperation = 'source-in'; c.fillStyle = tint; c.fillRect(0, 0, el.width, el.height); } return el;
    };
    return { ink: make(), trace: make(TRACE), r };
  }
  const place = () => ({ floor: poster.floor, base: poster.base, box: poster.box, logo: poster.logo });

  // ---------- Play, and back ----------
  function begin(dir) {
    way = dir; document.body.classList.add('turning'); burst = null; bits = [];
    if (dir > 0) {
      p = 0; home = place(); word = sprite(home.logo); sfx.whoosh(); sfx.clink();
      Object.assign(duel, { t: 0, by: 1, hit: true }); fencers.forEach((f, i) => { f.wob = 0; f.q = []; f.tw = null; if (f.shown) f.pose = { ...f.shown }; go(i, .06, .2, 'hop', { x: -38 }); });
    } else { p = END; last = place(); deal(true); sfx.whoosh(); }
  }
  function swap() {
    const was = $('box').getBoundingClientRect(), from = place();
    if (way > 0) { openPick(); last = place(); sfx.whoosh(); deal(); }
    else { closePick(); home = place(); word = sprite(home.logo); } // the window may have changed since
    const now = $('box').getBoundingClientRect(), css = getComputedStyle($('box')), size = r => ({ width: r.width + 'px', height: r.height + 'px', minWidth: 0, top: `${parseFloat(css.top) + (r.top + r.height / 2) - (now.top + now.height / 2)}px` });
    tiles.push($('box').animate([size(was), size(now)], { duration: 170, easing: 'cubic-bezier(.2,.8,.3,1)' }), $('buttons').animate([{ opacity: 0 }, { opacity: 0, offset: .4 }, { opacity: 1 }], 200));
    if (way > 0) { poster.floor = from.floor; poster.base = from.base; }
  }
  function deal(back) { // from the box to their places, the far ones first
    const b = $('box').getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2;
    [$('kits').lastElementChild, $('rivals'), $('lands')].forEach(grid => {
      const all = [...grid.children], n = all.length; if (grid.hidden) return;
      all.forEach(el => {
        const r = el.getBoundingClientRect(), dx = x - r.left - r.width / 2, dy = y - r.top - r.height / 2, s = dx > 0 ? -1 : 1, at = (k, up) => `translate(${dx * k}px,${dy * k - up}px) rotate(${s * 170 * k}deg)`;
        const order = all.filter(o => Math.abs(o.getBoundingClientRect().left - r.left) > 2 && Math.abs(x - o.getBoundingClientRect().left) > Math.abs(x - r.left)).length / n;
        const steps = [{ transform: at(1, 0) }, { transform: at(.45, Math.min(70, H * .1)) }, { transform: 'none' }];
        tiles.push(el.animate(back ? steps.reverse() : steps, back ? { duration: 170, delay: (1 - order) * 40, fill: 'both', easing: 'ease-in' } : { duration: 230, delay: 30 + order * 140, fill: 'backwards', easing: 'cubic-bezier(.3,.7,.4,1)' }));
      });
    });
    for (const el of document.querySelectorAll('#kits>.tabs,#foes>.tabs')) tiles.push(el.animate(back ? [{ opacity: 1 }, { opacity: 0 }] : [{ opacity: 0 }, { opacity: 1 }], { duration: back ? 120 : 260, delay: back ? 0 : 90, fill: 'both' }));
  }
  function done() {
    const far = way > 0; way = 0; tiles.forEach(a => a.cancel()); tiles = []; word = null; document.body.classList.remove('turning'); measure();
    if (!far) { $('play').focus({ preventScroll: true }); logoArt.seek(9); sfx.clink(); shake = 4; }
  }

  // ---------- Menu after a match ----------
  function close(pick, after) { // pick: straight to the next opponent. after: what to do when the poster is shut
    then = after;
    const arena = { floor, base }, d = ground;
    document.documentElement.classList.remove('flip'); document.querySelectorAll('.lit').forEach(e => e.classList.remove('lit'));
    fencers[0].pose.x += d; fencers[1].pose.x -= d; ground = 0; Object.assign(cam, { tx: 0, tz: 1, want: 1 });
    scene = null; spark = null; burst = null; bits = []; freeze = 0; slowLeft = 0; say('', '');
    poster.on = true; poster.cut = 0; setPhase('start'); $('box').style.transform = '';
    if (pick) openPick(); else { setLooks(); measure(); }
    Object.assign(duel, { t: 0, by: 1, rest: 0, hit: true });
    fencers.forEach(f => { f.pin = false; f.wob = 0; f.trail = []; f.q = []; f.tw = calm ? null : { from: { ...f.pose }, to: POSES.guard, t0: 0, dur: SHUT, walk: 16 }; if (calm) f.pose = { ...POSES.guard }; });
    if (calm) { cam.x = 0; measure(); return then?.(); }
    shut = { t: 0, ...arena }; floor = arena.floor; base = arena.base; poster.cut = 1; poster.mix = 1; document.body.classList.add('cut', 'turning'); logoArt.seek(1); sfx.whoosh();
  }
  function land() { // the halves meet
    poster.cut = 0; poster.mix = undefined; document.body.classList.remove('turning', 'cut'); document.body.classList.add('lamps'); Object.assign(shut, { landed: true, t: SHUT }); shake = 9; sfx.clash(); sfx.stomp(); measure();
    if (choosing) deal(); else $('play').focus({ preventScroll: true });
    then?.();
  }

  return {
    get on() { return !!way || !!shut && !shut.landed; },
    get closing() { return !!shut && !shut.landed; },
    play() { if (calm) return openPick(); if (!this.on) begin(1); },
    back() { if (calm) return closePick(); if (!this.on) begin(-1); },
    close(pick, after) { if (!this.on) close(pick, after); },
    skip() { // a tap or a key on the way: be there at once
      if (way) { if ((way > 0) === (p < SWAP)) swap(); done(); }
      else if (shut && !shut.landed) land();
    },
    tick(dt) {
      if (shut) {
        shut.t += dt;
        if (!shut.landed) {
          floor = shut.floor; base = shut.base; // a measure on the way must not move the arena
          const k = clamp01(shut.t / SHUT), open = 1 - k ** 1.6; // they fall shut
          poster.cut = .22 + .78 * open; poster.mix = inOut(1 - k); logoArt.seek(1); if (k === 1) land();
        } else if (shut.t > SHUT + .2) { shut = null; document.body.classList.remove('lamps'); } // the lamps stay lit for a moment
        return;
      }
      if (!way) return;
      const was = p; p += dt * (way > 0 ? 1 : -1.6);
      if ((was < SWAP) !== (p < SWAP)) swap();
      if (p >= SWAP) { const k = out(part(SWAP, SWAP + .2)); poster.floor = mixed(home?.floor ?? last.floor, last.floor, k); poster.base = mixed(home?.base ?? last.base, last.base, k); }
      if (p >= END || p <= 0) done();
    },
    // the word on its way out, drawn instead of the logo
    get word() { return way && p < SWAP && word; },
    drawWord() {
      const { r, ink, trace } = word, by = r.y + r.height * .4258, right = r.x + r.width;
      const at = (t, img) => { // t: seconds after the tap
        const a = out(clamp01(t / .1)), b = clamp01((t - .08) / (SWAP - .08)) ** 1.7, dx = 16 * a + (W - r.x + r.width * .25) * b;
        ctx.save(); ctx.translate(right + dx, by); ctx.transform(1 - .045 * a - .1 * b, 0, -.12 * a - .24 * b, 1, 0, 0); ctx.drawImage(img, -r.width, r.y - by, r.width, r.height); ctx.restore(); return dx;
      };
      if (p > .02) { at(p - .045, trace); at(p - .022, trace); }
      const x = right + at(p, ink) - r.width * .035, tip = right + (W * 1.1 - right) * out(clamp01(p / .14)), w = r.width * .0052;
      if (tip > x) { ctx.fillStyle = INK; ctx.beginPath(); ctx.moveTo(x, by - w); ctx.lineTo(tip, by - w * .6); ctx.lineTo(tip + w * 4, by); ctx.lineTo(tip, by + w * .6); ctx.lineTo(x, by + w); ctx.fill(); }
    },
    // the names appear behind the second blade
    drawNames(paint) {
      if (!way) return paint();
      const x = W * 1.5 * part(SWAP, SWAP + .17), y = H * (W > H ? .115 : .11), t = Math.max(3, H * .006);
      ctx.save(); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(x + H * .05, 0); ctx.lineTo(x - H * .1, H * .4); ctx.lineTo(0, H * .4); ctx.clip(); paint(); ctx.restore();
      if (x < W * 1.5) { ctx.fillStyle = BONE; ctx.beginPath(); ctx.moveTo(x - W * .5, y); ctx.lineTo(x + W * .06, y - t); ctx.lineTo(x + W * .06 + t * 6, y); ctx.lineTo(x + W * .06, y + t); ctx.fill(); }
    },
    // how far the cords are pulled out of the box: they whip free, then run back into the jackets
    get loose() { return way && p < SWAP ? part(.06, SWAP) : 0; },
  };
})();
