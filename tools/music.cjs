// The menu music as a score, and the synthesizer that plays it. Writes public/menu.mp3.
// Run: node tools/music.cjs (needs ffmpeg and playwright)
// The chords are La Folia, a tune from the age of the rapier; the melody over them is ours.
// Bar 16 is a feint: everything stops, the melody lands late, and two blades touch.
const { execFileSync } = require('child_process'), path = require('path'), { chromium } = require('playwright');

async function compose() { // runs in the browser, for its audio engine
  const RATE = 44100, EIGHTH = 60 / 126 / 2, BARS = 32, LEN = BARS * 6 * EIGHTH, TAIL = 3;
  const CHORDS = 'Dm A Dm C F C Dm A Dm A Dm C F C DmA Dm'.split(' ');
  const VOICES = { Dm: ['D2', 'A2', 'A3 D4 F4'], A: ['A1', 'E2', 'A3 C#4 E4'], C: ['C2', 'G2', 'G3 C4 E4'], F: ['F2', 'C2', 'A3 C4 F4'] };
  // six eighths in a bar, '.' lets the last note ring
  const MELODY = `
    A4 . D5 . . E5 | C#5 . E5 . . . | D5 . F5 . . E5 | E5 . G5 . . . | F5 . A5 . . G5 | G5 . E5 . . . | F5 . E5 . D5 . | C#5 . . . A4 .
    | D5 . A5 . . G5 | E5 . A5 . . . | F5 . D5 . . F5 | E5 . G5 . . . | A5 . C6 . . A5 | G5 . E5 . G5 . | F5 . E5 . C#5 . | . . . . D5 .
    | D5 F5 A5 F5 D5 A4 | C#5 E5 A5 E5 C#5 A4 | D5 E5 F5 G5 A5 F5 | E5 G5 C6 G5 E5 C5 | F5 A5 C6 A5 F5 C5 | E5 F5 G5 E5 C5 E5 | A5 F5 D5 F5 E5 D5 | C#5 D5 E5 C#5 A4 .
    | A5 . A5 G5 F5 E5 | E5 . C#5 . A4 . | D5 . F5 . A5 . | G5 . E5 . C5 . | F5 G5 A5 A#5 C6 A5 | G5 F5 E5 F5 G5 E5 | F5 D5 E5 C#5 A4 C#5 | D5 . . . . .`.split('|').map(b => b.trim().split(/\s+/));
  const hz = n => { const m = n.match(/([A-G]#?)(\d)/); return 440 * 2 ** ((['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'].indexOf(m[1]) - 9) / 12 + +m[2] - 4); };
  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647; // the same tune on every visit

  // A plucked string (Karplus-Strong): a burst of noise goes round a loop as long as one wave and loses its edge.
  // secs: how long it rings, soft: how sharp the pluck is, dull: how fast the edge goes.
  function string(f, secs, soft, dull) {
    const b = new AudioBuffer({ length: RATE * secs, sampleRate: RATE }), d = b.getChannelData(0), P = RATE / f - dull, N = Math.floor(P), fr = P - N, C = (1 - fr) / (1 + fr);
    const loop = new Float32Array(N), keep = Math.pow(.001, 1 / (f * secs)); let low = 0, x1 = 0, a0 = 0, a1 = 0, mean = 0;
    for (let i = 0; i < N; i++) { low += (rnd() * 2 - 1 - low) * soft; loop[i] = low; mean += low / N; }
    let peak = 0; for (let i = 0; i < N; i++) { loop[i] -= mean; peak = Math.max(peak, Math.abs(loop[i])); }
    for (let i = 0, k = 0; i < d.length; i++) {
      const x = loop[k], avg = (x + (x1 - x) * dull) * keep; x1 = x;
      const y = C * avg + a0 - C * a1; a0 = avg; a1 = y; // all-pass, for the part of the wave shorter than a sample
      loop[k] = y; if (++k === N) k = 0;
      d[i] = x / peak * Math.min(1, (d.length - i) / 2000);
    }
    return b;
  }

  async function render() {
    const ctx = new OfflineAudioContext(2, Math.ceil(RATE * (LEN + TAIL)), RATE), cache = {};
    const mix = ctx.createGain(), room = ctx.createConvolver(), wet = ctx.createGain(), hall = ctx.createBuffer(2, RATE * 1.8, RATE);
    for (const c of [0, 1]) { const d = hall.getChannelData(c); let low = 0; for (let i = 0; i < d.length; i++) { low += (rnd() * 2 - 1 - low) * .35; d[i] = low * Math.exp(-i / RATE * 3.6); } }
    room.buffer = hall; wet.gain.value = .32; mix.connect(ctx.destination); mix.connect(room).connect(wet).connect(ctx.destination);
    const bus = Object.fromEntries(Object.entries({ lead: .22, chord: -.3, bass: 0, steel: .45 }).map(([k, v]) => { const p = ctx.createStereoPanner(); p.pan.value = v; p.connect(mix); return [k, p]; }));
    const KIND = { lead: [2, .8, .16], chord: [.6, .4, .5], bass: [2.2, .16, .5] };
    for (const n of new Set([...MELODY.flat().filter(n => n !== '.').flatMap(n => ['lead ' + n, 'lead ' + n.replace(/\d/, d => d - 1)]), ...Object.values(VOICES).flatMap(([a, b, c]) => ['bass ' + a, 'bass ' + b, ...c.split(' ').map(x => 'chord ' + x)])])) {
      const [to, note] = n.split(' '); cache[n] = string(hz(note), ...KIND[to]);
    }
    const pluck = (to, note, at, vol) => {
      const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = cache[to + ' ' + note];
      g.gain.value = vol * (.88 + rnd() * .24); s.connect(g).connect(bus[to]); s.start(at + rnd() * .008);
    };
    const ping = (f, at, vol, dur) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = f; g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(.0001, at + dur); o.connect(g).connect(bus.steel); o.start(at); o.stop(at + dur); };
    const blades = (at, vol) => [2790, 4180, 6240].forEach((f, i) => ping(f, at, vol / (i + 1), .8 - i * .2));
    const step = (at, vol) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(110, at); o.frequency.exponentialRampToValueAtTime(52, at + .1); g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(.0001, at + .14); o.connect(g).connect(bus.bass); o.start(at); o.stop(at + .15); };

    // Bowed strings far behind, so the plucked ones have something to stand on.
    const bow = (notes, at, dur, vol) => notes.split(' ').forEach((note, i) => {
      const g = ctx.createGain(), f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900; f.connect(g).connect(bus[i % 2 ? 'steel' : 'chord']);
      g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + dur * .45); g.gain.linearRampToValueAtTime(vol * .7, at + dur); g.gain.linearRampToValueAtTime(0, at + dur + .3);
      for (const cents of [-6, 5]) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = hz(note); o.detune.value = cents; o.connect(f); o.start(at); o.stop(at + dur + .35); }
    });

    for (let bar = 0; bar < BARS; bar++) {
      const T = k => (bar * 6 + k) * EIGHTH, n = bar % 16, fast = bar >= 16, c = CHORDS[n], feint = bar === 15, last = bar === 31;
      MELODY[bar].forEach((note, k) => { if (note !== '.') { pluck('lead', note, T(k), k % 2 ? .4 : .5); if (!fast || k === 0) pluck('lead', note.replace(/\d/, d => d - 1), T(k), .18); } });
      if (feint) { pluck('bass', 'D2', T(4), .5); blades(T(4), .05); step(T(4), .4); continue; }
      if (c === 'DmA') { bow(VOICES.Dm[2], T(0), 2 * EIGHTH, .02); bow(VOICES.A[2], T(2), 4 * EIGHTH - .3, .034); } else bow(VOICES[c][2], T(0), (last ? 4 : 6) * EIGHTH, fast ? .034 : .022);
      const [root, fifth, triad] = VOICES[c === 'DmA' ? 'Dm' : c], late = c === 'DmA' ? VOICES.A[2] : triad;
      pluck('bass', root, T(0), .42);
      if (last) { blades(T(0), .035); step(T(0), .4); triad.split(' ').forEach((t, i) => pluck('chord', t, T(0) + i * .035, .26)); continue; }
      if (fast) { pluck('bass', c === 'DmA' ? 'A1' : fifth, T(3), .3); step(T(0), .3); step(T(3), .16); }
      for (const k of [2, 4]) late.split(' ').forEach((t, i) => pluck('chord', t, T(k) + i * .014, k === 2 ? .26 : .2)); // short, on tiptoe
      if (n % 4 === 3) blades(T(4), .014);
    }
    const all = await ctx.startRendering(), size = Math.round(LEN * RATE), out = new AudioBuffer({ numberOfChannels: 2, length: size, sampleRate: RATE });
    for (const c of [0, 1]) { const a = all.getChannelData(c), d = a.slice(0, size); for (let i = size; i < a.length; i++) d[i - size] += a[i]; out.copyToChannel(d, c); } // the end rings on into the start
    return out;
  }

  const b = await render(), size = b.length, lead = RATE / 2, pcm = new Int16Array((size + 2 * lead) * 2);
  // half a second of the loop is repeated at both ends: an mp3 has a gap at its edges, so the player loops between them
  for (const c of [0, 1]) { const d = b.getChannelData(c); for (let i = 0; i < size + 2 * lead; i++) pcm[2 * i + c] = Math.max(-1, Math.min(1, d[(i - lead + size) % size] * .9)) * 32767; }
  let s = ''; const u = new Uint8Array(pcm.buffer); for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768));
  return btoa(s);
}

(async () => {
  const browser = await chromium.launch(), page = await browser.newPage(), pcm = Buffer.from(await page.evaluate(compose), 'base64'); await browser.close();
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 's16le', '-ar', '44100', '-ac', '2', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '112k', path.join(__dirname, '../public/menu.mp3')], { input: pcm });
})();
