// The cast and furniture as 3D models: enemies, pickups and brushes. props.ts places them.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { Enemy } from '../level';
import { biscuit, candyGlass, cotton, dress, eyeGlow, film, gloss, gold, ink, slime, sugar, tartarRock, wood } from './materials';

export const ball = new THREE.SphereGeometry(1, 28, 20);
type P3 = [number, number, number];
export const mesh = (g: THREE.BufferGeometry, m: THREE.Material, p: P3 = [0, 0, 0], s: P3 | number = 1, shadow = true) => { const o = new THREE.Mesh(g, m); o.position.set(...p); if (typeof s === 'number') o.scale.setScalar(s); else o.scale.set(...s); o.castShadow = shadow; o.receiveShadow = shadow; return o; };
export const h1 = (n: number) => { const s = Math.sin(n * 91.7 + 4.1) * 43758.5; return s - Math.floor(s); };

/** Shared materials for one level. */
export function kit() {
  return { ink: ink(), white: gloss(0xffffff, 0.25), wood: wood(), biscuit: biscuit(), cotton: cotton(), tartar: tartarRock(), gold: gold(), teal: gloss(0x12b5aa), coral: gloss(0xff5a55), blue: gloss(0x2aa9e8), pinkGlass: candyGlass(0xff6fae), floss: gloss(0xe9fffb, 0.35, { emissive: 0x9fe8de, emissiveIntensity: 0.18 }),
    glass: new THREE.MeshPhysicalMaterial({ color: 0xdff6ff, roughness: 0.05, clearcoat: 1, transparent: true, opacity: 0.32, side: THREE.DoubleSide }), water: gloss(0x35b8ea, 0.1, { transparent: true, opacity: 0.8, emissive: 0x0a4a70, emissiveIntensity: 0.4 }), grey: gloss(0x9a8a94, 0.6) };
}
export type Kit = ReturnType<typeof kit>;

function eyes(k: Kit, gap: number, r: number, lid?: THREE.Material) {
  const g = new THREE.Group();
  for (const s of [-1, 1]) {
    const e = new THREE.Group(); e.position.x = s * gap; e.add(mesh(ball, k.white, [0, 0, 0], r), mesh(ball, k.ink, [0.12 * r, -0.05 * r, r * 0.72], [r * 0.48, r * 0.52, r * 0.36]), mesh(ball, new THREE.MeshBasicMaterial({ color: 0xffffff }), [-0.05 * r, r * 0.2, r * 1.03], r * 0.12, false));
    if (lid) { const l = mesh(new THREE.SphereGeometry(1.12, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.42), lid, [0, 0, 0], r); l.rotation.set(0.35, 0, -s * 0.45); e.add(l); }
    g.add(e);
  }
  return g;
}
export function lumpy(r: number, seed: number, amp: number, detail = 5, spikes = 0) {
  const g = new THREE.IcosahedronGeometry(r, detail), p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = v.clone().normalize(); const w = Math.sin(n.x * 5 + seed) * Math.sin(n.y * 6 + seed * 2) * Math.sin(n.z * 5.5 + seed * 3) + 0.5 * Math.sin(n.x * 11 - n.y * 9 + seed); const s = spikes ? Math.max(0, Math.sin(n.x * 7.3 + seed) * Math.sin(n.y * 7.1 + 1) * Math.cos(n.z * 6.7)) ** 1.5 * spikes : 0; v.multiplyScalar(1 + w * amp + s); p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals(); return g;
}

export class Foe {
  root = new THREE.Group(); private turn = new THREE.Group(); private bits: Record<string, THREE.Object3D> = {}; shot?: THREE.Mesh; /** Set to 1 when something bounces off the soft top. */ dent = 0;
  constructor(public kind: Enemy['kind'], k: Kit, i: number) {
    const r = this.root, b = this.turn; r.add(b);
    if (kind === 'gunk') {
      const m = slime(0x9aa51f), body = mesh(lumpy(0.47, i * 1.7, 0.05), m, [0, 0.4, 0], [1.05, 0.95, 0.9]); b.add(body);
      for (let j = 0; j < 9; j++) { const a = j / 9 * 6.28; b.add(mesh(ball, m, [Math.cos(a) * 0.42, 0.07, Math.sin(a) * 0.36], [0.16 + h1(j + i) * 0.06, 0.09, 0.15])); }
      b.add(mesh(ball, m, [0.05, 0.86, 0], [0.13, 0.17, 0.13]), mesh(ball, m, [-0.24, 0.74, 0.05], 0.12)); const ey = eyes(k, 0.16, 0.135, m); ey.position.set(0, 0.55, 0.36); b.add(ey);
      b.add(mesh(ball, k.ink, [0, 0.29, 0.4], [0.2, 0.07, 0.06], false)); for (const x of [-0.11, 0, 0.11]) { const tt = mesh(new THREE.ConeGeometry(0.036, 0.085, 8), k.white, [x, 0.31, 0.445]); tt.rotation.x = Math.PI; b.add(tt); }
    } else if (kind === 'bug') {
      const m = sugar(0xff86c2); b.add(mesh(new RoundedBoxGeometry(0.68, 0.66, 0.6, 5, 0.12), m)); const ey = eyes(k, 0.15, 0.125, m); ey.position.set(0, 0.05, 0.31); b.add(ey);
      b.add(mesh(new THREE.TorusGeometry(0.07, 0.016, 8, 16, Math.PI), k.ink, [0, -0.18, 0.31], 1, false)); const wing = film(0xffffff); wing.side = THREE.DoubleSide;
      for (const s of [-1, 1]) { const w = new THREE.Group(); w.position.set(s * 0.26, 0.24, -0.12); const f = mesh(ball, wing, [s * 0.33, 0.1, 0], [0.36, 0.19, 0.025], false); f.rotation.z = s * 0.3; w.add(f); b.add(w); this.bits[`w${s}`] = w;
        const an = mesh(new THREE.CapsuleGeometry(0.018, 0.22, 4, 8), k.ink, [s * 0.14, 0.43, 0]); an.rotation.z = -s * 0.5; b.add(an, mesh(ball, k.coral, [s * 0.205, 0.55, 0], 0.045)); for (const z of [-0.12, 0.12]) b.add(mesh(new THREE.CapsuleGeometry(0.02, 0.1, 4, 8), k.ink, [s * 0.18, -0.4, z])); }
    } else if (kind === 'crust') {
      // Armour and spikes all round the sides, and a big soft jelly top that asks to be slammed
      b.add(mesh(lumpy(0.46, i + 2, 0.035, 6), k.tartar, [0, 0.3, 0], [1.2, 0.66, 1.08])); const cone = new THREE.ConeGeometry(0.115, 0.46, 7), N = 11;
      for (let j = 0; j < N; j++) { const a = (j + 0.5) / N * Math.PI * 2 + Math.PI / 2, d = new THREE.Vector3(Math.cos(a), -0.05 + (j % 2) * 0.16, Math.sin(a)).normalize(), c = mesh(cone, k.tartar, [d.x * 0.6, 0.31 + (j % 2) * 0.05, d.z * 0.54], 0.85 + h1(j) * 0.35); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d); b.add(c); }
      const rim = mesh(new THREE.TorusGeometry(0.4, 0.085, 12, 36), k.tartar, [0, 0.5, 0], [1.06, 0.98, 1]); rim.rotation.x = Math.PI / 2; const soft = new THREE.Group(), jelly = dress(gloss(0xff4f93, 0.08, { clearcoat: 1 }), { color: 'float r=length(vOp.xz); float w=fwidth(r)+.004; float ring=smoothstep(.30-w,.30+w,r)*(1.-smoothstep(.52-w,.52+w,r)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.86,.90),max(ring,1.-smoothstep(.13-w,.13+w,r))*step(0.,vOp.y));', glow: 'totalEmissiveRadiance+=diffuseColor.rgb*(.22+.5*pow(1.-ndv,2.));' });
      soft.position.y = 0.5; soft.add(mesh(ball, jelly, [0, 0, 0], [0.38, 0.33, 0.36])); b.add(rim, soft); this.bits.soft = soft;
      b.add(mesh(ball, k.ink, [0, 0.27, 0.42], [0.3, 0.12, 0.1], false)); for (const s of [-1, 1]) { const g = mesh(ball, eyeGlow(0xffb428), [s * 0.13, 0.28, 0.51], [0.062, 0.05, 0.03], false); g.rotation.z = -s * 0.4; b.add(g); }
      for (const s of [-1, 1]) for (const z of [-0.15, 0.2]) b.add(mesh(ball, k.tartar, [s * 0.3, 0.05, z], [0.12, 0.08, 0.13]));
    } else if (kind === 'bean') {
      const m = dress(gloss(0x4a2410, 0.3), { color: 'diffuseColor.rgb*=mix(vec3(.55,.5,.5),vec3(1.5,1.35,1.1),fbm(vOp*3.)); float s=vOp.x+sin(vOp.y*3.2)*.10; diffuseColor.rgb*=mix(.22,1.,smoothstep(.03,.12,abs(s)+step(0.,-vOp.z)*0.));', bump: '-(1.-smoothstep(0.,.16,abs(vOp.x+sin(vOp.y*3.2)*.10)))*.09', glow: 'totalEmissiveRadiance+=diffuseColor.rgb*(.2+.6*pow(1.-ndv,2.));' });
      const roll = new THREE.Group(); roll.position.y = 0.46; roll.add(mesh(ball, m, [0, 0, 0], [0.42, 0.46, 0.46])); b.add(roll); this.bits.roll = roll; const face = new THREE.Group(); face.position.set(0, 0.5, 0); const ey = eyes(k, 0.17, 0.13, m); ey.position.set(0, 0.12, 0.4); face.add(ey, mesh(ball, k.ink, [0, -0.13, 0.43], [0.13, 0.045, 0.05], false)); b.add(face); this.bits.face = face;
      for (const s of [-1, 1]) { const f = mesh(ball, k.ink, [s * 0.2, 0.05, 0.05], [0.13, 0.08, 0.19]); b.add(f); this.bits[`f${s}`] = f; }
    } else {
      const skin = dress(gloss(0xffd11f, 0.38), { color: 'diffuseColor.rgb*=.86+.22*fbm(vOp*3.);', bump: 'vn(vOp*17.)*.03', glow: 'totalEmissiveRadiance+=diffuseColor.rgb*(.08+.3*pow(1.-ndv,2.));' }), h = new THREE.Group(); h.position.y = 0.52;
      h.add(mesh(ball, skin, [0, 0, 0], [0.45, 0.4, 0.42]), mesh(ball, skin, [-0.42, 0.06, 0], [0.12, 0.09, 0.09])); const ey = eyes(k, 0.14, 0.115, skin); ey.position.set(0, 0.13, 0.35); h.add(ey);
      const lip = mesh(new THREE.TorusGeometry(0.1, 0.035, 10, 20), k.coral, [0.12, -0.1, 0.39]); lip.rotation.y = 0.3; h.add(lip, mesh(ball, k.ink, [0.12, -0.1, 0.385], [0.09, 0.09, 0.03], false)); b.add(h); this.bits.head = h;
      const leaf = gloss(0x2f9d4c, 0.4); for (let j = 0; j < 6; j++) { const a = j / 6 * 6.28, l = mesh(ball, leaf, [Math.cos(a) * 0.3, 0.09, Math.sin(a) * 0.28], [0.26, 0.05, 0.13]); l.rotation.set(0, -a, 0.35); b.add(l); }
      this.shot = mesh(new THREE.IcosahedronGeometry(0.24, 0), sugar(0xc6ee2b)); this.shot.visible = false;
    }
  }
  /** `yaw` faces the way it walks; `mode` is a bean's mood. */
  update(t: number, q: { x: number; y: number; z: number }, yaw: number, dt: number, mode = 0, puff = 0) {
    this.root.position.set(q.x, q.y, q.z); const d = Math.atan2(Math.sin(yaw - this.turn.rotation.y), Math.cos(yaw - this.turn.rotation.y)); this.turn.rotation.y += d * Math.min(1, dt * 9 + 0.001); const { kind, turn, bits } = this;
    if (kind === 'gunk') { const w = Math.sin(t * 9) * 0.07; turn.scale.set(1 + w, 1 - w, 1 + w); }
    if (kind === 'bug') { turn.rotation.z = Math.sin(t * 5) * 0.08; for (const s of [-1, 1]) bits[`w${s}`].rotation.z = s * Math.sin(t * 50) * 0.55; }
    if (kind === 'crust') { turn.rotation.z = Math.sin(t * 7) * 0.05; this.dent = Math.max(0, this.dent - dt * 2.4); const w = Math.sin(t * 7 + 1) * 0.05 + Math.sin(this.dent * 22) * this.dent * 0.35 + this.dent * 0.3; bits.soft.scale.set(1 + w * 0.6, 1 - w, 1 + w * 0.6); }
    if (kind === 'sour') bits.head.scale.set(1 + puff * 0.18, 1 - puff * 0.12, 1 + puff * 0.18);
    if (kind === 'bean') {
      const rolling = mode === 2; bits.roll.rotation.x = rolling ? bits.roll.rotation.x + dt * 24 : 0; bits.face.visible = !rolling; for (const s of [-1, 1]) { bits[`f${s}`].visible = !rolling; bits[`f${s}`].position.z = 0.05 + Math.sin(t * (mode === 1 ? 40 : 10) + s) * 0.12; }
      turn.rotation.z = mode === 3 ? Math.sin(t * 9) * 0.22 : mode === 1 ? Math.sin(t * 60) * 0.05 : 0; turn.position.y = mode === 1 ? Math.abs(Math.sin(t * 18)) * 0.08 : 0;
    }
  }
}

export function fairyCoin3(k: Kit) {
  const g = new THREE.Group(), d = mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.1, 40), k.gold); d.rotation.x = Math.PI / 2; g.add(d, mesh(new THREE.TorusGeometry(0.42, 0.055, 12, 44), k.gold));
  const s = new THREE.Shape(); s.moveTo(-0.17, 0.1); s.bezierCurveTo(-0.18, 0.26, -0.05, 0.22, 0, 0.17); s.bezierCurveTo(0.05, 0.22, 0.18, 0.26, 0.17, 0.1); s.bezierCurveTo(0.17, -0.02, 0.13, -0.22, 0.08, -0.22); s.bezierCurveTo(0.03, -0.22, 0.05, -0.05, 0, -0.05); s.bezierCurveTo(-0.05, -0.05, -0.03, -0.22, -0.08, -0.22); s.bezierCurveTo(-0.13, -0.22, -0.17, -0.02, -0.17, 0.1);
  const e = mesh(new THREE.ExtrudeGeometry(s, { depth: 0.13, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 3 }), k.white); e.position.z = -0.065; g.add(e); return g;
}
export function goldBrush(k: Kit) {
  const g = new THREE.Group(); g.add(mesh(new THREE.CapsuleGeometry(0.13, 1.75, 10, 24), k.gold, [0, 1.05, 0], [1, 1, 0.8]), mesh(new RoundedBoxGeometry(0.2, 0.86, 0.36, 5, 0.09), k.gold, [0.08, 1.72, 0]));
  const im = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.045, 0.05, 0.3, 8), k.white, 8 * 3), m = new THREE.Matrix4(); let c = 0; for (let i = 0; i < 8; i++) for (let j = 0; j < 3; j++) { m.makeRotationZ(Math.PI / 2).setPosition(0.3, 1.37 + i * 0.1, -0.11 + j * 0.11); im.setMatrixAt(c++, m); } im.castShadow = true; g.add(im); return g;
}
export function pasteTube(k: Kit) {
  const g = new THREE.Group(), geo = new THREE.CylinderGeometry(0.2, 0.2, 0.52, 28, 8), p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), f = Math.max(0, y + 0.16) / 0.42; p.setZ(i, p.getZ(i) * (1 - f * 0.92)); p.setX(i, p.getX(i) * (1 + f * 0.28)); } geo.computeVertexNormals();
  g.add(mesh(geo, dress(gloss(0xffffff, 0.25), { color: 'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.01,.60,.56),step(abs(vOp.y+.02+vOp.x*.35),.07)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.93,.09,.11),step(abs(vOp.y+.13+vOp.x*.35),.025));', glow: 'totalEmissiveRadiance+=diffuseColor.rgb*.12;' })), mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.14, 20), k.coral, [0, -0.34, 0]), mesh(new RoundedBoxGeometry(0.56, 0.07, 0.07, 3, 0.02), k.teal, [0, 0.27, 0])); return g;
}

