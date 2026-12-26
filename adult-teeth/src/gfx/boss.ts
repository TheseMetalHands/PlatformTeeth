// The four bosses. They share the marks on the floor, the stars and the way they fall over; each builds its own body.
import * as THREE from 'three';
import type { Boss, BossKind } from '../level';
import { AIM, BOSS_R as RADII, BossState, DIZZY, LEAP, State } from '../sim';
import { gobSkin } from './gear';
import { cotton, dress, eyeGlow, gloss, gold, ink, tartarRock } from './materials';
import { ball, lumpy, mesh } from './models';

/** Colours for splashes, health bars and spat blobs. */
export const BOSS_COLS: Record<BossKind, { bits: string[]; bar: [string, string]; shot: number; flash: string }> = {
  roast: { bits: ['#6b3a1c', '#b87a45', '#fff'], bar: ['#ffc98a', '#a5521c'], shot: 0xb8662a, flash: '#ffd9a0' }, gob: { bits: ['#f0304c', '#fff', '#1fa8d8', '#ffc21f'], bar: ['#ff9ab0', '#d01c48'], shot: 0xff5a86, flash: '#ffc4d4' },
  crud: { bits: ['#a06a38', '#6b4a68', '#d9a873'], bar: ['#c9a0ff', '#6a2fb0'], shot: 0xa06ad8, flash: '#dcc0ff' }, drill: { bits: ['#cfe8f4', '#7fe8ff', '#fff'], bar: ['#a8f4ff', '#1887a8'], shot: 0x5fe0ff, flash: '#b8f4ff' },
};
interface Body { /** Moves whatever is special to this boss. */ move: (s: BossState, t: number, dt: number, rage: number) => void; /** How far it tips over when dizzy, and where that leaves it. */ fall: number; sunk: [y: number, z: number]; stars: number; lids: THREE.Mesh[]; mouth: THREE.Mesh | null; lidY: number; lidSlope: number; }

const eye = (x: number, y: number, z: number, r: number, turn: number, glow = 0xffffff, white: THREE.Material = gloss(0xffffff, 0.25)) => { const e = new THREE.Group(), s = Math.sign(x) || 1; e.position.set(x, y, z); e.rotation.y = turn; e.add(mesh(ball, white, [0, 0, 0], [r, r * 1.16, r * 0.66]), mesh(ball, ink(), [-s * r * 0.2, -0.02, r * 0.47], [r * 0.45, r * 0.56, r * 0.28]), mesh(ball, eyeGlow(glow), [-s * r * 0.2 - r * 0.1, r * 0.25, r * 0.75], r * 0.13, false)); return e; };
const brows = (b: THREE.Group, x: number, y: number, z: number, size: number, m: THREE.Material) => [-1, 1].map(s => { const o = mesh(new THREE.CapsuleGeometry(size * 0.2, size, 6, 14), m, [s * x, y, z]); b.add(o); return o; });

/** A coffee bean the size of a boulder, with a crema moustache and an espresso cup for a crown. */
function roast(who: THREE.Group, b: THREE.Group): Body {
  const hide = dress(gloss(0x5a2b12, 0.34), { color: 'diffuseColor.rgb*=mix(vec3(.6,.52,.5),vec3(1.5,1.35,1.15),fbm(vOp*3.)); float s=abs(vOp.x+sin(vOp.y*3.2)*.09); diffuseColor.rgb*=mix(1.,.18+.82*smoothstep(.03,.11,s),step(vOp.z,.1)+step(.72,vOp.y));', bump: 'fbm(vOp*5.)*.05', glow: 'totalEmissiveRadiance+=diffuseColor.rgb*(.22+.8*pow(1.-ndv,2.));' }), white = gloss(0xffffff, 0.25), black = ink(), feet: THREE.Mesh[] = [], steam: THREE.Mesh[] = [];
  b.add(mesh(ball, hide, [0, 1.6, 0], [1.42, 1.6, 1.4]), mesh(ball, gloss(0xa8693a, 0.45), [0, 1.15, 0.42], [0.95, 0.9, 1.02]));
  for (const s of [-1, 1]) {
    b.add(eye(s * 0.47, 2.08, 1.06, 0.36, s * 0.3)); const tash = new THREE.Group(), foam = cotton(); for (let i = 0; i < 6; i++) tash.add(mesh(ball, foam, [s * (0.14 + i * 0.17), 1.5 - Math.sin(i * 0.62) * 0.13 + (i > 3 ? (i - 3) * 0.12 : 0), 1.42 - i * i * 0.028], 0.25 - i * 0.026)); b.add(tash);
    const f = mesh(ball, black, [s * 0.62, 0.2, 0.2], [0.42, 0.24, 0.62]); feet.push(f); who.add(f); b.add(mesh(ball, hide, [s * 1.62, 1.35, 0.3], [0.36, 0.36, 0.36]));
  }
  const mouth = mesh(ball, gloss(0x3a0a10, 0.4), [0, 1.13, 1.38], [0.36, 0.14, 0.12], false); b.add(mouth);
  const cup = new THREE.Group(); cup.position.set(0, 3.08, 0); cup.rotation.z = -0.14; const rim = mesh(new THREE.TorusGeometry(0.62, 0.05, 10, 40), gold(), [0, 0.62, 0]), ear = mesh(new THREE.TorusGeometry(0.22, 0.06, 10, 24), white, [0.68, 0.32, 0]), top = mesh(new THREE.CircleGeometry(0.57, 36), gloss(0x6b3514, 0.15), [0, 0.54, 0], 1, false); rim.rotation.x = Math.PI / 2; top.rotation.x = -Math.PI / 2; cup.add(mesh(new THREE.CylinderGeometry(0.62, 0.42, 0.64, 36, 1), white, [0, 0.3, 0]), mesh(new THREE.CylinderGeometry(0.85, 0.7, 0.09, 40), white, [0, -0.04, 0]), rim, ear, top); b.add(cup);
  for (let i = 0; i < 4; i++) { const s = new THREE.Mesh(ball, new THREE.MeshBasicMaterial({ color: 0xfff3e6, transparent: true, opacity: 0.2, depthWrite: false })); steam.push(s); b.add(s); } let roll = 0;
  return { fall: -1.32, sunk: [1.15, 1.1], stars: 3, mouth, lids: brows(b, 0.5, 2.52, 1.12, 0.62, black), lidY: 2.52, lidSlope: 0.42, move: (s, t, dt, rage) => {
    const m = s.mood; roll += dt * (m === 'charge' ? 24 : m === 'aim' ? 34 : 0); feet.forEach((f, i) => { const a = roll + i * Math.PI; f.visible = m !== 'dizzy'; f.position.y = 0.2 + Math.max(0, Math.sin(a)) * 0.35; f.position.z = 0.2 + Math.cos(a) * 0.4 * +(m === 'charge' || m === 'aim'); });
    steam.forEach((o, i) => { const u = (t * (0.5 + rage * 0.35) + i / 4) % 1, r = 0.15 + u * 0.36; o.position.set(Math.sin(t * 2 + i * 2) * 0.16, 3.7 + u * 1.5, Math.cos(t * 1.7 + i) * 0.16); o.scale.setScalar(r); (o.material as THREE.MeshBasicMaterial).opacity = 0.24 * Math.sin(u * Math.PI); });
  } };
}
/** A gobstopper with a crown and a temper. Its face stays put while the ball behind it spins. */
function gob(_: THREE.Group, b: THREE.Group): Body {
  const skin = gobSkin(), orb = mesh(ball, skin, [0, 1.6, 0], 1.6), g = gold(), spin = new THREE.Quaternion(), face = new THREE.Group(); b.add(orb, face);
  face.add(eye(-0.5, 1.95, 1.34, 0.4, -0.32), eye(0.5, 1.95, 1.34, 0.4, 0.32)); const mouth = mesh(ball, gloss(0x4a0618, 0.35), [0, 1.12, 1.5], [0.5, 0.14, 0.14], false); face.add(mouth); for (const x of [-0.26, 0.26]) { const t = mesh(new THREE.BoxGeometry(0.17, 0.2, 0.09), gloss(0xffffff), [x, 1.2, 1.6]); face.add(t); }
  for (const s of [-1, 1]) b.add(mesh(ball, gloss(0xffffff, 0.3), [s * 1.75, 1.35, 0.35], 0.38), mesh(new THREE.TorusGeometry(0.3, 0.09, 10, 24), g, [s * 1.66, 1.36, 0.24]));
  const crown = new THREE.Group(); crown.position.y = 3.12; crown.rotation.z = 0.12; crown.add(mesh(new THREE.CylinderGeometry(0.86, 0.8, 0.36, 40, 1, true), g, [0, 0, 0])); (g as THREE.MeshPhysicalMaterial).side = THREE.DoubleSide; for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2, c = mesh(new THREE.ConeGeometry(0.27, 0.62, 4), g, [Math.cos(a) * 0.82, 0.42, Math.sin(a) * 0.82]); crown.add(c, mesh(ball, gloss(i % 2 ? 0xf0304c : 0x1fa8d8, 0.1), [Math.cos(a) * 0.84, 0.78, Math.sin(a) * 0.84], 0.14)); } b.add(crown);
  return { fall: -0.55, sunk: [0, 0.2], stars: 3.6, mouth, lids: brows(face, 0.52, 2.48, 1.32, 0.56, ink()), lidY: 2.48, lidSlope: 0.46, move: (s, _t, dt) => { const v = s.mood === 'charge' ? 11 : s.mood === 'aim' ? 24 : s.mood === 'dizzy' ? 1.5 : 0; if (v) orb.quaternion.premultiply(spin.setFromAxisAngle(new THREE.Vector3(1, 0, 0), v * dt)); } };
}
/** A lump of tartar who thinks he is a vampire. */
function crud(_: THREE.Group, b: THREE.Group): Body {
  const rock = tartarRock(), black = ink(), red = gloss(0xb01030, 0.45, { side: THREE.DoubleSide }), cloth = gloss(0x24102e, 0.6, { side: THREE.DoubleSide }), white = gloss(0xffffff, 0.25);
  b.add(mesh(lumpy(1.55, 5, 0.08), rock, [0, 1.35, 0], [1.3, 1.0, 1.2]), mesh(lumpy(1.05, 2, 0.06), rock, [0, 2.62, 0.05], [1.05, 0.95, 1])); for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; b.add(mesh(lumpy(0.7, i, 0.09), rock, [Math.cos(a) * 1.75, 0.25, Math.sin(a) * 1.65], [1.1, 0.7, 1])); }
  // A high collar and the cape hanging from it, open at the front
  const lathe = (pts: [number, number][], m: THREE.Material) => mesh(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), 48, 0.75, Math.PI * 2 - 1.5), m); b.add(lathe([[1.0, 2.0], [1.25, 2.5], [1.62, 3.35]], red), lathe([[1.06, 1.98], [1.31, 2.5], [1.68, 3.37]], cloth)); const cape = lathe([[1.1, 2.2], [1.75, 1.7], [2.05, 0.9], [2.35, 0.05]], cloth); b.add(cape); b.add(mesh(ball, gold(), [0, 1.98, 1.12], 0.22), mesh(ball, gloss(0xe01038, 0.05), [0, 1.98, 1.27], 0.13));
  b.add(eye(-0.38, 2.78, 0.86, 0.3, -0.25, 0xffe03a, gloss(0xfff0a8, 0.25)), eye(0.38, 2.78, 0.86, 0.3, 0.25, 0xffe03a, gloss(0xfff0a8, 0.25))); const mouth = mesh(ball, gloss(0x30061a, 0.4), [0, 2.24, 1.0], [0.42, 0.14, 0.14], false); b.add(mouth); for (const s of [-1, 1]) { const f = mesh(new THREE.ConeGeometry(0.09, 0.34, 10), white, [s * 0.22, 2.12, 1.12]); f.rotation.x = Math.PI; b.add(f); b.add(mesh(new THREE.ConeGeometry(0.2, 0.5, 8), black, [s * 0.32, 3.55, 0.1])); } const hair = mesh(ball, black, [0, 3.2, -0.12], [0.98, 0.52, 0.95]); b.add(hair, mesh(new THREE.ConeGeometry(0.22, 0.5, 12), black, [0, 3.18, 0.8], [1, 1, 0.5])); b.children[b.children.length - 1].rotation.x = Math.PI * 0.92;
  return { fall: -0.5, sunk: [-0.35, 0.3], stars: 3.9, mouth, lids: brows(b, 0.4, 3.14, 0.92, 0.44, black), lidY: 3.14, lidSlope: 0.5, move: (s, t) => { const f = s.mood === 'leap' ? 1.35 : 1 + Math.sin(t * 2.2) * 0.02; cape.scale.set(f, 1, f); } };
}
/** A dentist's drill with nobody holding it. It hovers point down. */
function drill(who: THREE.Group, b: THREE.Group): Body {
  const steel = new THREE.MeshPhysicalMaterial({ color: 0xcfdbe4, metalness: 0.9, roughness: 0.22, clearcoat: 0.6, emissive: 0x24343c, emissiveIntensity: 0.5 }), teal = gloss(0x14a8b8, 0.25), black = ink(), bit = new THREE.Group(), head = new THREE.Group(); b.add(head, bit);
  // The tip, with a groove winding up it
  const cut = dress(new THREE.MeshPhysicalMaterial({ color: 0xe8f0f4, metalness: 0.95, roughness: 0.18, emissive: 0x2a3a40, emissiveIntensity: 0.5 }), { color: 'float s=fract(vOp.y*2.4+atan(vOp.z,vOp.x)*.3183); diffuseColor.rgb*=mix(.28,1.,smoothstep(.05,.3,s));', bump: 'abs(fract(vOp.y*2.4+atan(vOp.z,vOp.x)*.3183)-.5)*.12' }); const cone = mesh(new THREE.ConeGeometry(0.5, 1.5, 36, 20), cut, [0, 0.75, 0]); cone.rotation.x = Math.PI; bit.add(cone, mesh(new THREE.CylinderGeometry(0.58, 0.5, 0.26, 36), gold(), [0, 1.6, 0]));
  head.add(mesh(new THREE.LatheGeometry(([[0, 1.66], [0.62, 1.7], [0.98, 1.95], [1.12, 2.5], [1.05, 3.1], [0.78, 3.55], [0.5, 3.75], [0, 3.78]] as [number, number][]).map(p => new THREE.Vector2(...p)), 48), steel), mesh(new THREE.TorusGeometry(1.1, 0.1, 12, 48), teal, [0, 2.2, 0]), mesh(new THREE.TorusGeometry(0.86, 0.09, 12, 48), teal, [0, 3.42, 0])); for (const i of [head.children.length - 1, head.children.length - 2]) head.children[i].rotation.x = Math.PI / 2;
  // The hose that nobody unplugged
  const hose = Array.from({ length: 12 }, (_, i) => { const o = mesh(ball, i % 2 ? teal : gloss(0x2b3440, 0.4), [0, 0, 0], 0.3 - i * 0.012); who.add(o); return o; }); const lamp = mesh(ball, new THREE.MeshBasicMaterial({ color: 0x9ff4ff }), [0, 3.1, 0.98], 0.2, false); head.add(lamp);
  head.add(eye(-0.44, 2.66, 0.92, 0.34, -0.35), eye(0.44, 2.66, 0.92, 0.34, 0.35)); const mouth = mesh(ball, gloss(0x20283a, 0.4), [0, 2.06, 1.0], [0.36, 0.12, 0.12], false); head.add(mouth); for (let i = -1; i <= 1; i++) head.add(mesh(new THREE.BoxGeometry(0.15, 0.12, 0.06), gloss(0xffffff), [i * 0.19, 2.1, 1.11]));
  return { fall: 0.16, sunk: [-0.75, 0], stars: 4, mouth, lids: brows(head, 0.46, 3.08, 0.86, 0.48, black), lidY: 3.08, lidSlope: 0.44, move: (s, t, dt) => {
    const m = s.mood, fast = m === 'dizzy' ? 2 : m === 'hang' || m === 'dive' ? 46 : 18; bit.rotation.y += fast * dt; head.position.x = m === 'hang' ? Math.sin(t * 70) * 0.05 : 0; (lamp.material as THREE.MeshBasicMaterial).color.set(m === 'hang' ? 0xff4a3a : 0x9ff4ff);
    hose.forEach((o, i) => { const u = i + 1; o.position.set(Math.sin(t * 1.6 - i * 0.4) * u * 0.07, (m === 'dizzy' ? 3 : 3.7) + u * 0.34 - (m === 'dizzy' ? u * u * 0.035 : 0), -u * 0.1 - u * u * 0.012); });
  } };
}
const BODIES: Record<BossKind, (who: THREE.Group, b: THREE.Group) => Body> = { roast, gob, crud, drill };

export class BossModel {
  root = new THREE.Group(); private who = new THREE.Group(); private body = new THREE.Group(); private form: Body; private stars = new THREE.Group(); private wave: THREE.Mesh; private mark: THREE.Mesh; private lane: THREE.Mesh; private tip = 0; private squash = 0; private gone = 0;
  constructor(private B: Boss) {
    const r = RADII[B.kind]; this.form = BODIES[B.kind](this.who, this.body);
    const g = gold(); for (let i = 0; i < 5; i++) this.stars.add(mesh(new THREE.OctahedronGeometry(0.2, 0), g, [Math.cos(i * 1.257) * 1.5, 0, Math.sin(i * 1.257) * 1.5])); this.who.add(this.body); if (B.kind === 'crud') { const l = new THREE.PointLight(0xffd8b0, 60, 9, 1.6); l.position.set(0, 4.6, 4.2); this.who.add(l); } this.root.add(this.who, this.stars); const c = new THREE.Color(BOSS_COLS[B.kind].bar[1]);
    this.wave = mesh(new THREE.TorusGeometry(1, 0.045, 10, 120), gloss(c, 0.12, { emissive: new THREE.Color(BOSS_COLS[B.kind].bar[0]), emissiveIntensity: 0.55 }), [0, 0, 0], 1, false); this.wave.rotation.x = Math.PI / 2; const flat = (c: number) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide });
    this.mark = new THREE.Mesh(new THREE.RingGeometry(r * 0.86, r * 1.1, 48), flat(0xff4030)); this.mark.rotation.x = -Math.PI / 2; const lg = new THREE.PlaneGeometry(r * 1.7, 1); lg.rotateX(-Math.PI / 2); lg.translate(0, 0, 0.5); this.lane = new THREE.Mesh(lg, flat(0xff4030)); this.root.add(this.wave, this.mark, this.lane);
  }
  update(S: State, t: number, dt: number) {
    const s = S.boss!, { B, form } = this, m = s.mood, k = (r: number) => Math.min(1, dt * r + 0.0005), w = this.who, rage = Math.min(2, B.hp - s.hp); this.gone = m === 'gone' ? this.gone + dt : 0; w.visible = this.gone < 0.5; if (m === 'gone' && this.gone === 0) this.gone = 0.001;
    w.position.set(s.x + (m === 'aim' ? Math.sin(t * 55) * 0.06 : 0), s.y + (B.kind === 'drill' && m === 'stalk' ? Math.sin(t * 5) * 0.12 : 0), s.z); const yaw = Math.atan2(s.fx, s.fz), d = Math.atan2(Math.sin(yaw - w.rotation.y), Math.cos(yaw - w.rotation.y)); w.rotation.y += d * k(12);
    const low = m === 'dizzy', want = low ? form.fall : m === 'charge' ? 0.42 : m === 'aim' ? -0.22 : m === 'skid' ? -0.35 : m === 'roar' ? -0.2 : 0; this.tip += (want - this.tip) * k(low ? 14 : 9); this.body.rotation.x = this.tip; this.body.position.y = low ? form.sunk[0] : 0; this.body.position.z = low ? form.sunk[1] : 0; if (low && B.kind !== 'roast') this.body.rotation.z = Math.sin(t * 6) * 0.07; else this.body.rotation.z = 0;
    const crouch = m === 'crouch' ? -0.3 * Math.sin(Math.min(1, s.t / 0.55) * Math.PI / 2) : m === 'leap' ? 0.16 : m === 'thud' ? -0.36 * Math.exp(-s.t * 6) * Math.cos(s.t * 16) : m === 'hurt' ? Math.sin(s.t * 26) * 0.16 * Math.exp(-s.t * 2.4) : m === 'sleep' ? Math.sin(t * 1.6) * 0.04 : Math.sin(t * 4) * 0.015; this.squash += (crouch * (B.kind === 'drill' ? 0.35 : 1) - this.squash) * k(26); const grow = this.gone > 0 ? 1 + this.gone * 0.9 : 1; this.body.scale.set((1 - this.squash * 0.6) * grow, (1 + this.squash) * grow, (1 - this.squash * 0.6) * grow);
    form.move(s, t, dt, rage); form.lids.forEach((b, i) => { const o = i ? 1 : -1; b.rotation.z = Math.PI / 2 + o * (low || m === 'sleep' ? -0.25 : form.lidSlope + rage * 0.08); b.position.y = form.lidY + (m === 'sleep' ? -0.32 : low ? 0.12 : 0); }); if (form.mouth) form.mouth.scale.y = m === 'roar' || m === 'hurt' ? 0.4 : m === 'spit' ? 0.24 + Math.sin(s.t * 15) * 0.1 : 0.12;
    this.stars.visible = low; if (low) { this.stars.position.set(s.x, s.y + form.stars + Math.sin(t * 5) * 0.12, s.z); this.stars.rotation.y = t * 3.4; const left = DIZZY - s.t; this.stars.scale.setScalar(left < 1.2 ? 0.8 + Math.sin(t * 30) * 0.2 : 1); }
    this.wave.visible = s.wave > 0; if (s.wave > 0) { this.wave.position.set(s.to[0], B.y + 0.12, s.to[2]); this.wave.scale.set(s.wave, s.wave, 5.5); }
    // Where it is about to land
    const over = m === 'stalk' || m === 'hang' || m === 'dive'; this.mark.visible = m === 'leap' || over; if (m === 'leap') { this.mark.position.set(s.to[0], B.y + 0.1, s.to[2]); this.mark.scale.setScalar(1.5 - 0.5 * Math.min(1, s.t / LEAP)); } else if (over) { this.mark.position.set(s.x, B.y + 0.34, s.z); this.mark.scale.setScalar(m === 'stalk' ? 1.5 : 1 + Math.sin(t * 40) * 0.08); }
    this.lane.visible = m === 'aim'; if (m === 'aim') { const u = Math.min(1, s.t / AIM[rage]); this.lane.position.set(s.x, B.y + 0.07, s.z); this.lane.rotation.y = yaw; this.lane.scale.set(1, 1, 2 + u * 11); (this.lane.material as THREE.MeshBasicMaterial).opacity = 0.12 + u * 0.3; }
  }
}
