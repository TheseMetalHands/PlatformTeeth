// Turns the screw as the game goes on: later levels run faster and hold more trouble, on top of their own design.
import type { Level } from '../level';

/** `k` is how far through the game the level is, from 0 to 1. */
export function harden(L: Level, k: number): Level {
  const quick = 1 - 0.24 * k; L.tough = k;
  for (const s of L.sweepers) s.period *= quick; for (const h of L.hammers) h.period *= 1 - 0.16 * k; for (const m of L.movers) m.period *= 1 - 0.18 * k;
  for (const r of L.rollers) { r.speed *= 1 + 0.22 * k; r.every *= 1 - 0.12 * k; } if (L.flood) L.flood.speed *= 1 + 0.12 * k;
  // Long patrols get company, and late on some plaque has set hard
  const more = L.enemies.flatMap((e, i) => (k > 0.25 && (e.kind === 'gunk' || e.kind === 'bug') && Math.hypot(e.bx - e.x, e.bz - e.z) > (k > 0.6 ? 2.6 : 3.8) ? [{ ...e, phase: e.phase + 0.5, kind: k > 0.5 && e.kind === 'gunk' && i % 3 === 0 ? 'crust' as const : e.kind }] : [])); L.enemies.push(...more);
  for (const e of L.enemies) e.period *= 1 - 0.28 * k; return L;
}
