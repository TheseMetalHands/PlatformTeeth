// Turns a level's distance field into a smooth mesh, and works out where the plaque sits.
import type { Field, V3 } from './field';

export interface Patch { x: number; y: number; z: number; r: number; }
export interface ToothMesh {
  pos: Float32Array; nor: Float32Array; idx: Uint32Array; /** 0 dark crevice to 1 open. */ ao: Float32Array; carved: Float32Array;
  /** How thick the plaque is at each vertex, 0 to 1. */ grime: Float32Array;
  /** Vertices that count towards the polish score, and the neighbourhood each belongs to. */ spots: Uint32Array; cell: Int32Array; cells: number[][]; grid: Map<number, number[]>;
}
const H = 0.4, N = 16;
export const spotKey = (x: number, y: number, z: number) => (Math.floor(x / 2) + 500) * 1e6 + (Math.floor(y / 2) + 500) * 1e3 + Math.floor(z / 2) + 500;
const wob = (x: number, z: number) => Math.sin(x * 1.9 + z * 0.7) * 0.3 + Math.sin(z * 2.3 - x * 0.9) * 0.27 + Math.sin(x * 4.1 + z * 3.7) * 0.14;

export function buildMesh(f: Field, floorY: number, patches: Patch[]): ToothMesh {
  const [lo, hi] = f.bounds(); lo[1] = Math.max(lo[1], floorY);
  const o = lo.map(v => Math.floor(v / H) - 2), chunks = hi.map((v, i) => Math.ceil((v / H - o[i] + 3) / N)), W = chunks[0] * N + 2, D = chunks[1] * N + 2;
  const id = (i: number, j: number, k: number) => i + W * (j + D * k), verts = new Map<number, number>(), pos: number[] = [], nor: number[] = [], ao: number[] = [], carved: number[] = [], faces: number[] = [], n: V3 = [0, 0, 0], S = N + 1, s = new Float32Array(S ** 3);
  for (let cz = 0; cz < chunks[2]; cz++) for (let cy = 0; cy < chunks[1]; cy++) for (let cx = 0; cx < chunks[0]; cx++) {
    const bi = cx * N, bj = cy * N, bk = cz * N, a: V3 = [(o[0] + bi) * H, (o[1] + bj) * H, (o[2] + bk) * H], span = N * H, ops = f.near(a, [a[0] + span, a[1] + span, a[2] + span], 3);
    if (!ops.length || Math.abs(f.dist(a[0] + span / 2, a[1] + span / 2, a[2] + span / 2, ops)) > span * 1.25) continue;
    for (let k = 0, q = 0; k < S; k++) for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) s[q++] = f.dist(a[0] + i * H, a[1] + j * H, a[2] + k * H, ops);
    const at = (i: number, j: number, k: number) => s[i + S * (j + S * k)];
    for (let k = 0; k < N; k++) for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      let mask = 0, cnt = 0, x = 0, y = 0, z = 0; for (let c = 0; c < 8; c++) if (at(i + (c & 1), j + (c >> 1 & 1), k + (c >> 2)) < 0) mask |= 1 << c;
      if (mask === 0 || mask === 255) continue;
      for (let c = 0; c < 8; c++) for (const b of [1, 2, 4]) if (!(c & b) && ((mask >> c) & 1) !== ((mask >> (c | b)) & 1)) {
        const e = c | b, u = at(i + (c & 1), j + (c >> 1 & 1), k + (c >> 2)), v = at(i + (e & 1), j + (e >> 1 & 1), k + (e >> 2)), t = u / (u - v);
        x += (c & 1) + (b === 1 ? t : 0); y += (c >> 1 & 1) + (b === 2 ? t : 0); z += (c >> 2) + (b === 4 ? t : 0); cnt++;
      }
      let px = a[0] + (i + x / cnt) * H, py = a[1] + (j + y / cnt) * H, pz = a[2] + (k + z / cnt) * H;
      f.normal(px, py, pz, n, ops); const d = Math.max(-0.2, Math.min(0.2, f.dist(px, py, pz, ops))); px -= n[0] * d; py -= n[1] * d; pz -= n[2] * d; f.normal(px, py, pz, n, ops);
      let occ = 0; for (const [r, w] of [[0.4, 0.45], [1.1, 0.35], [2.4, 0.2]]) occ += w * Math.max(0, Math.min(1, f.dist(px + n[0] * r, py + n[1] * r, pz + n[2] * r, ops) / r));
      verts.set(id(bi + i, bj + j, bk + k), pos.length / 3); pos.push(px, py, pz); nor.push(n[0], n[1], n[2]); ao.push(occ); carved.push(f.carved(px, py, pz, ops));
      // One quad per crossed grid edge, recorded by cell and joined up once every vertex exists.
      if ((mask & 1) !== ((mask >> 1) & 1)) faces.push(bi + i, bj + j, bk + k, 0, mask & 1);
      if ((mask & 1) !== ((mask >> 2) & 1)) faces.push(bi + i, bj + j, bk + k, 1, mask & 1);
      if ((mask & 1) !== ((mask >> 4) & 1)) faces.push(bi + i, bj + j, bk + k, 2, mask & 1);
    }
  }
  const idx: number[] = [];
  for (let q = 0; q < faces.length; q += 5) {
    const [i, j, k, ax, inside] = faces.slice(q, q + 5), u = [[0, 1, 0], [0, 0, 1], [1, 0, 0]][ax], v = [[0, 0, 1], [1, 0, 0], [0, 1, 0]][ax];
    const A = verts.get(id(i, j, k)), B = verts.get(id(i - u[0], j - u[1], k - u[2])), C = verts.get(id(i - u[0] - v[0], j - u[1] - v[1], k - u[2] - v[2])), E = verts.get(id(i - v[0], j - v[1], k - v[2]));
    if (A === undefined || B === undefined || C === undefined || E === undefined) continue;
    if (inside) idx.push(A, B, C, A, C, E); else idx.push(A, C, B, A, E, C);
  }
  const count = pos.length / 3, grime = new Float32Array(count), spots: number[] = [], cell = new Int32Array(count).fill(-1), cells: number[][] = [], grid = new Map<number, number[]>(), cellOf = new Map<number, number>();
  for (let i = 0; i < count; i++) {
    if (nor[i * 3 + 1] < 0.74) continue; const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2]; let g = 0;
    for (const p of patches) if (Math.abs(p.y - y) < 2.2) g = Math.max(g, (p.r + wob(x, z) - Math.hypot(p.x - x, p.z - z)) / 0.9);
    g = Math.min(1, g, (nor[i * 3 + 1] - 0.74) / 0.12); if (g <= 0) continue; grime[i] = g; if (g < 0.25) continue;
    const key = spotKey(x, y, z); let c = cellOf.get(key); if (c === undefined) { c = cells.length; cells.push([]); cellOf.set(key, c); grid.set(key, cells[c]); } cells[c].push(i); cell[i] = c; spots.push(i);
  }
  return { pos: Float32Array.from(pos), nor: Float32Array.from(nor), idx: Uint32Array.from(idx), ao: Float32Array.from(ao), carved: Float32Array.from(carved), grime, spots: Uint32Array.from(spots), cell, cells, grid };
}
