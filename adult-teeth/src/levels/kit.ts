// Helpers the levels share: a trail that runs on from wherever it last stopped, and a tower to climb round.
import type { V3 } from '../field';
import type { Builder } from '../level';

const rad = (d: number) => d * Math.PI / 180;
export interface Stretch { /** A point on it: `t` from 0 to 1 along, `side` units to the right, `up` above. */ at: (t: number, side?: number, up?: number) => V3; yaw: (t: number) => number; len: number; }
export interface RoadOpts { w?: number; /** Half width at the far end. */ w2?: number; rise?: number; /** Degrees to bend right over its length. */ turn?: number; /** Plaque patches; the default covers it. */ dirt?: number; mints?: number; dist?: number; pitch?: number; }

/** Clear distance from edge to edge for each kind of test. */
const TESTS = { ledge: 2.4, wide: 13.5, far: 20, vast: 26.5 };
/** Lays ridges and gaps end to end, with plaque, mints and a camera heading to match. Heading 90 is east; turning right heads south. */
export class Trail {
  constructor(private b: Builder, public x: number, public y: number, public z: number, public yaw = 90, private bottom = -28, private flare = 0.12) {}
  private stretch(len: number, rise: number, turn: number): Stretch {
    const { x, y, z, yaw } = this, n = Math.max(1, Math.ceil(Math.abs(turn) / 6)), pts: [number, number, number][] = [[x, z, yaw]]; let a = x, c = z;
    for (let i = 0; i < n; i++) { const h = rad(yaw - turn * (i + 0.5) / n); a += Math.sin(h) * len / n; c += Math.cos(h) * len / n; pts.push([a, c, yaw - turn * (i + 1) / n]); }
    const head = (t: number) => rad(yaw - turn * t), at = (t: number, side = 0, up = 0): V3 => { const u = Math.max(0, Math.min(n - 1e-6, t * n)), i = Math.floor(u), k = t * n - i, p = pts[i], q = pts[i + 1], h = head(t); return [p[0] + (q[0] - p[0]) * k - Math.cos(h) * side, y + rise * t + up, p[1] + (q[1] - p[1]) * k + Math.sin(h) * side]; };
    this.x = a; this.z = c; this.y += rise; this.yaw -= turn; return { at, yaw: head, len };
  }
  /** Half width of the last road: its rounded end reaches that far into a gap. */ private end = 0; private landing = false;
  private frame(s: Stretch, wide: number, o: RoadOpts, turn: number) {
    const n = Math.max(1, Math.ceil(Math.abs(turn) / 25)); for (let i = 0; i < n; i++) { const a = s.at(i / n), b = s.at((i + 1) / n), m = s.at((i + 0.5) / n), h = s.yaw((i + 0.5) / n), q = wide + 2, lo = (k: number) => Math.min(a[k], b[k], m[k]) - q * Math.abs(k ? Math.sin(h) : Math.cos(h)), hi = (k: number) => Math.max(a[k], b[k], m[k]) + q * Math.abs(k ? Math.sin(h) : Math.cos(h)); this.b.guide(lo(0), hi(0), -99, 99, lo(2), hi(2), { look: 'dir', yaw: h, dist: o.dist ?? 10.5, pitch: o.pitch ?? 0.44 }); }
  }
  road(len: number, o: RoadOpts = {}): Stretch {
    const { w = 3.4, w2 = w, rise = 0, turn = 0 } = o; if (this.landing) { this.x += Math.sin(rad(this.yaw)) * w; this.z += Math.cos(rad(this.yaw)) * w; this.landing = false; } this.end = w2; const top = this.y + Math.max(0, rise), s = this.stretch(len, rise, turn), n = Math.max(1, Math.ceil(Math.abs(turn) / 9)), pts = [];
    for (let i = 0; i <= n; i++) { const q = s.at(i / n); pts.push({ x: q[0], y: q[1], z: q[2], w: w + (w2 - w) * i / n }); } this.b.f.road(pts, top - this.bottom, 0.6, this.flare); this.frame(s, Math.max(w, w2) + 1.5, o, turn);
    const d = o.dirt ?? Math.max(1, Math.round(len / 6)); for (let i = 0; i < d; i++) { const t = (i + 0.5) / d, half = w + (w2 - w) * t; this.b.plaque(...s.at(t, (i % 2 ? 1 : -1) * half * 0.22), Math.min(3, half * 0.78)); }
    const m = o.mints ?? Math.round(len / 3.6); for (let i = 0; i < m; i++) this.b.mint(...s.at((i + 0.7) / (m + 0.4), 0, 0.8)); return s;
  }
  gap(len: number, o: RoadOpts = {}): Stretch { const s = this.stretch(len, o.rise ?? 0, o.turn ?? 0); this.frame(s, o.w ?? 5, o, o.turn ?? 0); return s; }
  /** A gap that asks for a move: a ledge too high for one jump, a gap for two, a gap for the cape, or one for everything. */
  test(kind: 'ledge' | 'wide' | 'far' | 'vast', o: RoadOpts = {}) {
    const len = TESTS[kind] + this.end, rise = o.rise ?? (kind === 'ledge' ? 5.4 : 0); this.b.hint(this.x - Math.sin(rad(this.yaw)), this.y, this.z - Math.cos(rad(this.yaw)), 5.4, { ledge: 'high', wide: 'wide', far: 'far', vast: 'vast' }[kind]);
    this.landing = true; const g = this.gap(len, { ...o, rise, dist: o.dist ?? (kind === 'vast' ? 13 : 11.5) }); for (const t of kind === 'ledge' ? [0.5] : [0.25, 0.5, 0.75]) this.b.mint(...g.at(t, 0, kind === 'ledge' ? 3.4 - rise * t : 2 + Math.sin(t * Math.PI) * 2.4)); return g;
  }
  /** A pillar standing off to one side of a stretch. */
  pillar(p: V3, r: number, o: { dirt?: boolean } = {}) { this.b.f.drum(p[0], p[2], this.bottom, p[1], r + 0.9, r, 0.5); if (o.dirt !== false) this.b.plaque(...p, r * 0.85); return p; }
}

/** A run-up that ends at the edge of a level: a ledge to start from, then one test after another. Heading is in degrees, as for a trail. */
export function approach(b: Builder, to: V3, heading: number, steps: ('ledge' | 'wide' | 'far' | 'vast')[], o: { bottom?: number; w?: number; foes?: boolean } = {}) {
  const w = o.w ?? 3.6, len = 9 + steps.reduce((n, s) => n + TESTS[s] + w, 0) + (steps.length - 1) * (11 + w), up = steps.filter(s => s === 'ledge').length * 5.4, h = rad(heading);
  const t = new Trail(b, to[0] - Math.sin(h) * len, to[1] - up, to[2] - Math.cos(h) * len, heading, o.bottom ?? -26); b.f.drum(t.x, t.z, o.bottom ?? -26, t.y, w + 1.4, w + 0.8); const first = t.road(9, { w }); b.start(...first.at(0.15), h);
  steps.forEach((s, i) => { t.test(s, { dist: 12 }); if (i < steps.length - 1) { const r = t.road(11, { w }); b.cup(...r.at(0.3, w * 0.6)); if (o.foes !== false) b.foe(i % 2 ? 'bean' : 'gunk', r.at(0.7, -w * 0.5), i % 2 ? undefined : r.at(0.7, w * 0.5)); } });
}
/** A fang or peak to climb round. Angles are in degrees and climb to the right. */
export class Tower {
  constructor(private b: Builder, public ax: number, public az: number, /** Its radius at each height. */ public r: (y: number) => number) {}
  /** `out` units from the wall. */
  p(deg: number, y: number, out = 1.5): V3 { const a = rad(deg), q = this.r(y) + out; return [this.ax + Math.cos(a) * q, y, this.az - Math.sin(a) * q]; }
  /** Degrees that span some units along the wall at a height. */
  arc(units: number, y: number, out = 1.5) { return units / (this.r(y) + out) * 180 / Math.PI; }
  shelf(d0: number, d1: number, y0: number, y1 = y0, w = 1.9, o: { dirt?: boolean; mints?: boolean } = {}) {
    const n = Math.max(1, Math.ceil(Math.abs(d1 - d0) / 11)), pts = []; for (let i = 0; i <= n; i++) { const t = i / n, y = y0 + (y1 - y0) * t, q = this.p(d0 + (d1 - d0) * t, y, w * 0.75); pts.push({ x: q[0], y, z: q[2], w }); } this.b.f.road(pts, 1.5, 0.45, 0, { k: 0.8 });
    const len = Math.abs(rad(d1 - d0)) * (this.r((y0 + y1) / 2) + w * 0.85), at = (t: number, out = w * 0.85) => this.p(d0 + (d1 - d0) * t, y0 + (y1 - y0) * t, out), k = Math.max(1, Math.round(len / 3.6));
    if (o.dirt !== false) for (let i = 0; i < k; i++) this.b.plaque(...at((i + 0.5) / k), w); if (o.mints) for (let i = 0; i < k; i++) { const q = at((i + 0.5) / k); this.b.mint(q[0], q[1] + 0.8, q[2]); } return at;
  }
  wood(deg: number, y: number, out = 1.5, hx = 1.5, hz = 1, mint = true) { const q = this.p(deg, y, out); this.b.wood(...q, hx, hz, rad(deg)); if (mint) this.b.mint(q[0], y + 0.9, q[2]); return q; }
  crumble(deg: number, y: number, out = 1.9, mint = true) { const q = this.p(deg, y, out); this.b.crumble(...q, 1.1, 1.1, rad(deg)); if (mint) this.b.mint(q[0], y + 0.9, q[2]); return q; }
  ice(deg: number, y: number, out = 1.7, hx = 1.6, hz = 1.4) { const q = this.p(deg, y, out); this.b.ice(...q, hx, hz, rad(deg)); return q; }
  lift(d0: number, y0: number, d1: number, y1: number, period = 4, out = 1.9, h = 1.4) { this.b.mover(this.p(d0, y0, out), this.p(d1, y1, out), h, h, period, 0, rad(d0)); return this; }
}
/** The heading from a point towards the middle of the tooth, in degrees. */
export const inward = (p: V3) => Math.atan2(-p[0], -p[2]) * 180 / Math.PI;
export const ALL = [-150, 400] as const;
