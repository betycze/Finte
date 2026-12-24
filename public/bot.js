// The bot has habits a player can discover. It never sees the player's current pick.
const HABIT = 0.7;   // how often it follows the habit; the rest is random
const BURNED = 2;    // punished this many times for one habit, it switches to the second move

// situation -> [usual move, move after it got burned]
const FOES = [
  { hit: ['lunge', 'parry'],  scored: ['feint', 'parry'], quiet: ['parry', 'lunge'] },
  { hit: ['parry', 'lunge'],  scored: ['feint', 'lunge'], quiet: ['lunge', 'feint'] },
  { hit: ['feint', 'parry'],  scored: ['parry', 'feint'], quiet: ['lunge', 'parry'] },
  { hit: ['lunge', 'parry'],  scored: ['retreat', 'feint'], quiet: ['feint', 'parry'] },
  { hit: ['retreat', 'lunge'], scored: ['lunge', 'feint'], quiet: ['parry', 'feint'] },
];

// After a missed lunge one side can't lunge, and habits would be suicide. Here the bot plays
// close to the solved optimum of rules v0.2. Weights per move, filtered by what is legal.
const TACTICS = {
  iAmLocked:   { retreat: 11, feint: 9, parry: 0 },
  iAmLockedAndCornered: { feint: 2, parry: 1 },
  foeIsLocked: { feint: 3, lunge: 1 },              // parry is useless, feint is free
};

function weighted(weights, moves, rnd) {
  const bag = moves.filter(m => weights[m]);
  let x = rnd() * bag.reduce((n, m) => n + weights[m], 0);
  return bag.find(m => (x -= weights[m]) < 0) ?? bag[bag.length - 1];
}

// What just happened, from player p's point of view.
function situation(log, p) {
  const e = log[log.length - 1];
  if (!e) return 'start';
  return e.points[1 - p] ? 'hit' : e.points[p] ? 'scored' : 'quiet';
}

// foe: a row of FOES by its number, or habits of the same shape, which a tournament deals out anew.
function botMove(foe, state, p, legalMoves, rnd = Math.random) {
  if (state.noLunge[p]) return weighted(legalMoves.includes('retreat') ? TACTICS.iAmLocked : TACTICS.iAmLockedAndCornered, legalMoves, rnd);
  if (state.noLunge[1 - p]) return weighted(TACTICS.foeIsLocked, legalMoves, rnd);
  // someone who keeps running away gets a feint
  const lastTwo = state.log
    .filter((e, i, log) => !(i && log[i - 1].moves[p] === 'lunge' && log[i - 1].moves[1 - p] === 'retreat')) // skip rounds after a missed lunge
    .slice(-2).map(e => e.moves[1 - p]);
  if (lastTwo.length === 2 && lastTwo.every(m => m === 'retreat') && rnd() < HABIT) return 'feint';
  const sit = situation(state.log, p), habit = (FOES[foe] ?? foe)[sit];
  if (habit) {
    let burned = 0;
    state.log.forEach((e, i) => {
      if (e.moves[p] === habit[0] && (e.points[1 - p] || e.pushed === p) && situation(state.log.slice(0, i), p) === sit) burned++;
    });
    const want = habit[burned >= BURNED ? 1 : 0];
    if (legalMoves.includes(want) && rnd() < HABIT) return want;
  }
  // Random, with retreat half as likely as the rest.
  return weighted({ retreat: 1, parry: 2, feint: 2, lunge: 2 }, legalMoves, rnd);
}
// What a teammate on the bench would do for player p: counter what the opponent did before in the same situation. Often right, not always.
function advise(state, p, legalMoves, rnd = Math.random) {
  if (state.noLunge[1 - p] && rnd() < .8) return 'feint';
  const sit = situation(state.log, 1 - p), seen = {};
  state.log.forEach((e, i) => { if (situation(state.log.slice(0, i), 1 - p) === sit) seen[e.moves[1 - p]] = (seen[e.moves[1 - p]] || 0) + 1; });
  const likely = Object.keys(seen).sort((a, b) => seen[b] - seen[a])[0];
  const answer = { lunge: 'parry', parry: 'feint', feint: 'lunge', retreat: 'feint' }[likely];
  if (legalMoves.includes(answer) && rnd() < .8) return answer;
  return weighted({ retreat: 1, parry: 2, feint: 2, lunge: 2 }, legalMoves, rnd);
}
if (typeof module !== 'undefined') module.exports = { FOES, HABIT, situation, botMove, advise };
