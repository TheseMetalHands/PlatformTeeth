// Everything on the tooth besides the hero. Each view object mirrors one thing in the sim.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Level, Plug, enemyPos, moverPos } from '../level';
import { BUBBLE_BACK, CRUMBLE_BACK, CRUMBLE_HOLD, State, bubbleReady, crumbleSolid, gateOpen, spitEvery } from '../sim';
import { BOSS_COLS } from './boss';
import { figurine } from './figure';
import { crownModel } from './crown';
import { Gear } from './gear';
import { dress, eyeGlow, film, gloss, slime, sugar } from './materials';
import { Foe, Kit, ball, fairyCoin3, goldBrush, h1, kit, lumpy, mesh, pasteTube } from './models';
import { Coffee, raysMaterial } from './tooth';

/** A round brush head to bounce on. */
function brushPad(k: Kit) {
  const g = new THREE.Group(), tuft = new THREE.Group(); g.add(mesh(new THREE.CylinderGeometry(1.42, 1.5, 0.3, 40), k.coral, [0, 0.12, 0]), mesh(new THREE.TorusGeometry(1.42, 0.09, 12, 44), k.white, [0, 0.26, 0])); (g.children[1] as THREE.Mesh).rotation.x = Math.PI / 2;
  const spots: [number, number, number][] = []; for (let r = 0; r < 9; r++) { const n = r ? r * 6 : 1; for (let i = 0; i < n; i++) spots.push([Math.cos(i / n * 6.283) * r * 0.155, Math.sin(i / n * 6.283) * r * 0.155, r]); }
  for (const [mat, on] of [[k.blue, (r: number) => r % 4 < 2], [k.white, (r: number) => r % 4 >= 2]] as const) { const s = spots.filter(q => on(q[2])), im = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.052, 0.06, 0.52, 7), mat, s.length), m = new THREE.Matrix4(); s.forEach(([x, z], i) => { m.makeRotationFromEuler(new THREE.Euler(z * 0.12, 0, -x * 0.12)).setPosition(x, 0.5, z); im.setMatrixAt(i, m); }); im.castShadow = true; tuft.add(im); }
  g.add(tuft); return { g, tuft };
}
const ghost = (): THREE.MeshPhysicalMaterial => new THREE.MeshPhysicalMaterial({ color: 0x8d7f8a, roughness: 0.6, sheen: 1, side: THREE.DoubleSide });

export class Props {
  root = new THREE.Group(); private k = kit(); private foes: Foe[]; private films: THREE.ShaderMaterial[] = []; private movers: THREE.Object3D[] = []; private crumbles: THREE.Object3D[] = []; private plugs: THREE.Object3D[] = []; private bubbles: THREE.Object3D[] = []; private brushes: THREE.Object3D[] = []; private picks: THREE.Object3D[] = [];
  private cups: { flag: THREE.Mesh; water: THREE.Mesh }[] = []; private cores: { open: THREE.Object3D; full: THREE.Object3D; light: THREE.PointLight }[] = []; private goal: THREE.Object3D; private cage: THREE.Mesh; private rays: THREE.Mesh; private pools: Coffee[] = []; private shots: THREE.Mesh[] = []; private marks: THREE.Mesh[] = []; private flood?: Coffee; private gear: Gear; private blobs: THREE.Mesh[] = [];

  constructor(private L: Level) {
    const { root, k } = this; const put = (o: THREE.Object3D, x: number, y: number, z: number, yaw = 0) => { o.position.set(x, y, z); o.rotation.y = yaw; root.add(o); return o; };
    this.foes = L.enemies.map((e, i) => { const f = new Foe(e.kind, k, i); root.add(f.root); return f; });
    for (const m of L.movers) { const o = new THREE.Group(), n = Math.max(2, Math.round(m.h[2] * 2 / 0.86)), r = m.h[2] / n; for (let i = 0; i < n; i++) { const c = mesh(new THREE.CapsuleGeometry(0.45, Math.max(0.1, m.h[0] * 2 - 0.9), 10, 26), k.cotton, [0, 0, -m.h[2] + r * (2 * i + 1)], [r / 0.45, 1, 1]); c.rotation.z = Math.PI / 2; c.scale.set(1, 1, r / 0.45 * 1.06); o.add(c); } this.movers.push(put(o, ...m.c, m.yaw)); }
    for (const c of L.crumbles) { const o = new THREE.Group(); o.add(mesh(new RoundedBoxGeometry(c.h[0] * 2, 0.4, c.h[2] * 2, 5, 0.12), k.biscuit)); for (let i = 0; i < 9; i++) o.add(mesh(ball, k.biscuit, [c.h[0] * (h1(i + c.c[0]) * 1.6 - 0.8), 0.19, c.h[2] * (h1(i * 5 + 1) * 1.6 - 0.8)], [0.075, 0.035, 0.075])); this.crumbles.push(put(o, ...c.c, c.yaw)); }
    for (const w of L.woods) put(mesh(new RoundedBoxGeometry(w.h[0] * 2, 0.36, w.h[2] * 2, 5, 0.16), k.wood), ...w.c, w.yaw);
    for (const p of L.plugs) this.plugs.push(put(p.by === 'splat' ? this.tartar(p) : p.by === 'shot' ? this.gum(p) : this.rock(p), ...p.c, p.yaw));
    for (const p of L.panes) { const m = gloss(0xffd9ec, 0.04, { transparent: true, opacity: 0.22, depthWrite: false }), o = mesh(new RoundedBoxGeometry(p.h[0] * 2, p.h[1] * 2, p.h[2] * 2, 3, 0.1), m, [0, 0, 0], 1, false), g = new THREE.Group(); g.add(o); for (const s of [-1, 1]) g.add(mesh(new THREE.CapsuleGeometry(0.16, p.h[0] * 2, 6, 12), k.gold, [0, 0, s * p.h[2]]), mesh(new THREE.CapsuleGeometry(0.16, p.h[2] * 2, 6, 12), k.gold, [s * p.h[0], 0, 0])); g.children.forEach((c, i) => { if (i) c.rotation.set(i % 2 ? 0 : Math.PI / 2, 0, i % 2 ? Math.PI / 2 : 0); }); put(g, ...p.c, p.yaw); }
    for (const b of L.bubbles) { const m = film(); this.films.push(m); this.bubbles.push(put(mesh(new THREE.SphereGeometry(b.r, 36, 24), m, [0, 0, 0], 1, false), b.x, b.y, b.z)); }
    for (const b of L.brushes) { const { g, tuft } = brushPad(k); this.brushes.push(tuft); put(g, b.x, b.y, b.z); }
    for (const s of L.spikes) { const o = new THREE.Group(); for (let i = 0; i < 16; i++) { const a = i * 2.4, r = Math.sqrt(i / 16) * s.r, h = 0.7 + h1(i + s.x) * 0.5, c = mesh(new THREE.ConeGeometry(0.17, 1, 6), k.pinkGlass, [Math.cos(a) * r, h * 0.42, Math.sin(a) * r], [1, h, 1]); c.rotation.set(Math.sin(a) * r * 0.35, 0, -Math.cos(a) * r * 0.35); o.add(c); } put(o, s.x, s.y, s.z); }
    for (const p of L.pools) { const c = new Coffee(p.hx, p.hz, p.round); this.pools.push(c); put(c.root, p.x, p.y, p.z); } if (L.flood) { this.flood = new Coffee(70, 70, true); this.flood.root.visible = false; root.add(this.flood.root); }
    for (const z of L.zips) { const pts = z.pts.map(p => new THREE.Vector3(...p)); root.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), pts.length * 5, 0.06, 8), k.floss)); for (const p of [pts[0], pts[pts.length - 1]]) { root.add(mesh(ball, k.gold, [p.x, p.y, p.z], 0.24)); const t = mesh(new THREE.TorusGeometry(0.26, 0.06, 10, 24), k.coral, [p.x, p.y, p.z]); t.rotation.y = 1; root.add(t); } }
    const mint = dress(gloss(0xffffff, 0.12), { color: 'float a=atan(vOp.z,vOp.x)+length(vOp.xz)*5.; float w=.12; diffuseColor.rgb=mix(vec3(.98,1.,.99),vec3(.0,.62,.42),smoothstep(-w,w,sin(a*3.)));', glow: 'totalEmissiveRadiance+=diffuseColor.rgb*(.16+.3*pow(1.-ndv,2.));' }), mintG = new THREE.LatheGeometry([[0, -0.09], [0.18, -0.09], [0.25, -0.055], [0.27, 0], [0.25, 0.055], [0.18, 0.09], [0, 0.09]].map(p => new THREE.Vector2(...p as [number, number])), 28);
    for (const p of L.pickups) { const o = new THREE.Group(); if (p.kind === 'mint') { const m = mesh(mintG, mint); m.rotation.x = Math.PI / 2 - 0.25; o.add(m); } else if (p.kind === 'life') { const f = figurine(), glow = film(0x8ff5e6); this.films.push(glow); f.position.y = -0.5; f.scale.setScalar(0.95); o.add(f, mesh(new THREE.SphereGeometry(0.82, 30, 20), glow, [0, 0.05, 0], 1, false)); } else { const c = p.kind === 'crown' ? crownModel() : p.kind === 'coin' ? fairyCoin3(k) : pasteTube(k); c.scale.setScalar(p.kind === 'crown' ? 1.15 : 1.35); o.add(c); } this.picks.push(put(o, p.x, p.y, p.z)); }
    for (const c of L.checkpoints) {
      const g = new THREE.Group(), water = mesh(new THREE.CylinderGeometry(0.44, 0.38, 0.55, 28), k.water, [0, 0.34, 0], 1, false), rim = mesh(new THREE.TorusGeometry(0.5, 0.035, 8, 32), k.white, [0, 0.98, 0]), pole = mesh(new THREE.CapsuleGeometry(0.055, 2.1, 6, 12), k.gold, [0.1, 1.2, 0]), flag = mesh(new THREE.PlaneGeometry(1.1, 0.64, 14, 4), ghost(), [0.78, 1.95, 0]); rim.rotation.x = Math.PI / 2; pole.rotation.z = -0.1;
      g.add(mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.08, 28), k.white, [0, 0.04, 0]), water, mesh(new THREE.CylinderGeometry(0.5, 0.42, 0.96, 32, 1, true), k.glass, [0, 0.5, 0]), rim, pole, flag); put(g, c.x, c.y, c.z); this.cups.push({ flag, water });
    }
    for (const c of L.cores) {
      const g = new THREE.Group(), open = new THREE.Group(), full = new THREE.Group(), rot = slime(0x3b1650), lip = mesh(new THREE.TorusGeometry(0.8, 0.3, 18, 40), rot, [0, 0.34, 0], [1.15, 1.15, 1]); lip.rotation.x = -Math.PI / 2;
      open.add(mesh(lumpy(1.2, 3, 0.05), rot, [0, 0, 0], [1.15, 0.38, 1.15]), lip, mesh(ball, k.ink, [0, 0.42, 0], [0.82, 0.12, 0.82], false)); for (let i = 0; i < 3; i++) { const e = new THREE.Group(); e.rotation.y = i * 2.094; for (const s of [-1, 1]) e.add(mesh(ball, eyeGlow(0xffd23a), [s * 0.2, 0.58, 0.72], [0.1, 0.13, 0.06], false)); open.add(e); } for (let j = 0; j < 13; j++) open.add(mesh(ball, rot, [Math.cos(j * 2.1) * (1.4 + h1(j) * 0.6), 0.02, Math.sin(j * 2.1) * (1.4 + h1(j) * 0.6)], [0.26 + h1(j * 3) * 0.16, 0.12, 0.26]));
      const fill = dress(gloss(0xffffff, 0.18, { clearcoat: 1 }), { color: 'float s=fract(atan(vOp.z,vOp.x)/6.2832+vOp.y*.7); float w=fwidth(s)+.01; diffuseColor.rgb=mix(vec3(.97,.98,1.),vec3(.01,.60,.56),smoothstep(.1-w,.1+w,s)*(1.-smoothstep(.3-w,.3+w,s))); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.93,.09,.11),smoothstep(.45-w,.45+w,s)*(1.-smoothstep(.56-w,.56+w,s)));', glow: 'totalEmissiveRadiance+=diffuseColor.rgb*(.15+.4*pow(1.-ndv,2.));' });
      full.add(mesh(ball, fill, [0, 0.02, 0], [1.6, 0.4, 1.6]), mesh(ball, fill, [0, 0.32, 0], [1.0, 0.4, 1.0]), mesh(ball, fill, [0, 0.66, 0], [0.46, 0.4, 0.46])); g.add(open, full); const light = new THREE.PointLight(0xa040ff, 30, 13, 1.7); light.position.y = 2.2; g.add(light); put(g, c.x, c.y, c.z); this.cores.push({ open, full, light });
    }
    const q = L.goal; this.goal = goldBrush(k); put(this.goal, q.x, q.y, q.z); this.goal.scale.setScalar(1.25); const cm = film(0xb57bff); this.films.push(cm); this.cage = mesh(new THREE.SphereGeometry(1.9, 40, 28), cm, [q.x, q.y + 1.5, q.z], 1, false); root.add(this.cage); this.rays = new THREE.Mesh(new THREE.PlaneGeometry(11, 11), raysMaterial()); this.rays.position.set(q.x, q.y + 1.6, q.z); this.rays.frustumCulled = false; root.add(this.rays);
    this.gear = new Gear(L, k); root.add(this.gear.root); const paste = dress(gloss(0xffffff, 0.2), { color: 'float s=fract(vOp.y*1.3+atan(vOp.z,vOp.x)*.3183); diffuseColor.rgb=s<.3?vec3(.01,.60,.56):s>.5&&s<.66?vec3(.93,.09,.11):vec3(.97,.98,1.);', glow: 'totalEmissiveRadiance+=diffuseColor.rgb*.25;' }); for (let i = 0; i < 6; i++) { const m = mesh(ball, paste, [0, 0, 0], 0.24); m.visible = false; this.blobs.push(m); root.add(m); }
    const drop = sugar(L.boss ? BOSS_COLS[L.boss.kind].shot : 0xc6ee2b); for (let i = 0; i < 6; i++) { const s = mesh(new THREE.IcosahedronGeometry(0.28, 1), drop), r = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.8, 32), new THREE.MeshBasicMaterial({ color: 0xff5040, transparent: true, opacity: 0.7, depthWrite: false })); r.rotation.x = -Math.PI / 2; s.visible = r.visible = false; this.shots.push(s); this.marks.push(r); root.add(s, r); }
  }

  private tartar(p: Plug) { const o = new THREE.Group(), nx = Math.max(2, Math.round(p.h[0])), nz = Math.max(2, Math.round(p.h[2])), ex = p.h[0] / nx, ez = p.h[2] / nz; for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const r = mesh(new RoundedBoxGeometry(ex * 2.1, p.h[1] * 2, ez * 2.1, 5, 0.28), this.k.tartar, [-p.h[0] + ex * (2 * i + 1), h1(i * 3 + j) * 0.12 - 0.06, -p.h[2] + ez * (2 * j + 1)]); r.rotation.y = (h1(i + j * 7) - 0.5) * 0.14; o.add(r); } return o; }
  /** Bubblegum: soft pink lumps stretched over whatever they seal, with strands. */
  private gum(p: Plug) {
    const o = new THREE.Group(), [a, b, c] = p.h, m = dress(gloss(0xff62ad, 0.22, { clearcoat: 1, sheen: 1, sheenColor: new THREE.Color(0xffc0e0) }), { color: 'diffuseColor.rgb*=.82+.34*fbm(vOp*2.2);', bump: 'fbm(vOp*2.4)*.10', glow: 'totalEmissiveRadiance+=vec3(.75,.10,.38)*(.16+.7*pow(1.-ndv,2.));' });
    o.add(mesh(new RoundedBoxGeometry(a * 1.94, b * 1.96, c * 1.9, 6, Math.min(a, b, c) * 0.8), m)); const cols = Math.max(2, Math.round(a / 0.55)), rows = Math.max(2, Math.round(b / 0.55)), across = c > 1 ? [-1, 1] : [-1, 1];
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) for (const s of across) { const r = 0.42 + h1(i * 5 + j * 11 + s) * 0.26; o.add(mesh(ball, m, [-a + (i + 0.5) * a * 2 / cols + (h1(j + i * 3) - 0.5) * 0.2, -b + (j + 0.5) * b * 2 / rows, s * (c - 0.12)], [r, r, 0.3])); if (c > 1) o.add(mesh(ball, m, [s * (a - 0.12), -b + (j + 0.5) * b * 2 / rows, -c + (i + 0.5) * c * 2 / cols], [0.3, r, r])); }
    return o;
  }
  /** Dark rock with glowing cracks, for the mega splat. */
  private rock(p: Plug) {
    const o = new THREE.Group(), [a, b, c] = p.h, m = dress(gloss(0x4a3d5c, 0.72), { color: 'diffuseColor.rgb*=.6+.8*fbm(vOp*1.8);', bump: 'fbm(vOp*3.)*.16', glow: 'float cr=abs(fbm(vOp*1.15+3.)-.5); float hot=1.-smoothstep(.0,.035,cr); totalEmissiveRadiance+=vec3(.62,.22,1.)*hot*1.5;' }), nx = Math.max(1, Math.round(a / 0.8)), ny = Math.max(2, Math.round(b / 0.7)), nz = Math.max(1, Math.round(c / 0.8));
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) for (let l = 0; l < nz; l++) { const q = mesh(new THREE.DodecahedronGeometry(1, 0), m, [-a + (i + 0.5) * a * 2 / nx, -b + (j + 0.5) * b * 2 / ny, -c + (l + 0.5) * c * 2 / nz], [a / nx * 1.22, b / ny * 1.22, c / nz * 1.22]); q.rotation.set(h1(i + j * 3) * 0.5, h1(j + l * 5) * 0.6, h1(l + i * 7) * 0.5); o.add(q); }
    return o;
  }

  update(S: State, t: number, dt: number, brushHit: number[], hx: number, hy: number, hz: number) {
    const { L } = this, close = (o: { x: number; y: number; z: number }, r = 60) => Math.abs(o.x - hx) < r && Math.abs(o.z - hz) < r; for (const f of this.films) f.uniforms.uT.value = t; (this.rays.material as THREE.ShaderMaterial).uniforms.uT.value = t;
    this.foes.forEach((f, i) => { const e = L.enemies[i], b = S.beans[i], q = b ?? enemyPos(e, S.t); f.root.visible = !S.killed[i] && close(q); if (!f.root.visible) return; const every = spitEvery(L), u = (S.t + e.phase * every) % every, puff = u > every - 0.4 ? (u - every + 0.4) / 0.4 : u < 0.15 ? 1 - u / 0.15 : 0; f.update(t, q, b ? Math.atan2(b.fx, b.fz) : e.kind === 'sour' ? S.aim[i] : Math.atan2((q as { fx: number }).fx, (q as { fz: number }).fz), dt, b?.mode ?? 0, puff); });
    L.movers.forEach((m, i) => { const p = moverPos(m, S.t); this.movers[i].position.set(...p); }); this.plugs.forEach((o, i) => { o.visible = !S.broken[i]; });
    L.crumbles.forEach((c, i) => { const o = this.crumbles[i], a = S.t - S.crumbles[i], solid = crumbleSolid(S, i); let y = c.c[1], s = 1; if (!solid) { y -= (a - CRUMBLE_HOLD) ** 2 * 20; if (a > CRUMBLE_BACK - 0.35) { y = c.c[1]; s = Math.max(0.01, 1 - (CRUMBLE_BACK - a) / 0.35); } } const j = a < CRUMBLE_HOLD ? Math.sin(t * 70) * 0.05 : 0; o.position.set(c.c[0] + j, y, c.c[2] - j); o.rotation.x = solid || s < 1 ? 0 : (a - CRUMBLE_HOLD) * 0.6; o.scale.setScalar(s); });
    L.bubbles.forEach((b, i) => { const o = this.bubbles[i]; o.visible = bubbleReady(S, i); o.scale.setScalar(Math.max(0.01, Math.min(1, (S.t - S.bubbles[i] - BUBBLE_BACK) * 5))); o.position.y = b.y + Math.sin(t * 2 + b.x) * 0.1; }); this.brushes.forEach((o, i) => { o.scale.y = 1 - 0.45 * Math.max(0, 1 - (t - (brushHit[i] ?? -9)) * 5); });
    L.pickups.forEach((p, i) => { const o = this.picks[i]; o.visible = !S.taken[i] && close(p, 46); if (!o.visible) return; o.position.y = p.y + Math.sin(t * 3 + p.x) * 0.08; o.rotation.y = t * (p.kind === 'mint' ? 1.8 : 2.2) + p.x; });
    this.cups.forEach((c, i) => { const on = S.checkpoint === i, m = c.flag.material as THREE.MeshPhysicalMaterial; m.color.set(on ? 0x0fb8ab : 0x8d7f8a); c.water.visible = on; if (!close(L.checkpoints[i], 40)) return; const p = c.flag.geometry.attributes.position; for (let j = 0; j < p.count; j++) { const u = (j % 15) / 14; p.setZ(j, Math.sin(u * 7 - t * (on ? 7 : 2)) * 0.13 * u); p.setY(j, (0.32 - Math.floor(j / 15) * 0.16) * (1 - u * 0.3) - (on ? 0 : u * u * 0.6)); } p.needsUpdate = true; c.flag.geometry.computeVertexNormals(); });
    this.cores.forEach((c, i) => { const f = !!S.filled[i]; c.open.visible = !f; c.full.visible = f; c.open.scale.set(1 + Math.sin(t * 3) * 0.02, 1 + Math.sin(t * 3 + 1) * 0.05, 1); c.light.color.set(f ? 0x7fffee : 0xa040ff); });
    const open = gateOpen(S); this.cage.visible = !open; this.rays.visible = open; this.goal.position.y = L.goal.y + (open ? 0.2 + Math.sin(t * 2.6) * 0.1 : 0); this.goal.rotation.y = open ? t * 1.1 : 0.4;
    this.gear.update(S, t, dt, hx, hz); this.blobs.forEach((o, i) => { const b = S.blobs[i]; o.visible = !!b; if (b) { o.position.set(b.x, b.y, b.z); o.rotation.set(t * 9, t * 13, 0); } });
    this.pools.forEach(p => p.update(t)); if (this.flood) { const f = this.flood.root; f.visible = S.floodOn || (S.floodDone && S.floodY > L.killY - 2); f.position.set(hx, S.floodY, hz); if (f.visible) this.flood.update(t); }
    this.shots.forEach((o, i) => { const s = S.shots[i], r = this.marks[i]; o.visible = r.visible = !!s; if (!s) return; o.position.set(s.x, s.y, s.z); o.rotation.set(t * 5, t * 7, 0); const y = L.field.floor(s.x, s.y, s.z, 25); r.visible = y !== null; if (y !== null) { r.position.set(s.x, y + 0.08, s.z); r.scale.setScalar(0.6 + Math.min(1, (s.y - y) / 5) * 0.8); } });
  }
}
