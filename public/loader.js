// The loading screen, before every menu: an epee pointed straight at you. The rim of its guard fills as the game loads and
// the point comes closer, then you go through the point and the real page is on the other side.
// It draws itself without the rest of the game, because it runs while the rest is still on its way.
// Where the browser holds the sound back until the first tap, the point waits in front of your face for that tap, so the music starts with
// the dive. An invite link, or music switched off, goes straight in. A second tap skips the dive.
{
  // Ctrl and the wheel (or a pinch on a trackpad) would zoom the browser, which a mouse does by accident and which only pulls the picture apart:
  // the game fills the window anyway. Here because it is the first script. The zoom keys still work, so nobody is stuck with a size.
  addEventListener('wheel', e => { if (e.ctrlKey) e.preventDefault(); }, { passive: false });

  const root = document.documentElement, box = document.getElementById('loader'), c = box.firstElementChild, enter = box.lastElementChild, x = c.getContext('2d');
  const INK = '#121016', BONE = '#f4f3f8', LIL = '#b9a5ff', DIM = '#3a3643', LEAST = .9, DIVE = .75; // seconds
  const cl = v => Math.max(0, Math.min(1, v)), ease = v => (v = cl(v), v * v * (3 - 2 * v));
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let W, H, D, ready = false, over = false, entered = false, come = 0, p = 0, q = 0, last = 0, held = 0, sway = 0;

  // What has really arrived: every script, then the font and the page as a whole.
  const count = e => { if (e.target.src) come++; };
  document.addEventListener('load', count, true);
  const font = Promise.race([document.fonts.load('40px "Ehmcke Federfraktur"', 'F'), new Promise(r => setTimeout(r, 1500))]).catch(() => { });
  const page = document.readyState === 'complete' ? Promise.resolve() : new Promise(r => addEventListener('load', r, { once: true }));
  Promise.all([font, page]).then(() => { ready = true; });
  const loaded = () => ready ? 1 : .95 * cl(come / Math.max(16, document.scripts.length));

  const invited = /[?&][dt]=/.test(location.search);
  const silent = () => typeof ac !== 'undefined' && ac?.state !== 'running' && hears.sound && hears.music;
  lang = firstLang(); enter.textContent = matchMedia('(hover: hover)').matches ? tr('Click to enter') : tr('Tap to enter');

  function size() { W = innerWidth; H = innerHeight; D = Math.min(2, devicePixelRatio || 1); c.width = W * D; c.height = H * D; }

  function paint() {
    x.setTransform(D, 0, 0, D, 0, 0); x.clearRect(0, 0, W, H);
    const P=W<H,cx=W/2,u=Math.min(W*1.06,H*.7),gy=H*(P?.57:.63);
    const e=q*q*q,back=Math.sin(Math.PI*cl(q/.3))*.02,near=calm?.5:ease(p);
    const s=calm?0:u*.012*Math.min(1,held)*(1-ease(q*5));
    const g=[cx,gy],t=[cx-u*(.31-.12*near)+s*Math.sin(sway*1.9),gy+u*(.4-.14*near)+s*Math.sin(sway*2.7)],r=u*(.026+.05*near-back),Z=1+e*7;
    // once the dive starts the camera closes on the point
    const C=[cx+(t[0]-cx)*(1-ease(q)),H/2+(t[1]-H/2)*(1-ease(q))];
    const ell=(X,Y,a,b,f)=>{x.beginPath();x.ellipse(X,Y,a,b??a,0,0,7);x.fillStyle=f;x.fill()},poly=(k,f)=>{x.beginPath();k.forEach(a=>x.lineTo(...a));x.closePath();x.fillStyle=f;x.fill()};
    x.fillStyle=INK;x.fillRect(0,0,W,H);
    x.save();x.translate(...C);x.scale(Z,Z);x.translate(-t[0],-t[1]);
    // hall: crowd, back wall, the piste running to you
    const hz=gy-u*.13;for(let i=-26;i<=26;i++)ell(cx+i*u*.083,hz-u*(.075+.02*Math.sin(i*2.7)),u*.046,u*.052,'#1f1b28');x.fillStyle='#1f1b28';x.fillRect(-W,hz-u*.05,W*3,u*.05);
    x.fillStyle='#2b2636';x.fillRect(-W,hz,W*3,u*.05);
    const f0=hz+u*.05,f1=H+u*.3,pw=y=>u*(.36+(y-f0)/u*1.35);poly([[cx-pw(f0),f0],[cx+pw(f0),f0],[cx+pw(f1),f1],[cx-pw(f1),f1]],DIM);
    [-1,1].forEach(s=>poly([[cx+s*pw(f0),f0],[cx+s*(pw(f0)-u*.012),f0],[cx+s*(pw(f1)-u*.05),f1],[cx+s*pw(f1),f1]],BONE));
    // the fencer, front on
    const X=v=>cx+v*u,Y=v=>gy+v*u,B='#8f78e2',BD='#6a55b5';
    const body=()=>{x.beginPath();x.moveTo(X(-.1),Y(-.36));x.bezierCurveTo(X(-.17),Y(-.32),X(-.27),Y(-.32),X(-.3),Y(-.2));x.bezierCurveTo(X(-.32),Y(0),X(-.25),Y(.25),X(-.24),Y(.5));x.lineTo(X(-.3),Y(1.3));x.lineTo(X(.3),Y(1.3));x.lineTo(X(.24),Y(.5));x.bezierCurveTo(X(.25),Y(.25),X(.32),Y(0),X(.3),Y(-.2));x.bezierCurveTo(X(.27),Y(-.32),X(.17),Y(-.32),X(.1),Y(-.36));x.closePath()};
    x.lineJoin='round';
    const limb=(a,ra,b,rb,f)=>{const h=Math.atan2(b[1]-a[1],b[0]-a[0]),k=Math.PI/2;x.beginPath();x.arc(X(a[0]),Y(a[1]),ra*u,h+k,h-k);x.arc(X(b[0]),Y(b[1]),rb*u,h-k,h+k);x.closePath();x.strokeStyle=INK;x.lineWidth=u*.03;x.stroke();x.fillStyle=f;x.fill()};
    // the free hand is up behind, as in the game
    limb([.23,-.22],.075,[.4,-.2],.06,BD);limb([.4,-.2],.058,[.385,-.42],.045,BD);limb([.385,-.47],.045,[.36,-.53],.042,BONE);
    body();x.strokeStyle=INK;x.lineWidth=u*.03;x.stroke();x.fillStyle=B;x.fill();
    x.save();body();x.clip();x.fillStyle=BD;x.beginPath();x.moveTo(X(.07),Y(-.5));x.bezierCurveTo(X(.3),Y(-.1),X(.12),Y(.2),X(.1),Y(1.4));x.lineTo(X(.6),Y(1.4));x.lineTo(X(.6),Y(-.5));x.fill();
    x.restore();
    // bib, mask
    x.beginPath();x.moveTo(X(-.17),Y(-.45));x.quadraticCurveTo(X(-.17),Y(-.25),X(0),Y(-.2));x.quadraticCurveTo(X(.17),Y(-.25),X(.17),Y(-.45));x.closePath();x.strokeStyle=INK;x.lineWidth=u*.03;x.stroke();x.fillStyle=BONE;x.fill();
    const mask=k=>{x.beginPath();x.moveTo(X(0),Y(-.52-.26*k));x.bezierCurveTo(X(.15*k),Y(-.52-.26*k),X(.215*k),Y(-.52-.13*k),X(.2*k),Y(-.52+.02*k));x.bezierCurveTo(X(.185*k),Y(-.52+.14*k),X(.09*k),Y(-.52+.22*k),X(0),Y(-.52+.22*k));x.bezierCurveTo(X(-.09*k),Y(-.52+.22*k),X(-.185*k),Y(-.52+.14*k),X(-.2*k),Y(-.52+.02*k));x.bezierCurveTo(X(-.215*k),Y(-.52-.13*k),X(-.15*k),Y(-.52-.26*k),X(0),Y(-.52-.26*k));x.closePath()};
    mask(1);x.strokeStyle=INK;x.lineWidth=u*.03;x.stroke();x.fillStyle=B;x.fill();x.save();x.clip();x.fillStyle=BD;x.fillRect(X(.06),Y(-1),u,u);x.restore();
    mask(.84);x.fillStyle=INK;x.fill();x.save();x.clip();x.lineWidth=u*.0065;
    [[BONE,-1,.07],['#8a80a6',.07,1]].forEach(([col,a,b])=>{x.save();x.beginPath();x.moveTo(X(a+.03),Y(-1));x.lineTo(X(b+.03),Y(-1));x.lineTo(X(b-.03),Y(0));x.lineTo(X(a-.03),Y(0));x.clip();x.strokeStyle=col;x.beginPath();for(let i=-26;i<26;i++){const m=i*.03;x.moveTo(X(m-.2),Y(-.9));x.quadraticCurveTo(X(m*1.12+.02),Y(-.52),X(m+.2),Y(-.14));x.moveTo(X(m+.2),Y(-.9));x.quadraticCurveTo(X(m*1.12-.02),Y(-.52),X(m-.2),Y(-.14))}x.stroke();x.restore()});x.restore();
    // sword arm, foreshortened
    limb([-.23,-.2],.085,[-.2,.0],.09,B);limb([-.2,.0],.09,[-.05,.02],.1,B);
    // guard: its rim is the loading ring
    const R=u*.2;ell(...g,R+u*.042,null,INK);ell(...g,R+u*.026,null,DIM);
    x.lineCap='butt';x.strokeStyle=LIL;x.lineWidth=u*.026;x.beginPath();x.arc(...g,R+u*.013,-Math.PI/2,-Math.PI/2+Math.PI*2*p);x.stroke();
    ell(...g,R,null,INK);ell(...g,R-u*.012,null,BONE);x.save();x.beginPath();x.arc(...g,R-u*.012,0,7);x.clip();x.fillStyle='#c3bfd0';x.beginPath();x.rect(-W,-H,W*3,H*3);x.arc(g[0]-u*.05,g[1]-u*.05,R*.98,0,7,true);x.fill('evenodd');
    x.restore();ell(...g,u*.1,null,'#c3bfd0');ell(g[0]-u*.008,g[1]-u*.008,u*.085,null,BONE);ell(...g,u*.036,null,INK);
    // blade
    const dx=t[0]-g[0],dy=t[1]-g[1],L=Math.hypot(dx,dy),n=[-dy/L,dx/L],bl=(a,b,f,o=0)=>poly([[g[0]+n[0]*(a+o*a),g[1]+n[1]*(a+o*a)],[t[0]+n[0]*b,t[1]+n[1]*b],[t[0]-n[0]*b*(o?0:1),t[1]-n[1]*b*(o?0:1)],[g[0]-n[0]*a*(o?0:1),g[1]-n[1]*a*(o?0:1)]],f);
    bl(u*.022,r*.62+u*.013,INK);bl(u*.01,r*.62,'#f4f3f8');poly([g,t,[t[0]-n[0]*r*.62,t[1]-n[1]*r*.62],[g[0]-n[0]*u*.01,g[1]-n[1]*u*.01]],'#8a80a6');
    ell(...t,r+u*.014,null,INK);ell(...t,r,null,BONE);ell(...t,r*.78,null,INK);ell(...t,r*.68,null,LIL);x.restore();
    if (q > 0) through(C, r * .68 * Z + Math.hypot(W, H) * .62 * Math.max(0, (q - .25) / .75) ** 2.4);
  }

  // The page itself, small at first, seen through a hole in this canvas. Around it the poster's two fields go on to the rim.
  function through(C, R) {
    const m = .3 + .7 * ease(q), X = C[0] - W / 2 * m, Y = C[1] - H / 2 * m, seen = cl((q - .12) / .1);
    for (const el of [document.getElementById('stage'), document.querySelector('main')]) { el.style.transformOrigin = '0 0'; el.style.transform = `translate(${X}px,${Y}px) scale(${m})`; }
    const y = Y + (typeof poster === 'undefined' ? .7 * H : poster.floor) * m;
    x.save(); x.beginPath(); x.arc(...C, R, 0, 7); x.clip(); x.clearRect(0, 0, W, H);
    const field = () => { x.fillStyle = LIL; x.fillRect(0, 0, W, H); x.fillStyle = INK; x.fillRect(0, y, W, H); x.fillStyle = BONE; x.fillRect(0, y - 2 * m, W, 2 * m); };
    if (seen < 1) { x.globalAlpha = 1 - seen; x.fillStyle = LIL; x.fillRect(0, 0, W, H); x.globalAlpha = 1; }
    x.beginPath(); x.rect(0, 0, W, H); x.rect(X + 1, Y + 1, W * m - 2, H * m - 2); x.clip('evenodd'); if (seen) field(); else { x.fillStyle = LIL; x.fillRect(0, 0, W, H); }
    x.restore();
    for (const [a, w, f] of [[1, .09, INK], [1.13, .16, BONE]]) { x.beginPath(); x.arc(...C, R * a, 0, 7); x.strokeStyle = f; x.lineWidth = Math.max(2, R * w); x.stroke(); }
  }

  function done() {
    if (over) return; over = true;
    for (const el of [document.getElementById('stage'), document.querySelector('main')]) if (el) el.style.transform = el.style.transformOrigin = '';
    root.classList.remove('loading', 'entering'); c.width = c.height = 0;
    removeEventListener('keydown', skip, true); removeEventListener('resize', resized); document.removeEventListener('load', count, true);
  }
  function skip(e) {
    if (e.type === 'keydown' && (e.ctrlKey || e.metaKey || e.altKey || !(e.key.length === 1 || e.key === 'Enter'))) return; // reloading and the like still work
    e.preventDefault(); e.stopPropagation();
    if (q > 0) return done();
    entered = true; if (typeof wake !== 'undefined') wake();
  }
  function resized() { q > 0 ? done() : size(); } // the page measures itself on a resize, so it must stand still then
  const fighting = () => typeof phase !== 'undefined' && phase !== 'start'; // back in a running duel after a reload: no time for a show

  function frame(now) {
    if (over) return; requestAnimationFrame(frame);
    const dt = Math.min(.05, (now - last) / 1000 || 0); last = now;
    if (ready && fighting()) return done();
    p = Math.min(loaded(), p + dt / LEAST);
    const wait = p === 1 && !q && !entered && !invited && (held > 0 || silent());
    if (wait && !held) wake(); // some browsers do let it play, and then nobody has to tap
    if (wait) { held += dt; sway += dt; }
    if (p === 1 && !(wait && silent())) { if (calm) return done(); if (!q) { box.style.background = 'none'; root.classList.add('entering'); } q = cl(q + dt / DIVE); }
    if (q === 1) return done();
    enter.hidden = !(wait && held > .3 && !q);
    paint();
  }
  box.onclick = skip; addEventListener('keydown', skip, true); addEventListener('resize', resized);
  size(); paint(); requestAnimationFrame(frame);
}
