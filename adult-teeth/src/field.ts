// Level geometry as a signed distance field: rounded shapes melted together or carved out.
// The same field drives collision, the camera, enemy footing and the visible mesh.
export type V3 = [number, number, number];
type Fn = (x: number, y: number, z: number) => number;
interface Op { f: Fn; carve: boolean; k: number; lo: V3; hi: V3; dentine: number; }

// Math.hypot is many times slower than a plain square root, and this is the hottest code in the game.
export const hyp = (a: number, b: number, c = 0) => Math.sqrt(a * a + b * b + c * c);
const mx = Math.max, mn = Math.min;
const smin = (a: number, b: number, k: number) => { if (k <= 0) return mn(a, b); const h = mx(k - Math.abs(a - b), 0) / k; return mn(a, b) - h * h * k * 0.25; };
const boxGap = (o: Op, x: number, y: number, z: number) => { const { lo, hi } = o, a = x < lo[0] ? lo[0] - x : x > hi[0] ? x - hi[0] : 0, b = y < lo[1] ? lo[1] - y : y > hi[1] ? y - hi[1] : 0, c = z < lo[2] ? lo[2] - z : z > hi[2] ? z - hi[2] : 0; return a || b || c ? Math.sqrt(a * a + b * b + c * c) : 0; };

export interface ShapeOpts { /** Remove instead of add. */ carve?: boolean; /** Blend width with what is already there. */ k?: number; }
export interface PathPoint { x: number; y: number; z: number; /** Half width. */ w: number; }

export class Field {
  private ops: Op[] = [];
  private put(f: Fn, lo: V3, hi: V3, o: ShapeOpts) { this.buckets.clear(); this.ops.push({ f, lo, hi, carve: !!o.carve, k: o.k ?? 0.6, dentine: o.carve ? 1 : 0 }); return this; }

  /** Box given by its centre and half sizes, turned `yaw` about the vertical. */
  box(c: V3, h: V3, r = 0.4, yaw = 0, o: ShapeOpts = {}) {
    const cs = Math.cos(yaw), sn = Math.sin(yaw), e = Math.abs(h[0] * cs) + Math.abs(h[2] * sn), g = Math.abs(h[0] * sn) + Math.abs(h[2] * cs);
    return this.put((x, y, z) => {
      const dx = x - c[0], dz = z - c[2], a = Math.abs(dx * cs - dz * sn) - h[0] + r, b = Math.abs(y - c[1]) - h[1] + r, d = Math.abs(dx * sn + dz * cs) - h[2] + r;
      return hyp(mx(a, 0), mx(b, 0), mx(d, 0)) + mn(mx(a, b, d), 0) - r;
    }, [c[0] - e, c[1] - h[1], c[2] - g], [c[0] + e, c[1] + h[1], c[2] + g], o);
  }
  /** Upright drum from `y0` to `y1`; the radius may differ at each end and be squashed along z. */
  drum(x0: number, z0: number, y0: number, y1: number, r0: number, r1 = r0, round = 0.5, o: ShapeOpts & { sz?: number } = {}) {
    const sz = o.sz ?? 1, H = y1 - y0, lean = 1 / hyp(1, (r0 - r1) / H), m = mx(r0, r1);
    return this.put((x, y, z) => {
      const t = mx(0, mn(1, (y - y0) / H)), q = hyp(x - x0, (z - z0) / sz), a = (q - (r0 + (r1 - r0) * t)) * lean * mn(1, sz) + round, b = Math.abs(y - (y0 + y1) / 2) - H / 2 + round;
      return hyp(mx(a, 0), mx(b, 0)) + mn(mx(a, b), 0) - round;
    }, [x0 - m, y0, z0 - m * sz], [x0 + m, y1, z0 + m * sz], o);
  }
  /** Solid of revolution with radius given by height. `steep` bounds how fast the radius changes. */
  spire(x0: number, z0: number, y0: number, y1: number, radius: (y: number) => number, rMax: number, steep: number, o: ShapeOpts = {}) {
    const lean = 1 / hyp(1, steep);
    return this.put((x, y, z) => { const a = (hyp(x - x0, z - z0) - radius(mx(y0, mn(y1, y)))) * lean, b = mx(y0 - y, y - y1); return hyp(mx(a, 0), mx(b, 0)) + mn(mx(a, b), 0); }, [x0 - rMax, y0, z0 - rMax], [x0 + rMax, y1, z0 + rMax], o);
  }
  blob(c: V3, r: V3, o: ShapeOpts = {}) {
    const m = mn(...r);
    return this.put((x, y, z) => { const a = (x - c[0]) / r[0], b = (y - c[1]) / r[1], d = (z - c[2]) / r[2], k0 = hyp(a, b, d), k1 = hyp(a / r[0], b / r[1], d / r[2]); return k0 < 0.05 ? -m : k0 * (k0 - 1) / k1; }, [c[0] - r[0], c[1] - r[1], c[2] - r[2]], [c[0] + r[0], c[1] + r[1], c[2] + r[2]], o);
  }
  tube(a: V3, b: V3, ra: number, rb = ra, o: ShapeOpts = {}) {
    const d: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = d[0] ** 2 + d[1] ** 2 + d[2] ** 2, m = mx(ra, rb);
    return this.put((x, y, z) => { const t = mx(0, mn(1, ((x - a[0]) * d[0] + (y - a[1]) * d[1] + (z - a[2]) * d[2]) / L)); return hyp(x - a[0] - d[0] * t, y - a[1] - d[1] * t, z - a[2] - d[2] * t) - (ra + (rb - ra) * t); },
      [mn(a[0], b[0]) - m, mn(a[1], b[1]) - m, mn(a[2], b[2]) - m], [mx(a[0], b[0]) + m, mx(a[1], b[1]) + m, mx(a[2], b[2]) + m], o);
  }
  /** A walkway along a path of points, `deep` thick, whose sides spread by `flare` per unit of depth. */
  road(p: PathPoint[], deep: number, round = 0.5, flare = 0, o: ShapeOpts = {}) {
    const lo: V3 = [1e9, 1e9, 1e9], hi: V3 = [-1e9, -1e9, -1e9];
    for (const q of p) { const w = q.w + flare * deep; lo[0] = mn(lo[0], q.x - w); hi[0] = mx(hi[0], q.x + w); lo[2] = mn(lo[2], q.z - w); hi[2] = mx(hi[2], q.z + w); lo[1] = mn(lo[1], q.y - deep); hi[1] = mx(hi[1], q.y); }
    return this.put((x, y, z) => {
      let best = 1e9, top = 0;
      for (let i = 0; i < p.length - 1; i++) {
        const a = p[i], b = p[i + 1], ux = b.x - a.x, uz = b.z - a.z, t = mx(0, mn(1, ((x - a.x) * ux + (z - a.z) * uz) / (ux * ux + uz * uz))), d = hyp(x - a.x - ux * t, z - a.z - uz * t) - (a.w + (b.w - a.w) * t);
        if (d < best) { best = d; top = a.y + (b.y - a.y) * t; }
      }
      const a = (best - flare * mx(0, mn(deep, top - y))) / hyp(1, flare) + round, b = Math.abs(y - top + deep / 2) - deep / 2 + round;
      return hyp(mx(a, 0), mx(b, 0)) + mn(mx(a, b), 0) - round;
    }, lo, hi, o);
  }

  private buckets = new Map<number, Op[]>();
  /** Shapes that matter within 3 units of a 4-unit cell. */
  private bucket(x: number, y: number, z: number) {
    const a = Math.floor(x / 4), b = Math.floor(y / 4), c = Math.floor(z / 4), key = ((a + 512) * 1024 + b + 512) * 1024 + c + 512; let o = this.buckets.get(key);
    if (!o) this.buckets.set(key, o = this.near([a * 4, b * 4, c * 4], [a * 4 + 4, b * 4 + 4, c * 4 + 4], 3)); return o;
  }
  /** Signed distance to the surface. Exact near it; beyond 3 units away it just says 3. */
  dist(x: number, y: number, z: number, ops?: Op[]) {
    let d = 1e3; if (!ops) { ops = this.bucket(x, y, z); d = 3; }
    for (const o of ops) {
      const g = boxGap(o, x, y, z);
      if (o.carve) { if (g > mx(0, -d) + o.k) continue; d = -smin(-d, o.f(x, y, z), o.k); } else { if (g > d + o.k) continue; d = smin(d, o.f(x, y, z), o.k); }
    }
    return d;
  }
  /** Outward direction of the nearest surface. */
  normal(x: number, y: number, z: number, out: V3, ops?: Op[]) {
    const e = 0.03, a = this.dist(x + e, y - e, z - e, ops), b = this.dist(x - e, y - e, z + e, ops), c = this.dist(x - e, y + e, z - e, ops), d = this.dist(x + e, y + e, z + e, ops);
    const nx = a - b - c + d, ny = -a - b + c + d, nz = -a + b - c + d, l = hyp(nx, ny, nz) || 1; out[0] = nx / l; out[1] = ny / l; out[2] = nz / l; return out;
  }
  /** 0 on the outer enamel, 1 on a carved wall. */
  carved(x: number, y: number, z: number, ops = this.ops) { let v = 0; for (const o of ops) if (boxGap(o, x, y, z) < 0.5) { const d = o.f(x, y, z); if (o.carve) v = mx(v, 1 - Math.abs(d) / 0.5); else if (Math.abs(d) < 0.12) v *= Math.abs(d) / 0.12; } return v; }
  near(lo: V3, hi: V3, pad: number) { return this.ops.filter(o => [0, 1, 2].every(i => o.lo[i] - pad - o.k < hi[i] && o.hi[i] + pad + o.k > lo[i])); }
  bounds(): [V3, V3] { const lo: V3 = [1e9, 1e9, 1e9], hi: V3 = [-1e9, -1e9, -1e9]; for (const o of this.ops) if (!o.carve) for (let i = 0; i < 3; i++) { lo[i] = mn(lo[i], o.lo[i]); hi[i] = mx(hi[i], o.hi[i]); } return [lo, hi]; }

  /** Distance along a ray to the first surface, or `far`. */
  ray(x: number, y: number, z: number, dx: number, dy: number, dz: number, far: number, skin = 0.02) { let t = 0; for (let i = 0; i < 90 && t < far; i++) { const d = this.dist(x + dx * t, y + dy * t, z + dz * t); if (d < skin) return t; t += mx(0.03, d * 0.9); } return far; }
  /** Height of the ground below a point, or null. */
  floor(x: number, y: number, z: number, far = 60) { const t = this.ray(x, y, z, 0, -1, 0, far); return t >= far ? null : y - t; }
}
