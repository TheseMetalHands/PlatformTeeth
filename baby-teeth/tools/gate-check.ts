// Checks the places that should need a move: passable with everything learned by then, and impassable without that move.
// Checks the gold crown the same way: out of reach on a first visit, within reach once its move is known.
import { newState } from '../src/sim';
import { T } from '../src/level';
import { movesAt } from '../src/moves';
import { levels, search } from './solver';
const n = levels.findIndex(f => f().id === process.argv[2]), L = levels[n](), known = movesAt(n), name = (m: number) => ({ 1: 'double jump', 2: 'paste shot', 4: 'glide', 8: 'mega splat' })[m];
let bad = 0; const need: Record<number, number> = {};
const from = (x: number, y: number, moves: number) => { const S = newState(L, moves); S.p.x = x; S.p.y = y; S.chaseDone = true; S.bossHp = 0; S.filled.fill(1); if (L.soda) S.sodaDone = true; return S; };
for (const g of L.gates) {
  const across = (moves: number, limit: number) => search(L, from(g.x1, g.y1, moves), g.x2, g.y2, s => s.p.grounded && Math.abs(s.p.x - g.x2) < T * 1.2 && Math.abs(s.p.y - g.y2) < T * 1.6, limit).ok;
  const can = across(known, 150000), cheat = across(known & ~g.move, 60000), at = `${name(g.move)} at ${(g.x1 / T).toFixed(0)},${(g.y1 / T).toFixed(0)}`; need[g.move] = (need[g.move] ?? 0) + 1;
  if (!(known & g.move)) { bad++; console.log(`${L.name}: ${at} is not learned yet`); } else if (!can) { bad++; console.log(`${L.name}: ${at} cannot be passed`); } else if (cheat) { bad++; console.log(`${L.name}: ${at} can be passed without it`); }
}
for (const m of [1, 2, 4, 8]) if (known & m && !need[m]) { bad++; console.log(`${L.name}: nothing here needs the ${name(m)}`); }
const c = L.pickups.findIndex(p => p.kind === 'crown');
if (c >= 0) {
  const k = L.pickups[c], spots = [L.start, ...L.checkpoints].sort((a, b) => Math.hypot(a.x - k.x, a.y - k.y) - Math.hypot(b.x - k.x, b.y - k.y)).slice(0, 3), get = (moves: number, limit: number) => spots.some(q => search(L, from(q.x, q.y, moves), k.x, k.y, s => !!s.taken[c], limit).ok);
  if (known & L.crownMove) { bad++; console.log(`${L.name}: the crown needs a move that is already known`); } if (get(known, 60000)) { bad++; console.log(`${L.name}: the crown can be reached on a first visit`); } if (!get(known | L.crownMove | (L.crownMove === 4 ? 1 : 0), 200000)) { bad++; console.log(`${L.name}: the crown cannot be reached at all`); }
} else if (n < 14) { bad++; console.log(`${L.name}: no gold crown`); }
if (!bad) console.log(`${L.name}: ${L.gates.length} gates and the crown behave`);
process.exit(bad ? 1 : 0);
