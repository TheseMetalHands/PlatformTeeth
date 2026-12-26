// Proves every level fair, checks the camera and plays the boss: node adult-teeth/tools/run-check.mjs [level ...]
import { build } from 'esbuild';
import { spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import { availableParallelism } from 'node:os';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
const dir = join(tmpdir(), `check-${process.pid}`); await build({ entryPoints: ['check', 'view', 'fight', 'clip'].map(n => `adult-teeth/tools/${n}.ts`), bundle: true, platform: 'node', format: 'esm', outdir: dir, outExtension: { '.js': '.mjs' }, logLevel: 'warning' });
const args = process.argv.slice(2), only = ['check', 'view', 'fight', 'clip'].find(n => args[0] === `--${n}`), ids = args.filter(a => !a.startsWith('--')), text = readFileSync('adult-teeth/src/levels/index.ts', 'utf8'), levels = ids.length ? ids : [...text.matchAll(/id: '(\w+)'/g)].map(m => m[1]);
const jobs = [...(!only || only === 'clip' ? [['clip', ids]] : []), ...(!only || only === 'fight' ? [['fight', '']] : []), ...(!only || only === 'view' ? levels.map(id => ['view', id]) : []), ...(!only || only === 'check' ? levels.map(id => ['check', id]) : [])];
const worker = async () => { for (let j = jobs.shift(); j; j = jobs.shift()) { const [tool, id] = j; await new Promise(done => spawn(process.execPath, [join(dir, `${tool}.mjs`), ...(id ? [id].flat() : [])], { stdio: 'inherit' }).on('exit', c => { if (c) process.exitCode = 1; done(); })); } };
await Promise.all(Array.from({ length: availableParallelism() }, worker));
