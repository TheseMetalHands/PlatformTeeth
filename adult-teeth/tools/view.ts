// Checks the camera: from many spots on a level it runs and jumps every way, and counts moments when the view
// is inside the tooth or pressed right up against the hero.
import * as THREE from 'three';
import { Camera } from '../src/camera';
import { LEVELS } from '../src/levels/index';
import { DT, Ev, newState, step } from '../src/sim';
const id = process.argv[2], L = LEVELS.find(l => l.id === id)!.make(), M = L.mesh, all = [...M.spots], from: [number, number, number][] = all.filter((_, i) => i % Math.ceil(all.length / 90) === 0).map(i => [M.pos[i * 3], M.pos[i * 3 + 1], M.pos[i * 3 + 2]]);
for (const p of L.pickups) { const y = L.field.floor(p.x, p.y + 0.5, p.z, 5); if (y !== null) from.push([p.x, y, p.z]); } from.push([L.start.x, L.start.y, L.start.z]);
let frames = 0, inside = 0, tight = 0, jolts = 0; const where = new Map<string, number>();
for (const [x, y, z] of from) for (let h = 0; h < 6; h++) {
  const S = newState(L), p = S.p; S.killed.fill(1); if (S.boss) { S.boss.hp = 0; S.boss.mood = 'gone'; } Object.assign(p, { x, y: y + 0.05, z }); S.safe = [x, y, z]; const c = new Camera(L, p), at = new THREE.Vector3(), last = new THREE.Vector3(), ev: Ev[] = [];
  for (let k = 0; k < 240; k++) {
    const a = c.yaw + h / 6 * Math.PI * 2; step(L, S, { x: Math.sin(a), z: Math.cos(a), jump: k % 80 > 20, jumpP: k % 80 === 21, dashP: false, splatP: false }, ev); if (p.dead > 0) break; if (k % 2) continue;
    at.set(p.x, p.y, p.z); c.update(p, at, 0, 0, true, DT * 2); frames++; const gap = L.field.dist(c.pos.x, c.pos.y, c.pos.z), d = c.pos.distanceTo(at.setY(p.y + 0.6)), note = (w: string) => { const q = `${w} ${[p.x, p.y, p.z].map(v => Math.round(v / 5) * 5).join(' ')}`; where.set(q, (where.get(q) ?? 0) + 1); };
    if (gap < 0.15) { inside++; note('in'); } if (d < 3) { tight++; note('near'); } if (k > 2 && c.pos.distanceTo(last) > 1.6) { jolts++; note('jolt'); } last.copy(c.pos);
  }
}
const pc = (n: number) => `${(100 * n / frames).toFixed(2)}%`;
console.log(`${id}: ${frames} views, inside the tooth ${pc(inside)}, too close ${pc(tight)}, jolts ${pc(jolts)}`, [...where].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, n]) => `[${k}: ${n}]`).join(' '));
// The molar's caves are low, so some close views there can't be avoided
if (inside / frames > 0.005 || tight / frames > (id === 'molar' ? 0.08 : ['caves', 'rootcanal', 'golden'].includes(id) ? 0.05 : 0.03)) process.exitCode = 1;
