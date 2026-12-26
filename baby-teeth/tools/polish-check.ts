// Checks that every grimy tile can really be polished, so a 100% shine is always possible.
import { newState } from '../src/sim';
import { T } from '../src/level';
import { knownIn, levels, search, solve } from './solver';
const make = levels.find(f => f().id === process.argv[2])!, L = make();
const reached = new Uint8Array(L.tiles.length);        // shared by every search below
const spots = [-1, ...L.checkpoints.keys()], left: number[] = [];
const from = (c: number) => { const S = newState(L, knownIn(L)), q = c < 0 ? L.start : L.checkpoints[c]; S.clean = reached; S.checkpoint = c; S.p.x = q.x; S.p.y = q.y; if (L.soda) S.sodaDone = true; S.chaseDone = true; S.bossHp = 0; if (Math.hypot(q.x - L.goal.x, q.y - L.goal.y) < T * 2) S.p.x += T * 5; return S; };   // starting on the goal would end the search
solve(L, reached);
for (const c of spots) search(L, from(c), L.goal.x, L.goal.y, () => false, 30000);
for (let i = 0; i < reached.length; i++) {
  if (!L.polishable[i] || reached[i]) continue;
  const x = (i % L.w + 0.5) * T, y = Math.floor(i / L.w) * T;
  const near = [...spots].sort((a, b) => d(a) - d(b)).slice(0, 3);
  function d(c: number) { const q = c < 0 ? L.start : L.checkpoints[c]; return Math.hypot(q.x - x, q.y - y); }
  if (!near.some(c => search(L, from(c), x, y, () => !!reached[i], 60000).ok)) left.push(i);
}
// A lucky dash through a jet doesn't count: enamel under a fountain must come clean by walking into it.
for (const g of L.gusts) if (g.fy) for (let x = Math.floor(g.x / T); x < (g.x + g.w) / T; x++) {
  const i = Math.round((g.y + g.h) / T) * L.w + x; if (!L.polishable[i] || left.includes(i)) continue;
  const S = newState(L, knownIn(L)); S.p.x = g.x - T * 0.6; S.p.y = g.y + g.h; S.chaseDone = true; S.bossHp = 0;
  if (!search(L, S, g.x + g.w / 2, g.y + g.h, s => !!s.clean[i], 6000, true).ok) left.push(i);
}
console.log(`${L.name}: ${L.polishTotal - left.length}/${L.polishTotal} tiles can be polished${left.length ? '. Out of reach: ' + left.map(i => `${i % L.w},${Math.floor(i / L.w)}`).join(' ') : ''}`);
process.exit(left.length ? 1 : 0);
