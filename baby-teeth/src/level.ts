// Level data and the builder used to author levels in code.
// Positions passed to the builder are in tiles; everything stored is in pixels.

export const T = 48;

export const EMPTY = 0, SOLID = 1, ONEWAY = 2, TARTAR = 3, SPIKE = 4, ACID = 5;
// Slopes: gentle ones span two tiles, steep ones span one.
export const UP_LO = 10, UP_HI = 11, DN_HI = 12, DN_LO = 13, UP_45 = 14, DN_45 = 15;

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
export interface Pickup { kind: 'mint' | 'coin' | 'heart'; x: number; y: number; }
export interface Core { x: number; y: number; }
export interface Checkpoint { x: number; y: number; }
export interface Hint { x: number; y: number; w: number; text: string; }
export interface Soda { triggerY: number; startY: number; stopY: number; speed: number; }

export type Theme = 'incisor' | 'canine' | 'molar';

export interface Level {
  id: string; name: string; tooth: string; theme: Theme; blurb: string;
  w: number; h: number; tiles: Uint8Array;
  start: { x: number; y: number }; goal: { x: number; y: number };
  enemies: Enemy[]; movers: Mover[]; crumbles: Crumble[]; bubbles: Bubble[]; brushes: Brush[];
  zips: Zip[]; ropes: Rope[]; pickups: Pickup[]; cores: Core[]; checkpoints: Checkpoint[]; hints: Hint[];
  soda: Soda | null;
  /** Tartar group per tile, so a splat clears a whole lump at once. 0 means none. */
  breakGroup: Uint8Array; breakCount: number;
  /** Surface tiles that start grimy, indexed like `tiles`. */
  polishable: Uint8Array; polishTotal: number;
  par: number;
}

export class LevelBuilder {
  tiles: Uint8Array;
  enemies: Enemy[] = []; movers: Mover[] = []; crumbles: Crumble[] = []; bubbles: Bubble[] = [];
  brushes: Brush[] = []; zips: Zip[] = []; ropes: Rope[] = []; pickups: Pickup[] = [];
  cores: Core[] = []; checkpoints: Checkpoint[] = []; hints: Hint[] = [];
  soda: Soda | null = null;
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
  heart(x: number, y: number) { this.pickups.push({ kind: 'heart', x: x * T, y: y * T }); }

  build(meta: Pick<Level, 'id' | 'name' | 'tooth' | 'theme' | 'blurb' | 'par'>): Level {
    const { w, h, tiles } = this;
    const at = (x: number, y: number) => (x < 0 || x >= w || y >= h ? SOLID : y < 0 ? EMPTY : tiles[y * w + x]);
    const breakGroup = new Uint8Array(w * h);
    let breakCount = 0;
    for (let i = 0; i < tiles.length; i++) {
      if (tiles[i] !== TARTAR || breakGroup[i]) continue;
      const id = ++breakCount, stack = [i];
      while (stack.length) {
        const k = stack.pop()!;
        if (tiles[k] !== TARTAR || breakGroup[k]) continue;
        breakGroup[k] = id;
        const x = k % w;
        if (x > 0) stack.push(k - 1);
        if (x < w - 1) stack.push(k + 1);
        if (k >= w) stack.push(k - w);
        if (k + w < tiles.length) stack.push(k + w);
      }
    }
    const polishable = new Uint8Array(w * h);
    let polishTotal = 0;
    for (let y = 1; y < h; y++) for (let x = 0; x < w; x++) {
      const t = at(x, y), above = at(x, y - 1);
      if ((isSlope(t) || t === SOLID) && above === EMPTY) { polishable[y * w + x] = 1; polishTotal++; }
    }
    for (const e of this.enemies) if (e.kind === 'sour') {
      let k = 0.15;
      for (; k < 3; k += 1 / 60) {
        const p = shotPos(e, k), t = at(Math.floor(p.x / T), Math.floor(p.y / T));
        if (t === SOLID || isSlope(t) || t === TARTAR) break;
      }
      e.shotLife = k;
    }
    const { enemies, movers, crumbles, bubbles, brushes, zips, ropes, pickups, cores, checkpoints, hints, soda, start, goal } = this;
    return { ...meta, w, h, tiles, start, goal, enemies, movers, crumbles, bubbles, brushes, zips, ropes, pickups, cores,
      checkpoints, hints, soda, breakGroup, breakCount, polishable, polishTotal };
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
