// Proves every level fair, checks the camera and plays the boss: node adult-teeth/tools/run-check.mjs [level ...]
import { build } from 'esbuild';
import { spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const dir = join(tmpdir(), `check-${process.pid}`); await build({ entryPoints: ['check', 'view', 'fight'].map(n => `adult-teeth/tools/${n}.ts`), bundle: true, platform: 'node', format: 'esm', outdir: dir, outExtension: { '.js': '.mjs' }, logLevel: 'warning' });
const args = process.argv.slice(2), only = ['check', 'view', 'fight'].find(n => args[0] === `--${n}`), ids = args.filter(a => !a.startsWith('--')), levels = ids.length ? ids : ['incisor', 'canine', 'premolar', 'molar', 'roast'];
const jobs = [...(!only || only === 'view' ? levels.map(id => ['view', id]) : []), ...(!only || only === 'check' ? levels.map(id => ['check', id]) : []), ...((!only && levels.includes('roast')) || only === 'fight' ? [['fight', 'roast']] : [])];
await Promise.all(jobs.map(([tool, id]) => new Promise(done => spawn(process.execPath, [join(dir, `${tool}.mjs`), id], { stdio: 'inherit' }).on('exit', c => { if (c) process.exitCode = 1; done(); }))));
