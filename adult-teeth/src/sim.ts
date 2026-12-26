// The game rules. `step` advances a State by one fixed tick and knows nothing of drawing,
// sound or the camera; it reports what happened through `events`.
import { V3, hyp } from './field';
import { Block, Boss, BossKind, Level, enemyPos, hammerAt, moverPos, rollerAt, rollerCount, sweepAngle, zipAt } from './level';
import { spotKey } from './mesh';

export const DT = 1 / 120, MAX_HP = 3, R = 0.4, TALL = 1.12;
const RUN = 8, ACC = 70, STOP = 84, AIR_ACC = 48, AIR_STOP = 22;
const JUMP = 16.8, SPLAT_JUMP = 21, G_UP = 42, G_DOWN = 53, MAX_FALL = 21, SLIDE = 2.4;
const DASH = 17, DASH_TIME = 0.18, SPLAT_FALL = 26, WALL_OUT = 8.4, WALL_UP = 15.6, WALL_LOCK = 0.2;
const COYOTE = 0.11, BUFFER = 0.13, GLIDE_TIME = 1.1, GLIDE_FALL = 2.1, WALK = 0.62;
/** Moves learned along the way, as bits in `State.moves`. */
export const DOUBLE = 1, SHOOT = 2, WAVE = 4, DASH2 = 8, CAPE = 16, EVERY_MOVE = 31;
const AIR_JUMP = 14.6, BLOB = 19;
export const SPIN_TIME = 0.34, SPIN_R = 2.1;
export const BUBBLE_BACK = 2.2, CRUMBLE_HOLD = 0.6, CRUMBLE_BACK = 3, WIPE = 1.3, SPLAT_WIPE = 3.1;

/** `x, z` is the wanted heading in world space, length 0 to 1. */
export interface Controls { x: number; z: number; jump: boolean; jumpP: boolean; dashP: boolean; splatP: boolean; shootP?: boolean; spinP?: boolean; }
export interface Player {
  x: number; y: number; z: number; vx: number; vy: number; vz: number; yaw: number;
  grounded: boolean; coyote: number; jbuf: number; cut: boolean; canDash: boolean; canDash2: boolean; canDouble: boolean; /** Standing on ice. */ slick: boolean; dashT: number; dashCd: number;
  gliding: boolean; glide: number; wall: V3 | null; wallCoyote: number; lastWall: V3 | null; wallRun: number; lock: number;
  /** 0 none, 1 winding up, 2 falling. */ splat: number; splatT: number; splatJumpT: number; /** Time left spinning, and until the next spin. */ spinT: number; spinCd: number; /** Tartar already struck by this spin. */ rang: boolean;
  zip: number; rideD: number; rideV: number; rideCd: number; mover: number;
  hp: number; inv: number; dead: number; still: number;
}
export interface Shot { x: number; y: number; z: number; vx: number; vy: number; vz: number; life: number; }
/** Beans chase, so unlike other enemies they carry state. mode: 0 idle, 1 winding up, 2 rolling, 3 dizzy. */
export interface Bean { x: number; y: number; z: number; mode: number; t: number; fx: number; fz: number; }
/** asleep, roaring, taking aim, charging, stunned, skidding, crouching, in the air, landed, spitting, hurt, gone; and for the drill: hovering, about to dive, diving, pulling out */
export type Mood = 'sleep' | 'roar' | 'aim' | 'charge' | 'dizzy' | 'skid' | 'crouch' | 'leap' | 'thud' | 'spit' | 'hurt' | 'gone' | 'stalk' | 'hang' | 'dive' | 'rise';
export interface BossState { /** Bounces so far. */ hits: number; /** Gum used up, as bits. */ spent: number; x: number; y: number; z: number; fx: number; fz: number; mood: Mood; t: number; hp: number; turn: number; /** Where a leap began and will end. */ from: V3; to: V3; /** Radius of the shock wave from `to`, or 0. */ wave: number; /** Vents plugged when last counted, and until one is coughed clear. */ plugged: number; cough: number; }
/** A blob of paste in flight. */
export interface Blob3 { x: number; y: number; z: number; vx: number; vy: number; vz: number; life: number; }
export interface State {
  t: number; moves: number; blobs: Blob3[]; blobCd: number; p: Player; bubbles: Float32Array; crumbles: Float32Array; killed: Uint8Array; broken: Uint8Array; taken: Uint8Array; filled: Uint8Array;
  clean: Uint8Array; cleanCount: number; cellLeft: Int32Array; beans: (Bean | null)[]; shots: Shot[]; aim: Float32Array;
  checkpoint: number; faints: number; safe: V3; floodOn: boolean; floodDone: boolean; floodY: number; done: boolean; boss: BossState | null;
}
export type Ev =
  | { k: 'jump' | 'land' | 'dash' | 'walljump' | 'splatstart' | 'splat' | 'hurt' | 'die' | 'respawn' | 'grab' | 'bounce' | 'goal' | 'soda' | 'drain' | 'cough' | 'gate' | 'splatjump' | 'spin' | 'glide' | 'clang' | 'spit' | 'rev' | 'roar' | 'thud' | 'stun' | 'bosshit' | 'bossdie' | 'double' | 'dash2' | 'shoot' | 'blob' | 'bonk' | 'wallop'; x: number; y: number; z: number; v?: number }
  | { k: 'kill' | 'pickup' | 'pop' | 'crumble' | 'fill' | 'checkpoint' | 'break' | 'dud' | 'squish'; x: number; y: number; z: number; i: number }
  | { k: 'clean'; x: number; y: number; z: number; ids: number[] };

export function newState(L: Level, moves = 0): State {
  const s = L.start;
  return {
    t: 0, moves, blobs: [], blobCd: 0, p: { x: s.x, y: s.y, z: s.z, vx: 0, vy: 0, vz: 0, yaw: s.yaw, grounded: true, coyote: 0, jbuf: 0, cut: false, canDash: true, canDash2: true, canDouble: true, slick: false, dashT: 0, dashCd: 0, gliding: false, glide: GLIDE_TIME, wall: null, wallCoyote: 0, lastWall: null, wallRun: 0, lock: 0, splat: 0, splatT: 0, splatJumpT: 0, spinT: 0, spinCd: 0, rang: false, zip: -1, rideD: 0, rideV: 0, rideCd: 0, mover: -1, hp: MAX_HP, inv: 0, dead: 0, still: 0 },
    bubbles: new Float32Array(L.bubbles.length).fill(-100), crumbles: new Float32Array(L.crumbles.length).fill(-100), killed: new Uint8Array(L.enemies.length), broken: new Uint8Array(L.plugs.length), taken: new Uint8Array(L.pickups.length), filled: new Uint8Array(L.cores.length),
    clean: new Uint8Array(L.mesh.grime.length), cleanCount: 0, cellLeft: Int32Array.from(L.mesh.cells, c => c.length), beans: L.enemies.map(e => e.kind === 'bean' ? { x: e.x, y: e.y, z: e.z, mode: 0, t: 0, fx: 0, fz: 1 } : null), shots: [], aim: new Float32Array(L.enemies.length),
    checkpoint: -1, faints: 0, safe: [s.x, s.y, s.z], floodOn: false, floodDone: false, floodY: L.flood ? L.flood.from : -1e3, done: false, boss: L.boss ? wake(L.boss) : null,
  };
}
const wake = (b: Boss): BossState => ({ x: b.x, y: b.y, z: b.z, fx: 0, fz: 1, mood: 'sleep', t: 0, hp: b.hp, turn: 0, from: [0, 0, 0], to: [0, 0, 0], wave: 0, hits: 0, spent: 0, plugged: 0, cough: 0 });
export const gateOpen = (S: State) => S.filled.every(Boolean) && (!S.boss || S.boss.hp <= 0);
export const crumbleSolid = (S: State, i: number) => { const a = S.t - S.crumbles[i]; return a < CRUMBLE_HOLD || a > CRUMBLE_BACK; };
/** Seconds between a lemon's shots. */
export const spitEvery = (L: Level) => 2.4 - 0.8 * L.tough;
export const bubbleReady = (S: State, i: number) => S.t - S.bubbles[i] > BUBBLE_BACK;

// --- The world as the hero feels it: the tooth plus everything that moves or breaks.
interface Solid { b: Block; c: V3; kind: 'mover' | 'crumble' | 'plug' | 'wood' | 'ice'; i: number; }
let near: Solid[] = [];
function gather(L: Level, S: State) {
  const p = S.p; near = []; const add = (b: Block, c: V3, kind: Solid['kind'], i: number) => { const r = Math.max(b.h[0], b.h[2]) + 4; if (Math.abs(c[0] - p.x) < r && Math.abs(c[2] - p.z) < r && Math.abs(c[1] - p.y) < 5) near.push({ b, c, kind, i }); };
  L.movers.forEach((m, i) => add(m, moverPos(m, S.t), 'mover', i)); L.crumbles.forEach((b, i) => { if (crumbleSolid(S, i)) add(b, b.c, 'crumble', i); }); L.plugs.forEach((b, i) => { if (!S.broken[i]) add(b, b.c, 'plug', i); }); L.woods.forEach((b, i) => add(b, b.c, 'wood', i)); L.ices.forEach((b, i) => add(b, b.c, 'ice', i));
}
function blockDist(s: Solid, x: number, y: number, z: number) {
  const { b, c } = s, r = 0.15, cs = Math.cos(b.yaw), sn = Math.sin(b.yaw), dx = x - c[0], dz = z - c[2], a = Math.abs(dx * cs - dz * sn) - b.h[0] + r, e = Math.abs(y - c[1]) - b.h[1] + r, d = Math.abs(dx * sn + dz * cs) - b.h[2] + r;
  return hyp(Math.max(a, 0), Math.max(e, 0), Math.max(d, 0)) + Math.min(Math.max(a, e, d), 0) - r;
}
let hit: Solid | null = null;
function world(L: Level, x: number, y: number, z: number) { let d = L.field.dist(x, y, z); hit = null; for (const s of near) { const q = blockDist(s, x, y, z); if (q < d) { d = q; hit = s; } } return d; }
const N: V3 = [0, 0, 0];
function slope(L: Level, x: number, y: number, z: number): V3 {
  world(L, x, y, z); const s = hit; if (!s) return L.field.normal(x, y, z, N);
  const e = 0.02, f = (a: number, b: number, c: number) => blockDist(s, x + a, y + b, z + c), nx = f(e, 0, 0) - f(-e, 0, 0), ny = f(0, e, 0) - f(0, -e, 0), nz = f(0, 0, e) - f(0, 0, -e), l = hyp(nx, ny, nz) || 1; N[0] = nx / l; N[1] = ny / l; N[2] = nz / l; return N;
}

const fresh = (p: Player) => { p.canDash = p.canDash2 = p.canDouble = true; };
export function step(L: Level, S: State, c: Controls, ev: Ev[]) {
  const p = S.p, dt = DT; S.t += dt; if (S.done) return;
  if (p.dead > 0) { p.dead -= dt; if (p.dead <= 0) respawn(L, S, ev); return; }
  gather(L, S);
  p.coyote -= dt; p.wallCoyote -= dt; p.lock -= dt; p.dashCd -= dt; p.rideCd -= dt; p.splatJumpT -= dt; if (p.inv > 0) p.inv -= dt; p.jbuf = c.jumpP ? BUFFER : p.jbuf - dt;
  if (p.zip >= 0) ride(L, S, c, ev);
  else {
    const wish = hyp(c.x, c.z), at = (k: Ev['k'], v?: number) => ev.push({ k, x: p.x, y: p.y, z: p.z, v } as Ev);
    if (p.dashT > 0) { p.dashT -= dt; const s = p.dashT > 0 ? DASH : RUN * 1.15; p.vx = Math.sin(p.yaw) * s; p.vz = Math.cos(p.yaw) * s; p.vy = 0; }
    else if (p.splat) { p.vx *= 1 - 9 * dt; p.vz *= 1 - 9 * dt; }
    else if (p.lock <= 0) {
      const tx = c.x * RUN, tz = c.z * RUN, dx = tx - p.vx, dz = tz - p.vz, d = hyp(dx, dz), fast = hyp(p.vx, p.vz) > RUN * 1.02 && wish > 0.3 && p.vx * c.x + p.vz * c.z > 0;
      const by = (p.slick && p.grounded ? (wish > 0.05 ? 13 : 4) : fast ? 14 : p.grounded ? (wish > 0.05 ? ACC : STOP) : wish > 0.05 ? AIR_ACC : AIR_STOP) * dt; if (d <= by) { p.vx = tx; p.vz = tz; } else { p.vx += dx / d * by; p.vz += dz / d * by; }
      if (wish > 0.12) { const want = Math.atan2(c.x, c.z), a = Math.atan2(Math.sin(want - p.yaw), Math.cos(want - p.yaw)); p.yaw += Math.max(-1, Math.min(1, a / 0.2)) * Math.min(Math.abs(a), (p.grounded ? 19 : 13) * dt); }
    }
    if (c.dashP && p.canDash && p.dashCd <= 0 && p.dashT <= 0) {
      p.dashT = DASH_TIME; p.dashCd = 0.34; if (S.moves & DASH2 && p.canDash2 && !p.grounded) p.canDash2 = false; else { if (S.moves & DASH2 && !p.canDash2) at('dash2'); p.canDash = false; } p.splat = 0; p.cut = false; p.gliding = false; p.lock = 0; if (wish > 0.25) p.yaw = Math.atan2(c.x, c.z); at('dash', p.yaw);
    }
    if (c.splatP && !p.grounded && !p.splat && p.coyote <= 0) { p.splat = 1; p.splatT = 0.14; p.dashT = 0; p.gliding = false; p.vx *= 0.3; p.vz *= 0.3; at('splatstart'); }
    if (p.splat === 1) { p.splatT -= dt; p.vy = 1.8; if (p.splatT <= 0) { p.splat = 2; p.vy = -SPLAT_FALL; } }

    // --- Jumps: ground, wall, then the cape
    if (p.jbuf > 0 && p.dashT <= DASH_TIME - 0.05) {
      if (p.grounded || p.coyote > 0) {
        const big = p.splatJumpT > 0; p.vy = big ? SPLAT_JUMP : JUMP; if (p.dashT > 0) { p.dashT = 0; p.vx = Math.sin(p.yaw) * 11.5; p.vz = Math.cos(p.yaw) * 11.5; }
        p.cut = !big; p.jbuf = p.coyote = p.splat = p.splatJumpT = 0; p.grounded = false; p.mover = -1; at(big ? 'splatjump' : 'jump');
      } else if ((p.wall || p.wallCoyote > 0) && p.lastWall && !p.splat) {
        const w = p.lastWall; p.wallRun++; p.vx = w[0] * WALL_OUT; p.vz = w[2] * WALL_OUT; p.vy = p.wallRun > 1 ? 9 : WALL_UP; p.yaw = Math.atan2(w[0], w[2]); p.lock = WALL_LOCK; p.jbuf = p.wallCoyote = p.dashT = 0; p.wall = null; p.cut = true; p.gliding = false; at('walljump');
      } else if (c.jumpP && !p.splat && S.moves & DOUBLE && p.canDouble) { p.canDouble = false; p.vy = AIR_JUMP; p.cut = true; p.jbuf = p.dashT = 0; p.gliding = false; at('double');
      } else if (c.jumpP && !p.splat && S.moves & CAPE && p.glide > 0.05) { p.gliding = true; p.cut = false; p.dashT = 0; p.jbuf = 0; if (p.vy < 0) p.vy = Math.max(p.vy, -3); at('glide'); }
    }
    if (p.gliding) { if (!c.jump || p.glide <= 0) p.gliding = false; else if (p.vy < 0) p.glide -= dt; }
    if (p.dashT <= 0 && !p.splat) {
      if (!c.jump && p.vy > 0 && p.cut) { p.vy *= 0.45; p.cut = false; }
      p.vy = Math.max(-MAX_FALL, p.vy - (p.vy > 0 ? (p.vy < 1.9 && c.jump ? G_UP * 0.55 : G_UP) : G_DOWN) * dt);
      if (p.gliding) p.vy = Math.max(p.vy, -GLIDE_FALL); if (p.wall && p.vy < -SLIDE) p.vy = Math.min(-SLIDE, p.vy + 110 * dt);
    }
    for (const w of L.winds) if (p.x > w.x0 && p.x < w.x1 && p.y > w.y0 && p.y < w.y1 && p.z > w.z0 && p.z < w.z1) {
      if (w.vy && p.gliding) { p.vy = Math.min(p.vy + 120 * dt, w.vy * Math.min(1, (w.y1 - p.y) / 2)); p.glide = GLIDE_TIME; fresh(p); }
      if (!w.vy && !p.splat) { const k = p.grounded ? 0.45 : p.gliding ? 1.25 : 1; p.x += w.vx * k * dt; p.z += w.vz * k * dt; }
    }
    move(L, S, c, ev);
  }
  spin(L, S, c, ev); blobs(L, S, c, ev);
  touch(L, S, c, ev); hazards(L, S, ev); foes(L, S, c, ev); if (L.boss && S.boss) fight(L, L.boss, S, S.boss, c, ev);

  if (L.flood) {
    if (!S.floodOn && !S.floodDone && (L.flood.cup === undefined ? p.y > L.flood.trigger : S.checkpoint === L.flood.cup)) { S.floodOn = true; ev.push({ k: 'soda', x: p.x, y: p.y, z: p.z }); }
    if (S.floodOn) { S.floodY = Math.min(L.flood.to, S.floodY + L.flood.speed * (p.y - S.floodY > 13 ? 2.4 : 1) * dt); if (p.y < S.floodY - 0.25) { die(S, ev); S.safe[1] = -1e3; } }
    // Past the last cup it drains, so missed plaque below can still be reached.
    if (S.floodOn && S.checkpoint === L.checkpoints.length - 1) { S.floodOn = false; S.floodDone = true; ev.push({ k: 'drain', x: p.x, y: p.y, z: p.z }); } if (S.floodDone) S.floodY = Math.max(L.killY - 20, S.floodY - 15 * dt);
  }
  if (p.y < L.killY) die(S, ev);
}

function move(L: Level, S: State, c: Controls, ev: Ev[]) {
  const p = S.p, dt = DT, was = p.grounded, fall = p.vy;
  if (was && p.mover >= 0) { const m = L.movers[p.mover], a = moverPos(m, S.t - dt), b = moverPos(m, S.t); p.x += b[0] - a[0]; p.y += b[1] - a[1]; p.z += b[2] - a[2]; }
  p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.grounded = false; p.wall = null; p.mover = -1; let ground: Solid | null = null;
  for (let pass = 0; pass < 4; pass++) {
    let clear = true;
    for (const [h, r] of [[R, R], [TALL - 0.34, 0.34]]) {
      const d = world(L, p.x, p.y + h, p.z); if (d >= r) continue; clear = false; const s = hit, n = slope(L, p.x, p.y + h, p.z), by = r - d;
      if (n[1] > WALK && h === R) { p.y += by / n[1]; if (p.vy <= 0.01) { p.grounded = true; ground = s; } continue; }
      p.x += n[0] * by; p.y += n[1] * by; p.z += n[2] * by; const into = p.vx * n[0] + p.vz * n[2], q = n[0] ** 2 + n[2] ** 2;
      if (into < 0 && q > 0.05) { p.vx -= n[0] * into / q; p.vz -= n[2] * into / q; if (p.dashT > 0 && into < -DASH * 0.7) p.dashT = 0; } if (n[1] < -0.3 && p.vy > 0) p.vy = 0;
    }
    if (clear) break;
  }
  // Hug the ground when running over a crest.
  if (!p.grounded && was && p.vy <= 0) { const d = world(L, p.x, p.y + R, p.z) - R; if (d < 0.32) { const s = hit, n = slope(L, p.x, p.y + R, p.z); if (n[1] > WALK) { p.y -= Math.max(0, d) / n[1]; p.grounded = true; ground = s; } } }
  p.slick = p.grounded && ground?.kind === 'ice';
  if (p.grounded) {
    if (ground?.kind === 'mover') p.mover = ground.i; if (ground?.kind === 'crumble' && S.t - S.crumbles[ground.i] > CRUMBLE_BACK) { S.crumbles[ground.i] = S.t; ev.push({ k: 'crumble', i: ground.i, x: p.x, y: p.y, z: p.z }); }
    p.gliding = false; p.glide = GLIDE_TIME; p.wallRun = 0; p.coyote = COYOTE; if (p.dashT <= 0) fresh(p);
    if (p.splat) land(L, S, ev, ground); else { wipe(L, S, ev, p.x, p.y, p.z, WIPE); if (!was) ev.push({ k: 'land', x: p.x, y: p.y, z: p.z, v: fall }); } p.vy = Math.min(0, p.vy);
    // Remember firm footing to come back to after a fall.
    p.still = ground ? 0 : p.still + dt; if (p.still > 0.12 && firm(L, p)) { S.safe = [p.x, p.y, p.z]; p.still = 0; }
  } else {
    p.still = 0; const d = world(L, p.x, p.y + 0.6, p.z);
    if (d < R + 0.13) {
      const n = slope(L, p.x, p.y + 0.6, p.z), q = hyp(n[0], n[2]);
      if (Math.abs(n[1]) < 0.4 && q > 0) {
        const wx = n[0] / q, wz = n[2] / q, push = -(c.x * wx + c.z * wz); if (p.lastWall && p.wallRun && p.lastWall[0] * wx + p.lastWall[2] * wz < 0.5) p.wallRun = 0; p.lastWall = [wx, 0, wz]; p.wallCoyote = COYOTE;
        if (push > 0.35 && p.lock <= 0 && !p.splat) {
          p.wall = p.lastWall;
          // Sticky paste: hands over the edge is good enough to haul up.
          const ex = p.x - wx * 0.85, ez = p.z - wz * 0.85; if (p.vy < 5 && world(L, ex, p.y + 1.45, ez) > 0.42 && world(L, p.x, p.y + 1.6, p.z) > 0.4) p.vy = 8.6;
        }
      }
    }
  }
}
function firm(L: Level, p: Player) {
  for (const [a, b] of [[0.7, 0], [-0.7, 0], [0, 0.7], [0, -0.7]]) if (L.field.dist(p.x + a, p.y - 0.15, p.z + b) > 0.3) return false;
  return !L.spikes.some(s => hyp(s.x - p.x, s.z - p.z) < s.r + 1.6 && Math.abs(s.y - p.y) < 2);
}
/** Cleans the plaque within `r` of a point. */
function wipe(L: Level, S: State, ev: Ev[], x: number, y: number, z: number, r: number) {
  const M = L.mesh, ids: number[] = [], done = (i: number) => { S.clean[i] = 1; S.cleanCount++; ids.push(i); };
  for (let a = Math.floor((x - r) / 2); a <= Math.floor((x + r) / 2); a++) for (let b = Math.floor((y - r) / 2); b <= Math.floor((y + r) / 2); b++) for (let c = Math.floor((z - r) / 2); c <= Math.floor((z + r) / 2); c++) {
    const list = M.grid.get(spotKey(a * 2 + 1, b * 2 + 1, c * 2 + 1)); if (!list) continue; const cell = M.cell[list[0]]; if (!S.cellLeft[cell]) continue; let left = 0;
    for (const i of list) { if (S.clean[i]) continue; const dx = M.pos[i * 3] - x, dy = (M.pos[i * 3 + 1] - y) * 0.8, dz = M.pos[i * 3 + 2] - z; if (dx * dx + dy * dy + dz * dz < r * r) done(i); else left++; }
    // The last few flecks of a patch come away by themselves.
    if (left && left < list.length * 0.2) { for (const i of list) if (!S.clean[i]) done(i); left = 0; } S.cellLeft[cell] = left;
  }
  if (ids.length) ev.push({ k: 'clean', x, y, z, ids });
}
function land(L: Level, S: State, ev: Ev[], on: Solid | null) {
  const p = S.p; p.splat = 0; p.splatJumpT = 0.24; p.vx = p.vz = 0; ev.push({ k: 'splat', x: p.x, y: p.y, z: p.z }); const wide = S.moves & WAVE ? 1.7 : 1; wipe(L, S, ev, p.x, p.y, p.z, SPLAT_WIPE * wide);
  L.plugs.forEach((b, i) => {
    if (S.broken[i]) return; const under = on?.kind === 'plug' && on.i === i, gap = blockDist({ b, c: b.c, kind: 'plug', i }, p.x, p.y + 0.5, p.z); if (!under && gap > (b.by === 'mega' ? 3.4 : 0)) return;
    if (b.by === 'splat' || (b.by === 'mega' && S.moves & WAVE)) smash(S, ev, i, b); else if (under || gap < 1.6) ev.push({ k: 'dud', i, x: b.c[0], y: b.c[1] + b.h[1], z: b.c[2] }); if (under && S.broken[i]) { p.grounded = false; p.coyote = 0; }
  });
  L.enemies.forEach((e, i) => { if (S.killed[i]) return; const q = S.beans[i] ?? enemyPos(e, S.t); if (hyp(q.x - p.x, q.z - p.z) < 2.3 * wide && Math.abs(q.y - p.y) < 1.4) kill(S, ev, i, q); });
  L.cores.forEach((k, i) => { if (S.filled[i] || hyp(k.x - p.x, k.z - p.z) > 2.6 || Math.abs(k.y - p.y) > 2 || L.plugs.some((q, j) => !S.broken[j] && hyp(q.c[0] - k.x, q.c[2] - k.z) < 1 && Math.abs(q.c[1] - k.y) < 3)) return; S.filled[i] = 1; ev.push({ k: 'fill', i, x: k.x, y: k.y, z: k.z }); wipe(L, S, ev, k.x, k.y, k.z, 4); if (gateOpen(S)) ev.push({ k: 'gate', ...L.goal }); });
}
const smash = (S: State, ev: Ev[], i: number, b: Block) => { S.broken[i] = 1; ev.push({ k: 'break', i, x: b.c[0], y: b.c[1], z: b.c[2] }); };
const kill = (S: State, ev: Ev[], i: number, q: { x: number; y: number; z: number }) => { S.killed[i] = 1; ev.push({ k: 'kill', i, x: q.x, y: q.y + 0.4, z: q.z }); };

function ride(L: Level, S: State, c: Controls, ev: Ev[]) {
  const p = S.p, z = L.zips[p.zip]; p.grounded = false; p.wall = null; p.rideV = Math.min(12.5, p.rideV + 12 * DT); p.rideD += p.rideV * DT; const { p: q, dir } = zipAt(z, p.rideD); p.x = q[0]; p.y = q[1] - TALL - 0.12; p.z = q[2]; p.yaw = Math.atan2(dir[0], dir[2]);
  const end = p.rideD >= z.len - 0.15, off = p.jbuf > 0 || c.splatP; if (!end && !off) return;
  const leap = end || p.jbuf > 0; p.zip = -1; p.rideCd = 0.4; fresh(p); p.cut = false; p.glide = GLIDE_TIME; p.coyote = 0; const k = leap ? 0.85 : 0.3; p.vx = dir[0] * p.rideV * k; p.vz = dir[2] * p.rideV * k; p.vy = p.jbuf > 0 ? 14.5 : end ? 7 : -1; if (p.jbuf > 0) ev.push({ k: 'jump', x: p.x, y: p.y, z: p.z }); p.jbuf = 0;
}

function touch(L: Level, S: State, c: Controls, ev: Ev[]) {
  const p = S.p, my = p.y + 0.55;
  if (p.zip < 0 && p.rideCd <= 0 && !p.grounded && p.splat !== 2) for (let i = 0; i < L.zips.length && p.zip < 0; i++) {
    const z = L.zips[i], hx = p.x, hy = p.y + TALL, hz = p.z; if (hx < z.lo[0] || hy < z.lo[1] || hz < z.lo[2] || hx > z.hi[0] || hy > z.hi[1] || hz > z.hi[2]) continue; let best = 0.95, at = 0;
    for (let j = 1; j < z.pts.length; j++) { const a = z.pts[j - 1], b = z.pts[j], l = z.at[j] - z.at[j - 1], t = Math.max(0, Math.min(1, ((hx - a[0]) * (b[0] - a[0]) + (hy - a[1]) * (b[1] - a[1]) + (hz - a[2]) * (b[2] - a[2])) / l / l)), d = hyp(hx - a[0] - (b[0] - a[0]) * t, hy - a[1] - (b[1] - a[1]) * t, hz - a[2] - (b[2] - a[2]) * t); if (d < best) { best = d; at = z.at[j - 1] + l * t; } }
    if (best < 0.95 && at < z.len - 1.5) { p.zip = i; p.rideD = at; p.rideV = Math.max(5, hyp(p.vx, p.vz)); p.dashT = 0; p.splat = 0; p.gliding = false; p.vx = p.vy = p.vz = 0; fresh(p); ev.push({ k: 'grab', x: p.x, y: p.y + TALL, z: p.z }); }
  }
  const free = () => { p.cut = false; fresh(p); p.dashT = 0; p.splat = 0; p.grounded = false; p.coyote = 0; p.gliding = false; p.glide = GLIDE_TIME; p.wallRun = 0; };
  if (p.zip < 0) {
    L.bubbles.forEach((b, i) => { if (!bubbleReady(S, i) || p.vy > 3 || hyp(b.x - p.x, b.y - my, b.z - p.z) > b.r + 0.5) return; S.bubbles[i] = S.t; free(); p.vy = JUMP; ev.push({ k: 'pop', i, x: b.x, y: b.y, z: b.z }); });
    // Nobody can stand under a brush, so each bounce scrubs the enamel around it.
    for (const b of L.brushes) if (p.vy <= 0 && hyp(b.x - p.x, b.z - p.z) < 1.55 && p.y < b.y + 0.75 && p.y > b.y - 0.5) { const k = p.splat ? 1.12 : 1; free(); p.y = b.y + 0.76; p.vy = b.power * k; ev.push({ k: 'bounce', x: b.x, y: b.y, z: b.z }); wipe(L, S, ev, b.x, b.y, b.z, 2.5); }
  }
  for (const q of L.pools) if (p.y < q.y - 0.12 && p.y > q.y - 5 && (q.round ? hyp(p.x - q.x, p.z - q.z) < q.hx : Math.abs(p.x - q.x) < q.hx && Math.abs(p.z - q.z) < q.hz)) { die(S, ev); return; }
  for (const s of L.spikes) if (p.y < s.y + 0.7 && p.y > s.y - 0.6 && hyp(s.x - p.x, s.z - p.z) < s.r) { const d = hyp(p.x - s.x, p.z - s.z) || 1; hurt(S, ev, (p.x - s.x) / d, (p.z - s.z) / d, 12.5, true); }
  L.pickups.forEach((k, i) => { if (S.taken[i] || hyp(k.x - p.x, (k.y - my) * 0.85, k.z - p.z) > (k.kind === 'mint' ? 1.05 : 1.25)) return; if (k.kind === 'heart') { if (p.hp >= MAX_HP) return; p.hp++; } S.taken[i] = 1; ev.push({ k: 'pickup', i, x: k.x, y: k.y, z: k.z }); });
  L.checkpoints.forEach((k, i) => { if ((L.cores.length ? i === S.checkpoint : i <= S.checkpoint) || hyp(k.x - p.x, k.z - p.z) > 2 || Math.abs(k.y - p.y) > 2.2) return; S.checkpoint = i; p.hp = MAX_HP; ev.push({ k: 'checkpoint', i, x: k.x, y: k.y, z: k.z }); });
  if (p.dead <= 0 && gateOpen(S) && hyp(L.goal.x - p.x, L.goal.z - p.z) < 1.5 && Math.abs(L.goal.y + 1 - my) < 2) { S.done = true; p.vx = p.vz = 0; p.zip = -1; p.gliding = false; wipe(L, S, ev, L.goal.x, L.goal.y, L.goal.z, 4); ev.push({ k: 'goal', ...L.goal }); }
}

function foes(L: Level, S: State, c: Controls, ev: Ev[]) {
  const p = S.p, my = p.y + 0.55;
  L.enemies.forEach((e, i) => {
    if (S.killed[i] || p.dead > 0) return; const b = S.beans[i], q = b ?? enemyPos(e, S.t), dx = p.x - q.x, dz = p.z - q.z, d = hyp(dx, dz), dy = p.y - q.y; if (d > 30) return;
    if (b) {
      b.t += DT; const go = (s: number) => { const x = b.x + b.fx * s * DT, z = b.z + b.fz * s * DT, y = L.field.floor(x, b.y + 0.8, z, 1.8); if (y === null || L.field.dist(x, y + 0.75, z) < 0.35 || L.pools.some(o => y < o.y && Math.abs(x - o.x) < o.hx && Math.abs(z - o.z) < o.hz)) return false; b.x = x; b.y = y; b.z = z; return true; };
      if (b.mode === 0) { if (d < 8.5 + 2 * L.tough && Math.abs(dy) < 2.2) { b.mode = 1; b.t = 0; ev.push({ k: 'rev', x: b.x, y: b.y, z: b.z }); } else { const hx = e.x - b.x, hz = e.z - b.z, h = hyp(hx, hz); if (h > 0.3) { b.fx = hx / h; b.fz = hz / h; go(2); } } }
      else if (b.mode === 1) { if (d > 0.1) { b.fx = dx / d; b.fz = dz / d; } if (b.t > 0.65 - 0.25 * L.tough) { b.mode = 2; b.t = 0; } }
      else if (b.mode === 2) { if (!go(10.5) || b.t > 1.15) { b.mode = 3; b.t = 0; } } else if (b.t > 1.2) { b.mode = 0; b.t = 0; }
    }
    if (e.kind === 'sour') {
      S.aim[i] = Math.atan2(dx, dz); const every = spitEvery(L), u = (S.t + e.phase * every) % every; if (d < 17 && d > 2.5 && Math.abs(dy) < 7 && u < DT) { const T = 0.55 + d * 0.035, g = 22; S.shots.push({ x: q.x, y: q.y + 0.8, z: q.z, vx: dx / T, vz: dz / T, vy: (p.y + 0.3 - q.y - 0.8 + 0.5 * g * T * T) / T, life: 4 }); ev.push({ k: 'spit', x: q.x, y: q.y, z: q.z }); }
    }
    const ey = e.kind === 'bug' ? q.y : q.y + 0.42; if (d > 0.88 || Math.abs(ey - my) > 0.95) return;
    if (p.splat === 2) { kill(S, ev, i, q); return; }
    if (e.kind === 'crust') { if (p.dashT > 0) { p.dashT = 0; p.vx = dx / (d || 1) * 9; p.vz = dz / (d || 1) * 9; p.vy = 8; p.lock = 0.2; ev.push({ k: 'clang', x: q.x, y: ey, z: q.z }); return; } // Its top is soft: an ordinary jump only bounces off, a slam goes through
      if (p.vy < -0.5 && p.y > ey - 0.2) { p.vy = c.jump ? 15.5 : 11.5; p.cut = false; fresh(p); p.gliding = false; p.glide = GLIDE_TIME; ev.push({ k: 'squish', i, x: q.x, y: q.y + 0.9, z: q.z }); return; } }
    else { if (p.dashT > 0) { kill(S, ev, i, q); fresh(p); return; } if (p.vy < -0.5 && p.y > ey - 0.25) { kill(S, ev, i, q); p.vy = c.jump ? 16.8 : 11.5; p.cut = false; fresh(p); p.gliding = false; p.glide = GLIDE_TIME; return; } }
    if (p.zip < 0 && p.spinT <= 0) hurt(S, ev, dx / (d || 1), dz / (d || 1));
  });
  for (const s of S.shots) {
    s.life -= DT; s.vy -= 22 * DT; s.x += s.vx * DT; s.y += s.vy * DT; s.z += s.vz * DT; if (s.life < 3.9 && L.field.dist(s.x, s.y, s.z) < 0.15) s.life = 0;
    if (s.life > 0 && p.dead <= 0 && p.dashT <= 0 && hyp(s.x - p.x, s.y - my, s.z - p.z) < 0.72) { s.life = 0; const v = hyp(s.vx, s.vz) || 1; hurt(S, ev, s.vx / v, s.vz / v); }
  }
  S.shots = S.shots.filter(s => s.life > 0);
}

// --- Bosses. Each time one is hurt it gets a longer, faster routine. All are hurt the same way: a splat while they lie dizzy.
const ROUTINES: Record<BossKind, Mood[][]> = {
  // Charges straight, so a stump stops it.
  roast: [['aim', 'crouch', 'aim'], ['crouch', 'aim', 'spit', 'aim'], ['spit', 'crouch', 'crouch', 'aim']],
  // Ricochets round the arena until it has made itself dizzy.
  gob: [['aim'], ['crouch', 'aim'], ['crouch', 'spit', 'aim']],
  // Never leaves the middle, and only the vents it breathes through can hurt it.
  crud: [['spit', 'crouch'], ['spit', 'crouch', 'crouch'], ['crouch', 'spit', 'crouch', 'crouch']],
  // Hovers overhead, then dives. Gum holds it fast.
  drill: [['stalk', 'spit'], ['stalk', 'stalk', 'spit'], ['stalk', 'stalk', 'spit', 'stalk']],
};
export const BOSS_R: Record<BossKind, number> = { roast: 1.55, gob: 1.65, crud: 2.3, drill: 1.2 }, AIM = [0.95, 0.8, 0.65], RUSH = [12.5, 14, 15.5], LEAP = 0.95, DIZZY = 4.4, HOVER = 7.5, STALK = [2.2, 2, 1.8], WAVE_SPEED: Record<BossKind, number> = { roast: 9.5, gob: 10, crud: 12, drill: 12.5 }, /** How long a vent stays plugged before he coughs it clear. */ CLOG = [11, 9, 7.5];
function fight(L: Level, B: Boss, S: State, b: BossState, c: Controls, ev: Ev[]) {
  if (b.mood === 'gone') return; const p = S.p, R0 = BOSS_R[B.kind], dx = p.x - b.x, dz = p.z - b.z, d = hyp(dx, dz) || 1, rage = Math.min(2, B.hp - b.hp), at = (k: Ev['k']) => ev.push({ k, x: b.x, y: b.y, z: b.z } as Ev), be = (m: Mood) => { b.mood = m; b.t = 0; }; b.t += DT;
  const next = () => { if (B.kind === 'crud' && b.mood === 'dizzy') S.filled.fill(0); const r = ROUTINES[B.kind][rage]; be(r[b.turn++ % r.length]); if (b.mood === 'aim' || b.mood === 'stalk') at('rev'); b.hits = 0; }, face = () => { b.fx = dx / d; b.fz = dz / d; };
  if (b.wave > 0) { const was = b.wave; b.wave += WAVE_SPEED[B.kind] * DT; const q = hyp(p.x - b.to[0], p.z - b.to[2]); if (p.dead <= 0 && p.zip < 0 && q > was - 0.35 && q < b.wave + 0.35 && p.y < B.y + 0.55 && p.y > B.y - 1) hurt(S, ev, (p.x - b.to[0]) / (q || 1), (p.z - b.to[2]) / (q || 1)); if (b.wave > B.r + 2) b.wave = 0; }
  // Vents don't stay plugged for long, so all three must go in one go
  if (B.kind === 'crud' && b.mood !== 'dizzy' && b.mood !== 'hurt') { const n = S.filled.filter(Boolean).length; if (n !== b.plugged) { b.plugged = n; b.cough = CLOG[rage]; } else if (n && (b.cough -= DT) <= 0) { b.cough = CLOG[rage]; const i = S.filled.findIndex(Boolean); S.filled[i] = 0; b.plugged = n - 1; ev.push({ k: 'cough', ...L.cores[i] }); } }
  // With every vent plugged it chokes, whatever it was doing.
  if (B.kind === 'crud' && b.mood !== 'dizzy' && b.mood !== 'hurt' && b.mood !== 'sleep' && S.filled.every(Boolean)) { b.y = B.y; b.wave = 0; be('dizzy'); at('stun'); }
  switch (b.mood) {
    case 'sleep': if (p.dead <= 0 && hyp(p.x - B.x, p.z - B.z) < B.r + 0.3 && Math.abs(p.y - B.y) < 3) { be('roar'); at('roar'); } break;
    case 'roar': face(); if (B.kind === 'drill') b.y = B.y + HOVER * Math.min(1, b.t / 1.4); if (b.t > 1.5) next(); break;
    case 'aim': if (b.t < AIM[rage] - 0.18) face(); if (b.t > AIM[rage]) be('charge'); break;
    case 'charge': {
      const gob = B.kind === 'gob', s = RUSH[rage] * (gob ? 0.86 : 1) * DT, x = b.x + b.fx * s, z = b.z + b.fz * s, wall = L.field.dist(x, b.y + 1.8, z) < R0 - 0.1, edge = hyp(x - B.x, z - B.z) > B.r - R0;
      if (gob && (wall || edge)) {
        // Bounce off whatever was hit, leaning a little towards the hero
        const n: V3 = [0, 0, 0]; if (wall) L.field.normal(b.x, b.y + 1.8, b.z, n); else { const q = hyp(b.x - B.x, b.z - B.z) || 1; n[0] = (B.x - b.x) / q; n[2] = (B.z - b.z) / q; } const l = hyp(n[0], n[2]) || 1, nx = n[0] / l, nz = n[2] / l, into = b.fx * nx + b.fz * nz; if (into < 0) { b.fx -= 2 * into * nx; b.fz -= 2 * into * nz; } b.fx += dx / d * 0.35; b.fz += dz / d * 0.35; const q = hyp(b.fx, b.fz) || 1; b.fx /= q; b.fz /= q; if (b.fx * nx + b.fz * nz < 0.1) { b.fx = nx; b.fz = nz; }
        b.x += nx * 0.06; b.z += nz * 0.06; at('bonk'); if (++b.hits > 3 + rage) { be('dizzy'); at('stun'); } break;
      }
      if (wall) { be('dizzy'); at('stun'); } else if (edge) be('skid'); else { b.x = x; b.z = z; } break;
    }
    case 'skid': if (b.t > 0.7) next(); break;
    case 'dizzy': if (b.t > DIZZY) next(); break;
    case 'crouch': face(); if (b.t > 0.55) {
      if (B.kind === 'crud') { b.from = [b.x, b.y, b.z]; b.to = [B.x, B.y, B.z]; be('leap'); break; }
      const q = hyp(p.x - B.x, p.z - B.z), k = Math.min(1, (B.r - R0 - 1.05) / (q || 1)); let x = B.x + (p.x - B.x) * k, z = B.z + (p.z - B.z) * k; const gap = L.field.dist(x, B.y + 1.8, z); if (gap < R0 + 0.1) { const n = L.field.normal(x, B.y + 1.8, z, [0, 0, 0]), by = R0 + 0.15 - gap; x += n[0] * by; z += n[2] * by; }
      b.from = [b.x, b.y, b.z]; b.to = [x, B.y, z]; be('leap'); } break;
    case 'leap': { const u = Math.min(1, b.t / LEAP), k = u * u * (3 - 2 * u); b.x = b.from[0] + (b.to[0] - b.from[0]) * k; b.z = b.from[2] + (b.to[2] - b.from[2]) * k; b.y = B.y + Math.sin(u * Math.PI) * (B.kind === 'crud' ? 3.4 : 6.4); if (u >= 1) { b.y = B.y; b.wave = B.kind === 'crud' ? 1.6 : 0.8; be('thud'); at('thud'); } break; }
    case 'thud': if (b.t > 0.95) { if (B.kind === 'drill') be('rise'); else next(); } break;
    case 'stalk': { face(); const s = Math.min(d, (6 + rage * 1.1) * DT), k = Math.min(1, (B.r - 1.6) / (hyp(b.x + b.fx * s - B.x, b.z + b.fz * s - B.z) || 1)); b.x = B.x + (b.x + b.fx * s - B.x) * k; b.z = B.z + (b.z + b.fz * s - B.z) * k; b.y += (B.y + HOVER - b.y) * 4 * DT; b.to = [b.x, B.y, b.z]; if (b.t > STALK[rage]) be('hang'); break; }
    case 'hang': b.y += (B.y + HOVER + 0.8 - b.y) * 8 * DT; if (b.t > 0.54 - rage * 0.04) { b.from = [b.x, b.y, b.z]; b.to = [b.x, B.y, b.z]; be('dive'); } break;
    case 'dive': b.y = Math.max(B.y, b.y - 34 * DT); if (b.y <= B.y) { if (B.pads.some((q, i) => !(b.spent >> i & 1) && hyp(q.x - b.x, q.z - b.z) < q.r)) { be('dizzy'); at('stun'); } else { b.wave = 0.8; be('thud'); at('thud'); } } break;
    case 'rise': b.y = B.y + HOVER * Math.min(1, b.t / 0.7); if (b.t > 0.7) next(); break;
    case 'spit': {
      face(); const n = 2 + rage + (B.kind === 'crud' || B.kind === 'drill' ? 1 : 0); for (let i = 0; i < n; i++) if (b.t - DT < 0.5 + i * 0.42 && b.t >= 0.5 + i * 0.42) { const T = 0.75 + d * 0.022, g = 22, tx = dx + p.vx * T * 0.55, tz = dz + p.vz * T * 0.55, h = B.kind === 'drill' ? 0 : 3; S.shots.push({ x: b.x, y: b.y + h, z: b.z, vx: tx / T, vz: tz / T, vy: (p.y + 0.2 - b.y - h + 0.5 * g * T * T) / T, life: 4 }); at('spit'); } if (b.t > 0.9 + n * 0.42) next(); break;
    }
    case 'hurt': if (B.kind === 'drill') b.y = B.y + HOVER * Math.max(0, Math.min(1, (b.t - 0.5) / 0.8)); if (b.t > 1.3) next(); break;
  }
  if (p.dead > 0) return; const low = b.mood === 'dizzy', tall = low ? (B.kind === 'drill' ? 2.3 : 1.9) : 3.1, r = R0 + 0.38; if (d > r || p.y > b.y + tall || p.y + TALL < b.y + 0.1) return; const ux = dx / d, uz = dz / d;
  if (low) {
    if (p.splat === 2) {
      // Each lump of gum only holds it once
      b.hp--; B.pads.forEach((q, i) => { if (hyp(q.x - b.x, q.z - b.z) < q.r) b.spent |= 1 << i; }); p.splat = 0; p.vy = 15; p.cut = false; fresh(p); p.glide = GLIDE_TIME; p.vx = ux * 5; p.vz = uz * 5; p.inv = Math.max(p.inv, 0.8); b.turn = 0; L.pickups.forEach((k, i) => { if (k.kind === 'heart') S.taken[i] = 0; });
      if (b.hp <= 0) { be('gone'); b.wave = 0; S.shots = []; at('bossdie'); ev.push({ k: 'gate', ...L.goal }); } else { if (B.kind === 'crud') S.filled.fill(0); be('hurt'); at('bosshit'); } return;
    }
    // Lying still it is only an obstacle, and its top is a place to stand on for a moment.
    if (p.vy <= 0 && p.y > b.y + tall - 0.6) { p.vy = 9; p.cut = false; fresh(p); ev.push({ k: 'clang', x: p.x, y: p.y, z: p.z }); return; }
    p.x = b.x + ux * r; p.z = b.z + uz * r; if (p.dashT > 0) p.dashT = 0; return;
  }
  if (b.mood === 'hurt' || b.mood === 'sleep') { p.x = b.x + ux * r; p.z = b.z + uz * r; return; }
  if (p.vy < -0.5 && p.y > b.y + tall - 0.9 && b.mood !== 'leap' && b.mood !== 'dive') { p.vy = 14; p.splat = 0; p.cut = false; fresh(p); p.vx = ux * 6; p.vz = uz * 6; ev.push({ k: 'clang', x: p.x, y: p.y, z: p.z }); return; }
  hurt(S, ev, ux, uz);
}

/** Bars that sweep, gobstoppers that roll and teeth that chomp. All move as a pure function of time. */
function hazards(L: Level, S: State, ev: Ev[]) {
  const p = S.p; if (p.dead > 0 || p.zip >= 0) return;
  for (const s of L.sweepers) { const dx = p.x - s.x, dz = p.z - s.z, d = hyp(dx, dz); if (d > s.len + 0.6 || p.y > s.y + 0.95 || p.y + TALL < s.y + 0.3) continue; for (let i = 0; i < s.arms; i++) { const a = sweepAngle(s, S.t, i), ux = Math.cos(a), uz = -Math.sin(a), along = dx * ux + dz * uz, off = dz * ux - dx * uz; if (along > 0 && along < s.len + 0.3 && Math.abs(off) < 0.6) { const way = s.period > 0 ? 1 : -1; hurt(S, ev, uz * way, -ux * way); break; } } }
  for (const r of L.rollers) for (let i = 0, n = rollerCount(r); i < n; i++) { const d = rollerAt(r, S.t, i); if (d < 0) continue; const { p: q, dir } = zipAt(r, d), dx = p.x - q[0], dy = p.y + 0.5 - q[1] - r.r, dz = p.z - q[2]; if (Math.abs(dx) < 3 && Math.abs(dz) < 3 && hyp(dx, dy, dz) < r.r + 0.36) { const l = hyp(dx, dz) || 1; hurt(S, ev, dir[0] * 0.7 + dx / l * 0.5, dir[2] * 0.7 + dz / l * 0.5); } }
  for (const h of L.hammers) { const dx = p.x - h.x, dz = p.z - h.z, d = hyp(dx, dz); if (d > h.r + 0.3) continue; const y = h.y + hammerAt(h, S.t).y; if (p.y + TALL > y + 0.1 && p.y < y + 4) hurt(S, ev, dx / (d || 1), dz / (d || 1)); }
}
/** A quick twirl that strikes everything close by, whichever way the hero faces. Tartar only rings. */
function spin(L: Level, S: State, c: Controls, ev: Ev[]) {
  const p = S.p; p.spinCd -= DT; p.spinT -= DT; if (c.spinP && p.spinCd <= 0 && p.zip < 0 && !p.splat && p.dead <= 0) { p.spinT = SPIN_TIME; p.spinCd = 0.5; p.rang = false; ev.push({ k: 'spin', x: p.x, y: p.y, z: p.z }); if (p.grounded) wipe(L, S, ev, p.x, p.y, p.z, SPIN_R); }
  if (p.spinT <= 0) return;
  L.enemies.forEach((e, i) => { if (S.killed[i]) return; const q = S.beans[i] ?? enemyPos(e, S.t); if (hyp(q.x - p.x, q.z - p.z) > SPIN_R || Math.abs(q.y - p.y) > 1.6) return; if (e.kind !== 'crust') kill(S, ev, i, q); else if (!p.rang) { p.rang = true; ev.push({ k: 'clang', x: q.x, y: q.y + 0.5, z: q.z }); } });
  for (const s of S.shots) if (hyp(s.x - p.x, s.y - p.y - 0.55, s.z - p.z) < SPIN_R) s.life = 0;
}
/** Paste shots: pop what they hit and clean where they land. */
function blobs(L: Level, S: State, c: Controls, ev: Ev[]) {
  const p = S.p; S.blobCd -= DT; if (c.shootP && S.moves & SHOOT && S.blobCd <= 0 && p.dead <= 0 && p.zip < 0) { S.blobCd = 0.36; const s = Math.sin(p.yaw), k = Math.cos(p.yaw); S.blobs.push({ x: p.x + s * 0.5, y: p.y + 0.65, z: p.z + k * 0.5, vx: s * BLOB + p.vx * 0.4, vy: 3.4, vz: k * BLOB + p.vz * 0.4, life: 1.6 }); ev.push({ k: 'shoot', x: p.x, y: p.y + 0.6, z: p.z }); }
  for (const b of S.blobs) {
    b.life -= DT; b.vy -= 20 * DT; b.x += b.vx * DT; b.y += b.vy * DT; b.z += b.vz * DT; const burst = () => { b.life = 0; ev.push({ k: 'blob', x: b.x, y: b.y, z: b.z }); };
    const g = L.plugs.findIndex((q, i) => !S.broken[i] && blockDist({ b: q, c: q.c, kind: 'plug', i }, b.x, b.y, b.z) < 0.3); if (g >= 0) { burst(); if (L.plugs[g].by === 'shot') smash(S, ev, g, L.plugs[g]); else ev.push({ k: 'dud', i: g, x: b.x, y: b.y, z: b.z }); continue; }
    if (L.field.dist(b.x, b.y, b.z) < 0.2) { burst(); wipe(L, S, ev, b.x, b.y, b.z, 2.1); continue; }
    L.enemies.forEach((e, i) => { if (S.killed[i] || b.life <= 0) return; const q = S.beans[i] ?? enemyPos(e, S.t), y = q.y + (e.kind === 'bug' ? 0 : 0.42); if (hyp(q.x - b.x, y - b.y, q.z - b.z) > 0.85) return; burst(); if (e.kind === 'crust') ev.push({ k: 'clang', x: b.x, y: b.y, z: b.z }); else kill(S, ev, i, q); });
  }
  if (S.blobs.length) S.blobs = S.blobs.filter(b => b.life > 0);
}

function hurt(S: State, ev: Ev[], dx: number, dz: number, up = 8.5, toss = false) {
  const p = S.p; if (p.dead > 0 || (p.inv > 0 && !toss)) return; p.zip = -1; p.rideCd = 0.4; p.dashT = p.splat = p.coyote = 0; p.grounded = false; p.cut = false; fresh(p); p.gliding = false; p.glide = GLIDE_TIME; p.vy = up; p.vx = dx * 7; p.vz = dz * 7; p.lock = 0.24;
  if (p.inv > 0) return; p.hp--; p.inv = 1.5; ev.push({ k: 'hurt', x: p.x, y: p.y + 0.5, z: p.z }); if (p.hp <= 0) die(S, ev, true);
}
function die(S: State, ev: Ev[], already = false) { const p = S.p; if (p.dead > 0) return; if (!already) p.hp--; p.dead = 0.8; p.zip = -1; p.vx = p.vy = p.vz = p.dashT = p.splat = 0; p.gliding = false; p.wall = null; ev.push({ k: 'die', x: p.x, y: p.y + 0.5, z: p.z }); }
/** Hearts left: back to the last firm footing. None left: back to the last rinse cup with a full set. */
function respawn(L: Level, S: State, ev: Ev[]) {
  const p = S.p, cup = S.checkpoint >= 0 ? L.checkpoints[S.checkpoint] : L.start, faint = p.hp <= 0; let to: V3 = S.safe;
  if (faint) { p.hp = MAX_HP; S.faints++; S.killed.fill(0); L.enemies.forEach((e, i) => { const b = S.beans[i]; if (b) Object.assign(b, { x: e.x, y: e.y, z: e.z, mode: 0, t: 0 }); }); if (L.boss && S.boss && S.boss.hp > 0) { S.boss = wake(L.boss); if (L.boss.kind === 'crud') S.filled.fill(0); } }
  if (faint || (S.floodOn && to[1] < S.floodY + 3.5)) to = [cup.x, cup.y, cup.z]; if (S.floodOn && L.flood) S.floodY = Math.min(S.floodY, Math.max(L.flood.from, to[1] - 7)); S.safe = [...to]; S.shots = [];
  Object.assign(p, { x: to[0], y: to[1], z: to[2], vx: 0, vy: 0, vz: 0, dead: 0, inv: 1.3, grounded: true, canDash: true, canDash2: true, canDouble: true, slick: false, wall: null, lock: 0, mover: -1, coyote: 0, jbuf: 0, still: 0, glide: GLIDE_TIME }); ev.push({ k: 'respawn', x: p.x, y: p.y, z: p.z });
}
