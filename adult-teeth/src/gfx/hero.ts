// Squirt in 3D, free to face any way: a swirl of striped paste with a face, feet and a cape.
import * as THREE from 'three';
import type { Player } from '../sim';
import { dress, gloss, gold, ink } from './materials';
import { crownModel } from './crown';

const ball = new THREE.SphereGeometry(1, 28, 20);
const part = (m: THREE.Material, x: number, y: number, z: number, sx: number, sy = sx, sz = sx) => { const o = new THREE.Mesh(ball, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); return o; };

/** The dollop: round at the base, ridged like paste from a nozzle, curling back to a tip. */
function dollop() {
  const NU = 72, NV = 56, pos: number[] = [], idx: number[] = [];
  for (let j = 0; j <= NV; j++) {
    const t = j / NV, y = 0.02 + t * 1.12, body = Math.sqrt(Math.max(0, 1 - ((t - 0.27) / (t < 0.27 ? 0.275 : 0.7305)) ** 2)), r = 0.375 * (t < 0.27 ? body ** 0.75 : body ** 1.25) * (1 - 0.16 * Math.max(0, t - 0.5)), ridge = Math.min(1, Math.max(0, (t - 0.42) / 0.25)), curl = Math.max(0, t - 0.62) ** 1.7 * 0.95;
    for (let i = 0; i < NU; i++) { const a = i / NU * Math.PI * 2, k = r * (1 + ridge * 0.11 * Math.cos(5 * (a + y * 3.4))); pos.push(Math.cos(a) * k + curl * 0.45, y - curl * curl * 0.9, Math.sin(a) * k - curl * 0.85); if (j < NV) { const n = (i + 1) % NU, p = j * NU; idx.push(p + i, p + i + NU, p + n, p + n, p + i + NU, p + n + NU); } }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const ROWS = 9, COLS = 13;
/** Half width of the dollop at a height, for draping the cape over it. */
const girth = (y: number) => { const t = Math.max(0, Math.min(1, (y - 0.02) / 1.12)); return 0.4 * Math.sqrt(Math.max(0, 1 - ((t - 0.27) / (t < 0.27 ? 0.3 : 0.78)) ** 2)); };

export class Hero {
  root = new THREE.Group(); private tilt = new THREE.Group(); private body = new THREE.Group(); private bend = { value: new THREE.Vector2() };
  private feet: THREE.Mesh[] = []; private eyes: THREE.Group[] = []; private smile: THREE.Mesh; private gasp: THREE.Mesh; private arms = new THREE.Group(); private cape: THREE.Mesh; private clasps = [0, 1].map(() => new THREE.Mesh(new THREE.SphereGeometry(0.052, 18, 12), gold())); private chain = Array.from({ length: ROWS }, () => new THREE.Vector3());
  private sq = 0; private sqV = 0; private tip = new THREE.Vector2(); private tipV = new THREE.Vector2(); private run = 0; private blink = 2; private last = new THREE.Vector3(1e6, 0, 0); private lean = 0; private spread = 0; private turn = 0; private hat = crownModel(); private swirl: THREE.Mesh; private scale = 1;

  constructor() {
    const paste = dress(new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.26, clearcoat: 1, clearcoatRoughness: 0.1, sheen: 0.4, sheenColor: new THREE.Color(0xbfefff) }), {
      uniforms: { uBend: this.bend }, vHead: 'uniform vec2 uBend;', vert: 'float bh=max(0.,position.y-.35); transformed.xz+=uBend*bh*bh*1.5; transformed.y-=length(uBend)*bh*bh*.35;',
      color: `float a=atan(vOp.z,vOp.x)/6.2832; float s=fract(a+vOp.y+.1); float face=smoothstep(.06,.16,vOp.z)*smoothstep(.13,.20,vOp.y)*(1.-smoothstep(.56,.70,vOp.y));
        float w=fwidth(vOp.y)*.9+.006; float teal=smoothstep(.10-w,.10+w,s)*(1.-smoothstep(.34-w,.34+w,s)); float red=smoothstep(.46-w,.46+w,s)*(1.-smoothstep(.58-w,.58+w,s));
        vec3 c=vec3(.97,.98,1.); c=mix(c,vec3(.01,.60,.56),teal*(1.-face)); c=mix(c,vec3(.93,.09,.11),red*(1.-face)); diffuseColor.rgb=c;`,
      bump: 'fbm(vOp*6.)*.02', glow: 'totalEmissiveRadiance+=diffuseColor.rgb*(.07+.20*pow(1.-ndv,2.));',
    });
    const b = new THREE.Mesh(dollop(), paste); b.castShadow = b.receiveShadow = true; this.body.add(b); const black = ink(), white = new THREE.MeshBasicMaterial({ color: 0xffffff });
    for (const s of [-1, 1]) {
      const e = new THREE.Group(); e.position.set(s * 0.135, 0.5, 0.325); e.rotation.y = s * 0.3; e.add(part(black, 0, 0, 0, 0.074, 0.112, 0.045), part(white, -0.018, 0.042, 0.04, 0.026, 0.03, 0.014), part(white, 0.024, -0.036, 0.04, 0.012, 0.014, 0.008)); this.eyes.push(e); this.body.add(e);
      const cheek = part(new THREE.MeshPhysicalMaterial({ color: 0xff8f9a, roughness: 0.6, transparent: true, opacity: 0.75 }), s * 0.225, 0.37, 0.27, 0.058, 0.036, 0.02); cheek.rotation.y = s * 0.72; this.body.add(cheek);
    }
    this.smile = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.0135, 10, 20, Math.PI * 0.8), black); this.smile.position.set(0, 0.405, 0.362); this.smile.rotation.z = Math.PI * 1.1; this.gasp = part(gloss(0x8c1030, 0.3), 0, 0.375, 0.36, 0.05, 0.062, 0.025); this.body.add(this.smile, this.gasp);
    const white2 = gloss(0xffffff, 0.3), teal = gloss(0x0fa79d, 0.28);
    for (const s of [-1, 1]) { const a = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.36, 6, 14), white2); a.position.set(s * 0.2, 0.86, 0.06); a.rotation.z = s * 0.3; a.castShadow = true; this.arms.add(a); const f = part(teal, s * 0.17, 0.07, 0.05, 0.13, 0.095, 0.2); f.castShadow = true; this.feet.push(f); this.tilt.add(f); }
    this.hat.scale.setScalar(0.42); this.hat.position.set(0.02, 1.0, -0.04); this.hat.rotation.set(-0.12, 0, -0.14); this.hat.visible = false; this.body.add(this.hat);
    // A ring of striped paste that whips round during a spin
    this.swirl = new THREE.Mesh(new THREE.TorusGeometry(1.35, 0.13, 10, 64, Math.PI * 1.5), dress(gloss(0xffffff, 0.2, { transparent: true }), { color: 'float a=atan(vOp.y,vOp.x)*2.2+atan(vOp.z,length(vOp.xy)-1.35); float s=fract(a); diffuseColor.rgb=s<.34?vec3(.01,.60,.56):s>.5&&s<.68?vec3(.93,.09,.11):vec3(.97,.98,1.);', glow: 'totalEmissiveRadiance+=diffuseColor.rgb*.35;' })); this.swirl.rotation.x = Math.PI / 2; this.swirl.position.y = 0.5; this.swirl.visible = false; const holder = new THREE.Group(); holder.add(this.swirl); this.root.add(holder);
    this.body.add(this.arms); this.tilt.add(this.body); this.root.add(this.tilt);
    this.cape = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, COLS - 1, ROWS - 1), dress(new THREE.MeshPhysicalMaterial({ color: 0xe0202c, roughness: 0.38, sheen: 1, sheenRoughness: 0.3, sheenColor: new THREE.Color(0xff9a8a), side: THREE.DoubleSide }), { bump: 'vn(vOp*70.)*.0005', glow: 'totalEmissiveRadiance+=diffuseColor.rgb*.12;' }));
    this.cape.castShadow = true; this.cape.frustumCulled = false;
  }
  hide() { this.root.visible = this.cape.visible = false; }
  /** The cape lives in world space, so it is added beside the hero. */
  addTo(s: THREE.Object3D) { for (const m of this.clasps) this.cape.add(m); s.add(this.root, this.cape); }
  /** One quick turn on the spot, arms of paste flung out. */
  twirl() { this.turn = 1; }
  crown(on: boolean) { this.hat.visible = on; }
  squash(v: number) { this.sqV += v; }
  size(s: number) { this.scale = s; this.root.scale.setScalar(s); }

  update(p: Player, x: number, y: number, z: number, t: number, dt: number) {
    const show = p.dead <= 0 && !(p.inv > 0 && p.inv < 1.35 && Math.floor(t * 14) % 2); this.root.visible = this.cape.visible = show; this.root.position.set(x, y, z); const { body, chain } = this;
    const speed = Math.hypot(p.vx, p.vz), dash = p.dashT > 0, riding = p.zip >= 0, yaw = p.wall ? Math.atan2(p.wall[0], p.wall[2]) : p.yaw, sn = Math.sin(yaw), cs = Math.cos(yaw), k = (v: number) => Math.min(1, dt * v + 0.0005);
    this.root.rotation.y += Math.atan2(Math.sin(yaw - this.root.rotation.y), Math.cos(yaw - this.root.rotation.y)) * k(24);
    const aim = p.splat === 2 ? 0.28 : p.grounded ? 0 : p.gliding ? -0.08 : Math.min(0.2, Math.abs(p.vy) / 90), h = Math.min(dt, 0.03); this.sqV += ((aim - this.sq) * 420 - this.sqV * 19) * h; this.sq = Math.max(-0.5, Math.min(0.45, this.sq + this.sqV * h));
    const fwd = p.vx * sn + p.vz * cs, side = p.vx * cs - p.vz * sn, want = new THREE.Vector2(-side * 0.09, -fwd * 0.055 - p.vy * 0.012); this.tipV.addScaledVector(want.sub(this.tip), 240 * h).multiplyScalar(Math.max(0, 1 - 12 * h)); this.tip.addScaledVector(this.tipV, h); this.bend.value.copy(this.tip).clampLength(0, 0.9);
    let sx = 1 - this.sq * 0.75, sy = 1 + this.sq; if (dash) { sx = 1.1; sy = 0.84; } body.scale.set(sx, sy, dash ? 1.25 : sx);
    this.lean += ((dash ? 0.5 : p.gliding ? 0.85 : p.grounded ? speed * 0.016 : speed * 0.012) - this.lean) * k(14); this.tilt.rotation.x = this.lean + (p.splat === 1 ? (0.14 - p.splatT) / 0.14 * Math.PI * 2 : 0); this.tilt.position.y = p.gliding ? 0.12 : 0;
    const moving = p.grounded && speed > 0.6; if (p.grounded) this.run += speed * dt * 2.3; body.position.y = moving ? Math.abs(Math.sin(this.run * Math.PI / 2)) * 0.06 : Math.sin(t * 3) * 0.004;
    this.feet.forEach((f, i) => { const a = this.run * Math.PI / 2 + (i ? Math.PI : 0); f.position.set((i ? 1 : -1) * 0.17, 0.075 + (moving ? Math.max(0, Math.sin(a)) * 0.15 : p.grounded ? 0 : 0.03), 0.05 + (moving ? Math.cos(a) * 0.21 : p.gliding ? -0.22 : 0)); f.rotation.x = p.grounded ? 0 : 0.4; });
    this.turn = Math.max(0, this.turn - dt / 0.34); const tw = 1 - this.turn, whirl = this.turn > 0; this.tilt.rotation.y = whirl ? tw * (2 - tw) * Math.PI * 4 : 0; this.swirl.visible = whirl; if (whirl) { this.swirl.rotation.z = -tw * 13; const q = 0.55 + Math.sin(Math.min(1, tw * 1.6) * Math.PI / 2) * 0.75; this.swirl.scale.set(q, q, 1); (this.swirl.material as THREE.MeshPhysicalMaterial).opacity = Math.min(1, this.turn * 3); body.scale.x *= 1.12; body.scale.y *= 0.92; }
    this.blink -= dt; if (this.blink < -0.13) this.blink = 1.5 + Math.random() * 3; const shut = this.blink < 0 || p.splat === 1, hurt = p.inv > 1.1; this.eyes.forEach((e, i) => { e.scale.y = shut ? 0.12 : hurt ? 0.35 : 1; e.rotation.z = hurt ? (i ? 0.5 : -0.5) : 0; });
    const open = dash || whirl || p.splat === 2 || (p.vy > 6 && !p.grounded) || hurt; this.smile.visible = !open; this.gasp.visible = open; this.arms.visible = riding || p.gliding;

    // Cape: a chain of points trailing from the shoulders, or held out flat for a glide
    const S = this.scale, at = new THREE.Vector3(x - sn * 0.3 * S, y + 0.6 * (1 + this.sq) * S, z - cs * 0.3 * S), seg = 0.094 * S; if (this.last.distanceTo(at) > 3) chain.forEach((c, i) => c.set(at.x - sn * i * seg * 0.5, at.y - i * seg * 0.85, at.z - cs * i * seg * 0.5)); this.last.copy(at); chain[0].copy(at);
    this.spread += ((p.gliding ? 1 : 0) - this.spread) * k(12);
    for (let i = 1; i < ROWS; i++) {
      const c = chain[i], q = chain[i - 1]; c.y -= (p.gliding ? 0.2 : 2.3) * dt * S; c.x -= sn * (moving ? 1.6 : 0.5) * dt * S; c.z -= cs * (moving ? 1.6 : 0.5) * dt * S; c.y += Math.sin(t * 11 - i) * 0.004 * S * (speed > 1 ? 1 : 0.2);
      if (p.gliding) c.lerp(new THREE.Vector3(at.x - sn * i * seg * 1.05, at.y + 0.18 + Math.sin(t * 14 - i) * 0.03, at.z - cs * i * seg * 1.05), k(10)); const d = c.distanceTo(q); if (d > seg) c.sub(q).multiplyScalar(seg / d).add(q);
      const bx = c.x - x, bz = c.z - z, back = bx * sn + bz * cs, min = -0.34 * S; if (back > min && c.y > y) { c.x -= sn * (back - min); c.z -= cs * (back - min); } if (p.grounded) c.y = Math.max(c.y, y + 0.07);
    }
    const a = this.cape.geometry.attributes.position, up = new THREE.Vector3(), inv = this.tilt.matrixWorld;
    this.root.updateMatrixWorld(true); const local = inv.clone().invert(), wide = body.scale.x * 1.02;
    for (let j = 0; j < ROWS; j++) for (let i = 0; i < COLS; i++) {
      const v = j / (ROWS - 1), u = i / (COLS - 1) - 0.5, w = (0.4 + v * 0.5 + this.spread * (0.5 + v * 0.6)) * S, c = chain[j], f = Math.sin(u * 7 + t * 6 - v * 5) * 0.07 * v * S, hem = (Math.cos(u * Math.PI) - 1) * 0.07 * v * S;
      up.set(c.x + cs * u * w + sn * f, c.y + f * 0.4 - hem - this.spread * u * u * 0.5 * S, c.z - sn * u * w + cs * f).applyMatrix4(local);
      // In the hero's own space: keep every thread outside the paste, wrapping round the shoulders.
      const r = girth((up.y - body.position.y) / body.scale.y) * wide + 0.035 + v * 0.02, q = Math.hypot(up.x, up.z); if (r > 0.05 && q < r) { if (up.z > -0.02) up.z = -0.02; const n = Math.hypot(up.x, up.z) || 1; if (Math.abs(up.x) < r) up.z = -Math.sqrt(r * r - up.x * up.x); else { up.x *= r / n; up.z *= r / n; } }
      // The collar sits on the paste rather than behind it
      if (j < 2 && r > 0.05) { const n = Math.hypot(up.x, up.z) || 1, pull = 1 + ((r - 0.05) / n - 1) * (j ? 0.6 : 1); up.x *= pull; up.z *= pull; }
      up.applyMatrix4(inv); a.setXYZ(j * COLS + i, up.x, p.grounded ? Math.max(up.y, y + 0.03) : up.y, up.z);
    }
    this.clasps.forEach((m, i) => { const k = i ? COLS - 1 : 0; m.position.set(a.getX(k), a.getY(k), a.getZ(k)); }); a.needsUpdate = true; this.cape.geometry.computeVertexNormals();
  }
}
