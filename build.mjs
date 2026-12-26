// Bundles the game into one self-contained HTML file that opens with a double click.
import { build } from 'esbuild';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';

async function make() {
  const r = await build({ entryPoints: ['baby-teeth/src/main.ts'], bundle: true, minify: true, format: 'iife', target: 'es2022', write: false });
  const js = r.outputFiles[0].text.replaceAll('</script', '<\\/script');
  const fonts = [500, 600, 700].map(w => {
    const f = readFileSync(`node_modules/@fontsource/fredoka/files/fredoka-latin-${w}-normal.woff2`).toString('base64');
    return `@font-face{font-family:Fredoka;font-weight:${w};src:url(data:font/woff2;base64,${f}) format('woff2')}`;
  }).join('\n');
  return readFileSync('baby-teeth/index.html', 'utf8').replace('/*FONTS*/', () => fonts).replace('/*GAME*/', () => js);
}
if (process.argv.includes('--serve')) {
  createServer(async (_, res) => {
    try { const html = await make(); res.setHeader('content-type', 'text/html'); res.end(html); } catch (e) { res.statusCode = 500; res.end(String(e)); }
  }).listen(5173, '127.0.0.1', () => console.log('Playing at http://localhost:5173 (rebuilds on refresh)'));
} else {
  mkdirSync('play', { recursive: true });
  const html = await make();
  writeFileSync('play/squirt-baby-teeth.html', html);
  console.log(`play/squirt-baby-teeth.html  ${(html.length / 1024).toFixed(0)} KB`);
}
