// The follow camera. Each level says how to frame each region; the player can always take over.
import * as THREE from 'three';
import type { Guide, Level } from './level';
import type { Player } from './sim';

const turn = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
export class Camera {
  yaw: number; pitch = 0.42; pos = new THREE.Vector3(); focus = new THREE.Vector3(); forward = new THREE.Vector3(); private dist = 10; private reach = 10; private hold = 0; private lead = new THREE.Vector2();
  constructor(private L: Level, p: Player) { this.yaw = L.start.yaw; this.snap(p); }
  private guide(p: Player): Guide | undefined { return this.L.guides.find(g => p.x >= g.x0 && p.x < g.x1 && p.y >= g.y0 && p.y < g.y1 && p.z >= g.z0 && p.z < g.z1); }
  private aim(g: Guide | undefined, p: Player) { if (!g) return null; if (g.look === 'dir') return g.yaw; if (g.look === 'travel') return null; const s = g.look === 'orbit' ? 1 : -1, x = (g.ax - p.x) * s, z = (g.az - p.z) * s; return Math.hypot(x, z) > (s > 0 ? 0.8 : 2.2) ? Math.atan2(x, z) : null; }
  snap(p: Player) { const g = this.guide(p); this.yaw = this.aim(g, p) ?? this.yaw; this.pitch = g?.pitch ?? 0.42; this.dist = this.reach = g?.dist ?? 10; this.focus.set(p.x, p.y + 1.15, p.z); this.hold = 0; this.place(1); }
  /** Puts the view back behind the hero. */
  centre(p: Player) { this.hold = 0; const g = this.guide(p); if (!g || g.look === 'travel') this.yaw = p.yaw; }

  update(p: Player, at: THREE.Vector3, cx: number, cy: number, auto: boolean, dt: number) {
    const g = this.guide(p), ease = (r: number) => 1 - Math.exp(-dt * r), speed = Math.hypot(p.vx, p.vz);
    if (cx || cy) { this.yaw -= cx; this.pitch = Math.max(-0.25, Math.min(1.25, this.pitch + cy)); this.hold = 2.2; } else if (speed > 1 || p.zip >= 0) this.hold -= dt;
    if (auto && this.hold <= 0) {
      const want = this.aim(g, p); if (want !== null) this.yaw += turn(want - this.yaw) * ease(g?.look === 'orbit' ? 4.5 : 2.4);
      else if (speed > 2.5 || p.zip >= 0) { const go = p.zip >= 0 ? p.yaw : Math.atan2(p.vx, p.vz), d = turn(go - this.yaw), back = (1 + Math.cos(d)) / 2; this.yaw += Math.sin(d) * (0.35 + back) * dt * (p.zip >= 0 ? 2.4 : 1.15); }
      this.pitch += ((g?.pitch ?? 0.42) - this.pitch) * ease(1.8);
    }
    this.dist += ((g?.dist ?? 10) - this.dist) * ease(2); this.yaw = turn(this.yaw);
    this.lead.lerp(new THREE.Vector2(p.vx, p.vz).multiplyScalar(0.13), ease(3)); const f = this.focus, h = ease(13); f.x += (at.x + this.lead.x - f.x) * h; f.z += (at.z + this.lead.y - f.z) * h;
    // Height waits for a landing, so a hop doesn't bob the whole view.
    const y = at.y + 1.15, off = y - f.y; f.y += off * ease(p.grounded || p.zip >= 0 ? 7 : off > 2.4 ? 5 : off < -0.4 ? 9 : 0.8); this.place(dt);
  }
  private place(dt: number) {
    const c = Math.cos(this.pitch), dir = this.forward.set(Math.sin(this.yaw), 0, Math.cos(this.yaw)), bx = -dir.x * c, by = Math.sin(this.pitch), bz = -dir.z * c, f = this.focus, clear = Math.max(1.8, this.L.field.ray(f.x, f.y, f.z, bx, by, bz, this.dist, 0.3) - 0.15);
    this.reach = clear < this.reach ? clear : Math.min(this.dist, clear, this.reach + (this.dist - this.reach) * (1 - Math.exp(-dt * 3)) + 0.001); this.pos.set(f.x + bx * this.reach, f.y + by * this.reach, f.z + bz * this.reach);
  }
}
