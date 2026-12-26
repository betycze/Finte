// The sound of the films after the final. Mixes the takes in tools/entrance (ElevenLabs sound effects) with a few made here, and writes public/finale-won.mp3, finale-lost.mp3 and finale-medals.mp3.
// Run: node tools/finale.cjs (needs ffmpeg and playwright)
const { execFileSync } = require('child_process'), fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const takes = Object.fromEntries(['clash', 'steps', 'roar', 'murmur', 'swish', 'drone'].map(n => [n, fs.readFileSync(path.join(__dirname, 'entrance', n + '.mp3')).toString('base64')]));

async function mix([takes, film]) { // runs in the browser, for its audio engine. The times are the same as in public/finale.js
  const RATE = 48000, LEN = { won: 9, lost: 11.2, medals: 10 }[film];
  const x = new OfflineAudioContext(2, RATE * LEN, RATE), all = x.createGain(), dry = x.createGain(), room = x.createConvolver(), wet = x.createGain();
  dry.connect(all); dry.connect(room).connect(wet).connect(all); all.connect(x.destination); wet.gain.value = .3;
  all.gain.setValueAtTime(1, LEN - 1.4); all.gain.linearRampToValueAtTime(0, LEN - .05);
  let seed = 3; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647 * 2 - 1;
  const ir = x.createBuffer(2, RATE * 2.2, RATE); for (const ch of [0, 1]) { const d = ir.getChannelData(ch); let l = 0; for (let i = 0; i < d.length; i++) { l += (rnd() - l) * .35; d[i] = l * Math.exp(-i / RATE * 2.8); } } room.buffer = ir;
  const buf = {}; for (const n in takes) {
    const b = buf[n] = await x.decodeAudioData(Uint8Array.from(atob(takes[n]), c => c.charCodeAt(0)).buffer); let m = 0;
    for (let ch = 0; ch < b.numberOfChannels; ch++) for (const v of b.getChannelData(ch)) m = Math.max(m, Math.abs(v)); b.peak = m;
  }
  // one take, or a piece of it. level: [[time, loudness], ...] or a number, low: the same for a low-pass filter
  function play(name, at, level, { from = 0, len, rate = 1, pan = 0, low, peak = buf[name].peak } = {}) {
    const s = x.createBufferSource(), g = x.createGain(), f = x.createBiquadFilter(), p = x.createStereoPanner(); if (at < 0) { from -= at * rate; at = 0; }
    const line = (param, v, k) => { if (typeof v === 'number') param.value = v * k; else v.forEach(([t, y], i) => i ? param.linearRampToValueAtTime(y * k, t) : param.setValueAtTime(y * k, t)); };
    s.buffer = buf[name]; s.playbackRate.value = rate; p.pan.value = pan; f.type = 'lowpass'; f.Q.value = .5; line(f.frequency, low || 20000, 1); line(g.gain, level, 1 / peak);
    if (len) { g.gain.setValueAtTime(level / peak, at + len * .6); g.gain.linearRampToValueAtTime(0, at + len); }
    s.connect(f).connect(g).connect(p).connect(dry); s.start(at, from); if (len) s.stop(at + len + .05);
  }
  function tone(at, f, to, len, level, type = 'sine') { const o = x.createOscillator(), g = x.createGain(); o.type = type; o.frequency.setValueAtTime(f, at); o.frequency.exponentialRampToValueAtTime(to, at + len * .6); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(level, at + .006); g.gain.exponentialRampToValueAtTime(.0001, at + len); o.connect(g).connect(dry); o.start(at); o.stop(at + len); }
  function thud(at, len, level, freq) { const b = x.createBuffer(1, RATE * len, RATE), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = rnd(); const s = x.createBufferSource(), f = x.createBiquadFilter(), g = x.createGain(); s.buffer = b; f.type = 'lowpass'; f.frequency.value = freq; g.gain.setValueAtTime(level, at); g.gain.exponentialRampToValueAtTime(.0001, at + len); s.connect(f).connect(g).connect(dry); s.start(at); }
  const boom = (at, v) => { tone(at, 92, 34, 2.4, .9 * v); tone(at, 184, 62, .5, .35 * v, 'triangle'); thud(at, .35, 1.1 * v, 260); };
  const heart = (at, v) => { tone(at, 74, 44, .28, v); thud(at, .09, v * .5, 200); tone(at + .2, 66, 40, .3, v * .7); };

  const ring = (at, v, f = 1155) => [[1, 1, 1.5], [2, .5, 1.1], [3.004, .3, .8], [4.43, .2, .5]].forEach(([k, l, len]) => tone(at, f * k, f * k * .999, len, v * l * .3)); // steel
  const HIT = [.35, 1.21, 2.09, 2.95, 3.87, 4.75, 5.67, 7.51, 10.52, 11.48], loud = HIT.map(t => { const d = buf.steps.getChannelData(0); let m = 0; for (let i = t * RATE - 900 | 0; i < (t + .15) * RATE; i++) m = Math.max(m, Math.abs(d[i])); return m; }); let n = 0;
  const step = (at, level, pan, low) => { const i = n++ * 3 % HIT.length; play('steps', at - .015, level, { from: HIT[i] - .015, len: .5, pan, low, peak: loud[i] }); };
  function breath(at, len, level, freq) { const b = x.createBuffer(1, RATE * len, RATE), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = rnd() * Math.sin(Math.PI * i / d.length) ** 2; const s = x.createBufferSource(), f = x.createBiquadFilter(), g = x.createGain(); s.buffer = b; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = .9; g.gain.value = level; s.connect(f).connect(g).connect(dry); s.start(at); }

  if (film === 'won') {
    const ROAR = 4.92;
    boom(0, 1); play('clash', -.2, .8, { rate: .9 }); play('drone', 0, [[0, .3], [1.5, .2], [1.6, .03], [3, .04], [ROAR - .05, .24], [ROAR, 0]]);
    [1.8, 2.12, 2.32].forEach((at, i) => { ring(at, [.8, .4, .18][i], 1155 * (1 + i * .02)); thud(at, .08, [.5, .25, .1][i], 1400); }); // the epee on the floor
    play('murmur', 2.9, [[2.9, 0], [3.1, .05], [ROAR - .3, .05], [ROAR - .05, 0]], { low: 700 }); play('swish', 3.25 - .1, .16, { rate: .85 }); breath(3.75, .8, .16, 900); heart(3.4, .3); heart(4.2, .45);
    boom(ROAR, 1); thud(ROAR, .06, .5, 5000); play('roar', ROAR - 1.05, [[ROAR - 1.05, 0], [ROAR - .06, .03], [ROAR + .12, .6], [6.6, .6], [6.7, .36], [LEN, .36]]);
    for (let i = 0; i < 5; i++) play('swish', 6.72 + i * .3, .16 + i * .05, { rate: 1.12 - i * .04, pan: .5 - i * .22 }); // the salutes
  }
  if (film === 'lost') {
    boom(0, 1); play('clash', -.2, .8, { rate: .85 }); play('roar', -.6, [[0, .2], [1.4, .26], [3.15, .22], [3.25, .1], [5.15, .1], [5.25, .16], [6.1, .14], [6.2, .03], [LEN, .02]], { low: [[0, 900], [3.15, 700], [3.25, 350], [5.15, 350], [5.25, 900], [6.2, 300]] }); // they cheer for the other one, far away
    tone(1.9, 105, 48, .3, .7); thud(1.9, .18, .7, 420); ring(1.98, .1);
    breath(2.2, .7, .16, 700); for (const [at, len, v, f] of [[3.25, .8, .5, 520], [4.15, .85, .4, 820], [5.02, .25, .2, 520]]) breath(at, len, v, f); // your own breath in the mask
    for (let k = 0; k < 4; k++) step(3.33 + k * .262, .16 + k * .08, k % 2 ? .1 : -.1, 1100); heart(4.3, .35);
    play('swish', 5.1, .12); thud(5.36, .12, .9, 700); tone(5.36, 150, 80, .16, .35);
    play('drone', 6.1, [[6.1, 0], [6.6, .1], [LEN, .07]], { low: 500 });
  }
  if (film === 'medals') {
    const PHOTO = 7.2;
    play('murmur', 0, [[0, .1], [2.75, .12], [2.85, .07], [4.55, .07], [4.65, .1], [6.4, .1], [6.5, 0]], { low: 2600 }); play('drone', 0, [[0, 0], [.6, .14], [4.6, .1], [6.38, .26], [6.5, .02], [PHOTO, 0]]);
    play('swish', -.02, .3); [.7, .83, .96].forEach((at, i) => ring(at, .07, [2093, 2637, 2349][i]));
    [[1.86, .4], [2.19, -.4], [2.49, 0]].forEach(([at, pan], i) => { step(at, .5, pan, 6000); thud(at, .16, .4 + i * .15, 300); tone(at, 95, 50, .25, .3 + i * .12); });
    play('swish', 2.72, .3); [3.22, 3.62].forEach((at, i) => { ring(at, .16, [1760, 1568][i]); thud(at, .06, .2, 900); });
    play('swish', 5.2, .1, { rate: .8 }); ring(5.75, .12, 1397); thud(5.75, .08, .2, 600);
    boom(6.53, 1); ring(6.53, .7, 880); thud(6.53, .1, .6, 1500);
    play('roar', 6.1, [[6.1, 0], [6.55, .08], [PHOTO - .04, .16], [PHOTO + .06, .6], [LEN, .45]]);
    thud(PHOTO, .05, .7, 6000); thud(PHOTO + .09, .04, .4, 5000); tone(PHOTO, 2400, 5200, .5, .025); // the camera
  }

  const out = await x.startRendering(), L = out.getChannelData(0), R = out.getChannelData(1), pcm = new Float32Array(L.length * 2); for (let i = 0; i < L.length; i++) { pcm[2 * i] = L[i]; pcm[2 * i + 1] = R[i]; }
  const bytes = new Uint8Array(pcm.buffer); let s = ''; for (let i = 0; i < bytes.length; i += 32768) s += String.fromCharCode(...bytes.subarray(i, i + 32768)); return btoa(s);
}

(async () => {
  const b = await chromium.launch(), p = await b.newPage();
  for (const film of ['won', 'lost', 'medals']) {
    const raw = Buffer.from(await p.evaluate(mix, [takes, film]), 'base64');
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'f32le', '-ar', '48000', '-ac', '2', '-i', '-', '-af', 'acompressor=threshold=-18dB:ratio=2.5:attack=8:release=200:makeup=1dB,alimiter=limit=0.8:level=0', '-b:a', '128k', path.join(__dirname, `../public/finale-${film}.mp3`)], { input: raw });
  }
  await b.close();
})();
