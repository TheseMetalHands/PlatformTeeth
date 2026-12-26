// Enemies, hazards and furniture as 3D models. Each view object mirrors one sim entity.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { ACID, Enemy, GUM, Level, ONEWAY, SPIKE, T, TARTAR, enemyPos, isPlug, moverPos, ropeEnd, sourShot } from '../level';
import { BUBBLE_BACK, CRUMBLE_BACK, crumbleHold, SimState, bubbleReady, crumbleSolid, gateOpen } from '../sim';
import { figurine } from './hero3';
import { Extras } from './extras';
import { NOISE, noise, biscuit, candyGlass, cotton, dress, eyeGlow, film, gloss, gold, ink, slime, sugar, tartarRock, wood, chewed, hardRock } from './materials';

export const ball = new THREE.SphereGeometry(1, 28, 20), U = 1 / T;
type V3 = [number, number, number];
export const mesh = (g: THREE.BufferGeometry, m: THREE.Material, p: V3 = [0, 0, 0], s: V3 | number = 1, shadow = true) => { const o = new THREE.Mesh(g, m); o.position.set(...p); if (typeof s === 'number') o.scale.setScalar(s); else o.scale.set(...s); o.castShadow = shadow; o.receiveShadow = shadow; return o; };
export const h1 = (n: number) => { const s = Math.sin(n * 91.7 + 4.1) * 43758.5; return s - Math.floor(s); };

/** Shared materials for one level. */
export function kit() {
  return { ink: ink(), white: gloss(0xffffff, 0.25), wood: wood(), biscuit: biscuit(), cotton: cotton(), tartar: tartarRock(), gum: chewed(), rock: hardRock(), gold: gold(), teal: gloss(0x12b5aa), coral: gloss(0xff5a55), blue: gloss(0x2aa9e8), pinkGlass: candyGlass(0xff6fae), floss: gloss(0xe9fffb, 0.35, { emissive: 0x9fe8de, emissiveIntensity: 0.18 }),
    glass: new THREE.MeshPhysicalMaterial({ color: 0xdff6ff, roughness: 0.05, clearcoat: 1, transparent: true, opacity: 0.32, side: THREE.DoubleSide }), water: gloss(0x35b8ea, 0.1, { transparent: true, opacity: 0.8, emissive: 0x0a4a70, emissiveIntensity: 0.4 }), grey: gloss(0x9a8a94, 0.6) };
}
export type Kit = ReturnType<typeof kit>;

export function eyes(k: Kit, gap: number, r: number, lid?: THREE.Material) {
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

class Foe {
  root = new THREE.Group(); private turn = new THREE.Group(); private bits: Record<string, THREE.Object3D> = {}; private yaw = 0; shot?: THREE.Mesh;
  constructor(public e: Enemy, k: Kit, i: number) {
    const r = this.root, b = this.turn; r.add(b);
    if (e.kind === 'gunk') {
      const m = slime(0x9aa51f), body = mesh(lumpy(0.47, i * 1.7, 0.05), m, [0, 0.4, 0], [1.05, 0.95, 0.9]); b.add(body);
      for (let j = 0; j < 9; j++) { const a = j / 9 * 6.28; b.add(mesh(ball, m, [Math.cos(a) * 0.42, 0.07, Math.sin(a) * 0.36], [0.16 + h1(j + i) * 0.06, 0.09, 0.15])); }
      b.add(mesh(ball, m, [0.05, 0.86, 0], [0.13, 0.17, 0.13]), mesh(ball, m, [-0.24, 0.74, 0.05], 0.12)); const ey = eyes(k, 0.16, 0.135, m); ey.position.set(0, 0.55, 0.36); b.add(ey);
      b.add(mesh(ball, k.ink, [0, 0.29, 0.4], [0.2, 0.07, 0.06], false)); for (const x of [-0.11, 0, 0.11]) { const tt = mesh(new THREE.ConeGeometry(0.036, 0.085, 8), k.white, [x, 0.31, 0.445]); tt.rotation.x = Math.PI; b.add(tt); }
    } else if (e.kind === 'bug') {
      const m = sugar(0xff86c2); b.add(mesh(new RoundedBoxGeometry(0.68, 0.66, 0.6, 5, 0.12), m)); const ey = eyes(k, 0.15, 0.125, m); ey.position.set(0, 0.05, 0.31); b.add(ey);
      b.add(mesh(new THREE.TorusGeometry(0.07, 0.016, 8, 16, Math.PI), k.ink, [0, -0.18, 0.31], 1, false)); const wing = film(0xffffff); wing.side = THREE.DoubleSide;
      for (const s of [-1, 1]) { const w = new THREE.Group(); w.position.set(s * 0.26, 0.24, -0.12); const f = mesh(ball, wing, [s * 0.33, 0.1, 0], [0.36, 0.19, 0.025], false); f.rotation.z = s * 0.3; w.add(f); b.add(w); this.bits[`w${s}`] = w;
        const an = mesh(new THREE.CapsuleGeometry(0.018, 0.22, 4, 8), k.ink, [s * 0.14, 0.43, 0]); an.rotation.z = -s * 0.5; b.add(an, mesh(ball, k.coral, [s * 0.205, 0.55, 0], 0.045)); for (const z of [-0.12, 0.12]) b.add(mesh(new THREE.CapsuleGeometry(0.02, 0.1, 4, 8), k.ink, [s * 0.18, -0.4, z])); }
    } else if (e.kind === 'crust') {
      b.add(mesh(lumpy(0.44, i + 2, 0.04, 6), k.tartar, [0, 0.36, 0], [1.15, 0.85, 1])); const cone = new THREE.ConeGeometry(0.13, 0.42, 7);
      // Spikes ring its sides only. The soft pink cap says where to hit it.
      for (let j = 0; j < 12; j++) { const low = j % 2, a = j / 12 * 6.283 + 0.26, el = low ? -0.12 : 0.2, d = new THREE.Vector3(Math.cos(a) * Math.cos(el), Math.sin(el), Math.sin(a) * Math.cos(el)); if (d.z > 0.75) continue; const c = mesh(cone, k.tartar, [d.x * 0.52, 0.32 + d.y * 0.4, d.z * 0.44], low ? 0.8 : 1); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d); b.add(c); }
      const soft = sugar(0xff7fb0), cap = new THREE.Group(); cap.position.y = 0.6; cap.add(mesh(ball, soft, [0, 0, 0], [0.38, 0.2, 0.34])); for (let j = 0; j < 10; j++) { const a = j / 10 * 6.283; cap.add(mesh(ball, soft, [Math.cos(a) * 0.33, -0.03, Math.sin(a) * 0.3], [0.1, 0.08, 0.1])); } b.add(cap); this.bits.cap = cap;
      b.add(mesh(ball, k.ink, [0, 0.3, 0.37], [0.3, 0.13, 0.1], false)); for (const s of [-1, 1]) { const g = mesh(ball, eyeGlow(0xffb428), [s * 0.13, 0.31, 0.46], [0.062, 0.05, 0.03], false); g.rotation.z = -s * 0.4; b.add(g); }
      for (const s of [-1, 1]) for (const z of [-0.15, 0.2]) b.add(mesh(ball, k.tartar, [s * 0.3, 0.05, z], [0.12, 0.08, 0.13]));
    } else {
      const skin = dress(gloss(0xffd11f, 0.38), { color: 'diffuseColor.rgb*=.86+.22*fbm(vOp*3.);', bump: 'vn(vOp*17.)*.03', glow: 'totalEmissiveRadiance+=diffuseColor.rgb*(.08+.3*pow(1.-ndv,2.));' }), h = new THREE.Group(); h.position.y = 0.52;
      h.add(mesh(ball, skin, [0, 0, 0], [0.45, 0.4, 0.42]), mesh(ball, skin, [-0.42, 0.06, 0], [0.12, 0.09, 0.09])); const ey = eyes(k, 0.14, 0.115, skin); ey.position.set(0, 0.13, 0.35); h.add(ey);
      const lip = mesh(new THREE.TorusGeometry(0.1, 0.035, 10, 20), k.coral, [0.12, -0.1, 0.39]); lip.rotation.y = 0.3; h.add(lip, mesh(ball, k.ink, [0.12, -0.1, 0.385], [0.09, 0.09, 0.03], false)); b.add(h); this.bits.head = h;
      const leaf = gloss(0x2f9d4c, 0.4); for (let j = 0; j < 6; j++) { const a = j / 6 * 6.28, l = mesh(ball, leaf, [Math.cos(a) * 0.3, 0.09, Math.sin(a) * 0.28], [0.26, 0.05, 0.13]); l.rotation.set(0, -a, 0.35); b.add(l); }
      this.shot = mesh(new THREE.IcosahedronGeometry(0.24, 0), sugar(0xc6ee2b)); this.shot.visible = false;
    }
  }
  update(t: number, dead: boolean, dt: number) {
    const e = this.e, q = enemyPos(e, t); this.root.visible = !dead; if (this.shot) this.shot.visible = false; if (dead) return;
    this.root.position.set(q.x * U, -q.y * U, 0); this.yaw += (q.dir * 0.7 - this.yaw) * Math.min(1, dt * 9 + 0.001); this.turn.rotation.y = this.yaw;
    if (e.kind === 'gunk') { const w = Math.sin(t * 9) * 0.07; this.turn.scale.set(1 + w, 1 - w, 1 + w); }
    if (e.kind === 'bug') { this.turn.rotation.z = Math.sin(t * 5) * 0.08; for (const s of [-1, 1]) this.bits[`w${s}`].rotation.z = s * Math.sin(t * 50) * 0.55; }
    if (e.kind === 'crust') { this.turn.rotation.z = Math.sin(t * 7) * 0.05; const w = Math.sin(t * 4) * 0.06; this.bits.cap.scale.set(1 - w, 1 + w * 2, 1 - w); }
    if (e.kind === 'sour') {
      const k = ((t / e.period + e.phase) % 1) * e.period, puff = k > e.period - 0.4 ? (k - e.period + 0.4) / 0.4 : k < 0.15 ? 1 - k / 0.15 : 0; this.bits.head.scale.set(1 + puff * 0.18, 1 - puff * 0.12, 1 + puff * 0.18); this.bits.head.rotation.z = q.dir * puff * 0.25;
      const s = sourShot(e, t); if (s) { this.shot!.visible = true; this.shot!.position.set(s.x * U, -s.y * U, 0); this.shot!.rotation.set(t * 5, t * 7, 0); }
    }
  }
}

/** Fizzing soda: a rising flood or a still pool. */
export class SodaPool {
  root = new THREE.Group(); private u = { value: 0 }; private foam: THREE.InstancedMesh; private fizz: THREE.InstancedMesh; private m = new THREE.Matrix4();
  constructor(private x0: number, private w: number, private depth: number) {
    const g = new THREE.BoxGeometry(w, depth, 3.6, Math.round(w * 3), 1, 6); g.translate(x0 + w / 2, -depth / 2, -0.75);
    const wave = 'if(position.y>-.01){ transformed.y+=sin(position.x*1.5+uT*2.6)*.09+sin(position.x*3.1-uT*3.7+position.z*2.)*.05; }';
    this.root.add(new THREE.Mesh(g, dress(new THREE.MeshPhysicalMaterial({ color: 0x32100a, roughness: 0.08, clearcoat: 1, transparent: true, opacity: 0.92 }), {
      uniforms: { uT: this.u }, vHead: 'uniform float uT;', vert: wave, fHead: 'uniform float uT;', bump: 'fbm(vec3(vWp.xz*1.3+vWp.y,uT*.7))*.16+vn(vec3(vWp.xy*3.4,uT))*.04',
      glow: 'float d=clamp(-vOp.y*.22,0.,1.); totalEmissiveRadiance+=mix(vec3(.17,.040,.012),vec3(.022,.004,.006),d)+vec3(.9,.4,.12)*pow(1.-ndv,3.)*.4; float ca=1.-abs(2.*fbm(vec3(vWp.xy*vec2(.9,.55)+vec2(0.,-uT*.18),uT*.22))-1.); totalEmissiveRadiance+=vec3(.62,.20,.05)*pow(ca,7.)*(1.-d)*.16; totalEmissiveRadiance+=vec3(1.,.55,.22)*smoothstep(.34,0.,-vOp.y)*(.35+.3*vn(vec3(vWp.x*4.,vWp.y*4.-uT*2.,uT)));',
    })));
    const n = Math.round(w * 15); this.foam = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 9), gloss(0xffe6c2, 0.35, { emissive: 0x7a4a20, emissiveIntensity: 0.35 }), n); this.fizz = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshPhysicalMaterial({ color: 0xffd9b0, roughness: 0.1, transparent: true, opacity: 0.6 }), Math.round(w * 4)); this.foam.frustumCulled = this.fizz.frustumCulled = false; this.root.add(this.foam, this.fizz);
  }
  update(y: number, t: number) {
    this.root.position.y = y; this.u.value = t;
    const n = this.foam.count; for (let i = 0; i < n; i++) { const x = this.x0 + (i + 0.5) / n * this.w, r = (0.035 + h1(i) ** 3 * 0.2) * (0.55 + 0.75 * (0.5 + 0.5 * Math.sin(x * 0.9 + h1(i * 3) * 2 + t * 0.35))) * (1 + Math.sin(t * 3 + i) * 0.08), z = -1.9 + h1(i * 3) * 2.9; this.m.makeScale(r, r * 0.8, r).setPosition(x, Math.sin(x * 1.5 + t * 2.6) * 0.09 + 0.03, z); this.foam.setMatrixAt(i, this.m); } this.foam.instanceMatrix.needsUpdate = true;
    const d = Math.min(this.depth, 13) - 0.6; for (let i = 0; i < this.fizz.count; i++) { const r = 0.025 + h1(i * 7) * 0.06, k = (t * (0.6 + h1(i * 5) * 1.2) + h1(i) * d) % d; this.m.makeScale(r, r, r).setPosition(this.x0 + ((h1(i * 11) * this.w + Math.sin(t * 2 + i) * 0.08 + this.w) % this.w), -d + k, 1.02); this.fizz.setMatrixAt(i, this.m); } this.fizz.instanceMatrix.needsUpdate = true;
  }
}

function brushHead(k: Kit, w: number) {
  const g = new THREE.Group(), tuft = new THREE.Group(); g.add(mesh(new RoundedBoxGeometry(w + 0.3, 0.26, 1.3, 5, 0.12), k.coral, [w / 2, -0.02, 0]));
  const n = Math.round(w * 9), im = [new THREE.InstancedMesh(new THREE.CylinderGeometry(0.05, 0.058, 0.52, 8), k.blue, n * 7), new THREE.InstancedMesh(new THREE.CylinderGeometry(0.05, 0.058, 0.52, 8), k.white, n * 7)], c = [0, 0], m = new THREE.Matrix4();
  for (let i = 0; i < n; i++) for (let j = 0; j < 7; j++) { const q = (Math.floor(i / 2) % 3 === 1) ? 1 : 0; m.makeRotationZ((h1(i * 7 + j) - 0.5) * 0.12).setPosition((i + 0.5) / n * w, 0.26, -0.5 + j * 0.165); im[q].setMatrixAt(c[q]++, m); }
  im.forEach((o, i) => { o.count = c[i]; o.castShadow = o.receiveShadow = true; tuft.add(o); }); g.add(tuft); return { g, tuft };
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
/** A dentist's gold crown: a hollow molar cap in polished gold. */
export function goldCrown(k: Kit) {
  const g = new THREE.Group(), n = 72, m = 26, geo = new THREE.CylinderGeometry(1, 1, 1, n, m), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i), a = Math.atan2(p.getZ(i), p.getX(i)), q = Math.hypot(p.getX(i), p.getZ(i)), top = y > 0.499, lobe = 0.36 + 0.035 * Math.cos(a * 4), waist = 1 - 0.16 * Math.max(0, 0.1 - y) ** 1.2 * 2, cusp = top ? 0.1 * Math.cos(a * 4) * q * q - 0.09 * (1 - q) : 0; p.setXYZ(i, Math.cos(a) * q * lobe * waist * (top && q > 0.9 ? 0.93 : 1), y * 0.56 + cusp + (y < -0.49 ? 0.05 * Math.cos(a * 2) : 0), Math.sin(a) * q * lobe * waist * (top && q > 0.9 ? 0.93 : 1)); }
  geo.computeVertexNormals(); g.add(mesh(geo, k.gold)); return g;
}
export function pasteTube(k: Kit) {
  const g = new THREE.Group(), geo = new THREE.CylinderGeometry(0.2, 0.2, 0.52, 28, 8), p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), f = Math.max(0, y + 0.16) / 0.42; p.setZ(i, p.getZ(i) * (1 - f * 0.92)); p.setX(i, p.getX(i) * (1 + f * 0.28)); } geo.computeVertexNormals();
  g.add(mesh(geo, dress(gloss(0xffffff, 0.25), { color: 'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.01,.60,.56),step(abs(vOp.y+.02+vOp.x*.35),.07)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.93,.09,.11),step(abs(vOp.y+.13+vOp.x*.35),.025));', glow: 'totalEmissiveRadiance+=diffuseColor.rgb*.12;' })), mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.14, 20), k.coral, [0, -0.34, 0]), mesh(new RoundedBoxGeometry(0.56, 0.07, 0.07, 3, 0.02), k.teal, [0, 0.27, 0])); return g;
}

function crownPrize(k: Kit, films: THREE.ShaderMaterial[]) { const o = new THREE.Group(), halo = film(0xffc83a); films.push(halo); const c = goldCrown(k); c.scale.setScalar(1.15); o.add(c, mesh(ball, halo, [0, 0, 0], 0.66, false)); return o; }
export class Props3 {
  root = new THREE.Group(); private k = kit(); foes: Foe[]; private films: THREE.ShaderMaterial[] = [];
  private tartar: { g: number; o: THREE.Object3D }[] = []; private movers: THREE.Object3D[] = []; private crumbles: THREE.Object3D[] = []; private bubbles: THREE.Object3D[] = [];
  private brushes: THREE.Object3D[] = []; private ropes: { line: THREE.Mesh; ring: THREE.Object3D }[] = []; private zips: { m: THREE.Mesh; build: (sag: number) => THREE.BufferGeometry; sag: number }[] = []; private picks: THREE.Object3D[] = [];
  private cups: { flag: THREE.Mesh; water: THREE.Mesh }[] = []; private cores: { open: THREE.Object3D; full: THREE.Object3D; light: THREE.PointLight }[] = []; private goal: THREE.Object3D; private cage: THREE.Mesh; private rays: THREE.Mesh; private pools: { p: SodaPool; y: number }[] = []; private extras: Extras; private blobs: THREE.Object3D[] = [];

  constructor(private L: Level) {
    const { root, k } = this, tileAt = (x: number, y: number) => L.tiles[y * L.w + x];
    this.foes = L.enemies.map((e, i) => { const f = new Foe(e, k, i); root.add(f.root); if (f.shot) root.add(f.shot); return f; });
    const rocks = [0, 1, 2].map(i => { const g = new RoundedBoxGeometry(1.06, 1.04, 3.1, 6, 0.2), p = g.attributes.position; for (let j = 0; j < p.count; j++) { const x = p.getX(j), y = p.getY(j), z = p.getZ(j), w = Math.sin(x * 7 + z * 5 + i * 2) * Math.sin(y * 6 + z * 4) * 0.09; p.setXYZ(j, x * (1 + w * 0.6), y > 0.4 ? y + Math.min(0, w) : y * (1 + w), z * (1 + w)); } g.computeVertexNormals(); return g; });
    const wads = [0, 1, 2].map(i => { const g = new THREE.SphereGeometry(0.72, 32, 24), p = g.attributes.position; for (let j = 0; j < p.count; j++) { const x = p.getX(j), y = p.getY(j), z = p.getZ(j), w = 1 + Math.sin(x * 5 + i * 2) * Math.sin(y * 4 + i) * Math.cos(z * 4) * 0.12; p.setXYZ(j, x * w, y * w * 0.94, z * w); } g.computeVertexNormals(); return g; });
    const cone = new THREE.ConeGeometry(0.17, 0.85, 7), spikes: THREE.Matrix4[] = [], q = new THREE.Quaternion();
    for (let y = 0; y < L.h; y++) for (let x = 0; x < L.w; x++) {
      const t = tileAt(x, y);
      if (isPlug(t)) { const o = mesh(t === GUM ? wads[(x * 2 + y) % 3] : rocks[(x + y) % 3], t === TARTAR ? k.tartar : t === GUM ? k.gum : k.rock, [x + 0.5, -y - 0.5, -0.6]); if (t === GUM) o.scale.set(1, 1, 1.5); root.add(o); this.tartar.push({ g: L.breakGroup[y * L.w + x], o }); }
      else if (t === SPIKE) for (let j = 0; j < 9; j++) { const s = 0.7 + h1(x * 9 + j) * 0.45; q.setFromEuler(new THREE.Euler((h1(j + x) - 0.5) * 0.35, 0, (h1(j * 3 + x) - 0.5) * 0.35)); spikes.push(new THREE.Matrix4().compose(new THREE.Vector3(x + (j % 3 + 0.5) / 3, -y - 1 + 0.4 * s, 0.6 - Math.floor(j / 3) * 0.7), q, new THREE.Vector3(1, s, 1))); }
      else if (t === ONEWAY && tileAt(x - 1, y) !== ONEWAY) { let n = 1; while (tileAt(x + n, y) === ONEWAY) n++; root.add(mesh(new RoundedBoxGeometry(n + 0.1, 0.24, 1.7, 6, 0.12), k.wood, [x + n / 2, -y - 0.12, -0.1])); }
      else if (t === ACID && tileAt(x, y - 1) !== ACID && tileAt(x - 1, y) !== ACID) { let n = 1, d = 1; while (tileAt(x + n, y) === ACID) n++; while (tileAt(x, y + d) === ACID) d++; const p = new SodaPool(x, n, d); this.pools.push({ p, y: -y - 0.25 }); root.add(p.root); }
    }
    if (spikes.length) { const im = new THREE.InstancedMesh(cone, k.pinkGlass, spikes.length); spikes.forEach((m, i) => im.setMatrixAt(i, m)); im.castShadow = true; root.add(im); }
    for (const m of L.movers) { const w = m.w * U, o = new THREE.Group(), r = mesh(new THREE.CapsuleGeometry(0.34, w - 0.62, 12, 30), k.cotton, [w / 2, -0.33, 0], [0.97, 1, 1.35]); r.rotation.z = Math.PI / 2; o.add(r); this.movers.push(o); root.add(o); }
    for (const c of L.crumbles) { const w = c.w * U, o = new THREE.Group(); o.add(mesh(new RoundedBoxGeometry(w, 0.3, 1.7, 5, 0.09), k.biscuit, [w / 2, -0.15, 0])); for (let i = 0; i < 6; i++) o.add(mesh(ball, k.biscuit, [w * (0.12 + 0.76 * h1(i + c.x)), -0.02, -0.5 + h1(i * 5) * 1.1], [0.07, 0.035, 0.07])); this.crumbles.push(o); root.add(o); }
    for (const b of L.bubbles) { const m = film(); this.films.push(m); const o = mesh(new THREE.SphereGeometry(b.r * U, 36, 24), m, [b.x * U, -b.y * U, 0], 1, false); this.bubbles.push(o); root.add(o); }
    for (const b of L.brushes) { const { g, tuft } = brushHead(k, b.w * U); g.position.set(b.x * U, -b.y * U + 0.1, 0); this.brushes.push(tuft); root.add(g); }
    const peg = (x: number, y: number) => { const o = new THREE.Group(); o.position.set(x, y, 0); o.add(mesh(ball, k.gold, [0, 0, 0], 0.2), mesh(new THREE.TorusGeometry(0.2, 0.05, 10, 24), k.coral)); root.add(o); };
    for (const z of L.zips) { const a = new THREE.Vector3(z.x1 * U, -z.y1 * U, 0), b = new THREE.Vector3(z.x2 * U, -z.y2 * U, 0); const build = (sag: number) => new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, a.clone().add(b).multiplyScalar(0.5).setZ(0).add(new THREE.Vector3(0, -sag, 0)), b), 48, 0.045, 8); const m = mesh(build(0), k.floss); root.add(m); this.zips.push({ m, build, sag: 0 }); peg(a.x, a.y); peg(b.x, b.y); }
    for (const r of L.ropes) { const line = mesh(new THREE.CylinderGeometry(0.042, 0.042, r.len * U, 8), k.floss), ring = mesh(new THREE.TorusGeometry(0.25, 0.065, 14, 32), k.teal); root.add(line, ring); peg(r.x * U, -r.y * U); this.ropes.push({ line, ring }); }
    const mint = dress(gloss(0xffffff, 0.12), { color: 'float a=atan(vOp.z,vOp.x)+length(vOp.xz)*5.; float w=.12; diffuseColor.rgb=mix(vec3(.98,1.,.99),vec3(.0,.62,.42),smoothstep(-w,w,sin(a*3.)));', glow: 'totalEmissiveRadiance+=diffuseColor.rgb*(.16+.3*pow(1.-ndv,2.));' }), mintG = new THREE.LatheGeometry([[0, -0.075], [0.15, -0.075], [0.205, -0.045], [0.22, 0], [0.205, 0.045], [0.15, 0.075], [0, 0.075]].map(p => new THREE.Vector2(...p as [number, number])), 28);
    for (const p of L.pickups) { let o: THREE.Object3D; if (p.kind === 'mint') { o = new THREE.Group(); const m = mesh(mintG, mint); m.rotation.x = Math.PI / 2 - 0.25; o.add(m); } else if (p.kind === 'life') { o = new THREE.Group(); const f = figurine(), halo = film(0xffd76a); f.scale.setScalar(0.75); f.position.y = -0.42; this.films.push(halo); o.add(f, mesh(ball, halo, [0, 0, 0], 0.68, false)); } else o = p.kind === 'coin' ? fairyCoin3(k) : p.kind === 'crown' ? crownPrize(k, this.films) : pasteTube(k); this.picks.push(o); root.add(o); }
    for (const c of L.checkpoints) {
      const g = new THREE.Group(); g.position.set(c.x * U, -c.y * U, -0.75); const water = mesh(new THREE.CylinderGeometry(0.31, 0.27, 0.4, 28), k.water, [0, 0.24, 0], 1, false);
      const cup = mesh(new THREE.CylinderGeometry(0.36, 0.3, 0.72, 32, 1, true), k.glass, [0, 0.37, 0]); const rim = mesh(new THREE.TorusGeometry(0.36, 0.025, 8, 32), k.white, [0, 0.73, 0]); rim.rotation.x = Math.PI / 2; const pole = mesh(new THREE.CapsuleGeometry(0.045, 1.55, 6, 12), k.gold, [0.08, 0.9, 0]); pole.rotation.z = -0.1;
      const flag = mesh(new THREE.PlaneGeometry(0.85, 0.5, 14, 4), dress(new THREE.MeshPhysicalMaterial({ color: 0x8d7f8a, roughness: 0.6, sheen: 1, side: THREE.DoubleSide }), {}), [0.62, 1.45, 0]); g.add(mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.06, 28), k.white, [0, 0.03, 0]), water, cup, rim, pole, flag); root.add(g); this.cups.push({ flag, water });
    }
    for (const c of L.cores) {
      const g = new THREE.Group(); g.position.set(c.x * U, -c.y * U, 0); const open = new THREE.Group(), full = new THREE.Group(), rot = slime(0x3b1650);
      open.add(mesh(lumpy(0.9, 3, 0.05), rot, [0, 0.05, -0.3], [1.15, 0.5, 1]), mesh(new THREE.TorusGeometry(0.55, 0.2, 18, 40), rot, [0, 0.42, 0], [1.2, 1, 1])); (open.children[1] as THREE.Mesh).rotation.x = -Math.PI / 2 + 0.35; const pit = mesh(ball, k.ink, [0, 0.4, 0.05], [0.6, 0.12, 0.45], false); pit.rotation.x = 0.35; open.add(pit);
      for (const s of [-1, 1]) open.add(mesh(ball, eyeGlow(0xffd23a), [s * 0.2, 0.52, 0.32], [0.09, 0.11, 0.05], false), mesh(ball, k.ink, [s * 0.2 + 0.01, 0.52, 0.365], [0.035, 0.075, 0.025], false));
      for (let j = 0; j < 9; j++) open.add(mesh(ball, rot, [Math.cos(j * 2.1) * (1 + h1(j) * 0.35), 0.03, Math.sin(j * 2.1) * 0.7], [0.2 + h1(j * 3) * 0.12, 0.09, 0.2]));
      const fill = dress(gloss(0xffffff, 0.18, { clearcoat: 1 }), { color: 'float s=fract(atan(vOp.z,vOp.x)/6.2832+vOp.y*.7); float w=fwidth(s)+.01; diffuseColor.rgb=mix(vec3(.97,.98,1.),vec3(.01,.60,.56),smoothstep(.1-w,.1+w,s)*(1.-smoothstep(.3-w,.3+w,s))); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.93,.09,.11),smoothstep(.45-w,.45+w,s)*(1.-smoothstep(.56-w,.56+w,s)));', glow: 'totalEmissiveRadiance+=diffuseColor.rgb*(.15+.4*pow(1.-ndv,2.));' });
      full.add(mesh(ball, fill, [0, 0.02, 0], [1.15, 0.34, 0.95]), mesh(ball, fill, [0, 0.24, 0], [0.72, 0.3, 0.62]), mesh(ball, fill, [0, 0.48, 0], [0.32, 0.26, 0.3])); g.add(open, full); const light = new THREE.PointLight(0xa040ff, 14, 9, 1.8); light.position.set(0, 1.4, 1.6); g.add(light); root.add(g); this.cores.push({ open, full, light });
    }
    for (let i = 0; i < 4; i++) { const o = mesh(lumpy(0.17, i, 0.06, 3), i % 2 ? k.white : k.teal); o.visible = false; this.blobs.push(o); root.add(o); }
    this.extras = new Extras(L, k); root.add(this.extras.root);
    this.goal = goldBrush(k); this.goal.position.set(L.goal.x * U, -L.goal.y * U, 0); root.add(this.goal); const cm = film(0xb57bff); this.films.push(cm); this.cage = mesh(new THREE.SphereGeometry(1.5, 40, 28), cm, [L.goal.x * U, -L.goal.y * U + 1.3, 0], 1, false); root.add(this.cage);
    this.rays = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...noise, uT: { value: 0 } }, vertexShader: 'varying vec2 v; void main(){ v=uv-.5; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec2 v; uniform float uT; ${NOISE} void main(){ float r=length(v)*2., a=atan(v.y,v.x); float k=.5+.5*sin(a*9.+uT*.5); k*=.5+.5*sin(a*5.-uT*.8); float f=(1.-smoothstep(.05,1.,r)); gl_FragColor=vec4(vec3(1.,.74,.28)*(k*f*f*.55+f*f*f*f*.55),1.); }` })); this.rays.position.set(L.goal.x * U, -L.goal.y * U + 1.3, -0.9); root.add(this.rays);
  }

  update(S: SimState, t: number, dt: number, brushHit: number[], camX: number) {
    const { L } = this, near = (x: number) => Math.abs(x - camX) < 24; this.films.forEach(f => { f.uniforms.uT.value = t; }); (this.rays.material as THREE.ShaderMaterial).uniforms.uT.value = t;
    this.foes.forEach((f, i) => f.update(S.t, !!S.killed[i], dt)); for (const x of this.tartar) x.o.visible = !S.broken[x.g];
    L.movers.forEach((m, i) => { const p = moverPos(m, S.t); this.movers[i].position.set(p.x * U, -p.y * U, 0); });
    L.crumbles.forEach((c, i) => { const o = this.crumbles[i], a = S.t - S.crumbles[i], hold = crumbleHold(L), solid = crumbleSolid(S, i, hold); let y = -c.y * U, s = 1; if (!solid) { y -= (a - hold) ** 2 * 20; if (a > CRUMBLE_BACK - 0.35) { y = -c.y * U; s = Math.max(0.01, 1 - (CRUMBLE_BACK - a) / 0.35); } } o.position.set(c.x * U + (a < hold ? Math.sin(t * 70) * 0.045 : 0), y, 0); o.rotation.z = solid || s < 1 ? 0 : (a - hold) * 0.5; o.scale.setScalar(s); });
    L.bubbles.forEach((b, i) => { const o = this.bubbles[i]; o.visible = bubbleReady(S, i); const k = Math.min(1, (S.t - S.bubbles[i] - BUBBLE_BACK) * 5); o.scale.setScalar(Math.max(0.01, k)); o.position.y = -b.y * U + Math.sin(t * 2 + b.x) * 0.08; });
    this.brushes.forEach((o, i) => { const k = Math.max(0, 1 - (t - (brushHit[i] ?? -9)) * 5); o.scale.y = 1 - 0.45 * k; });
    L.zips.forEach((_, i) => { const z = this.zips[i], sag = S.p.zip === i ? 0.45 : 0; if (Math.abs(sag - z.sag) > 0.02) { z.sag += (sag - z.sag) * Math.min(1, dt * 12); z.m.geometry.dispose(); z.m.geometry = z.build(z.sag); } });
    L.ropes.forEach((r, i) => { const e = ropeEnd(r, S.t), o = this.ropes[i]; o.line.position.set((r.x + e.x) / 2 * U, -(r.y + e.y) / 2 * U, 0); o.line.rotation.z = Math.atan2(e.x - r.x, e.y - r.y); o.ring.position.set(e.x * U, -e.y * U - 0.2, 0); o.ring.rotation.y = Math.sin(t * 1.5 + i) * 0.4; });
    L.pickups.forEach((p, i) => { const o = this.picks[i]; o.visible = !S.taken[i] && near(p.x * U); if (!o.visible) return; o.position.set(p.x * U, -p.y * U + Math.sin(t * 3 + p.x * 0.02) * 0.07, 0); o.rotation.y = p.kind === 'mint' ? Math.sin(t * 2 + p.x) * 0.6 : t * (p.kind === 'coin' ? 2.2 : 1.4); });
    this.cups.forEach((c, i) => { const on = S.checkpoint === i, m = c.flag.material as THREE.MeshPhysicalMaterial; m.color.set(on ? 0x0fb8ab : 0x8d7f8a); c.water.visible = on; if (near(L.checkpoints[i].x * U)) { const p = c.flag.geometry.attributes.position; for (let j = 0; j < p.count; j++) { const u = (j % 15) / 14; p.setZ(j, Math.sin(u * 7 - t * (on ? 7 : 2)) * 0.1 * u); p.setY(j, (0.25 - Math.floor(j / 15) * 0.125) * (1 - u * 0.3) - (on ? 0 : u * u * 0.5)); } p.needsUpdate = true; c.flag.geometry.computeVertexNormals(); } });
    this.cores.forEach((c, i) => { const f = !!S.filled[i]; c.open.visible = !f; c.full.visible = f; c.open.scale.set(1 + Math.sin(t * 3) * 0.02, 1 + Math.sin(t * 3 + 1) * 0.04, 1); c.light.color.set(f ? 0x7fffee : 0xa040ff); });
    const open = gateOpen(S); this.cage.visible = !open; this.rays.visible = open; this.goal.position.y = -L.goal.y * U + (open ? 0.12 + Math.sin(t * 2.6) * 0.09 : 0); this.goal.rotation.y = open ? t * 1.1 : 0.4;
    this.blobs.forEach((o, i) => { const b = S.blobs[i]; o.visible = !!b; if (b) { o.position.set(b.x * U, -b.y * U, 0); o.scale.set(1.5, 0.85, 0.85); o.rotation.z = -Math.atan2(b.vy, b.vx); } });
    this.extras.update(S, t, dt, camX);
    for (const p of this.pools) p.p.update(p.y, t);
  }
}
