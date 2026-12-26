// The playable tooth: enamel body, the plaque on it, and the coffee that floods it.
import * as THREE from 'three';
import type { Level, Look } from '../level';
import { NOISE, dress, gloss } from './materials';

const TINT: Record<Look, [enamel: string, warm: string, inside: string]> = { incisor: ['#cfd0cc', '#d2b88c', '#b9785a'], canine: ['#d4d3de', '#c4b2cc', '#8f62a0'], premolar: ['#d8d4c9', '#d8c4a2', '#8f5a3c'], molar: ['#d3cfc5', '#d6c09a', '#85563f'], mint: ['#cfdcda', '#a9cfc8', '#4f8f88'], storm: ['#c6ccd4', '#a8b4c4', '#5a6484'], night: ['#c4c4dc', '#a08fc0', '#5a3f8a'], gold: ['#e8b23c', '#c07c18', '#8a4f10'] };
const vec = (c: string) => { const k = new THREE.Color(c); return `vec3(${k.r.toFixed(3)},${k.g.toFixed(3)},${k.b.toFixed(3)})`; };

export function buildTooth(L: Level) {
  const M = L.mesh, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(M.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(M.nor, 3)); g.setAttribute('aAo', new THREE.BufferAttribute(M.ao, 1)); g.setAttribute('aIn', new THREE.BufferAttribute(M.carved, 1)); g.setIndex(new THREE.BufferAttribute(M.idx, 1));
  const [enamel, warm, inside] = TINT[L.look].map(vec), gum = L.killY.toFixed(1);
  const mat = dress(new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: L.look === 'gold' ? 0.34 : 0.46, metalness: L.look === 'gold' ? 0.72 : 0, clearcoat: 0.35, clearcoatRoughness: 0.3 }), {
    vHead: 'attribute float aAo, aIn; varying float vAo, vIn; varying vec3 vNw;', vert: 'vAo=aAo; vIn=aIn; vNw=normal;', fHead: 'varying float vAo, vIn; varying vec3 vNw;',
    color: `float up=smoothstep(.55,.9,vNw.y), n=fbm(vWp*vec3(.5,.22,.5)); vec3 c=mix(${warm},${enamel},smoothstep(.25,.75,up*.4+n*.35+smoothstep(${gum}-2.,${gum}+13.,vWp.y)*.62)); c*=.95+.09*fbm(vWp*vec3(2.,.6,2.));
      float line=sin(vWp.y*3.2+fbm(vWp*.5)*7.); c*=1.-.035*smoothstep(.2,1.,line)*(1.-up); float crack=abs(fbm(vWp*vec3(.7,.35,.7)+11.)-.5); c*=1.-.15*(1.-smoothstep(0.,.006,crack))*smoothstep(.55,.65,vn(vWp*.4));
      vec3 den=${inside}*mix(.55,1.35,fbm(vWp*.9)); den=mix(den,den*.45,smoothstep(.5,.9,vn(vWp*2.2))*.4); c=mix(c,den,smoothstep(.15,.7,vIn)*(1.-up*.25)); c*=mix(vec3(.30,.20,.24),vec3(1.),smoothstep(0.,.95,vAo)); diffuseColor.rgb=c;`,
    rough: 'roughnessFactor=mix(roughnessFactor,.58,smoothstep(.2,.8,vIn));', bump: '(fbm(vWp*vec3(1.4,.5,1.4))*.10+vn(vWp*vec3(7.,1.2,7.))*.008+fbm(vWp*2.1)*.16*vIn)*(.25+.75*NEAR_BY)',
    glow: 'totalEmissiveRadiance+=mix(vec3(.030,.028,.032),vec3(.05,.016,.010),vIn)*vAo+vec3(.55,.3,.28)*.16*pow(1.-ndv,3.)*vAo;',
  });
  const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; return m;
}

/** Plaque: a lumpy film over the enamel that dissolves with a minty fringe wherever Squirt treads. */
export class Plaque {
  mesh: THREE.Mesh; private clean: THREE.BufferAttribute; private slot: Int32Array; private fringe = new Map<number, number[]>(); private live = new Map<number, number>();
  constructor(L: Level) {
    const M = L.mesh, slot = this.slot = new Int32Array(M.grime.length).fill(-1), pos: number[] = [], nor: number[] = [], amt: number[] = [], idx: number[] = []; const put = (i: number) => { if (slot[i] < 0) { slot[i] = amt.length; amt.push(M.grime[i]); pos.push(M.pos[i * 3], M.pos[i * 3 + 1], M.pos[i * 3 + 2]); nor.push(M.nor[i * 3], M.nor[i * 3 + 1], M.nor[i * 3 + 2]); } return slot[i]; };
    for (let q = 0; q < M.idx.length; q += 3) { const [a, b, c] = [M.idx[q], M.idx[q + 1], M.idx[q + 2]]; if (M.grime[a] > 0 || M.grime[b] > 0 || M.grime[c] > 0) idx.push(put(a), put(b), put(c)); }
    // The thin fringe round a patch isn't scored, so each of its vertices goes when the nearest scored one does.
    const near: number[][] = amt.map(() => []), owner = new Int32Array(amt.length).fill(-1); for (let q = 0; q < idx.length; q += 3) for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) { near[idx[q + a]].push(idx[q + b]); near[idx[q + b]].push(idx[q + a]); }
    let edge: number[] = []; for (const i of M.spots) { const v = slot[i]; if (v >= 0) { owner[v] = v; edge.push(v); } } while (edge.length) { const more: number[] = []; for (const v of edge) for (const w of near[v]) if (owner[w] < 0) { owner[w] = owner[v]; more.push(w); } edge = more; }
    owner.forEach((o, v) => { if (o < 0) amt[v] = 0; else if (o !== v) { const l = this.fringe.get(o); if (l) l.push(v); else this.fringe.set(o, [v]); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('aG', new THREE.Float32BufferAttribute(amt, 1)); this.clean = new THREE.BufferAttribute(new Float32Array(amt.length), 1); this.clean.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aC', this.clean); g.setIndex(idx);
    this.mesh = new THREE.Mesh(g, dress(new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.3, clearcoat: 0.7, clearcoatRoughness: 0.25 }), {
      vHead: 'attribute float aG, aC; varying float vG, vC;', vert: 'vG=aG; vC=aC; transformed+=normal*((.05+.16*vn(position*1.7))*smoothstep(0.,.6,aG)-.03)*(1.-aC*.7);', fHead: 'varying float vG, vC; float wash(){ return smoothstep(.30,.72,vC+(vn(vWp*4.3)-.5)*.55*step(.01,vC)*step(vC,.99)); }',
      color: `float w=wash(), e=vG+(fbm(vWp*2.3)-.5)*.5; if(e<.26||w>.5) discard; float n=fbm(vWp*2.6); vec3 dirt=mix(vec3(.36,.26,.035),vec3(.82,.63,.13),smoothstep(.25,.72,n)); dirt=mix(dirt,vec3(.48,.50,.10),smoothstep(.5,.8,vn(vWp*1.2+4.))*.5); dirt*=mix(.62,1.,smoothstep(.26,.6,e))${L.look === 'gold' ? '*vec3(.42,.62,1.1)' : ''}; diffuseColor.rgb=mix(dirt,vec3(.86,.98,.94),smoothstep(.12,.5,w)*.85);`,
      rough: 'roughnessFactor=.26+.28*vn(vWp*6.);', bump: '(fbm(vWp*4.2)*.11+vn(vWp*14.)*.010)*NEAR_BY', glow: `float w=wash(); totalEmissiveRadiance+=smoothstep(.2,.5,w)*vec3(.05,.22,.20)+vec3(.30,.20,.02)*${L.look === 'gold' || L.look === 'night' ? '.2' : '1.'}*(.10+.3*pow(1.-ndv,2.));`,
    })); this.mesh.receiveShadow = true;
  }
  wipe(ids: number[]) { for (const i of ids) { const v = this.slot[i]; if (v < 0) continue; this.live.set(v, 0); for (const w of this.fringe.get(v) ?? []) this.live.set(w, 0); } }
  update(dt: number) { if (!this.live.size) return; const a = this.clean.array as Float32Array; for (const [i, v] of this.live) { const n = Math.min(1, v + dt * 3.4); a[i] = n; if (n >= 1) this.live.delete(i); else this.live.set(i, n); } this.clean.needsUpdate = true; }
}

/** Hot coffee with a swirl of crema on top and froth bobbing about. */
export class Coffee {
  root = new THREE.Group(); private u = { value: 0 }; private froth: THREE.InstancedMesh; private seat: [number, number, number][] = []; private m = new THREE.Matrix4();
  constructor(hx: number, hz: number, round: boolean, hole = 0) {
    const g = round ? new THREE.RingGeometry(Math.max(0.01, hole), hx, 96, 18) : new THREE.PlaneGeometry(hx * 2, hz * 2, Math.ceil(hx * 2), Math.ceil(hz * 2)); g.rotateX(-Math.PI / 2);
    this.root.add(new THREE.Mesh(g, dress(new THREE.MeshPhysicalMaterial({ color: 0x4a220d, roughness: 0.1, clearcoat: 1, side: THREE.DoubleSide }), {
      uniforms: { uT: this.u }, vHead: 'uniform float uT;', vert: 'transformed.y+=sin(position.x*.9+uT*1.7)*.07+sin(position.z*1.1-uT*1.3+position.x*.4)*.07;', fHead: `uniform float uT; float swirl(){ vec3 q=vec3(vWp.xz*.34,uT*.05); q.xy+=vec2(fbm(q*1.7),fbm(q*1.7+5.))*1.6; return smoothstep(.46,.66,fbm(q*2.)); }`,
      color: 'float s=swirl(); diffuseColor.rgb=mix(vec3(.10,.035,.012),vec3(.62,.36,.16),s);', rough: 'roughnessFactor=mix(.08,.42,swirl());', bump: 'fbm(vec3(vWp.xz*1.3,uT*.4))*.10', glow: 'totalEmissiveRadiance+=diffuseColor.rgb*.25+vec3(.9,.45,.15)*pow(1.-ndv,4.)*.35;',
    }))); this.root.children[0].receiveShadow = true;
    const n = Math.min(260, Math.round((round ? hx * hx * 2 : hx * hz * 4) * 0.35)); for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, r = hole + (hx - hole) * Math.sqrt(Math.random()); this.seat.push(round ? [Math.cos(a) * r, Math.sin(a) * r, 0.05 + Math.random() * 0.15] : [(Math.random() * 2 - 1) * hx, (Math.random() * 2 - 1) * hz, 0.05 + Math.random() * 0.15]); }
    this.froth = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 9), gloss(0xe9c598, 0.3, { emissive: 0x6a3c18, emissiveIntensity: 0.3 }), n); this.froth.frustumCulled = false; this.root.add(this.froth);
  }
  update(t: number) { this.u.value = t; this.seat.forEach(([x, z, r], i) => { const s = r * (1 + Math.sin(t * 2 + i) * 0.15); this.m.makeScale(s, s * 0.7, s).setPosition(x + Math.sin(t * 0.4 + i) * 0.3, Math.sin(x * 0.9 + t * 1.7) * 0.07 + 0.02, z + Math.cos(t * 0.35 + i) * 0.3); this.froth.setMatrixAt(i, this.m); }); this.froth.instanceMatrix.needsUpdate = true; }
}
export const raysMaterial = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 } }, vertexShader: 'varying vec2 v; void main(){ v=uv-.5; vec4 o=modelViewMatrix*vec4(0.,0.,0.,1.); o.xy+=position.xy; gl_Position=projectionMatrix*o; }',
  fragmentShader: `varying vec2 v; uniform float uT; ${NOISE} void main(){ float r=length(v)*2., a=atan(v.y,v.x); float k=.5+.5*sin(a*9.+uT*.5); k*=.5+.5*sin(a*5.-uT*.8); float f=(1.-smoothstep(.05,1.,r)); gl_FragColor=vec4(vec3(1.,.74,.28)*(k*f*f*.55+f*f*f*f*.55),1.); }` });
