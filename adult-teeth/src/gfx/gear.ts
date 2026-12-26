// The moving hazards and the weather: wheels, sweeping bars, rolling gobstoppers, chomping teeth, ice, wind and gum.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Level, Mover, hammerAt, rollerAt, rollerCount, sweepAngle, zipAt } from '../level';
import type { State } from '../sim';
import { NOISE, noise, dress, gloss, toothEnamel } from './materials';
import { Kit, ball, mesh } from './models';
import { toothGeo } from './mouth';

const stripes = (a: string, b: string, how: string) => dress(gloss(0xffffff, 0.2), { color: `float s=fract(${how}); float w=fwidth(${how})+.004; diffuseColor.rgb=mix(${a},${b},smoothstep(.5-w,.5+w,s)*(1.-smoothstep(1.-w,1.,s)));`, glow: 'totalEmissiveRadiance+=diffuseColor.rgb*(.10+.3*pow(1.-ndv,2.));' });
/** Concentric rings, like a gobstopper bitten in half. */
export const gobSkin = () => dress(gloss(0xffffff, 0.14), { color: 'float a=acos(clamp(normalize(vOp).y,-1.,1.))*2.6; float s=mod(floor(a),4.); vec3 c=s<.5?vec3(.95,.16,.30):s<1.5?vec3(1.,.95,.90):s<2.5?vec3(.10,.62,.80):vec3(1.,.74,.12); diffuseColor.rgb=c*(.86+.2*fbm(vOp*4.));', glow: 'totalEmissiveRadiance+=diffuseColor.rgb*(.10+.45*pow(1.-ndv,2.));' });
const airMaterial = () => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { ...noise, uT: { value: 0 } }, vertexShader: 'varying vec2 v; varying vec3 q; void main(){ v=uv; q=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `varying vec2 v; varying vec3 q; uniform float uT; ${NOISE} void main(){ float a=v.x*6.2832; float tw=a-q.y*.42+uT*2.2; vec3 c=vec3(cos(tw)*1.1,sin(tw)*1.1,q.y*.16-uT*.9); float s=smoothstep(.50,.74,fbm(c*1.5))*(.55+.45*sin(tw*2.+q.y*.3)); float e=smoothstep(0.,.12,v.y)*(1.-smoothstep(.72,1.,v.y)); gl_FragColor=vec4(vec3(.45,1.,.86),(s*.20+.03)*e); }`,
});

interface Part { root: THREE.Object3D; x: number; z: number; r: number; move: (S: State, t: number) => void; }
export class Gear {
  root = new THREE.Group(); private parts: Part[] = []; private pads: THREE.Object3D[] = [];
  constructor(private L: Level, k: Kit) {
    const add = (root: THREE.Object3D, x: number, z: number, r: number, move: Part['move'] = () => {}) => { this.root.add(root); this.parts.push({ root, x, z, r, move }); };
    if (L.ices.length) {
      const m = dress(gloss(0xa9ecff, 0.05, { transparent: true, opacity: 0.86 }), { color: 'float f=fbm(vWp*1.7); diffuseColor.rgb*=mix(vec3(.72,.92,1.),vec3(1.15),smoothstep(.35,.7,f));', bump: 'fbm(vWp*3.)*.02', glow: 'totalEmissiveRadiance+=vec3(.10,.34,.42)*(.25+.9*pow(1.-ndv,2.));' });
      for (const b of L.ices) { const o = mesh(new RoundedBoxGeometry(b.h[0] * 2, 0.5, b.h[2] * 2, 5, 0.16), m); o.position.set(...b.c); o.rotation.y = b.yaw; add(o, b.c[0], b.c[2], 8); }
    }
    // One rim each side of every wheel, with spokes to an axle
    const rim = stripes('vec3(.96,.20,.28)', 'vec3(1.,.96,.92)', 'atan(vOp.y,vOp.x)*3.8197'), tie = gloss(0x12b5aa);
    for (const m of L.movers) if (m.wheel && m.phase === 0) this.wheel(m, L.movers.filter(o => o.wheel && o.c.every((v, i) => v === m.c[i])).length, rim, tie, k, add);
    if (L.sweepers.length) {
      const bar = stripes('vec3(.05,.03,.07)', 'vec3(.62,.05,.12)', 'vOp.y*1.1+atan(vOp.z,vOp.x)*.3183');
      for (const s of L.sweepers) { const o = new THREE.Group(), turn = new THREE.Group(); o.position.set(s.x, s.y, s.z); o.add(mesh(new THREE.CylinderGeometry(0.34, 0.5, 1.15, 28), k.white, [0, 0.5, 0]), mesh(ball, k.gold, [0, 1.16, 0], 0.32), turn); for (let i = 0; i < s.arms; i++) { const a = i / s.arms * Math.PI * 2, g = new THREE.Group(), b = mesh(new THREE.CapsuleGeometry(0.27, s.len - 0.3, 10, 22), bar, [s.len / 2 + 0.1, 0.62, 0]); b.rotation.z = Math.PI / 2; g.rotation.y = a; g.add(b, mesh(ball, k.coral, [s.len + 0.05, 0.62, 0], 0.34)); turn.add(g); } add(o, s.x, s.z, s.len + 4, S => { turn.rotation.y = sweepAngle(s, S.t, 0); }); }
    }
    const skin = L.rollers.length ? gobSkin() : null;
    for (const r of L.rollers) for (let i = 0; i < rollerCount(r); i++) {
      const o = new THREE.Group(), b = mesh(ball, skin!, [0, r.r, 0], r.r); o.add(b); const mid = r.pts[r.pts.length >> 1], axis = new THREE.Vector3(), tip = i * 1.7;
      add(o, mid[0], mid[2], r.len, S => { const d = rollerAt(r, S.t, i); o.visible = d >= 0; if (d < 0) return; const { p, dir } = zipAt(r, d), grow = Math.min(1, d / 1.5, (r.len - d) / 1.2); o.position.set(...p); axis.set(dir[2], 0, -dir[0]).normalize(); b.quaternion.setFromAxisAngle(axis, d / r.r).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(tip, 0, 1 + tip))); o.scale.setScalar(Math.max(0.01, grow)); });
    }
    if (L.hammers.length) {
      const enamel = toothEnamel({ grime: { value: 0.3 }, dim: { value: 0 }, lit: { value: 0 } }), gum = gloss(0xd9606c, 0.35);
      for (const [n, h] of L.hammers.entries()) {
        const o = new THREE.Group(), t = new THREE.Group(), kind = n % 3 === 1 ? 'premolar' : 'molar', w = h.r / (kind === 'molar' ? 0.56 : 0.46); o.position.set(h.x, h.y, h.z); const q = mesh(toothGeo(kind), enamel, [0, 4.4, 0], [w, 4.4, w]); q.rotation.x = Math.PI; t.add(q, mesh(ball, gum, [0, 4.7, 0], [h.r * 1.25, 1.5, h.r * 1.15])); const ring = new THREE.Mesh(new THREE.RingGeometry(h.r * 0.82, h.r * 1.02, 48), new THREE.MeshBasicMaterial({ color: 0xff4a3a, transparent: true, opacity: 0.5, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.07; o.add(t, ring);
        add(o, h.x, h.z, 8, (S, time) => { const a = hammerAt(h, S.t); t.position.y = a.y; t.rotation.z = a.warn && a.y > 3 ? Math.sin(time * 46) * 0.018 : 0; (ring.material as THREE.MeshBasicMaterial).opacity = a.warn ? 0.55 + Math.sin(time * 26) * 0.3 : 0.2; });
      }
    }
    for (const w of L.winds) {
      const x = (w.x0 + w.x1) / 2, z = (w.z0 + w.z1) / 2, hx = (w.x1 - w.x0) / 2, hz = (w.z1 - w.z0) / 2, tall = w.y1 - w.y0;
      if (w.vy) { const o = new THREE.Group(), m = airMaterial(); o.position.set(x, w.y0, z); for (const r of [1, 0.62]) o.add(new THREE.Mesh(new THREE.CylinderGeometry(hx * r * 1.12, hx * r * 0.9, tall, 36, 24, true).translate(0, tall / 2, 0), m)); o.renderOrder = 3; add(o, x, z, 14, (_, t) => { m.uniforms.uT.value = t; }); }
      const n = Math.min(90, w.vy ? 26 : Math.round(hx * hz * tall * 0.035) + 24), im = new THREE.InstancedMesh(ball, new THREE.MeshBasicMaterial({ color: 0xeafffb, transparent: true, opacity: 0.5, depthWrite: false }), n), M = new THREE.Matrix4(), len = Math.hypot(w.vx, w.vz) || 1, q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), w.vy ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(w.vx / len, 0, w.vz / len)), p = new THREE.Vector3(), s = new THREE.Vector3(), rnd = (i: number, j: number) => { const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5; return v - Math.floor(v); }; im.frustumCulled = false;
      add(im, x, z, Math.max(hx, hz) + 30, (_, t) => { for (let i = 0; i < n; i++) { const wrap = (v: number, d: number) => ((v % d) + d) % d, sp = 1.5 + rnd(i, 4); let u: number; if (w.vy) { const a = rnd(i, 0) * 6.28 + t * 2, r = hx * (0.3 + rnd(i, 1) * 0.6); u = wrap(rnd(i, 2) * tall + t * w.vy * sp * 0.7, tall) / tall; p.set(x + Math.cos(a) * r, w.y0 + u * tall, z + Math.sin(a) * r); } else { const a = wrap(rnd(i, 0) * hx * 2 + t * w.vx * sp * 1.6, hx * 2), c = wrap(rnd(i, 1) * hz * 2 + t * w.vz * sp * 1.6, hz * 2); u = Math.abs(w.vx) > Math.abs(w.vz) ? a / hx / 2 : c / hz / 2; p.set(w.x0 + a, w.y0 + rnd(i, 2) * tall + Math.sin(t * 2 + i) * 0.3, w.z0 + c); } const f = Math.sin(u * Math.PI); s.set(0.028 * f + 0.001, 0.028 * f + 0.001, (w.vy ? 0.5 : 1.1) * f + 0.01); im.setMatrixAt(i, M.compose(p, q, s)); } im.instanceMatrix.needsUpdate = true; });
    }
    for (const [i, p] of (L.boss?.pads ?? []).entries()) { const o = new THREE.Group(), m = gloss(0xff7fb8, 0.22, { emissive: 0x7a1040, emissiveIntensity: 0.3 }); o.position.set(p.x, p.y, p.z); o.add(mesh(ball, m, [0, 0, 0], [p.r, 0.26, p.r])); for (let j = 0; j < 9; j++) { const a = j * 2.4 + i, r = p.r * (0.3 + (j % 4) * 0.2); o.add(mesh(ball, m, [Math.cos(a) * r, 0.1, Math.sin(a) * r], [0.5 + (j % 3) * 0.2, 0.22, 0.5 + (j % 2) * 0.2])); } this.pads.push(o); this.root.add(o); }
  }
  private wheel(m: Mover, n: number, rim: THREE.Material, tie: THREE.Material, k: Kit, add: (root: THREE.Object3D, x: number, z: number, r: number, move: Part['move']) => void) {
    const w = m.wheel!, o = new THREE.Group(), spin = new THREE.Group(), c = m.c; o.position.set(c[0], c[1], c[2]); const side = (z: number) => { const g = new THREE.Group(); g.position.z = z; g.add(mesh(new THREE.TorusGeometry(w.r, 0.13, 12, 90), rim), mesh(new THREE.TorusGeometry(w.r * 0.45, 0.07, 10, 60), k.white)); for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, s = mesh(new THREE.CapsuleGeometry(0.075, w.r - 0.2, 6, 12), tie, [Math.cos(a) * w.r / 2, Math.sin(a) * w.r / 2, 0]); s.rotation.z = a - Math.PI / 2; g.add(s, mesh(ball, k.gold, [Math.cos(a) * w.r, Math.sin(a) * w.r, 0], 0.24)); } g.add(mesh(ball, k.gold, [0, 0, 0], 0.4)); return g; };
    if (w.flat) { spin.rotation.x = -Math.PI / 2; const g = side(-0.35); spin.add(g); o.add(spin); add(o, c[0], c[2], w.r + 6, S => { g.rotation.z = S.t / m.period * Math.PI * 2; }); return; }
    // The rim's own right becomes the way the wheel runs
    const out = m.h[0] + 0.22, a = side(-out), b = side(out), axle = mesh(new THREE.CylinderGeometry(0.17, 0.17, out * 2, 20), k.gold); axle.rotation.x = Math.PI / 2; o.add(a, b, axle); o.rotation.y = Math.atan2(-w.uz, w.ux); add(o, c[0], c[2], w.r + 8, S => { a.rotation.z = b.rotation.z = S.t / m.period * Math.PI * 2; });
  }
  update(S: State, t: number, dt: number, hx: number, hz: number) {
    for (const p of this.parts) { p.root.visible = Math.abs(p.x - hx) < 62 + p.r && Math.abs(p.z - hz) < 62 + p.r; if (p.root.visible) p.move(S, t); }
    this.pads.forEach((o, i) => { const gone = !!S.boss && !!(S.boss.spent >> i & 1), y = o.scale.y + ((gone ? 0.001 : 1 + Math.sin(t * 2 + i) * 0.06) - o.scale.y) * Math.min(1, dt * 5); o.scale.set(gone ? Math.max(0.001, y) : 1, y, gone ? Math.max(0.001, y) : 1); });
  }
}
