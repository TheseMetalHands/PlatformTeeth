// A bot that proves a level fair. From every place it can stand it tries running, jumping, dashing,
// gliding, wall jumping and splatting in many directions, using the real game rules, until nothing new turns up.
import type { Level } from '../src/level';
import { CAPE, Controls, DASH2, DOUBLE, Ev, SHOOT, State, newState, step } from '../src/sim';

interface Node { x: number; y: number; z: number; t: number; /** Standing on something that moves. */ moving: boolean; out: Set<number>; from: number; }
type Plan = (S: State, k: number, m: { air: number; walls: number }) => Controls;
const HEADS = 12, key = (x: number, y: number, z: number) => `${Math.round(x / 1.25)},${Math.round(y / 0.8)},${Math.round(z / 1.25)}`;

/** Races the bot's own route against rising coffee, for a player `slow` times slower. Returns the closest call in units. */
function chase(L: Level, nodes: Node[]) {
  const F = L.flood; if (!F) return []; const cup = L.checkpoints[L.checkpoints.length - 1], end = nodes.findIndex(n => Math.hypot(n.x - cup.x, n.y - cup.y, n.z - cup.z) < 2.5); if (end < 0) return []; const path: Node[] = [], set = F.cup === undefined ? null : L.checkpoints[F.cup]; for (let i = end; i >= 0; i = nodes[i].from) path.unshift(nodes[i]);
  // Set off by a cup: the race is the shortest way on from there, at a jogging pace
  if (set) { const a = nodes.findIndex(n => Math.hypot(n.x - set.x, n.y - set.y, n.z - set.z) < 2.5), from = new Map([[a, -1]]), q = [a]; for (const i of q) for (const j of nodes[i].out) if (!from.has(j)) { from.set(j, i); q.push(j); } path.length = 0; for (let i = end; i >= 0; i = from.get(i) ?? -1) path.unshift({ ...nodes[i] }); path.forEach((n, i) => { const m = path[i - 1]; n.t = m ? m.t + Math.max(0.6, Math.hypot(n.x - m.x, n.y - m.y, n.z - m.z) / 5.5) : 0; }); }
 
  return [1, 1.5, 2, 2.5, 3].map(slow => { let y = F.from, gap = 99, on = !!set; for (let i = 1; i < path.length; i++) { on ||= path[i].y > F.trigger; if (!on) continue; const time = (path[i].t - path[i - 1].t) * slow; for (let s = 0; s < time; s += 0.05) y = Math.min(F.to, y + F.speed * (path[i].y - y > 13 ? 2.4 : 1) * 0.05); gap = Math.min(gap, path[i].y - y); } return `${slow}x slower: ${gap.toFixed(1)}`; });
}

/** `moves` are the ones the player has, as bits. `from` starts the search at places reached earlier instead of the start; `stop` ends it early. */
export function explore(L: Level, max = 6000, moves = 0, from?: Node[], stop?: (S: State, goal: boolean) => boolean) {
  const S = newState(L, moves), has = (b: number) => (moves & b) === b; S.killed.fill(1); if (S.boss) { S.boss.hp = 0; S.boss.mood = 'gone'; } const nodes: Node[] = [], seen = new Map<string, number>(), queue: number[] = [], taken = new Set<number>(), filled = new Set<number>(); let cur = -1, goal = false, goalNode = -1;
  const add = (x: number, y: number, z: number, t: number) => { const k = key(x, y, z), o = seen.get(k); if (o !== undefined) return o; seen.set(k, nodes.length); nodes.push({ x, y, z, t, moving: S.p.mover >= 0, out: new Set(), from: cur }); queue.push(nodes.length - 1); return nodes.length - 1; };
  if (from) for (const n of from) add(n.x, n.y, n.z, n.t); else add(L.start.x, L.start.y, L.start.z, 0); const flood = L.flood; (L as { flood: unknown }).flood = null;
  const none = { jump: false, jumpP: false, dashP: false, splatP: false };
  const go = (a: number, m: number, f: Partial<Controls>): Controls => ({ x: Math.sin(a) * m, z: Math.cos(a) * m, ...none, ...f });
  /** Runs and jumps, pressing jump again at `j` and dash at `d`; the last jump is held, for the cape. */
  const leap = (a: number, j: number[], d: number[] = []): Plan => (_, k) => go(a, 1, { jump: !j.includes(k + 1), jumpP: k === 0 || j.includes(k), dashP: d.includes(k) });
  const plans = (a: number): Plan[] => [
    (_, k) => go(a, k < 26 ? 1 : 0, {}),
    leap(a, []),
    (_, k) => go(a, k < 40 ? 0.5 : 0, { jump: k < 12, jumpP: k === 0 }),
    leap(a, [], [46]), leap(a, [], [90]),
    (S, _k, m) => { const w = !!S.p.wall; if (w && S.p.vy < 4) { m.walls++; return go(a + (m.walls % 2) * Math.PI, 1, { jump: true, jumpP: true }); } return go(a + (m.walls % 2) * Math.PI, 1, { jump: true, jumpP: m.air === 0 }); },
    ...(has(DOUBLE) ? [leap(a, [50]), leap(a, [80], [40]), leap(a, [60], [110]), (_: State, k: number) => go(a, k < 60 ? 0.35 : 0.9, { jump: k !== 49, jumpP: k === 0 || k === 50 })] : []),
    ...(has(DOUBLE | CAPE) ? [leap(a, [50, 100]), leap(a, [70, 140], [40]), leap(a, [60, 160], [115])] : []),
    ...(has(DOUBLE | CAPE | DASH2) ? [leap(a, [60, 170], [40, 120]), leap(a, [60, 180], [110, 140])] : []),
    ...(has(SHOOT) && L.plugs.some((q, i) => q.by === 'shot' && !S.broken[i]) ? [(_: State, k: number) => ({ ...go(a, k < 2 ? 0.3 : 0, {}), shootP: k === 3 })] : []),
  ];
  // Air rising: open the cape in the column, ride it to the top, then set off.
  const lift = (a: number, chain: boolean): Plan => { let up = false; const used = new Set<object>(); return (S, k) => { const p = S.p; if (k === 0) used.clear(); if (up && chain) { const more = L.winds.find(q => q.vy && !used.has(q) && q.y1 > p.y + 1 && q.y0 < p.y && Math.hypot(p.x - (q.x0 + q.x1) / 2, p.z - (q.z0 + q.z1) / 2) < 9); if (more) up = false; } const w = L.winds.find(q => q.vy && !used.has(q) && Math.abs(p.x - (q.x0 + q.x1) / 2) < 9 && Math.abs(p.z - (q.z0 + q.z1) / 2) < 9 && p.y < q.y1 && p.y > q.y0 - 5); if (k === 0) up = false; if (!w || up) return go(a, 1, { jump: true, jumpP: !p.gliding && k % 12 === 0 }); const dx = (w.x0 + w.x1) / 2 - p.x, dz = (w.z0 + w.z1) / 2 - p.z, d = Math.hypot(dx, dz); if (p.y > w.y1 - 1.7) { up = true; used.add(w); } return { ...go(d > 0.5 ? Math.atan2(dx, dz) : 0, d > 0.5 ? Math.min(1, d) : 0, {}), jump: true, jumpP: k === 0 || (!p.gliding && k % 12 === 11) }; }; };
  const still: Plan[] = [...(has(DOUBLE) ? [((_, k) => go(0, 0, { jump: k !== 49, jumpP: k === 0 || k === 50, splatP: k === 100 })) as Plan] : []), (_, k) => go(0, 0, { jump: true, jumpP: k === 0, splatP: k === 45 }), (_, k) => go(0, 0, { splatP: false, jumpP: k === 0, jump: true }), (_, k) => go(0, k < 150 ? 0 : 0, {})];
  let ev: Ev[] = [];
  const run = (n: Node, i: number, plan: Plan, minTicks: number, heading: number) => {
    const p = S.p; const off = (heading * 7 % 3) * 0.9; S.t = n.t + off; S.done = false; S.crumbles.fill(-100); S.bubbles.fill(-100); S.shots = []; S.safe = [n.x, n.y, n.z];
    Object.assign(p, { x: n.x, y: n.y, z: n.z, vx: 0, vy: 0, vz: 0, grounded: true, coyote: 0, jbuf: 0, cut: false, canDash: true, canDash2: true, canDouble: true, slick: false, spinT: 0, spinCd: 0, dashT: 0, dashCd: 0, gliding: false, glide: 1, wall: null, wallCoyote: 0, lastWall: null, wallRun: 0, lock: 0, splat: 0, zip: -1, rideCd: 0, mover: -1, hp: 3, inv: 0, dead: 0, still: 0, splatJumpT: 0 });
    // Stand on whatever moves here for a moment so it carries us
    for (let i = 0; i < 24; i++) { step(L, S, go(0, 0, {}), ev); if (S.p.grounded && i) break; if (i === 23) n.moving = true; } // too steep to stand on: you only slide off
    const drop = [0, 60, 110, 160][Math.round(heading * 1.91 + i) % 4]; let ride = 0, left = false, base = 0, glideAt = -1; const m = { air: 0, walls: 0 };
    for (let k = 0; k < 1000; k++) {
      let c = plan(S, k - base, m);
      if (S.p.zip >= 0) { ride ||= k; const off = drop > 0 && k - ride > drop; left = true; c = go(heading, 1, { jump: off, jumpP: off }); glideAt = k + 30; } else if (glideAt >= 0) c = go(heading, 1, { jump: k > glideAt, jumpP: k === glideAt + 1 });
      ev = []; step(L, S, c, ev); m.air++; if (!S.p.grounded) left = true;
      for (const e of ev) { if (e.k === 'die' || e.k === 'hurt') return; if (e.k === 'bounce' || e.k === 'pop') { base = k; if (glideAt < 0) glideAt = -1; } if (e.k === 'goal') { goal = true; } }
      if (S.p.dead > 0) return;
      if (S.done) { S.done = false; }
      if (S.p.grounded && !S.p.splat && k > minTicks && (left || k > 30)) { const j = add(S.p.x, S.p.y, S.p.z, S.t - off); n.out.add(j); if (goal && goalNode < 0) goalNode = j; if (S.p.mover >= 0 || k > 160) return; return; }
    }
  };
  while (queue.length && nodes.length < max) {
    if (stop?.(S, goal)) break; const i = queue.shift()!, n = nodes[i]; cur = i;
    for (let h = 0; h < HEADS; h++) { const a = (h + (i % 3) / 3) / HEADS * Math.PI * 2; for (const q of plans(a)) run(n, i, q, 12, a); if (has(CAPE) && L.winds.some(w => w.vy && Math.abs(n.x - (w.x0 + w.x1) / 2) < 9 && Math.abs(n.z - (w.z0 + w.z1) / 2) < 9)) { run(n, i, lift(a, false), 12, a); run(n, i, lift(a, true), 12, a); } }
    for (const q of still) run(n, i, q, 140, 0);
  }
  // The last cavity may be filled after the bot has been past the goal, so it looks in again
  if (!goal) nodes.slice().forEach((n, i) => { if (!goal && Math.hypot(n.x - L.goal.x, n.y - L.goal.y, n.z - L.goal.z) < 7) { cur = i; for (let h = 0; h < HEADS; h++) for (const q of plans(h / HEADS * Math.PI * 2)) run(n, i, q, 12, h / HEADS * Math.PI * 2); } });
  (L as { flood: unknown }).flood = flood;
  // Anywhere from which the goal can't be reached again is a trap
  const back = nodes.map(() => [] as number[]); nodes.forEach((n, i) => n.out.forEach(j => back[j]?.push(i))); const st = nodes.flatMap((n, i) => i === goalNode || Math.hypot(n.x - L.goal.x, n.y - L.goal.y, n.z - L.goal.z) < 2.5 ? [i] : []), ok = new Set(st); while (st.length) for (const j of back[st.pop()!] ?? []) if (!ok.has(j)) { ok.add(j); st.push(j); }
  const M = L.mesh, missed = [...M.spots].filter(i => !S.clean[i]); const group = new Map<string, number>(); for (const i of missed) { const k = [0, 1, 2].map(a => Math.round(M.pos[i * 3 + a] / 4) * 4).join(','); group.set(k, (group.get(k) ?? 0) + 1); }
  return { state: S, nodes: nodes.length, goal, filled: [...S.filled], polish: S.cleanCount / M.spots.length, missed: [...group], notTaken: L.pickups.filter((_, i) => !S.taken[i]), traps: nodes.filter((_, i) => !ok.has(i) && !nodes[i].moving && i < max - 1), far: nodes, chase: chase(L, nodes), full: !queue.length };
}
