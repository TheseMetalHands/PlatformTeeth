// Checks the places that should need a move: passable with everything learned by then, and impassable without that move.
// Checks the gold crown the same way: out of reach on a first visit, within reach once its move is known.
import { SimState, newState } from '../src/sim';
import { T } from '../src/level';
import { movesAt } from '../src/moves';
import { levels, search } from './solver';
const n = levels.findIndex(f => f().id === process.argv[2]), L = levels[n](), known = movesAt(n), name = (m: number) => ({ 1: 'double jump', 2: 'paste shot', 4: 'glide', 8: 'mega splat' })[m];
let bad = 0; const need: Record<number, number> = {};
const from = (x: number, y: number, moves: number) => { const S = newState(L, moves); S.p.x = x; S.p.y = y; S.chaseDone = true; S.bossHp = 0; S.filled.fill(1); if (L.soda) S.sodaDone = true; return S; };
for (const g of L.gates) {
  const restless = L.movers.some(m => m.x > g.x1 && m.x < g.x2 && (m.x !== m.x2 || m.y !== m.y2));
  const land = (S: SimState, x: number, y: number, limit: number) => { const a = to(S, x, y, limit, restless ? 0.5 : 1); return a.ok || g.move !== 4 ? a : to(S, x, y, limit, 0.3); };
  const to = (S: SimState, x: number, y: number, limit: number, patience: number) => search(L, S, x, y, s => s.p.grounded && Math.abs(s.p.x - x) < T * 1.6 && Math.abs(s.p.y - y) < T * 0.6, limit, false, patience);
  const across = (moves: number, limit: number) => { let S = from(g.x1, g.y1, moves); if (g.via) { const r = land(S, g.via.x, g.via.y, limit); if (!r.ok) return false; S = r.S; } return land(S, g.x2, g.y2, limit).ok; };
  const can = across(known, g.move === 4 ? 400000 : 200000), cheat = across(known & ~g.move, 60000), at = `${name(g.move)} at ${(g.x1 / T).toFixed(0)},${(g.y1 / T).toFixed(0)}`; need[g.move] = (need[g.move] ?? 0) + 1;
  if (!(known & g.move)) { bad++; console.log(`${L.name}: ${at} is not learned yet`); } else if (!can) { bad++; console.log(`${L.name}: ${at} cannot be passed`); } else if (cheat) { bad++; console.log(`${L.name}: ${at} can be passed without it`); }
}
for (const m of [1, 2, 4, 8]) if (known & m && !need[m]) { bad++; console.log(`${L.name}: nothing here needs the ${name(m)}`); }
const c = L.pickups.findIndex(p => p.kind === 'crown');
if (c >= 0) {
  const k = L.pickups[c], spots = [L.start, ...L.checkpoints].sort((a, b) => Math.hypot(a.x - k.x, a.y - k.y) - Math.hypot(b.x - k.x, b.y - k.y)).slice(0, 3), get = (moves: number, limit: number) => spots.some(q => search(L, from(q.x, q.y, moves), k.x, k.y, s => !!s.taken[c], limit, false, L.crownMove === 4 ? 1 : undefined).ok);
  if (known & L.crownMove) { bad++; console.log(`${L.name}: the crown needs a move that is already known`); } if (get(known, 60000)) { bad++; console.log(`${L.name}: the crown can be reached on a first visit`); } if (!get(known | L.crownMove | (L.crownMove === 4 ? 1 : 0), L.crownMove === 4 ? 600000 : 200000)) { bad++; console.log(`${L.name}: the crown cannot be reached at all`); }
} else if (n < 14) { bad++; console.log(`${L.name}: no gold crown`); }
if (!bad) console.log(`${L.name}: ${L.gates.length} gates and the crown behave`);
process.exit(bad ? 1 : 0);
