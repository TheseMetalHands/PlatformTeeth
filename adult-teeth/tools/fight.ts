// Plays every boss fight with a simple player that knows the trick to each and pounces when the boss is stunned.
// `late` is how slowly that player reacts, in seconds. A player who only stands about must lose hearts and never win.
import { LEVELS } from '../src/levels/index';
import { rollerAt, rollerCount, sweepAngle, zipAt } from '../src/level';
import { BOSS_R, BossState, DT, Ev, newState, step } from '../src/sim';

const stumps = [[7, 7], [-7, 7], [7, -7], [-7, -7]];
function play(id: string, late: number, idle: boolean, seed: number) {
  const L = LEVELS.find(l => l.id === id)!.make(), B = L.boss!, R = BOSS_R[B.kind], S = newState(L), p = S.p, log: BossState[] = []; Object.assign(p, { x: 1 + seed * 0.7, y: 0.1, z: 12 }); S.safe = [p.x, 0, 12];
  const by = new Map<string, number>(); let hits = 0, deaths = 0, faints = 0, held = false, r = seed * 7919 + 1, wx = 0, wz = 0; const rnd = () => (r = r * 16807 % 2147483647) / 2147483647 - 0.5;
  for (let k = 0; k < 120 * 240; k++) {
    // Back into the arena after a knockout; its aim wanders like a person's
    if (p.dead <= 0 && Math.hypot(p.x, p.z) > 17) { Object.assign(p, { x: rnd() * 4, y: 0.1, z: 12, vx: 0, vz: 0 }); S.safe = [p.x, 0, 12]; } if (k % 60 === 0) { wx = rnd() * 2.4; wz = rnd() * 2.4; }
    log.push({ ...S.boss! }); // Shock waves are seen coming, so only the boss's own moves are noticed late
    const b = log[Math.max(0, log.length - 1 - Math.round(late / DT))], ev: Ev[] = []; let x = 0, z = 0, jump = false, splat = false; const dx = b.x - p.x, dz = b.z - p.z, d = Math.hypot(dx, dz) || 1;
    const seek = (tx: number, tz: number, near = 0.4) => { const e = Math.hypot(tx - p.x, tz - p.z); if (e > near) { x = (tx - p.x) / e; z = (tz - p.z) / e; } return e; };
    const pounce = (tx: number, tz: number, reach: number) => { const e = seek(tx, tz, 0.1); if (e < reach && p.grounded) jump = true; if (!p.grounded) { jump = p.vy > 0; if (e < 1.1) x = z = 0; if (e < 1.4 && p.vy < 3 && p.y > 2) splat = true; } };
    if (!idle) {
      if (b.mood === 'dizzy') pounce(b.x, b.z, R + 3.2);
      else {
        if (b.mood === 'leap' && B.kind !== 'crud' && Math.hypot(p.x - b.to[0], p.z - b.to[2]) < 5) seek(p.x * 2 - b.to[0], p.z * 2 - b.to[2]);
        // Behind the nearest stump from the bean
        else if (B.kind === 'roast') { const far = (c: number[]) => Math.hypot(c[0] - p.x, c[1] - p.z) + (Math.hypot(c[0] - b.x, c[1] - b.z) < 4.5 ? 20 : 0), s = stumps.reduce((a, c) => far(c) < far(a) ? c : a), q = Math.hypot(s[0] - b.x, s[1] - b.z) || 1; seek(s[0] + (s[0] - b.x) / q * 3.4 + wx, s[1] + (s[1] - b.z) / q * 3.4 + wz); }
        // Sidestep the gobstopper's line, or stay well clear of it
        else if (B.kind === 'gob') { const along = -(dx * b.fx + dz * b.fz), sx = -dx - b.fx * along, sz = -dz - b.fz * along, off = Math.hypot(sx, sz); if (b.mood === 'charge' && along > -1 && along < 12 && off < 3.2) { const s = off > 0.1 ? [sx / off, sz / off] : [b.fz, -b.fx]; seek(p.x + s[0] * 3 - p.x * 0.12, p.z + s[1] * 3 - p.z * 0.12); if (along < 4.4 && off < 1.8 && p.grounded) jump = true; } else if (d < 7) seek(p.x - dx / d * 4 - p.x * 0.3, p.z - dz / d * 4 - p.z * 0.3); else seek(wx, wz + 6); }
        // Splat the nearest open vent
        else if (B.kind === 'crud') { const open = L.cores.filter((_, i) => !S.filled[i]), c = open.length ? open.reduce((a, q) => Math.hypot(q.x - p.x, q.z - p.z) < Math.hypot(a.x - p.x, a.z - p.z) ? q : a) : null; if (c && b.mood !== 'hurt') { const a = Math.atan2(c.x - p.x, c.z - p.z); void a; if (d < R + 2.6) seek(p.x - dx, p.z - dz); else { const mx = (p.x + c.x) / 2, mz = (p.z + c.z) / 2, m = Math.hypot(mx, mz); if (m < 5.4 && Math.hypot(c.x - p.x, c.z - p.z) > 6) { const k2 = 9.6 / (m || 1); seek(mx * k2, mz * k2); } else pounce(c.x, c.z, 2.6); } } else if (d < 9) seek(p.x - dx, p.z - dz); }
        // Wait on the gum, step off as it hangs overhead
        else { /* Keep running round while it spits */ const g = B.pads.filter((_, i) => !(S.boss!.spent >> i & 1)).reduce((a, q) => Math.hypot(q.x - b.x, q.z - b.z) < Math.hypot(a.x - b.x, a.z - b.z) ? q : a), m = Math.hypot(g.x, g.z); if (b.mood === 'spit') { const a = Math.atan2(p.z, p.x) + 0.5; seek(Math.cos(a) * 11, Math.sin(a) * 11); } else if (b.mood === 'hang' || b.mood === 'dive') seek(p.x + (p.x - b.x || 0.1) * 5 - p.x * 0.4, p.z + (p.z - b.z || 0.1) * 5 - p.z * 0.4); else seek(g.x * (m - 0.5) / m + wx * 0.4, g.z * (m - 0.5) / m + wz * 0.4); }
        // Hop whatever sweeps or rolls across the floor
        for (const s of L.sweepers) for (let i = 0; i < s.arms; i++) { const a = sweepAngle(s, S.t + 0.2, i), along = p.x * Math.cos(a) - p.z * Math.sin(a), off = Math.abs(p.z * Math.cos(a) + p.x * Math.sin(a)); if (along > 0 && along < s.len + 0.6 && off < 1.3 && p.grounded) jump = true; }
        for (const q of L.rollers) for (let i = 0; i < rollerCount(q); i++) { const at = rollerAt(q, S.t + 0.22, i); if (at < 0) continue; const o = zipAt(q, at).p; if (Math.hypot(o[0] - p.x, o[2] - p.z) < 2.4 && p.grounded) jump = true; }
        const now = S.boss!, w = Math.hypot(p.x - now.to[0], p.z - now.to[2]); if (now.wave > 0 && w > now.wave && w - now.wave < 2.2 && p.grounded) jump = true; if (!p.grounded && p.vy > 0) jump = true;
      }
    }
    step(L, S, { x, z, jump, jumpP: jump && !held && p.grounded, dashP: false, splatP: splat && !p.splat }, ev); held = jump;
    for (const e of ev) { if (e.k === 'hurt') { hits++; const m = S.boss!.wave > 0 ? 'wave' : S.boss!.mood; by.set(m, (by.get(m) ?? 0) + 1); } if (e.k === 'die') { deaths++; if (p.hp <= 0) faints++; } } if (S.boss!.hp <= 0) return { won: true, time: k * DT, hits, deaths, faints, by }; if (idle && k > 120 * 60) break;
  }
  return { won: false, time: S.t, hits, deaths, faints, by };
}
for (const id of process.argv[2] ? [process.argv[2]] : ['roast', 'gob', 'crud', 'drill']) {
  for (const late of [0.1, 0.25, 0.4]) for (const seed of [0, 1, 2]) { const r = play(id, late, false, seed); console.log(`${id}, reacts in ${late}s: ${r.won ? 'won' : 'NOT WON'} in ${r.time.toFixed(0)}s, hits ${r.hits}, knockouts ${r.faints}`, [...r.by].map(([m, n]) => `${m} ${n}`).join(', ')); if (!r.won) process.exitCode = 1; }
  const r = play(id, 0, true, 0); console.log(`${id}, standing still: ${r.won ? 'WON' : 'not won'}, hits ${r.hits}, knockouts ${r.faints}`); if (r.won || !r.faints) process.exitCode = 1;
}
