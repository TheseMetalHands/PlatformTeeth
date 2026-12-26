// Plays the boss fight with a simple player that hides behind a stump and pounces when the boss is stunned.
// `late` is how slowly that player reacts, in seconds. A player who only stands about must lose hearts and never win.
import { LEVELS } from '../src/levels/index';
import { BOSS_R, DT, Ev, State, newState, step } from '../src/sim';
const L = LEVELS.find(l => l.id === 'roast')!.make(), stumps = [[7, 7], [-7, 7], [7, -7], [-7, -7]];
function play(late: number, idle: boolean, seed: number) {
  const S = newState(L), p = S.p, log: Pick<State, 'boss'>['boss'][] = []; Object.assign(p, { x: 1 + seed * 0.7, y: 0.1, z: 12 }); S.safe = [p.x, 0, 12]; const by = new Map<string, number>(); let hits = 0, deaths = 0, held = false, r = seed * 7919 + 1, wx = 0, wz = 0; const rnd = () => (r = r * 16807 % 2147483647) / 2147483647 - 0.5;
  for (let k = 0; k < 120 * 240; k++) {
    // Back into the arena after a knockout; its aim wanders like a person's
    if (p.dead <= 0 && Math.hypot(p.x, p.z) > 17) { Object.assign(p, { x: rnd() * 4, y: 0.1, z: 12, vx: 0, vz: 0 }); S.safe = [p.x, 0, 12]; } if (k % 60 === 0) { wx = rnd() * 2.4; wz = rnd() * 2.4; }
    log.push({ ...S.boss! }); // Shock waves are seen coming, so only the boss's own moves are noticed late
    const b = log[Math.max(0, log.length - 1 - Math.round(late / DT))]!, ev: Ev[] = []; let x = 0, z = 0, jump = false, splat = false; const dx = b.x - p.x, dz = b.z - p.z, d = Math.hypot(dx, dz) || 1;
    if (!idle) {
      if (b.mood === 'dizzy') { x = dx / d; z = dz / d; if (d < BOSS_R + 3.2 && p.grounded) jump = true; if (!p.grounded) { jump = p.vy > 0; if (d < 1.1) { x = z = 0; } if (d < 1.4 && p.vy < 3 && p.y > 2.4) splat = true; } }
      else {
        // Stand on the far side of the nearest stump from the boss, and hop shock waves and coffee
        const s = stumps.reduce((a, c) => Math.hypot(c[0] - p.x, c[1] - p.z) + (Math.hypot(c[0] - b.x, c[1] - b.z) < 4.5 ? 20 : 0) < Math.hypot(a[0] - p.x, a[1] - p.z) + (Math.hypot(a[0] - b.x, a[1] - b.z) < 4.5 ? 20 : 0) ? c : a), q = Math.hypot(s[0] - b.x, s[1] - b.z) || 1; let tx = s[0] + (s[0] - b.x) / q * 3.4 + wx, tz = s[1] + (s[1] - b.z) / q * 3.4 + wz; if (b.mood === 'leap' && Math.hypot(p.x - b.to[0], p.z - b.to[2]) < 5) { tx = p.x * 2 - b.to[0]; tz = p.z * 2 - b.to[2]; }
        const e = Math.hypot(tx - p.x, tz - p.z); if (e > 0.4) { x = (tx - p.x) / e; z = (tz - p.z) / e; } const now = S.boss!, w = Math.hypot(p.x - now.to[0], p.z - now.to[2]); if (now.wave > 0 && w > now.wave && w - now.wave < 2.2 && p.grounded) jump = true; if (!p.grounded && p.vy > 0) jump = true;
      }
    }
    step(L, S, { x, z, jump, jumpP: jump && !held && p.grounded, dashP: false, splatP: splat && !p.splat }, ev); held = jump;
    for (const e of ev) { if (e.k === 'hurt') { hits++; const m = S.boss!.wave > 0 ? 'wave' : S.boss!.mood; by.set(m, (by.get(m) ?? 0) + 1); } if (e.k === 'die') deaths++; } if (S.boss!.hp <= 0) return { won: true, time: k * DT, hits, deaths, by }; if (idle && k > 120 * 60) break;
  }
  return { won: false, time: S.t, hits, deaths, by };
}
for (const late of [0.1, 0.25, 0.4]) for (const seed of [0, 1, 2, 3]) { const r = play(late, false, seed); console.log(`reacts in ${late}s: ${r.won ? 'won' : 'NOT WON'} in ${r.time.toFixed(0)}s, hits taken ${r.hits}, falls or knockouts ${r.deaths}`, [...r.by].map(([m, n]) => `${m} ${n}`).join(', ')); if (!r.won) process.exitCode = 1; }
const r = play(0, true, 0); console.log(`standing still: ${r.won ? 'WON' : 'not won'}, hits ${r.hits}, knockouts ${r.deaths}`); if (r.won || !r.deaths) process.exitCode = 1;
