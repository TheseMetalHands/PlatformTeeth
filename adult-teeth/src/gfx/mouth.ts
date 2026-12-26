// A grown-up's mouth: thirty-two teeth set in gums, with lips, stubble, tongue and palate.
// It is the map and title screen; photographed from inside, it is the backdrop of every level.
import * as THREE from 'three';
import type { Look } from '../level';
import { dress, flesh, gold, toothEnamel } from './materials';

export type Kind = 'incisor' | 'canine' | 'premolar' | 'molar';
export const KINDS: Kind[] = ['molar', 'molar', 'molar', 'premolar', 'premolar', 'canine', 'incisor', 'incisor', 'incisor', 'incisor', 'canine', 'premolar', 'premolar', 'molar', 'molar', 'molar'];
/** Wisdom teeth are small and the middle pair of front teeth are broad. */
const BROAD = [0.88, 0.96, 1.04, 1, 1, 1, 0.86, 1.12, 1.12, 0.86, 1, 1, 1, 1.04, 0.96, 0.88];
const lerp = (a: number, b: number, t: number) => a + (b - a) * t, ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

const cache = new Map<Kind, THREE.BufferGeometry>();
/** Crown about one unit tall. +Y is the biting surface, +Z faces the lips. */
export function toothGeo(kind: Kind) {
  const old = cache.get(kind); if (old) return old;
  const flat = kind === 'molar' || kind === 'premolar', NU = 72, SIDE = 30, TOP = flat ? 26 : 12, pos: number[] = [], idx: number[] = [];
  const P = { incisor: { w: 0.40, d: 0.30, w1: 0.47, d1: 0.10, e: 2.7 }, canine: { w: 0.38, d: 0.33, w1: 0.15, d1: 0.10, e: 2.2 }, premolar: { w: 0.42, d: 0.46, w1: 0.38, d1: 0.42, e: 2.5 }, molar: { w: 0.56, d: 0.50, w1: 0.54, d1: 0.46, e: 3.1 } }[kind];
  const cusp = (x: number, z: number) => {
    if (kind === 'molar') { let h = 0; for (const [cx, cz] of [[-0.27, 0.23], [0.27, 0.23], [-0.27, -0.23], [0.27, -0.23]]) h = Math.max(h, Math.exp(-((x - cx) ** 2 + (z - cz) ** 2) / 0.034)); const groove = Math.exp(-((x + Math.sin(z * 9) * 0.03) ** 2) / 0.0016) * 0.075 + Math.exp(-((z + Math.sin(x * 8) * 0.035) ** 2) / 0.0016) * 0.085; return h * 0.17 - groove - 0.07; }
    if (kind === 'premolar') return 0.24 * Math.max(Math.exp(-(x * x + (z - 0.2) ** 2) / 0.03), 0.85 * Math.exp(-(x * x + (z + 0.2) ** 2) / 0.03)) - Math.exp(-((z + Math.cos(x * 7) * 0.02) ** 2) / 0.0016) * 0.07 - 0.06;
    return kind === 'incisor' ? Math.cos(x * 20) * 0.013 - x * x * 0.22 : 0;
  };
  const ring = (s: number, k: number): [number, number, number, number] => {      // s: height 0..1, k: inset 1..0
    const belly = Math.sin(Math.min(1, s * 1.15) * Math.PI) * (flat ? 0.085 : 0.05), up = Math.max(0, s), t = kind === 'canine' ? up ** 2.1 : up ** 1.25;
    return [lerp(P.w, P.w1, t) + belly, lerp(P.d, P.d1, t) + belly * 0.9, s, k];
  };
  const rows: [number, number, number, number][] = []; for (let j = 0; j <= SIDE; j++) rows.push(ring(j / SIDE * 0.94 - 0.18 * (1 - j / SIDE), 1));
  for (let j = 1; j <= TOP; j++) { const k = Math.cos(j / TOP * Math.PI / 2); rows.push([...ring(1, 1).slice(0, 2), 0.94 + 0.06 * Math.sin(j / TOP * Math.PI / 2), j === TOP ? 0 : flat ? (1 - j / TOP) * 0.98 + 0.02 * k : k] as [number, number, number, number]); }
  rows.forEach(([w, d, s, k], j) => {
    for (let i = 0; i < NU; i++) {
      const a = i / NU * Math.PI * 2, c = Math.cos(a), n = Math.sin(a), q = (Math.abs(c) ** P.e + Math.abs(n) ** P.e) ** (-1 / P.e); let x = c * q * w * k, z = n * q * d * k, y = s;
      if (!flat) { z += -0.16 * s * s + 0.07 * ss(0, 1, -n) * Math.sin(Math.min(1, s) * Math.PI); if (n > 0) z *= 1 - 0.04 * ss(0, 0.6, n) * Math.cos(x * 16) * Math.sin(Math.min(1, s) * Math.PI); }
      if (kind === 'canine') { y += s > 0.55 ? -Math.abs(x) * 0.62 * ss(0.55, 1, s) + 0.13 * ss(0.7, 1, s) : 0; }
      const top = ss(0.72, 1, s); y += cusp(x, z) * top; pos.push(x, y, z);
      if (j < rows.length - 1) { const m = (i + 1) % NU, p = j * NU; idx.push(p + i, p + i + NU, p + m, p + m, p + i + NU, p + m + NU); }
    }
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); cache.set(kind, g); return g;
}

export interface Tooth { mesh: THREE.Mesh; holder: THREE.Group; kind: Kind; upper: boolean; grime: { value: number }; dim: { value: number }; lit: { value: number }; }
const WIDTH: Record<Kind, number> = { incisor: 1.0, canine: 0.96, premolar: 0.98, molar: 1.3 };

/** One arch of sixteen teeth in its gum. Built biting-side up; the upper arch is this flipped. */
function arch(A: number, B: number, size: number) {
  const g = new THREE.Group(), teeth: Tooth[] = [], at = (a: number) => { const past = Math.abs(a) - Math.PI / 2; return past > 0 ? new THREE.Vector3(Math.sign(a) * A, 0, -past * B) : new THREE.Vector3(Math.sin(a) * A, 0, Math.cos(a) * B); }, out = (a: number) => new THREE.Vector3(Math.sin(a) / A, 0, Math.max(0, Math.cos(a)) / B).normalize();
  // Space teeth by arc length
  const N = 600, span = 2.1, L: number[] = [0]; for (let i = 1; i <= N; i++) L.push(L[i - 1] + at(-span + 2 * span * i / N).distanceTo(at(-span + 2 * span * (i - 1) / N)));
  const angle = (s: number) => { let i = L.findIndex(v => v >= s); if (i < 1) i = 1; return -span + 2 * span * (i - (L[i] - s) / (L[i] - L[i - 1])) / N; };
  const total = KINDS.reduce((n, k, i) => n + WIDTH[k] * BROAD[i] * size, 0); let s = L[N] / 2 - total / 2; const centres: number[] = [], edges: number[] = [s];
  for (const [i, kind] of KINDS.entries()) {
    const w = WIDTH[kind] * BROAD[i] * size, a = angle(s + w / 2); centres.push(s + w / 2); s += w; edges.push(s); const holder = new THREE.Group(), p = at(a), n = out(a);
    const u = { grime: { value: 0 }, dim: { value: 0 }, lit: { value: 0 } }, mesh = new THREE.Mesh(toothGeo(kind), toothEnamel(u)); mesh.castShadow = mesh.receiveShadow = true; mesh.scale.set(size * BROAD[i], size * (kind === 'molar' ? 0.86 : kind === 'premolar' ? 0.95 : 1.12), size); holder.position.copy(p); holder.rotation.y = Math.atan2(n.x, n.z); holder.add(mesh); g.add(holder); teeth.push({ mesh, holder, kind, upper: false, ...u });
  }
  // Gum: a fat tube along the arch that rises to a point between teeth
  const NS = 420, NR = 30, pos: number[] = [], idx: number[] = [], s0 = edges[0] - 1.1 * size, s1 = edges[KINDS.length] + 1.1 * size;
  for (let i = 0; i <= NS; i++) {
    const q = lerp(s0, s1, i / NS), a = angle(Math.min(L[N], Math.max(0, q))), c = at(a), n = out(a); let e = 9; edges.forEach(v => { e = Math.min(e, Math.abs(v - q)); }); const papilla = Math.exp(-((e / (0.17 * size)) ** 2)), over = ss(s0, s0 + 0.8 * size, q) * (1 - ss(s1 - 0.8 * size, s1, q));
    for (let j = 0; j <= NR; j++) { const b = j / NR * Math.PI * 1.7 - Math.PI * 0.35, side = Math.cos(b), up = Math.sin(b), rw = (0.72 - 0.12 * papilla) * size * (0.06 + 0.94 * Math.sqrt(over)), x = side * rw; let y = up > 0 ? up ** 0.55 * (0.12 + 0.26 * papilla) * size * over : up * 1.7 * size * Math.sqrt(over + 0.01); if (up > 0.9) y -= 0.0; pos.push(c.x + n.x * x, y, c.z + n.z * x); if (i < NS && j < NR) { const p = i * (NR + 1) + j; idx.push(p, p + NR + 1, p + 1, p + 1, p + NR + 1, p + NR + 2); } }
  }
  const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); gg.setIndex(idx); gg.computeVertexNormals();
  const gm = flesh(0xdd6f74, { bump: 'fbm(vWp*2.4)*.05+vn(vWp*22.)*.004' }); gm.side = THREE.DoubleSide; const gum = new THREE.Mesh(gg, gm); gum.castShadow = gum.receiveShadow = true; g.add(gum); return { g, teeth };
}

/** Tilts one arch about the jaw hinge. */
function jaw(open: number, upper: boolean, A: number, B: number, size: number, gap: number) {
  const { g, teeth } = arch(A, B, size), tilt = new THREE.Group(); teeth.forEach(t => { t.upper = upper; });
  if (upper) { g.rotation.z = Math.PI; teeth.reverse(); }          // spin over, keeping lips-side forward
  tilt.add(g); tilt.rotation.x = upper ? -open : open; tilt.position.y = upper ? gap : -gap; return { tilt, teeth };
}
function tongue() {
  const g = new THREE.SphereGeometry(1, 80, 60), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); p.setY(i, y - (y > 0 ? Math.exp(-(x * x) / 0.012) * 0.16 * ss(-0.9, 0.2, z) * (1 - ss(0.75, 1, z)) : 0) + (y > 0 ? 0.12 * (1 - x * x) : 0)); } g.computeVertexNormals();
  const m = new THREE.Mesh(g, flesh(0xdc6a72, { rough: 0.5, bump: 'vn(vWp*19.)*.03+vn(vWp*11.)*.03+fbm(vWp*1.8)*.08' })); m.castShadow = m.receiveShadow = true; return m;
}
function cavity(rx: number, ry: number, rz: number) {
  const m = flesh(0xc65a62, { bump: 'fbm(vWp*1.3)*.22 + sin(vWp.z*5.+fbm(vWp*1.2)*4.)*.05*smoothstep(1.,3.,vWp.y)', color: 'if(vWp.z>4.3) discard; diffuseColor.rgb*=smoothstep(-11.,-1.,vWp.z)*.82+.18;', glow: 'totalEmissiveRadiance*=smoothstep(-11.,0.,vWp.z)*.8+.2;' }); m.side = THREE.BackSide;
  const g = new THREE.SphereGeometry(1, 64, 48), o = new THREE.Mesh(g, m); o.scale.set(rx, ry, rz); o.receiveShadow = true; return o;
}
function uvula() { const g = new THREE.LatheGeometry([[0, -1], [0.18, -0.95], [0.27, -0.75], [0.24, -0.5], [0.2, -0.2], [0.3, 0.15], [0.7, 0.5]].map(p => new THREE.Vector2(p[0], p[1])), 28); return new THREE.Mesh(g, flesh(0xd8485e)); }

function lips() {
  const NU = 260, NV = 44, pos: number[] = [], uv: number[] = [], idx: number[] = [], C = (a: number) => { const c = Math.cos(a), s = Math.sin(a), up = Math.max(0, s); return [c * 6.75 * (1 - 0.05 * s * s), s * (s > 0 ? 4.75 : 5.0) - Math.exp(-((c / 0.16) ** 2)) * up * 0.42 + Math.exp(-(((Math.abs(c) - 0.3) / 0.17) ** 2)) * up * 0.2]; };
  for (let i = 0; i <= NU; i++) {
    const a = i / NU * Math.PI * 2, [x, y] = C(a), [x1, y1] = C(a + 0.01), [x0, y0] = C(a - 0.01), tx = x1 - x0, ty = y1 - y0, l = Math.hypot(tx, ty), nx = ty / l, ny = -tx / l, corner = Math.abs(Math.cos(a)) ** 6, fat = lerp(Math.sin(a) > 0 ? 0.74 : 0.95, 0.42, corner);
    for (let j = 0; j <= NV; j++) {                                     // from inside the mouth, over the lip, out across the face
      const v = j / NV; let o: number, z: number;
      if (v < 0.55) { const b = lerp(-Math.PI * 0.62, Math.PI * 0.4, v / 0.55); o = fat * (0.62 + Math.sin(b) * 0.78); z = 5.15 + Math.cos(b) * fat * 0.95 - corner * 0.8; } else { const k = (v - 0.55) / 0.45, o0 = fat * (0.62 + Math.sin(Math.PI * 0.4) * 0.78), z0 = 5.15 + Math.cos(Math.PI * 0.4) * fat * 0.95 - corner * 0.8; o = o0 + k ** 1.7 * 16; z = z0 + Math.sin(Math.min(1, k * 3) * Math.PI) * 0.12  - k * k * 6; }
      pos.push(x + nx * o, y + ny * o, z); uv.push(a, v); if (i < NU && j < NV) { const p = i * (NV + 1) + j; idx.push(p, p + 1, p + NV + 1, p + 1, p + NV + 2, p + NV + 1); }
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aL', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const m = dress(new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.5, clearcoat: 0.35, clearcoatRoughness: 0.35, side: THREE.DoubleSide }), {
    vHead: 'attribute vec2 aL; varying vec2 vL;', vert: 'vL=aL;', fHead: 'varying vec2 vL;',
    color: `float k=smoothstep(.50,.585,vL.y+(vn(vec3(vL.x*30.,1.,2.))-.5)*.02); vec3 lip=mix(vec3(.52,.09,.12),vec3(.70,.22,.22),fbm(vec3(vL.x*9.,vL.y*3.,1.))); lip*=.92+.12*vn(vec3(vL.x*30.,vL.y*3.,0.)); vec3 skin=mix(vec3(.60,.36,.27),vec3(.73,.47,.37),fbm(vWp*.5)); skin=mix(skin,vec3(.66,.24,.19),.45*exp(-pow((vL.y-.6)*9.,2.))); skin=mix(skin,vec3(.40,.27,.24),.38*smoothstep(.60,.72,vL.y)*(1.-smoothstep(.86,1.,vL.y))); float hair=smoothstep(.70,.86,vn(vWp*vec3(30.,17.,30.)+fbm(vWp*2.)*3.))*smoothstep(.61,.70,vL.y); skin=mix(skin,vec3(.13,.08,.075),hair*.62); diffuseColor.rgb=mix(lip,skin,k);`,
    rough: 'roughnessFactor=mix(.34,.68,smoothstep(.5,.6,vL.y));', bump: 'mix(vn(vec3(vL.x*30.,vL.y*4.,0.))*.018+fbm(vec3(vL.x*9.,vL.y*5.,2.))*.06, vn(vWp*26.)*.006+vn(vWp*11.)*.006, smoothstep(.5,.58,vL.y))',
    glow: 'totalEmissiveRadiance+=diffuseColor.rgb*vec3(.45,.13,.10)*(.14+.4*pow(1.-ndv,3.));',
  }); const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; return o;
}

const SIZE = 0.92;

export class Mouth {
  scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(32, 1.6, 0.1, 100); teeth: Tooth[]; key: THREE.DirectionalLight; private hemi: THREE.HemisphereLight; private uv: THREE.Mesh; private tng: THREE.Mesh; private lipsMesh?: THREE.Mesh; private rim: THREE.DirectionalLight; private inner: THREE.PointLight;

  constructor(env: THREE.Texture, withLips: boolean) {
    const s = this.scene; s.environment = env; s.environmentIntensity = 0.34; s.background = new THREE.Color(0x2a0713); const open = withLips ? 0.60 : 0.36, size = SIZE;
    const up = jaw(open, true, 4.75, 5.1, size, withLips ? 0.75 : 1.5), lo = jaw(open, false, 4.55, 4.85, size, withLips ? 0.75 : 1.5); s.add(up.tilt, lo.tilt); this.teeth = [...up.teeth, ...lo.teeth]; this.teeth[13].mesh.material = gold();   // every grown-up mouth has one gold crown
    const hollow = cavity(7.7, 6.3, 12); hollow.position.z = 2; s.add(hollow); this.tng = tongue(); this.tng.scale.set(2.75, 0.95, 3.7); this.tng.position.set(0, withLips ? -2.35 : -2.3, 0.6); this.tng.rotation.x = open * 0.72; s.add(this.tng); this.uv = uvula(); this.uv.position.set(0, 1.55, -5.1); this.uv.scale.setScalar(0.95); s.add(this.uv);
    // Soft palate: a funnel narrowing to the throat
    const arch = new THREE.SplineCurve(([[7.6, 1.2], [6.6, 2.6], [5.2, 3.7], [4.0, 4.4], [3.25, 4.8], [2.95, 5.15], [3.05, 5.6], [3.6, 6.2]] as const).map(p => new THREE.Vector2(...p))).getPoints(50), palate = new THREE.Mesh(new THREE.LatheGeometry(arch, 110), flesh(0xc85a62, { rough: 0.55, bump: 'fbm(vWp*1.5)*.16+vn(vWp*7.)*.012' }));
    (palate.material as THREE.Material).side = THREE.DoubleSide; palate.rotation.x = -Math.PI / 2; palate.position.y = -0.7; palate.scale.set(1.05, 1, 0.84); palate.receiveShadow = true; s.add(palate);
    if (withLips) { this.lipsMesh = lips(); s.add(this.lipsMesh); }
    this.key = new THREE.DirectionalLight(0xfff1e2, 1.9); this.key.position.set(-6, 9, 15); this.key.castShadow = true; this.key.shadow.mapSize.set(2048, 2048); Object.assign(this.key.shadow.camera, { left: -10, right: 10, top: 9, bottom: -9, near: 1, far: 40 }); this.key.shadow.bias = -0.0004; this.key.shadow.normalBias = 0.035; this.key.shadow.radius = 5;
    this.hemi = new THREE.HemisphereLight(0xffd9d2, 0x7a1f38, 0.35); this.rim = new THREE.DirectionalLight(0xffb0c0, 0.5); this.rim.position.set(9, 3, 6); this.inner = new THREE.PointLight(0xff5a5a, 9, 14, 1.6); this.inner.position.set(0, 0.4, 0.4); s.add(this.key, this.hemi, this.rim, this.inner);
  }
  theme(t: Look) {
    const c = { incisor: [0xfff0e0, 0xffd6cc, 0x8c2840, 0xff6a62, 2.0], canine: [0xd8c4ff, 0xb79cf0, 0x3a1450, 0xc04cff, 1.4], premolar: [0xffe0b8, 0xffc48a, 0x5c2a30, 0xffa040, 1.8], molar: [0xffe7cf, 0xffc9b0, 0x702038, 0xff7a48, 1.8], mint: [0xe4fff6, 0xa8f0e0, 0x1c5a5c, 0x4cf0d8, 1.7], storm: [0xc4dcff, 0x8fb0e0, 0x24304e, 0x5aa0ff, 1.2], night: [0x8f9cff, 0x5a50b0, 0x120a2c, 0x8040ff, 0.8], gold: [0xffedb0, 0xffd880, 0x6a3810, 0xffb030, 2.0] }[t]; this.key.color.set(c[0]); this.hemi.color.set(c[1]); this.hemi.groundColor.set(c[2]); this.inner.color.set(c[3]); this.key.intensity = c[4];
  }
  update(t: number) { this.uv.rotation.z = Math.sin(t * 1.2) * 0.07; this.tng.scale.y = 0.95 + Math.sin(t * 0.9) * 0.02; }
  /** Biting-surface centre of a tooth, in world space. */
  spot(i: number, lift = 1) { const t = this.teeth[i]; this.scene.updateMatrixWorld(); return t.holder.localToWorld(new THREE.Vector3(0, lift * SIZE, t.kind === 'molar' || t.kind === 'premolar' ? 0 : -0.1)); }
}
