// Photographs the 3D pickups once at start-up, so the heads-up display matches the world.
import * as THREE from 'three';
import { figurine } from './figure';
import { fairyCoin3, goldBrush, kit, pasteTube } from './models';
import { crownModel } from './crown';
import { gloss } from './materials';

export interface Icons { tube: HTMLCanvasElement; coin: HTMLCanvasElement; mint: HTMLCanvasElement; brush: HTMLCanvasElement; gem: HTMLCanvasElement; life: HTMLCanvasElement; crown: HTMLCanvasElement; }
export function shootIcons(): Icons {
  const S = 160, r = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); r.setSize(S, S, false); r.toneMapping = THREE.ACESFilmicToneMapping;
  const s = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, 1, 0.1, 50), room = new THREE.Scene(); room.background = new THREE.Color(0xc98a8a);
  for (const [x, y, z, v] of [[-4, 5, 5, 9], [5, 2, 3, 5], [0, -5, 2, 1.5]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(4, 4), new THREE.MeshBasicMaterial({ color: new THREE.Color(v, v, v), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m); }
  const pm = new THREE.PMREMGenerator(r); s.environment = pm.fromScene(room, 0.03).texture; const l = new THREE.DirectionalLight(0xffffff, 2.4); l.position.set(-3, 5, 6); s.add(l, new THREE.HemisphereLight(0xffffff, 0xa06070, 0.8)); const k = kit();
  const shoot = (o: THREE.Object3D, d: number, y = 0) => { s.add(o); cam.position.set(0, y + 0.25, d); cam.lookAt(0, y, 0); r.render(s, cam); s.remove(o); const c = document.createElement('canvas'); c.width = c.height = S; c.getContext('2d')!.drawImage(r.domElement, 0, 0); return c; };
  const tube = pasteTube(k); tube.rotation.set(0, -0.35, 0.16); const coin = fairyCoin3(k); coin.rotation.y = -0.35; const brush = goldBrush(k); brush.rotation.set(0, 0.5, -0.3);
  const mint = new THREE.Group(); mint.add(new THREE.Mesh(new THREE.SphereGeometry(1, 30, 20), gloss(0xffffff, 0.15))); mint.children[0].scale.set(0.4, 0.4, 0.17); for (let i = 0; i < 3; i++) { const g = new THREE.Mesh(new THREE.SphereGeometry(1.03, 30, 20, i * 2.094, 1.05), gloss(0x05a878, 0.15)); const h = new THREE.Group(); g.rotation.x = Math.PI / 2; h.scale.set(0.4, 0.4, 0.17); h.add(g); mint.add(h); }
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), new THREE.MeshPhysicalMaterial({ color: 0x8ffff0, roughness: 0.02, clearcoat: 1, metalness: 0.25, emissive: 0x1fa89c, emissiveIntensity: 0.55, flatShading: true })); gem.rotation.set(0.25, 0.5, 0);
  const out = { tube: shoot(tube, 2.2, -0.05), coin: shoot(coin, 2.6), mint: shoot(mint, 2.3), brush: shoot(brush, 5.4, 1.0), gem: shoot(gem, 2.5), life: shoot(figurine(), 3.3, 0.56), crown: shoot(crownModel(), 3, 0.17) }; r.dispose(); r.forceContextLoss(); return out;
}
