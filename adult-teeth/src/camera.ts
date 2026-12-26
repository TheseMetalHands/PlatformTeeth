// The follow camera. Each level says how to frame each region; the player can always take over.
import * as THREE from 'three';
import type { Guide, Level } from './level';
import type { Player } from './sim';

const turn = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
/** Other tilts to try when something blocks the view, nearest first. */
const TILTS = [0, 0.16, 0.32, 0.5, 0.7, 0.9, -0.16, -0.32, 1.1];
export class Camera {
  yaw: number; pitch = 0.42; pos = new THREE.Vector3(); focus = new THREE.Vector3(); forward = new THREE.Vector3(); reach = 10; private dist = 10; private lift = 0; private hold = 0; private swing = 0; private lead = new THREE.Vector2();
  /** Set each frame while there is a boss to keep in view. */ boss: { x: number; y: number; z: number } | null = null; /** What the lens points at: the hero, or partway to the boss. */ look = new THREE.Vector3(); private gaze = 0;
  constructor(private L: Level, p: Player) { this.yaw = L.start.yaw; this.snap(p); }
  private guide(p: Player): Guide | undefined { return this.L.guides.find(g => (g.look !== 'boss' || this.boss) && p.x >= g.x0 && p.x < g.x1 && p.y >= g.y0 && p.y < g.y1 && p.z >= g.z0 && p.z < g.z1); }
  private aim(g: Guide | undefined, p: Player) {
    if (!g || g.look === 'travel') return null; if (g.look === 'dir') return g.yaw; if (g.look === 'boss') { const x = this.boss!.x - p.x, z = this.boss!.z - p.z; return Math.hypot(x, z) > 2.5 ? Math.atan2(x, z) : null; }
    if (g.look !== 'orbit' && g.look !== 'inner') return null;
    const s = g.look === 'orbit' ? 1 : -1, x = (g.ax - p.x) * s, z = (g.az - p.z) * s; return Math.hypot(x, z) > (s > 0 ? 0.8 : 2.2) ? Math.atan2(x, z) : null;
  }
  snap(p: Player) { const g = this.guide(p); this.yaw = this.aim(g, p) ?? this.yaw; this.pitch = g?.pitch ?? 0.42; this.dist = this.reach = g?.dist ?? 10; this.focus.set(p.x, p.y + 1.15, p.z); this.hold = 0; this.lift = 0; this.place(p, 1); }
  /** Puts the view back behind the hero. */
  centre(p: Player) { this.hold = 0; const g = this.guide(p); if (!g || g.look === 'travel') this.yaw = p.yaw; }

  update(p: Player, at: THREE.Vector3, cx: number, cy: number, auto: boolean, dt: number) {
    const g = this.guide(p), ease = (r: number) => 1 - Math.exp(-dt * r), speed = Math.hypot(p.vx, p.vz);
    if (cx || cy) { this.yaw -= cx; this.pitch = Math.max(-0.25, Math.min(1.25, this.pitch + cy)); this.hold = g?.look === 'boss' ? 0.8 : 2.2; } else if (speed > 1 || p.zip >= 0 || g?.look === 'boss') this.hold -= dt;
    if (auto && this.hold <= 0) {
      const want = this.aim(g, p); if (want !== null) this.yaw += turn(want - this.yaw) * ease(g?.look === 'orbit' ? 4.5 : g?.look === 'boss' ? 2.8 : 2.4);
      else if (g?.look !== 'boss' && (speed > 2.5 || p.zip >= 0)) { const go = p.zip >= 0 ? p.yaw : Math.atan2(p.vx, p.vz), d = turn(go - this.yaw), back = (1 + Math.cos(d)) / 2; this.yaw += Math.sin(d) * (0.35 + back) * dt * (p.zip >= 0 ? 2.4 : 1.15); }
      this.pitch += ((g?.pitch ?? 0.42) - this.pitch) * ease(1.8);
    }
    this.dist += ((g?.dist ?? 10) - this.dist) * ease(2); this.yaw = turn(this.yaw);
    this.lead.lerp(new THREE.Vector2(p.vx, p.vz).multiplyScalar(0.13), ease(3)); const f = this.focus, h = ease(13); f.x += (at.x + this.lead.x - f.x) * h; f.z += (at.z + this.lead.y - f.z) * h;
    // Height waits for a landing, so a hop doesn't bob the whole view, but never sinks below the ground being jumped onto.
    const y = at.y + 1.15, off = y - f.y, ground = p.grounded ? null : this.L.field.floor(at.x, at.y + 0.5, at.z, 6), under = ground !== null && ground + 1.15 > f.y; f.y += (under ? ground + 1.15 - f.y : off) * ease(under || p.grounded || p.zip >= 0 ? 7 : off > 2.4 ? 5 : off < -0.4 ? 9 : 0.8); this.place(p, dt);
  }
  private roomier(x: number, y: number, z: number) {
    let best = 0, far = 0; for (const s of [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.4, -2.4]) { let r = 0; for (const t of [0, 0.35, 0.7]) { const a = Math.min(1.45, this.pitch + t), c = Math.cos(a); r = Math.max(r, this.L.field.ray(x, y, z, -Math.sin(this.yaw + s) * c, Math.sin(a), -Math.cos(this.yaw + s) * c, this.dist, 0.34)); } r -= Math.abs(s) * 0.6; if (r > far + 0.3) { far = r; best = s; } } return Math.sign(best) * Math.min(2.2, Math.abs(best) * 3);
  }
  /** Backs away from the hero as far as the tooth allows, tilting over whatever is in the way. */
  private place(p: Player, dt: number) {
    const { field } = this.L, dir = this.forward.set(Math.sin(this.yaw), 0, Math.cos(this.yaw)), f = this.focus, k = (r: number) => 1 - Math.exp(-dt * r);
    // Start from open air: the point looked at can dip into a step the hero has jumped above.
    let ox = f.x, oy = f.y, oz = f.z; if (field.dist(ox, oy, oz) < 0.5) for (let i = 1; i <= 8; i++) { const u = i / 8; ox = f.x + (p.x - f.x) * u; oy = f.y + (p.y + 0.85 - f.y) * u; oz = f.z + (p.z - f.z) * u; if (field.dist(ox, oy, oz) > 0.5) break; }
    const see = (tilt: number) => { const a = Math.max(-0.4, Math.min(1.45, this.pitch + tilt)), c = Math.cos(a); return Math.max(0.3, field.ray(ox, oy, oz, -dir.x * c, Math.sin(a), -dir.z * c, this.dist, 0.34) - 0.1); };
    let best = 0, score = -1; for (const t of TILTS) { const s = Math.min(1, see(t) / (this.dist * 0.8)) - Math.abs(t) * 0.22 - Math.abs(t - this.lift) * 0.12; if (s > score) { score = s; best = t; } if (t === 0 && s > 0.98) break; }
    // Boxed in at every tilt, as in a cave: swing round towards whichever side has more room.
    this.swing += ((score < 0.45 && this.hold <= 0 ? this.roomier(ox, oy, oz) : 0) - this.swing) * k(6); this.yaw += this.swing * dt;
    this.lift += (best - this.lift) * k(5); const clear = see(this.lift); this.reach = clear < this.reach ? clear : Math.min(this.dist, clear, this.reach + (this.dist - this.reach) * k(3) + 0.001); const r = Math.min(this.reach, clear), a = Math.max(-0.4, Math.min(1.45, this.pitch + this.lift)), c = Math.cos(a);
    this.pos.set(ox - dir.x * c * r, oy + Math.sin(a) * r, oz - dir.z * c * r); this.reach = r;
    const b = this.boss; this.gaze += ((b ? b.y > 4 ? 0.3 : 0.4 : 0) - this.gaze) * k(2.5); this.look.copy(f); if (b) this.look.lerp(new THREE.Vector3(b.x, b.y + 2.6, b.z), this.gaze);
  }
}
