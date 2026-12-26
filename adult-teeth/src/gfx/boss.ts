// Big Roast: a coffee bean the size of a boulder, with a crema moustache and an espresso cup for a crown.
import * as THREE from 'three';
import type { Boss } from '../level';
import { AIM, BOSS_R, DIZZY, LEAP, State } from '../sim';
import { cotton, dress, eyeGlow, gloss, gold, ink } from './materials';
import { ball, mesh } from './models';

export class BossModel {
  root = new THREE.Group(); private who = new THREE.Group(); private body = new THREE.Group(); private lids: THREE.Mesh[] = []; private feet: THREE.Mesh[] = []; private mouth: THREE.Mesh; private stars = new THREE.Group(); private wave: THREE.Mesh; private mark: THREE.Mesh; private lane: THREE.Mesh; private steam: THREE.Mesh[] = []; private tip = 0; private squash = 0; private roll = 0; private gone = 0;
  constructor(private B: Boss) {
    const hide = dress(gloss(0x5a2b12, 0.34), { color: 'diffuseColor.rgb*=mix(vec3(.6,.52,.5),vec3(1.5,1.35,1.15),fbm(vOp*3.)); float s=abs(vOp.x+sin(vOp.y*3.2)*.09); diffuseColor.rgb*=mix(1.,.18+.82*smoothstep(.03,.11,s),step(vOp.z,.1)+step(.72,vOp.y));', bump: 'fbm(vOp*5.)*.05', glow: 'totalEmissiveRadiance+=diffuseColor.rgb*(.22+.8*pow(1.-ndv,2.));' }), white = gloss(0xffffff, 0.25), black = ink(), b = this.body;
    b.add(mesh(ball, hide, [0, 1.6, 0], [1.42, 1.6, 1.4])); const belly = mesh(ball, gloss(0xa8693a, 0.45), [0, 1.15, 0.42], [0.95, 0.9, 1.02]); b.add(belly);
    for (const s of [-1, 1]) {
      const e = new THREE.Group(); e.position.set(s * 0.47, 2.08, 1.06); e.rotation.y = s * 0.3; e.add(mesh(ball, white, [0, 0, 0], [0.36, 0.42, 0.24]), mesh(ball, black, [-s * 0.07, -0.02, 0.17], [0.16, 0.2, 0.1]), mesh(ball, eyeGlow(0xffffff), [-s * 0.07 - 0.04, 0.09, 0.27], 0.045, false)); b.add(e);
      const brow = mesh(new THREE.CapsuleGeometry(0.12, 0.62, 6, 14), black, [s * 0.5, 2.52, 1.12]); brow.rotation.z = Math.PI / 2 + s * 0.42; this.lids.push(brow); b.add(brow);
      const tash = new THREE.Group(), foam = cotton(); for (let i = 0; i < 6; i++) tash.add(mesh(ball, foam, [s * (0.14 + i * 0.17), 1.5 - Math.sin(i * 0.62) * 0.13 + (i > 3 ? (i - 3) * 0.12 : 0), 1.42 - i * i * 0.028], 0.25 - i * 0.026)); b.add(tash);
      const f = mesh(ball, black, [s * 0.62, 0.2, 0.2], [0.42, 0.24, 0.62]); this.feet.push(f); this.who.add(f); const fist = mesh(ball, hide, [s * 1.62, 1.35, 0.3], [0.36, 0.36, 0.36]); b.add(fist);
    }
    this.mouth = mesh(ball, gloss(0x3a0a10, 0.4), [0, 1.13, 1.38], [0.36, 0.14, 0.12], false); b.add(this.mouth);
    const cup = new THREE.Group(); cup.position.set(0, 3.08, 0); cup.rotation.z = -0.14; const rim = mesh(new THREE.TorusGeometry(0.62, 0.05, 10, 40), gold(), [0, 0.62, 0]), ear = mesh(new THREE.TorusGeometry(0.22, 0.06, 10, 24), white, [0.68, 0.32, 0]), top = mesh(new THREE.CircleGeometry(0.57, 36), gloss(0x6b3514, 0.15), [0, 0.54, 0], 1, false); rim.rotation.x = Math.PI / 2; top.rotation.x = -Math.PI / 2; cup.add(mesh(new THREE.CylinderGeometry(0.62, 0.42, 0.64, 36, 1), white, [0, 0.3, 0]), mesh(new THREE.CylinderGeometry(0.85, 0.7, 0.09, 40), white, [0, -0.04, 0]), rim, ear, top); b.add(cup);
    for (let i = 0; i < 4; i++) { const s = new THREE.Mesh(ball, new THREE.MeshBasicMaterial({ color: 0xfff3e6, transparent: true, opacity: 0.2, depthWrite: false })); this.steam.push(s); b.add(s); }
    const g = gold(); for (let i = 0; i < 5; i++) { const s = mesh(new THREE.OctahedronGeometry(0.2, 0), g, [Math.cos(i * 1.257) * 1.5, 0, Math.sin(i * 1.257) * 1.5]); this.stars.add(s); } this.who.add(b); this.root.add(this.who, this.stars);
    this.wave = mesh(new THREE.TorusGeometry(1, 0.045, 10, 120), gloss(0x8a4a1e, 0.12, { emissive: 0xff8a30, emissiveIntensity: 0.55 }), [0, 0, 0], 1, false); this.wave.rotation.x = Math.PI / 2; const flat = (c: number) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide });
    this.mark = new THREE.Mesh(new THREE.RingGeometry(BOSS_R * 0.86, BOSS_R * 1.1, 48), flat(0xff4030)); this.mark.rotation.x = -Math.PI / 2; const lg = new THREE.PlaneGeometry(BOSS_R * 1.7, 1); lg.rotateX(-Math.PI / 2); lg.translate(0, 0, 0.5); this.lane = new THREE.Mesh(lg, flat(0xff4030)); this.root.add(this.wave, this.mark, this.lane);
  }
  update(S: State, at: THREE.Vector3, t: number, dt: number) {
    const s = S.boss!, B = this.B, m = s.mood, k = (r: number) => Math.min(1, dt * r + 0.0005), w = this.who, rage = Math.min(2, B.hp - s.hp); this.gone = m === 'gone' ? this.gone + dt : 0; w.visible = this.gone < 0.5; if (m === 'gone' && this.gone === 0) this.gone = 0.001;
    w.position.set(s.x + (m === 'aim' ? Math.sin(t * 55) * 0.06 : 0), s.y, s.z); const yaw = Math.atan2(s.fx, s.fz), d = Math.atan2(Math.sin(yaw - w.rotation.y), Math.cos(yaw - w.rotation.y)); w.rotation.y += d * k(12);
    const low = m === 'dizzy', want = low ? -1.32 : m === 'charge' ? 0.42 : m === 'aim' ? -0.22 : m === 'skid' ? -0.35 : m === 'roar' ? -0.2 : 0; this.tip += (want - this.tip) * k(low ? 14 : 9); this.body.rotation.x = this.tip; this.body.position.y = low ? 1.15 : 0; this.body.position.z = low ? 1.1 : 0;
    const crouch = m === 'crouch' ? -0.3 * Math.sin(Math.min(1, s.t / 0.55) * Math.PI / 2) : m === 'leap' ? 0.16 : m === 'thud' ? -0.36 * Math.exp(-s.t * 6) * Math.cos(s.t * 16) : m === 'hurt' ? Math.sin(s.t * 26) * 0.16 * Math.exp(-s.t * 2.4) : m === 'sleep' ? Math.sin(t * 1.6) * 0.04 : Math.sin(t * 4) * 0.015; this.squash += (crouch - this.squash) * k(26); const grow = this.gone > 0 ? 1 + this.gone * 0.9 : 1; this.body.scale.set((1 - this.squash * 0.6) * grow, (1 + this.squash) * grow, (1 - this.squash * 0.6) * grow);
    this.roll += dt * (m === 'charge' ? 24 : m === 'aim' ? 34 : 0); this.feet.forEach((f, i) => { const a = this.roll + i * Math.PI; f.visible = !low; f.position.y = 0.2 + Math.max(0, Math.sin(a)) * 0.35; f.position.z = 0.2 + Math.cos(a) * 0.4 * +(m === 'charge' || m === 'aim'); });
    this.lids.forEach((b, i) => { const o = i ? 1 : -1; b.rotation.z = Math.PI / 2 + o * (low || m === 'sleep' ? -0.25 : 0.42 + rage * 0.08); b.position.y = m === 'sleep' ? 2.2 : 2.52 + (low ? 0.12 : 0); }); this.mouth.scale.y = m === 'roar' || m === 'hurt' ? 0.4 : m === 'spit' ? 0.24 + Math.sin(s.t * 15) * 0.1 : 0.12;
    this.stars.visible = low; if (low) { this.stars.position.set(s.x, s.y + 3 + Math.sin(t * 5) * 0.12, s.z); this.stars.rotation.y = t * 3.4; const left = DIZZY - s.t; this.stars.scale.setScalar(left < 1.2 ? 0.8 + Math.sin(t * 30) * 0.2 : 1); }
    this.steam.forEach((o, i) => { const u = (t * (0.5 + rage * 0.35) + i / 4) % 1, r = 0.15 + u * 0.36; o.position.set(Math.sin(t * 2 + i * 2) * 0.16, 3.7 + u * 1.5, Math.cos(t * 1.7 + i) * 0.16); o.scale.setScalar(r); (o.material as THREE.MeshBasicMaterial).opacity = 0.24 * Math.sin(u * Math.PI); });
    this.wave.visible = s.wave > 0; if (s.wave > 0) { this.wave.position.set(s.to[0], B.y + 0.12, s.to[2]); this.wave.scale.set(s.wave, s.wave, 5.5); (this.wave.material as THREE.Material).opacity = 1; }
    this.mark.visible = m === 'leap'; if (m === 'leap') { this.mark.position.set(s.to[0], B.y + 0.1, s.to[2]); this.mark.scale.setScalar(1.5 - 0.5 * Math.min(1, s.t / LEAP)); }
    this.lane.visible = m === 'aim'; if (m === 'aim') { const u = Math.min(1, s.t / AIM[rage]); this.lane.position.set(s.x, B.y + 0.07, s.z); this.lane.rotation.y = yaw; this.lane.scale.set(1, 1, 2 + u * 11); (this.lane.material as THREE.MeshBasicMaterial).opacity = 0.12 + u * 0.3; }
  }
}
