// The 3D scene for one level: builds the models once, then mirrors the game state every frame.
import * as THREE from 'three';
import type { Level } from '../level';
import { gateOpen, State } from '../sim';
import type { Fx } from '../fx';
import type { Camera } from '../camera';
import { BossModel } from './boss';
import { Engine, dispose } from './engine';
import { Hero } from './hero';
import { MOODS } from './moods';
import { Mouth } from './mouth';
import { Particles } from './particles';
import { Props } from './props';
import { Plaque, buildTooth } from './tooth';
import { World, crystals } from './world';

export class Stage {
  dent(i: number) { this.props.dent(i); }
  scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(50, 1.6, 0.15, 420); hero = new Hero(); private plaque: Plaque; private props: Props; private bits = new Particles(); private sun: THREE.DirectionalLight; private rim: THREE.DirectionalLight; private hemi: THREE.HemisphereLight; private lamp = new THREE.PointLight(0xffe2c0, 0, 17, 1.3); private pano: THREE.WebGLRenderTarget; private dark = 0; private spot: THREE.Mesh; private mood; private world: World; private time = { value: 0 }; private tone: { haze: THREE.Color; low: THREE.Color; shade: THREE.Color; light: THREE.Color }; private zoom = 0; private boss?: BossModel;

  constructor(private L: Level, private engine: Engine, behind: Mouth) {
    const s = this.scene, k = this.mood = MOODS[L.look], c = (v: number | string) => new THREE.Color(v); this.tone = { haze: c(k.haze), low: c(k.low), shade: c(k.shade), light: c(k.light) };
    behind.mood(k.mouth); behind.scene.background = c(k.haze).multiplyScalar(0.3); this.pano = engine.panorama(behind.scene, new THREE.Vector3(0, 0.3, 2.2)); s.background = this.pano.texture; s.backgroundBlurriness = 0.16; s.backgroundIntensity = 0.8; s.environment = engine.env;
    this.plaque = new Plaque(L); this.props = new Props(L); this.world = new World(L, k); s.add(this.world.root, buildTooth(L, this.time), this.plaque.mesh, this.plaque.sprouts.mesh, this.props.root, this.bits.root); this.hero.addTo(s); const gems = crystals(L, k, this.time); if (gems) s.add(gems); if (L.boss) { this.boss = new BossModel(L.boss); s.add(this.boss.root); }
    const sun = this.sun = new THREE.DirectionalLight(k.sun, k.power); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: 1, far: 110 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.05; sun.shadow.radius = 4; this.hemi = new THREE.HemisphereLight(k.sky, k.ground, 0.36); this.rim = new THREE.DirectionalLight(k.rim, 1.7); s.add(sun, sun.target, this.hemi, this.rim, this.rim.target, this.lamp);
    // A soft ring under the hero, so a jump is easy to judge from any angle
    this.spot = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, uniforms: { uA: { value: 0 } }, vertexShader: 'varying vec2 v; void main(){ v=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 v; uniform float uA; void main(){ float r=length(v); float d=(1.-smoothstep(.2,.8,r))*.5, e=smoothstep(.70,.80,r)*(1.-smoothstep(.86,.97,r)); gl_FragColor=vec4(mix(vec3(.10,.02,.08),vec3(.35,1.4,1.3),e),max(d,e*.85)*uA); }' })); s.add(this.spot);
  }
  wipe(ids: number[]) { this.plaque.wipe(ids); }

  draw(S: State, at: THREE.Vector3, camera: Camera, fx: Fx, t: number, dt: number, aspect: number, brushHit: number[]) {
    const { cam, L, sun, mood, tone } = this, p = S.p, speed = Math.hypot(p.vx, p.vz); this.zoom += ((p.dashT > 0 ? 7 : p.zip >= 0 ? 6 : Math.max(0, speed - 7) * 0.8) - this.zoom) * Math.min(1, dt * 7); cam.aspect = aspect; cam.fov = 50 + this.zoom; cam.updateProjectionMatrix();
    let close = false; const sh = fx.shake ** 2 * 0.35; cam.position.copy(camera.pos).add(new THREE.Vector3((Math.random() - 0.5) * sh, (Math.random() - 0.5) * sh, (Math.random() - 0.5) * sh)); cam.lookAt(camera.look); if (cam.position.distanceTo(new THREE.Vector3(at.x, at.y + 0.6, at.z)) < 1.4) close = true; cam.updateMatrixWorld();
    const [fx0, fy0, fz0] = mood.from; sun.target.position.copy(at); sun.position.set(at.x + fx0 * 2, at.y + fy0 * 2, at.z + fz0 * 2); this.rim.target.position.copy(at); const f = camera.forward; this.rim.position.set(at.x + f.x * 3 - f.z * 16, at.y + 4.5, at.z + f.z * 3 + f.x * 16);
    // Under a roof the hero carries the only light.
    const night = L.look === 'night' ? 0.45 : 0, roof = L.theme === 'molar' && p.y < -3 && L.field.ray(p.x, p.y + 1.4, p.z, 0, 1, 0, 14) < 13 ? 1 : night; this.dark += (roof - this.dark) * Math.min(1, dt * 2.5); const d = this.dark; sun.intensity = mood.power * (1 - d * 0.6); this.hemi.intensity = 0.36 - d * 0.2; this.rim.intensity = 1.1 - d * 0.7; this.scene.environmentIntensity = 0.32 - d * 0.14; this.lamp.intensity = 1.5 + d * 24; this.lamp.position.set(at.x - f.x * 1.5, at.y + 2.6, at.z - f.z * 1.5);
    this.hero.update(p, at.x, at.y, at.z, t, dt); if (close) this.hero.hide(); this.boss?.update(S, t, dt); this.props.update(S, t, dt, brushHit, at.x, at.y, at.z); this.plaque.update(dt); this.plaque.sprouts.update(t, at); this.time.value = t; this.world.update(t, camera.focus, at, Math.max(0, roof === 1 ? d : 0), this.engine.h); this.bits.update(fx); const y = p.grounded ? at.y : L.field.floor(at.x, at.y + 0.3, at.z, 24), m = this.spot.material as THREE.ShaderMaterial;
    this.spot.visible = y !== null && p.dead <= 0 && !p.grounded; if (y !== null && this.spot.visible) { const n = L.field.normal(at.x, y + 0.05, at.z, [0, 0, 0]); this.spot.position.set(at.x + n[0] * 0.06, y + n[1] * 0.06, at.z + n[2] * 0.06); this.spot.lookAt(at.x + n[0] * 9, y + n[1] * 9, at.z + n[2] * 9); m.uniforms.uA.value = Math.min(1, (at.y - y) * 2) * Math.max(0.35, 1 - (at.y - y) / 30); }
    const inside = roof === 1 ? d : 0; this.engine.render(this.scene, cam, { focus: [0, 48, 150], lens: 1.1, ao: 1.5, fog: tone.haze, fogLow: tone.low, fogAmount: mood.thick * (1 - inside * 0.6), mist: [this.world.floor - 1, this.world.floor + 9, 0.75 * (1 - inside), 0.7], shade: tone.shade, glow: tone.light, sat: 1.14, bloom: 0.24 + d * 0.14, vignette: gateOpen(S) ? 0.85 : 1 }, t);
  }
  /** Screen position (0..1, y down); `ahead` is false behind the camera. */
  project(x: number, y: number, z: number) { const p = new THREE.Vector3(x, y, z).applyMatrix4(this.cam.matrixWorldInverse), ahead = p.z < -0.1; p.applyMatrix4(this.cam.projectionMatrix); return { x: p.x * 0.5 + 0.5, y: 0.5 - p.y * 0.5, ahead }; }
  free() { this.scene.background = null; this.pano.dispose(); dispose(this.scene); }
}
