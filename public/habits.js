// After a match: what your moves gave away, and what theirs did. Everything is counted from the log of the match.
const ENOUGH = 4, SHARE = .75; // the same move this many times and this often is a habit; from 3 times on, one random player in five would be told they have one
{
  const PAST = { lunge: 'lunged', parry: 'parried', feint: 'feinted', retreat: 'retreated' };
  const ANSWER = { lunge: 'A parry beats that.', parry: 'A feint beats that.', feint: 'A lunge beats that.', retreat: 'A feint pushes you back.' };
  const WHEN = [
    { hit: 'After you got hit', scored: 'After you scored', quiet: 'After no touch' },
    { hit: 'After you hit them', scored: 'After they hit you', quiet: 'After no touch' },
  ];
  // Player p's moves, sorted by what had happened just before.
  function read(log, p) {
    const rows = { hit: [], scored: [], quiet: [] };
    log.forEach((e, i) => { if (i) rows[situation(log.slice(0, i), p)].push(e.moves[p]); });
    return Object.entries(rows).map(([sit, moves]) => {
      const count = m => moves.filter(x => x === m).length, top = MOVES.reduce((a, b) => count(b) > count(a) ? b : a), n = count(top);
      return { sit, moves, top, n, habit: n >= ENOUGH && n / moves.length >= SHARE };
    });
  }
  const chips = (moves, on) => `<div class="chips">${moves.slice(-9).map(m => `<i ${m === on ? 'class="on"' : ''} role="img" aria-label="${NAMES[m]}">${icon(m)}</i>`).join('') || '<small>Never happened</small>'}</div>`;

  // A person: their clearest habit in words, the rest as it was.
  function person(p) {
    const rows = read(match.log, p).sort((a, b) => b.habit - a.habit || b.n - a.n), top = rows[0].habit ? rows[0] : null, who = p ? 'they' : 'you';
    const head = top ? `<p class="big">${WHEN[p][top.sit]}, ${who} <em>${PAST[top.top]} ${top.n} of ${top.moves.length}</em> times.</p>${chips(top.moves, top.top)}<p>${p && top.top === 'retreat' ? 'A feint pushes them back.' : ANSWER[top.top]}</p>`
      : rows.some(r => r.moves.length >= ENOUGH) ? `<p class="big">No clear habit. ${p ? 'They' : 'You'} were <em>hard to read.</em></p>`
      : '<p class="big">Too short a match to spot a habit.</p>';
    return `${head}<div class="rest">${rows.filter(r => r !== top).map(r => `<div><span>${WHEN[p][r.sit]}</span>${chips(r.moves)}</div>`).join('')}</div>`;
  }
  // A bot: its habits are known, lit where it followed them.
  const bot = () => read(match.log, 1).map(r => {
    const h = (cup ? cup.habits : FOES)[foe][r.sit][0];
    return `<div class="row"><span>${WHEN[1][r.sit]}: <b>${NAMES[h].toLowerCase()}</b></span>${chips(r.moves, h)}</div>`;
  }).join('') + '<p>Punish a habit twice and they change it.</p>';

  const el = $('habits');
  function turnTo(p) { el.dataset.side = p; el.querySelectorAll('nav button').forEach((b, i) => { b.className = i === p ? 'on' : ''; b.setAttribute('aria-pressed', i === p); }); }
  window.showHabits = () => {
    if (team || tale || match.log.length < 2) return;
    el.innerHTML = '<nav><button>Your habits</button><button>Their habits</button></nav>' + [person(0), net ? person(1) : bot()].map((t, p) => `<section class="p${p}"><h2>${p ? 'Their' : 'Your'} habits</h2>${t}</section>`).join('');
    turnTo(0);
  };
  window.clearHabits = () => { el.textContent = ''; };
  el.onclick = e => { const b = e.target.closest('nav button'); if (b) turnTo([...b.parentNode.children].indexOf(b)); };
}
