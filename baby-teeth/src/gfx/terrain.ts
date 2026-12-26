// The playable tooth: enamel body, the grime on it, and the cave wall behind.
import * as THREE from 'three';
import { FROST, Level, SOLID, T, isSlope, slopeHeight } from '../level';
import { moodOf } from './moods';
import { Pt, trace } from './trace';
import { dress, flesh } from './materials';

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
  const t = new THREE.DataTexture(px, w, h, THREE.RedFormat); t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t;
}

export function buildTooth(L: Level) {
  const group = new THREE.Group(), loops = trace(L).map(l => roundLoop(l, 0.32));
  // The biggest loop is always an outside edge, so its winding tells solids from holes.
  const areas = loops.map(l => THREE.ShapeUtils.area(l)), big = areas.reduce((b, v) => (Math.abs(v) > Math.abs(b) ? v : b), 0);
  const outers = loops.filter((_, i) => areas[i] * big > 0), inners = loops.filter((_, i) => areas[i] * big < 0);
  const shapes = outers.map(o => ({ o, holes: [] as THREE.Vector2[][], a: Math.abs(THREE.ShapeUtils.area(o)) })).sort((p, q) => p.a - q.a);
  for (const h of inners) shapes.find(s => inside(h[0], s.o))?.holes.push(h);

  const map = depthMap(L), c = moodOf(L);
  const mat = dress(new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.3, clearcoat: 0.9, clearcoatRoughness: 0.14 }), {
    uniforms: { uMap: { value: map }, uSize: { value: new THREE.Vector2(L.w, L.h) } },
    fHead: 'uniform sampler2D uMap; uniform vec2 uSize; float deep(){ return texture2D(uMap, vec2(vWp.x,-vWp.y)/uSize).r*6.; }',
    color: `float d=deep()+(fbm(vWp*vec3(1.1,1.1,.6))-.5)*.7; vec3 c=mix(${vec(c.enamel)},${vec(c.warm)},smoothstep(.35,1.5,d)); c=mix(c,${vec(c.deep)},smoothstep(1.6,5.2,d)*.8);
      float line=sin(d*13.+fbm(vWp*1.7)*5.); c*=1.-.05*smoothstep(.3,1.,line)*smoothstep(.5,1.4,d); c*=.93+.13*fbm(vWp*vec3(5.,.7,5.));
      float crack=abs(fbm(vWp*vec3(.9,.5,.9)+11.)-.5); c*=1.-.16*(1.-smoothstep(0.,.007,crack))*smoothstep(.55,.65,vn(vWp*.6));
      diffuseColor.rgb=c;`,
    rough: 'roughnessFactor+=.22*smoothstep(1.,3.5,deep())+.1*vn(vWp*3.);',
    bump: 'fbm(vWp*vec3(1.5,.55,1.5))*.16+vn(vWp*vec3(8.,1.2,8.))*.012',
    // A little light carried through the thin outer enamel.
    glow: `float d=deep(); totalEmissiveRadiance+=mix(vec3(.030,.028,.032),vec3(.05,.016,.010),smoothstep(.2,2.5,d))+vec3(.55,.3,.28)*.14*pow(1.-ndv,3.);`,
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
  mesh: THREE.Mesh; private tex: THREE.DataTexture; private data: Uint8Array; private live = new Map<number, number>();
  constructor(L: Level) {
    this.data = new Uint8Array(L.w * L.h * 4);
    this.tex = new THREE.DataTexture(this.data, L.w, L.h); this.tex.needsUpdate = true;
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
      uniforms: { uClean: { value: this.tex } },
      vHead: 'attribute vec3 aIn; attribute vec2 aCell; attribute float aV, aK; uniform sampler2D uClean; varying float vC, vV, vK;',
      vert: 'vC=texture2D(uClean,aCell).r; vV=aV; vK=aK; if(aK>.5 && aK<1.5) transformed-=aIn*.7*(1.-vC); transformed+=aIn*smoothstep(0.,.8,vC)*.86; transformed.y+=.012*vC;',
      normal: 'objectNormal=normalize(mix(objectNormal,-normalize(aIn+vec3(0.,-1e-5,0.)),smoothstep(.1,.9,texture2D(uClean,aCell).r)));',
      fHead: 'varying float vC, vV, vK;',
      color: `if(vC>.02 && vV>.70-.02*vn(vWp*9.)+(1.-vC)*.32) discard; float n=fbm(vWp*3.1); vec3 dirt=mix(vec3(.36,.26,.035),vec3(.80,.62,.12),smoothstep(.25,.72,n)); dirt=mix(dirt,vec3(.50,.52,.10),smoothstep(.5,.8,vn(vWp*1.4+4.))*.55);
        if(vK>.5 && vK<1.5) dirt=mix(vec3(.20,.055,.01),vec3(.52,.19,.03),smoothstep(.3,.7,fbm(vWp*vec3(1.2,4.,1.2))));
        if(vK>1.5) dirt=mix(vec3(.62,.84,.97),dirt,smoothstep(.45,.62,n)*.8);
        diffuseColor.rgb=mix(dirt,vK>1.5 ? vec3(.62,.90,1.) : vec3(.93,1.,.99),smoothstep(.2,.9,vC));`,
      rough: 'roughnessFactor=mix(vK>.5 ? .12 : .3+.25*vn(vWp*6.),.06,vC);',
      bump: '(fbm(vWp*5.5)*.10+vn(vWp*16.)*.01)*(1.-vC)',
      glow: 'if(vK>1.5) totalEmissiveRadiance+=vec3(.08,.22,.34)*(.5+pow(1.-ndv,2.))+vec3(1.)*step(.975,vn(vWp*24.))*.6; float edge=smoothstep(.62,.68,vV); totalEmissiveRadiance+=vC*(vec3(.10,.17,.17)+vec3(.05,.55,.50)*edge)+vC*(1.-vC)*4.*vec3(.7,1.6,1.5)+(1.-vC)*vec3(.30,.20,.02)*(.12+.3*pow(1.-ndv,2.));',
    });
    this.mesh = new THREE.Mesh(g, mat); this.mesh.receiveShadow = true;
  }
  clean(i: number) { if (!this.live.has(i) && this.data[i * 4] < 255) this.live.set(i, 0); }
  update(dt: number) {
    if (!this.live.size) return;
    for (const [i, a] of this.live) { const v = Math.min(1, a + dt * 3.2); this.data[i * 4] = v * 255; if (v >= 1) this.live.delete(i); else this.live.set(i, v); }
    this.tex.needsUpdate = true;
  }
}

/** Old dentine at the back of the molar's caves, with sugar crystals growing in it. */
export function caveWall(L: Level) {
  const top = 17, h = L.h - top + 12, g = new THREE.PlaneGeometry(L.w + 20, h, Math.round((L.w + 20) * 1.6), Math.round(h * 1.6)), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, (n2(x * 0.45 + 40, y * 0.45 + 40) - 0.5) * 1.5 + (n2(x * 1.3 + 9, y * 1.3 + 70) - 0.5) * 0.5); }
  g.computeVertexNormals();
  const wall = new THREE.Mesh(g, dress(new THREE.MeshPhysicalMaterial({ color: 0x93463c, roughness: 0.62, clearcoat: 0.5, clearcoatRoughness: 0.35 }), {
    color: 'float n=fbm(vWp*.8); diffuseColor.rgb*=mix(vec3(.38,.26,.42),vec3(1.35,1.1,.9),n); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.10,.03,.09),smoothstep(24.,46.,-vWp.y)*.55);',
    bump: 'fbm(vWp*1.7)*.4+vn(vWp*9.)*.02', glow: 'totalEmissiveRadiance+=diffuseColor.rgb*vec3(.5,.18,.2)*.22;',
  }));
  wall.position.set(L.w / 2, -top - h / 2 - 0.35, BACK - 0.55); wall.receiveShadow = true;
  const group = new THREE.Group(); group.add(wall);
  const cg = new THREE.ConeGeometry(0.16, 1, 6); cg.translate(0, 0.5, 0);
  const spots: THREE.Matrix4[] = [], cols: THREE.Color[] = [], q = new THREE.Quaternion(), e = new THREE.Euler();
  const air = (x: number, y: number) => x > 0 && y > 0 && x < L.w && y < L.h && L.tiles[(y | 0) * L.w + (x | 0)] === 0;
  for (let i = 0; i < 900 && spots.length < 260; i++) {
    const x = n1(i * 3.1 + 0.5) * L.w, y = 20 + n1(i * 5.7 + 2.5) * (L.h - 22); if (!air(x, y) || n2(x * 0.16, y * 0.16) < 0.52) continue;
    for (let k = 0; k < 4; k++) { e.set(1.1 + n1(i + k * 7.5) * 0.9, 0, (n1(i * 2 + k * 3.5) - 0.5) * 2.4); const s = 0.45 + n1(i + k * 11.5) * 0.7; spots.push(new THREE.Matrix4().compose(new THREE.Vector3(x + (k - 1.5) * 0.14, -y, BACK - 0.5), q.clone().setFromEuler(e), new THREE.Vector3(s, s, s))); cols.push(new THREE.Color().setHSL(0.86 + n1(x * 0.1 + 0.5) * 0.12, 0.75, 0.6)); }
  }
  const im = new THREE.InstancedMesh(cg, dress(new THREE.MeshPhysicalMaterial({ roughness: 0.12, clearcoat: 1 }), { glow: 'totalEmissiveRadiance+=diffuseColor.rgb*(.30+.8*pow(1.-ndv,2.));' }), spots.length);
  spots.forEach((m, i) => { im.setMatrixAt(i, m); im.setColorAt(i, cols[i]); }); group.add(im);
  return group;
}

/** Gum the tooth grows out of, seen at the bottom of the pits. */
export function gumFloor(L: Level) {
  const g = new THREE.PlaneGeometry(L.w + 30, 9, (L.w + 30) * 2, 18); g.rotateX(-Math.PI / 2); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) + L.w / 2, z = p.getZ(i); p.setY(i, (n2(x * 0.5 + 30, z * 0.6 + 30) - 0.5) * 0.9 - Math.abs(z) * 0.12); }
  g.computeVertexNormals(); const m = new THREE.Mesh(g, flesh(0xe0506a)); m.position.set(L.w / 2, -L.h + 0.7, -1); m.receiveShadow = true; return m;
}
