// Proves each level can be finished by playing it: a best-first search over real game states,
// using the same `step` as the game. Also checks every coin can be reached.
import { ALL_MOVES, Controls, Ev, SimState, newState, step } from '../src/sim';
import { Gate, Level, SOLID, T } from '../src/level';
import { levels } from '../src/levels';
import { movesAt } from '../src/moves';
export { levels };
/** The moves a player has on first reaching a level. */
export const knownIn = (L: Level) => movesAt(levels.findIndex(f => f().id === L.id));

const HOLD = 10;
type Move = [x: number, jump: number, dash: number, splat: number, y: number, shoot?: number];
const MOVES: Move[] = [];
for (const x of [1, 0, -1]) { MOVES.push([x, 0, 0, 0, 0], [x, 1, 0, 0, 0], [x, 2, 0, 0, 0]); if (x) MOVES.push([x, 0, 1, 0, 0]); }
MOVES.push([0, 0, 0, 1, 0], [0, 1, 0, 0, 1]);
// Firing comes last, so it can be left out until the paste shot is known.
const SHOTS = MOVES.push([1, 0, 0, 0, 0, 1], [-1, 0, 0, 0, 0, 1], [0, 0, 0, 0, 0, 1]) - 3;

function clone(S: SimState): SimState {
  return { ...S, p: { ...S.p }, bubbles: S.bubbles.slice(), crumbles: S.crumbles.slice(), killed: S.killed.slice(),
    broken: S.broken.slice(), taken: S.taken.slice(), filled: S.filled.slice(), scrubbed: S.scrubbed.slice() };
}
/**
 * Rough cost to reach the goal from every tile. Climbing through open air with nothing to
 * stand on or push off is expensive, which steers the search towards real routes.
 */
function field(L: Level, gx: number, gy: number) {
  const { w, h } = L, hold = new Uint8Array(w * h);
  const mark = (x: number, y: number) => { const i = Math.floor(y / T) * w + Math.floor(x / T); if (i >= 0 && i < hold.length) hold[i] = 1; };
  for (let i = 0; i < hold.length; i++) if (L.tiles[i] && L.tiles[i] !== 4 && L.tiles[i] !== 5) hold[i] = 1;
  for (const q of [...L.crumbles, ...L.brushes]) for (let x = q.x; x < q.x + q.w; x += T) mark(x + 4, q.y);
  for (const q of L.brushes) for (let y = q.y - q.power ** 2 / 4000; y < q.y; y += T) mark(q.x + q.w / 2, y);
  for (const q of L.bubbles) mark(q.x, q.y);
  for (const m of L.movers) for (let k = 0; k <= 12; k++) for (let x = 0; x < m.w; x += T) mark(m.x + (m.x2 - m.x) * k / 12 + x + 4, m.y + (m.y2 - m.y) * k / 12);
  for (const r of L.ropes) for (let a = -r.amp; a <= r.amp; a += 0.1) mark(r.x + Math.sin(a) * r.len, r.y + Math.cos(a) * r.len);
  for (const q of L.gusts) if (q.fy) for (let y = q.y + 4; y < q.y + q.h; y += T) for (let x = q.x + 4; x < q.x + q.w; x += T) mark(x, y);
  for (const z of L.zips) for (let k = 0; k <= 60; k++) mark(z.x1 + (z.x2 - z.x1) * k / 60, z.y1 + (z.y2 - z.y1) * k / 60);
  const climb = (x: number, y: number) => {
    for (let r = 0; r <= 4; r++) for (const dx of [0, -1, 1]) if (x + dx >= 0 && x + dx < w && hold[(y + r) * w + x + dx]) return 1;
    return 25;
  };
  const d = new Float32Array(w * h).fill(1e9), rings: number[][] = [[Math.floor((gy - 10) / T) * w + Math.floor(gx / T)]];
  d[rings[0][0]] = 0;
  for (let c = 0; c < rings.length; c++) for (const k of rings[c] ?? []) {
    if (d[k] !== c) continue;
    const x = k % w, y = (k / w) | 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy, n = ny * w + nx;
      if (nx < 0 || ny < 0 || nx >= w || ny >= h || L.tiles[n] === SOLID) continue;
      const e = c + (dy === 1 ? climb(x, y) : 1);
      if (e < d[n]) { d[n] = e; (rings[e] ??= []).push(n); }
    }
  }
  return d;
}
interface Node { S: SimState; f: number; from: Node | null; m: number; g: number; }
export interface Result { ok: boolean; S: SimState; moves: number[]; best: { x: number; y: number }; nodes: number; }

/** `patience` weighs the moves used so far: low rushes at the target, 1 tries every way across a gap and takes no notice of the clock. */
export function search(L: Level, S0: SimState, gx: number, gy: number, done: (S: SimState) => boolean, limit = 400000, plain = false, patience = 0.06): Result {
  const d = field(L, gx, gy);
  const h = (S: SimState) => {
    const x = S.p.x / T, y = (S.p.y - 10) / T;
    const v = d[Math.max(0, Math.min(L.h - 1, Math.floor(y))) * L.w + Math.max(0, Math.min(L.w - 1, Math.floor(x)))];
    return v > 1e8 ? 400 : v;
  };
  const buckets: Node[][] = [];
  const push = (n: Node) => { const b = Math.max(0, Math.floor(n.f * 2)); (buckets[b] ??= []).push(n); };
  const root: Node = { S: clone(S0), f: 0, from: null, m: -1, g: 0 };
  root.f = h(root.S); push(root);
  const seen = new Map<string, number>();
  let best = root, bestH = root.f, nodes = 0, turn = 1, seed = 7;
  const path = (n: Node) => { const m: number[] = []; for (let k: Node | null = n; k && k.m >= 0; k = k.from) m.push(k.m); return m.reverse(); };
  while (nodes < limit) {
    let bi = buckets.findIndex(b => b && b.length);
    if (bi < 0) break;
    // Every third pick comes from anywhere, so a tempting dead end can't swallow the whole search.
    if (turn++ % 3 === 0) {
      const live: number[] = [];
      buckets.forEach((b, i) => { if (b.length) live.push(i); });
      bi = live[(seed = (seed * 1103515245 + 12345) & 0x7fffffff) % live.length];
    }
    const n = buckets[bi].pop()!;
    for (let m = 0; m < (n.S.moves & 2 ? MOVES.length : SHOTS); m++) {
      if (plain && (MOVES[m][2] || MOVES[m][3] || MOVES[m][5])) continue;   // walking and jumping only
      const S = clone(n.S), hp = S.p.hp, ev: Ev[] = [];
      if (!play(L, S, m, ev, hp)) continue;
      nodes++;
      const p = S.p, node: Node = { S, f: 0, from: n, m, g: n.g + 1 };
      if (done(S)) return { ok: true, S, moves: path(node), best: { x: p.x / T, y: p.y / T }, nodes };
      const key = `${p.x >> 4},${p.y >> 4},${Math.round(p.vx / 150)},${Math.round(p.vy / 250)},${+p.canDash},${p.zip},${p.rope},${p.splat},${+p.canDouble},${+p.glide},${S.broken.join('')},${S.scrubbed.join('')},${S.bossHp},${S.bossOn ? `b${S.bossN % 2}${Math.floor(S.bossT * 2)}` : patience > 0.5 ? 0 : Math.floor(S.t * 1.5) % 6}`;
      const c = seen.get(key) ?? 0;
      if (c >= 1) continue;
      seen.set(key, c + 1);
      const e = h(S); node.f = e + node.g * patience;
      if (e < bestH) { bestH = e; best = node; }
      push(node);
    }
  }
  return { ok: false, S: best.S, moves: path(best), best: { x: best.S.p.x / T, y: best.S.p.y / T }, nodes };
}
export function controlsFor(m: number, i: number): Controls {
  const [x, j, dash, splat, y, shoot] = MOVES[m];
  return { x, y, jump: j > 0, jumpP: j === 1 && i === 0, dashP: dash === 1 && i === 0, downP: splat === 1 && i === 0, shootP: !!shoot && i === 0 };
}
function play(L: Level, S: SimState, m: number, ev: Ev[], hp: number) {
  for (let i = 0; i < HOLD; i++) { step(L, S, controlsFor(m, i), ev); if (S.p.hp < hp || S.p.dead > 0) return false; if (S.done) break; }
  return true;
}

/** Full run: cores first (molar), then the goal. */
export function solve(L: Level, clean?: Uint8Array) {
  let S = newState(L, knownIn(L)); if (clean) S.clean = clean; const moves: number[] = []; const log: string[] = [];
  const land = (x: number, y: number, limit: number, patience: number) => { const r = search(L, S, x, y, s => s.p.grounded && Math.abs(s.p.x - x) < T * 1.6 && Math.abs(s.p.y - y) < T * 0.6, limit, false, patience); if (r.ok) { S = r.S; moves.push(...r.moves); } return r; };
  /** Places that need a move are taken on their own: up to the near side, then across. */
  const cross = (g: Gate) => {
    const at = `gate ${(g.x1 / T).toFixed(1)},${g.y1 / T}`; let r = land(g.x1, g.y1, 400000, 0.06); if (!r.ok) { log.push(`${at}: NOT REACHED, best ${r.best.x.toFixed(1)},${r.best.y.toFixed(1)}`); return false; }
    const restless = L.movers.some(m => m.x > g.x1 && m.x < g.x2 && (m.x !== m.x2 || m.y !== m.y2));
    if (g.via) r = land(g.via.x, g.via.y, 200000, 1); if (r.ok) for (const k of [restless ? 0.5 : 1, 0.3]) if ((r = land(g.x2, g.y2, 400000, k)).ok) break;
    log.push(`${at}: ${r.ok ? 'ok' : 'STUCK'}`); return r.ok;
  };
  const visit = (stops: [number, number][]) => stops.every(([x, y]) => {
    const g = L.gates.find(q => Math.abs(q.x2 - x * T) < 1 && Math.abs(q.y2 - y * T) < 1 && L.route); if (g) return cross(g);
    const r = search(L, S, x * T, y * T, s => s.p.grounded && Math.abs(s.p.y - y * T) < 4 && Math.abs(s.p.x - x * T) < 150);
    log.push(`ledge ${x},${y}: ${r.ok ? 'ok' : `STUCK near ${r.best.x.toFixed(1)},${r.best.y.toFixed(1)}`} (${r.nodes} states)`);
    if (r.ok) S = r.S; moves.push(...r.moves); return r.ok;
  });
  const order = L.cores.map((_, i) => i);
  for (const i of order) {
    if (!visit(L.way?.[i] ?? [])) return { ok: false, moves, log, t: S.t };
    const r = search(L, S, L.cores[i].x, L.cores[i].y, s => !!s.filled[i]);
    log.push(`core ${i}: ${r.ok ? 'ok' : `STUCK near ${r.best.x.toFixed(1)},${r.best.y.toFixed(1)}`} (${r.nodes} states)`);
    if (!r.ok) return { ok: false, moves: moves.concat(r.moves), log, t: S.t };
    S = r.S; moves.push(...r.moves);
  }
  if (!visit(L.route ?? [])) return { ok: false, moves, log, t: S.t };
  if (!order.length && !L.route) for (const [i] of [...L.checkpoints.map((q, i) => [i, q.x]), ...L.gates.map((g, i) => [-1 - i, g.x1])].sort((a, b) => a[1] - b[1])) {
    if (i < 0) { if (cross(L.gates[-1 - i])) continue; return { ok: false, moves, log, t: S.t }; }
    const r = search(L, S, L.checkpoints[i].x, L.checkpoints[i].y, s => s.checkpoint >= i);
    log.push(`checkpoint ${i}: ${r.ok ? 'ok' : `STUCK near ${r.best.x.toFixed(1)},${r.best.y.toFixed(1)}`} (${r.nodes} states)`);
    if (!r.ok) return { ok: false, moves: moves.concat(r.moves), log, t: S.t };
    S = r.S; moves.push(...r.moves);
  }
  while (S.bossHp > 0) {
    const b = L.boss!, hp = S.bossHp, r = search(L, S, (b.x + b.x2) / 2, b.y, s => s.bossHp < hp);
    log.push(`boss hit ${b.hp - hp + 1}: ${r.ok ? 'ok' : 'STUCK'} (${r.nodes} states)`);
    if (!r.ok) return { ok: false, moves: moves.concat(r.moves), log, t: S.t };
    S = r.S; moves.push(...r.moves);
  }
  const r = search(L, S, L.goal.x, L.goal.y, s => s.done);
  log.push(`goal: ${r.ok ? 'ok' : `STUCK near ${r.best.x.toFixed(1)},${r.best.y.toFixed(1)}`} (${r.nodes} states, ${r.S.t.toFixed(1)}s run)`);
  return { ok: r.ok, moves: moves.concat(r.moves), log, t: r.S.t };
}

export function checkCoins(L: Level) {
  const out: string[] = [], known = knownIn(L); let ok = true;
  L.pickups.forEach((k, i) => {
    if (k.kind !== 'coin' && k.kind !== 'life') return;
    // Start from the nearest checkpoint that comes before it, as a player would.
    let hit: Result | null = null, from = -2;
    const spots = [-1, ...L.checkpoints.keys()].sort((a, b) => dist(a) - dist(b));
    function dist(c: number) { const q = c < 0 ? L.start : L.checkpoints[c]; return Math.hypot(q.x - k.x, q.y - k.y); }
    for (const c of spots.slice(0, 3)) {
      const S = newState(L, k.kind === 'life' ? ALL_MOVES : known), q = c < 0 ? L.start : L.checkpoints[c];
      S.checkpoint = c; S.p.x = q.x; S.p.y = q.y;
      const r = search(L, S, k.x, k.y, s => !!s.taken[i], 150000);
      if (r.ok) { hit = r; from = c; break; }
      hit ??= r;
    }
    ok &&= hit!.ok;
    out.push(`${k.kind} at ${k.x / T},${k.y / T}: ${hit!.ok ? `ok from ${from < 0 ? 'start' : 'checkpoint ' + from}` : `UNREACHED, best ${hit!.best.x.toFixed(1)},${hit!.best.y.toFixed(1)}`}`);
  });
  return { ok, out };
}

/** Every mint must be collectable with the moves known by then. Anything picked up during one search counts for all. */
export function checkMints(L: Level) {
  const got = new Uint8Array(L.pickups.length), missed: string[] = [], known = knownIn(L);
  L.pickups.forEach((k, i) => {
    if (k.kind !== 'mint' || got[i]) return;
    const spots = [L.start, ...L.checkpoints].map((q, c) => ({ q, c: c - 1 })).sort((a, b) => Math.hypot(a.q.x - k.x, a.q.y - k.y) - Math.hypot(b.q.x - k.x, b.q.y - k.y));
    for (const { q, c } of spots.slice(0, 3)) {
      const S = newState(L, known); S.checkpoint = c; S.p.x = q.x; S.p.y = q.y;
      search(L, S, k.x, k.y, s => { for (let j = 0; j < got.length; j++) if (s.taken[j]) got[j] = 1; return !!got[i]; }, 250000);
      if (got[i]) return;
    }
    missed.push(`${(k.x / T).toFixed(1)},${(k.y / T).toFixed(1)}`);
  });
  return missed;
}
