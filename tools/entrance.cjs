// The sound of the way to the final. Mixes the takes in tools/entrance (ElevenLabs sound effects) with a few made here, and writes public/entrance.mp3.
// Run: node tools/entrance.cjs (needs ffmpeg and playwright)
const { execFileSync } = require('child_process'), fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const takes = Object.fromEntries(['clash', 'steps', 'roar', 'murmur', 'swish', 'drone'].map(n => [n, fs.readFileSync(path.join(__dirname, 'entrance', n + '.mp3')).toString('base64')]));

async function mix(takes) { // runs in the browser, for its audio engine
  const RATE = 48000, LEN = 14, FACES = 2.5, ARCH = 4.4, BOW = 8.3, HALL = 10, SLAM = 11.7, RAISE = [5.05, 5.75]; // the same times as in public/entrance.js
  const x = new OfflineAudioContext(2, RATE * LEN, RATE), all = x.createGain(), dry = x.createGain(), room = x.createConvolver(), wet = x.createGain();
  dry.connect(all); dry.connect(room).connect(wet).connect(all); all.connect(x.destination); wet.gain.value = .3;
  all.gain.setValueAtTime(1, 12.9); all.gain.linearRampToValueAtTime(0, 13.95); // the match is quiet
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

  // steps, each when a foot comes down in the picture
  const HIT = [.35, 1.21, 2.09, 2.95, 3.87, 4.75, 5.67, 7.51, 10.52, 11.48], loud = HIT.map(t => { const d = buf.steps.getChannelData(0); let m = 0; for (let i = t * RATE - 900 | 0; i < (t + .15) * RATE; i++) m = Math.max(m, Math.abs(d[i])); return m; }); let n = 0;
  const step = (at, level, pan, low) => { const i = n++ * 3 % HIT.length; play('steps', at - .015, level, { from: HIT[i] - .015, len: .5, pan, low, peak: loud[i] }); };
  for (const [pan, ahead] of [[-.3, 0], [.3, .9 / Math.PI / 1.9]]) for (let k = 0; ; k++) { const t = (k + .5) / 1.9 - ahead; if (t > BOW - .1) break; if (t > .1 && t < FACES - .05) { const near = t / FACES; step(t, .12 + .5 * near * near, pan, 900 + 9000 * near); } if (t > ARCH) step(t, .42, pan, 7000); }
  for (const [i, pan] of [[0, -.1], [1, .25]]) for (let k = 1; k < 8; k++) { const u = (k * Math.PI - i * 2) / 11, far = Math.abs(u - [.72, 1.12][i]); if (u > .1 && far < .5) step(BOW + u, .7 * (1 - far), pan, 2500); } // right in front of us
  for (let k = 35; k * Math.PI / 11 < HALL + 1.3; k++) for (const pan of [-.5, .5]) step(k * Math.PI / 11 + (pan > 0 ? .02 : 0), .32, pan, 6000);

  // a low string from the first moment to the last
  play('drone', 0, [[0, 0], [.8, .12], [FACES, .24], [FACES + .15, .09], [ARCH, .12], [BOW, .2], [BOW + .3, .13], [HALL, .15], [SLAM - .05, .25], [SLAM + .1, 0]]);
  // the hall: behind walls first, clearer with every step, and then the doors are open
  play('murmur', 0, [[0, 0], [1, .03], [FACES, .05], [ARCH, .06], [BOW, .2], [BOW + .1, .1], [HALL - .1, .12], [HALL + .05, .3], [14, .3]], { low: [[0, 220], [ARCH, 300], [BOW, 1600], [BOW + .1, 600], [HALL - .1, 800], [HALL + .05, 14000]] });
  play('roar', HALL - .75, [[HALL - .75, .08], [HALL - .05, .1], [HALL + .1, .24], [SLAM - .5, .2], [SLAM, .2], [14, .1]], { rate: .94, low: [[HALL - .75, 600], [HALL - .05, 700], [HALL + .05, 15000]] });
  play('roar', SLAM - 1.05, [[SLAM - 1.05, .1], [SLAM - .1, .3], [SLAM + .3, .62], [14, .6]]);

  boom(FACES, .55); play('swish', FACES - .19, .4, { pan: .1 }); heart(3.15, .3); heart(3.85, .4);
  RAISE.forEach((r, i) => { for (const p of [-.4, .4]) play('swish', r - .16 + (p > 0 ? .03 : 0), .22 - i * .05, { rate: p > 0 ? 1.08 : 1, pan: p }); play('clash', r + .28 - .2, .8 - i * .2, { rate: 1 + i * .07 }); });
  tone(BOW + .95, 105, 48, .3, .6); thud(BOW + .95, .18, .6, 420); // the knee
  for (const p of [-.5, .5]) play('swish', HALL + 1.13 + (p > 0 ? .02 : 0), .3, { rate: p > 0 ? 1.05 : .98, pan: p }); // the salute
  boom(SLAM, 1); play('clash', SLAM - .2, .8, { rate: .9 });

  const out = await x.startRendering(), L = out.getChannelData(0), R = out.getChannelData(1), pcm = new Float32Array(L.length * 2); for (let i = 0; i < L.length; i++) { pcm[2 * i] = L[i]; pcm[2 * i + 1] = R[i]; }
  const bytes = new Uint8Array(pcm.buffer); let s = ''; for (let i = 0; i < bytes.length; i += 32768) s += String.fromCharCode(...bytes.subarray(i, i + 32768)); return btoa(s);
}

(async () => {
  const b = await chromium.launch(), p = await b.newPage(), raw = Buffer.from(await p.evaluate(mix, takes), 'base64'); await b.close();
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'f32le', '-ar', '48000', '-ac', '2', '-i', '-', '-af', 'acompressor=threshold=-18dB:ratio=2.5:attack=8:release=200:makeup=1dB,alimiter=limit=0.8:level=0', '-b:a', '128k', path.join(__dirname, '../public/entrance.mp3')], { input: raw });
})();
