// Squirt in 3D: a swirl of striped paste with a face, feet and a cape.
import * as THREE from 'three';
import { T } from '../level';
import { Player, newPlayer } from '../sim';
import { HeroRig } from '../render/hero';
import { dress, gloss, ink } from './materials';

const ball = new THREE.SphereGeometry(1, 28, 20);
const part = (m: THREE.Material, x: number, y: number, z: number, sx: number, sy = sx, sz = sx) => { const o = new THREE.Mesh(ball, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); return o; };

/** The dollop: round at the base, ridged like paste from a nozzle, curling to a tip. */
function dollop() {
  const NU = 72, NV = 56, pos: number[] = [], idx: number[] = [];
  for (let j = 0; j <= NV; j++) {
    const t = j / NV, y = 0.02 + t * 1.12;
    const body = Math.sqrt(Math.max(0, 1 - ((t - 0.27) / (t < 0.27 ? 0.275 : 0.76)) ** 2)), r = 0.375 * (t < 0.27 ? body ** 0.75 : body ** 1.25) * (1 - 0.16 * Math.max(0, t - 0.5));
    const ridge = Math.min(1, Math.max(0, (t - 0.42) / 0.25)), curl = Math.max(0, t - 0.62) ** 1.7 * 0.95;
    for (let i = 0; i < NU; i++) {
      const a = i / NU * Math.PI * 2, k = r * (1 + ridge * 0.11 * Math.cos(5 * (a + y * 3.4)));
      pos.push(Math.cos(a) * k + curl, y - curl * curl * 0.9, Math.sin(a) * k);
      if (j < NV) { const n = (i + 1) % NU, p = j * NU; idx.push(p + i, p + i + NU, p + n, p + n, p + i + NU, p + n + NU); }
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

/** A small still Squirt, for extra lives and their icon. */
export function figurine() { const h = new Hero3(), g = new THREE.Group(); h.update(newPlayer(0, 0), new HeroRig(), 0, 0, 0, 0); g.add(h.root); return g; }

export class Hero3 {
  root = new THREE.Group(); private body = new THREE.Group(); private bend = { value: 0 }; private curl = { value: -1 };
  private feet: THREE.Mesh[] = []; private eyes: THREE.Group[] = []; private smile: THREE.Mesh; private gasp: THREE.Mesh; private arms = new THREE.Group();
  private cape: THREE.Mesh; private yaw = 0.5; private spin = 0;

  constructor() {
    const paste = dress(new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.26, clearcoat: 1, clearcoatRoughness: 0.1, sheen: 0.4, sheenColor: new THREE.Color(0xbfefff) }), {
      uniforms: { uBend: this.bend, uCurl: this.curl }, vHead: 'uniform float uBend, uCurl;',
      vert: 'float ct=max(0.,(position.y-.02)/1.09-.62); transformed.x+=pow(ct,1.7)*.95*(uCurl-1.); float bh=max(0.,position.y-.35); transformed.x+=uBend*bh*bh*1.5; transformed.y-=abs(uBend)*bh*bh*.35;',
      color: `float a=atan(vOp.z,vOp.x)/6.2832; float s=fract(a+vOp.y+.1); float face=smoothstep(.06,.16,vOp.z)*smoothstep(.13,.20,vOp.y)*(1.-smoothstep(.56,.70,vOp.y));
        float w=fwidth(vOp.y)*.9+.006; float teal=smoothstep(.10-w,.10+w,s)*(1.-smoothstep(.34-w,.34+w,s)); float red=smoothstep(.46-w,.46+w,s)*(1.-smoothstep(.58-w,.58+w,s));
        vec3 c=vec3(.97,.98,1.); c=mix(c,vec3(.01,.60,.56),teal*(1.-face)); c=mix(c,vec3(.93,.09,.11),red*(1.-face)); diffuseColor.rgb=c;`,
      bump: 'fbm(vOp*6.)*.02', glow: 'totalEmissiveRadiance+=diffuseColor.rgb*(.05+.16*pow(1.-ndv,2.))+vec3(.55,.85,1.)*.55*pow(1.-ndv,3.5)*smoothstep(-.2,.6,normal.y+abs(normal.x)*.6);',
    });
    const b = new THREE.Mesh(dollop(), paste); b.castShadow = true; b.receiveShadow = true; this.body.add(b);
    const black = ink(), white = new THREE.MeshBasicMaterial({ color: 0xffffff });
    for (const s of [-1, 1]) {
      const e = new THREE.Group(); e.position.set(s * 0.135, 0.5, 0.325); e.rotation.y = s * 0.3; e.add(part(black, 0, 0, 0, 0.074, 0.112, 0.045), part(white, -0.018, 0.042, 0.04, 0.026, 0.03, 0.014), part(white, 0.024, -0.036, 0.04, 0.012, 0.014, 0.008));
      this.eyes.push(e); this.body.add(e);
      const cheek = part(new THREE.MeshPhysicalMaterial({ color: 0xff8f9a, roughness: 0.6, transparent: true, opacity: 0.75 }), s * 0.225, 0.37, 0.27, 0.058, 0.036, 0.02); cheek.rotation.y = s * 0.72; this.body.add(cheek);
    }
    this.smile = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.0135, 10, 20, Math.PI * 0.8), black); this.smile.position.set(0, 0.405, 0.362); this.smile.rotation.z = Math.PI * 1.1; this.body.add(this.smile);
    this.gasp = part(gloss(0x8c1030, 0.3), 0, 0.375, 0.36, 0.05, 0.062, 0.025); this.body.add(this.gasp);
    const white2 = gloss(0xffffff, 0.3), teal = gloss(0x0fa79d, 0.28);
    for (const s of [-1, 1]) { const a = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.42, 6, 14), white2); a.position.set(s * 0.17, 0.86, 0.1); a.rotation.z = s * 0.42; a.castShadow = true; this.arms.add(a); const f = part(teal, s * 0.17, 0.07, 0.05, 0.15, 0.095, 0.2); f.castShadow = true; this.feet.push(f); this.root.add(f); }
    this.body.add(this.arms);
    const cg = new THREE.PlaneGeometry(1, 1, 6, 5);
    this.cape = new THREE.Mesh(cg, dress(new THREE.MeshPhysicalMaterial({ color: 0xe0202c, roughness: 0.38, sheen: 1, sheenRoughness: 0.3, sheenColor: new THREE.Color(0xff9a8a), side: THREE.DoubleSide }), { bump: 'vn(vOp*90.)*.002', glow: 'totalEmissiveRadiance+=diffuseColor.rgb*.12;' }));
    this.cape.castShadow = true; this.cape.frustumCulled = false; this.root.add(this.body);
  }
  /** All fourteen gold crowns turn the cape to gold. */
  golden(on: boolean) { const m = this.cape.material as THREE.MeshPhysicalMaterial; m.color.set(on ? 0xffb21e : 0xe0202c); m.metalness = on ? 0.85 : 0; m.roughness = on ? 0.24 : 0.38; m.sheenColor.set(on ? 0xfff0b0 : 0xff9a8a); }
  /** The cape lives in world space, so it is added beside the hero. */
  addTo(s: THREE.Object3D) { s.add(this.root, this.cape); }

  update(p: Player, rig: HeroRig, x: number, y: number, t: number, dt: number) {
    const show = p.dead <= 0 && !(p.inv > 0 && p.inv < 1.3 && Math.floor(t * 14) % 2); this.root.visible = this.cape.visible = show;
    this.root.position.set(x / T, -y / T, 0);
    const riding = p.glide || p.zip >= 0 || p.rope >= 0, dash = p.dashT > 0, face = p.wall ? -p.wall : p.face;
    this.yaw += (face * (dash ? 1.15 : 0.62) - this.yaw) * Math.min(1, dt * 16 + 0.001); this.body.rotation.y = this.yaw;
    let sx = 1 - rig.sq * 0.75, sy = 1 + rig.sq; if (dash) { sx = 1.2; sy = 0.82; } if (p.wall) sx *= 0.9;
    this.body.scale.set(sx, sy, sx);
    this.spin = p.splat === 1 ? (0.13 - p.splatT) / 0.13 * Math.PI * 2 : 0;
    this.root.rotation.z = -(this.spin * p.face + (dash ? 0.3 * p.face : p.grounded ? p.vx * 0.00035 : p.vx * 0.0002));
    this.curl.value += (-face - this.curl.value) * Math.min(1, dt * 14 + 0.001);
    this.bend.value += (rig.tip * 1.9 - this.bend.value) * Math.min(1, dt * 30 + 0.001);
    const moving = p.grounded && Math.abs(p.vx) > 25, hop = moving ? Math.abs(Math.sin(rig.run * Math.PI)) * 0.06 : 0;
    this.body.position.set(p.wall ? p.wall * 0.05 : 0, hop + (moving ? 0 : Math.sin(t * 3) * 0.004), 0);
    this.feet.forEach((f, i) => {
      const s = i ? 1 : -1, a = rig.run * Math.PI + (i ? Math.PI : 0), c = Math.cos(this.yaw), n = Math.sin(this.yaw);
      const step = moving ? Math.cos(a) * 0.21 * Math.sign(p.vx) : 0, up = moving ? Math.max(0, -Math.sin(a)) * 0.15 : p.grounded ? 0 : 0.03;
      f.position.set(s * 0.17 * c + step + n * 0.05, 0.075 + up, -s * 0.17 * n + c * 0.06); f.rotation.y = this.yaw; f.rotation.z = p.grounded ? 0 : -0.3 * face;
    });
    const blink = rig.blink < 0 || p.splat === 1, hurt = p.inv > 1, look = p.grounded ? 0 : p.vy < -200 ? 0.02 : p.vy > 300 ? -0.025 : 0;
    this.eyes.forEach((e, i) => { e.scale.set(1, blink ? 0.12 : hurt ? 0.35 : 1, 1); e.position.y = 0.5 + look; e.rotation.z = hurt ? (i ? 0.5 : -0.5) : 0; });
    const open = dash || p.splat === 2 || (p.vy < -300 && !p.grounded) || hurt; this.smile.visible = !open; this.gasp.visible = open; this.arms.visible = riding;

    // Cape cloth follows the rig's chain of points
    const c = rig.cape, a = this.cape.geometry.attributes.position; if (c.length < 6) return;
    for (let j = 0; j <= 5; j++) for (let i = 0; i <= 6; i++) {
      const u = i / 6 - 0.5, w = 0.34 + j * 0.055, q = c[j];
      a.setXYZ(j * 7 + i, (q.x + x - p.x) / T + Math.cos(u * 3) * 0.05 * -face + Math.sin(u * 9 + t * 5 + j) * 0.012 * j, -(q.y + y - p.y) / T + 0.08 - j * 0.012 + Math.sin(u * 8 + t * 6 - j) * 0.014 * j, u * w * 2 * 0.85 - 0.02);
    }
    a.needsUpdate = true; this.cape.geometry.computeVertexNormals();
  }
}
