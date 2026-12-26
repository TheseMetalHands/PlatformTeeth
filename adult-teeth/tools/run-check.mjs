// Runs the explorer over every level at once: node adult-teeth/tools/run-check.mjs [level ...]
import { build } from 'esbuild';
import { spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const out = join(tmpdir(), `check-${process.pid}.mjs`); await build({ entryPoints: ['adult-teeth/tools/check.ts'], bundle: true, platform: 'node', format: 'esm', outfile: out, logLevel: 'warning' });
const ids = process.argv.slice(2).length ? process.argv.slice(2) : ['incisor', 'canine', 'premolar', 'molar'];
await Promise.all(ids.map(id => new Promise(done => spawn(process.execPath, [out, id], { stdio: 'inherit' }).on('exit', c => { if (c) process.exitCode = 1; done(); }))));
