// The sound of the way to the final: steps, blades, the hall. Writes public/entrance.mp3.
// Run: node tools/entrance.cjs (needs ffmpeg and playwright)
const { execFileSync } = require('child_process'), path = require('path'), { chromium } = require('playwright');
const page = `
const TK = { faces: 2.5, arch: 4.4, bow: 8.3, hall: 10, slam: 11.7, end: 14 }, RAISE = [5.05, 5.75]; // the same times as in public/entrance.js
async function sound(){const R=48000,L=TK.end,x=new OfflineAudioContext(2,R*L,R),fx=x.createGain(),hall=x.createConvolver(),wet=x.createGain();fx.connect(x.destination);fx.connect(hall).connect(wet).connect(x.destination);wet.gain.value=.3;
let seed=3;const rnd=()=>(seed=seed*16807%2147483647)/2147483647*2-1;const ir=x.createBuffer(2,R*2,R);for(const ch of[0,1]){const d=ir.getChannelData(ch);let l=0;for(let i=0;i<d.length;i++){l+=(rnd()-l)*.4;d[i]=l*Math.exp(-i/R*3)}}hall.buffer=ir;
const tone=(t,f,dur,v,type='sine',to=f)=>{const o=x.createOscillator(),g=x.createGain();o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(to,t+dur);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.003);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g).connect(fx);o.start(t);o.stop(t+dur)};
const noise=(t,dur,v,f,to=f,rise=.003,q=1.2)=>{const b=x.createBuffer(1,R*dur,R),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=rnd();const s=x.createBufferSource(),w=x.createBiquadFilter(),g=x.createGain();s.buffer=b;w.type='bandpass';w.Q.value=q;w.frequency.setValueAtTime(f,t);w.frequency.exponentialRampToValueAtTime(to,t+dur);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+rise);g.gain.exponentialRampToValueAtTime(.0001,t+dur);s.connect(w).connect(g).connect(fx);s.start(t)};
const steel=(t,v,k=1)=>[2310,3470,5120,1155].forEach((f,i)=>tone(t,f*k,1.7-i*.25,[.1,.06,.03,.05][i]*v,'sine',f*k*.997));
const cheer=(t,d,v)=>{noise(t,d,v,700,900,.35,.5);noise(t,d,v*.6,1500,1200,.5,.6);for(let i=0;i<d*26;i++)noise(t+.15+Math.abs(rnd())*(d-.5),.04,v*.5*Math.abs(rnd())+.001,1500+rnd()*500)};
const foot=(t,v)=>{tone(t,105,.12,.4*v,'sine',52);noise(t,.06,.14*v,420)};
tone(0,55,2.6,.3,'triangle',52);for(let i=0;i<5;i++)foot(.35+i*.53,.7+i*.12);
noise(TK.faces-.16,.34,.35,900,4200,.16);tone(TK.faces,80,.6,.6,'sine',38);noise(TK.faces+.08,.3,.2,1500,4000,.1);steel(TK.faces+.3,.7);
for(let i=0;i<7;i++)foot(TK.arch+.2+i*.53,.6);tone(TK.arch,65,3.9,.25,'triangle',98);noise(TK.arch,3.9,.16,500,1100,3.5,.5);
for(const[i,r]of RAISE.entries()){noise(r,.3,.14,900,2800,.2);steel(r+.28,1,1+i*.122)}
tone(TK.bow+.95,80,.25,.6,'sine',40);steel(TK.bow+1,.25,1.5);foot(TK.bow+.45,.9);foot(TK.bow+.85,.9);
cheer(TK.hall-.1,4.1,.34);for(let i=0;i<4;i++)foot(TK.hall+.15+i*.3,.6);noise(TK.hall+1.3,.3,.12,900,2800,.2);
tone(TK.slam,95,.9,.9,'sine',34);noise(TK.slam,.12,.5,900);steel(TK.slam,1.2);cheer(TK.slam,2.2,.5);

const b=await x.startRendering(),n=b.length,w=new DataView(new ArrayBuffer(44+n*4)),S=(o,s)=>[...s].forEach((c,i)=>w.setUint8(o+i,c.charCodeAt(0)));S(0,'RIFF');w.setUint32(4,36+n*4,true);S(8,'WAVEfmt ');w.setUint32(16,16,true);w.setUint16(20,1,true);w.setUint16(22,2,true);w.setUint32(24,R,true);w.setUint32(28,R*4,true);w.setUint16(32,4,true);w.setUint16(34,16,true);S(36,'data');w.setUint32(40,n*4,true);
let pk=0;for(const ch of[0,1])for(const v of b.getChannelData(ch))pk=Math.max(pk,Math.abs(v));for(const ch of[0,1]){const d=b.getChannelData(ch);for(let i=0;i<n;i++){const f=Math.min(1,(n-i)/R/.4);w.setInt16(44+i*4+ch*2,d[i]/pk*.85*f*32767,true)}}
let s='';const u=new Uint8Array(w.buffer);for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(s)}

`;
(async () => {
  const b = await chromium.launch(), p = await b.newPage(); await p.addScriptTag({ content: page });
  const wav = Buffer.from(await p.evaluate(() => sound()), 'base64'); await b.close();
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', '-', '-af', 'acompressor=threshold=-26dB:ratio=3:attack=5:release=180:makeup=7dB,alimiter=limit=0.85:level=0,afade=t=out:st=13.5:d=0.5', '-b:a', '112k', path.join(__dirname, '../public/entrance.mp3')], { input: wav });
})();
