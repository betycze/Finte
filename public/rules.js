// Finte rules v0.2 (piste). Pure functions, no DOM: the online server can reuse this file as is.
const RULES = {
  target: 5,          // touches to win
  seconds: 3,         // time to pick a move
  edge: 1,            // steps from the centre to either end of the piste
  cornered: 2,        // points for touching a cornered fencer
  beats: { lunge: ['feint', 'none'], parry: ['lunge'], feint: ['parry', 'none'], retreat: [], none: [] },
  // 'none' = no move picked in time. Remove it from the two lists above to make hesitation safe.
};
const MOVES = ['retreat', 'parry', 'feint', 'lunge'];

// pos: 0 = centre, -1 = player 0 is cornered, +1 = player 1 is cornered.
const isCornered = (s, p) => s.pos === (p ? RULES.edge : -RULES.edge);
const TEAM_GATES = [5, 10, 15]; // a team relay: the score is handed on, each bout ends when a team gets here
const newMatch = (score = [0, 0], target = RULES.target) => ({ score, target, pos: 0, noLunge: [false, false], log: [], winner: -1 });

const legal = (s, p) => MOVES.filter(m => !(m === 'lunge' && s.noLunge[p]) && !(m === 'retreat' && isCornered(s, p)));

// Plays one exchange. Returns the new state and what happened.
function resolve(state, moves) {
  const s = structuredClone(state), target = s.target ?? RULES.target;
  const m = moves.map((v, p) => legal(state, p).includes(v) ? v : 'none');
  const [a, b] = m, both = a === 'lunge' && b === 'lunge';
  const worth = [0, 1].map(p => isCornered(s, 1 - p) ? RULES.cornered : 1);
  let points = [both || RULES.beats[a].includes(b) ? worth[0] : 0, both || RULES.beats[b].includes(a) ? worth[1] : 0];
  // a double that would finish the match for both does not count
  const cancelled = both && s.score.every((v, p) => v + points[p] >= target);
  if (cancelled) points = [0, 0];
  // retreating from a feint gives up ground
  const pushed = a === 'retreat' && b === 'feint' ? 0 : b === 'retreat' && a === 'feint' ? 1 : -1;

  s.noLunge = [a === 'lunge' && b === 'retreat', b === 'lunge' && a === 'retreat'];
  if (pushed >= 0) s.pos += pushed ? 1 : -1;
  if (points[0] || points[1]) s.pos = 0;
  s.score = s.score.map((v, p) => Math.min(target, v + points[p]));
  s.log.push({ moves: m, points, pushed });
  if (Math.max(...s.score) >= target) s.winner = s.score[0] > s.score[1] ? 0 : 1;
  return { state: s, moves: m, points, both, cancelled, pushed };
}
// A nickname as others may see it: letters, digits, spaces and _ . - only, so it can never be markup.
const cleanNick = v => typeof v === 'string' ? [...v.normalize('NFKC').replace(/[^\p{L}\p{M}\p{N} _.-]/gu, '').replace(/ +/g, ' ').trim()].slice(0, 12).join('').trim() : '';
if (typeof module !== 'undefined') module.exports = { cleanNick, RULES, MOVES, TEAM_GATES, newMatch, isCornered, legal, resolve };
