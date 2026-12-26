import { LEVELS } from '../src/levels/index';
import { explore } from './explore';
const id = process.argv[2], L = LEVELS.find(l => l.id === id)!.make(), t = performance.now(), r = explore(L, +(process.argv[3] ?? 7000));
const good = r.goal && r.filled.every(Boolean) && r.polish === 1 && !r.notTaken.filter(p => p.kind !== 'heart').length && r.traps.length === 0;
const f = (o: { x: number; y: number; z: number }) => [o.x, o.y, o.z].map(v => v.toFixed(1)).join(' ');
console.log(`${good ? 'ok  ' : 'FAIL'} ${id}: goal ${r.goal}, cavities ${r.filled.join('') || '-'}, polish ${(r.polish * 100).toFixed(1)}%, places ${r.nodes}${r.full ? '' : '+'}, ${((performance.now() - t) / 1000).toFixed(0)}s`);
if (r.chase.length) console.log('  closest the coffee gets, for a player', r.chase.join(', '));
if (!good) {
  if (r.missed.length) console.log('  plaque out of reach near', r.missed.map(([k, n]) => `${k} (${n})`).join('  '));
  if (r.notTaken.some(p => p.kind !== 'heart')) console.log('  pickups out of reach', r.notTaken.map(p => `${p.kind} ${f(p)}`).join(' | '));
  if (r.traps.length) console.log(`  ${r.traps.length} places with no way on, such as`, r.traps.filter((_, i) => i % Math.ceil(r.traps.length / 16) === 0).map(f).join(' | '));
  if (!r.goal) { const a = L.goal; console.log('  farthest', r.far.sort((p, q) => Math.hypot(p.x - a.x, p.y - a.y, p.z - a.z) - Math.hypot(q.x - a.x, q.y - a.y, q.z - a.z)).slice(0, 3).map(f).join(' | '), ' highest', r.far.sort((p, q) => q.y - p.y).slice(0, 3).map(f).join(' | ')); }
  process.exitCode = 1;
}
