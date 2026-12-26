// What a level is made of, and the builder the levels are written with.
// One unit is about Squirt's height. +Y is up.
import { Field, V3 } from './field';
import { Patch, ToothMesh, buildMesh } from './mesh';

export type Theme = 'incisor' | 'canine' | 'premolar' | 'molar';
/** Light, colour and music. Each theme has its own, and some teeth borrow another. */
export type Look = Theme | 'mint' | 'storm' | 'night' | 'gold';
export interface At { x: number; y: number; z: number; }
export interface Block { c: V3; h: V3; yaw: number; }
export interface Mover extends Block { to: V3; period: number; phase: number; /** Goes round `c` instead of back and forth: upright along (ux, uz), or flat. */ wheel?: { r: number; ux: number; uz: number; flat: boolean }; }
/** A liquorice bar turning about an upright post; negative periods turn the other way. */
export interface Sweeper extends At { len: number; arms: number; period: number; phase: number; }
/** Gobstoppers rolling down a path, `every` units apart. */
export interface Roller { pts: V3[]; at: number[]; len: number; r: number; speed: number; every: number; phase: number; }
/** A tooth from the other jaw that chomps down on a spot. */
export interface Hammer extends At { r: number; period: number; phase: number; }
/** Moving air. Sideways it pushes; upwards it lifts an open cape. */
export interface Wind { x0: number; x1: number; y0: number; y1: number; z0: number; z1: number; vx: number; vy: number; vz: number; }
export interface Zip { pts: V3[]; at: number[]; len: number; /** Box the line can be grabbed in. */ lo: V3; hi: V3; }
export interface Enemy extends At { kind: 'gunk' | 'crust' | 'bug' | 'sour' | 'bean'; bx: number; bz: number; period: number; phase: number; /** Ground height along the walk. */ path: number[]; }
export interface Pickup extends At { kind: 'mint' | 'coin' | 'heart' | 'life'; }
export interface Pool { x: number; y: number; z: number; hx: number; hz: number; /** Round pools use hx as radius. */ round: boolean; }
/** A boss on a round floor, stunned by running into a pillar and hurt by a splat from above. */
export type BossKind = 'roast' | 'gob' | 'crud' | 'drill';
export interface Boss extends At { kind: BossKind; r: number; hp: number; name: string; /** Gum the drill gets stuck in. */ pads: (At & { r: number })[]; }
export interface Hint extends At { r: number; text: string; }
/** How the camera frames a region: along a heading, circling an axis (from outside, or from within a pit), following the hero, or keeping the boss in view. */
export type Guide = { x0: number; x1: number; y0: number; y1: number; z0: number; z1: number } & ({ look: 'dir'; yaw: number } | { look: 'orbit' | 'inner'; ax: number; az: number } | { look: 'travel' | 'boss' }) & { dist?: number; pitch?: number };
export interface Level {
  id: string; name: string; tooth: string; theme: Theme; look: Look; blurb: string; par: number;
  field: Field; floorY: number; killY: number; mesh: ToothMesh;
  start: At & { yaw: number }; goal: At;
  zips: Zip[]; movers: Mover[]; crumbles: Block[]; plugs: Block[]; woods: Block[]; ices: Block[]; sweepers: Sweeper[]; rollers: Roller[]; hammers: Hammer[]; winds: Wind[]; bubbles: (At & { r: number })[]; brushes: (At & { power: number })[];
  spikes: (At & { r: number })[]; pools: Pool[]; flood: { from: number; to: number; speed: number; /** Height that sets it off, unless reaching a certain cup does. */ trigger: number; cup?: number } | null;
  enemies: Enemy[]; pickups: Pickup[]; checkpoints: At[]; cores: At[]; hints: Hint[]; guides: Guide[]; boss: Boss | null;
}
/** East is +X, north is -Z. */
export const EAST = Math.PI / 2, WEST = -Math.PI / 2, NORTH = Math.PI, SOUTH = 0;

export function moverPos(m: Mover, t: number): V3 {
  if (m.wheel) { const a = (t / m.period + m.phase) * Math.PI * 2, { r, ux, uz, flat } = m.wheel, c = Math.cos(a) * r, s = Math.sin(a) * r; return flat ? [m.c[0] + c, m.c[1], m.c[2] - s] : [m.c[0] + ux * c, m.c[1] + s, m.c[2] + uz * c]; }
  const k = 0.5 - 0.5 * Math.cos((t / m.period + m.phase) * Math.PI * 2); return [m.c[0] + (m.to[0] - m.c[0]) * k, m.c[1] + (m.to[1] - m.c[1]) * k, m.c[2] + (m.to[2] - m.c[2]) * k]; }
export const sweepAngle = (s: Sweeper, t: number, arm: number) => (t / s.period + s.phase + arm / s.arms) * Math.PI * 2;
/** How far down its path ball `i` is, or -1 while it waits at the top. */
export const rollerAt = (r: Roller, t: number, i: number) => { const n = rollerCount(r) * r.every, d = ((t * r.speed + (i + r.phase) * r.every) % n + n) % n; return d < r.len ? d : -1; };
export const rollerCount = (r: Roller) => Math.ceil(r.len / r.every);
/** Height of a chomping tooth above its spot, and whether it is about to drop. */
export function hammerAt(h: Hammer, t: number) { const u = ((t / h.period + h.phase) % 1 + 1) % 1, up = HAMMER_UP; return { y: u < 0.62 ? up : u < 0.74 ? up + (u - 0.62) * 3 : u < 0.79 ? up * (1 - ((u - 0.74) / 0.05) ** 2) : u < 0.86 ? 0 : up * ((u - 0.86) / 0.14), warn: u > 0.5 && u < 0.79 }; }
export const HAMMER_UP = 5.2;
export function zipAt(z: Pick<Zip, 'pts' | 'at'>, d: number): { p: V3; dir: V3 } {
  let i = 1; while (i < z.at.length - 1 && z.at[i] < d) i++; const a = z.pts[i - 1], b = z.pts[i], l = z.at[i] - z.at[i - 1], t = Math.max(0, Math.min(1, (d - z.at[i - 1]) / l));
  return { p: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t], dir: [(b[0] - a[0]) / l, (b[1] - a[1]) / l, (b[2] - a[2]) / l] };
}
/** Where a patrolling enemy stands. `fx, fz` is its heading. */
export function enemyPos(e: Enemy, t: number) {
  const u = ((t / e.period + e.phase) % 1 + 1) % 1, k = u < 0.5 ? u * 2 : 2 - u * 2, s = u < 0.5 ? 1 : -1, q = k * (e.path.length - 1), i = Math.min(e.path.length - 2, Math.floor(q)), dx = e.bx - e.x, dz = e.bz - e.z, l = Math.hypot(dx, dz) || 1;
  return { x: e.x + dx * k, z: e.z + dz * k, y: e.path[i] + (e.path[i + 1] - e.path[i]) * (q - i) + (e.kind === 'bug' ? Math.sin(t * 2.6 + e.phase * 9) * 0.22 : 0), fx: dx / l * s, fz: dz / l * s };
}

type Meta = Pick<Level, 'id' | 'name' | 'tooth' | 'theme' | 'blurb' | 'par'> & { look?: Look };
const measure = (pts: V3[]) => { const at = [0]; for (let i = 1; i < pts.length; i++) at.push(at[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2])); return at; };
export class Builder {
  f = new Field(); private patches: Patch[] = []; private s: At & { yaw: number } = { x: 0, y: 0, z: 0, yaw: 0 }; private g: At = { x: 0, y: 0, z: 0 };
  private l = { zips: [] as Zip[], movers: [] as Mover[], crumbles: [] as Block[], plugs: [] as Block[], woods: [] as Block[], ices: [] as Block[], sweepers: [] as Sweeper[], rollers: [] as Roller[], hammers: [] as Hammer[], winds: [] as Wind[], bubbles: [] as Level['bubbles'], brushes: [] as Level['brushes'], spikes: [] as Level['spikes'], pools: [] as Pool[], enemies: [] as Enemy[], pickups: [] as Pickup[], checkpoints: [] as At[], cores: [] as At[], hints: [] as Hint[], guides: [] as Guide[] };
  private flooded: Level['flood'] = null; private foeBoss: Boss | null = null;
  constructor(private floorY: number, private killY: number, /** Scales every patch of plaque. */ private filth = 1) {}

  /** Drops a point to the surface below it. Shapes must be placed first. */
  on(x: number, y: number, z: number): At { const h = this.f.floor(x, y + 1.2, z, 30); if (h === null) throw new Error(`nothing under ${x.toFixed(1)}, ${y.toFixed(1)}, ${z.toFixed(1)}`); return { x, y: h, z }; }
  start(x: number, y: number, z: number, yaw: number) { this.s = { ...this.on(x, y, z), yaw }; return this; }
  goal(x: number, y: number, z: number) { this.g = this.on(x, y, z); return this; }
  plaque(x: number, y: number, z: number, r: number) { this.patches.push({ ...this.on(x, y, z), r: r * this.filth }); return this; }
  mint(x: number, y: number, z: number) { this.l.pickups.push({ kind: 'mint', x, y, z }); return this; }
  /** Mints along a line, resting just above the ground unless `air` is set. */
  mints(a: V3, b: V3, n: number, air = false, arc = 0) { for (let i = 0; i < n; i++) { const t = n > 1 ? i / (n - 1) : 0, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, z = a[2] + (b[2] - a[2]) * t; this.mint(x, air ? y + Math.sin(t * Math.PI) * arc : this.on(x, y, z).y + 0.75, z); } return this; }
  coin(x: number, y: number, z: number, air = false) { this.l.pickups.push({ kind: 'coin', x, y: air ? y : this.on(x, y, z).y + 0.95, z }); return this; }
  heart(x: number, y: number, z: number) { this.l.pickups.push({ kind: 'heart', x, y: this.on(x, y, z).y + 0.8, z }); return this; }
  /** An extra life. */
  life(x: number, y: number, z: number, air = false) { this.l.pickups.push({ kind: 'life', x, y: air ? y : this.on(x, y, z).y + 0.85, z }); return this; }
  cup(x: number, y: number, z: number) { this.l.checkpoints.push(this.on(x, y, z)); return this; }
  core(x: number, y: number, z: number) { this.l.cores.push(this.on(x, y, z)); return this; }
  hint(x: number, y: number, z: number, r: number, text: string) { this.l.hints.push({ x, y, z, r, text }); return this; }
  /** An enemy walking between two points. `speed` is in units a second. */
  foe(kind: Enemy['kind'], a: V3, b: V3 = a, speed = 2.2, phase = 0) {
    const n = 25, path: number[] = []; for (let i = 0; i < n; i++) { const t = i / (n - 1), x = a[0] + (b[0] - a[0]) * t, z = a[2] + (b[2] - a[2]) * t, y = a[1] + (b[1] - a[1]) * t; path.push(kind === 'bug' ? y : this.on(x, y, z).y); }
    this.l.enemies.push({ kind, x: a[0], y: path[0], z: a[2], bx: b[0], bz: b[2], period: Math.max(1, Math.hypot(b[0] - a[0], b[2] - a[2]) * 2 / speed), phase, path }); return this;
  }
  bubble(x: number, y: number, z: number, r = 0.95) { this.l.bubbles.push({ x, y, z, r }); return this; }
  brush(x: number, y: number, z: number, power: number) { this.l.brushes.push({ ...this.on(x, y, z), power }); return this; }
  spike(x: number, y: number, z: number, r: number) { this.l.spikes.push({ ...this.on(x, y, z), r }); return this; }
  /** Biscuit that crumbles; `y` is its top. */
  crumble(x: number, y: number, z: number, hx = 1.1, hz = 1.1, yaw = 0) { this.l.crumbles.push({ c: [x, y - 0.2, z], h: [hx, 0.2, hz], yaw }); return this; }
  /** Cotton roll; `y` is its top. */
  mover(a: V3, b: V3, hx: number, hz: number, period: number, phase = 0, yaw = 0) { this.l.movers.push({ c: [a[0], a[1] - 0.45, a[2]], to: [b[0], b[1] - 0.45, b[2]], h: [hx, 0.45, hz], period, phase, yaw }); return this; }
  /** Mints strung just under the last floss line, where its rider passes. */
  zipMints(n: number) { const z = this.l.zips[this.l.zips.length - 1]; for (let i = 0; i < n; i++) { const { p } = zipAt(z, z.len * (0.12 + 0.76 * i / Math.max(1, n - 1))); this.mint(p[0], p[1] - 0.75, p[2]); } return this; }
  /** `n` cotton rolls on a wheel about `c`. `yaw` is the way the wheel faces along; flat ones turn like a carousel. */
  wheel(c: V3, r: number, n: number, hx: number, hz: number, period: number, yaw = Math.PI / 2, flat = false) { for (let i = 0; i < n; i++) this.l.movers.push({ c: [c[0], c[1] - 0.45, c[2]], to: c, h: [hx, 0.45, hz], period, phase: i / n, yaw, wheel: { r, ux: Math.sin(yaw), uz: Math.cos(yaw), flat } }); return this; }
  /** Mint ice, slippery; `y` is its top. */
  ice(x: number, y: number, z: number, hx: number, hz: number, yaw = 0) { this.l.ices.push({ c: [x, y - 0.25, z], h: [hx, 0.25, hz], yaw }); return this; }
  sweeper(x: number, y: number, z: number, len: number, arms: number, period: number, phase = 0) { this.l.sweepers.push({ ...this.on(x, y, z), len, arms, period, phase }); return this; }
  /** Gobstoppers rolling along the ground from the first point to the last. */
  roller(ctrl: V3[], r: number, speed: number, every: number, phase = 0) { const pts: V3[] = []; for (let i = 0; i < ctrl.length - 1; i++) { const a = ctrl[i], b = ctrl[i + 1], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[2] - a[2]) / 1.2)); for (let j = i ? 1 : 0; j <= n; j++) { const t = j / n, x = a[0] + (b[0] - a[0]) * t, z = a[2] + (b[2] - a[2]) * t, y = a[1] + (b[1] - a[1]) * t, h = this.f.floor(x, y + 1.2, z, 4); pts.push([x, h ?? y, z]); } } const at = measure(pts); this.l.rollers.push({ pts, at, len: at[at.length - 1], r, speed, every, phase }); return this; }
  hammer(x: number, y: number, z: number, r: number, period: number, phase = 0) { this.l.hammers.push({ ...this.on(x, y, z), r, period, phase }); return this; }
  /** Air rising from `y0` to `y1` in a square column. */
  updraft(x: number, z: number, h: number, y0: number, y1: number, speed = 7) { this.l.winds.push({ x0: x - h, x1: x + h, y0, y1, z0: z - h, z1: z + h, vx: 0, vy: speed, vz: 0 }); return this; }
  gust(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, vx: number, vz: number) { this.l.winds.push({ x0, x1, y0, y1, z0, z1, vx, vy: 0, vz }); return this; }
  /** Rock-hard tartar that only a splat breaks; `y` is its top. */
  plug(x: number, y: number, z: number, hx: number, hz: number, hy = 0.6) { this.l.plugs.push({ c: [x, y - hy, z], h: [hx, hy, hz], yaw: 0 }); return this; }
  /** A wooden toothpick plank; `y` is its top. */
  wood(x: number, y: number, z: number, hx: number, hz: number, yaw = 0) { this.l.woods.push({ c: [x, y - 0.18, z], h: [hx, 0.18, hz], yaw }); return this; }
  pool(x: number, y: number, z: number, hx: number, hz = hx, round = false) { this.l.pools.push({ x, y, z, hx, hz, round }); return this; }
  flood(from: number, to: number, speed: number, trigger: number, cup?: number) { this.flooded = { from, to, speed, trigger, cup }; return this; }
  zip(...ctrl: V3[]) {
    const pts: V3[] = [], n = ctrl.length; if (n === 2) pts.push(...ctrl);
    else for (let i = 0; i < n - 1; i++) { const p = [ctrl[Math.max(0, i - 1)], ctrl[i], ctrl[i + 1], ctrl[Math.min(n - 1, i + 2)]]; for (let j = i ? 1 : 0; j <= 10; j++) { const t = j / 10; pts.push([0, 1, 2].map(a => 0.5 * (2 * p[1][a] + (p[2][a] - p[0][a]) * t + (2 * p[0][a] - 5 * p[1][a] + 4 * p[2][a] - p[3][a]) * t * t + (3 * p[1][a] - p[0][a] - 3 * p[2][a] + p[3][a]) * t ** 3)) as V3); } }
    const at = measure(pts), edge = (f: (...v: number[]) => number, by: number) => [0, 1, 2].map(a => f(...pts.map(p => p[a])) + by) as V3; this.l.zips.push({ pts, at, len: at[at.length - 1], lo: edge(Math.min, -1), hi: edge(Math.max, 1) }); return this;
  }
  guide(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, g: { look: 'dir'; yaw: number; dist?: number; pitch?: number } | { look: 'orbit' | 'inner'; ax: number; az: number; dist?: number; pitch?: number } | { look: 'travel' | 'boss'; dist?: number; pitch?: number }) { this.l.guides.push({ x0, x1, y0, y1, z0, z1, ...g }); return this; }

  boss(x: number, y: number, z: number, r: number, hp: number, name: string, kind: BossKind = 'roast', pads: [number, number, number, number][] = []) { this.foeBoss = { ...this.on(x, y, z), kind, r, hp, name, pads: pads.map(([a, h, c, q]) => ({ ...this.on(a, h, c), r: q })) }; return this; }

  build(m: Meta): Level { return { ...m, look: m.look ?? m.theme, field: this.f, floorY: this.floorY, killY: this.killY, start: this.s, goal: this.g, flood: this.flooded, boss: this.foeBoss, ...this.l, mesh: buildMesh(this.f, this.floorY, this.patches) }; }
}
