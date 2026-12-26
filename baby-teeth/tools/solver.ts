// Proves each level can be finished by playing it: a best-first search over real game states,
// using the same `step` as the game. Also checks every coin can be reached.
import { Controls, Ev, SimState, newState, step } from '../src/sim';
import { Level, SOLID, T } from '../src/level';
import { incisor } from '../src/levels/incisor';
import { canine } from '../src/levels/canine';
import { molar } from '../src/levels/molar';

const HOLD = 10;
type Move = [x: number, jump: number, dash: number, splat: number, y: number];
const MOVES: Move[] = [];
for (const x of [1, 0, -1]) { MOVES.push([x, 0, 0, 0, 0], [x, 1, 0, 0, 0], [x, 2, 0, 0, 0]); if (x) MOVES.push([x, 0, 1, 0, 0]); }
MOVES.push([0, 0, 0, 1, 0], [0, 1, 0, 0, 1]);

function clone(S: SimState): SimState {
  return { ...S, p: { ...S.p }, bubbles: S.bubbles.slice(), crumbles: S.crumbles.slice(), killed: S.killed.slice(),
    broken: S.broken.slice(), taken: S.taken.slice(), filled: S.filled.slice() };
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
  for (const q of L.bubbles) mark(q.x, q.y);
  for (const m of L.movers) for (let k = 0; k <= 12; k++) for (let x = 0; x < m.w; x += T) mark(m.x + (m.x2 - m.x) * k / 12 + x + 4, m.y + (m.y2 - m.y) * k / 12);
  for (const r of L.ropes) for (let a = -r.amp; a <= r.amp; a += 0.1) mark(r.x + Math.sin(a) * r.len, r.y + Math.cos(a) * r.len);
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

export function search(L: Level, S0: SimState, gx: number, gy: number, done: (S: SimState) => boolean, limit = 400000): Result {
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
    for (let m = 0; m < MOVES.length; m++) {
      const S = clone(n.S), hp = S.p.hp, ev: Ev[] = [];
      if (!play(L, S, m, ev, hp)) continue;
      nodes++;
      const p = S.p, node: Node = { S, f: 0, from: n, m, g: n.g + 1 };
      if (done(S)) return { ok: true, S, moves: path(node), best: { x: p.x / T, y: p.y / T }, nodes };
      const key = `${p.x >> 4},${p.y >> 4},${Math.round(p.vx / 150)},${Math.round(p.vy / 250)},${+p.canDash},${p.zip},${p.rope},${p.splat},${S.broken.join('')},${Math.floor(S.t * 1.5) % 6}`;
      const c = seen.get(key) ?? 0;
      if (c >= 1) continue;
      seen.set(key, c + 1);
      const e = h(S); node.f = e + node.g * 0.06;
      if (e < bestH) { bestH = e; best = node; }
      push(node);
    }
  }
  return { ok: false, S: best.S, moves: path(best), best: { x: best.S.p.x / T, y: best.S.p.y / T }, nodes };
}
export function controlsFor(m: number, i: number): Controls {
  const [x, j, dash, splat, y] = MOVES[m];
  return { x, y, jump: j > 0, jumpP: j === 1 && i === 0, dashP: dash === 1 && i === 0, downP: splat === 1 && i === 0 };
}
function play(L: Level, S: SimState, m: number, ev: Ev[], hp: number) {
  for (let i = 0; i < HOLD; i++) { step(L, S, controlsFor(m, i), ev); if (S.p.hp < hp || S.p.dead > 0) return false; if (S.done) break; }
  return true;
}

/** Ledges to touch on the way, for open climbs where the search needs a nudge. */
const STOPS: Record<string, [number, number][]> = {
  canine: [[19, 121], [27, 118], [18, 115], [10, 113], [4, 110], [24, 98], [28, 95], [22, 92], [6, 88], [16, 79], [24, 77], [28, 74], [7, 63], [26, 51], [7, 35], [14, 28], [9, 18]],
};

/** Full run: cores first (molar), then the goal. */
export function solve(L: Level, clean?: Uint8Array) {
  let S = newState(L); if (clean) S.clean = clean; const moves: number[] = []; const log: string[] = [];
  const order = L.cores.length ? L.cores.map((_, i) => i) : [];
  for (const i of order) {
    const r = search(L, S, L.cores[i].x, L.cores[i].y, s => !!s.filled[i]);
    log.push(`core ${i}: ${r.ok ? 'ok' : `STUCK near ${r.best.x.toFixed(1)},${r.best.y.toFixed(1)}`} (${r.nodes} states)`);
    if (!r.ok) return { ok: false, moves: moves.concat(r.moves), log, t: S.t };
    S = r.S; moves.push(...r.moves);
  }
  for (const [x, y] of STOPS[L.id] ?? []) {
    const r = search(L, S, x * T, y * T, s => s.p.grounded && Math.abs(s.p.y - y * T) < 4 && Math.abs(s.p.x - x * T) < 150);
    if (!r.ok) { log.push(`ledge ${x},${y}: STUCK near ${r.best.x.toFixed(1)},${r.best.y.toFixed(1)} (${r.nodes} states)`); return { ok: false, moves: moves.concat(r.moves), log, t: S.t }; }
    log.push(`ledge ${x},${y}: ok (${r.nodes} states)`);
    S = r.S; moves.push(...r.moves);
  }
  if (!order.length && !STOPS[L.id]) for (let i = 0; i < L.checkpoints.length; i++) {
    const r = search(L, S, L.checkpoints[i].x, L.checkpoints[i].y, s => s.checkpoint >= i);
    log.push(`checkpoint ${i}: ${r.ok ? 'ok' : `STUCK near ${r.best.x.toFixed(1)},${r.best.y.toFixed(1)}`} (${r.nodes} states)`);
    if (!r.ok) return { ok: false, moves: moves.concat(r.moves), log, t: S.t };
    S = r.S; moves.push(...r.moves);
  }
  const r = search(L, S, L.goal.x, L.goal.y, s => s.done);
  log.push(`goal: ${r.ok ? 'ok' : `STUCK near ${r.best.x.toFixed(1)},${r.best.y.toFixed(1)}`} (${r.nodes} states, ${r.S.t.toFixed(1)}s run)`);
  return { ok: r.ok, moves: moves.concat(r.moves), log, t: r.S.t };
}

export const levels = [incisor, canine, molar];
export function checkCoins(L: Level) {
  const out: string[] = []; let ok = true;
  L.pickups.forEach((k, i) => {
    if (k.kind !== 'coin') return;
    // Start from the nearest checkpoint that comes before it, as a player would.
    let hit: Result | null = null, from = -2;
    const spots = [-1, ...L.checkpoints.keys()].sort((a, b) => dist(a) - dist(b));
    function dist(c: number) { const q = c < 0 ? L.start : L.checkpoints[c]; return Math.hypot(q.x - k.x, q.y - k.y); }
    for (const c of spots.slice(0, 3)) {
      const S = newState(L), q = c < 0 ? L.start : L.checkpoints[c];
      S.checkpoint = c; S.p.x = q.x; S.p.y = q.y;
      const r = search(L, S, k.x, k.y, s => !!s.taken[i], 150000);
      if (r.ok) { hit = r; from = c; break; }
      hit ??= r;
    }
    ok &&= hit!.ok;
    out.push(`coin at ${k.x / T},${k.y / T}: ${hit!.ok ? `ok from ${from < 0 ? 'start' : 'checkpoint ' + from}` : `UNREACHED, best ${hit!.best.x.toFixed(1)},${hit!.best.y.toFixed(1)}`}`);
  });
  return { ok, out };
}
