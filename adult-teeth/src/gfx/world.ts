// The mouth around the playable tooth: gums, rings of giant teeth above and below, light shafts, drifting
// motes and crystals in the caves. None of it affects play.
import * as THREE from 'three';
import type { Level } from '../level';
import { NOISE, noise, dress, flesh, toothEnamel } from './materials';
import type { Mood } from './moods';
import { toothGeo } from './mouth';

const r1 = (n: number) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
export const rnd = r1;

export class World {
  root = new THREE.Group(); /** Height of the gum far below. */ floor: number; private u = { ...noise, uT: { value: 0 }, uC: { value: new THREE.Vector3() }, uH: { value: new THREE.Vector3() }, uD: { value: 0 } }; private motes: THREE.Points; private shafts: THREE.Mesh;

  constructor(L: Level, mood: Mood) {
    const box = new THREE.Box3().setFromArray(L.mesh.pos), c = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3()), y = this.floor = L.killY - 1.2;
    this.root.add(this.gum(c, size, y, mood), this.teeth(c, size, y, mood)); this.shafts = this.makeShafts(mood); this.motes = this.makeMotes(mood); this.root.add(this.shafts, this.motes);
  }
  /** Wet, folded gum that rises towards the surrounding teeth. */
  private gum(c: THREE.Vector3, size: THREE.Vector3, y: number, mood: Mood) {
    const g = new THREE.PlaneGeometry(size.x + 420, size.z + 420, 170, 130); g.rotateX(-Math.PI / 2); const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), k = Math.hypot(x / (size.x / 2 + 62), z / (size.z / 2 + 62)), a = Math.atan2(z, x), ridge = Math.exp(-(((k - 1) / 0.16) ** 2)) * (7 + 3 * Math.cos(a * 18)); p.setY(i, Math.sin(x * 0.11 + z * 0.05) * 1.3 + Math.sin(z * 0.13 - x * 0.04) * 1.3 + ridge - Math.max(0, k - 1.9) * 26); }
    g.computeVertexNormals(); const m = new THREE.Mesh(g, flesh(new THREE.Color(0xa8283e).lerp(new THREE.Color(mood.ground), 0.45), { rough: 0.62, calm: 0.5, bump: 'fbm(vWp*.35)*.8+fbm(vWp*1.3)*.16', color: 'float vein=1.-abs(fbm(vWp*.22+3.)*2.-1.); diffuseColor.rgb*=1.-.35*smoothstep(.93,1.,vein);' })); m.position.set(c.x, y, c.z); m.receiveShadow = true; return m;
  }
  private teeth(c: THREE.Vector3, size: THREE.Vector3, y: number, mood: Mood) {
    const g = new THREE.Group(), kinds = ['molar', 'premolar', 'canine', 'incisor', 'incisor', 'canine', 'premolar', 'molar'] as const, e = new THREE.Color(mood.enamel).lerp(new THREE.Color(mood.haze), 0.15), tint = `vec3(${(e.r * 0.7).toFixed(3)},${(e.g * 0.66).toFixed(3)},${(e.b * 0.72).toFixed(3)})`, mat = toothEnamel({ grime: { value: 0.4 }, dim: { value: 0 }, lit: { value: 0 } }, tint), high = Math.max(34, size.y * 0.8);
    // Radius out from the level, tooth size, how many, hanging from above?
    const rings: [number, number, number, boolean][] = [[66, 30, 18, false], [112, 54, 16, false], [64, 32, 17, true], [116, 56, 15, true]], place = kinds.slice(0, 4).map(() => [] as THREE.Matrix4[]), order = ['molar', 'premolar', 'canine', 'incisor'];
    rings.forEach(([out, s, n, up], ri) => { for (let i = 0; i < n; i++) {
      const j = i + ri * 5, a = (i + 0.5 * (ri & 1) + (r1(j) - 0.5) * 0.3) / n * Math.PI * 2, far = out + (r1(j * 3) - 0.5) * 9, w = s * (0.85 + r1(j * 7) * 0.35), tall = (ri % 2 ? high * 1.5 : high * 0.95) * (0.85 + r1(j * 5) * 0.4);
      place[order.indexOf(kinds[(i + ri) % 8])].push(new THREE.Matrix4().compose(new THREE.Vector3(c.x + Math.cos(a) * (size.x / 2 + far), up ? c.y + size.y / 2 + 62 + (ri === 3 ? 34 : 0) : y - 2, c.z + Math.sin(a) * (size.z / 2 + far)), new THREE.Quaternion().setFromEuler(new THREE.Euler((up ? Math.PI : 0) + (r1(j * 9) - 0.5) * 0.14, Math.PI / 2 - a, (r1(j * 11) - 0.5) * 0.12, 'YXZ')), new THREE.Vector3(w, tall, w)));
    } });
    place.forEach((l, k) => { const im = new THREE.InstancedMesh(toothGeo(order[k] as (typeof kinds)[number]), mat, l.length); im.geometry.userData.keep = true; im.frustumCulled = false; l.forEach((m, i) => im.setMatrixAt(i, m)); g.add(im); }); return g;
  }
  /** Slanting beams that stay with the camera but hold their place in the world as it moves. */
  private makeShafts(mood: Mood) {
    const n = 16, g = new THREE.PlaneGeometry(1, 1), a = new Float32Array(n * 4); for (let i = 0; i < n; i++) a.set([r1(i * 3 + 1), r1(i * 5 + 2), 1.6 + r1(i * 7) * 4.2, r1(i * 11)], i * 4);
    const ig = new THREE.InstancedBufferGeometry(); ig.index = g.index; ig.attributes.position = g.attributes.position; ig.attributes.uv = g.attributes.uv; ig.instanceCount = n; ig.setAttribute('aS', new THREE.InstancedBufferAttribute(a, 4)); const [fx, fy, fz] = mood.from;
    const m = new THREE.Mesh(ig, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { ...this.u, uCol: { value: new THREE.Color(mood.sun) }, uPow: { value: mood.shaft }, uDir: { value: new THREE.Vector3(fx, fy, fz).normalize() } },
      vertexShader: `attribute vec4 aS; uniform vec3 uC,uDir; varying vec2 v; varying float vS,vF; void main(){ v=uv; vS=aS.w; vec2 q=mod(aS.xy*90.-uC.xz+45.,90.)-45.; vec3 base=vec3(uC.x+q.x,uC.y-20.,uC.z+q.y); vec3 side=normalize(cross(uDir,cameraPosition-base)); vec3 p=base+uDir*(position.y+.5)*62.+side*position.x*aS.z*mix(1.7,1.,uv.y);
        float d=length(q); vF=smoothstep(9.,20.,distance(base.xz,cameraPosition.xz))*(1.-smoothstep(32.,44.,d)); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
      fragmentShader: `varying vec2 v; varying float vS,vF; uniform float uT,uD,uPow; uniform vec3 uCol; ${NOISE} void main(){ float e=sin(v.x*3.14159), n=.5+.5*vn(vec3(v.x*4.+vS*40.,uT*.12,vS*9.)); float a=e*e*n*smoothstep(0.,.3,v.y)*(1.-smoothstep(.7,1.,v.y))*(.6+.4*sin(uT*.35+vS*20.)); gl_FragColor=vec4(uCol*a*.075*uPow*vF*(1.-uD),1.); }` }));
    m.frustumCulled = false; m.renderOrder = 5; return m;
  }
  /** Specks that catch the light and swirl away from the hero. */
  private makeMotes(mood: Mood) {
    const n = 700, p = new Float32Array(n * 3), s = new Float32Array(n * 2); for (let i = 0; i < n; i++) { p.set([r1(i * 3), r1(i * 5 + 1), r1(i * 7 + 2)], i * 3); s.set([r1(i * 11), r1(i * 13)], i * 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aS', new THREE.BufferAttribute(s, 2));
    const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...this.u, uCol: { value: new THREE.Color(mood.sun).lerp(new THREE.Color(mood.rim), 0.4) }, uPx: { value: 720 } },
      vertexShader: `attribute vec2 aS; uniform vec3 uC,uH; uniform float uT,uPx; varying float vA,vB; void main(){ vec3 q=position*34.+vec3(sin(uT*.23+aS.x*30.)*1.4+uT*.12,cos(uT*.19+aS.y*30.)*1.2+uT*(.1+aS.x*.16),sin(uT*.21+aS.y*20.)*1.3); vec3 w=mod(q-uC+17.,34.)-17.+uC;
        vec3 d=w-uH; float l=length(d)+.001; w+=d/l*smoothstep(2.6,0.,l)*1.1; vec4 e=viewMatrix*vec4(w,1.); gl_Position=projectionMatrix*e; float z=-e.z; vB=1.-smoothstep(1.5,5.,z); gl_PointSize=min(60.,(.035+aS.y*aS.y*.075)*(1.+vB*1.5)*projectionMatrix[1][1]*uPx*.5/max(.4,z)*2.); vA=(.35+.65*sin(uT*(.6+aS.x)+aS.y*40.))*(1.-.6*vB)*(1.-smoothstep(11.,17.,l*.8)); }`,
      fragmentShader: 'varying float vA,vB; uniform vec3 uCol; void main(){ float r=length(gl_PointCoord-.5)*2.; float a=mix(exp(-r*r*7.),(1.-smoothstep(.75,1.,r))*.22,vB)*(1.-smoothstep(.9,1.,r)); gl_FragColor=vec4(uCol*max(0.,vA)*a*1.1,1.); }' }));
    m.frustumCulled = false; m.renderOrder = 6; return m;
  }
  update(t: number, centre: THREE.Vector3, hero: THREE.Vector3, dark: number, px: number) { this.u.uT.value = t; this.u.uC.value.copy(centre); this.u.uH.value.copy(hero); this.u.uD.value = dark; (this.motes.material as THREE.ShaderMaterial).uniforms.uPx.value = px; }
}

/** Fans of glowing crystal on the walls and roofs of caves. */
export function crystals(L: Level, mood: Mood, time: THREE.IUniform) {
  const M = L.mesh, spots: THREE.Matrix4[] = [], cols: THREE.Color[] = [], hue = new THREE.Color(mood.pulp).getHSL({ h: 0, s: 0, l: 0 }).h, up = new THREE.Vector3(0, 1, 0), n = new THREE.Vector3(), p = new THREE.Vector3(), q = new THREE.Quaternion(), taken: THREE.Vector3[] = [], count = M.carved.length;
  for (let i = 0; i < 9000 && spots.length < 900; i++) {
    const v = Math.floor(r1(i * 1.7 + 3) * count); if (M.carved[v] < 0.8 || M.nor[v * 3 + 1] > 0.35) continue; p.fromArray(M.pos, v * 3); n.fromArray(M.nor, v * 3); if (taken.some(t => t.distanceToSquared(p) < 14)) continue; taken.push(p.clone());
    const big = 0.5 + r1(i * 4.3) * 0.9, col = new THREE.Color().setHSL((hue + 0.84 + r1(i * 2.3) * 0.12) % 1, 0.75, 0.42), side = new THREE.Vector3(r1(i) - 0.5, r1(i + 5) - 0.5, r1(i + 9) - 0.5).cross(n).normalize();
    for (let k = 0; k < 6; k++) { const u = (k - 2.5) / 2.5, dir = n.clone().addScaledVector(side, u * 0.8).add(new THREE.Vector3(r1(i + k * 7) - 0.5, r1(i + k * 3) - 0.5, r1(i + k * 5) - 0.5).multiplyScalar(0.4)).normalize(); q.setFromUnitVectors(up, dir); spots.push(new THREE.Matrix4().compose(p.clone().addScaledVector(side, u * 0.2 * big).addScaledVector(n, -0.12), q, new THREE.Vector3(big, big * (1.5 - Math.abs(u) * 0.8) * (0.8 + r1(i + k * 11) * 0.5), big))); cols.push(col); }
  }
  if (!spots.length) return null;
  const g = new THREE.CylinderGeometry(0.1, 0.15, 1, 6, 1).toNonIndexed(), tip = new THREE.ConeGeometry(0.1, 0.24, 6).toNonIndexed(); tip.translate(0, 0.62, 0); const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute([...g.attributes.position.array, ...tip.attributes.position.array], 3)); geo.translate(0, 0.45, 0); geo.computeVertexNormals();
  const im = new THREE.InstancedMesh(geo, dress(new THREE.MeshPhysicalMaterial({ roughness: 0.08, clearcoat: 1, flatShading: true }), { uniforms: { uT: time }, fHead: 'uniform float uT;', color: 'diffuseColor.rgb*=.35+.8*clamp(vOp.y,0.,1.);', glow: 'float h=clamp(vOp.y,0.,1.); totalEmissiveRadiance+=diffuseColor.rgb*(.06+.55*h*h+.5*pow(1.-ndv,2.))*(.75+.25*sin(uT*1.3+vWp.x+vWp.z));' }), spots.length);
  spots.forEach((m, i) => { im.setMatrixAt(i, m); im.setColorAt(i, cols[i]); }); im.frustumCulled = false; return im;
}

/** Little sprouts of plaque. They sway, part around the hero and shrink away when polished. */
export class Sprouts {
  mesh: THREE.InstancedMesh; private clean: THREE.InstancedBufferAttribute; private u: Record<string, THREE.IUniform> = { uT: { value: 0 }, uH: { value: new THREE.Vector3() } };
  constructor(spots: { x: number; y: number; z: number; nx: number; ny: number; nz: number; seed: number }[], tint: string) {
    const stem = new THREE.CylinderGeometry(0.02, 0.045, 1, 5, 3, true); stem.translate(0, 0.5, 0); const head = new THREE.SphereGeometry(0.1, 7, 5); head.scale(1, 0.8, 1); head.translate(0, 1.02, 0);
    const pos: number[] = [], nor: number[] = [], idx: number[] = []; for (const g of [stem, head]) { const o = pos.length / 3; pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); idx.push(...Array.from(g.index!.array, i => i + o)); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setIndex(idx);
    this.clean = new THREE.InstancedBufferAttribute(new Float32Array(spots.length), 1); this.clean.setUsage(THREE.DynamicDrawUsage); geo.setAttribute('aC', this.clean); geo.setAttribute('aS', new THREE.InstancedBufferAttribute(new Float32Array(spots.map(s => s.seed)), 1));
    const mat = dress(new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.38, clearcoat: 0.8, clearcoatRoughness: 0.2 }), {
      uniforms: this.u, vHead: 'attribute float aC, aS; uniform float uT; uniform vec3 uH; varying float vS;',
      vert: `vS=aS; vec3 o=instanceMatrix[3].xyz; float hy=position.y, far=distance(o,cameraPosition); transformed*=(1.-smoothstep(0.,.55,aC))*(1.-smoothstep(46.,60.,far)); transformed.y*=1.+.6*aC*(1.-aC);
        vec2 dd=o.xz-uH.xz; float l=length(dd)+.001, near=smoothstep(1.5,.2,l)*smoothstep(1.6,.4,abs(o.y-uH.y)); transformed.xz+=(vec2(sin(uT*1.7+o.x*.9+aS*6.),cos(uT*1.5+o.z*.9+aS*9.))*.10+dd/l*near*.9)*hy*hy; transformed.y-=near*.3*hy;`,
      fHead: 'varying float vS;', color: `float k=clamp(vOp.y,0.,1.1); vec3 a=mix(vec3(.30,.21,.03),vec3(.62,.50,.07),k), b=mix(vec3(.80,.70,.14),vec3(.86,.40,.12),step(.6,fract(vS*7.))); b=mix(b,vec3(.62,.72,.12),step(.72,fract(vS*3.))); diffuseColor.rgb=mix(a,b,smoothstep(.88,.98,k))*${tint};`,
      glow: 'totalEmissiveRadiance+=diffuseColor.rgb*(.10+.55*pow(1.-ndv,2.)*smoothstep(.2,1.,vOp.y));' });
    this.mesh = new THREE.InstancedMesh(geo, mat, spots.length); const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), d = new THREE.Vector3();
    spots.forEach((s, i) => { const h = 0.3 + s.seed * s.seed * 0.75, w = 1.3 + r1(s.seed * 99) * 0.7; d.set(s.nx + (r1(i) - 0.5) * 0.6, s.ny, s.nz + (r1(i + 3) - 0.5) * 0.6).normalize(); this.mesh.setMatrixAt(i, m.compose(new THREE.Vector3(s.x, s.y, s.z), q.setFromUnitVectors(up, d), new THREE.Vector3(w, h, w))); });
    this.mesh.frustumCulled = false; this.mesh.receiveShadow = true;
  }
  wipe(i: number, v: number) { (this.clean.array as Float32Array)[i] = v; this.clean.needsUpdate = true; }
  update(t: number, hero: THREE.Vector3) { this.u.uT.value = t; (this.u.uH.value as THREE.Vector3).copy(hero); }
}
