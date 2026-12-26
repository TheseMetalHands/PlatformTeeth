import { writeFileSync, mkdirSync } from 'node:fs';
import { checkCoins, levels, solve } from './solver';
const only = process.argv.slice(2);
let bad = false;
for (const make of levels) {
  const L = make();
  if (only.length && !only.includes(L.id)) continue;
  const t0 = Date.now(), r = solve(L), c = checkCoins(L);
  bad ||= !r.ok || !c.ok;
  console.log(`\n${L.name}: ${r.ok ? 'can be finished' : 'NOT FINISHED'} (${((Date.now() - t0) / 1000).toFixed(1)}s)`);
  for (const l of [...r.log, ...c.out]) console.log('  ' + l);
  mkdirSync('.scratch', { recursive: true });
  writeFileSync(`.scratch/${L.id}.json`, JSON.stringify(r.moves));
}
process.exit(bad ? 1 : 0);
