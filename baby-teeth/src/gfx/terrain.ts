// The playable tooth: enamel body, the grime on it, and the cave wall behind.
import * as THREE from 'three';
import { FROST, Level, SOLID, T, isSlope, slopeHeight } from '../level';
import { Palette, moodOf } from './moods';
import { Pt, trace } from './trace';
import { dress, flesh } from './materials';
import { Sprouts } from './world';

export const FRONT = 1.1, BACK = -2.4, BEVEL = 0.24;

const vec = (c: string) => { const k = new THREE.Color(c); return `vec3(${k.r.toFixed(3)},${k.g.toFixed(3)},${k.b.toFixed(3)})`; };

export function roundLoop(l: Pt[], radius: number): THREE.Vector2[] {
  const out: THREE.Vector2[] = [], n = l.length;
  for (let i = 0; i < n; i++) {
    const p = l[i], a = l[(i + n - 1) % n], b = l[(i + 1) % n], la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]);
    const ux = (a[0] - p[0]) / la, uy = (a[1] - p[1]) / la, vx = (b[0] - p[0]) / lb, vy = (b[1] - p[1]) / lb;
    const square = Math.abs(ux * vx + uy * vy) < 0.1, r = Math.min(radius, la / 2.05, lb / 2.05), k = square ? 7 : 4;
    for (let j = 0; j <= k; j++) {
      const t = j / k, c = Math.cos(t * Math.PI / 2), n = Math.sin(t * Math.PI / 2), q = (1 - t) * (1 - t), e = t * t;   // a true arc for square corners, a soft blend for slopes
      const x = square ? (ux + vx) * r - vx * r * c - ux * r * n : ux * r * q + vx * r * e, y = square ? (uy + vy) * r - vy * r * c - uy * r * n : uy * r * q + vy * r * e; out.push(new THREE.Vector2(p[0] + x, -(p[1] + y)));
    }
  }
  return out;
}

/** How deep each point is inside the tooth, in tiles, as a texture the enamel shader reads. */
const maps: THREE.Texture[] = [], perLevel = <X extends THREE.Texture>(t: X) => { maps.push(t); return t; };
/** Lets go of the last level's maps. */
export function freeMaps() { for (const t of maps.splice(0)) t.dispose(); }
function depthMap(L: Level) {
  const R = 8, w = L.w * R, h = L.h * R, d = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const t = L.tiles[((y / R) | 0) * L.w + ((x / R) | 0)];
    const inside = t === SOLID || (isSlope(t) && (R - (y % R)) / R * T <= slopeHeight(t, (x % R + 0.5) / R));
    d[y * w + x] = inside ? 1e3 : 0;
  }
  const at = (x: number, y: number) => (x < 0 || y < 0 || x >= w || y >= h ? 1e3 : d[y * w + x]);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (d[i]) d[i] = Math.min(d[i], at(x - 1, y) + 1, at(x, y - 1) + 1, at(x - 1, y - 1) + 1.414, at(x + 1, y - 1) + 1.414); }
  for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) { const i = y * w + x; if (d[i]) d[i] = Math.min(d[i], at(x + 1, y) + 1, at(x, y + 1) + 1, at(x + 1, y + 1) + 1.414, at(x - 1, y + 1) + 1.414); }
  const px = new Uint8Array(w * h); for (let i = 0; i < px.length; i++) px[i] = Math.min(255, d[i] / R / 6 * 255);
  const t = new THREE.DataTexture(px, w, h, THREE.RedFormat); t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return perLevel(t);
}

export function buildTooth(L: Level, time: THREE.IUniform) {
  const group = new THREE.Group(), loops = trace(L).map(l => roundLoop(l, 0.32));
  // The biggest loop is always an outside edge, so its winding tells solids from holes.
  const areas = loops.map(l => THREE.ShapeUtils.area(l)), big = areas.reduce((b, v) => (Math.abs(v) > Math.abs(b) ? v : b), 0);
  const outers = loops.filter((_, i) => areas[i] * big > 0), inners = loops.filter((_, i) => areas[i] * big < 0);
  const shapes = outers.map(o => ({ o, holes: [] as THREE.Vector2[][], a: Math.abs(THREE.ShapeUtils.area(o)) })).sort((p, q) => p.a - q.a);
  for (const h of inners) shapes.find(s => inside(h[0], s.o))?.holes.push(h);

  const map = depthMap(L), c = moodOf(L);
  const mat = dress(new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.3, clearcoat: 0.85, clearcoatRoughness: 0.1 }), {
    uniforms: { uMap: { value: map }, uSize: { value: new THREE.Vector2(L.w, L.h) }, uT: time },
    fHead: `uniform sampler2D uMap; uniform vec2 uSize; uniform float uT; float dp(vec2 p){ return texture2D(uMap, vec2(p.x,-p.y)/uSize).r*6.; } float deep(){ return dp(vWp.xy); }
      float ridge(vec3 p){ return 1.-abs(vn(p)*2.-1.); }
      // Veins at two depths. Shifting each by the view angle makes the inside look hollow and glassy.
      float vein(vec2 p,float s){ vec2 w=vec2(vn(vec3(p*.7,s)),vn(vec3(p*.7,s+7.)))*1.6; float a=ridge(vec3((p+w)*.62,s)), b=ridge(vec3((p+w)*1.5,s+3.)); return smoothstep(.93,1.,a)+.45*smoothstep(.94,1.,b)*smoothstep(.55,.9,a); }`,
    color: `float d0=deep(), wob=(fbm(vWp*vec3(1.1,1.1,.6))-.5)*.7, d=d0+wob; vec2 e=vec2(.35,0.), gr=vec2(dp(vWp.xy+e)-dp(vWp.xy-e),dp(vWp.xy+e.yx)-dp(vWp.xy-e.yx)); gr/=length(gr)+.02; float side=smoothstep(.35,.65,abs(gr.x));
      // Clear outer enamel, a crisp seam, then fibrous dentine running inwards, then living pulp
      vec3 c=mix(${vec(c.enamel)}*1.04,mix(${vec(c.enamel)},${vec(c.warm)},.5),smoothstep(.1,.95,d)); float seam=d0-.86-.34*(fbm(vWp*vec3(1.5,1.5,.7)+5.)-.5)-.05*vn(vWp*5.);
      float fib=mix(fbm(vec3(vWp.x*4.2+wob*1.5,vWp.y*.42,1.)),fbm(vec3(vWp.x*.42,vWp.y*4.2+wob*1.5,6.)),side), fine=mix(vn(vec3(vWp.x*15.,vWp.y*1.,3.)),vn(vec3(vWp.x*1.,vWp.y*15.,3.)),side); vec3 den=mix(${vec(c.warm)},${vec(c.deep)},smoothstep(1.1,3.1,d)); den*=.80+.26*fib+.07*fine+.16*(fbm(vWp*1.3+30.)-.4); den=mix(den,den*den*1.45,.3);
      c=mix(c,den,smoothstep(-.05,.07,seam)); c*=1.-.42*exp(-seam*seam*260.); c+=.10*exp(-pow(seam+.13,2.)*150.);
      float bands=sin(d*15.+fbm(vWp*1.7)*4.); c*=1.-.06*smoothstep(.2,1.,bands)*smoothstep(.95,.6,d);
      vec3 pulp=mix(${vec(c.deep)}*.34,${vec(c.pulp)}*.13,fbm(vWp*.9+4.)); float in_=smoothstep(2.5,4.5,d+(fbm(vWp*.55+9.)-.5)*1.6); c=mix(c,pulp,in_);
      float crack=abs(fbm(vWp*vec3(.9,.5,.9)+11.)-.5); c*=1.-.3*(1.-smoothstep(0.,.008,crack))*smoothstep(.5,.62,vn(vWp*.6))*(1.-in_);
      diffuseColor.rgb=c*mix(1.,.52,smoothstep(1.2,5.6,d0));`,
    rough: 'float d=deep(); roughnessFactor=mix(.17,.62,smoothstep(.8,1.3,d)); roughnessFactor=mix(roughnessFactor,.3,smoothstep(3.,4.6,d))+.1*vn(vWp*3.);',
    bump: 'fbm(vWp*vec3(1.5,.55,1.5))*mix(.08,.22,smoothstep(.9,2.6,dp(vWp.xy)))+vn(vWp*vec3(8.,1.2,8.))*.010',
    glow: `float d=deep(), in_=smoothstep(2.7,4.7,d+(fbm(vWp*.55+9.)-.5)*1.6), front=smoothstep(.6,.95,normal.z); vec2 look=(cameraPosition.xy-vWp.xy)*.045; vec3 pc=${vec(c.pulp)};
      float beat=.72+.28*sin(uT*1.7-length(vWp.xy-cameraPosition.xy)*.35); float v1=vein(vWp.xy+look,2.), v2=vein(vWp.xy*1.25+look*3.4+30.,8.);
      totalEmissiveRadiance+=front*in_*pc*(v1*.55*beat+v2*.16+.035)+pc*.05*smoothstep(1.4,3.,d)*front*(1.-in_);
      totalEmissiveRadiance+=vec3(.030,.030,.038)*(1.-smoothstep(.2,1.3,d))+mix(vec3(.55,.42,.40),pc,.25)*.20*pow(1.-ndv,3.);`,
  });
  for (const s of shapes) { const m = new THREE.Mesh(slab(s.o, s.holes), mat); m.castShadow = m.receiveShadow = true; group.add(m); }
  return group;
}
/** A thick slab with rounded front and back edges and smooth normals. */
function slab(outer: THREE.Vector2[], holes: THREE.Vector2[][]) {
  const pos: number[] = [], nor: number[] = [], idx: number[] = [], STEPS = 6, inset: THREE.Vector2[][] = [];
  [outer, ...holes].forEach((raw, li) => {
    const loop = THREE.ShapeUtils.isClockWise(raw) === (li > 0) ? raw : [...raw].reverse(), n = loop.length;   // solid is always on the left
    const out = loop.map((p, i) => { const a = loop[(i + n - 1) % n], b = loop[(i + 1) % n], u = p.clone().sub(a).normalize(), v = b.clone().sub(p).normalize(); return new THREE.Vector2(u.y + v.y, -u.x - v.x).normalize(); });
    inset.push(loop.map((p, i) => p.clone().addScaledVector(out[i], -BEVEL)));
    const rings: [number, number, number][] = [];   // inset, z, tilt
    for (let j = 0; j <= STEPS; j++) { const a = (1 - j / STEPS) * Math.PI / 2; rings.push([BEVEL * (1 - Math.cos(a)), BACK + BEVEL * (1 - Math.sin(a)), -Math.sin(a)]); }
    for (let j = 0; j <= STEPS; j++) { const a = j / STEPS * Math.PI / 2; rings.push([BEVEL * (1 - Math.cos(a)), FRONT - BEVEL * (1 - Math.sin(a)), Math.sin(a)]); }
    const base = pos.length / 3;
    rings.forEach(([d, z, s], j) => { const c = Math.sqrt(1 - s * s); for (let i = 0; i < n; i++) { pos.push(loop[i].x - out[i].x * d, loop[i].y - out[i].y * d, z); nor.push(out[i].x * c, out[i].y * c, s); if (j < rings.length - 1) { const k = base + j * n, m = (i + 1) % n; idx.push(k + i, k + m, k + n + i, k + m, k + n + m, k + n + i); } } });
  });
  const base = pos.length / 3, flat = inset.flat(); for (const p of flat) { pos.push(p.x, p.y, FRONT); nor.push(0, 0, 1); }
  for (const f of THREE.ShapeUtils.triangulateShape(inset[0], inset.slice(1))) idx.push(base + f[0], base + f[1], base + f[2]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); return g;
}
function inside(p: THREE.Vector2, l: THREE.Vector2[]) { let c = false; for (let i = 0, j = l.length - 1; i < l.length; j = i++) if (l[i].y > p.y !== l[j].y > p.y && p.x < (l[j].x - l[i].x) * (p.y - l[i].y) / (l[j].y - l[i].y) + l[i].x) c = !c; return c; }

// --- Grime: a thick film draped over each surface tile that shrinks to a bright glaze when polished.

const n1 = (x: number) => { const i = Math.floor(x), f = x - i, r = (k: number) => { const s = Math.sin(k * 127.1 + 3.3) * 43758.5453; return s - Math.floor(s); }, u = f * f * (3 - 2 * f); return r(i) * (1 - u) + r(i + 1) * u; };
const n2 = (x: number, y: number) => 0.5 * (n1(x + 17.3 * Math.floor(y)) * (1 - (y - Math.floor(y))) + n1(x + 17.3 * (Math.floor(y) + 1)) * (y - Math.floor(y))) + 0.5 * n1(x * 2.3 + y * 1.9);

export class Grime {
  mesh: THREE.Mesh; sprouts: Sprouts; private time = { value: 0 }; private tex: THREE.DataTexture; private data: Uint8Array; private live = new Map<number, number>();
  constructor(L: Level) {
    this.data = new Uint8Array(L.w * L.h * 4);
    this.tex = perLevel(new THREE.DataTexture(this.data, L.w, L.h)); this.tex.needsUpdate = true;
    const spots: ConstructorParameters<typeof Sprouts>[0] = [];
    const pos: number[] = [], nor: number[] = [], thick: number[] = [], cell: number[] = [], prof: number[] = [], kind: number[] = [], idx: number[] = [];
    const NX = 18, V = [0, 0.18, 0.34, 0.5, 0.55, 0.6, 0.65, 0.7, 0.76, 0.82, 0.88, 0.94, 1];
    const solid = (x: number, y: number) => { const t = L.tiles[Math.max(0, y) * L.w + x]; return t === SOLID || isSlope(t); };
    for (let i = 0; i < L.polishable.length; i++) {
      if (!L.polishable[i]) continue;
      const tx = i % L.w, ty = (i / L.w) | 0, t = L.tiles[i], h = (f: number) => (isSlope(t) ? slopeHeight(t, Math.max(0, Math.min(1, f))) / T : 1);
      const open = (dx: number) => { const x = tx + dx; if (x < 0 || x >= L.w) return false; return !solid(x, ty) && !solid(x, ty - 1) && !solid(x, ty + 1) && L.tiles[ty * L.w + x] !== 3; };
      const lo = open(-1), ro = open(1), hang = solid(tx, ty + 1) || isSlope(t) ? 1.25 : 0.62;
      const top = (f: number) => { let y = -(ty + 1) + h(f); const e = Math.min(lo ? f : 9, ro ? 1 - f : 9), r = 0.32; if (e < r) y -= (r - Math.sqrt(Math.max(0, r * r - (r - e) ** 2))) * 0.8; return y; };
      const P = (f: number, v: number, puff: number): [number, number, number, number] => {
        const x = tx + f, y = top(f), drip = Math.min(hang, 0.2 + n1(x * 1.3) * 0.3 + n1(x * 2.9 + 9) ** 3 * 0.55), end = Math.min(lo ? f : 9, ro ? 1 - f : 9);
        const lump = (0.055 + 0.085 * n2(x * 2.4, v * 5) + 0.03 * n1(x * 7 + v * 9)) * (end < 0.12 ? end / 0.12 : 1) * puff;
        if (v <= 0.5) { const z = BACK + 0.1 + (FRONT - BEVEL - BACK - 0.1) * v * 2; return [x, y + lump * Math.min(1, v * 8), z, lump]; }
        if (v <= 0.65) { const a = (v - 0.5) / 0.15 * Math.PI / 2; return [x, y - BEVEL + Math.cos(a) * (BEVEL + lump), FRONT - BEVEL + Math.sin(a) * (BEVEL + lump), lump]; }
        const s = (v - 0.65) / 0.35, th = lump * (1 + s * 0.7) * Math.sqrt(Math.max(0, 1 - s ** 6)) - (s === 1 ? 0.02 : 0); return [x, y - BEVEL - drip * s, FRONT + th, lump];
      };
      if (!L.coat[i]) for (let j = 0; j < 9; j++) {
        const s = n1(i * 3.7 + j * 11.3), clump = n1((tx + j / 9) * 0.8 + 50); if (clump < 0.42 || s < 0.2) continue;
        const f = (j + n1(i + j * 5.1)) / 9, v = n1(i * 1.9 + j * 2.7) * 0.52, p = P(f, v, 1); spots.push({ x: p[0], y: p[1] - 0.03, z: p[2], cx: (tx + 0.5) / L.w, cy: (ty + 0.5) / L.h, seed: n1(i * 7.7 + j * 3.1) * clump, tilt: 0 });
      }
      const base = pos.length / 3;
      for (let a = 0; a <= NX; a++) for (const v of V) {
        const f = a / NX, p = P(f, v, 1), q = P(f, v, 0.0), e = 0.01, u1 = P(f + e, v, 1), u0 = P(f - e, v, 1), w = Math.min(v, 0.93), v1 = P(f, w + e, 1), v0 = P(f, Math.max(0, w - e), 1);
        const ax = u1[0] - u0[0], ay = u1[1] - u0[1], az = u1[2] - u0[2], bx = v1[0] - v0[0], by = v1[1] - v0[1], bz = v1[2] - v0[2];
        const n = new THREE.Vector3(by * az - bz * ay, bz * ax - bx * az, bx * ay - by * ax).normalize(); if (n.y + n.z < 0) n.negate();
        pos.push(p[0], p[1], p[2]); nor.push(n.x, n.y, n.z); thick.push(q[0] - p[0], q[1] - p[1], q[2] - p[2]); cell.push((tx + 0.5) / L.w, (ty + 0.5) / L.h); prof.push(v); kind.push(!L.coat[i] ? 0 : L.coat[i] === FROST ? 2 : 1);
        if (a < NX && v < 1) { const k = base + a * V.length + V.indexOf(v); idx.push(k, k + 1, k + V.length, k + 1, k + V.length + 1, k + V.length); }
      }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('aIn', new THREE.Float32BufferAttribute(thick, 3)); g.setAttribute('aCell', new THREE.Float32BufferAttribute(cell, 2)); g.setAttribute('aV', new THREE.Float32BufferAttribute(prof, 1)); g.setAttribute('aK', new THREE.Float32BufferAttribute(kind, 1)); g.setIndex(idx);
    const mat = dress(new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.1, side: THREE.DoubleSide }), {
      uniforms: { uClean: { value: this.tex }, uT: this.time },
      vHead: 'attribute vec3 aIn; attribute vec2 aCell; attribute float aV, aK; uniform sampler2D uClean; varying float vC, vV, vK;',
      vert: 'vC=texture2D(uClean,aCell).r; vV=aV; vK=aK; if(aK>.5 && aK<1.5) transformed-=aIn*.7*(1.-vC); transformed+=aIn*smoothstep(0.,.8,vC)*.86; transformed.y+=.012*vC;',
      normal: 'objectNormal=normalize(mix(objectNormal,-normalize(aIn+vec3(0.,-1e-5,0.)),smoothstep(.1,.9,texture2D(uClean,aCell).r)));',
      fHead: 'varying float vC, vV, vK; uniform float uT;',
      color: `if(vC>.02 && vV>.70-.05*vn(vWp*vec3(3.,1.,1.))-.02*vn(vWp*9.)+(1.-vC)*.32) discard; float n=fbm(vWp*3.1), pits=smoothstep(.62,.80,vn(vWp*7.5+2.)); vec3 dirt=mix(vec3(.20,.12,.015),vec3(.78,.55,.07),smoothstep(.22,.70,n)); dirt=mix(dirt,vec3(.40,.47,.07),smoothstep(.45,.78,vn(vWp*1.1+4.))*.7); dirt=mix(dirt,vec3(.62,.24,.05),smoothstep(.62,.85,vn(vWp*.8+20.))*.55); dirt*=1.-.5*pits; dirt*=mix(1.,.62,smoothstep(.66,1.,vV));
        if(vK>.5 && vK<1.5) dirt=mix(vec3(.16,.04,.006),vec3(.56,.20,.03),smoothstep(.3,.7,fbm(vWp*vec3(1.2,4.,1.2))));
        if(vK>1.5) dirt=mix(vec3(.62,.84,.97),dirt,smoothstep(.45,.62,n)*.8);
        diffuseColor.rgb=mix(dirt,vK>1.5 ? vec3(.62,.90,1.) : mix(vec3(.60,.74,.72),vec3(.74,.84,.83),smoothstep(.2,.7,fbm(vWp*2.))),smoothstep(.2,.9,vC));`,
      rough: 'roughnessFactor=mix(vK>.5 ? .12 : .16+.4*vn(vWp*6.),.05,vC);',
      bump: '(fbm(vWp*4.5)*.13-smoothstep(.62,.80,vn(vWp*7.5+2.))*.035+vn(vWp*16.)*.008)*(1.-vC)+vC*fbm(vWp*1.6)*.03',
      glow: `if(vK>1.5) totalEmissiveRadiance+=vec3(.08,.22,.34)*(.5+pow(1.-ndv,2.))+vec3(1.)*step(.975,vn(vWp*24.))*.6; float edge=smoothstep(.58,.68,vV);
        float wet=fbm(vec3(vWp.x*1.6+uT*.25,vWp.z*2.2,uT*.3)); float ca=pow(1.-abs(wet*2.-1.),9.); vec3 cell=floor(vWp*5.5); float tw=h31(cell+3.); vec3 fc=fract(vWp*5.5)-.5; float star=step(.90,tw)*pow(max(0.,sin(uT*(1.2+tw*2.)+tw*90.)),12.)*exp(-dot(fc,fc)*60.);
        totalEmissiveRadiance+=vC*(vec3(.015,.035,.035)+vec3(.02,.24,.22)*edge+vec3(.10,.26,.25)*ca+vec3(1.6,2.,2.)*star)+vC*(1.-vC)*4.*vec3(.16,.62,.58)+(1.-vC)*vec3(.42,.24,.02)*(.05+.42*pow(1.-ndv,2.5));`,
    });
    this.mesh = new THREE.Mesh(g, mat); this.mesh.receiveShadow = true; this.sprouts = new Sprouts(spots, this.tex);
  }
  clean(i: number) { if (!this.live.has(i) && this.data[i * 4] < 255) this.live.set(i, 0); }
  update(dt: number, t: number, hero: THREE.Vector3) {
    this.time.value = t; this.sprouts.update(t, hero); if (!this.live.size) return;
    for (const [i, a] of this.live) { const v = Math.min(1, a + dt * 3.2); this.data[i * 4] = v * 255; if (v >= 1) this.live.delete(i); else this.live.set(i, v); }
    this.tex.needsUpdate = true;
  }
}

/** The pulp chamber behind a molar's caves: folded, glistening walls threaded with glowing vessels and sugar crystals. */
export function caveWall(L: Level, time: THREE.IUniform, look: Palette) {
  const top = 17, h = L.h - top + 14, W = L.w + 24, g = new THREE.PlaneGeometry(W, h, Math.round(W * 2), Math.round(h * 2)), p = g.attributes.position, Z = BACK - 3.4;
  const fold = (x: number, y: number) => { const wx = x + n2(x * 0.2 + 9, y * 0.2) * 5, wy = y + n2(x * 0.2 + 60, y * 0.2 + 7) * 5, r = 1 - Math.abs(n2(wx * 0.2 + 40, wy * 0.13 + 40) * 2 - 1); return r * r * 2.9 - 1.3 + (n2(x * 0.9 + 9, y * 0.9 + 70) - 0.5) * 0.6; };
  for (let i = 0; i < p.count; i++) p.setZ(i, fold(p.getX(i) + 200, p.getY(i) + 200));
  g.computeVertexNormals();
  const wall = new THREE.Mesh(g, dress(new THREE.MeshPhysicalMaterial({ color: new THREE.Color(look.deep).lerp(new THREE.Color(0x8a2a38), 0.55), roughness: 0.5, clearcoat: 0.5, clearcoatRoughness: 0.3 }), {
    uniforms: { uT: time }, fHead: 'uniform float uT;',
    color: 'float n=fbm(vWp*.7); diffuseColor.rgb*=mix(vec3(.30,.20,.36),vec3(1.25,1.0,.9),n)*smoothstep(-2.,1.4,vOp.z+.6)*1.1; diffuseColor.rgb*=.8+.35*vn(vWp*vec3(1.,5.,1.));',
    bump: 'fbm(vWp*1.2)*.26',
    glow: `vec2 w=vec2(vn(vec3(vWp.xy*.35,1.)),vn(vec3(vWp.xy*.35,9.)))*3.; float a=1.-abs(vn(vec3((vWp.xy+w)*.34,4.))*2.-1.), b=1.-abs(vn(vec3((vWp.xy+w)*.9,14.))*2.-1.); float v=smoothstep(.955,1.,a)+.4*smoothstep(.95,1.,b)*smoothstep(.5,.9,a);
      vec3 pc=${vec(look.pulp)}; float beat=.65+.35*sin(uT*1.7-vWp.x*.25-vWp.y*.2); totalEmissiveRadiance+=pc*v*.42*beat+pc*.022+diffuseColor.rgb*vec3(.6,.16,.2)*(.05+.7*pow(1.-ndv,3.));`,
  }));
  wall.position.set(L.w / 2, -top - h / 2 - 0.35, Z); wall.receiveShadow = true;
  const group = new THREE.Group(); group.add(wall);
  // Crystals grow in fans out of the wall and up from ledges at the back
  const cg = new THREE.CylinderGeometry(0.105, 0.15, 1, 6, 1); const tip = new THREE.ConeGeometry(0.105, 0.24, 6); tip.translate(0, 0.62, 0);
  const join = (a: THREE.BufferGeometry, b: THREE.BufferGeometry) => { const A = a.toNonIndexed(), B = b.toNonIndexed(), o = new THREE.BufferGeometry(); for (const k of ['position', 'normal']) o.setAttribute(k, new THREE.Float32BufferAttribute([...A.attributes[k].array, ...B.attributes[k].array], 3)); o.translate(0, 0.45, 0); o.computeVertexNormals(); return o; };
  const geo = join(cg, tip), spots: THREE.Matrix4[] = [], cols: THREE.Color[] = [], q = new THREE.Quaternion(), e = new THREE.Euler(), hue = new THREE.Color(look.pulp).getHSL({ h: 0, s: 0, l: 0 }).h;
  const air = (x: number, y: number) => x > 0 && y > 0 && x < L.w && y < L.h && L.tiles[(y | 0) * L.w + (x | 0)] === 0;
  for (let i = 0; i < 700 && spots.length < 300; i++) {
    const x = n1(i * 3.1 + 0.5) * L.w, y = 20 + n1(i * 5.7 + 2.5) * (L.h - 22); if (!air(x, y) || n2(x * 0.16, y * 0.16) < 0.5) continue;
    const lean = (n1(i * 9.1) - 0.5) * 2.4, z = Z + fold(x - L.w / 2 + 200, -y + top + h / 2 + 0.35 + 200), big = 0.55 + n1(i * 4.3) * 0.95, tint = new THREE.Color().setHSL((hue + 0.84 + n1(i * 2.3) * 0.12) % 1, 0.7, 0.42);
    for (let k = 0; k < 7; k++) { const u = (k - 3) / 3; e.set(0.75 + n1(i + k * 7.5) * 0.5, 0, lean + u * 0.75); const s = big * (1 - Math.abs(u) * 0.55) * (0.75 + n1(i + k * 11.5) * 0.5); spots.push(new THREE.Matrix4().compose(new THREE.Vector3(x + u * 0.2 * big, -y, z - 0.42), q.clone().setFromEuler(e), new THREE.Vector3(big * 0.8, s * 1.5, big * 0.8))); cols.push(tint); }
  }
  const im = new THREE.InstancedMesh(geo, dress(new THREE.MeshPhysicalMaterial({ roughness: 0.08, clearcoat: 1, flatShading: true }), { uniforms: { uT: time }, fHead: 'uniform float uT;', color: 'diffuseColor.rgb*=.35+.8*clamp(vOp.y,0.,1.);', glow: 'totalEmissiveRadiance+=diffuseColor.rgb*(.05+.5*clamp(vOp.y,0.,1.)*clamp(vOp.y,0.,1.)+.5*pow(1.-ndv,2.))*(.75+.25*sin(uT*1.3+vWp.x));' }), spots.length);
  spots.forEach((m, i) => { im.setMatrixAt(i, m); im.setColorAt(i, cols[i]); }); im.frustumCulled = false; group.add(im);
  return group;
}

/** Gum the tooth grows out of, seen at the bottom of the pits. */
export function gumFloor(L: Level) {
  const g = new THREE.PlaneGeometry(L.w + 30, 9, (L.w + 30) * 2, 18); g.rotateX(-Math.PI / 2); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) + L.w / 2, z = p.getZ(i); p.setY(i, (n2(x * 0.5 + 30, z * 0.6 + 30) - 0.5) * 0.9 - Math.abs(z) * 0.12); }
  g.computeVertexNormals(); const m = new THREE.Mesh(g, flesh(0xc83a50, { rough: 0.22, bump: 'fbm(vWp*1.1)*.22+vn(vWp*9.)*.015' })); m.position.set(L.w / 2, -L.h + 0.7, -1); m.receiveShadow = true; return m;
}
