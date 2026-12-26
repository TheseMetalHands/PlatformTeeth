import * as THREE from 'three';
import type { Player } from '../sim';
import { Hero } from './hero';
/** A little Squirt standing still: the extra life, and its picture on the display. */
export function figurine() {
  const h = new Hero(), g = new THREE.Group(), p = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, yaw: 0, grounded: true, dead: 0, inv: 0, dashT: 0, zip: -1, splat: 0, splatT: 0, gliding: false, wall: null } as unknown as Player;
  h.addTo(g); for (let i = 0; i < 40; i++) h.update(p, 0, 0, 0, i / 30, 1 / 30); return g;
}
