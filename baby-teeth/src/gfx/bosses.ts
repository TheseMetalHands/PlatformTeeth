// The three candy bosses that guard the incisors: a toffee bull, a grudging ice lolly and a hungry gumball machine.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { BODY, BULL, CHILL, GOB, Level, T, bossPos, bossShots } from '../level';
import type { SimState } from '../sim';
import { dress, eyeGlow, gloss, slime, sugar } from './materials';
import { Kit, ball, eyes, h1, lumpy, mesh } from './props3';

const U = 1 / T;
type Pose = ReturnType<typeof bossPos>;
/** What the new bosses share: standing in the right place, flashing when hit, seeing stars and showing what they throw. */
abstract class Brute {
  root = new THREE.Group(); protected body = new THREE.Group(); protected shots: THREE.Object3D[] = []; protected dizzy = new THREE.Group(); private spin = 0;
  constructor(protected L: Level, k: Kit, stars: number) {
    for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; this.dizzy.add(mesh(new THREE.OctahedronGeometry(0.17, 0), new THREE.MeshStandardMaterial({ color: 0xffc62a, emissive: 0xffa410, emissiveIntensity: 1.1, roughness: 0.3 }), [Math.cos(a) * 0.95, 0, Math.sin(a) * 0.95])); }
    this.dizzy.position.y = stars; this.root.add(this.body, this.dizzy);
  }
  attach(o: THREE.Object3D) { o.add(...this.shots); }
  update(S: SimState, t: number, dt: number) {
    const b = this.L.boss!, q = bossPos(b, S.bossN, S.bossT, S.bossX), alive = S.bossHp > 0, hit = S.bossOn && S.bossInv > 0.1 && S.bossHp < b.hp, list = S.bossOn && alive ? bossShots(b, S.bossN, S.bossT, S.bossX, b.hp - S.bossHp) : [];
    this.shots.forEach((o, i) => { const d = list.find(s => s.i === i); o.visible = !!d; if (d) { o.position.set(d.x * U, -d.y * U, 0); this.turn(o, i, t); } });
    this.root.visible = alive && !(hit && Math.floor(t * 16) % 2); if (!alive) return;
    this.root.position.set(q.x * U, -q.y * U, 0); this.spin += dt * 4; this.dizzy.visible = S.bossOn && q.dizzy && b.kind !== 'gobbler'; this.dizzy.rotation.y = this.spin; this.pose(S, q, t, dt);
  }
  protected turn(o: THREE.Object3D, i: number, t: number) { o.rotation.set(t * 3 + i, t * 4 + i * 2, 0); }
  protected abstract pose(S: SimState, q: Pose, t: number, dt: number): void;
}
/** Candy-cane stripes running round a tube. */
const cane = () => dress(gloss(0xffffff, 0.14, { clearcoat: 1 }), { color: 'float a=atan(vOp.z,length(vOp.xy)-.52)/6.2832+atan(vOp.y,vOp.x)*1.3; float s=abs(fract(a*2.)-.5)*2.; diffuseColor.rgb=mix(vec3(.96,.94,.90),vec3(.86,.03,.07),smoothstep(.42,.52,s));', glow: 'totalEmissiveRadiance+=diffuseColor.rgb*.06;' });

/** The Toffee Bull: poured toffee with candy-cane horns and a gold ring through his nose. */
export class Bull extends Brute {
  private legs: THREE.Object3D[] = []; private head = new THREE.Group(); private tail = new THREE.Group(); private brows: THREE.Object3D[] = []; private lids: THREE.Object3D[] = []; private steam: THREE.Mesh[] = []; private yaw = 0; private lean = 0;
  constructor(L: Level, k: Kit) {
    super(L, k, 2.5);
    const toffee = dress(gloss(0x9a4410, 0.16, { clearcoat: 1, clearcoatRoughness: 0.08 }), { color: 'float n=fbm(vOp*2.2+vec3(0.,vOp.x*1.4,0.)); diffuseColor.rgb=mix(vec3(.17,.042,.008),vec3(.72,.29,.045),smoothstep(.2,.75,n)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.93,.58,.2),smoothstep(.60,.70,fbm(vOp*vec3(1.4,5.,1.4)+9.))*.7);', bump: 'fbm(vOp*3.)*.07', glow: 'totalEmissiveRadiance+=diffuseColor.rgb*(.05+.5*pow(1.-ndv,2.5));' });
    const cream = gloss(0xffdfae, 0.3), b = this.body;
    b.add(mesh(lumpy(0.86, 3, 0.04, 6), toffee, [-0.3, 1.02, 0], [1.28, 0.88, 0.86]), mesh(lumpy(0.66, 5, 0.04, 5), toffee, [0.36, 1.3, 0], [1.05, 0.9, 1]));                 // barrel and shoulders
    for (let i = 0; i < 7; i++) b.add(mesh(ball, toffee, [-0.95 + i * 0.27, 0.46 + h1(i) * 0.1, 0.48 - h1(i * 3) * 0.2], [0.1, 0.2 + h1(i * 5) * 0.14, 0.1]));   // drips
    for (const [x, z] of [[-0.9, 0.36], [-0.8, -0.38], [0.42, 0.4], [0.5, -0.36]]) { const l = new THREE.Group(); l.position.set(x, 0.66, z); l.add(mesh(new THREE.CapsuleGeometry(0.17, 0.34, 8, 18), toffee, [0, -0.28, 0]), mesh(new RoundedBoxGeometry(0.4, 0.2, 0.38, 5, 0.08), k.ink, [0.03, -0.56, 0])); this.legs.push(l); b.add(l); }
    const h = this.head; h.position.set(0.98, 1.22, 0); h.add(mesh(lumpy(0.55, 8, 0.03, 5), toffee, [0, 0.06, 0], [0.95, 0.98, 1]), mesh(ball, cream, [0.36, -0.2, 0], [0.36, 0.3, 0.42]));
    for (const s of [-1, 1]) {
      h.add(mesh(ball, k.ink, [0.68, -0.14, s * 0.15], [0.05, 0.075, 0.06], false)); const e = new THREE.Group(); e.position.set(0.4, 0.24, s * 0.24); e.rotation.y = 0.25 * -s; e.add(mesh(ball, k.white, [0, 0, 0], [0.12, 0.17, 0.15]), mesh(ball, k.ink, [0.09, -0.02, 0], [0.05, 0.09, 0.08], false)); h.add(e);
      const brow = mesh(new RoundedBoxGeometry(0.2, 0.11, 0.36, 4, 0.05), k.ink, [0.46, 0.42, s * 0.24]); brow.rotation.x = s * 0.45; brow.userData.s = s; this.brows.push(brow); h.add(brow);
      const lid = mesh(new THREE.SphereGeometry(1.1, 20, 12, 0, 6.283, 0, 1.5), toffee, [0.4, 0.24, s * 0.24], [0.13, 0.18, 0.16]); this.lids.push(lid); h.add(lid);
      const horn = new THREE.Group(), curve = new THREE.TorusGeometry(0.52, 0.12, 16, 40, 2.1); horn.position.set(-0.02, 0.36, s * 0.32); const c = mesh(curve, cane(), [0, 0.5, 0]); c.rotation.z = -1.75; horn.add(c); const end = new THREE.Vector3(Math.cos(2.1 - 1.75) * 0.52, 0.5 + Math.sin(2.1 - 1.75) * 0.52, 0); const tip = mesh(ball, k.white, [end.x, end.y, 0], [0.12, 0.16, 0.12]); horn.add(tip); horn.rotation.x = s * 0.5; h.add(horn);
      const ear = mesh(ball, toffee, [-0.1, 0.22, s * 0.6], [0.12, 0.1, 0.24]); ear.rotation.x = s * 0.4; h.add(ear);
      const puff = mesh(ball, new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, depthWrite: false }), [0.8, -0.14, s * 0.16], 0.1, false); this.steam.push(puff); h.add(puff);
    }
    const ring = mesh(new THREE.TorusGeometry(0.15, 0.036, 12, 32), k.gold, [0.7, -0.33, 0]); ring.rotation.y = Math.PI / 2; h.add(ring); b.add(h);
    const wrap = sugar(0xff5a55), t = this.tail; t.position.set(-1.35, 1.2, 0); t.add(mesh(new THREE.CapsuleGeometry(0.06, 0.4, 6, 12), toffee, [-0.18, 0.08, 0])); t.children[0].rotation.z = 1.2; for (let i = 0; i < 7; i++) { const f = mesh(new THREE.ConeGeometry(0.13, 0.42, 4), wrap, [-0.52, 0.2, 0]); f.scale.z = 0.3; f.rotation.set(0, 0, 0.6 + i * 0.32); f.position.x += Math.cos(0.6 + i * 0.32 + 1.57) * 0.2; f.position.y += Math.sin(0.6 + i * 0.32 + 1.57) * 0.2; t.add(f); } b.add(t);
    for (let i = 0; i < 4; i++) this.shots.push(mesh(new RoundedBoxGeometry(0.66, 0.5, 0.56, 5, 0.12), toffee));
  }
  protected pose(S: SimState, q: Pose, t: number, dt: number) {
    const on = S.bossOn, s = S.bossT, run = on && q.air ? 1 : 0, wind = on && s < BULL.wind ? s / BULL.wind : 0, since = s - BULL.wind - BULL.run, crash = since > 0 && since < 0.5 ? Math.exp(-since * 8) * Math.cos(since * 26) : 0, dizzy = on && q.dizzy, k = Math.min(1, dt * 9 + 0.001);
    this.yaw += ((q.dir < 0 ? Math.PI + 0.5 : -0.5) - this.yaw) * k; this.body.rotation.y = this.yaw;
    this.lean += ((run ? -0.16 : wind ? 0.1 * wind : dizzy ? 0.1 : 0) - this.lean) * k; this.body.rotation.z = this.lean + (dizzy ? Math.sin(t * 5) * 0.05 : 0); this.body.scale.set(1 - crash * 0.28, 1 + crash * 0.2 + Math.sin(t * 3) * 0.012, 1 + crash * 0.12);
    this.body.position.y = run ? Math.abs(Math.sin(t * 17)) * 0.16 : 0;
    this.legs.forEach((l, i) => { l.rotation.z = run ? Math.sin(t * 17 + (i < 2 ? 0 : 2.4) + (i % 2) * 0.5) * 0.95 : wind && i === 2 ? Math.sin(t * 13) * 0.6 + 0.2 : dizzy ? (i < 2 ? -0.35 : 0.35) : 0; });
    this.head.rotation.z = (run ? -0.5 : -0.35 * wind) + (dizzy ? Math.sin(t * 4) * 0.22 : Math.sin(t * 2) * 0.03); this.tail.rotation.x = Math.sin(t * (run ? 14 : 4)) * 0.4;
    for (const b of this.brows) b.rotation.x = b.userData.s * (dizzy ? -0.45 : 0.45); for (const l of this.lids) l.rotation.z = dizzy ? 0.15 : 0.75;
    this.steam.forEach((p, i) => { const a = (t * 2.4 + i * 0.5) % 1, m = (p.material as THREE.MeshStandardMaterial); p.visible = !!wind || !!run; p.position.x = 0.78 + a * 0.9; p.position.y = -0.14 + a * 0.25; p.scale.setScalar(0.07 + a * 0.2); m.opacity = 0.55 * (1 - a); });
  }
}

/** The Big Chill: an ice lolly on a stick, with a cap of snow and a very bad mood. */
export class Chill extends Brute {
  private lids: THREE.Object3D[] = []; private brows: THREE.Object3D[] = []; private mouth: THREE.Object3D; private shadow: THREE.Mesh; private tilt = 0; private lx = 0;
  constructor(L: Level, k: Kit) {
    super(L, k, 3.35);
    const ice = dress(new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.13, clearcoat: 1, clearcoatRoughness: 0.12, transmission: 0, ior: 1.31 }), {
      color: 'float y=vOp.y+.06*sin(vOp.x*5.)+.12*fbm(vOp*3.); vec3 c=mix(vec3(1.,.62,.10),vec3(.96,.10,.38),smoothstep(-.42,-.30,y)); c=mix(c,vec3(.06,.42,.90),smoothstep(.22,.36,y)); float fr=smoothstep(.55,.78,fbm(vOp*5.)); diffuseColor.rgb=mix(c*(.65+.6*fbm(vOp*2.4)),vec3(.86,.95,1.),fr*.55);',
      bump: 'fbm(vOp*6.)*.03+vn(vOp*19.)*.008', glow: 'totalEmissiveRadiance+=diffuseColor.rgb*(.12+.55*pow(1.-ndv,2.2));' });
    const snow = dress(gloss(0xf4fbff, 0.7), { bump: 'vn(vOp*24.)*.03', glow: 'totalEmissiveRadiance+=vec3(.20,.30,.42)*(.25+.7*pow(1.-ndv,2.));' }), icicle = new THREE.MeshPhysicalMaterial({ color: 0xbdeaff, roughness: 0.06, clearcoat: 1, emissive: 0x2a7fb0, emissiveIntensity: 0.45 }), b = this.body;
    const shape = new THREE.Shape(), w = 0.78, lo = -0.95, hi = 0.35; shape.moveTo(-w + 0.16, lo); shape.lineTo(w - 0.16, lo); shape.quadraticCurveTo(w, lo, w, lo + 0.16); shape.lineTo(w, hi); shape.absarc(0, hi, w, 0, Math.PI, false); shape.lineTo(-w, lo + 0.16); shape.quadraticCurveTo(-w, lo, -w + 0.16, lo);
    const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.5, bevelEnabled: true, bevelSize: 0.14, bevelThickness: 0.18, bevelSegments: 8, curveSegments: 36 }); geo.translate(0, 0, -0.25); const lolly = new THREE.Group(); lolly.position.y = 1.72; lolly.scale.set(1.05, 1.2, 1.05); b.add(lolly); lolly.add(mesh(geo, ice));
    for (const x of [-0.36, 0.36]) lolly.add(mesh(new THREE.CapsuleGeometry(0.09, 0.85, 6, 14), dress(gloss(0xffffff, 0.2), { color: 'diffuseColor.rgb=vec3(.75,.9,1.);', glow: 'totalEmissiveRadiance+=vec3(.12,.2,.3);' }), [x, -0.35, 0.36], [0.55, 1, 0.5]));   // the ridges of the mould
    b.add(mesh(new RoundedBoxGeometry(0.34, 0.95, 0.16, 5, 0.07), k.wood, [0, 0.36, 0]));
    for (let i = 0; i < 15; i++) { const a = i / 14 * Math.PI, r = 0.88; lolly.add(mesh(ball, snow, [Math.cos(a) * r * 0.97, 0.42 + Math.sin(a) * r * 0.86, 0.06 + Math.sin(i * 2.1) * 0.14], [0.22 + h1(i) * 0.1, 0.17 + h1(i * 3) * 0.09, 0.42])); }
    for (let i = 0; i < 9; i++) { const x = (i - 4) * 0.2, c = mesh(new THREE.ConeGeometry(0.075, 0.3 + h1(i * 7) * 0.32, 8), icicle, [x, -1.2 - h1(i * 7) * 0.1, 0.16 * (i % 2 ? 1 : -0.6)]); c.rotation.x = Math.PI; if (Math.abs(x) > 0.12) lolly.add(c); }
    const ey = eyes(k, 0.3, 0.23, snow); ey.position.set(0, 0.22, 0.42); lolly.add(ey); ey.children.forEach(e => this.lids.push(e.children[e.children.length - 1]));
    for (const s of [-1, 1]) { const m = mesh(new RoundedBoxGeometry(0.44, 0.13, 0.16, 4, 0.05), snow, [s * 0.32, 0.54, 0.62]); m.userData.s = s; this.brows.push(m); lolly.add(m); }
    const mo = this.mouth = new THREE.Group(); mo.position.set(0, -0.26, 0.43); mo.add(mesh(ball, k.ink, [0, 0, 0], [0.34, 0.15, 0.07], false)); for (let i = 0; i < 6; i++) { const c = mesh(new THREE.ConeGeometry(0.05, 0.13, 6), icicle, [(i - 2.5) * 0.1, i % 2 ? 0.07 : -0.06, 0.06]); if (i % 2) c.rotation.x = Math.PI; mo.add(c); } lolly.add(mo);
    for (let i = 0; i < 4; i++) { const g = new THREE.Group(), c = mesh(new THREE.ConeGeometry(0.17, 0.78, 7), icicle); c.rotation.z = -Math.PI / 2; g.add(c); this.shots.push(g); }
    this.shadow = mesh(new THREE.CircleGeometry(1, 40), new THREE.MeshBasicMaterial({ color: 0x8fe4ff, transparent: true, opacity: 0.4, depthWrite: false, blending: THREE.AdditiveBlending }), [0, 0, 0], 1, false); this.shadow.rotation.x = -Math.PI / 2;
  }
  attach(o: THREE.Object3D) { super.attach(o); o.add(this.shadow); }
  update(S: SimState, t: number, dt: number) {
    super.update(S, t, dt); const b = this.L.boss!, q = bossPos(b, S.bossN, S.bossT, S.bossX), h = (b.y - q.y) * U; this.shadow.visible = S.bossOn && S.bossHp > 0 && h > 0.1;
    const lock = S.bossT > CHILL.hover, r = lock ? 0.95 + Math.sin(t * 40) * 0.08 : 0.7; this.shadow.position.set(q.x * U, -b.y * U + 0.04, 0.05); this.shadow.scale.set(r, r * 0.75, 1); (this.shadow.material as THREE.MeshBasicMaterial).opacity = lock ? 0.75 : 0.35;   // where it will land
  }
  protected turn(o: THREE.Object3D, i: number, t: number) { const s = i % 2 ? 1 : -1; o.rotation.set(0, 0, s > 0 ? -t * 9 : t * 9); }
  protected pose(S: SimState, q: Pose, t: number, dt: number) {
    const on = S.bossOn, s = S.bossT, at = CHILL.hover + CHILL.shake, stuck = on && q.dizzy, since = s - at - CHILL.drop, land = since > 0 && since < 0.6 ? Math.exp(-since * 7) * Math.cos(since * 24) : 0, shake = on && s > CHILL.hover && s < at;
    this.tilt += ((stuck || shake ? 0 : Math.max(-0.35, Math.min(0.35, (this.lx - q.x) * 0.05))) - this.tilt) * Math.min(1, dt * 8); this.lx = q.x; const b = this.body;
    b.position.set(shake ? Math.sin(t * 70) * 0.07 : 0, stuck ? -0.32 : on ? Math.sin(t * 3) * 0.08 : Math.sin(t * 2) * 0.12, 0); b.rotation.z = this.tilt + (stuck ? Math.sin(t * 13) * 0.07 : 0); b.rotation.y = stuck ? Math.sin(t * 3) * 0.12 : Math.sin(t * 1.3) * 0.2; b.scale.set(1 + land * 0.16, 1 - land * 0.24 + (shake ? 0.06 : 0), 1 + land * 0.16);
    for (const m of this.brows) m.rotation.z = m.userData.s * (stuck ? -0.35 : 0.38); for (const l of this.lids) l.rotation.x = stuck ? -0.25 : 0.4; this.mouth.scale.set(stuck ? 0.6 : 1, stuck ? 1.7 + Math.sin(t * 11) * 0.3 : shake ? 1.6 : 1, 1);
  }
}

/** The Gumball Gobbler: a gumball machine that wants something else to eat. */
export class Gobbler extends Brute {
  private lip: THREE.Object3D; private jaw: THREE.Object3D; private throat: THREE.Mesh; private balls: THREE.InstancedMesh; private top: THREE.Object3D; private lids: THREE.Object3D[] = []; private brows: THREE.Object3D[] = []; private feet: THREE.Object3D[] = []; private wisps: THREE.Mesh[] = []; private yaw = 0; private open = 0; private m = new THREE.Matrix4();
  constructor(L: Level, k: Kit) {
    super(L, k, 3.4);
    const red = dress(gloss(0xe01525, 0.15, { clearcoat: 1, clearcoatRoughness: 0.05 }), { color: 'float ch=smoothstep(.60,.72,fbm(vOp*4.+3.)); diffuseColor.rgb=mix(vec3(.80,.018,.035),vec3(.36,.02,.03),ch);', glow: 'totalEmissiveRadiance+=vec3(.5,.03,.05)*(.06+.6*pow(1.-ndv,2.5));' }), tooth = gloss(0xffe9b0, 0.3), b = this.body, colours = [0xee1a29, 0xffc21f, 0x12b5aa, 0x8a4dff, 0xff6fae, 0xf6f2ff, 0x4fc13a];
    const curve = new THREE.SplineCurve([[0, 0.1], [0.82, 0.1], [0.98, 0.2], [0.96, 0.34], [0.8, 0.5], [0.8, 1.25], [0.9, 1.42], [0.88, 1.52], [0, 1.54]].map(p => new THREE.Vector2(p[0], p[1]))).getPoints(60); b.add(mesh(new THREE.LatheGeometry(curve, 56), red));
    for (const [y, r] of [[0.28, 0.99], [1.47, 0.9]]) { const o = mesh(new THREE.TorusGeometry(r, 0.055, 12, 56), k.gold, [0, y, 0]); o.rotation.x = Math.PI / 2; b.add(o); }
    // The globe, packed with gumballs that jostle
    const n = 90; this.balls = new THREE.InstancedMesh(new THREE.SphereGeometry(0.16, 16, 12), gloss(0xffffff, 0.12, { clearcoat: 1 }), n); for (let i = 0; i < n; i++) this.balls.setColorAt(i, new THREE.Color(colours[i % 7])); this.balls.castShadow = true; this.balls.frustumCulled = false;
    const globe = new THREE.Group(); globe.position.y = 2.2; globe.add(this.balls, mesh(new THREE.SphereGeometry(0.88, 48, 32), dress(new THREE.MeshPhysicalMaterial({ color: 0xe8fbff, roughness: 0.03, clearcoat: 1, transparent: true, opacity: 0.22, depthWrite: false }), { glow: 'totalEmissiveRadiance+=vec3(.75,.95,1.)*(.15+4.5*pow(1.-ndv,2.6));' }), [0, 0, 0], 1, false)); b.add(globe);
    const top = this.top = new THREE.Group(); top.position.y = 2.98; top.add(mesh(new THREE.SphereGeometry(0.52, 36, 14, 0, 6.283, 0, 1.35), red, [0, -0.12, 0], [1, 0.6, 1]), mesh(ball, k.gold, [0, 0.27, 0], 0.12)); const rim = mesh(new THREE.TorusGeometry(0.51, 0.05, 10, 40), k.gold, [0, -0.06, 0]); rim.rotation.x = Math.PI / 2; top.add(rim); b.add(top);
    // Face, on the front of the base
    const ey = eyes(k, 0.3, 0.21, red); ey.position.set(0, 1.42, 0.8); b.add(ey); ey.children.forEach(e => this.lids.push(e.children[e.children.length - 1]));
    for (const s of [-1, 1]) { const w = mesh(new RoundedBoxGeometry(0.42, 0.11, 0.14, 4, 0.05), k.ink, [s * 0.31, 1.7, 0.92]); w.userData.s = s; this.brows.push(w); b.add(w); }
    this.throat = mesh(ball, new THREE.MeshStandardMaterial({ color: 0x1a0208, emissive: 0xff2a6a, emissiveIntensity: 0, roughness: 0.5 }), [0, 0.82, 0.6], [0.5, 0.1, 0.32], false); b.add(this.throat);
    const teeth = (up: number) => { const g = new THREE.Group(), l = mesh(new THREE.TorusGeometry(0.5, 0.07, 12, 40, Math.PI), k.gold, [0, 0, 0], [1, 0.28, 1]); if (up < 0) l.rotation.z = Math.PI; g.add(l); for (let i = 0; i < 6; i++) { const u = (i - 2.5) * 0.15, c = mesh(new THREE.ConeGeometry(0.075, 0.2, 6), tooth, [u, up * (0.04 + 0.1 * Math.sqrt(1 - (u / 0.5) ** 2)) - up * 0.06, 0.02]); if (up > 0) c.rotation.x = Math.PI; g.add(c); } g.position.set(0, 0.82, 0.86); return g; };
    this.lip = teeth(1); this.jaw = teeth(-1); b.add(this.lip, this.jaw);
    for (const s of [-1, 1]) { const f = mesh(ball, k.ink, [s * 0.48, 0.1, 0.25], [0.36, 0.16, 0.44]); this.feet.push(f); b.add(f); const dial = new THREE.Group(); dial.position.set(s * 0.86, 0.95, 0.1); dial.rotation.y = s * 1.57; dial.add(mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.08, 28), k.gold)); dial.children[0].rotation.x = Math.PI / 2; dial.add(mesh(new RoundedBoxGeometry(0.34, 0.09, 0.1, 4, 0.03), k.gold, [0, 0, 0.08])); b.add(dial); }
    for (let i = 0; i < 3; i++) this.shots.push(mesh(new THREE.SphereGeometry(0.42, 32, 24), gloss([0xffc21f, 0x12b5aa, 0x8a4dff][i], 0.1, { clearcoat: 1, emissive: [0x5a3a00, 0x003a36, 0x24106a][i], emissiveIntensity: 0.5 })));
    // Rings of air being sucked in
    for (let i = 0; i < 5; i++) this.wisps.push(mesh(new THREE.TorusGeometry(1, 0.03, 8, 48), new THREE.MeshBasicMaterial({ color: 0xffd3e4, transparent: true, opacity: 0.4, depthWrite: false, blending: THREE.AdditiveBlending }), [0, 0, 0], 1, false));
  }
  attach(o: THREE.Object3D) { super.attach(o); o.add(...this.wisps); }
  update(S: SimState, t: number, dt: number) {
    super.update(S, t, dt); const b = this.L.boss!, q = bossPos(b, S.bossN, S.bossT, S.bossX), sip = S.bossOn && S.bossHp > 0 && q.dizzy;
    this.wisps.forEach((w, i) => { const a = 1 - (t * 1.1 + i / 5) % 1; w.visible = sip; w.position.set(q.x * U + q.dir * (0.9 + a * 6), -q.y * U + 0.85 + Math.sin(t * 5 + i) * 0.05, 0.2); w.rotation.y = Math.PI / 2 - 0.35 * q.dir; w.scale.setScalar(0.3 + a * 0.75); (w.material as THREE.MeshBasicMaterial).opacity = 0.55 * Math.sin(a * Math.PI); });
  }
  protected pose(S: SimState, q: Pose, t: number, dt: number) {
    const on = S.bossOn, s = S.bossT, wide = on && q.dizzy, spit = on ? GOB.balls.reduce((m, b) => Math.max(m, s > b - 0.28 && s < b + 0.18 ? Math.sin((s - b + 0.28) / 0.46 * Math.PI) : 0), 0) : 0, k = Math.min(1, dt * 12 + 0.001);
    this.open += ((wide ? 1 : spit * 0.6) - this.open) * k; this.yaw += ((q.air ? 0 : q.dir * 0.85) - this.yaw) * Math.min(1, dt * 7 + 0.001); const b = this.body, o = this.open, hopping = q.air;
    b.rotation.y = this.yaw; b.rotation.z = hopping ? -q.dir * 0.12 : Math.sin(t * 2.2) * 0.025; b.scale.set(1 + spit * 0.08 - (hopping ? 0.05 : 0), 1 - spit * 0.1 + (hopping ? 0.08 : 0) + (wide ? Math.sin(t * 22) * 0.015 : 0), 1 + spit * 0.08);
    this.throat.scale.y = 0.08 + o * 0.36; (this.throat.material as THREE.MeshStandardMaterial).emissiveIntensity = o * (0.55 + Math.sin(t * 9) * 0.15); this.lip.position.y = 0.86 + o * 0.27; this.jaw.position.y = 0.8 - o * 0.3; this.top.position.y = 2.98 + Math.max(0, spit) * 0.16 + (wide ? Math.abs(Math.sin(t * 16)) * 0.08 : 0); this.top.rotation.z = wide ? Math.sin(t * 16) * 0.08 : 0;
    for (const w of this.brows) w.rotation.z = w.userData.s * 0.35; for (const l of this.lids) l.rotation.x = wide ? -0.3 : 0.38; this.feet.forEach((f, i) => { f.position.y = 0.1 + (hopping ? -0.05 : 0); f.rotation.x = hopping ? 0.4 : Math.sin(t * 6 + i * 3) * 0.03; });
    const jig = (wide || spit || hopping) ? 1 : 0.12; for (let i = 0; i < this.balls.count; i++) { const y = -0.68 + 0.95 * (i / this.balls.count), r = Math.sqrt(Math.max(0, 0.7 * 0.7 - y * y)) * Math.sqrt(h1(i * 3 + 1)), a = i * 2.39996; this.m.makeTranslation(Math.cos(a) * r, y + Math.abs(Math.sin(t * 13 + i * 1.7)) * 0.09 * jig, Math.sin(a) * r); this.balls.setMatrixAt(i, this.m); } this.balls.instanceMatrix.needsUpdate = true;
  }
}
