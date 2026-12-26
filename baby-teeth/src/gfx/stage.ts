// The 3D scene for one level: builds the models once, then mirrors the game state every frame.
import * as THREE from 'three';
import { Level, T } from '../level';
import type { SimState } from '../sim';
import type { HeroRig } from '../render/hero';
import type { Fx } from '../render/fx';
import { Engine, dispose } from './engine';
import { Grime, buildTooth, caveWall, gumFloor } from './terrain';
import { Hero3 } from './hero3';
import { Mouth } from './mouth';
import { Particles3 } from './particles3';
import { Props3, SodaPool } from './props3';

export interface View { x: number; y: number; w: number; h: number; heroX: number; heroY: number; t: number; dt: number; shake: number; brushHit: number[]; }
const DIST = 23.2;

export class Stage {
  scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(33.4, 1.6, 1, 90); grime: Grime;
  private hero = new Hero3(); private props: Props3; private bits = new Particles3(); private sun: THREE.DirectionalLight; private rim: THREE.DirectionalLight; private hemi: THREE.HemisphereLight; private lamp: THREE.PointLight; private flood?: SodaPool; private dark = 0; private haze: THREE.Color; private base: number;

  constructor(private L: Level, private engine: Engine, private behind: Mouth) {
    const s = this.scene; s.environment = engine.env; behind.theme(L.theme);
    this.grime = new Grime(L); this.props = new Props3(L); s.add(buildTooth(L), this.grime.mesh, this.props.root, this.bits.root); this.hero.addTo(s);
    if (L.theme === 'molar') s.add(caveWall(L)); if (L.theme === 'incisor') s.add(gumFloor(L));
    if (L.soda) { this.flood = new SodaPool(-3, L.w + 6, 26); this.flood.root.visible = false; s.add(this.flood.root); }
    const look = { incisor: [0xfff0dc, 0xffd9d0, 0x9a3a4c, 0xff9fb0], canine: [0xffe2f0, 0xc9b2ff, 0x5a2a72, 0xb98cff], molar: [0xffecd2, 0xffd9c4, 0x8a3a44, 0xffa890] }[L.theme];
    this.haze = new THREE.Color({ incisor: 0xe8a3a0, canine: 0x8468b8, molar: 0xe0a184 }[L.theme]);
    this.base = L.theme === 'canine' ? 1.75 : 2.0; const sun = this.sun = new THREE.DirectionalLight(look[0], this.base); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -19, right: 19, top: 13, bottom: -13, near: 1, far: 60 }); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.04; sun.shadow.radius = 4;
    this.hemi = new THREE.HemisphereLight(look[1], look[2], 0.42); this.rim = new THREE.DirectionalLight(look[3], 1.5); this.lamp = new THREE.PointLight(0xffe2c0, 0, 15, 1.4); s.add(sun, sun.target, this.hemi, this.rim, this.rim.target, this.lamp);
  }

  draw(S: SimState, rig: HeroRig, fx: Fx, v: View) {
    const { cam, L, sun } = this, cx = (v.x + v.w / 2) / T, cy = -(v.y + v.h / 2) / T; cam.aspect = v.w / v.h; cam.updateProjectionMatrix();
    cam.position.set(cx, cy + 3.1, DIST); cam.lookAt(cx, cy, 0); cam.updateMatrixWorld();
    sun.target.position.set(cx, cy, 0); sun.position.set(cx - 8, cy + 17, 15); this.rim.target.position.set(cx, cy, 0); this.rim.position.set(cx + 9, cy + 7, -9);
    // The deeper into the molar, the more the only light is the hero's own.
    const want = L.theme === 'molar' ? Math.max(0, Math.min(1, (v.heroY / T - 19) / 5)) : 0; this.dark += (want - this.dark) * Math.min(1, v.dt * 3 + (v.dt === 0 ? 1 : 0)); const d = this.dark;
    sun.intensity = this.base * (1 - d * 0.8); this.hemi.intensity = 0.42 - d * 0.25; this.rim.intensity = 1.3 - d * 0.8; this.scene.environmentIntensity = 0.36 - d * 0.22; this.lamp.intensity = d * 17; this.lamp.position.set(v.heroX / T, -v.heroY / T + 1.9, 4.2);
    this.hero.update(S.p, rig, v.heroX, v.heroY, v.t, v.dt); this.props.update(S, v.t, v.dt, v.brushHit, cx); this.grime.update(v.dt); this.bits.update(fx);
    if (this.flood) { this.flood.root.visible = S.sodaOn || (S.sodaDone && S.sodaY < v.y + v.h + 200); if (this.flood.root.visible) this.flood.update(-S.sodaY / T, v.t); }
    // Drift through the mouth as the level goes by.
    const m = this.behind, fx01 = L.w * T > v.w ? v.x / (L.w * T - v.w) : 0.5, fy01 = L.h * T > v.h ? Math.min(1, v.y / (L.h * T - v.h)) : 0.5, tall = L.theme === 'canine';
    m.update(v.t); m.cam.aspect = cam.aspect; m.cam.fov = 46; m.cam.updateProjectionMatrix(); const mx = tall ? Math.sin(v.t * 0.05) * 0.3 : (fx01 - 0.5) * 3.8, my = tall ? 1.9 - fy01 * 3.6 : 0.5 - fy01 * 1.1; m.cam.position.set(mx, my, 9.6); m.cam.lookAt(mx * 0.35, my * (tall ? 1.25 : 0.4), 0);
    this.engine.render(this.scene, cam, { scene: m.scene, cam: m.cam, blur: this.engine.h / 420, haze: this.haze });
  }
  /** Screen position (0..1, y down) of a level pixel position. */
  project(x: number, y: number) { const p = new THREE.Vector3(x / T, -y / T, 0).project(this.cam); return { x: p.x * 0.5 + 0.5, y: 0.5 - p.y * 0.5 }; }
  free() { this.scene.background = null; dispose(this.scene); }
}
