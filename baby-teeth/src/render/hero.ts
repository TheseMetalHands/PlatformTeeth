// Squirt, the toothpaste hero. Position is the point between the feet.
import type { Player } from '../sim';
const TAU = Math.PI * 2, INK = '#4a1f45';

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
    const lean = -p.vx * 0.0011 - p.vy * 0.0002 * p.face;
    this.tipV += ((lean - this.tip) * 260 - this.tipV * 13) * dt; this.tip += this.tipV * dt;
    if (p.grounded) this.run += Math.abs(p.vx) * dt * 0.052;
    this.blink -= dt; if (this.blink < -0.13) this.blink = 1.5 + Math.random() * 3;
    if (!this.cape.length || Math.hypot(this.cape[0].x - p.x, this.cape[0].y - p.y) > 220) this.reset(p);
    const c = this.cape;
    c[0].x = p.x - p.face * 9; c[0].y = p.y - 27 * (1 + this.sq);
    for (let i = 1; i < c.length; i++) {
      c[i].x -= p.face * 34 * dt * (p.grounded && Math.abs(p.vx) < 20 ? 0.4 : 1); c[i].y += 95 * dt + Math.sin(performance.now() * 0.011 - i) * 0.25;
      const dx = c[i].x - c[i - 1].x, dy = c[i].y - c[i - 1].y, d = Math.hypot(dx, dy) || 1, m = 6.4;
      if (d > m) { c[i].x = c[i - 1].x + dx / d * m; c[i].y = c[i - 1].y + dy / d * m; }
      if (p.grounded) c[i].y = Math.min(c[i].y, p.y - 3);
    }
  }

  draw(g: CanvasRenderingContext2D, p: Player, x: number, y: number, t: number) {
    if (p.dead > 0) return;
    if (p.inv > 0 && Math.floor(t * 14) % 2) g.globalAlpha = 0.45;
    // Cape
    const c = this.cape, ox = x - p.x, oy = y - p.y;
    g.beginPath(); g.moveTo(c[0].x + ox, c[0].y + oy - 5);
    for (let i = 1; i < c.length; i++) g.lineTo(c[i].x + ox, c[i].y + oy - 5 - i * 0.6);
    for (let i = c.length - 1; i >= 0; i--) g.lineTo(c[i].x + ox + (i === c.length - 1 ? 3 * p.face : 0), c[i].y + oy + 4 + i * 2.1);
    g.closePath(); g.lineJoin = 'round'; g.strokeStyle = INK; g.lineWidth = 5; g.stroke(); g.fillStyle = '#ff5a5f'; g.fill();

    g.save(); g.translate(x, y);
    const riding = p.zip >= 0 || p.rope >= 0, dash = p.dashT > 0;
    let sx = 1 - this.sq * 0.75, sy = 1 + this.sq;
    if (dash) { sx = 1.35; sy = 0.72; }
    if (p.wall) { sx *= 0.86; g.translate(p.wall * 3, 0); }
    g.rotate(p.splat === 1 ? (0.13 - p.splatT) / 0.13 * TAU * p.face : p.grounded ? p.vx * 0.00022 : 0);

    // Feet
    g.fillStyle = '#19b7ae'; g.strokeStyle = INK; g.lineWidth = 3;
    const moving = p.grounded && Math.abs(p.vx) > 25;
    for (const s of [-1, 1]) {
      const a = this.run * TAU * 0.5 + (s > 0 ? Math.PI : 0);
      const fx = moving ? Math.cos(a) * 9 : s * 7, fy = moving ? Math.min(0, Math.sin(a) * 7) : p.grounded ? 0 : riding ? 4 : 1;
      g.beginPath(); g.ellipse(fx + p.face * 2, fy - 4, 7, 5, 0, 0, TAU); g.fill(); g.stroke();
    }
    g.scale(sx, sy);
    if (moving) g.translate(0, -Math.abs(Math.sin(this.run * TAU * 0.5)) * 2.5);

    // Dollop body with a curled tip that lags behind
    const lean = this.tip * 34, body = new Path2D();
    body.moveTo(-17, -9);
    body.bezierCurveTo(-21, -24, -15, -35, -7 + lean * 0.5, -40);
    body.bezierCurveTo(-3 + lean * 0.8, -45, 1 + lean, -50, 9 + lean * 1.4, -53);
    body.bezierCurveTo(10 + lean * 1.3, -46, 9 + lean, -42, 9 + lean * 0.4, -38);
    body.bezierCurveTo(17, -32, 21, -22, 17, -9);
    body.bezierCurveTo(15, -2, -15, -2, -17, -9); body.closePath();
    g.strokeStyle = INK; g.lineWidth = 6; g.stroke(body);
    g.fillStyle = '#ffffff'; g.fill(body);
    g.save(); g.clip(body);
    g.lineWidth = 6; g.strokeStyle = '#2fd0c5'; g.beginPath(); g.moveTo(-24, -31); g.quadraticCurveTo(0, -40, 26, -47 + lean * 0.2); g.stroke();
    g.strokeStyle = '#ff6f73'; g.lineWidth = 4; g.beginPath(); g.moveTo(-22, -38); g.quadraticCurveTo(0, -47, 26, -54); g.stroke();
    g.strokeStyle = '#2fd0c5'; g.lineWidth = 6; g.beginPath(); g.moveTo(-24, -5); g.quadraticCurveTo(0, 0, 24, -9); g.stroke();
    g.fillStyle = 'rgba(110,120,190,.2)'; g.beginPath(); g.ellipse(-p.face * 17, -16, 9, 24, 0, 0, TAU); g.fill();
    g.restore();

    // Face
    const f = p.wall ? -p.wall : p.face, ex = f * 5, look = f * 2.4, up = p.vy < -200 && !p.grounded ? -1.6 : p.vy > 300 ? 1.8 : 0;
    const shut = this.blink < 0 || p.splat === 1, hurt = p.inv > 1.0;
    for (const s of [-1, 1]) {
      const px = ex + s * 6.5;
      if (shut || hurt) { g.strokeStyle = INK; g.lineWidth = 2.6; g.lineCap = 'round'; g.beginPath(); g.moveTo(px - 3.5, -23 + (hurt ? -s * 1.5 : 0)); g.lineTo(px + 3.5, -23 + (hurt ? s * 1.5 : 0)); g.stroke(); continue; }
      g.fillStyle = INK; g.beginPath(); g.ellipse(px + look * 0.4, -23 + up, 4.1, 6, 0, 0, TAU); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(px + look * 0.4 + 1.3, -25.4 + up, 1.7, 0, TAU); g.fill();
    }
    g.fillStyle = 'rgba(255,120,130,.55)'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(ex + s * 11.5, -16.5, 3, 2, 0, 0, TAU); g.fill(); }
    g.strokeStyle = INK; g.lineWidth = 2.4; g.lineCap = 'round'; g.beginPath();
    if (dash || p.splat === 2 || (p.vy < -300 && !p.grounded)) { g.fillStyle = '#c23a55'; g.ellipse(ex, -14.5, 3.6, 3.4, 0, 0, TAU); g.fill(); } else g.arc(ex, -17.5, 4, 0.35, Math.PI - 0.35);
    g.stroke();
    // Arms reach up when hanging
    if (riding) {
      g.strokeStyle = INK; g.lineWidth = 9; g.beginPath(); g.moveTo(-9, -30); g.lineTo(-3, -46); g.moveTo(11, -30); g.lineTo(5, -46); g.stroke();
      g.strokeStyle = '#fff'; g.lineWidth = 4.5; g.stroke();
    }
    g.restore(); g.globalAlpha = 1;
  }
}
