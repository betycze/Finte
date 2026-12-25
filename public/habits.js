// After a match: one sentence about the clearest habit in your moves, or nothing. Counted from the log of the match.
const ENOUGH = 4, SHARE = .75; // the same move this many times and this often is a habit; from 3 times on, one random player in five would be told they have one
const PAST = { lunge: 'lunged', parry: 'parried', feint: 'feinted', retreat: 'retreated' };
const AFTER = { hit: 'After you got hit', scored: 'After you scored', quiet: 'After no touch' };
function habitLine(log) {
  const rows = { hit: [], scored: [], quiet: [] };
  log.forEach((e, i) => { if (i) rows[situation(log.slice(0, i), 0)].push(e.moves[0]); });
  const best = Object.entries(rows).flatMap(([sit, moves]) => MOVES.map(m => ({ sit, m, n: moves.filter(x => x === m).length, of: moves.length })))
    .filter(h => h.n >= ENOUGH && h.n / h.of >= SHARE).sort((a, b) => b.n - a.n)[0];
  return best ? `${AFTER[best.sit]}, you <b>${PAST[best.m]} ${best.n} of ${best.of}</b> times.` : '';
}
const showHabit = () => { $('habit').innerHTML = team || tale ? '' : habitLine(match.log); };
