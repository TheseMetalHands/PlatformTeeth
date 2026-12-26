// Particles, floating words and screen shake.
export interface Bit { x: number; y: number; z: number; vx: number; vy: number; vz: number; life: number; max: number; r: number; col: string; kind: 'drop' | 'spark' | 'ring' | 'puff' | 'text'; g: number; text?: string; }
const rnd = (s: number) => (Math.random() - 0.5) * s;
export class Fx {
  bits: Bit[] = []; shake = 0;
  add(b: Partial<Bit> & { x: number; y: number; z: number }) { if (this.bits.length < 460) { const life = b.life ?? 0.5; this.bits.push({ vx: 0, vy: 0, vz: 0, r: 0.1, col: '#fff', kind: 'drop', g: 0, ...b, life, max: life }); } }
  burst(x: number, y: number, z: number, n: number, cols: string[], speed = 5.5, up = 3, r = 0.13, g = 19) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, e = rnd(2), c = Math.sqrt(1 - e * e), v = speed * (0.35 + Math.random() * 0.65); this.add({ x, y, z, vx: Math.cos(a) * c * v, vy: e * v + up, vz: Math.sin(a) * c * v, r: r * (0.5 + Math.random() * 0.8), col: cols[i % cols.length], g, life: 0.4 + Math.random() * 0.4 }); } }
  sparkle(x: number, y: number, z: number, n: number, s: number, col = '#fff') { for (let i = 0; i < n; i++) this.add({ x: x + rnd(s), y: y + rnd(s * 0.7), z: z + rnd(s), vy: 0.6, r: 0.12 + Math.random() * 0.17, kind: 'spark', col, life: 0.3 + Math.random() * 0.5 }); }
  ring(x: number, y: number, z: number, r: number, col = '#fff', life = 0.35) { this.add({ x, y: y + 0.12, z, r, col, kind: 'ring', life }); }
  puff(x: number, y: number, z: number, n: number, s = 2.6) { for (let i = 0; i < n; i++) this.add({ x: x + rnd(0.3), y: y + 0.08, z: z + rnd(0.3), vx: rnd(s), vy: Math.random() * 1, vz: rnd(s), r: 0.11 + Math.random() * 0.12, kind: 'puff', life: 0.25 + Math.random() * 0.3 }); }
  text(x: number, y: number, z: number, text: string, col = '#fff') { this.add({ x, y, z, vy: 1.1, r: 26, text, col, kind: 'text', life: 1.2 }); }
  update(dt: number) { this.shake = Math.max(0, this.shake - dt * 2.4); for (const b of this.bits) { b.life -= dt; b.vy -= b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; } this.bits = this.bits.filter(b => b.life > 0); }
}
