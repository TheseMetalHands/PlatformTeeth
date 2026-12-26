// Solves each level and checks its polish can reach 100% and its mints can be collected, one job per processor core.
// Pass level ids to check only those.
import { build } from 'esbuild';
import { spawn } from 'node:child_process';
import { cpus } from 'node:os';
await build({ entryPoints: { solve: 'baby-teeth/tools/solve-cli.ts', polish: 'baby-teeth/tools/polish-check.ts', mints: 'baby-teeth/tools/mint-check.ts', gates: 'baby-teeth/tools/gate-check.ts', place: 'baby-teeth/tools/placement-check.ts', ids: 'baby-teeth/src/levels/index.ts' }, bundle: true, platform: 'node', format: 'esm', outdir: '.scratch', outExtension: { '.js': '.mjs' }, logLevel: 'warning' });
const { levels } = await import(new URL('../../.scratch/ids.mjs', import.meta.url));
const ids = process.argv.length > 2 ? process.argv.slice(2) : levels.map(f => f().id);
const jobs = [{ id: '', tool: 'place' }, ...ids.flatMap(id => ['gates', 'solve', 'polish', 'mints'].map(tool => ({ id, tool })))];
let bad = 0;
const run = ({ id, tool }) => new Promise(done => {
  let out = '';
  const c = spawn('node', ['--max-old-space-size=3000', `.scratch/${tool}.mjs`, id]);
  c.stdout.on('data', d => (out += d)); c.stderr.on('data', d => (out += d));
  c.on('close', code => { process.stdout.write(out); if (code) { bad++; console.log(`  ^ ${tool} ${id} FAILED`); } done(); });
});
await Promise.all(cpus().map(async () => { while (jobs.length) await run(jobs.shift()); }));
console.log(bad ? `${bad} checks failed` : 'All checks passed');
process.exit(bad ? 1 : 0);
