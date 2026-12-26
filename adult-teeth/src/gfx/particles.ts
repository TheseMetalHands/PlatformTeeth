// Draws the Fx list: glossy drops, soft puffs, sparkles facing the camera, and shock rings flat on the ground.
import * as THREE from 'three';
import type { Fx } from '../fx';
import { gloss } from './materials';

const MAX = 460;
export class Particles {
  root = new THREE.Group(); private drops: THREE.InstancedMesh; private quads: THREE.InstancedMesh; private info: THREE.InstancedBufferAttribute; private m = new THREE.Matrix4(); private c = new THREE.Color();
  constructor() {
    this.drops = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 10), gloss(0xffffff, 0.2, { clearcoat: 1 }), MAX); this.drops.setColorAt(0, this.c); this.drops.castShadow = true; const g = new THREE.PlaneGeometry(2, 2); this.info = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 3), 3); g.setAttribute('aI', this.info);
    this.quads = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: `attribute vec3 aI; varying vec2 v; varying vec3 vI,vC; void main(){ v=uv*2.-1.; vI=aI; vC=instanceColor; vec4 o=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.); float c=cos(aI.z), s=sin(aI.z), k=length(instanceMatrix[0].xyz);
        if(aI.x>1.5) o=modelViewMatrix*instanceMatrix*vec4(position.x,0.,position.y,1.); else o.xy+=mat2(c,s,-s,c)*position.xy*k; gl_Position=projectionMatrix*o; }`,
      fragmentShader: `varying vec2 v; varying vec3 vI,vC; void main(){ float r=length(v), a=0.; vec3 c=vC;
        if(vI.x<.5) a=pow(max(0.,1.-r),1.3)*.75; else if(vI.x<1.5){ vec2 q=abs(v); a=max(0.,1.-pow(pow(q.x,.45)+pow(q.y,.45),2.2)); a=pow(a,.8)+exp(-r*r*18.)*.8; c*=2.2; } else { a=smoothstep(.62,.9,r)*(1.-smoothstep(.92,1.,r)); c*=1.3; }
        gl_FragColor=vec4(c,a*vI.y); }` }), MAX); this.quads.setColorAt(0, this.c); this.quads.frustumCulled = this.drops.frustumCulled = false; this.root.add(this.drops, this.quads);
  }
  update(fx: Fx) {
    let d = 0, q = 0; const { m, c } = this;
    for (const b of fx.bits) {
      if (b.kind === 'text') continue; const k = b.life / b.max; c.set(b.col);
      if (b.kind === 'drop') { const s = b.r * (0.35 + 0.65 * k); m.makeScale(s, s, s).setPosition(b.x, b.y, b.z); this.drops.setMatrixAt(d, m); this.drops.setColorAt(d++, c); continue; }
      const kind = b.kind === 'puff' ? 0 : b.kind === 'spark' ? 1 : 2, s = kind === 0 ? b.r * (3.4 - k * 1.5) : kind === 1 ? b.r * Math.sin(k * Math.PI) * 2.6 : b.r * (1 - k * k) * 1.1; m.makeScale(s, s, s).setPosition(b.x, b.y, b.z); this.quads.setMatrixAt(q, m); this.quads.setColorAt(q, c); this.info.setXYZ(q++, kind, kind === 0 ? k * 0.8 : kind === 1 ? 1 : k, k * 1.2);
    }
    this.drops.count = d; this.quads.count = q; this.drops.instanceMatrix.needsUpdate = this.quads.instanceMatrix.needsUpdate = this.info.needsUpdate = true; this.drops.instanceColor!.needsUpdate = this.quads.instanceColor!.needsUpdate = true;
  }
}
