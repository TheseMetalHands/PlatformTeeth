// The game rules. `step` advances a SimState by one fixed tick and has no knowledge of
// drawing or sound; it reports what happened through `events`.
import {
  ACID, BODY, CHILL, EMPTY, FROST, GUM, KING_CYCLE, Level, ONEWAY, QUEEN_CYCLE, ROCK, SOLID, SPIKE, T, TARTAR, bossPos, bossShots, chaseY, enemyPos, gustPower, isPlug, isSlope, moverPos, queenDrops, ropeEnd, slopeHeight, sourShot,
} from './level';

export const DT = 1 / 120;
export const HALF_W = 15, HEIGHT = 40, MAX_HP = 3;

const RUN = 350, GROUND_ACC = 3200, GROUND_DEC = 3800, AIR_ACC = 2600, AIR_DEC = 1500;
const JUMP = 800, SPLAT_JUMP = 980, G_UP = 2000, G_DOWN = 2600, MAX_FALL = 900, SLIDE = 110;
const DASH = 760, DASH_TIME = 0.17, SPLAT_FALL = 1150;
const WALL_X = 400, WALL_Y = 740, WALL_LOCK = 0.2;
const COYOTE = 0.1, BUFFER = 0.12;
export const BUBBLE_BACK = 2.2, CRUMBLE_HOLD = 0.5, CRUMBLE_BACK = 2.8;

export interface Controls { x: number; y: number; jump: boolean; jumpP: boolean; dashP: boolean; downP: boolean; /** -1 or 1 dashes that way whichever way the hero faces. */ dashDir?: number; shootP?: boolean; }

/** Moves learned along the way, as bits in `SimState.moves`. */
export const DOUBLE = 1, SHOOT = 2, GLIDE = 4, WAVE = 8, ALL_MOVES = 15;
/** A blob of paste in flight. */
export interface Blob { x: number; y: number; vx: number; vy: number; age: number; }

export interface Player {
  x: number; y: number; vx: number; vy: number; face: number;
  grounded: boolean; slope: boolean; coyote: number; jbuf: number; cut: boolean;
  canDash: boolean; canDouble: boolean; glide: boolean; shotCd: number; dashT: number; dashCd: number;
  wall: number; wallCoyote: number; wallSide: number; lock: number;
  /** 0 none, 1 winding up, 2 falling. */
  splat: number; splatT: number; splatJumpT: number;
  zip: number; rope: number; rideT: number; rideV: number; rideCd: number;
  mover: number; dropT: number;
  hp: number; inv: number; dead: number;
}

export interface SimState {
  t: number; moves: number; blobs: Blob[]; p: Player;
  bubbles: Float32Array; crumbles: Float32Array;
  killed: Uint8Array; broken: Uint8Array; taken: Uint8Array; filled: Uint8Array;
  clean: Uint8Array; cleanCount: number;
  checkpoint: number; faints: number;
  sodaOn: boolean; sodaY: number; sodaDone: boolean;
  /** Toffee patches already splatted off. */
  scrubbed: Uint8Array;
  chaseOn: boolean; chaseX: number; chaseDone: boolean;
  bossOn: boolean; bossHp: number; bossT: number; bossN: number; bossInv: number; /** Where the Big Chill is aiming. */ bossX: number;
  done: boolean;
}

export type Ev =
  | { k: 'jump' | 'land' | 'dash' | 'walljump' | 'splatstart' | 'splat' | 'hurt' | 'die' | 'respawn' | 'grab' | 'bounce' | 'goal' | 'soda' | 'drain' | 'gate' | 'splatjump' | 'chase' | 'chaseend' | 'boss' | 'bosshit' | 'bossdie' | 'slam' | 'stuck' | 'doublejump' | 'glide' | 'shoot' | 'blobhit' | 'ping'; x: number; y: number; v?: number }
  | { k: 'kill' | 'pickup' | 'pop' | 'crumble' | 'fill' | 'checkpoint' | 'clean' | 'break' | 'melt' | 'scrub'; x: number; y: number; i: number };

const NEVER = -100;

export function newPlayer(x: number, y: number): Player {
  return {
      x, y, vx: 0, vy: 0, face: 1, grounded: true, slope: false, coyote: 0, jbuf: 0, cut: false,
      canDash: true, canDouble: true, glide: false, shotCd: 0, dashT: 0, dashCd: 0, wall: 0, wallCoyote: 0, wallSide: 0, lock: 0, splat: 0, splatT: 0, splatJumpT: 0,
      zip: -1, rope: -1, rideT: 0, rideV: 0, rideCd: 0, mover: -1, dropT: 0, hp: MAX_HP, inv: 0, dead: 0,
  };
}
export function newState(L: Level, moves = 0): SimState {
  return {
    t: 0, moves, blobs: [], p: newPlayer(L.start.x, L.start.y),
    bubbles: new Float32Array(L.bubbles.length).fill(NEVER), crumbles: new Float32Array(L.crumbles.length).fill(NEVER),
    killed: new Uint8Array(L.enemies.length), broken: new Uint8Array(L.breakCount + 1),
    taken: new Uint8Array(L.pickups.length), filled: new Uint8Array(L.cores.length),
    clean: new Uint8Array(L.tiles.length), cleanCount: 0,
    checkpoint: -1, faints: 0, sodaOn: false, sodaY: L.soda ? L.soda.startY : 1e9, sodaDone: false,
    scrubbed: new Uint8Array(L.toffees.length), chaseOn: false, chaseX: L.chase ? L.chase.start : 0, chaseDone: false,
    bossOn: false, bossHp: L.boss ? L.boss.hp : 0, bossT: 0, bossN: 0, bossInv: 0, bossX: L.boss ? (L.boss.x + L.boss.x2) / 2 : 0, done: false,
  };
}

export const gateOpen = (S: SimState) => S.bossHp <= 0 && S.filled.every(Boolean);
/** How long a biscuit holds: less and less as the teeth get tougher. */
export const crumbleHold = (L: Level) => CRUMBLE_HOLD - 0.14 * L.heat;
export const crumbleSolid = (S: SimState, i: number, hold = CRUMBLE_HOLD) => {
  const a = S.t - S.crumbles[i];
  return a < hold || a > CRUMBLE_BACK;
};
export const bubbleReady = (S: SimState, i: number) => S.t - S.bubbles[i] > BUBBLE_BACK;

export function step(L: Level, S: SimState, c: Controls, ev: Ev[]) {
  const p = S.p, dt = DT;
  S.t += dt;
  if (S.done) return;
  if (p.dead > 0) { p.dead -= dt; if (p.dead <= 0) respawn(L, S, ev); return; }

  const tile = (tx: number, ty: number): number => {
    if (tx < 0 || tx >= L.w) return SOLID;
    if (ty >= L.h) return EMPTY;
    if (ty < 0) return L.tiles[tx] === SOLID ? SOLID : EMPTY;   // teeth that hang from above go on up
    const i = ty * L.w + tx, t = L.tiles[i];
    return isPlug(t) && S.broken[L.breakGroup[i]] ? EMPTY : t;
  };
  const blocks = (tx: number, ty: number) => { const t = tile(tx, ty); return t === SOLID || isPlug(t); };

  p.coyote -= dt; p.wallCoyote -= dt; p.lock -= dt; p.dashCd -= dt; p.rideCd -= dt; p.dropT -= dt; p.splatJumpT -= dt; p.shotCd -= dt;
  if (p.inv > 0) p.inv -= dt;
  p.jbuf = c.jumpP ? BUFFER : p.jbuf - dt;

  const startDash = () => {
    p.dashT = DASH_TIME; p.dashCd = 0.32; p.canDash = false; p.splat = 0; p.cut = false;
    if (c.dashDir) p.face = c.dashDir; else if (Math.abs(c.x) > 0.3) p.face = Math.sign(c.x);
    p.vx = p.face * DASH; p.vy = 0;
    ev.push({ k: 'dash', x: p.x, y: p.y - 20, v: p.face });
  };

  if (p.zip >= 0 || p.rope >= 0) {
    ride(L, S, c, ev);
  } else {
    // --- Horizontal intent
    const want = p.lock > 0 ? 0 : c.x, coat = p.grounded ? coatUnder(L, S) : 0, sticky = coat > 0 && coat !== FROST;
    let wind = 0, lift = 0;
    if (L.boss?.kind === 'gobbler' && S.bossOn && S.bossHp > 0) { const q = bossNow(L.boss, S); if (q.dizzy && S.bossInv <= 0) wind -= q.dir * 230; }   // the Gobbler breathes in
    for (const g of L.gusts) if (p.x > g.x && p.x < g.x + g.w && p.y > g.y && p.y - HEIGHT < g.y + g.h) { const k = gustPower(g, S.t); wind += g.fx * k; if (g.fy && k > 0.5) { lift = g.fy; for (let x = g.x + T / 4; x < g.x + g.w; x += T / 2) polish(L, S, ev, 0, x, g.y + g.h); } }   // stepping into a jet rinses the enamel it stands on
    if (p.dashT > 0) {
      p.dashT -= dt; p.vx = p.face * DASH; p.vy = 0;
      if (p.dashT <= 0) p.vx = p.face * RUN;
    } else if (p.splat) {
      p.vx *= 1 - 10 * dt;
    } else if (p.lock <= 0) {
      const target = want * RUN * (sticky ? 0.45 : coat === FROST ? 1.3 : 1) + wind;
      const push = want !== 0 && (Math.sign(want) !== Math.sign(p.vx) || Math.abs(p.vx) < Math.abs(target));
      const rate = coat === FROST ? (push ? 900 : want ? 200 : 260) : wind ? 2400 : p.grounded ? (push ? GROUND_ACC : GROUND_DEC) : push ? AIR_ACC : want !== 0 ? 500 : AIR_DEC;
      p.vx = approach(p.vx, target, rate * dt);
      if (coat === FROST) { const t = L.tiles[Math.floor((p.y - 1) / T) * L.w + Math.floor(p.x / T)]; if (isSlope(t)) p.vx = Math.max(-640, Math.min(640, p.vx + (t === 10 || t === 11 || t === 14 ? -900 : 900) * dt)); }
      if (want) p.face = Math.sign(want);
    }

    if (c.dashP && p.canDash && p.dashCd <= 0 && p.dashT <= 0) startDash();

    // --- Splat
    if (c.downP && !p.grounded && !p.splat && p.coyote <= 0) {
      p.splat = 1; p.splatT = 0.13; p.dashT = 0; p.vx *= 0.3; p.vy = -90;
      ev.push({ k: 'splatstart', x: p.x, y: p.y });
    }
    if (p.splat === 1) { p.splatT -= dt; p.vy = -90; if (p.splatT <= 0) { p.splat = 2; p.vy = SPLAT_FALL; } }

    // --- Gravity
    if (p.dashT <= 0 && !p.splat) {
      if (!c.jump && p.vy < 0 && p.cut) { p.vy *= 0.45; p.cut = false; }
      const g = p.vy < 0 ? (Math.abs(p.vy) < 90 && c.jump ? G_UP * 0.55 : G_UP) : G_DOWN;
      p.vy = Math.min(MAX_FALL, p.vy + g * dt);
      p.glide &&= c.jump && !p.grounded && !p.wall;
      if (p.glide && p.vy > 105) p.vy = approach(p.vy, 105, 9000 * dt);
      if (lift) { p.vy = approach(p.vy, lift, 7000 * dt); p.cut = false; p.canDash = p.canDouble = true; }
      if (p.wall && p.vy > SLIDE && !p.grounded) p.vy = approach(p.vy, SLIDE, 5200 * dt);
    }

    // --- Jumps
    if (p.jbuf > 0 && p.dashT <= DASH_TIME - 0.05) {
      if (p.grounded || p.coyote > 0) {
        if (c.y > 0.5 && p.grounded && standingOnLedge(L, S, tile)) { p.dropT = 0.2; p.grounded = false; p.y += 4; p.jbuf = 0; }
        else {
          const big = p.splatJumpT > 0;
          p.vy = big ? -SPLAT_JUMP : sticky ? -JUMP * 0.74 : -JUMP;
          if (sticky) ev.push({ k: 'stuck', x: p.x, y: p.y });
          if (p.dashT > 0) { p.dashT = 0; p.vx = p.face * 520; }
          p.cut = !big; p.jbuf = 0; p.coyote = 0; p.grounded = false; p.slope = false; p.mover = -1; p.splat = 0; p.splatJumpT = 0;
          ev.push({ k: big ? 'splatjump' : 'jump', x: p.x, y: p.y });
        }
      } else if ((p.wall || p.wallCoyote > 0) && !p.splat) {
        const s = p.wall || p.wallSide;
        p.vx = -s * WALL_X; p.vy = -WALL_Y; p.face = -s; p.lock = WALL_LOCK; p.jbuf = 0; p.wallCoyote = 0; p.wall = 0; p.cut = true; p.dashT = 0;
        ev.push({ k: 'walljump', x: p.x + s * HALF_W, y: p.y - 20, v: s });
      } else if (!p.splat && S.moves & DOUBLE && p.canDouble) {
        p.canDouble = false; p.vy = -720; p.cut = true; p.jbuf = 0; p.dashT = 0; p.glide = false; ev.push({ k: 'doublejump', x: p.x, y: p.y });
      } else if (!p.splat && S.moves & GLIDE && c.jumpP) { p.glide = true; ev.push({ k: 'glide', x: p.x, y: p.y }); }
    }

    move(L, S, c, ev, tile, blocks);
  }

  if (S.moves & SHOOT) blobs(L, S, c, ev, tile);
  touch(L, S, ev, tile, c);
  if (L.chase) chase(L, S, ev);
  if (L.boss) boss(L, S, c, ev);

  // --- Rising soda
  if (L.soda) {
    if (!S.sodaOn && !S.sodaDone && p.y < L.soda.triggerY) { S.sodaOn = true; ev.push({ k: 'soda', x: p.x, y: p.y }); }
    if (S.sodaOn && S.sodaY > L.soda.stopY) {
      const far = S.sodaY - p.y > T * 11;
      S.sodaY = Math.max(L.soda.stopY, S.sodaY - L.soda.speed * (far ? 2.2 : 1) * dt);
    }
    if (S.sodaOn && p.y > S.sodaY + 10) die(S, ev);
    // Past the last checkpoint the soda drains, so missed grime below can still be reached.
    if (S.sodaOn && S.checkpoint === L.checkpoints.length - 1) { S.sodaOn = false; S.sodaDone = true; ev.push({ k: 'drain', x: p.x, y: p.y }); }
    if (S.sodaDone) S.sodaY += 700 * dt;
  }
  if (p.y > L.h * T + 60) die(S, ev);
}

/** Paste blobs: fired forwards, they pop plaque and polish the spot they land on. */
function blobs(L: Level, S: SimState, c: Controls, ev: Ev[], tile: (x: number, y: number) => number) {
  const p = S.p;
  if (c.shootP && p.shotCd <= 0 && !p.splat && p.zip < 0 && p.rope < 0) { const f = p.wall ? -p.wall : p.face; p.shotCd = 0.32; S.blobs = [...S.blobs, { x: p.x + f * 20, y: p.y - 24, vx: f * 640 + p.vx * 0.3, vy: -60, age: 0 }]; ev.push({ k: 'shoot', x: p.x + f * 22, y: p.y - 24, v: f }); }
  if (!S.blobs.length) return;
  S.blobs = S.blobs.map(b => ({ ...b, x: b.x + b.vx * DT, y: b.y + b.vy * DT, vy: b.vy + 420 * DT, age: b.age + DT })).filter(b => {
    if (b.age > 0.95) return false;
    const tx = Math.floor(b.x / T), ty = Math.floor(b.y / T), t = tile(tx, ty);
    if (t === GUM) { const g = L.breakGroup[ty * L.w + tx]; S.broken[g] = 1; ev.push({ k: 'melt', i: g, x: b.x, y: b.y }); return false; }
    if (t === SOLID || isPlug(t) || (isSlope(t) && b.y > (ty + 1) * T - slopeHeight(t, b.x / T - tx))) { polish(L, S, ev, 1, b.x - b.vx * DT * 2, (isSlope(t) ? ty : Math.round(b.y / T)) * T); ev.push({ k: 'blobhit', x: b.x, y: b.y }); return false; }
    for (let i = 0; i < L.enemies.length; i++) {
      const e = L.enemies[i]; if (S.killed[i]) continue; const q = enemyPos(e, S.t), ey = e.kind === 'bug' ? q.y : q.y - 18; if (Math.abs(q.x - b.x) > 34 || Math.abs(ey - b.y) > 32) continue;
      if (e.kind === 'crust') ev.push({ k: 'ping', x: b.x, y: b.y }); else { S.killed[i] = 1; ev.push({ k: 'kill', i, x: q.x, y: ey }); } return false;
    }
    if (L.boss && S.bossOn && S.bossHp > 0) { const q = bossNow(L.boss, S), z = BODY[L.boss.kind]; if (z ? Math.abs(q.x - b.x) < z.w + 8 && b.y < q.y && b.y > q.y - z.h : Math.hypot(q.x - b.x, q.y - (L.boss.kind === 'king' ? 54 : 0) - b.y) < 62) { if (L.boss.kind === 'gobbler' && q.dizzy && S.bossInv <= 0) { hitBoss(L, S, ev); return false; } ev.push({ k: 'ping', x: b.x, y: b.y }); return false; } }
    return true;
  });
}

/** The coat on the surface the hero is standing on, if it hasn't been scrubbed off. */
function coatUnder(L: Level, S: SimState) {
  const tx = Math.floor(S.p.x / T); if (tx < 0 || tx >= L.w || S.p.mover >= 0) return 0;
  for (const y of [S.p.y - 1, S.p.y + 2]) { const ty = Math.floor(y / T); if (ty < 0 || ty >= L.h) continue; const k = L.coat[ty * L.w + tx]; if (k) return k === FROST || !S.scrubbed[k - 1] ? k : 0; }
  return 0;
}

function chase(L: Level, S: SimState, ev: Ev[]) {
  const q = L.chase!, p = S.p;
  if (!S.chaseOn) { if (!S.chaseDone && p.x > q.trigger) { S.chaseOn = true; ev.push({ k: 'chase', x: p.x, y: p.y }); } return; }
  S.chaseX += q.speed * (p.x - S.chaseX > T * 13 ? 1.7 : 1) * DT;
  if (S.chaseX > q.stop) { S.chaseOn = false; S.chaseDone = true; ev.push({ k: 'chaseend', x: S.chaseX, y: chaseY(q, S.chaseX) }); return; }
  if (Math.hypot(S.chaseX - p.x, chaseY(q, S.chaseX) - (p.y - HEIGHT / 2)) < q.r + 8 || p.x < S.chaseX - q.r) die(S, ev);
}

const bossNow = (b: NonNullable<Level['boss']>, S: SimState) => bossPos(b, S.bossN, S.bossT, S.bossX);
function hitBoss(L: Level, S: SimState, ev: Ev[]) {
  const b = L.boss!, q = bossNow(b, S), z = BODY[b.kind]; S.bossHp--; S.bossInv = 1.3; ev.push({ k: S.bossHp > 0 ? 'bosshit' : 'bossdie', x: q.x, y: q.y - (z ? z.h / 2 : 40) });
  if (z) S.bossT = Math.max(S.bossT, z.to - 0.3);   // one good hit wakes it up
  if (gateOpen(S)) ev.push({ k: 'gate', x: L.goal.x, y: L.goal.y });
}

function boss(L: Level, S: SimState, c: Controls, ev: Ev[]) {
  const b = L.boss!, p = S.p; if (S.bossHp <= 0 || p.dead > 0) return;
  if (!S.bossOn) { if (p.x > b.x && p.x < b.x2 && p.y > b.y - T * 9 && p.y < b.y + T) { S.bossOn = true; S.bossInv = 0.6; ev.push({ k: 'boss', x: p.x, y: p.y }); } return; }
  const was = bossNow(b, S), z = BODY[b.kind]; S.bossInv -= DT; S.bossT += DT * (1 + L.heat * 0.15 + (b.hp - S.bossHp) / b.hp * 0.5);
  const len = z ? z.cycle : b.kind === 'king' ? KING_CYCLE : QUEEN_CYCLE; if (S.bossT >= len) { S.bossT -= len; S.bossN++; }
  if (b.kind === 'chill' && S.bossT < CHILL.hover) S.bossX = Math.max(b.x + 60, Math.min(b.x2 - 60, S.bossX + Math.max(-300 * DT, Math.min(300 * DT, p.x - S.bossX))));
  const q = bossNow(b, S), my = p.y - HEIGHT / 2; if (was.air && !q.air) ev.push({ k: 'slam', x: b.kind === 'bull' ? q.x + q.dir * 60 : q.x, y: q.y });
  const hit = () => { p.vy = -820; p.splat = 0; p.dashT = 0; p.cut = false; p.canDash = p.canDouble = true; p.grounded = false; hitBoss(L, S, ev); };
  if (z) {
    for (const d of bossShots(b, S.bossN, S.bossT, S.bossX, b.hp - S.bossHp)) if (p.dashT <= 0 && Math.hypot(d.x - p.x, d.y - my) < d.r + 13) hurt(S, ev, Math.sign(p.x - d.x) || 1);
    if (Math.abs(q.x - p.x) > z.w + HALF_W - 5 || p.y < q.y - z.h || p.y - HEIGHT > q.y || S.bossInv > 0) return;
    const above = p.vy > 0 && p.y < q.y - z.h + 36;
    if (q.dizzy && (above || p.splat === 2 || p.dashT > 0)) hit();
    else if (above) { p.vy = c.jump ? -780 : -600; p.splat = 0; p.cut = false; p.canDash = p.canDouble = true; ev.push({ k: 'bounce', x: p.x, y: p.y }); }
    else if (!q.dizzy || b.kind === 'gobbler') hurt(S, ev, Math.sign(p.x - q.x) || 1);
    return;
  }
  if (b.kind === 'queen') {
    for (const d of queenDrops(b, S.bossT)) if (p.dashT <= 0 && Math.hypot(d.x - p.x, d.y - my) < 32) hurt(S, ev, Math.sign(p.x - d.x) || 1);
    if (Math.abs(q.x - p.x) > 58 || Math.abs(q.y - my) > 56 || S.bossInv > 0) return;
    if (p.dashT > 0 || p.splat === 2 || (p.vy > 0 && p.y < q.y + 14)) hit(); else hurt(S, ev, Math.sign(p.x - q.x) || 1);
    return;
  }
  if (q.wave > 0 && p.y > b.y - 34 && p.y < b.y + 20) for (const s of [-1, 1]) if (Math.abs(q.x + s * q.wave - p.x) < 26 && q.x + s * q.wave > b.x && q.x + s * q.wave < b.x2) hurt(S, ev, s);
  if (Math.abs(q.x - p.x) > 74 || p.y < q.y - 112 || p.y - HEIGHT > q.y) return;
  if (q.dizzy && p.splat === 2 && S.bossInv <= 0) hit();
  else if (p.vy > 0 && p.y < q.y - 60) { p.vy = c.jump ? -780 : -600; p.splat = 0; p.cut = false; p.canDash = p.canDouble = true; ev.push({ k: 'bounce', x: p.x, y: p.y }); }
  else if (!q.dizzy && S.bossInv <= 0) hurt(S, ev, Math.sign(p.x - q.x) || 1);
}

function approach(v: number, to: number, by: number) { return v < to ? Math.min(to, v + by) : Math.max(to, v - by); }

function standingOnLedge(L: Level, S: SimState, tile: (x: number, y: number) => number) {
  const p = S.p, ty = Math.floor((p.y + 2) / T);
  let any = p.mover >= 0;
  for (const dx of [-HALF_W + 2, 0, HALF_W - 2]) {
    const t = tile(Math.floor((p.x + dx) / T), ty);
    if (t === SOLID || isPlug(t) || isSlope(t)) return false;
    if (t === ONEWAY) any = true;
  }
  return any;
}

function move(L: Level, S: SimState, c: Controls, ev: Ev[], tile: (x: number, y: number) => number, blocks: (x: number, y: number) => boolean) {
  const p = S.p, dt = DT;
  const was = p.grounded, fallV = p.vy;

  // Ride along with a moving platform.
  if (was && p.mover >= 0) {
    const m = L.movers[p.mover], a = moverPos(m, S.t - dt), b = moverPos(m, S.t);
    p.x += b.x - a.x; p.y = b.y;
  }

  // --- Sideways. Near a slope the lower body is ignored so the crest doesn't catch the hero.
  const cx = Math.floor(p.x / T);
  const nearSlope = isSlope(tile(cx, Math.floor((p.y - 1) / T))) || isSlope(tile(cx, Math.floor((p.y + 6) / T)));
  const lift = nearSlope ? 26 : 2;
  p.x += p.vx * dt;
  p.wall = 0;
  const r0 = Math.floor((p.y - HEIGHT + 2) / T), r1 = Math.floor((p.y - lift) / T);
  const hitSide = (side: number, reach: number) => {
    const tx = Math.floor((p.x + side * (HALF_W + reach)) / T);
    for (let r = r0; r <= r1; r++) if (blocks(tx, r)) return tx;
    return null;
  };
  for (const side of [-1, 1]) {
    const tx = hitSide(side, 0);
    if (tx === null) continue;
    p.x = side < 0 ? (tx + 1) * T + HALF_W + 0.01 : tx * T - HALF_W - 0.01;
    if (Math.sign(p.vx) === side) { p.vx = 0; if (p.dashT > 0) p.dashT = 0; }
  }

  // --- Up and down
  const y0 = p.y;
  p.y += p.vy * dt;
  p.grounded = false; p.slope = false;
  const wasMover = p.mover;
  p.mover = -1;
  if (p.vy < 0) {
    const ty = Math.floor((p.y - HEIGHT) / T);
    const l = Math.floor((p.x - HALF_W + 1) / T), r = Math.floor((p.x + HALF_W - 1) / T);
    const bl = blocks(l, ty), br = blocks(r, ty);
    if (bl || br) {
      // Nudge round a corner rather than bonking on it.
      const over = bl ? (l + 1) * T - (p.x - HALF_W) : p.x + HALF_W - r * T;
      if (bl !== br && over < 13) p.x += bl ? over : -over;
      else { p.y = (ty + 1) * T + HEIGHT; p.vy = 0; }
    }
  } else {
    const reach = was ? 14 : 3;
    const floor = findFloor(L, S, tile, y0 - (was ? 14 : 4), p.y + (was ? reach : 0), y0);
    if (floor) {
      p.y = floor.y; p.grounded = true; p.slope = floor.slope; p.mover = floor.mover;
      if (floor.crumble >= 0 && S.t - S.crumbles[floor.crumble] > CRUMBLE_BACK) {
        S.crumbles[floor.crumble] = S.t;
        ev.push({ k: 'crumble', i: floor.crumble, x: p.x, y: p.y });
      }
      if (p.splat) splatLand(L, S, ev, tile);
      else if (!was) ev.push({ k: 'land', x: p.x, y: p.y, v: fallV });
      p.vy = 0; p.coyote = COYOTE;
      if (p.dashT <= 0) p.canDash = p.canDouble = true;
    } else if (was && wasMover >= 0) p.coyote = COYOTE;
  }

  if (p.grounded) polish(L, S, ev, 0);
  else {
    const mid0 = Math.floor((p.y - HEIGHT * 0.75) / T), mid1 = Math.floor((p.y - 10) / T);
    for (const side of [-1, 1]) {
      const tx = Math.floor((p.x + side * (HALF_W + 3)) / T);
      if (tx < 0 || tx >= L.w) continue;
      if (blocks(tx, mid0) && blocks(tx, mid1)) {
        p.wallCoyote = COYOTE; p.wallSide = side;
        if (c.x * side > 0.3 && p.lock <= 0 && !p.splat) p.wall = side;
      }
    }
  }
}

interface Floor { y: number; slope: boolean; mover: number; crumble: number; }

/** Highest surface under the hero between `top` and `bottom`. One-way surfaces only count from above. */
function findFloor(L: Level, S: SimState, tile: (x: number, y: number) => number, top: number, bottom: number, prev: number): Floor | null {
  const p = S.p;
  let best: Floor | null = null;
  const offer = (y: number, slope = false, mover = -1, crumble = -1) => { if (!best || y < best.y) best = { y, slope, mover, crumble }; };
  const r0 = Math.floor(top / T), r1 = Math.floor(bottom / T);
  const cx = Math.floor(p.x / T);
  for (let r = r0; r <= r1; r++) {
    const t = tile(cx, r);
    if (!isSlope(t)) continue;
    const y = (r + 1) * T - slopeHeight(t, p.x / T - cx);
    if (y >= top && y <= bottom) { offer(y, true); return best; }
  }
  for (const dx of [0, -HALF_W + 2, HALF_W - 2]) {
    const tx = Math.floor((p.x + dx) / T);
    for (let r = r0; r <= r1; r++) {
      const t = tile(tx, r), y = r * T;
      if (y < top || y > bottom) continue;
      if (t === SOLID || isPlug(t)) {
        if (!isSlope(tile(tx, r - 1))) offer(y);
        break;
      }
      if (t === ONEWAY && prev <= y + 1 && p.dropT <= 0) { offer(y); break; }
    }
  }
  if (p.dropT <= 0) {
    for (let i = 0; i < L.movers.length; i++) {
      const m = L.movers[i], a = moverPos(m, S.t);
      if (p.x + HALF_W - 2 < a.x || p.x - HALF_W + 2 > a.x + m.w) continue;
      const before = moverPos(m, S.t - DT);
      if (prev <= before.y + 6 && a.y >= top - 6 && a.y <= bottom + 2) offer(a.y, false, i);
    }
    for (let i = 0; i < L.crumbles.length; i++) {
      const k = L.crumbles[i];
      if (p.x + HALF_W - 2 < k.x || p.x - HALF_W + 2 > k.x + k.w || !crumbleSolid(S, i, crumbleHold(L))) continue;
      if (prev <= k.y + 1 && k.y >= top && k.y <= bottom) offer(k.y, false, -1, i);
    }
  }
  return best;
}

/** Cleans the enamel surface under the hero, plus `r` tiles either side. */
function polish(L: Level, S: SimState, ev: Ev[], r: number, x = S.p.x, y = S.p.y) {
  const tx = Math.floor(x / T), ty = Math.floor((y + 2) / T);
  for (let x = Math.max(0, tx - r); x <= Math.min(L.w - 1, tx + r); x++) {
    for (let y = ty - (r ? 2 : 1); y <= ty + (r ? 2 : 0); y++) {
      if (y < 0 || y >= L.h) continue;
      const i = y * L.w + x;
      const k = L.coat[i]; if (k && k !== FROST && !S.scrubbed[k - 1]) continue;   // toffee has to be splatted off first
      if (L.polishable[i] && !S.clean[i]) {
        S.clean[i] = 1; S.cleanCount++;
        ev.push({ k: 'clean', i, x: (x + 0.5) * T, y: y * T });
      }
    }
  }
}

function splatLand(L: Level, S: SimState, ev: Ev[], tile: (x: number, y: number) => number) {
  const p = S.p;
  p.splat = 0; p.splatJumpT = 0.22; p.vx = 0;
  ev.push({ k: 'splat', x: p.x, y: p.y });
  for (let x = Math.floor(p.x / T) - 1; x <= Math.floor(p.x / T) + 1; x++) for (let y = Math.floor((p.y + 2) / T) - 1; y <= Math.floor((p.y + 2) / T); y++) {
    const k = x >= 0 && x < L.w && y >= 0 && y < L.h ? L.coat[y * L.w + x] : 0; if (!k || k === FROST || S.scrubbed[k - 1]) continue;
    S.scrubbed[k - 1] = 1; const q = L.toffees[k - 1]; ev.push({ k: 'scrub', i: k - 1, x: q.x + q.w / 2, y: p.y }); for (let i = q.x + T / 2; i < q.x + q.w; i += T) polish(L, S, ev, 0, i, p.y);
  }
  const wide = S.moves & WAVE ? 7 : 3; polish(L, S, ev, wide);
  const ty = Math.floor((p.y + 2) / T);
  for (const dx of [-HALF_W, 0, HALF_W]) {
    const tx = Math.floor((p.x + dx) / T);
    if (tile(tx, ty) === ROCK && !(S.moves & WAVE)) ev.push({ k: 'ping', x: p.x, y: p.y });
    if (tile(tx, ty) === TARTAR || (tile(tx, ty) === ROCK && S.moves & WAVE)) {
      const g = L.breakGroup[ty * L.w + tx];
      if (!S.broken[g]) { S.broken[g] = 1; p.grounded = false; ev.push({ k: 'break', i: g, x: p.x, y: p.y }); }
    }
  }
  L.enemies.forEach((e, i) => {
    if (S.killed[i]) return;
    const q = enemyPos(e, S.t);
    if (Math.abs(q.x - p.x) < (wide > 3 ? 260 : 100) && Math.abs(q.y - p.y) < 50) { S.killed[i] = 1; ev.push({ k: 'kill', i, x: q.x, y: q.y - 18 }); }
  });
  L.cores.forEach((k, i) => {
    if (S.filled[i] || Math.abs(k.x - p.x) > 80 || Math.abs(k.y - p.y) > 60) return;
    S.filled[i] = 1;
    ev.push({ k: 'fill', i, x: k.x, y: k.y });
    if (gateOpen(S)) ev.push({ k: 'gate', x: L.goal.x, y: L.goal.y });
  });
}

function ride(L: Level, S: SimState, c: Controls, ev: Ev[]) {
  const p = S.p, dt = DT;
  let vx = 0, vy = 0;
  p.wall = 0; p.grounded = false;
  if (p.zip >= 0) {
    const z = L.zips[p.zip], len = Math.hypot(z.x2 - z.x1, z.y2 - z.y1);
    const ux = (z.x2 - z.x1) / len, uy = (z.y2 - z.y1) / len;
    p.rideV = Math.min(560, p.rideV + 620 * dt);
    p.rideT += p.rideV * dt;
    p.x = z.x1 + ux * p.rideT; p.y = z.y1 + uy * p.rideT + HEIGHT + 6;
    vx = ux * p.rideV; vy = uy * p.rideV; p.face = Math.sign(ux) || 1;
    if (p.rideT >= len - 8) { p.zip = -1; p.rideCd = 0.3; p.vx = vx * 0.9; p.vy = -260; p.coyote = 0; p.canDash = p.canDouble = true; return; }
  } else {
    const r = L.ropes[p.rope], a = ropeEnd(r, S.t - dt), b = ropeEnd(r, S.t);
    p.x = b.x; p.y = b.y + 30;
    vx = (b.x - a.x) / dt; vy = (b.y - a.y) / dt;
    if (Math.abs(c.x) > 0.3) p.face = Math.sign(c.x);
  }
  if (p.jbuf > 0 || c.downP) {
    const leap = p.jbuf > 0;
    p.zip = -1; p.rope = -1; p.rideCd = 0.35; p.jbuf = 0; p.canDash = p.canDouble = true; p.cut = false;
    p.vx = vx * (leap ? 1 : 0.4); p.vy = leap ? -720 + Math.min(0, vy * 0.35) : 40;
    if (leap) ev.push({ k: 'jump', x: p.x, y: p.y });
  }
}

function touch(L: Level, S: SimState, ev: Ev[], tile: (x: number, y: number) => number, c: Controls) {
  const p = S.p, my = p.y - HEIGHT / 2;
  const riding = p.zip >= 0 || p.rope >= 0;

  if (!riding && p.rideCd <= 0 && p.splat !== 2) {
    L.ropes.forEach((r, i) => {
      const e = ropeEnd(r, S.t);
      if (p.rope < 0 && Math.hypot(e.x - p.x, e.y - (p.y - 30)) < 34 && !p.grounded) {
        p.rope = i; p.dashT = 0; p.splat = 0; p.vx = p.vy = 0; p.canDash = p.canDouble = true;
        ev.push({ k: 'grab', x: e.x, y: e.y });
      }
    });
    if (p.rope < 0) L.zips.forEach((z, i) => {
      if (p.zip >= 0 || p.grounded) return;
      const len = Math.hypot(z.x2 - z.x1, z.y2 - z.y1), ux = (z.x2 - z.x1) / len, uy = (z.y2 - z.y1) / len;
      const hx = p.x - z.x1, hy = p.y - HEIGHT - z.y1, along = hx * ux + hy * uy;
      if (along < 0 || along > len - 40 || Math.abs(hx * uy - hy * ux) > 18) return;
      p.zip = i; p.rideT = along; p.rideV = Math.max(260, Math.abs(p.vx)); p.dashT = 0; p.splat = 0; p.vx = p.vy = 0; p.canDash = p.canDouble = true;
      ev.push({ k: 'grab', x: p.x, y: p.y - HEIGHT });
    });
  }

  if (p.zip < 0 && p.rope < 0) {
    L.bubbles.forEach((b, i) => {
      if (!bubbleReady(S, i) || p.vy < -120 || Math.hypot(b.x - p.x, b.y - my) > b.r + 20) return;
      S.bubbles[i] = S.t; p.vy = -JUMP; p.cut = false; p.canDash = p.canDouble = true; p.dashT = 0; p.splat = 0; p.grounded = false; p.coyote = 0;
      ev.push({ k: 'pop', i, x: b.x, y: b.y });
    });
    for (const b of L.brushes) {
      if (p.vy < 0 || p.x + HALF_W < b.x || p.x - HALF_W > b.x + b.w || p.y < b.y - 26 || p.y > b.y + 14) continue;
      p.vy = -b.power * (p.splat ? 1.15 : 1); p.y = b.y - 27; p.splat = 0; p.dashT = 0; p.canDash = p.canDouble = true; p.cut = false; p.grounded = false; p.coyote = 0;
      ev.push({ k: 'bounce', x: p.x, y: b.y });
      // Nobody can stand under a brush, so each bounce scrubs the enamel around it.
      for (let x = b.x - T / 2; x <= b.x + b.w + T / 2; x += T / 2) polish(L, S, ev, 0, x, b.y);
    }
  }

  // --- Hazard tiles
  const x0 = Math.floor((p.x - 9) / T), x1 = Math.floor((p.x + 9) / T);
  for (let tx = x0; tx <= x1; tx++) for (const y of [p.y - 4, p.y - HEIGHT + 8]) {
    const ty = Math.floor(y / T), t = tile(tx, ty);
    if (t === ACID && y > ty * T + 14) { die(S, ev); return; }
    if (t === SPIKE && y > ty * T + 16) hurt(S, ev, 0, -640);
  }

  L.enemies.forEach((e, i) => {
    if (S.killed[i] || p.dead > 0) return;
    if (e.kind === 'sour') {
      const s = sourShot(e, S.t);
      if (s && p.dashT <= 0 && Math.hypot(s.x - p.x, s.y - my) < 24) hurt(S, ev, Math.sign(p.x - s.x) || 1);
    }
    const q = enemyPos(e, S.t);
    const ey = e.kind === 'bug' ? q.y : q.y - 18;
    if (Math.abs(q.x - p.x) > 32 || Math.abs(ey - my) > 34) return;
    const kill = () => { S.killed[i] = 1; ev.push({ k: 'kill', i, x: q.x, y: ey }); };
    if (p.splat === 2) { kill(); return; }
    if (e.kind === 'crust') {
      // Its soft cap only bounces you; it takes a splat to get through.
      if (p.vy > 0 && p.y < ey + 6) { p.vy = c.jump ? -640 : -480; p.cut = true; ev.push({ k: 'bounce', x: q.x, y: ey }); return; }
      if (p.dashT > 0) { p.dashT = 0; p.vx = -p.face * 420; p.vy = -380; p.lock = 0.18; ev.push({ k: 'bounce', x: q.x, y: ey }); return; }
    } else {
      if (p.dashT > 0) { kill(); p.canDash = p.canDouble = true; return; }
      if (p.vy > 0 && p.y < ey + 12) { kill(); p.vy = c.jump ? -800 : -560; p.cut = false; p.canDash = p.canDouble = true; return; }
    }
    if (p.zip < 0) hurt(S, ev, Math.sign(p.x - q.x) || 1);
  });

  L.pickups.forEach((k, i) => {
    if (S.taken[i] || Math.abs(k.x - p.x) > 38 || Math.abs(k.y - my) > 42) return;
    if (k.kind === 'heart') { if (p.hp >= MAX_HP) return; p.hp++; }
    S.taken[i] = 1;
    ev.push({ k: 'pickup', i, x: k.x, y: k.y });
  });
  L.checkpoints.forEach((k, i) => {
    if ((L.cores.length ? i === S.checkpoint : i <= S.checkpoint) || Math.abs(k.x - p.x) > 40 || Math.abs(k.y - p.y) > 90) return;
    S.checkpoint = i; p.hp = MAX_HP;
    ev.push({ k: 'checkpoint', i, x: k.x, y: k.y });
  });
  if (p.dead <= 0 && gateOpen(S) && Math.abs(L.goal.x - p.x) < 44 && Math.abs(L.goal.y - 40 - my) < 60) {
    S.done = true; p.vx = 0; p.zip = p.rope = -1; polish(L, S, ev, 3); sweep(L, S, ev, Math.sign(L.goal.x - p.x) || p.face);
    ev.push({ k: 'goal', x: L.goal.x, y: L.goal.y });
  }
}

/** The golden brush cleans around itself and on behind it, since nobody can walk past it. */
function sweep(L: Level, S: SimState, ev: Ev[], dir: number) {
  let y = Math.round(L.goal.y / T);
  for (let n = 0, x = Math.floor(L.goal.x / T); n < 9; n++, x += dir) { const up = [y, y - 1, y + 1].find(j => x >= 0 && x < L.w && L.polishable[j * L.w + x]); if (up === undefined) return; y = up; polish(L, S, ev, 0, (x + 0.5) * T, y * T); }
}

function hurt(S: SimState, ev: Ev[], dir: number, up = -420) {
  const p = S.p;
  if (p.dead > 0 || (p.inv > 0 && up === -420)) return;
  p.zip = p.rope = -1; p.rideCd = 0.4; p.dashT = 0; p.splat = 0; p.grounded = false; p.coyote = 0; p.cut = false; p.canDash = p.canDouble = true;
  p.vy = up;
  if (dir) { p.vx = dir * 330; p.lock = 0.22; }
  if (p.inv > 0) return;
  p.hp--; p.inv = 1.4;
  ev.push({ k: 'hurt', x: p.x, y: p.y - 20 });
  if (p.hp <= 0) die(S, ev, true);
}

function die(S: SimState, ev: Ev[], already = false) {
  const p = S.p;
  if (p.dead > 0) return;
  if (!already) p.hp--;
  p.dead = 0.75; p.zip = p.rope = -1; p.vx = p.vy = 0; p.dashT = 0; p.splat = 0;
  ev.push({ k: 'die', x: p.x, y: p.y - 20 });
}

function respawn(L: Level, S: SimState, ev: Ev[]) {
  const p = S.p, at = S.checkpoint >= 0 ? L.checkpoints[S.checkpoint] : L.start;
  if (p.hp <= 0) { p.hp = MAX_HP; S.faints++; S.killed.fill(0); if (L.boss && S.bossHp > 0) S.bossHp = L.boss.hp; }
  S.blobs = []; S.bossOn = false; S.bossT = S.bossN = 0; if (L.boss) S.bossX = (L.boss.x + L.boss.x2) / 2;
  Object.assign(p, { x: at.x, y: at.y, vx: 0, vy: 0, dead: 0, inv: 1.2, grounded: true, canDash: true, canDouble: true, glide: false, wall: 0, lock: 0, mover: -1, coyote: 0, jbuf: 0 });
  if (L.soda && S.sodaOn) S.sodaY = Math.max(S.sodaY, Math.min(L.soda.startY, at.y + T * 7));
  if (L.chase && S.chaseOn) { S.chaseX = Math.min(S.chaseX, at.x - T * 11); if (at.x < L.chase.trigger) { S.chaseOn = false; S.chaseX = L.chase.start; } }
  ev.push({ k: 'respawn', x: p.x, y: p.y });
}

