// Fountains, yawns, the gobstopper, the Sugar Queen and King Tartar.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Gust, KING_CYCLE, KING_HOP, KING_WIND, Level, T, bossPos, chaseY, gustPower, queenDrops } from '../level';
import type { SimState } from '../sim';
import { NOISE, noise, dress, eyeGlow, film, gloss, slime, sugar } from './materials';
import { Bull, Chill, Gobbler } from './bosses';
import { Kit, ball, eyes, h1, lumpy, mesh } from './props3';

const U = 1 / T;
interface Part { root: THREE.Object3D; update(S: SimState, t: number, dt: number, camX: number): void; }

/** A jet of fizzy mouthwash with bubbles tumbling up it. */
class Fountain implements Part {
  root = new THREE.Group(); private u = { ...noise, uT: { value: 0 }, uP: { value: 1 }, uH: { value: 1 } }; private fizz: THREE.InstancedMesh; private jet: THREE.Mesh; private m = new THREE.Matrix4(); private foam: THREE.InstancedMesh;
  constructor(private g: Gust, k: Kit) {
    const w = g.w * U, h = g.h * U; this.u.uH.value = h; this.root.position.set(g.x * U + w / 2, -(g.y + g.h) * U, 0);
    const geo = new THREE.CylinderGeometry(w * 0.46, w * 0.36, 1, 40, 24, true); geo.translate(0, 0.5, 0);
    this.jet = new THREE.Mesh(geo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: this.u,
      vertexShader: 'varying vec3 vN,vV; varying vec2 v; uniform float uT,uP,uH; void main(){ v=uv; vec3 p=position; p.xz*=1.+.10*sin(p.y*uH*2.2-uT*9.)+.06*sin(p.y*uH*5.+uT*7.); p.y*=uH*uP; vec4 q=modelViewMatrix*vec4(p,1.); vN=normalMatrix*normal; vV=-q.xyz; gl_Position=projectionMatrix*q; }',
      fragmentShader: `varying vec3 vN,vV; varying vec2 v; uniform float uT,uP,uH; ${NOISE} void main(){ float f=1.-abs(dot(normalize(vN),normalize(vV))); float n=fbm(vec3(v.x*14.,v.y*uH*.9-uT*4.5,1.)), s=smoothstep(.42,.75,n);
        vec3 c=mix(vec3(.05,.62,.60),vec3(.85,1.,.98),s*.8+f*.5); float a=(.16+.5*s+.45*f*f)*(1.-smoothstep(.72,1.,v.y+n*.25-.1))*smoothstep(0.,.25,uP); gl_FragColor=vec4(c*1.1,a); }` }));
    this.fizz = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 9), new THREE.MeshPhysicalMaterial({ color: 0xd8fff8, roughness: 0.05, clearcoat: 1, transparent: true, opacity: 0.75, emissive: 0x2aa79c, emissiveIntensity: 0.4 }), Math.round(w * h * 1.5)); this.foam = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 9), gloss(0xe8fffb, 0.35, { emissive: 0x3aa79c, emissiveIntensity: 0.3 }), 16);
    const ring = mesh(new THREE.TorusGeometry(w * 0.42, 0.13, 14, 40), k.teal, [0, 0.06, 0]); ring.rotation.x = Math.PI / 2; this.fizz.frustumCulled = this.foam.frustumCulled = false; this.root.add(ring, this.foam, this.jet, this.fizz);
  }
  update(S: SimState, t: number, _: number, camX: number) {
    const g = this.g, w = g.w * U, h = g.h * U; this.root.visible = Math.abs(this.root.position.x - camX) < 24; if (!this.root.visible) return;
    const p = 0.06 + 0.94 * gustPower(g, S.t); this.u.uT.value = t; this.u.uP.value = p;
    for (let i = 0; i < this.fizz.count; i++) { const k = (t * (0.7 + h1(i) * 0.8) * 5 / h + h1(i * 3)) % 1, r = (0.05 + h1(i * 7) * 0.11) * Math.sin(Math.min(1, k * 1.15) * Math.PI) ** 0.5 * (p > 0.3 ? 1 : 0.5); this.m.makeScale(r, r, r).setPosition((h1(i * 5) - 0.5) * w * 0.8 + Math.sin(t * 4 + i) * 0.1, k * h * p, (h1(i * 9) - 0.5) * w * 0.7); this.fizz.setMatrixAt(i, this.m); }
    for (let i = 0; i < 16; i++) { const a = i / 16 * 6.28, r = 0.13 + h1(i) * 0.12 + Math.sin(t * 6 + i * 2) * 0.03 * (0.4 + p); this.m.makeScale(r, r * 0.85, r).setPosition(Math.cos(a) * w * 0.4, 0.1, Math.sin(a) * w * 0.4); this.foam.setMatrixAt(i, this.m); }
    this.fizz.instanceMatrix.needsUpdate = this.foam.instanceMatrix.needsUpdate = true;
  }
}

/** A yawn: long wisps of breath that show which way it blows and how hard. */
class Breath implements Part {
  root = new THREE.Group(); private im: THREE.InstancedMesh; private a: THREE.InstancedBufferAttribute; private m = new THREE.Matrix4();
  constructor(private g: Gust) {
    const n = Math.round(g.w * g.h * U * U * 0.22), geo = new THREE.PlaneGeometry(1, 1, 16, 1); this.a = new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2); geo.setAttribute('aI', this.a);
    this.im = new THREE.InstancedMesh(geo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: 'attribute vec2 aI; varying vec2 v; varying float vA; void main(){ v=uv; vA=aI.x; vec3 p=position; vec4 q=instanceMatrix*vec4(p,1.); q.y+=sin(uv.x*5.+aI.y)*.16; gl_Position=projectionMatrix*modelViewMatrix*q; }',
      fragmentShader: 'varying vec2 v; varying float vA; void main(){ float y=abs(v.y-.5)*2.; float a=(1.-smoothstep(0.,1.,y))*sin(v.x*3.14159); gl_FragColor=vec4(vec3(.85,.93,1.)*a*vA,1.); }' }), n); this.im.frustumCulled = false; this.root.add(this.im);
  }
  update(S: SimState, t: number, _: number, camX: number) {
    const g = this.g, w = g.w * U, h = g.h * U, x0 = g.x * U, dir = Math.sign(g.fx), p = gustPower(g, S.t); this.root.visible = p > 0.02 && camX > x0 - 20 && camX < x0 + w + 20; if (!this.root.visible) return;
    for (let i = 0; i < this.im.count; i++) { const v = 0.8 + h1(i) * 0.6, k = (t * v * 11 / w + h1(i * 3)) % 1, len = 1.8 + h1(i * 5) * 2.6; this.m.makeScale(len, 0.07 + h1(i * 11) * 0.13, 1).setPosition(dir > 0 ? x0 + k * w : x0 + w - k * w, -(g.y * U + (i + 0.5) / this.im.count * h), -0.6 + h1(i * 7) * 2.2); this.im.setMatrixAt(i, this.m); this.a.setXY(i, p * 0.5 * Math.min(1, k * 6, (1 - k) * 6), i * 1.7 + t * 5); }
    this.im.instanceMatrix.needsUpdate = this.a.needsUpdate = true;
  }
}

class Gobstopper implements Part {
  root = new THREE.Group(); private ball: THREE.Mesh;
  constructor(private L: Level) {
    const q = L.chase!, m = dress(gloss(0xffffff, 0.16, { clearcoat: 1, clearcoatRoughness: 0.05 }), {
      color: `vec3 p=normalize(vOp); float a=atan(p.y,p.x)/6.2832, d=acos(clamp(abs(p.z),0.,1.)); float s=fract(a*3.+d*1.1+fbm(p*2.)*.35)*5.; float w=fwidth(s)+.02; vec3 c0=vec3(.96,.94,.90),c1=vec3(.93,.10,.16),c2=vec3(1.,.62,.05),c3=vec3(.05,.62,.60),c4=vec3(.80,.16,.55);
        vec3 c=mix(c0,c1,smoothstep(1.-w,1.,s)); c=mix(c,c2,smoothstep(2.-w,2.,s)); c=mix(c,c3,smoothstep(3.-w,3.,s)); c=mix(c,c4,smoothstep(4.-w,4.,s)); diffuseColor.rgb=c*(.8+.3*fbm(vOp*4.));`,
      bump: 'fbm(vOp*3.)*.08', glow: 'totalEmissiveRadiance+=diffuseColor.rgb*(.06+.25*pow(1.-ndv,2.));' });
    this.ball = mesh(new THREE.SphereGeometry(q.r * U, 64, 48), m); this.root.add(this.ball);
  }
  update(S: SimState) {
    const q = this.L.chase!; this.root.visible = !S.chaseDone; const x = S.chaseX; this.root.position.set(x * U, -chaseY(q, x) * U, 0); this.ball.rotation.z = -(x - q.start) / q.r;
  }
}

function crown3(k: Kit, r: number) {
  const g = new THREE.Group(); const band = mesh(new THREE.CylinderGeometry(r, r * 0.94, r * 0.5, 36, 1, true), k.gold); (band.material as THREE.Material).side = THREE.DoubleSide; g.add(band, mesh(new THREE.TorusGeometry(r * 0.95, r * 0.08, 10, 36), k.gold, [0, -r * 0.24, 0])); g.children[1].rotation.x = Math.PI / 2;
  for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283 + 0.45; const c = mesh(new THREE.ConeGeometry(r * 0.24, r * 0.62, 5), k.gold, [Math.sin(a) * r * 0.97, r * 0.5, Math.cos(a) * r * 0.97]); g.add(c, mesh(ball, i % 2 ? k.coral : k.teal, [Math.sin(a) * r * 0.98, r * 0.84, Math.cos(a) * r * 0.98], r * 0.12), mesh(ball, i % 2 ? k.teal : k.coral, [Math.sin(a) * r * 1.02, 0, Math.cos(a) * r * 1.02], r * 0.13)); }
  return g;
}
const stars = (k: Kit) => { const g = new THREE.Group(); for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283, s = mesh(new THREE.OctahedronGeometry(0.17, 0), k.gold, [Math.cos(a) * 1.15, 0, Math.sin(a) * 1.15]); g.add(s); } return g; };

/** The Sugar Queen: a gumdrop with a crown, wings and a lollipop. */
class Queen implements Part {
  root = new THREE.Group(); private body = new THREE.Group(); private wings: THREE.Group[] = []; private drops: THREE.Mesh[] = []; private flash = 0; private yaw = 0;
  constructor(private L: Level, k: Kit) {
    const b = this.body, skin = sugar(0xff5fae), pale = sugar(0xffc4e2); const profile = [[0, -0.95], [0.75, -0.95], [0.98, -0.8], [1.0, -0.5], [0.86, 0.1], [0.66, 0.6], [0.4, 0.86], [0, 0.95]].map(p => new THREE.Vector2(p[0], p[1])); const curve = new THREE.SplineCurve(profile).getPoints(40); b.add(mesh(new THREE.LatheGeometry(curve, 48), skin));
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; b.add(mesh(ball, pale, [Math.cos(a) * 0.92, -0.86, Math.sin(a) * 0.92], [0.27, 0.2, 0.27])); }          // icing frill
    const ey = eyes(k, 0.27, 0.23, slime(0xb03fc4)); ey.position.set(0, 0.12, 0.72); b.add(ey); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const l = mesh(new THREE.CapsuleGeometry(0.018, 0.14, 4, 8), k.ink, [s * (0.36 + i * 0.075), 0.36 - i * 0.06, 0.8 - i * 0.04]); l.rotation.z = -s * (0.4 + i * 0.35); b.add(l); }
    const lip = mesh(new THREE.TorusGeometry(0.13, 0.045, 10, 24, Math.PI), k.coral, [0, -0.2, 0.92]); b.add(lip); const c = crown3(k, 0.42); c.position.y = 1.12; c.rotation.z = -0.1; b.add(c);
    const wing = film(0xffd0f0); wing.side = THREE.DoubleSide; for (const s of [-1, 1]) { const w = new THREE.Group(); w.position.set(s * 0.6, 0.3, -0.4); for (const [y, r, l] of [[0.35, 0.45, 1.25], [-0.3, -0.25, 0.9]]) { const f = mesh(ball, wing, [s * l * 0.8, y, 0], [l * 0.85, l * 0.36, 0.05], false); f.rotation.z = s * r; w.add(f); } this.wings.push(w); b.add(w); }
    const lol = new THREE.Group(); lol.add(mesh(new THREE.CapsuleGeometry(0.045, 1.2, 6, 12), k.white, [0, -0.2, 0]), mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.14, 40), dress(gloss(0xffffff, 0.12), { color: 'float a=atan(vOp.z,vOp.x)+length(vOp.xz)*9.; diffuseColor.rgb=mix(vec3(.98),vec3(.85,.08,.4),smoothstep(-.15,.15,sin(a*2.)));' }), [0, 0.6, 0])); lol.children[1].rotation.x = Math.PI / 2; lol.position.set(1.05, 0.1, 0.4); lol.rotation.z = -0.3; b.add(lol); this.root.add(b);
    for (let i = 0; i < 4; i++) { const d = mesh(new THREE.LatheGeometry(new THREE.SplineCurve([[0, -0.3], [0.28, -0.3], [0.34, -0.2], [0.24, 0.16], [0, 0.32]].map(p => new THREE.Vector2(p[0], p[1]))).getPoints(16), 24), sugar([0x9be03a, 0xffa51f, 0x35c8ff, 0xc05aff][i])); this.drops.push(d); }
  }
  attach(o: THREE.Object3D) { o.add(...this.drops); }
  update(S: SimState, t: number, dt: number) {
    const b = this.L.boss!, on = S.bossOn, q = bossPos(b, S.bossN, S.bossT), next = bossPos(b, S.bossN, S.bossT + 0.05); this.root.visible = S.bossHp > 0; const list = on ? queenDrops(b, S.bossT) : []; this.drops.forEach((d, i) => { const k = list[i]; d.visible = !!k && this.root.visible; if (k) { d.position.set(k.x * U, -k.y * U, 0); d.rotation.set(t * 2, t * 3, 0); } }); if (!this.root.visible) return;
    this.root.position.set(q.x * U, -q.y * U + Math.sin(t * 3) * 0.08, 0); this.yaw += (Math.sign(next.x - q.x) * (on ? 0.5 : 0) - this.yaw) * Math.min(1, dt * 5); this.body.rotation.y = this.yaw; this.body.rotation.z = Math.sin(t * 2.3) * 0.06; this.wings.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * Math.sin(t * 34) * 0.4; w.rotation.y = (i ? 1 : -1) * Math.sin(t * 34 + 1) * 0.3; });
    const hurt = S.bossOn && S.bossInv > 0.1 && S.bossHp < b.hp; this.body.scale.setScalar(hurt ? 1 + Math.sin(t * 40) * 0.08 : 1); this.body.visible = !hurt || Math.floor(t * 16) % 2 === 0;
  }
}

/** King Tartar: a hopping boulder with a crown. He sees stars after each slam. */
class King implements Part {
  root = new THREE.Group(); private body = new THREE.Group(); private dizzy: THREE.Group; private lids: THREE.Object3D[] = []; private waves: THREE.Group[] = []; private jaw: THREE.Object3D; private sq = 0;
  constructor(private L: Level, k: Kit) {
    const b = this.body; b.add(mesh(lumpy(1.32, 5, 0.05, 7), k.tartar, [0, 1.12, 0], [1.12, 0.9, 1]));
    const cone = new THREE.ConeGeometry(0.26, 0.8, 7); for (let j = 0; j < 26; j++) { const a = j * 2.4, el = -0.1 + (j / 26) * 1.15, d = new THREE.Vector3(Math.cos(a) * Math.cos(el), Math.sin(el), Math.sin(a) * Math.cos(el)); if (d.z > 0.55) continue; d.normalize(); const c = mesh(cone, k.tartar, [d.x * 1.45, 1.12 + d.y * 1.15, d.z * 1.25], 0.7 + h1(j) * 0.5); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d); b.add(c); }
    b.add(mesh(ball, k.ink, [0, 1.3, 1.02], [0.92, 0.34, 0.3], false)); for (const s of [-1, 1]) { b.add(mesh(ball, eyeGlow(0xffb428), [s * 0.4, 1.33, 1.26], [0.2, 0.17, 0.08], false), mesh(ball, k.ink, [s * 0.38, 1.33, 1.33], [0.07, 0.1, 0.05], false)); const lid = mesh(new RoundedBoxGeometry(0.62, 0.2, 0.34, 4, 0.08), k.tartar, [s * 0.42, 1.56, 1.2]); lid.rotation.z = -s * 0.35; lid.userData.s = s; this.lids.push(lid); b.add(lid); }
    const jaw = this.jaw = new THREE.Group(); jaw.position.set(0, 0.72, 1.12); jaw.add(mesh(ball, k.ink, [0, 0, 0], [0.66, 0.24, 0.16], false)); for (let i = 0; i < 6; i++) { const u = (i - 2.5) * 0.19, d = mesh(new RoundedBoxGeometry(0.15, 0.2, 0.12, 3, 0.04), gloss(0xe8c860, 0.35), [u, (i % 2 ? 0.12 : -0.1), 0.12]); jaw.add(d); } b.add(jaw);
    for (const s of [-1, 1]) { b.add(mesh(ball, k.tartar, [s * 0.75, 0.16, 0.3], [0.45, 0.2, 0.5]), mesh(lumpy(0.36, s + 3, 0.06, 4), k.tartar, [s * 1.55, 0.95, 0.35])); }
    const c = crown3(k, 0.72); c.position.set(0, 2.42, 0); b.add(c); this.dizzy = stars(k); this.dizzy.position.y = 3.15; this.root.add(b, this.dizzy);
    for (let i = 0; i < 2; i++) { const g = new THREE.Group(); for (let j = 0; j < 6; j++) { const s = mesh(new THREE.ConeGeometry(0.2, 0.8, 6), k.tartar, [(j % 3 - 1) * 0.24, 0.25 + h1(j) * 0.12, 0.6 - Math.floor(j / 3) * 0.7]); s.rotation.z = (h1(j * 3) - 0.5) * 0.7; g.add(s); } this.waves.push(g); }
  }
  attach(o: THREE.Object3D) { o.add(...this.waves); }
  update(S: SimState, t: number, dt: number) {
    const b = this.L.boss!, q = bossPos(b, S.bossN, S.bossT), alive = S.bossHp > 0, hurt = S.bossOn && S.bossInv > 0.1 && S.bossHp < b.hp; this.root.visible = alive && !(hurt && Math.floor(t * 16) % 2); this.root.position.set(q.x * U, -q.y * U, 0);
    const wind = S.bossOn && S.bossT < KING_WIND ? Math.sin(S.bossT / KING_WIND * Math.PI * 0.5) : 0, down = S.bossT - KING_WIND - KING_HOP, land = down > 0 && down < 0.5 ? Math.exp(-down * 9) * Math.cos(down * 24) : 0; this.sq += ((q.air ? 0.12 : -wind * 0.24 - land * 0.34 + Math.sin(t * 2.6) * 0.015) - this.sq) * Math.min(1, dt * 22 + 0.001);
    this.body.scale.set(1 - this.sq * 0.6, 1 + this.sq, 1 - this.sq * 0.6); this.body.rotation.z = q.dizzy ? Math.sin(t * 5) * 0.09 : 0; this.body.rotation.y = q.air ? Math.sign(bossPos(b, S.bossN, S.bossT + 0.05).x - q.x) * 0.35 : 0; this.dizzy.visible = q.dizzy && S.bossOn; this.dizzy.rotation.y = t * 4; this.lids.forEach(l => { l.rotation.z = -l.userData.s * (q.dizzy ? -0.25 : 0.35); }); this.jaw.scale.y = q.dizzy ? 1.5 + Math.sin(t * 9) * 0.2 : q.air ? 1.7 : 1;
    this.waves.forEach((w, i) => { const x = q.x + (i ? 1 : -1) * q.wave; w.visible = alive && S.bossOn && q.wave > 0 && x > b.x && x < b.x2; w.position.set(x * U, -b.y * U + Math.sin(S.bossT * 30) * 0.05, 0); w.scale.y = 0.85 + Math.sin(S.bossT * 26 + i) * 0.2; });
    if (S.bossT > KING_CYCLE) this.dizzy.visible = false;
  }
}

export class Extras {
  root = new THREE.Group(); private parts: Part[] = [];
  constructor(L: Level, k: Kit) {
    for (const g of L.gusts) this.parts.push(g.fy ? new Fountain(g, k) : new Breath(g));
    if (L.chase) this.parts.push(new Gobstopper(L));
    if (L.boss) { const b = new { king: King, queen: Queen, bull: Bull, chill: Chill, gobbler: Gobbler }[L.boss.kind](L, k); b.attach(this.root); this.parts.push(b); }
    for (const p of this.parts) this.root.add(p.root);
  }
  update(S: SimState, t: number, dt: number, camX: number) { for (const p of this.parts) p.update(S, t, dt, camX); }
}
