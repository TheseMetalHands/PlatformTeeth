// Solves each level in its own process, side by side.
import { build } from 'esbuild';
import { spawn } from 'node:child_process';
await build({ entryPoints: ['baby-teeth/tools/solve-cli.ts'], bundle: true, platform: 'node', format: 'esm', outfile: '.scratch/solve.mjs', logLevel: 'warning' });
const ids = process.argv.length > 2 ? process.argv.slice(2) : ['incisor', 'canine', 'molar'];
const codes = await Promise.all(ids.map(id => new Promise(done => {
  let out = '';
  const c = spawn('node', ['--max-old-space-size=3000', '.scratch/solve.mjs', id]);
  c.stdout.on('data', d => (out += d)); c.stderr.on('data', d => (out += d));
  c.on('close', code => { process.stdout.write(out); done(code ?? 1); });
})));
process.exit(codes.some(Boolean) ? 1 : 0);
