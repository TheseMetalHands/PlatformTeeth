// Solves each level and checks its polish can reach 100%, side by side.
import { build } from 'esbuild';
import { spawn } from 'node:child_process';
await build({ entryPoints: { solve: 'baby-teeth/tools/solve-cli.ts', polish: 'baby-teeth/tools/polish-check.ts' }, bundle: true, platform: 'node', format: 'esm', outdir: '.scratch', outExtension: { '.js': '.mjs' }, logLevel: 'warning' });
const ids = process.argv.length > 2 ? process.argv.slice(2) : ['incisor', 'canine', 'molar'];
const codes = await Promise.all(ids.flatMap(id => ['solve', 'polish'].map(tool => ({ id, tool }))).map(({ id, tool }) => new Promise(done => {
  let out = '';
  const c = spawn('node', ['--max-old-space-size=2500', `.scratch/${tool}.mjs`, id]);
  c.stdout.on('data', d => (out += d)); c.stderr.on('data', d => (out += d));
  c.on('close', code => { process.stdout.write(out); done(code ?? 1); });
})));
process.exit(codes.some(Boolean) ? 1 : 0);
