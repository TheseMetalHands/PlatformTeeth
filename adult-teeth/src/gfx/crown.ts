// The golden crown: a prize in the levels, and a hat for Squirt once every one is found.
import * as THREE from 'three';
import { gloss, gold } from './materials';

export function crownModel() {
  const g = new THREE.Group(), m = gold(), N = 5, seg = 60, pos: number[] = [], idx: number[] = [], add = (o: THREE.Mesh, x: number, y: number, z: number) => { o.position.set(x, y, z); o.castShadow = true; g.add(o); return o; };
  // A band whose top edge rises into five points, inside and out
  for (let i = 0; i <= seg; i++) { const a = i / seg * Math.PI * 2, u = Math.abs((i / seg * N) % 1 - 0.5) * 2, top = 0.16 + u ** 1.5 * 0.42; for (const [r, y] of [[0.4, -0.2], [0.44 + top * 0.12, top], [0.385 + top * 0.12, top], [0.34, -0.2]]) pos.push(Math.cos(a) * r, y, Math.sin(a) * r); if (i < seg) for (let j = 0; j < 4; j++) { const p = i * 4 + j, q = i * 4 + (j + 1) % 4; idx.push(p, q, p + 4, q, q + 4, p + 4); } }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals(); const band = m.clone(); band.side = THREE.DoubleSide; add(new THREE.Mesh(geo, band), 0, 0, 0);
  add(new THREE.Mesh(new THREE.TorusGeometry(0.405, 0.045, 10, 48), m), 0, -0.18, 0).rotation.x = Math.PI / 2;
  for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2, b = a + Math.PI / N; add(new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 12), m), Math.cos(a) * 0.49, 0.62, Math.sin(a) * 0.49); const j = add(new THREE.Mesh(new THREE.OctahedronGeometry(0.075, 1), gloss(i % 2 ? 0x18c7b6 : 0xe5203a, 0.05, { emissive: i % 2 ? 0x0a6f66 : 0x7a0a18 })), Math.cos(b) * 0.42, -0.02, Math.sin(b) * 0.42); j.scale.set(1, 1.2, 1); }
  return g;
}
