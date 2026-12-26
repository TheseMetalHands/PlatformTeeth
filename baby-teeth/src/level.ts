// Level data and the builder used to author levels in code.
// Positions passed to the builder are in tiles; everything stored is in pixels.

export const T = 48;

export const EMPTY = 0, SOLID = 1, ONEWAY = 2, TARTAR = 3, SPIKE = 4, ACID = 5, /** Chewing gum, which only paste dissolves. */ GUM = 6, /** Hard tartar, which only a mega splat cracks. */ ROCK = 7;
/** Plugs block the way until the right move clears them, a whole joined patch at a time. */
export const isPlug = (t: number) => t === TARTAR || t === GUM || t === ROCK;
// Slopes: gentle ones span two tiles, steep ones span one.
export const UP_LO = 10, UP_HI = 11, DN_HI = 12, DN_LO = 13, UP_45 = 14, DN_45 = 15;

/** Marks slippery ice-lolly frost in `coat`. */
export const FROST = 255;

export const isSlope = (t: number) => t >= 10;

/** Height of a slope's surface above the tile's floor, for fx in 0..1 across the tile. */
export function slopeHeight(t: number, fx: number): number {
  switch (t) {
    case UP_LO: return fx * T * 0.5;
    case UP_HI: return T * 0.5 + fx * T * 0.5;
    case DN_HI: return T - fx * T * 0.5;
    case DN_LO: return T * 0.5 - fx * T * 0.5;
    case UP_45: return fx * T;
    case DN_45: return T - fx * T;
  }
  return 0;
}

export type EnemyKind = 'gunk' | 'bug' | 'crust' | 'sour';
export interface Enemy {
  kind: EnemyKind; x: number; y: number;
  /** Patrol range for walkers, sway for flyers. */
  x2: number; ay: number; period: number; phase: number; dir: number;
  /** Shot flight time for sours, measured against the terrain at load. */
  shotLife: number;
}
export interface Mover { x: number; y: number; x2: number; y2: number; w: number; period: number; phase: number; }
export interface Crumble { x: number; y: number; w: number; }
export interface Bubble { x: number; y: number; r: number; }
export interface Brush { x: number; y: number; w: number; power: number; }
export interface Zip { x1: number; y1: number; x2: number; y2: number; }
export interface Rope { x: number; y: number; len: number; amp: number; period: number; phase: number; }
export interface Pickup { kind: 'mint' | 'coin' | 'heart' | 'life' | 'crown'; x: number; y: number; }
export interface Core { x: number; y: number; }
export interface Checkpoint { x: number; y: number; }
export interface Hint { x: number; y: number; w: number; text: string; }
/** Air on the move: a yawn blowing sideways (fx) or a fizzy fountain pushing up (fy). `on` is the share of each period it blows. */
export interface Gust { x: number; y: number; w: number; h: number; fx: number; fy: number; period: number; on: number; phase: number; }
/** A run of sticky toffee on the enamel. One splat scrubs the whole patch off. */
export interface Toffee { x: number; y: number; w: number; }
/** A giant gobstopper that rolls after the hero. `ys` is the height it rolls at, per column. */
export interface Chase { trigger: number; start: number; stop: number; speed: number; r: number; ys: Float32Array; }
export interface Boss { kind: 'queen' | 'king' | 'bull' | 'chill' | 'gobbler'; x: number; x2: number; y: number; hp: number; }
export interface Soda { triggerY: number; startY: number; stopY: number; speed: number; }

export type Theme = 'incisor' | 'canine' | 'molar';
export type Mood = 'peach' | 'violet' | 'amber' | 'mint' | 'candy' | 'night' | 'frost' | 'ember';
export type Tune = Theme | 'rush' | 'night';
export interface Meta {
  id: string; name: string; tooth: string; theme: Theme; blurb: string; par: number;
  /** Which of the 20 map teeth it sits on: ten upper, then ten lower, left to right. */
  spot: number; mood?: Mood; tune?: Tune; dark?: boolean;
  /** Ledges the test bot visits in order, for open climbs where its search needs a nudge. */
  route?: [number, number][];
  /** The same, on the way to a given cavity. */
  way?: Record<number, [number, number][]>;
}

export interface Level extends Meta {
  w: number; h: number; tiles: Uint8Array;
  start: { x: number; y: number }; goal: { x: number; y: number };
  enemies: Enemy[]; movers: Mover[]; crumbles: Crumble[]; bubbles: Bubble[]; brushes: Brush[];
  zips: Zip[]; ropes: Rope[]; pickups: Pickup[]; cores: Core[]; checkpoints: Checkpoint[]; hints: Hint[];
  soda: Soda | null; gusts: Gust[]; toffees: Toffee[]; chase: Chase | null; boss: Boss | null;
  /** What coats each surface tile: a toffee patch number from 1, or FROST. */
  coat: Uint8Array;
  /** Tartar group per tile, so a splat clears a whole lump at once. 0 means none. */
  breakGroup: Uint8Array; breakCount: number; /** The move the gold crown needs, or 0 if there is no crown. */ crownMove: number; gates: Gate[]; /** 0 on the first tooth, 1 on the last: how fast everything runs. */ heat: number;
  /** Surface tiles that start grimy, indexed like `tiles`. */
  polishable: Uint8Array; polishTotal: number;
}

type Spot = { x?: number; x1?: number; x2?: number; y?: number; y1?: number; y2?: number };
/** Walking from x1,y1 to x2,y2 takes `move`, a bit from the sim. */
export interface Gate { x1: number; y1: number; x2: number; y2: number; move: number; /** A foothold on the way across. */ via?: { x: number; y: number }; }
export class LevelBuilder {
  tiles: Uint8Array;
  enemies: Enemy[] = []; movers: Mover[] = []; crumbles: Crumble[] = []; bubbles: Bubble[] = [];
  brushes: Brush[] = []; zips: Zip[] = []; ropes: Rope[] = []; pickups: Pickup[] = [];
  cores: Core[] = []; checkpoints: Checkpoint[] = []; hints: Hint[] = [];
  soda: Soda | null = null; gusts: Gust[] = []; toffees: Toffee[] = []; boss: Boss | null = null;
  private frost: [number, number, number][] = []; private rolling: Omit<Chase, 'ys'> | null = null;
  private crownMove = 0;
  start = { x: 0, y: 0 }; goal = { x: 0, y: 0 };

  constructor(public w: number, public h: number) { this.tiles = new Uint8Array(w * h); }

  set(x: number, y: number, t: number) {
    if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.tiles[y * this.w + x] = t;
  }
  fill(x: number, y: number, w: number, h: number, t = SOLID) {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) this.set(i, j, t);
    return this;
  }
  clear(x: number, y: number, w: number, h: number) { return this.fill(x, y, w, h, EMPTY); }
  ledge(x: number, y: number, w: number) { return this.fill(x, y, w, 1, ONEWAY); }
  tartar(x: number, y: number, w: number, h: number) { return this.fill(x, y, w, h, TARTAR); }
  /** Places where the way on needs a move, for the tests: from one spot of ground to another. */
  gates: Gate[] = [];
  /** Makes room for `n` more columns at x, stretching whatever ground and tunnels are there. Everything beyond moves along. */
  insertX(at: number, n: number) {
    this.moved.push({ x: at, n });
    const old = this.tiles, w = this.w; this.w += n; this.tiles = new Uint8Array(this.w * this.h);
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) { let t = old[y * w + (x < at ? x : x < at + n ? at - 1 : x - n)]; if (x >= at && x < at + n && t !== SOLID) t = EMPTY; this.tiles[y * this.w + x] = t; }
    const f = (v: number) => (v >= at * T ? v + n * T : v), g = (v: number) => (v >= at ? v + n : v); this.shift(q => { for (const k of ['x', 'x1', 'x2'] as const) if (typeof q[k] === 'number') q[k] = f(q[k]!); });
    for (const q of this.toffees) q.x = g(q.x); for (const q of this.frost) q[0] = g(q[0]); if (this.rolling) for (const k of ['trigger', 'start', 'stop'] as const) this.rolling[k] = f(this.rolling[k]);
  }
  /** The same for rows. Only the outer walls run through the new rows. */
  insertY(at: number, n: number) {
    for (const q of this.stops) if (q[1] > at) q[1] += n;
    this.moved.push({ y: at, n });
    const old = this.tiles, w = this.w; this.h += n; this.tiles = new Uint8Array(w * this.h); let l = 0, r = 0; while (l < w && old[(at - 1) * w + l] === SOLID) l++; while (r < w && old[(at - 1) * w + w - 1 - r] === SOLID) r++;
    for (let y = 0; y < this.h; y++) for (let x = 0; x < w; x++) this.tiles[y * w + x] = y < at ? old[y * w + x] : y < at + n ? +(x < l || x >= w - r) : old[(y - n) * w + x];
    const f = (v: number) => (v > at * T ? v + n * T : v); this.shift(q => { for (const k of ['y', 'y1', 'y2'] as const) if (typeof q[k] === 'number') q[k] = f(q[k]!); });
    for (const q of this.toffees) q.y += q.y > at ? n : 0; for (const q of this.frost) q[1] += q[1] > at ? n : 0; if (this.soda) for (const k of ['triggerY', 'startY', 'stopY'] as const) this.soda[k] = f(this.soda[k]);
  }
  /** Extra seconds for the target time, and the moves made so far, so that a bot's route can follow. */
  extra = 0; /** Footholds in rooms added to a tower. */ stops: [number, number][] = []; private moved: { x?: number; y?: number; n: number }[] = [];
  private shift(f: (q: Spot) => void) {
    for (const list of [this.enemies, this.movers, this.crumbles, this.bubbles, this.brushes, this.zips, this.ropes, this.pickups, this.cores, this.checkpoints, this.hints, this.gusts, this.gates, this.gates.flatMap(q => q.via ?? []), [this.start, this.goal], this.boss ? [this.boss] : []]) for (const q of list) f(q as Spot);
  }
  gum(x: number, y: number, w: number, h: number) { return this.fill(x, y, w, h, GUM); }
  rock(x: number, y: number, w: number, h: number) { return this.fill(x, y, w, h, ROCK); }
  spikes(x: number, y: number, w: number) { return this.fill(x, y, w, 1, SPIKE); }
  acid(x: number, y: number, w: number, h: number) { return this.fill(x, y, w, h, ACID); }

  /** Lays ground left to right from a cursor, filling `depth` rows below the surface. */
  path(x: number, y: number, depth = 99) { return new GroundPath(this, x, y, depth); }

  startAt(x: number, y: number) { this.start = { x: x * T, y: y * T }; }
  goalAt(x: number, y: number) { this.goal = { x: x * T, y: y * T }; }
  hint(x: number, y: number, w: number, text: string) { this.hints.push({ x: x * T, y: y * T, w: w * T, text }); }
  checkpoint(x: number, y: number) { this.checkpoints.push({ x: x * T, y: y * T }); }
  core(x: number, y: number) { this.cores.push({ x: x * T, y: y * T }); }
  mover(x: number, y: number, x2: number, y2: number, w = 3, period = 4, phase = 0) {
    this.movers.push({ x: x * T, y: y * T, x2: x2 * T, y2: y2 * T, w: w * T, period, phase });
  }
  crumble(x: number, y: number, w = 2) { this.crumbles.push({ x: x * T, y: y * T, w: w * T }); }
  bubble(x: number, y: number) { this.bubbles.push({ x: x * T, y: y * T, r: 32 }); }
  brush(x: number, y: number, w = 2, power = 1250) { this.brushes.push({ x: x * T, y: y * T, w: w * T, power }); }
  zip(x1: number, y1: number, x2: number, y2: number) { this.zips.push({ x1: x1 * T, y1: y1 * T, x2: x2 * T, y2: y2 * T }); }
  rope(x: number, y: number, len: number, amp = 0.8, period = 2.8, phase = 0) {
    this.ropes.push({ x: x * T, y: y * T, len: len * T, amp, period, phase });
  }
  /** Mints along the arc the last rope swings through, right where the hero hangs. */
  swing(n = 4) {
    const r = this.ropes[this.ropes.length - 1];
    for (let i = 0; i < n; i++) { const a = r.amp * 0.6 * (i / (n - 1) * 2 - 1); this.mint((r.x + Math.sin(a) * r.len) / T, (r.y + Math.cos(a) * r.len + 5) / T); }
  }
  /** Fizzy fountain: `h` tiles tall, rising from y. */
  fountain(x: number, y: number, w: number, h: number, period = 3, on = 1, phase = 0) { this.gusts.push({ x: x * T, y: (y - h) * T, w: w * T, h: h * T, fx: 0, fy: -560, period, on, phase }); }
  /** A yawn blowing through a region: positive to the right. */
  wind(x: number, y: number, w: number, h: number, force: number, period = 4, on = 0.5, phase = 0) { this.gusts.push({ x: x * T, y: y * T, w: w * T, h: h * T, fx: force, fy: 0, period, on, phase }); }
  toffee(x: number, y: number, w: number) { this.toffees.push({ x, y, w }); }
  ice(x: number, y: number, w: number) { this.frost.push([x, y, w]); }
  gobstopper(trigger: number, start: number, stop: number, speed: number, r = 2.4) { this.rolling = { trigger: trigger * T, start: start * T, stop: stop * T, speed, r: r * T }; }
  bossAt(kind: Boss['kind'], x: number, x2: number, y: number, hp = 3) { this.boss = { kind, x: x * T, x2: x2 * T, y: y * T, hp }; }
  gunk(x: number, y: number, x2: number, period = 0) {
    this.enemy('gunk', x, y, x2, 0, period || Math.max(2, Math.abs(x2 - x) * T * 2 / 80));
  }
  crust(x: number, y: number, x2: number) { this.enemy('crust', x, y, x2, 0, Math.max(2, Math.abs(x2 - x) * T * 2 / 55)); }
  bug(x: number, y: number, x2 = x, ay = 0.6, period = 3.4) { this.enemy('bug', x, y, x2, ay, period); }
  sour(x: number, y: number, dir: number, period = 2.2) { this.enemy('sour', x, y, x, 0, period, dir); }
  private enemy(kind: EnemyKind, x: number, y: number, x2: number, ay: number, period: number, dir = 1) {
    this.enemies.push({ kind, x: x * T, y: y * T, x2: x2 * T, ay: ay * T, period, phase: (this.enemies.length * 0.37) % 1, dir, shotLife: 3 });
  }

  mint(x: number, y: number) { this.pickups.push({ kind: 'mint', x: x * T, y: y * T }); }
  mints(x: number, y: number, n: number, dx = 1, dy = 0) { for (let i = 0; i < n; i++) this.mint(x + i * dx, y + i * dy); }
  /** An arc of mints that traces a jump. */
  arc(x: number, y: number, w: number, h: number, n = 5) {
    for (let i = 0; i < n; i++) { const k = i / (n - 1); this.mint(x + w * k, y - h * 4 * k * (1 - k)); }
  }
  coin(x: number, y: number) { this.pickups.push({ kind: 'coin', x: x * T, y: y * T }); }
  /** An extra life. Each can be found once per game, and most need a move learned later. */
  life(x: number, y: number) { this.pickups.push({ kind: 'life', x: x * T, y: y * T }); }
  /** The gold crown: one per level, out of reach until `move` has been learned. */
  crown(x: number, y: number, move: number) { this.crownMove = move; this.pickups.push({ kind: 'crown', x: x * T, y: y * T }); }
  heart(x: number, y: number) { this.pickups.push({ kind: 'heart', x: x * T, y: y * T }); }

  build(meta: Meta): Level {
    const along = (stops?: [number, number][]) => stops?.map(([x, y]): [number, number] => { for (const m of this.moved) { if (m.x !== undefined && x >= m.x) x += m.n; if (m.y !== undefined && y > m.y) y += m.n; } return [x, y]; });
    meta = { ...meta, par: meta.par + this.extra, route: along(meta.route)?.concat(this.stops).sort((a, b) => b[1] - a[1]), way: meta.way && Object.fromEntries(Object.entries(meta.way).map(([k, v]) => [k, along(v)!])) };
    const { w, h, tiles } = this;
    const at = (x: number, y: number) => (x < 0 || x >= w || y >= h ? SOLID : y < 0 ? EMPTY : tiles[y * w + x]);
    const breakGroup = new Uint8Array(w * h);
    let breakCount = 0;
    for (let i = 0; i < tiles.length; i++) {
      if (!isPlug(tiles[i]) || breakGroup[i]) continue;
      const id = ++breakCount, stack = [i], kind = tiles[i];
      while (stack.length) {
        const k = stack.pop()!;
        if (tiles[k] !== kind || breakGroup[k]) continue;
        breakGroup[k] = id;
        const x = k % w;
        if (x > 0) stack.push(k - 1);
        if (x < w - 1) stack.push(k + 1);
        if (k >= w) stack.push(k - w);
        if (k + w < tiles.length) stack.push(k + w);
      }
    }
    const polishable = new Uint8Array(w * h);
    // The floor under a buried crown is out of reach on a first visit, so it doesn't count.
    const buried = (x: number, y: number) => this.pickups.some(q => q.kind === 'crown' && this.tiles[Math.floor(q.y / T - 3) * w + x] === ROCK && Math.abs(x + 0.5 - q.x / T) < 2 && y > q.y / T && y < q.y / T + 2);
    let polishTotal = 0;
    for (let y = 1; y < h; y++) for (let x = 0; x < w; x++) {
      const t = at(x, y), above = at(x, y - 1);
      if ((isSlope(t) || t === SOLID) && above === EMPTY && !buried(x, y)) { polishable[y * w + x] = 1; polishTotal++; }
    }
    // Coats sit on whichever tile is the surface in each column.
    const coat = new Uint8Array(w * h);
    const lay = (x: number, y: number, n: number, id: number) => { for (let i = x; i < x + n; i++) for (const j of [y - 1, y, y + 1, y - 2, y + 2, y + 3, y + 4]) if (polishable[j * w + i]) { coat[j * w + i] = id; break; } };
    for (const [x, y, n] of this.frost) lay(x, y, n, FROST);
    this.toffees.forEach((q, i) => lay(q.x, q.y, q.w, i + 1));
    let chase: Chase | null = null;
    if (this.rolling) {
      const top = Array.from({ length: w }, (_, x) => { for (let y = 1; y < h; y++) if (at(x, y) === SOLID || isSlope(at(x, y))) return y; return h; }), ys = new Float32Array(w);
      for (let x = 0; x < w; x++) { let y = h; for (let i = Math.max(0, x - 2); i <= Math.min(w - 1, x + 2); i++) y = Math.min(y, top[i]); ys[x] = y < h ? y : x ? ys[x - 1] / T : 0; ys[x] *= T; }
      chase = { ...this.rolling, ys };
    }
    for (const e of this.enemies) if (e.kind === 'sour') {
      let k = 0.15;
      for (; k < 3; k += 1 / 60) {
        const p = shotPos(e, k), t = at(Math.floor(p.x / T), Math.floor(p.y / T));
        if (t === SOLID || isSlope(t) || isPlug(t)) break;
      }
      e.shotLife = k;
    }
    const { enemies, movers, crumbles, bubbles, brushes, zips, ropes, pickups, cores, checkpoints, hints, soda, start, goal, gusts, boss } = this, toffees = this.toffees.map(q => ({ x: q.x * T, y: q.y * T, w: q.w * T }));
    return { ...meta, w, h, tiles, start, goal, enemies, movers, crumbles, bubbles, brushes, zips, ropes, pickups, cores,
      checkpoints, hints, soda, gusts, toffees, chase, boss, coat, breakGroup, breakCount, polishable, polishTotal, crownMove: this.crownMove, gates: this.gates, heat: 0 };
  }
}

export class GroundPath {
  constructor(private b: LevelBuilder, public x: number, public y: number, private depth: number) {}
  private col(top: number) {
    this.b.fill(this.x, top, 1, Math.min(this.depth, this.b.h - top));
    this.x++;
  }
  flat(n: number) { for (let i = 0; i < n; i++) this.col(this.y); return this; }
  /** Gentle rise of n tiles over 2n columns. */
  /** Flat ground under a patch of toffee. Keep patches to 7 or fewer. */
  toffee(n: number) { this.b.toffee(this.x, this.y, n); return this.flat(n); }
  up(n = 1) {
    for (let i = 0; i < n; i++) {
      this.b.set(this.x, this.y - 1, UP_LO); this.col(this.y);
      this.b.set(this.x, this.y - 1, UP_HI); this.col(this.y);
      this.y--;
    }
    return this;
  }
  down(n = 1) {
    for (let i = 0; i < n; i++) {
      this.b.set(this.x, this.y, DN_HI); this.col(this.y + 1);
      this.b.set(this.x, this.y, DN_LO); this.col(this.y + 1);
      this.y++;
    }
    return this;
  }
  steepUp(n = 1) { for (let i = 0; i < n; i++) { this.b.set(this.x, this.y - 1, UP_45); this.col(this.y); this.y--; } return this; }
  steepDown(n = 1) { for (let i = 0; i < n; i++) { this.b.set(this.x, this.y, DN_45); this.col(this.y + 1); this.y++; } return this; }
  gap(n: number) { this.x += n; return this; }
  step(dy: number) { this.y += dy; return this; }
}

// Everything below moves as a pure function of time, so the game and the level solver agree exactly.

export function moverPos(m: Mover, t: number) {
  const k = 0.5 - 0.5 * Math.cos((t / m.period + m.phase) * Math.PI * 2);
  return { x: m.x + (m.x2 - m.x) * k, y: m.y + (m.y2 - m.y) * k };
}
export function ropeAngle(r: Rope, t: number) { return r.amp * Math.sin((t / r.period + r.phase) * Math.PI * 2); }
export function ropeEnd(r: Rope, t: number) {
  const a = ropeAngle(r, t);
  return { x: r.x + Math.sin(a) * r.len, y: r.y + Math.cos(a) * r.len };
}
export function enemyPos(e: Enemy, t: number): { x: number; y: number; dir: number } {
  const k = (t / e.period + e.phase) % 1;
  if (e.kind === 'bug') {
    const a = k * Math.PI * 2;
    return { x: e.x + (e.x2 - e.x) * (0.5 - 0.5 * Math.cos(a)), y: e.y + Math.sin(a * 2) * e.ay, dir: Math.sin(a) * (e.x2 - e.x) >= 0 ? 1 : -1 };
  }
  if (e.kind === 'sour') return { x: e.x, y: e.y, dir: e.dir };
  const tri = k < 0.5 ? k * 2 : 2 - k * 2;
  return { x: e.x + (e.x2 - e.x) * tri, y: e.y, dir: (k < 0.5 ? 1 : -1) * Math.sign(e.x2 - e.x || 1) };
}
export function shotPos(e: Enemy, age: number) {
  return { x: e.x + e.dir * (22 + 250 * age), y: e.y - 34 - 300 * age + 0.5 * 760 * age * age };
}
/** The live shot of a sour, if any. */
export function sourShot(e: Enemy, t: number) {
  const age = ((t / e.period + e.phase) % 1) * e.period;
  return age < e.shotLife ? shotPos(e, age) : null;
}

/** How hard a gust is blowing, 0 to 1, easing in and out. */
export function gustPower(g: Gust, t: number) {
  if (g.on >= 1) return 1;
  const k = (t / g.period + g.phase) % 1, edge = 0.25 / g.period;
  return Math.max(0, Math.min(1, k / edge, (g.on - k) / edge));
}
/** Centre of the gobstopper when it has rolled to x. */
export function chaseY(c: Chase, x: number) {
  const f = Math.max(0, Math.min(c.ys.length - 1.001, x / T - 0.5)), i = Math.floor(f), k = f - i;
  return c.ys[i] + (c.ys[i + 1] - c.ys[i]) * k * k * (3 - 2 * k) - c.r;
}

// The Toffee Bull paws the ground, charges into the far wall and sees stars. The Big Chill hangs over the hero, drops and
// gets its stick jammed. The Gumball Gobbler spits gumballs, then opens wide and breathes in.
export const BULL = { wind: 1, run: 1, dizzy: 2.3, cycle: 5 }, CHILL = { hover: 1.7, shake: 0.4, drop: 0.24, dizzy: 2.1, cycle: 5.1 }, GOB = { balls: [0.7, 1.35, 2], open: 3.3, dizzy: 2.4, hop: 0.8, cycle: 6.6 };
/** Half-width and height of the bosses that stand on their own feet, and the part of a round in which they can be hit. */
export const BODY: Partial<Record<Boss['kind'], { w: number; h: number; from: number; to: number; cycle: number }>> = {
  bull: { w: 60, h: 86, from: BULL.wind + BULL.run, to: BULL.wind + BULL.run + BULL.dizzy, cycle: BULL.cycle },
  chill: { w: 48, h: 126, from: CHILL.hover + CHILL.shake + CHILL.drop, to: CHILL.hover + CHILL.shake + CHILL.drop + CHILL.dizzy, cycle: CHILL.cycle },
  gobbler: { w: 50, h: 128, from: GOB.open, to: GOB.open + GOB.dizzy, cycle: GOB.cycle },
};
export const KING_WIND = 0.8, KING_HOP = 0.75, KING_DIZZY = 2, KING_CYCLE = 4, QUEEN_CYCLE = 5.4, QUEEN_DROPS = [0.9, 1.8, 3.6, 4.5];
const STOPS = [0.5, 0.14, 0.84, 0.4, 0.72, 0.12, 0.55, 0.88, 0.25];
/** Where the boss is, `t` seconds into its `n`th round. `wave` is how far King Tartar's shockwaves have run, or -1. `bx` is the spot the Big Chill is aiming at. */
export function bossPos(b: Boss, n: number, t: number, bx = (b.x + b.x2) / 2) {
  const span = b.x2 - b.x, body = BODY[b.kind], dizzy = !!body && t >= body.from && t < body.to, ease = (v: number) => { const k = Math.max(0, Math.min(1, v)); return k * k * (3 - 2 * k); };
  if (b.kind === 'bull') {
    const side = n % 2 ? 1 : -1, far = span / 2 - 62, k = Math.max(0, Math.min(1, (t - BULL.wind) / BULL.run)), back = t < BULL.wind ? Math.sin(t / BULL.wind * Math.PI) * 10 : 0;
    return { x: (b.x + b.x2) / 2 - side * (far + back - 2 * far * k ** 1.5), y: b.y, dizzy, air: k > 0 && k < 1, wave: -1, dir: side * (t > BULL.cycle - 0.4 ? -1 : 1) };
  }
  if (b.kind === 'chill') {
    const top = b.y - T * 4.7, at = CHILL.hover + CHILL.shake, down = Math.max(0, Math.min(1, (t - at) / CHILL.drop)), up = ease((t - at - CHILL.drop - CHILL.dizzy) / (CHILL.cycle - at - CHILL.drop - CHILL.dizzy));
    return { x: bx, y: top + (b.y - top) * (down * down - up), dizzy, air: !dizzy, wave: -1, dir: 0 };
  }
  if (b.kind === 'gobbler') {
    const side = n % 2 ? -1 : 1, k = ease((t - GOB.cycle + GOB.hop) / GOB.hop), far = span / 2 - 58;
    return { x: (b.x + b.x2) / 2 + side * far * (1 - 2 * k), y: b.y - T * 4 * 4 * k * (1 - k), dizzy, air: k > 0 && k < 1, wave: -1, dir: -side };
  }
  if (b.kind === 'queen') { const a = t / QUEEN_CYCLE * Math.PI * 2; return { x: b.x + span * (0.5 + 0.38 * Math.sin(a)), y: b.y - T * (3.2 + 1.8 * Math.cos(a * 2)), dizzy: false, air: true, wave: -1, dir: 0 }; }
  const from = STOPS[n % 9], to = STOPS[(n + 1) % 9], k = Math.max(0, Math.min(1, (t - KING_WIND) / KING_HOP)), down = t - KING_WIND - KING_HOP;
  return { x: b.x + span * (from + (to - from) * k), y: b.y - T * 4.4 * 4 * k * (1 - k), dizzy: down > 0 && down < KING_DIZZY, air: k > 0 && k < 1, wave: down > 0 && down < 1.4 ? 64 + down * 330 : -1, dir: 0 };
}
/** Things in the air that a boss has thrown: toffee shaken from above, icicles kicked up, or gumballs. `hurt` is how many hits it has taken. */
export function bossShots(b: Boss, n: number, t: number, bx: number, hurt: number) {
  const out: { x: number; y: number; r: number; i: number }[] = [], span = b.x2 - b.x;
  if (b.kind === 'bull' && hurt) for (let i = 0; i < 2 + hurt; i++) {
    const age = t - BULL.wind - BULL.run - 0.1 - i * 0.28, y = b.y - T * 9 + 380 * age * age; if (age > 0 && y < b.y - 10) out.push({ x: b.x + span * ((0.2 + i * 0.37 + n * 0.23) % 0.8 + 0.1), y, r: 22, i });
  }
  if (b.kind === 'chill') for (let i = 0; i < (hurt ? 4 : 2); i++) {
    const age = t - CHILL.hover - CHILL.shake - CHILL.drop, s = i % 2 ? 1 : -1, y = b.y - 20 - 520 * age + 700 * age * age, x = bx + s * (50 + age * (i > 1 ? 420 : 240)); if (age > 0 && y < b.y - 8 && x > b.x && x < b.x2) out.push({ x, y, r: 18, i });
  }
  if (b.kind === 'gobbler') for (let i = 0; i < (hurt ? 3 : 2); i++) {
    const age = t - GOB.balls[i]; if (age < 0) continue; const q = bossPos(b, n, 0), x = q.x + q.dir * (56 + age * 370), hop = Math.abs(Math.cos(age * 4.1 + 0.5)); if (x > b.x && x < b.x2) out.push({ x, y: b.y - 20 - hop * 74, r: 20, i });
  }
  return out;
}
/** Gumdrops the queen has in the air. */
export function queenDrops(b: Boss, t: number) {
  const out: { x: number; y: number; age: number }[] = [];
  for (const d of QUEEN_DROPS) { const age = t - d; if (age < 0) continue; const q = bossPos(b, 0, d), y = q.y + 30 + 430 * age * age; if (y < b.y - 8) out.push({ x: q.x, y, age }); }
  return out;
}
