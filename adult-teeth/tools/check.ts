// Proves a level fair with the moves a first-time player has, that it can't be finished without the newest of them,
// and that its golden crown is out of reach until later.
import { LEVELS } from '../src/levels/index';
import { UNLOCKS } from '../src/save';
import { EVERY_MOVE } from '../src/sim';
import { explore } from './explore';
const id = process.argv[2], at = LEVELS.findIndex(l => l.id === id), t = performance.now(), max = +(process.argv[3] ?? 7000);
const owned = UNLOCKS.filter(u => u.after < at), moves = owned.reduce((m, u) => m | u.bit, 0), newest = owned[owned.length - 1], L = LEVELS[at].make(), r = explore(L, max, moves), crown = L.pickups.findIndex(p => p.kind === 'crown'), short = r.notTaken.filter(p => p.kind !== 'heart' && p.kind !== 'crown'), notes: string[] = [];
const f = (o: { x: number; y: number; z: number }) => [o.x, o.y, o.z].map(v => v.toFixed(1)).join(' ');
if (!r.goal) { const a = L.goal; notes.push(`the goal is out of reach; farthest ${r.far.slice().sort((p, q) => Math.hypot(p.x - a.x, p.y - a.y, p.z - a.z) - Math.hypot(q.x - a.x, q.y - a.y, q.z - a.z)).slice(0, 3).map(f).join(' | ')}, highest ${r.far.slice().sort((p, q) => q.y - p.y).slice(0, 2).map(f).join(' | ')}, eastmost ${r.far.slice().sort((p, q) => q.x - p.x).slice(0, 1).map(f)}`); }
if (!r.filled.every(Boolean)) notes.push(`cavities filled ${r.filled.join('')}`);
if (r.polish < 1) notes.push(`plaque out of reach near ${r.missed.map(([k, n]) => `${k} (${n})`).join('  ')}`);
if (short.length) notes.push(`pickups out of reach ${short.map(p => `${p.kind} ${f(p)}`).join(' | ')}`);
if (r.traps.length) notes.push(`${r.traps.length} places with no way on, such as ${r.traps.filter((_, i) => i % Math.ceil(r.traps.length / 10) === 0).map(f).join(' | ')}`);
if (!!LEVELS[at].crown !== crown >= 0) notes.push('the map and the level disagree about a crown');
if (crown >= 0) {
  const c = L.pickups[crown]; if (c.need !== LEVELS[at].crown) notes.push('the map names the wrong move for the crown');
  if (r.state.taken[crown]) notes.push('the crown can be had on a first visit');
  else {
    const near = r.far.filter(n => Math.hypot(n.x - c.x, n.z - c.z) < 46).sort((p, q) => Math.hypot(p.x - c.x, p.z - c.z) - Math.hypot(q.x - c.x, q.z - c.z)).slice(0, 260), all = explore(LEVELS[at].make(), 1200, EVERY_MOVE, near, S => !!S.taken[crown]); if (!all.state.taken[crown]) notes.push(`the crown at ${f(c)} can't be had at all`);
    else { const back = explore(LEVELS[at].make(), 60, EVERY_MOVE, [{ ...near[0], x: c.x, y: c.y - 0.9, z: c.z }]).far.some(n => Math.hypot(n.x - c.x, n.z - c.z) > 6); if (!back) notes.push('no way back from the crown'); }
    const less = explore(LEVELS[at].make(), 900, EVERY_MOVE & ~c.need!, near, S => !!S.taken[crown]); if (less.state.taken[crown]) notes.push('the crown can be had without its move');
  }
}
if (newest && explore(LEVELS[at].make(), max, moves & ~newest.bit, undefined, (_, goal) => goal).goal) notes.push(`it can be finished without the ${newest.name.toLowerCase()}`);
console.log(`${notes.length ? 'FAIL' : 'ok  '} ${id}: ${newest ? `needs the ${newest.name.toLowerCase()}, ` : ''}cavities ${r.filled.join('') || '-'}, polish ${(r.polish * 100).toFixed(1)}%, places ${r.nodes}${r.full ? '' : '+'}, ${((performance.now() - t) / 1000).toFixed(0)}s${r.chase.length ? `\n  closest the coffee gets, for a player ${r.chase.join(', ')}` : ''}${notes.map(n => `\n  ${n}`).join('')}`);
if (notes.length) process.exitCode = 1;
