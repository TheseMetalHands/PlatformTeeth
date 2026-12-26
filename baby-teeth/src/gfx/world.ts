// The space around the playable tooth: rows of giant teeth in their gums, light shafts, drifting
// motes, strings of saliva and soft shapes close to the lens. None of it affects play.
import * as THREE from 'three';
import type { Level } from '../level';
import { NOISE, noise, dress, flesh, toothEnamel } from './materials';
import { Kind, toothGeo } from './mouth';
import type { Palette } from './moods';

const r1 = (n: number) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
export interface Eye { x: number; y: number; w: number; h: number; t: number; /** 0 at the top of the level, 1 at the bottom. */ fy: number; }

/** A gum ridge with a row of teeth growing up from it (or hanging down). */
function row(L: Level, z: number, tall: number, seed: number, flip: boolean, gum: THREE.Material, tooth: THREE.Material) {
  const g = new THREE.Group(), kinds: Kind[] = ['incisor', 'incisor', 'canine', 'molar', 'molar', 'canine', 'incisor'], at: { x: number; k: Kind; s: number; w: number }[] = [];
  let x = -34 - r1(seed) * 5; for (let i = 0; x < L.w + 34; i++) { const k = kinds[(i + seed) % kinds.length], s = tall * (0.86 + r1(i * 3 + seed) * 0.26), w = s * (k === 'molar' ? 1.22 : 0.94); at.push({ x: x + w / 2, k, s, w }); x += w * (0.98 + (r1(i * 7 + seed) > 0.86 ? 0.5 : 0)); }
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  for (const k of ['incisor', 'canine', 'molar'] as Kind[]) {
    const list = at.filter(a => a.k === k), im = new THREE.InstancedMesh(toothGeo(k), tooth, list.length); im.geometry.userData.keep = true; im.frustumCulled = false; im.receiveShadow = false;
    list.forEach((a, i) => { q.setFromEuler(e.set((r1(a.x) - 0.5) * 0.16, (r1(a.x + 2) - 0.5) * 0.7, (r1(a.x + 5) - 0.5) * 0.14)); im.setMatrixAt(i, m.compose(new THREE.Vector3(a.x, (r1(a.x + 9) - 0.5) * tall * 0.12, 0), q, new THREE.Vector3(a.s, a.s * 1.12, a.s))); }); g.add(im);
  }
  // Gum: rises to a point between neighbours, bulges over each root and falls away below
  const span = L.w + 76, NX = Math.min(900, Math.round(span * 3.2)), NV = 18, pos: number[] = [], idx: number[] = [];
  for (let i = 0; i <= NX; i++) {
    const px = -38 + span * i / NX; let near = 9, root = 0; for (const a of at) { const d = Math.abs(px - a.x) / a.w; if (d < 0.75) { near = Math.min(near, Math.abs(d - 0.5)); root = Math.max(root, Math.cos(Math.min(1, d * 2) * Math.PI / 2)); } }
    const lift = Math.exp(-((near / 0.13) ** 2)) * 0.2 * tall;
    for (let j = 0; j <= NV; j++) { const v = j / NV, a = -0.5 + v * 2.2; pos.push(px, a < 1.571 ? lift * Math.max(0, Math.cos(a)) + (Math.cos(a) - 1) * tall * 0.24 + 0.05 * tall : -(tall * 0.19) - (a - 1.571) * tall * 3.2, Math.sin(Math.min(1.6, a)) * tall * (0.5 + 0.1 * root) + (a > 1.571 ? (a - 1.571) * tall * 0.5 : 0)); if (i < NX && j < NV) { const p = i * (NV + 1) + j; idx.push(p, p + 1, p + NV + 1, p + 1, p + NV + 2, p + NV + 1); } }
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals(); const ridge = new THREE.Mesh(geo, gum); ridge.frustumCulled = false; g.add(ridge);
  g.position.z = z; if (flip) { g.rotation.x = Math.PI; g.rotation.y = 0; } return g;
}

interface Layer { g: THREE.Group; at: number; drift: number; z: number; }
export class World {
  root = new THREE.Group(); private layers: Layer[] = []; private shafts: THREE.Mesh; private motes: THREE.Points; private near: THREE.Mesh; private u = { uT: { value: 0 }, uC: { value: new THREE.Vector3() }, uV: { value: new THREE.Vector2(24, 15) }, uD: { value: 0 }, uH: { value: new THREE.Vector3() } };
  /** Below this height (tiles, y down) the outside is hidden by rock. */
  private floor: number;

  constructor(private L: Level, look: Palette) {
    this.floor = L.theme === 'molar' ? 27 : 1e9;
    const u = { grime: { value: 0.42 }, dim: { value: L.dark ? 0.5 : 0 }, lit: { value: 0 } }, gum = flesh(new THREE.Color(0xb02c44).lerp(new THREE.Color(look.ground), 0.4), { rough: 0.36, bump: 'fbm(vWp*.9)*.3+vn(vWp*5.)*.02' }); gum.side = THREE.DoubleSide; const c = new THREE.Color(look.enamel).lerp(new THREE.Color(look.haze), 0.1), tooth = toothEnamel(u, `vec3(${(c.r * 0.52).toFixed(3)},${(c.g * 0.49).toFixed(3)},${(c.b * 0.54).toFixed(3)})`);
    // z, tooth height, resting place in half-screens at that distance, how far it drifts, hanging?
    const rows: [number, number, number, number, boolean][] = L.theme === 'canine' ? [[-13, 7.5, -0.98, 7, false], [-13, 6.5, 1.12, 7, true], [-27, 10, -0.8, 5, false], [-27, 9, 0.98, 5, true]] : [[L.theme === 'molar' ? -13 : -9, 4.6, -0.9, 3.5, false], [-19, 7.5, -0.62, 2.6, false], [-19, 6.5, 1.05, 2.6, true], [-34, 11, -0.42, 2, false], [-34, 10, 0.9, 2, true]];
    rows.forEach(([z, tall, at, drift, flip], i) => { const g = row(L, z, tall, i * 3 + L.w % 5, flip, gum, tooth); this.layers.push({ g, at, drift, z }); this.root.add(g); });
    this.shafts = this.makeShafts(look); this.motes = this.makeMotes(look); this.near = this.makeNear(look); this.root.add(this.shafts, this.motes, this.near);
  }
  private makeShafts(look: Palette) {
    const n = 7, g = new THREE.PlaneGeometry(1, 1), a = new Float32Array(n * 4); for (let i = 0; i < n; i++) a.set([(i + 0.5 + (r1(i) - 0.5) * 0.7) / n, 1.4 + r1(i * 3) * 3.4, -8 + r1(i * 5) * 9, r1(i * 7)], i * 4);
    const ig = new THREE.InstancedBufferGeometry(); ig.index = g.index; ig.attributes.position = g.attributes.position; ig.attributes.uv = g.attributes.uv; ig.instanceCount = n; ig.setAttribute('aS', new THREE.InstancedBufferAttribute(a, 4));
    const m = new THREE.Mesh(ig, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...noise, ...this.u, uCol: { value: new THREE.Color(look.sun) }, uPow: { value: look.shaft } },
      vertexShader: `attribute vec4 aS; uniform vec3 uC; uniform vec2 uV; varying vec2 v; varying float vS; void main(){ v=uv; vS=aS.w; float wide=uV.x*1.7; vec3 p; float cx=(aS.x-.5)*wide, lag=uC.x*(.55+aS.w*.25); cx=mod(cx-lag+wide*.5,wide)-wide*.5; float k=position.y+.5;
        p.x=uC.x+cx+position.x*aS.y*mix(1.9,1.,k)+(k-.5)*-9.; p.y=uC.y+(k-.5)*24.+1.; p.z=aS.z; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
      fragmentShader: `varying vec2 v; varying float vS; uniform float uT,uD,uPow; uniform vec3 uCol; ${NOISE} void main(){ float e=sin(v.x*3.14159); float n=.55+.45*vn(vec3(v.x*5.+vS*40.,uT*.12,vS*9.))+.35*(vn(vec3(v.x*13.,v.y*2.-uT*.05,vS*7.))-.5); float a=e*e*n*smoothstep(0.,.45,v.y)*(.55+.45*sin(uT*.35+vS*20.)); gl_FragColor=vec4(uCol*a*.16*uPow*(1.-uD),1.); }` }));
    m.frustumCulled = false; m.renderOrder = 5; return m;
  }
  /** Specks of mint dust that catch the light and swirl away from the hero. */
  private makeMotes(look: Palette) {
    const n = 420, p = new Float32Array(n * 3), s = new Float32Array(n * 2); for (let i = 0; i < n; i++) { p.set([r1(i * 3), r1(i * 5 + 1), r1(i * 7 + 2)], i * 3); s.set([r1(i * 11), r1(i * 13)], i * 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aS', new THREE.BufferAttribute(s, 2));
    const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...noise, ...this.u, uCol: { value: new THREE.Color(look.sun).lerp(new THREE.Color(look.rim), 0.35) }, uPx: { value: 1 } },
      vertexShader: `attribute vec2 aS; uniform vec3 uC,uH; uniform vec2 uV; uniform float uT; varying float vA,vB; void main(){ vec3 box=vec3(uV.x*1.6,uV.y*1.6,26.); vec3 q=position*box; q.xy+=vec2(sin(uT*.23+aS.x*30.)*1.4+uT*.12,cos(uT*.19+aS.y*30.)*1.2+uT*(.1+aS.x*.16)); vec3 c=vec3(uC.xy,-4.); vec3 w=mod(q-c+box*.5,box)-box*.5+c; w.z=position.z*26.-17.;
        vec2 d=w.xy-uH.xy; float l=length(d)+.001; w.xy+=d/l*smoothstep(2.6,0.,l)*1.1*smoothstep(5.,0.,abs(w.z)); vec4 e=viewMatrix*vec4(w,1.); gl_Position=projectionMatrix*e; float f=abs(w.z)/12.; vB=clamp(f,0.,1.); gl_PointSize=(.05+aS.y*aS.y*.12)*(1.+f*2.4)*projectionMatrix[1][1]*uV.y*36./-e.z; vA=(.35+.65*sin(uT*(.6+aS.x)+aS.y*40.))*(1.-.55*vB); }`,
      fragmentShader: 'varying float vA,vB; uniform vec3 uCol; void main(){ float r=length(gl_PointCoord-.5)*2.; float a=mix(exp(-r*r*7.),(1.-smoothstep(.75,1.,r))*.3,vB)*(1.-smoothstep(.9,1.,r)); gl_FragColor=vec4(uCol*max(0.,vA)*a*1.1,1.); }' }));
    m.frustumCulled = false; m.renderOrder = 6; return m;
  }
  /** Gum and droplets very close to the camera, far out of focus, framing the shot. */
  private makeNear(look: Palette) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, uniforms: { ...noise, ...this.u, uCol: { value: new THREE.Color(look.ground).multiplyScalar(0.16) }, uRim: { value: new THREE.Color(look.rim) } },
      vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }',
      fragmentShader: `varying vec2 v; uniform vec3 uC,uCol,uRim; uniform vec2 uV; uniform float uT; ${NOISE} void main(){ float x=v.x*uV.x+uC.x*1.75, y=v.y*uV.y;
        float lo=-1.35+2.6*pow(vn(vec3(x*.115,1.5,2.)),2.)+.55*vn(vec3(x*.36,4.,1.))+uC.z*1.1, hi=-1.3+2.5*pow(vn(vec3(x*.1+40.,7.5,3.)),2.)+.6*vn(vec3(x*.33,9.,1.))+(1.-uC.z)*.5;
        float a=smoothstep(.85,-.55,y-lo), b=smoothstep(.95,-.6,uV.y-y-hi); float k=max(a,b); float e=k*(1.-k)*4.; gl_FragColor=vec4(uCol+uRim*e*.05,k*.94); }` }));
    m.frustumCulled = false; m.renderOrder = 50; return m;
  }
  update(e: Eye, hero: THREE.Vector3, dark: number) {
    this.u.uT.value = e.t; this.u.uC.value.set(e.x, e.y, e.fy); this.u.uV.value.set(e.w, e.h); this.u.uD.value = dark; this.u.uH.value.copy(hero);
    const out = -e.y < this.floor; for (const l of this.layers) { l.g.visible = out; const H = e.h / 2 * (23.2 - l.z) / 23.2, fy = this.L.theme === 'molar' ? Math.min(1, -e.y / 20) : e.fy; l.g.position.y = e.y + l.at * H + (fy - 0.5) * l.drift + Math.sin(e.t * 0.5 + l.z) * 0.05; }
    this.near.visible = this.L.theme !== 'molar' || out;
  }
}

/** Mist pooling at the bottom of a pit. */
export function pitMist(L: Level, look: Palette) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(L.w + 60, 9), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...noise, uT: { value: 0 }, uCol: { value: new THREE.Color(look.haze).multiplyScalar(0.75) } },
    vertexShader: 'varying vec2 v; varying vec3 w; void main(){ v=uv; w=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }',
    fragmentShader: `varying vec2 v; varying vec3 w; uniform float uT; uniform vec3 uCol; ${NOISE} void main(){ float n=fbm(vec3(w.x*.22+uT*.1,w.y*.4-uT*.05,uT*.06)); float a=smoothstep(1.,.05,v.y+(n-.5)*.9); gl_FragColor=vec4(uCol,a*.62); }` }));
  m.position.set(L.w / 2, -L.h + 2.6, -2.6); m.frustumCulled = false; m.renderOrder = 3; return m;
}

/** Little sprouts of plaque all along the dirty enamel. They sway, part around the hero and shrink away when polished. */
export class Sprouts {
  mesh: THREE.InstancedMesh; private u: Record<string, THREE.IUniform>;
  constructor(spots: { x: number; y: number; z: number; cx: number; cy: number; seed: number; tilt: number }[], clean: THREE.Texture) {
    const stem = new THREE.CylinderGeometry(0.018, 0.04, 1, 6, 5, true); stem.translate(0, 0.5, 0); const head = new THREE.SphereGeometry(0.085, 9, 7); head.scale(1, 0.85, 1); head.translate(0, 1.02, 0);
    const pos: number[] = [], nor: number[] = [], idx: number[] = []; for (const g of [stem, head]) { const o = pos.length / 3; pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); idx.push(...Array.from(g.index!.array, i => i + o)); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setIndex(idx);
    geo.setAttribute('aCell', new THREE.InstancedBufferAttribute(new Float32Array(spots.flatMap(s => [s.cx, s.cy])), 2)); geo.setAttribute('aS', new THREE.InstancedBufferAttribute(new Float32Array(spots.map(s => s.seed)), 1));
    this.u = { uClean: { value: clean }, uT: { value: 0 }, uH: { value: new THREE.Vector3() } };
    const mat = dress(new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.38, clearcoat: 0.8, clearcoatRoughness: 0.2 }), {
      uniforms: this.u, vHead: 'attribute vec2 aCell; attribute float aS; uniform sampler2D uClean; uniform float uT; uniform vec3 uH; varying float vS;',
      vert: `vS=aS; float cl=texture2D(uClean,aCell).r; vec3 o=instanceMatrix[3].xyz; float hy=position.y; transformed*=1.-smoothstep(0.,.55,cl); transformed.y*=1.+.6*cl*(1.-cl);
        vec2 dd=o.xy-uH.xy; float near=smoothstep(1.35,.1,length(dd-vec2(0.,-.3))); float sway=sin(uT*1.7+o.x*.9+aS*6.)*.10+sin(uT*3.1+aS*20.)*.04; transformed.x+=(sway+sign(dd.x+.001)*near*.75)*hy*hy; transformed.y-=near*.3*hy; transformed.z+=cos(uT*1.3+aS*9.)*.05*hy;`,
      fHead: 'varying float vS;', color: 'float k=clamp(vOp.y,0.,1.1); vec3 a=mix(vec3(.30,.21,.03),vec3(.62,.50,.07),k), b=mix(vec3(.80,.70,.14),vec3(.86,.40,.12),step(.6,fract(vS*7.))); b=mix(b,vec3(.62,.72,.12),step(.72,fract(vS*3.))); diffuseColor.rgb=mix(a,b,smoothstep(.88,.98,k));',
      glow: 'totalEmissiveRadiance+=diffuseColor.rgb*(.10+.55*pow(1.-ndv,2.)*smoothstep(.2,1.,vOp.y));' });
    this.mesh = new THREE.InstancedMesh(geo, mat, spots.length); const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    spots.forEach((s, i) => { const h = 0.2 + s.seed * s.seed * 0.42, w = 0.75 + r1(s.seed * 99) * 0.7; q.setFromEuler(e.set((r1(i) - 0.35) * 0.7, r1(i + 3) * 6, s.tilt + (r1(i + 7) - 0.5) * 0.7)); this.mesh.setMatrixAt(i, m.compose(new THREE.Vector3(s.x, s.y, s.z), q, new THREE.Vector3(w, h, w))); });
    this.mesh.castShadow = false; this.mesh.receiveShadow = true; this.mesh.frustumCulled = false;
  }
  update(t: number, hero: THREE.Vector3) { this.u.uT.value = t; this.u.uH.value.copy(hero); }
}
