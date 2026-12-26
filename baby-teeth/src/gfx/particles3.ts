// Draws the Fx particle list: glossy drops, soft puffs, sparkles and shock rings.
import * as THREE from 'three';
import { T } from '../level';
import type { Fx } from '../render/fx';
import { gloss } from './materials';

const MAX = 420;
export class Particles3 {
  root = new THREE.Group(); private drops: THREE.InstancedMesh; private quads: THREE.InstancedMesh; private info: THREE.InstancedBufferAttribute; private m = new THREE.Matrix4(); private c = new THREE.Color();
  constructor() {
    this.drops = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 10), gloss(0xffffff, 0.2, { clearcoat: 1 }), MAX); this.drops.setColorAt(0, this.c); this.drops.castShadow = true;
    const g = new THREE.PlaneGeometry(2, 2); this.info = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 2), 2); g.setAttribute('aI', this.info);
    this.quads = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false,
      vertexShader: 'attribute vec2 aI; varying vec2 v,vI; varying vec3 vC; void main(){ v=uv*2.-1.; vI=aI; vC=instanceColor; gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec2 v,vI; varying vec3 vC; void main(){ float r=length(v), a=0.; vec3 c=vC;
        if(vI.x<.5) a=pow(max(0.,1.-r),1.3)*.75; else if(vI.x<1.5){ vec2 q=abs(v); a=max(0.,1.-pow(pow(q.x,.45)+pow(q.y,.45),2.2)); a=pow(a,.8)+exp(-r*r*18.)*.8; c*=2.2; } else { a=smoothstep(.62,.9,r)*(1.-smoothstep(.92,1.,r)); c*=1.3; }
        gl_FragColor=vec4(c,a*vI.y); }` }), MAX); this.quads.setColorAt(0, this.c); this.quads.frustumCulled = this.drops.frustumCulled = false; this.root.add(this.drops, this.quads);
  }
  update(fx: Fx) {
    let d = 0, q = 0; const { m, c } = this;
    for (const b of fx.bits) {
      const k = b.life / b.max, x = b.x / T, y = -b.y / T, r = b.r / T; c.set(b.col);
      if (b.kind === 'drop') { if (d >= MAX) continue; const s = r * (0.35 + 0.65 * k); m.makeScale(s, s, s).setPosition(x, y, 0.35 + (d % 7) * 0.09); this.drops.setMatrixAt(d, m); this.drops.setColorAt(d++, c); }
      else if (b.kind !== 'text') {
        if (q >= MAX) continue; let s = r, sy = 1, kind = 0, a = 1, z = b.back ? -0.5 : 0.7;
        if (b.kind === 'puff') { s = r * (3.2 - k * 1.4); a = k * 0.8; } else if (b.kind === 'spark') { kind = 1; s = r * Math.sin(k * Math.PI) * 2.6; z = 1.6; } else { kind = 2; s = r * (1 - k * k) * 1.1; sy = 0.42; a = k; }
        m.makeRotationZ(b.kind === 'spark' ? k * 1.2 : 0).scale(new THREE.Vector3(s, s * sy, 1)).setPosition(x, y, z); this.quads.setMatrixAt(q, m); this.quads.setColorAt(q, c); this.info.setXY(q++, kind, a);
      }
    }
    this.drops.count = d; this.quads.count = q; this.drops.instanceMatrix.needsUpdate = this.quads.instanceMatrix.needsUpdate = this.info.needsUpdate = true; this.drops.instanceColor!.needsUpdate = this.quads.instanceColor!.needsUpdate = true;
  }
}
