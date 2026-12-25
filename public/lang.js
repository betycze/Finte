// The languages of the game. The code is written in English and tr() looks the sentence up in lang/xx.js; what is not there stays English.
// A new language is one more file like lang/cs.js and its line in index.html. test/lang.mjs says what is missing in it.
const LANGS = {
  // A sentence with a number can have more forms: one, few, many, other (Intl.PluralRules), chosen by n.
  en: { name: 'English', words: { '{n} wins': { one: '{n} win', other: '{n} wins' }, 'Next: {order}, {n} wins to go.': { one: 'Next: {order}, {n} win to go.', other: 'Next: {order}, {n} wins to go.' } } },
};
let lang = 'en';
const unknown = new Set(); // sentences asked for and not found, for the test
function tr(text, vars) {
  let t = LANGS[lang].words[text];
  if (t === undefined) { if (lang !== 'en' && text) unknown.add(text); t = LANGS.en.words[text] ?? text; }
  if (typeof t === 'object') t = t[new Intl.PluralRules(lang).select(vars.n)] ?? t.other;
  return vars ? t.replace(/\{(\w+)\}/g, (all, k) => vars[k] ?? all) : t;
}
// The one you picked, or else the first language of the browser that the game knows.
function firstLang() {
  let kept; try { kept = localStorage.getItem('finte-lang'); } catch { }
  return [kept, ...(navigator.languages || [navigator.language])].map(l => (l || '').slice(0, 2).toLowerCase()).find(l => Object.hasOwn(LANGS, l)) || 'en';
}
