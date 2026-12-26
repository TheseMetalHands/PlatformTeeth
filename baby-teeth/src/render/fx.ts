// Particles, floating text and screen shake.
import { label } from './ui';
export interface Bit { x: number; y: number; vx: number; vy: number; life: number; max: number; r: number; col: string; kind: 'drop' | 'spark' | 'ring' | 'puff' | 'text'; g: number; text?: string; /** Drawn behind the hero. */ back?: boolean; }

export class Fx {
  bits: Bit[] = []; shake = 0;
  add(b: Partial<Bit> & { x: number; y: number }) { if (this.bits.length < 420) { const life = b.life ?? 0.5; this.bits.push({ vx: 0, vy: 0, r: 5, col: '#fff', kind: 'drop', g: 0, ...b, life, max: life }); } }
  burst(x: number, y: number, n: number, cols: string[], speed = 260, up = 120, r = 6, g = 900) {
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = speed * (0.35 + Math.random() * 0.65); this.add({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - up, r: r * (0.5 + Math.random() * 0.8), col: cols[i % cols.length], g, life: 0.35 + Math.random() * 0.4 }); }
  }
  sparkle(x: number, y: number, n: number, spread: number, col = '#fff') {
    for (let i = 0; i < n; i++) this.add({ x: x + (Math.random() - 0.5) * spread, y: y + (Math.random() - 0.7) * spread * 0.7, vy: -25, r: 5 + Math.random() * 8, kind: 'spark', col, life: 0.3 + Math.random() * 0.45 });
  }
  ring(x: number, y: number, r: number, col = '#fff', life = 0.35) { this.add({ x, y, r, col, kind: 'ring', life }); }
  puff(x: number, y: number, n: number, dir = 0) { for (let i = 0; i < n; i++) this.add({ x, y: y - 3, vx: (Math.random() - 0.5) * 130 + dir * 70, vy: -Math.random() * 45, r: 5 + Math.random() * 6, kind: 'puff', col: '#fff', life: 0.25 + Math.random() * 0.25 }); }
  text(x: number, y: number, text: string, col = '#fff') { this.add({ x, y, vy: -60, r: 26, text, col, kind: 'text', life: 1.1 }); }

  update(dt: number) {
    this.shake = Math.max(0, this.shake - dt * 34);
    for (const b of this.bits) { b.life -= dt; b.vy += b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; }
    this.bits = this.bits.filter(b => b.life > 0);
  }
  /** Floating words go on the overlay; everything else is drawn in 3D. */
  words(g: CanvasRenderingContext2D, at: (x: number, y: number) => { x: number; y: number }) {
    for (const b of this.bits) if (b.kind === 'text') { const q = at(b.x, b.y); g.globalAlpha = Math.min(1, b.life / b.max * 2); label(g, b.text!, q.x, q.y, b.r, b.col); }
    g.globalAlpha = 1;
  }
}
