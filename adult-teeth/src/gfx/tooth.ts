// The playable tooth: enamel body, the plaque on it, and the coffee that floods it.
import * as THREE from 'three';
import type { Level } from '../level';
import { NOISE, noise, dress, gloss } from './materials';
import { MOODS } from './moods';
import { Sprouts, rnd } from './world';

const vec = (c: string) => { const k = new THREE.Color(c); return `vec3(${k.r.toFixed(3)},${k.g.toFixed(3)},${k.b.toFixed(3)})`; };

export function buildTooth(L: Level, time: THREE.IUniform) {
  const M = L.mesh, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(M.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(M.nor, 3)); g.setAttribute('aAo', new THREE.BufferAttribute(M.ao, 1)); g.setAttribute('aIn', new THREE.BufferAttribute(M.carved, 1)); g.setIndex(new THREE.BufferAttribute(M.idx, 1));
  const mood = MOODS[L.look], [enamel, warm, deep, pulp] = [mood.enamel, mood.warm, mood.deep, mood.pulp].map(vec), gum = L.killY.toFixed(1), gilt = L.look === 'gold';
  const mat = dress(new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.34, metalness: gilt ? 0.7 : 0, clearcoat: 0.4, clearcoatRoughness: 0.2 }), { calm: gilt ? 1.8 : 1.05,
    uniforms: { uT: time }, vHead: 'attribute float aAo, aIn; varying float vAo, vIn; varying vec3 vNw;', vert: 'vAo=aAo; vIn=aIn; vNw=normal;',
    fHead: `varying float vAo, vIn; varying vec3 vNw; uniform float uT; float ridge(vec3 p){ return 1.-abs(vn(p)*2.-1.); }
      float flank(){ return 1.-smoothstep(.30,.62,vNw.y); }
      // How far the enamel has worn through: 0 at the surface, 1 where dentine shows, 2 at the living pulp. Only walls and caves wear.
      float worn(){ float w=smoothstep(.45,.66,fbm(vWp*vec3(.15,.11,.15)+3.)+.10*(fbm(vWp*.9)-.5)+.16*smoothstep(${gum}+12.,${gum}+1.,vWp.y)); return max(w*2.*flank(), smoothstep(.15,.6,vIn)*(1.05+.95*smoothstep(.42,.62,fbm(vWp*.23+20.)))*(1.-.75*smoothstep(.5,.8,vNw.y))); }
      // Veins at two depths. Shifting each by the view angle makes the inside look hollow and glassy.
      float vein(vec3 p){ vec3 w=vec3(vn(p*.7),vn(p*.7+7.),vn(p*.7+13.))*1.7; float a=ridge((p+w)*.5), b=ridge((p+w)*1.25+3.); return smoothstep(.93,1.,a)+.45*smoothstep(.94,1.,b)*smoothstep(.55,.9,a); }`,
    color: `float up=smoothstep(.55,.9,vNw.y), n=fbm(vWp*vec3(.5,.22,.5)), d=worn(); vec3 c=mix(mix(${enamel},${warm},.45),${enamel}*1.03,smoothstep(.2,.7,up*.45+n*.5+smoothstep(${gum}-2.,${gum}+13.,vWp.y)*.4)); c*=.94+.11*fbm(vWp*vec3(2.,.6,2.));
      float line=sin(vWp.y*3.2+fbm(vWp*.5)*7.); c*=1.-.05*smoothstep(.2,1.,line)*(1.-up); float crack=abs(fbm(vWp*vec3(.7,.35,.7)+11.)-.5); c*=1.-.34*(1.-smoothstep(0.,.007,crack))*smoothstep(.5,.62,vn(vWp*.4));
      // Dentine: fibres running down the wall behind a crisp seam, then pulp
      float seam=d-.62-.12*(fbm(vWp*1.6)-.5), fib=fbm(vec3(vWp.x*3.4,vWp.y*.35,vWp.z*3.4)), fine=vn(vec3(vWp.x*13.,vWp.y*.9,vWp.z*13.)); vec3 den=mix(${warm},${deep},smoothstep(.7,1.6,d+(fib-.5)*.6)); den*=.74+.36*fib+.10*fine; den=mix(den,den*den*1.5,.35);
      c=mix(c,den,smoothstep(-.05,.06,seam)); c*=1.-.5*exp(-seam*seam*220.); c+=.10*exp(-pow(seam+.16,2.)*110.);
      c=mix(c,mix(${deep}*.30,${pulp}*.10,fbm(vWp*.9+4.)),smoothstep(1.35,1.9,d+(fbm(vWp*.6+9.)-.5)*.5)); c*=mix(vec3(.22,.13,.18),vec3(1.),smoothstep(0.,.95,vAo)); diffuseColor.rgb=c;`,
    rough: 'float d=worn(); roughnessFactor=mix(.34+.14*vn(vWp*2.),.62,smoothstep(.55,.75,d)); roughnessFactor=mix(roughnessFactor,.3,smoothstep(1.5,1.95,d));', bump: 'fbm(vWp*vec3(1.4,.5,1.4))*mix(.09,.26,smoothstep(.5,1.4,worn()))+vn(vWp*vec3(8.,1.2,8.))*.010-.10*smoothstep(.56,.68,worn())',
    glow: `float d=worn(), in_=smoothstep(1.35,1.9,d+(fbm(vWp*.6+9.)-.5)*.5); vec3 look=(vWp-cameraPosition)*.05; float beat=.72+.28*sin(uT*1.7-length(vWp-cameraPosition)*.35);
      float v1=in_>.01?vein(vWp):0., v2=in_>.01?vein(vWp*1.2+look*3.+30.):0.; totalEmissiveRadiance+=in_*${pulp}*(v1*.6*beat+v2*.14+.012)*(.35+.65*vAo)+${pulp}*.035*smoothstep(.9,1.5,d)*(1.-in_);
      totalEmissiveRadiance+=vec3(.022,.022,.030)*(1.-smoothstep(.4,.8,d))*vAo+mix(vec3(.55,.42,.40),${pulp},.25)*.20*pow(1.-ndv,3.)*vAo;`,
  });
  const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; return m;
}

/** Plaque: a lumpy film over the enamel that dissolves with a minty fringe wherever Squirt treads. */
export class Plaque {
  mesh: THREE.Mesh; sprouts: Sprouts; private grown = new Map<number, number[]>(); private clean: THREE.BufferAttribute; private slot: Int32Array; private fringe = new Map<number, number[]>(); private live = new Map<number, number>();
  constructor(L: Level) {
    const M = L.mesh, slot = this.slot = new Int32Array(M.grime.length).fill(-1), pos: number[] = [], nor: number[] = [], amt: number[] = [], idx: number[] = []; const put = (i: number) => { if (slot[i] < 0) { slot[i] = amt.length; amt.push(M.grime[i]); pos.push(M.pos[i * 3], M.pos[i * 3 + 1], M.pos[i * 3 + 2]); nor.push(M.nor[i * 3], M.nor[i * 3 + 1], M.nor[i * 3 + 2]); } return slot[i]; };
    for (let q = 0; q < M.idx.length; q += 3) { const [a, b, c] = [M.idx[q], M.idx[q + 1], M.idx[q + 2]]; if (M.grime[a] > 0 || M.grime[b] > 0 || M.grime[c] > 0) idx.push(put(a), put(b), put(c)); }
    // The thin fringe round a patch isn't scored, so each of its vertices goes when the nearest scored one does.
    const near: number[][] = amt.map(() => []), owner = new Int32Array(amt.length).fill(-1); for (let q = 0; q < idx.length; q += 3) for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) { near[idx[q + a]].push(idx[q + b]); near[idx[q + b]].push(idx[q + a]); }
    let edge: number[] = []; for (const i of M.spots) { const v = slot[i]; if (v >= 0) { owner[v] = v; edge.push(v); } } while (edge.length) { const more: number[] = []; for (const v of edge) for (const w of near[v]) if (owner[w] < 0) { owner[w] = owner[v]; more.push(w); } edge = more; }
    owner.forEach((o, v) => { if (o < 0) amt[v] = 0; else if (o !== v) { const l = this.fringe.get(o); if (l) l.push(v); else this.fringe.set(o, [v]); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('aG', new THREE.Float32BufferAttribute(amt, 1)); this.clean = new THREE.BufferAttribute(new Float32Array(amt.length), 1); this.clean.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aC', this.clean); g.setIndex(idx);
    const dull = L.look === 'gold' || L.look === 'night' ? '.3' : '1.', tint = L.look === 'gold' ? 'vec3(.42,.62,1.1)' : 'vec3(1.)';
    this.mesh = new THREE.Mesh(g, dress(new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.12 }), { calm: 0.95,
      vHead: 'attribute float aG, aC; varying float vG, vC;', vert: 'vG=aG; vC=aC; float lump=vn(position*1.7), knob=smoothstep(.55,.85,vn(position*1.15+9.)); transformed+=normal*((.07+.20*lump+.22*knob)*smoothstep(0.,.6,aG)-.03)*(1.-aC*.7);', fHead: 'varying float vG, vC; float wash(){ return smoothstep(.30,.72,vC+(vn(vWp*4.3)-.5)*.55*step(.01,vC)*step(vC,.99)); }',
      color: `float w=wash(), e=vG+(fbm(vWp*2.3)-.5)*.5; if(e<.26||w>.5) discard; float n=fbm(vWp*3.1), pits=smoothstep(.62,.80,vn(vWp*6.5+2.)); vec3 dirt=mix(vec3(.20,.12,.015),vec3(.80,.56,.07),smoothstep(.22,.70,n)); dirt=mix(dirt,vec3(.40,.47,.07),smoothstep(.45,.78,vn(vWp*.9+4.))*.75); dirt=mix(dirt,vec3(.62,.24,.05),smoothstep(.60,.84,vn(vWp*.7+20.))*.6);
        dirt*=1.-.5*pits; dirt*=mix(.42,1.,smoothstep(.26,.7,e))*${tint}; diffuseColor.rgb=mix(dirt,vec3(.86,.98,.94),smoothstep(.12,.5,w)*.85);`,
      rough: 'roughnessFactor=.16+.4*vn(vWp*6.);', bump: 'fbm(vWp*4.2)*.15-smoothstep(.62,.80,vn(vWp*6.5+2.))*.05+vn(vWp*14.)*.010', glow: `float w=wash(); totalEmissiveRadiance+=smoothstep(.15,.5,w)*vec3(.12,.60,.55)+vec3(.42,.24,.02)*${dull}*(.05+.42*pow(1.-ndv,2.5));`,
    })); this.mesh.receiveShadow = true;
    // Sprouts grow in clumps, and only where the plaque is thick
    const spots: ConstructorParameters<typeof Sprouts>[0] = [], clump = (x: number, z: number) => Math.sin(x * 0.55 + Math.sin(z * 0.4) * 2) * Math.sin(z * 0.6 + Math.sin(x * 0.35) * 2), owners: number[] = [];
    amt.forEach((a, v) => { const [x, y, z] = pos.slice(v * 3, v * 3 + 3), c = clump(x, z); if (a < 0.7 || c < 0.12 || rnd(v * 1.3) > 0.12 + c * 0.75) return; spots.push({ x: x + (rnd(v) - 0.5) * 0.3, y: y + 0.02, z: z + (rnd(v + 5) - 0.5) * 0.3, nx: nor[v * 3], ny: nor[v * 3 + 1], nz: nor[v * 3 + 2], seed: rnd(v * 7.7) * (0.55 + c * 0.45) }); owners.push(v); });
    const few = Math.max(1, spots.length / 5200), keep = spots.map((_, i) => Math.floor(i / few) !== Math.floor((i - 1) / few)); this.sprouts = new Sprouts(spots.filter((_, i) => keep[i]), tint); owners.filter((_, i) => keep[i]).forEach((v, i) => { const l = this.grown.get(v); if (l) l.push(i); else this.grown.set(v, [i]); });
  }
  wipe(ids: number[]) { for (const i of ids) { const v = this.slot[i]; if (v < 0) continue; this.live.set(v, 0); for (const w of this.fringe.get(v) ?? []) this.live.set(w, 0); } }
  update(dt: number) { if (!this.live.size) return; const a = this.clean.array as Float32Array; for (const [i, v] of this.live) { const n = Math.min(1, v + dt * 3.4); a[i] = n; for (const k of this.grown.get(i) ?? []) this.sprouts.wipe(k, n); if (n >= 1) this.live.delete(i); else this.live.set(i, n); } this.clean.needsUpdate = true; }
}

/** Hot coffee with a swirl of crema on top and froth bobbing about. */
export class Coffee {
  root = new THREE.Group(); private u = { value: 0 }; private froth: THREE.InstancedMesh; private seat: [number, number, number][] = []; private m = new THREE.Matrix4();
  constructor(hx: number, hz: number, round: boolean, hole = 0) {
    const g = round ? new THREE.RingGeometry(Math.max(0.01, hole), hx, 96, 18) : new THREE.PlaneGeometry(hx * 2, hz * 2, Math.ceil(hx * 2), Math.ceil(hz * 2)); g.rotateX(-Math.PI / 2);
    this.root.add(new THREE.Mesh(g, dress(new THREE.MeshPhysicalMaterial({ color: 0x4a220d, roughness: 0.1, clearcoat: 1, side: THREE.DoubleSide }), {
      uniforms: { uT: this.u }, vHead: 'uniform float uT;', vert: 'transformed.y+=sin(position.x*.9+uT*1.7)*.07+sin(position.z*1.1-uT*1.3+position.x*.4)*.07;', fHead: `uniform float uT; float swirl(){ vec3 q=vec3(vWp.xz*.34,uT*.05); q.xy+=vec2(fbm(q*1.7),fbm(q*1.7+5.))*1.6; return smoothstep(.46,.66,fbm(q*2.)); }`,
      color: 'float s=swirl(); diffuseColor.rgb=mix(vec3(.10,.035,.012),vec3(.62,.36,.16),s);', rough: 'roughnessFactor=mix(.08,.42,swirl());', bump: 'fbm(vec3(vWp.xz*1.3,uT*.5))*.16+vn(vec3(vWp.xz*3.4,uT))*.03', glow: 'float ca=1.-abs(2.*fbm(vec3(vWp.xz*.6,uT*.2))-1.); totalEmissiveRadiance+=diffuseColor.rgb*.16+vec3(.62,.20,.05)*pow(ca,8.)*.5+vec3(.9,.42,.12)*pow(1.-ndv,3.)*.35;',
    }))); this.root.children[0].receiveShadow = true;
    const n = Math.min(520, Math.round((round ? hx * hx * 2 : hx * hz * 4) * 0.7)); for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, r = hole + (hx - hole) * Math.sqrt(Math.random()), big = () => 0.035 + Math.random() ** 3 * 0.24; this.seat.push(round ? [Math.cos(a) * r, Math.sin(a) * r, big()] : [(Math.random() * 2 - 1) * hx, (Math.random() * 2 - 1) * hz, big()]); }
    this.froth = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 9), gloss(0xe9c598, 0.3, { emissive: 0x6a3c18, emissiveIntensity: 0.3 }), n); this.froth.frustumCulled = false; this.root.add(this.froth);
  }
  update(t: number) { this.u.value = t; this.seat.forEach(([x, z, r], i) => { const s = r * (1 + Math.sin(t * 2 + i) * 0.15); this.m.makeScale(s, s * 0.7, s).setPosition(x + Math.sin(t * 0.4 + i) * 0.3, Math.sin(x * 0.9 + t * 1.7) * 0.07 + 0.02, z + Math.cos(t * 0.35 + i) * 0.3); this.froth.setMatrixAt(i, this.m); }); this.froth.instanceMatrix.needsUpdate = true; }
}
export const raysMaterial = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...noise, uT: { value: 0 } }, vertexShader: 'varying vec2 v; void main(){ v=uv-.5; vec4 o=modelViewMatrix*vec4(0.,0.,0.,1.); o.xy+=position.xy; gl_Position=projectionMatrix*o; }',
  fragmentShader: `varying vec2 v; uniform float uT; ${NOISE} void main(){ float r=length(v)*2., a=atan(v.y,v.x); float k=.5+.5*sin(a*9.+uT*.5); k*=.5+.5*sin(a*5.-uT*.8); float f=(1.-smoothstep(.05,1.,r)); gl_FragColor=vec4(vec3(1.,.74,.28)*(k*f*f*.55+f*f*f*f*.55),1.); }` });
