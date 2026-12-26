// The 3D scene for one level: builds the models once, then mirrors the game state every frame.
import * as THREE from 'three';
import type { Level, Look } from '../level';
import { gateOpen, State } from '../sim';
import type { Fx } from '../fx';
import type { Camera } from '../camera';
import { BossModel } from './boss';
import { Engine, dispose } from './engine';
import { Hero } from './hero';
import { flesh, toothEnamel } from './materials';
import { Mouth, toothGeo } from './mouth';
import { Particles } from './particles';
import { Props } from './props';
import { Plaque, buildTooth } from './tooth';

const LOOK: Record<Look, { sun: number; sky: number; ground: number; rim: number; fog: number; power: number; from: [number, number, number] }> = {
  incisor: { sun: 0xfff2e0, sky: 0xffdcd4, ground: 0xa04454, rim: 0xffa8b4, fog: 0xd98f8e, power: 1.55, from: [-9, 20, 13] },
  canine: { sun: 0xffdcea, sky: 0xd8ccff, ground: 0x6a4078, rim: 0xb98cff, fog: 0x7a5aa8, power: 1.8, from: [9, 20, 14] },
  premolar: { sun: 0xffe3b4, sky: 0xffd2a2, ground: 0x74323c, rim: 0xffb070, fog: 0xc9825e, power: 1.6, from: [-14, 17, 10] },
  molar: { sun: 0xfff0d8, sky: 0xffd9c4, ground: 0x8a3a44, rim: 0xffa890, fog: 0xc7807a, power: 1.5, from: [10, 20, 11] },
  mint: { sun: 0xeafff8, sky: 0xc4fff0, ground: 0x2f7a78, rim: 0x7ff0e0, fog: 0x6fc0b8, power: 1.6, from: [-10, 20, 12] },
  storm: { sun: 0xd8ecff, sky: 0xa8c4e8, ground: 0x34405e, rim: 0x86c0ff, fog: 0x5f7a9c, power: 1.35, from: [13, 17, 9] },
  night: { sun: 0x8fa4ff, sky: 0x343a80, ground: 0x100a24, rim: 0x9a7cff, fog: 0x120e30, power: 0.5, from: [-8, 21, -9] },
  gold: { sun: 0xfff0c0, sky: 0xffe6a0, ground: 0x7a4418, rim: 0xffd060, fog: 0xc98f48, power: 1.75, from: [-12, 18, 12] },
};

export class Stage {
  scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(50, 1.6, 0.15, 420); hero = new Hero(); private plaque: Plaque; private props: Props; private bits = new Particles(); private sun: THREE.DirectionalLight; private rim: THREE.DirectionalLight; private hemi: THREE.HemisphereLight; private lamp = new THREE.PointLight(0xffe2c0, 0, 17, 1.3); private pano: THREE.WebGLRenderTarget; private dark = 0; private spot: THREE.Mesh; private look; private zoom = 0; private boss?: BossModel;

  constructor(private L: Level, private engine: Engine, behind: Mouth) {
    const s = this.scene, k = this.look = LOOK[L.look]; behind.theme(L.look); behind.scene.background = new THREE.Color(k.fog).multiplyScalar(0.35); this.pano = engine.panorama(behind.scene, new THREE.Vector3(0, 0.3, 2.2)); s.background = this.pano.texture; s.backgroundBlurriness = 0.22; s.backgroundIntensity = 1; s.environment = engine.env; s.fog = new THREE.Fog(k.fog, 60, 330);
    this.plaque = new Plaque(L); this.props = new Props(L); s.add(buildTooth(L), this.plaque.mesh, this.props.root, this.bits.root, this.neighbours()); this.hero.addTo(s); if (L.boss) { this.boss = new BossModel(L.boss); s.add(this.boss.root); }
    const sun = this.sun = new THREE.DirectionalLight(k.sun, k.power); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: 1, far: 110 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.05; sun.shadow.radius = 4; this.hemi = new THREE.HemisphereLight(k.sky, k.ground, 0.7); this.rim = new THREE.DirectionalLight(k.rim, 0.55); s.add(sun, sun.target, this.hemi, this.rim, this.rim.target, this.lamp);
    // A soft ring under the hero, so a jump is easy to judge from any angle
    this.spot = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, uniforms: { uA: { value: 0 } }, vertexShader: 'varying vec2 v; void main(){ v=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 v; uniform float uA; void main(){ float r=length(v); float d=(1.-smoothstep(.2,.8,r))*.5, e=smoothstep(.70,.80,r)*(1.-smoothstep(.86,.97,r)); gl_FragColor=vec4(mix(vec3(.10,.02,.08),vec3(.35,1.4,1.3),e),max(d,e*.85)*uA); }' })); s.add(this.spot);
  }
  /** Gum underfoot and the rest of the mouthful rising out of it. */
  private neighbours() {
    const g = new THREE.Group(), { mesh: M } = this.L, box = new THREE.Box3().setFromArray(M.pos), c = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3()), y = this.L.killY - 1.2;
    const pg = new THREE.PlaneGeometry(size.x + 420, size.z + 420, 150, 110); pg.rotateX(-Math.PI / 2); const p = pg.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, Math.sin(x * 0.11 + z * 0.05) * 1.1 + Math.sin(z * 0.13 - x * 0.04) * 1.1 - Math.max(0, Math.hypot(x / (size.x / 2 + 60), z / (size.z / 2 + 60)) - 1) * 24); } pg.computeVertexNormals();
    const gum = new THREE.Mesh(pg, flesh(0xb0525a, { bump: 'fbm(vWp*.35)*.5+vn(vWp*2.6)*.03*NEAR_BY' })); gum.position.set(c.x, y, c.z); gum.receiveShadow = true; g.add(gum);
    const kinds = ['molar', 'premolar', 'canine', 'incisor', 'incisor', 'canine', 'premolar', 'molar'] as const, u = { grime: { value: 0.35 }, dim: { value: 0 }, lit: { value: 0 } }, mat = toothEnamel(u), n = 16, rx = size.x / 2 + 74, rz = size.z / 2 + 74, high = Math.max(34, size.y * 0.8);
    for (let i = 0; i < n; i++) for (const up of [0, 1]) { const a = (i + 0.5 * up) / n * Math.PI * 2, t = new THREE.Mesh(toothGeo(kinds[i % 8]), mat); t.scale.set(38, high * 1.15, 38); t.position.set(c.x + Math.cos(a) * rx, up ? c.y + size.y / 2 + 96 : y - 3, c.z + Math.sin(a) * rz); t.rotation.set(up ? Math.PI : 0, Math.PI / 2 - a, 0, 'YXZ'); g.add(t); }
    return g;
  }
  wipe(ids: number[]) { this.plaque.wipe(ids); }

  draw(S: State, at: THREE.Vector3, camera: Camera, fx: Fx, t: number, dt: number, aspect: number, brushHit: number[]) {
    const { cam, L, sun, look } = this, p = S.p, speed = Math.hypot(p.vx, p.vz); this.zoom += ((p.dashT > 0 ? 7 : p.zip >= 0 ? 6 : Math.max(0, speed - 7) * 0.8) - this.zoom) * Math.min(1, dt * 7); cam.aspect = aspect; cam.fov = 50 + this.zoom; cam.updateProjectionMatrix();
    let close = false; const sh = fx.shake ** 2 * 0.35; cam.position.copy(camera.pos).add(new THREE.Vector3((Math.random() - 0.5) * sh, (Math.random() - 0.5) * sh, (Math.random() - 0.5) * sh)); cam.lookAt(camera.look); if (cam.position.distanceTo(new THREE.Vector3(at.x, at.y + 0.6, at.z)) < 1.4) close = true; cam.updateMatrixWorld();
    const [fx0, fy0, fz0] = look.from; sun.target.position.copy(at); sun.position.set(at.x + fx0 * 2, at.y + fy0 * 2, at.z + fz0 * 2); this.rim.target.position.copy(at); const f = camera.forward; this.rim.position.set(at.x + f.x * 6 - f.z * 16, at.y + 7, at.z + f.z * 6 + f.x * 16);
    // Under a roof the hero carries the only light.
    const night = L.look === 'night' ? 0.45 : 0, roof = L.theme === 'molar' && p.y < -3 && L.field.ray(p.x, p.y + 1.4, p.z, 0, 1, 0, 14) < 13 ? 1 : night; this.dark += (roof - this.dark) * Math.min(1, dt * 2.5); const d = this.dark; sun.intensity = look.power * (1 - d * 0.5); this.hemi.intensity = 0.42 - d * 0.3; this.scene.environmentIntensity = (L.look === 'night' ? 0.17 : 0.26) - d * 0.1; this.lamp.intensity = d * 26; this.lamp.position.set(at.x - f.x * 1.5, at.y + 2.6, at.z - f.z * 1.5);
    this.hero.update(p, at.x, at.y, at.z, t, dt); if (close) this.hero.hide(); this.boss?.update(S, t, dt); this.props.update(S, t, dt, brushHit, at.x, at.y, at.z); this.plaque.update(dt); this.bits.update(fx); const y = p.grounded ? at.y : L.field.floor(at.x, at.y + 0.3, at.z, 24), m = this.spot.material as THREE.ShaderMaterial;
    this.spot.visible = y !== null && p.dead <= 0 && !p.grounded; if (y !== null && this.spot.visible) { const n = L.field.normal(at.x, y + 0.05, at.z, [0, 0, 0]); this.spot.position.set(at.x + n[0] * 0.06, y + n[1] * 0.06, at.z + n[2] * 0.06); this.spot.lookAt(at.x + n[0] * 9, y + n[1] * 9, at.z + n[2] * 9); m.uniforms.uA.value = Math.min(1, (at.y - y) * 2) * Math.max(0.35, 1 - (at.y - y) / 30); }
    this.engine.render(this.scene, cam, gateOpen(S) ? 0.9 : 1);
  }
  /** Screen position (0..1, y down); `ahead` is false behind the camera. */
  project(x: number, y: number, z: number) { const p = new THREE.Vector3(x, y, z).applyMatrix4(this.cam.matrixWorldInverse), ahead = p.z < -0.1; p.applyMatrix4(this.cam.projectionMatrix); return { x: p.x * 0.5 + 0.5, y: 0.5 - p.y * 0.5, ahead }; }
  free() { this.scene.background = null; this.pano.dispose(); dispose(this.scene); }
}
