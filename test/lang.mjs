// Is every language complete? node test/lang.mjs
// lang/cs.js is the pattern: whatever the code asks for has to be in it, and the other languages have to have the same sentences.
import { readFileSync, readdirSync } from 'node:fs';
import vm from 'node:vm';
const dir = new URL('../public/', import.meta.url), read = f => readFileSync(new URL(f, dir), 'utf8'), files = readdirSync(new URL('lang/', dir));
const box = vm.createContext({ Intl });
vm.runInContext(read('lang.js') + files.map(f => read('lang/' + f)).join('\n') + '\nglobalThis.L = LANGS;', box);
const { L } = box, bad = [], cs = L.cs.words, forms = v => typeof v === 'object' ? Object.values(v) : [v];
const marks = t => (t.match(/\{\w+\}|<\/?b>|\|/g) || []).sort().join(), sentences = t => t.match(/[^.!]+[.!]/g)?.length;
for (const f of readdirSync(dir).filter(f => f.endsWith('.js'))) for (const m of read(f).matchAll(/\btr\('((?:[^'\\]|\\.)*)'/g)) if (!/ $/.test(m[1]) && !(m[1] in cs)) bad.push(`cs: "${m[1]}" from ${f} is missing`);
const praise = read('orders.js').match(/PRAISE = \[(.*?)\],/s)[1];
for (const [k, { name, words }] of Object.entries(L)) {
  if (!name) bad.push(`${k}: no name`); if (k === 'en') continue;
  if (!read('index.html').includes(`lang/${k}.js`)) bad.push(`${k}: not in index.html`);
  for (const en in cs) {
    if (!(en in words)) { bad.push(`${k}: "${en}" is missing`); continue; }
    if (typeof words[en] === 'object' && !words[en].other) bad.push(`${k}: "${en}" has no form "other"`);
    for (const t of forms(words[en])) {
      if (!t || marks(t) !== marks(en) && !(en.includes('{B}') && marks(t) === '{A}')) bad.push(`${k}: "${en}" has other marks than "${t}"`);
      if (praise.includes(`'${en}'`) && sentences(t) !== sentences(en)) bad.push(`${k}: "${en}" needs ${sentences(en)} sentences`);
    }
  }
  for (const en in words) if (!(en in cs)) bad.push(`${k}: "${en}" is not in the game`);
}
console.log(bad.length ? bad.join('\n') : `${Object.keys(L).join(', ')}: complete, ${Object.keys(cs).length} sentences`); process.exit(bad.length ? 1 : 0);
