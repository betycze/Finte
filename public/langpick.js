// The words that stand in index.html, and the button in the menu that changes the language. Runs before the scripts that change those words.
const language = (() => {
  const button = document.getElementById('lang'), list = document.getElementById('langs'), fixed = [], then = [];
  const walk = document.createTreeWalker(document.querySelector('main'), NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
  for (let n; n = walk.nextNode();) {
    if (n.nodeType === 1) { for (const a of ['aria-label', 'placeholder']) if (n.getAttribute(a)) { const el = n, en = n.getAttribute(a); fixed.push(() => el.setAttribute(a, tr(en))); } continue; }
    const en = n.data.trim(), el = n.parentNode; if (!/[a-z]/i.test(en) || el === button) continue;
    const alone = !el.children.length, text = n; fixed.push(() => { if (alone) el.textContent = tr(en); else text.data = tr(en); });
  }
  function apply() { document.documentElement.lang = lang; button.textContent = lang.toUpperCase(); button.setAttribute('aria-label', `${tr('Language')}: ${LANGS[lang].name}`); fixed.forEach(f => f()); then.forEach(f => f()); }
  function open(on) {
    if (on === !list.hidden) return; list.hidden = !on; button.setAttribute('aria-expanded', on); if (!on) return;
    list.innerHTML = Object.entries(LANGS).map(([k, l]) => `<button lang="${k}" aria-pressed="${k === lang}" class="${k === lang ? 'on' : ''}">${l.name}</button>`).join('');
    const b = button.getBoundingClientRect(); list.style.left = Math.max(8, Math.min(innerWidth - list.offsetWidth - 8, b.left + b.width / 2 - list.offsetWidth / 2)) + 'px'; list.style.top = b.bottom + 6 + 'px';
  }
  button.onclick = () => { wake(); open(list.hidden); };
  list.onclick = e => { const k = e.target.lang; if (!e.target.closest('button')) return; wake(); sfx.pick(); open(false); lang = k; keep('finte-lang', k); apply(); button.focus({ preventScroll: true }); };
  list.addEventListener('focusout', e => { if (e.relatedTarget && !e.relatedTarget.closest('#lang,#langs')) open(false); });
  addEventListener('pointerdown', e => { if (!e.target.closest('#lang,#langs')) open(false); }, true);
  addEventListener('keydown', e => { if (e.key === 'Escape' && !list.hidden) { e.preventDefault(); open(false); button.focus(); } }, true);
  addEventListener('resize', () => open(false));
  lang = firstLang(); apply();
  return { change: f => then.push(f) }; // f runs whenever the language changes
})();
