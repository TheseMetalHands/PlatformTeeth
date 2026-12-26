import { checkMints, levels } from './solver';
const only = process.argv.slice(2);
let bad = false;
for (const make of levels) {
  const L = make();
  if (only.length && !only.includes(L.id)) continue;
  const missed = checkMints(L); bad ||= missed.length > 0;
  console.log(`${L.name}: ${missed.length ? `mints out of reach at ${missed.join('  ')}` : 'every mint can be reached'}`);
}
process.exit(bad ? 1 : 0);
