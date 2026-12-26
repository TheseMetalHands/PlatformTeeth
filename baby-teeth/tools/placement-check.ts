// Checks that everything meant to stand on something does: walkers along their whole patrol, cups, brushes and goals.
import { ACID, EMPTY, SOLID, Level, T, isSlope, slopeHeight } from '../src/level';
import { levels } from '../src/levels';

/** Height of the nearest standing surface to y, in tiles, or null. */
function ground(L: Level, x: number, y: number) {
  const tx = Math.floor(x); let best: number | null = null;
  for (let ty = Math.floor(y) - 2; ty <= Math.floor(y) + 2; ty++) {
    const t = L.tiles[ty * L.w + tx], above = L.tiles[(ty - 1) * L.w + tx]; if (!t || t === 4 || t === 5 || (above !== EMPTY && above !== 4)) continue;
    const s = isSlope(t) ? ty + 1 - slopeHeight(t, x - tx) / T : ty; if (best === null || Math.abs(s - y) < Math.abs(best - y)) best = s;
  }
  return best;
}
let bad = 0;
for (const make of levels) {
  const L = make(), say = (what: string, x: number, y: number) => { bad++; console.log(`${L.id}: ${what} at ${x.toFixed(1)},${y.toFixed(1)} is not on the ground (nearest ${ground(L, x, y)?.toFixed(1) ?? 'none'})`); };
  const on = (what: string, x: number, y: number, slack = 0.12) => { const g = ground(L, x / T, y / T); if (g === null || Math.abs(g - y / T) > slack) { say(what, x / T, y / T); return false; } return true; };
  for (const e of L.enemies) if (e.kind !== 'bug') for (let k = 0; k <= 16; k++) if (!on(e.kind, e.x + (e.x2 - e.x) * k / 16, e.y)) break;
  // Soda must sit inside solid banks and on a solid floor, or it looks like a block of jelly.
  const at = (x: number, y: number) => (x < 0 || x >= L.w || y >= L.h ? SOLID : L.tiles[y * L.w + x]);
  for (let y = 0; y < L.h; y++) for (let x = 0; x < L.w; x++) if (at(x, y) === ACID) for (const [dx, dy] of [[-1, 0], [1, 0], [0, 1]]) { const t = at(x + dx, y + dy); if (t !== SOLID && t !== ACID) { bad++; console.log(`${L.id}: soda at ${x},${y} has an open side`); } }
  L.checkpoints.forEach(c => on('cup', c.x, c.y)); L.cores.forEach(c => on('cavity', c.x, c.y)); on('goal', L.goal.x, L.goal.y); on('start', L.start.x, L.start.y);
}
console.log(bad ? `${bad} things are misplaced` : 'Everything stands on solid ground');
process.exit(bad ? 1 : 0);
