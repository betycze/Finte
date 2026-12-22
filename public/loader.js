// The loading screen feints: the blade is the progress bar, says "Ready." at 99, pulls back, then hits for real.
// Shown on the first visit only. A tap or any key skips it. The logo on the start screen plays it again.
{
  const root = document.documentElement, box = document.getElementById('loader');
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = t => 1 - (1 - clamp(t)) ** 3;
  let run = 0, ready = false;
  const fontReady = Promise.race([document.fonts.load('40px "Ehmcke Federfraktur"', '99'), new Promise(r => setTimeout(r, 1500))]).catch(() => { });
  const pageReady = document.readyState === 'complete' ? Promise.resolve() : new Promise(r => addEventListener('load', r, { once: true }));
  Promise.all([fontReady, pageReady]).then(() => { ready = true; });

  function build() {
    // The picture adapts to the screen: W x H units, with the mask always held to the right edge.
    const a = innerWidth / innerHeight, wide = a > 1.15, W = wide ? 900 * a : 900, H = wide ? 900 : 900 / a, s = wide ? 1 : .86;
    const X = W - 504 * s, Y = wide ? 600 : H * .6, len = Math.min(640, X * .74); // where the blade touches the mask
    let mesh = '';
    for (let i = -900; i < 900; i += 46) mesh += `M${i} -420L${i + 420} 420M${i + 420} -420L${i} 420`;
    const star = [...Array(16)].map((_, j) => { const q = j * .3927 + .2, r = j % 2 ? 48 : j % 4 ? 100 : 140; return (j ? 'L' : 'M') + Math.cos(q) * r + ' ' + Math.sin(q) * r; }).join('') + 'Z';
    box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true">
      <g transform="translate(${W - 1600 * s} ${Y - 600 * s}) scale(${s})"><g id="l-mask">
        <path class="f" d="M1180 2600L1190 900C1200 800 1270 745 1370 735L1900 700V2600Z"/>
        <path class="w" d="M1150 640L1420 700L1440 800C1340 850 1230 830 1165 760Z"/>
        <path class="f" d="M1300 130C1480 110 1600 230 1600 420C1600 600 1500 730 1390 740C1250 750 1110 690 1090 540C1070 370 1140 150 1300 130Z"/>
        <clipPath id="l-clip"><path d="M1300 130C1330 330 1350 560 1390 740C1250 750 1110 690 1090 540C1070 370 1140 150 1300 130Z"/></clipPath>
        <g clip-path="url(#l-clip)"><path class="w n" d="M1000 60h500v760h-500z"/><path class="g" stroke-width="9" transform="translate(1230 440)" d="${mesh}"/></g>
        <path class="g" stroke-width="13" d="M1300 130C1330 330 1350 560 1390 740"/>
        <path class="w" d="M1336 395L1600 350V410L1343 455Z"/>
      </g><path id="l-lines" class="k" d="M1010 210L930 160M985 320L880 300M1000 430L905 445"/></g>
      <g id="l-arm"><g id="l-hand">
        <path class="f" d="M-1100 110L-300 -62L-270 66L-1100 400Z"/>
        <path class="w" d="M-330 -78L-120 -58L-112 56L-300 88Z"/>
        <path id="l-blade" class="b"/><path id="l-tip" class="b" stroke-width="22"/>
        <path class="w" d="M-140 -48C-90 -74 -20 -66 2 -40L2 38C-30 66 -90 66 -136 48Z"/>
        <path class="g" stroke-width="7" d="M-90 2H-8M-84 32H-10"/>
        <path class="f" d="M-22 -104C72 -66 72 66 -22 104C6 40 6 -40 -22 -104Z"/>
      </g></g>
      <path id="l-star" class="f" d="${star}"/>
      <text id="l-num" x="${wide ? 84 : 60}" y="${wide ? 290 : 380}"></text><text id="l-say" x="${wide ? 98 : 72}" y="${wide ? 440 : 540}"></text><path id="l-wipe" d="${star}" fill="var(--lbg)" transform="scale(0)"/>
    </svg><p>Tap to skip</p>`;
    return { X, Y, len };
  }

  function play() {
    const me = ++run, g = build(), $ = id => box.querySelector('#l-' + id);
    root.classList.add('loading'); box.className = '';
    let t = 0, last = 0, p = 0, pulled = false, hit = false, heard = false;
    const sound = (name, ...a) => { try { sfx[name](...a); } catch { } };
    const done = () => {
      if (me !== run) return;
      run++; root.classList.remove('loading'); box.innerHTML = '';
      removeEventListener('keydown', skip, true);
      try { localStorage.setItem('finte-intro', '1'); } catch { }
    };
    const skip = e => { e.preventDefault(); e.stopPropagation(); done(); };
    box.onclick = skip; addEventListener('keydown', skip, true);

    function frame(now) {
      if (me !== run) return;
      const dt = Math.min(.05, (now - last) / 1000 || 0); last = now;
      if (t < .8 && !ready) t = Math.min(t + dt, .55); else t += dt; // it waits here for the real loading
      // 0-.8 load, -1.4 "Ready.", -1.55 pull back, -2.4 "Made you look.", -2.5 strike, -3 touch, then out
      let ang = 0, flinch = 0, bend = 0;
      if (t < 1.4) p = .99 * (1 - (1 - clamp(t / .8)) ** 1.6);
      else if (t < 2.4) { const k = ease((t - 1.4) / .16); p = .99 - .38 * k; ang = 9 * k; flinch = k - .35 * ease((t - 1.7) / .6); }
      else { const k = ease((t - 2.4) / .1); p = .61 + .39 * k; ang = 9 * (1 - k); flinch = .65 * (1 - k); bend = ease((t - 2.46) / .12); }
      if (t >= 1.4 && !pulled) { pulled = true; sound('whoosh'); }
      if (t >= 2.4 && !heard) { heard = true; sound('whoosh'); }
      if (t >= 2.48 && !hit) { hit = true; sound('touch'); }
      const dark = t >= 1.4 && t < 2.4; box.classList.toggle('dark', dark);

      const tip = g.X - 24 * (1 - bend) - (1 - p) * g.X * .56, G = tip - g.len + bend * 60;
      $('arm').setAttribute('transform', `translate(${G} ${g.Y + (dark ? 40 * flinch : 0)})`); $('hand').setAttribute('transform', `rotate(${ang})`);
      const L = tip - G, sag = bend * L * .34 * (1 + .12 * Math.sin((t - 2.5) * 40) * Math.exp(-(t - 2.5) * 7));
      const ty = -34 * bend;
      $('blade').setAttribute('d', `M20 0C${L * .36} ${-sag} ${L * .7} ${-sag * .95} ${L} ${ty}`);
      $('tip').setAttribute('d', `M${L - 5} ${ty}h.1`);
      const kick = hit ? 26 * Math.exp(-(t - 2.48) * 9) : 0;
      $('mask').setAttribute('transform', `translate(${60 * flinch + kick} 0) rotate(${9 * flinch + kick * .12} 1420 900)`);
      $('lines').style.opacity = dark && t < 2 ? 1 : 0;
      $('num').textContent = hit ? 'Touch' : Math.round(p * 100); $('num').setAttribute('font-size', hit ? 270 : 340);
      $('say').textContent = hit ? '' : t < .8 ? 'Loading' : t < 1.4 ? 'Ready.' : t < 2.4 ? 'Made you look.' : '';
      // the star of the hit, then a lilac one grows over everything, and the lilac start poster is behind it
      const z = !hit ? 0 : .55 + .45 * ease((t - 2.48) / .12), at = `translate(${tip} ${g.Y - 34})`;
      $('star').setAttribute('transform', `${at} scale(${z})`);
      $('wipe').setAttribute('transform', `${at} scale(${t < 3.05 ? 0 : ((t - 3.05) / .3) ** 2 * 60})`);
      if (t > 3.36) return done();
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }
  addEventListener('resize', () => { if (root.classList.contains('loading')) play(); });
  document.getElementById('replay').onclick = () => { try { wake(); } catch { } play(); };
  if (root.classList.contains('loading')) play();
}
