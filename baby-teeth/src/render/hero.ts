// Squirt's springs: squash and stretch, the lagging tip, the run cycle and the cape chain.
// The model in gfx/hero3.ts reads these.
import type { Player } from '../sim';

export class HeroRig {
  sq = 0; sqV = 0;                     // squash spring: + is tall, - is flat
  tip = 0; tipV = 0; run = 0; blink = 2;
  cape: { x: number; y: number }[] = [];

  squash(v: number) { this.sqV += v; }
  reset(p: Player) { this.cape = Array.from({ length: 6 }, (_, i) => ({ x: p.x - i * 6 * p.face, y: p.y - 26 })); this.sq = this.sqV = 0; }

  update(p: Player, dt: number) {
    const aim = p.splat === 2 ? 0.28 : p.grounded ? 0 : Math.min(0.2, Math.abs(p.vy) / 4200);
    this.sqV += ((aim - this.sq) * 420 - this.sqV * 19) * dt; this.sq += this.sqV * dt;
    this.sq = Math.max(-0.5, Math.min(0.45, this.sq));
    const lean = -p.vx * 0.0011 - Math.abs(p.vy) * 0.00012 * p.face;   // always trails behind
    this.tipV += ((lean - this.tip) * 260 - this.tipV * 13) * dt; this.tip += this.tipV * dt;
    if (p.grounded) this.run += Math.abs(p.vx) * dt * 0.052;
    this.blink -= dt; if (this.blink < -0.13) this.blink = 1.5 + Math.random() * 3;
    if (!this.cape.length || Math.hypot(this.cape[0].x - p.x, this.cape[0].y - p.y) > 220) this.reset(p);
    const c = this.cape;
    c[0].x = p.x - p.face * 9; c[0].y = p.y - 27 * (1 + this.sq);
    for (let i = 1; i < c.length; i++) {
      if (p.glide) c[i].y -= 330 * dt;
      c[i].x -= p.face * 34 * dt * (p.grounded && Math.abs(p.vx) < 20 ? 0.4 : 1); c[i].y += 95 * dt + Math.sin(performance.now() * 0.011 - i) * 0.25;
      const dx = c[i].x - c[i - 1].x, dy = c[i].y - c[i - 1].y, d = Math.hypot(dx, dy) || 1, m = 6.4;
      if (d > m) { c[i].x = c[i - 1].x + dx / d * m; c[i].y = c[i - 1].y + dy / d * m; }
      if (p.grounded) c[i].y = Math.min(c[i].y, p.y - 3);
    }
  }
}
