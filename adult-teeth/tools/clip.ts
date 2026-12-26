// Looks for anything that cuts into the tooth or into something else: platforms, bars, pickups, floss and bubbles.
import { LEVELS } from '../src/levels/index';
import { moverPos, sweepAngle } from '../src/level';
for (const e of process.argv[2] ? LEVELS.filter(l => process.argv.includes(l.id)) : LEVELS) {
  const L = e.make(), bad = [...L.stuck], f = L.field, s = (...v: number[]) => v.map(n => n.toFixed(1)).join(' ');
  for (const p of L.pickups) { const d = f.dist(p.x, p.y, p.z); if (d < 0.3) bad.push(`${p.kind} in the tooth ${s(p.x, p.y, p.z)}`); }
  for (const w of L.sweepers) for (let i = 0; i < 48; i++) { const a = sweepAngle(w, i / 48 * Math.abs(w.period), 0); if (f.dist(w.x + Math.cos(a) * w.len, w.y + 0.75, w.z - Math.sin(a) * w.len) < 0.1) { bad.push(`bar through a wall ${s(w.x, w.y, w.z)}`); break; } }
  for (const z of L.zips) z.pts.forEach((p, i) => { if (f.dist(...p) < 0.15) bad.push(`floss in the tooth ${s(...p)} (${i} of ${z.pts.length})`); });
  for (const b of L.bubbles) if (f.dist(b.x, b.y, b.z) < b.r - 0.1) bad.push(`bubble in the tooth ${s(b.x, b.y, b.z)}`);
  for (const h of L.hammers) for (const u of [0.6, 2.5, 5]) for (let a = 0; a < 8; a++) if (f.dist(h.x + Math.cos(a / 8 * 6.283) * h.r * 0.8, h.y + u, h.z + Math.sin(a / 8 * 6.283) * h.r * 0.8) < 0) { bad.push(`chomping tooth in a wall ${s(h.x, h.y, h.z)} at ${u}`); u; a = 99; }
  // Platforms against each other, over a whole turn of whatever moves
  const all = [...L.woods.map(b => ({ b, n: 'wood' })), ...L.ices.map(b => ({ b, n: 'ice' })), ...L.crumbles.map(b => ({ b, n: 'biscuit' }))], hit = (a: { c: number[]; h: number[] }, b: { c: number[]; h: number[] }) => Math.abs(a.c[1] - b.c[1]) < a.h[1] + b.h[1] - 0.05 && Math.hypot(a.c[0] - b.c[0], a.c[2] - b.c[2]) < Math.min(a.h[0], a.h[2]) + Math.min(b.h[0], b.h[2]) - 0.15;
  all.forEach((p, i) => all.slice(i + 1).forEach(q => { if (hit(p.b, q.b)) bad.push(`${p.n} in ${q.n} ${s(...p.b.c)}`); }));
  L.movers.forEach((m, i) => { for (let t = 0; t < 40; t += 0.25) { const c = moverPos(m, t); const q = all.find(o => hit({ c, h: m.h }, o.b)); if (q) { bad.push(`cotton roll through ${q.n} ${s(...q.b.c)}`); break; } if (L.movers.some((o, j) => j > i && hit({ c, h: m.h }, { c: moverPos(o, t), h: o.h }))) { bad.push(`cotton rolls meet ${s(...c)}`); break; } } });
  console.log(`${bad.length ? 'FAIL' : 'ok  '} ${e.id}`, bad.slice(0, 14).join(' | ')); if (bad.length) process.exitCode = 1;
}
