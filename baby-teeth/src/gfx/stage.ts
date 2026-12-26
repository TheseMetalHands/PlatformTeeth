// The 3D scene for one level: builds the models once, then mirrors the game state every frame.
import * as THREE from 'three';
import { Level, T } from '../level';
import type { SimState } from '../sim';
import type { HeroRig } from '../render/hero';
import type { Fx } from '../render/fx';
import { Engine, dispose } from './engine';
import { Grime, buildTooth, caveWall, gumFloor, freeMaps } from './terrain';
import { Hero3 } from './hero3';
import { moodOf } from './moods';
import { Mouth } from './mouth';
import { Particles3 } from './particles3';
import { Props3, SodaPool } from './props3';
import { World, pitMist } from './world';

export interface View { x: number; y: number; w: number; h: number; heroX: number; heroY: number; t: number; dt: number; shake: number; brushHit: number[]; }
const DIST = 23.2, V = (c: string) => new THREE.Color(c);

export class Stage {
  scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(33.4, 1.6, 1, 90); grime: Grime;
  private hero = new Hero3(); private props: Props3; private bits = new Particles3(); private sun: THREE.DirectionalLight; private rim: THREE.DirectionalLight; private hemi: THREE.HemisphereLight; private lamp: THREE.PointLight; private flood?: SodaPool; private dark = 0; private haze: THREE.Color; private base: number; private world: World; private time = { value: 0 }; private mist?: THREE.Mesh; private at = new THREE.Vector3(); private shade: THREE.Color; private light: THREE.Color; private ink = new THREE.Color();

  constructor(private L: Level, private engine: Engine, private behind: Mouth) {
    const s = this.scene, tone = moodOf(L); s.environment = engine.env; behind.mood([tone.mouth[0], tone.mouth[1], tone.mouth[2], tone.mouth[3], tone.mouth[4] * 0.62]); this.shade = V(tone.shade); this.light = V(tone.light);
    this.grime = new Grime(L); this.props = new Props3(L); this.world = new World(L, tone); s.add(this.world.root, buildTooth(L, this.time), this.grime.mesh, this.grime.sprouts.mesh, this.props.root, this.bits.root); this.hero.addTo(s);
    if (L.theme === 'molar') s.add(caveWall(L, this.time, tone)); if (L.theme === 'incisor') { s.add(gumFloor(L)); this.mist = pitMist(L, tone); s.add(this.mist); }
    if (L.soda) { this.flood = new SodaPool(-3, L.w + 6, 26); this.flood.root.visible = false; s.add(this.flood.root); }
    const look = moodOf(L); this.haze = new THREE.Color(look.haze); this.base = look.power * 1.25; const sun = this.sun = new THREE.DirectionalLight(look.sun, this.base); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 12, bottom: -12, near: 1, far: 60 }); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.04; sun.shadow.radius = 4;
    this.hemi = new THREE.HemisphereLight(look.sky, look.ground, 0.3); this.rim = new THREE.DirectionalLight(look.rim, 2.6); this.lamp = new THREE.PointLight(0xffe2c0, 0, 15, 1.4); s.add(sun, sun.target, this.hemi, this.rim, this.rim.target, this.lamp);
  }

  draw(S: SimState, rig: HeroRig, fx: Fx, v: View) {
    const { cam, L, sun } = this, cx = (v.x + v.w / 2) / T, cy = -(v.y + v.h / 2) / T; cam.aspect = v.w / v.h; cam.updateProjectionMatrix();
    cam.position.set(cx, cy + 3.1, DIST); cam.lookAt(cx, cy, 0); cam.updateMatrixWorld();
    sun.target.position.set(cx, cy, 0); sun.position.set(cx - 11, cy + 17, 12); this.rim.target.position.set(cx, cy, 0); this.rim.position.set(cx + 10, cy + 7, -10);
    // The deeper into the molar, the more the only light is the hero's own.
    const want = Math.max(L.dark ? 0.72 : 0, L.theme === 'molar' ? Math.max(0, Math.min(1, (v.heroY / T - 19) / 5)) * (L.boss ? 0.6 : 1) : 0); this.dark += (want - this.dark) * Math.min(1, v.dt * 3 + (v.dt === 0 ? 1 : 0)); const d = this.dark;
    sun.intensity = this.base * (1 - d * 0.8); this.hemi.intensity = 0.3 - d * 0.14; this.rim.intensity = 2.6 - d * 1.5; this.scene.environmentIntensity = 0.34 - d * 0.16; this.lamp.intensity = 2.5 + d * 20; this.lamp.position.set(v.heroX / T, -v.heroY / T + 1.9, 4.2);
    this.hero.update(S.p, rig, v.heroX, v.heroY, v.t, v.dt); this.props.update(S, v.t, v.dt, v.brushHit, cx); this.time.value = v.t; this.at.set(v.heroX / T, -v.heroY / T, 0); this.grime.update(v.dt, v.t, this.at); this.bits.update(fx); if (this.mist) (this.mist.material as THREE.ShaderMaterial).uniforms.uT.value = v.t;
    if (this.flood) { this.flood.root.visible = S.sodaOn || (S.sodaDone && S.sodaY < v.y + v.h + 200); if (this.flood.root.visible) this.flood.update(-S.sodaY / T, v.t); }
    // Drift through the mouth as the level goes by.
    const m = this.behind, fx01 = L.w * T > v.w ? v.x / (L.w * T - v.w) : 0.5, fy01 = L.h * T > v.h ? Math.min(1, v.y / (L.h * T - v.h)) : 0.5, tall = L.theme === 'canine';
    m.update(v.t); m.cam.aspect = cam.aspect; m.cam.fov = 46; m.cam.updateProjectionMatrix(); const mx = tall ? Math.sin(v.t * 0.05) * 0.3 : (fx01 - 0.5) * 3.8, my = tall ? 1.9 - fy01 * 3.6 : 0.5 - fy01 * 1.1; m.cam.position.set(mx, my, 9.6); m.cam.lookAt(mx * 0.35, my * (tall ? 1.25 : 0.4), 0);
    this.world.update({ x: cx, y: cy, w: v.w / T, h: v.h / T, t: v.t, fy: fy01 }, this.at, d);
    this.engine.render(this.scene, cam, { behind: { scene: m.scene, cam: m.cam, blur: this.engine.h / 480, haze: this.haze, amount: 0.24 }, focus: [DIST - 6, DIST + 4, DIST + 26], lens: 1.15, fog: this.ink.copy(this.haze), fogAmount: L.theme === 'molar' && d > 0.3 ? 0.004 : 0.022, shade: this.shade, glow: this.light, bloom: 0.26 + d * 0.16, sat: 1.14 }, v.t);
  }
  /** Screen position (0..1, y down) of a level pixel position. */
  project(x: number, y: number) { const p = new THREE.Vector3(x / T, -y / T, 0).project(this.cam); return { x: p.x * 0.5 + 0.5, y: 0.5 - p.y * 0.5 }; }
  golden(on: boolean) { this.hero.golden(on); }
  free() { this.scene.background = null; dispose(this.scene); freeMaps(); }
}
