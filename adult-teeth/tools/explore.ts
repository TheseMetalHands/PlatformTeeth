// A bot that proves a level fair. From every place it can stand it tries running, jumping, dashing,
// gliding, wall jumping and splatting in many directions, using the real game rules, until nothing new turns up.
import type { Level } from '../src/level';
import { Controls, DT, Ev, State, newState, step } from '../src/sim';

interface Node { x: number; y: number; z: number; t: number; /** Standing on something that moves. */ moving: boolean; out: Set<number>; from: number; }
type Plan = (S: State, k: number, m: { air: number; walls: number }) => Controls;
const HEADS = 12, key = (x: number, y: number, z: number) => `${Math.round(x / 1.25)},${Math.round(y / 0.8)},${Math.round(z / 1.25)}`;

/** Races the bot's own route against rising coffee, for a player `slow` times slower. Returns the closest call in units. */
function chase(L: Level, nodes: Node[]) {
  const F = L.flood; if (!F) return []; const cup = L.checkpoints[L.checkpoints.length - 1], end = nodes.findIndex(n => Math.hypot(n.x - cup.x, n.y - cup.y, n.z - cup.z) < 2.5); if (end < 0) return []; const path: Node[] = []; for (let i = end; i >= 0; i = nodes[i].from) path.unshift(nodes[i]);
  return [1, 1.5, 2, 2.5, 3].map(slow => { let y = F.from, gap = 99, on = false; for (let i = 1; i < path.length; i++) { on ||= path[i].y > F.trigger; if (!on) continue; const time = (path[i].t - path[i - 1].t) * slow; for (let s = 0; s < time; s += 0.05) y = Math.min(F.to, y + F.speed * (path[i].y - y > 13 ? 2.4 : 1) * 0.05); gap = Math.min(gap, path[i].y - y); } return `${slow}x slower: ${gap.toFixed(1)}`; });
}

export function explore(L: Level, max = 6000) {
  const S = newState(L); S.killed.fill(1); if (S.boss) { S.boss.hp = 0; S.boss.mood = 'gone'; } const nodes: Node[] = [], seen = new Map<string, number>(), queue: number[] = [], taken = new Set<number>(), filled = new Set<number>(); let cur = -1, goal = false, goalNode = -1;
  const add = (x: number, y: number, z: number, t: number) => { const k = key(x, y, z), o = seen.get(k); if (o !== undefined) return o; seen.set(k, nodes.length); nodes.push({ x, y, z, t, moving: S.p.mover >= 0, out: new Set(), from: cur }); queue.push(nodes.length - 1); return nodes.length - 1; };
  add(L.start.x, L.start.y, L.start.z, 0); const flood = L.flood; (L as { flood: unknown }).flood = null;
  const none = { jump: false, jumpP: false, dashP: false, splatP: false };
  const go = (a: number, m: number, f: Partial<Controls>): Controls => ({ x: Math.sin(a) * m, z: Math.cos(a) * m, ...none, ...f });
  const plans = (a: number): Plan[] => [
    (_, k) => go(a, k < 26 ? 1 : 0, {}),
    (_, k) => go(a, 1, { jump: true, jumpP: k === 0 }),
    (_, k) => go(a, k < 40 ? 0.5 : 0, { jump: k < 12, jumpP: k === 0 }),
    (_, k) => go(a, 1, { jump: true, jumpP: k === 0, dashP: k === 46 }),
    (_, k) => go(a, 1, { jump: k !== 50, jumpP: k === 0 || k === 51 }),
    (_, k) => go(a, 1, { jump: k !== 70, jumpP: k === 0 || k === 71, dashP: k === 46 }),
    (_, k) => go(a, 1, { jump: true, jumpP: k === 0, dashP: k === 90 }),
    (S, _k, m) => { const w = !!S.p.wall; if (w && S.p.vy < 4) { m.walls++; return go(a + (m.walls % 2) * Math.PI, 1, { jump: true, jumpP: true }); } return go(a + (m.walls % 2) * Math.PI, 1, { jump: true, jumpP: m.air === 0 }); },
  ];
  const still: Plan[] = [(_, k) => go(0, 0, { jump: true, jumpP: k === 0, splatP: k === 45 }), (_, k) => go(0, 0, { splatP: false, jumpP: k === 0, jump: true }), (_, k) => go(0, k < 150 ? 0 : 0, {})];
  let ev: Ev[] = [];
  const run = (n: Node, i: number, plan: Plan, minTicks: number, heading: number) => {
    const p = S.p; S.t = n.t; S.done = false; S.crumbles.fill(-100); S.bubbles.fill(-100); S.shots = []; S.safe = [n.x, n.y, n.z];
    Object.assign(p, { x: n.x, y: n.y, z: n.z, vx: 0, vy: 0, vz: 0, grounded: true, coyote: 0, jbuf: 0, cut: false, canDash: true, dashT: 0, dashCd: 0, gliding: false, glide: 1, wall: null, wallCoyote: 0, lastWall: null, wallRun: 0, lock: 0, splat: 0, zip: -1, rideCd: 0, mover: -1, hp: 3, inv: 0, dead: 0, still: 0, splatJumpT: 0 });
    // Stand on whatever moves here for a moment so it carries us
    for (let i = 0; i < 24; i++) { step(L, S, go(0, 0, {}), ev); if (S.p.grounded && i) break; } let left = false, base = 0, glideAt = -1; const m = { air: 0, walls: 0 };
    for (let k = 0; k < 1000; k++) {
      let c = plan(S, k - base, m);
      if (S.p.zip >= 0) { left = true; c = go(heading, 1, {}); glideAt = k + 30; } else if (glideAt >= 0) c = go(heading, 1, { jump: k > glideAt, jumpP: k === glideAt + 1 });
      ev = []; step(L, S, c, ev); m.air++; if (!S.p.grounded) left = true;
      for (const e of ev) { if (e.k === 'die') return; if (e.k === 'bounce' || e.k === 'pop') { base = k; if (glideAt < 0) glideAt = -1; } if (e.k === 'goal') { goal = true; } }
      if (S.p.dead > 0) return;
      if (S.done) { S.done = false; }
      if (S.p.grounded && !S.p.splat && k > minTicks && (left || k > 30)) { const j = add(S.p.x, S.p.y, S.p.z, S.t); n.out.add(j); if (goal && goalNode < 0) goalNode = j; if (S.p.mover >= 0 || k > 160) return; return; }
    }
  };
  while (queue.length && nodes.length < max) {
    const i = queue.shift()!, n = nodes[i]; cur = i;
    for (let h = 0; h < HEADS; h++) { const a = (h + (i % 3) / 3) / HEADS * Math.PI * 2; for (const q of plans(a)) run(n, i, q, 12, a); }
    for (const q of still) run(n, i, q, 140, 0);
  }
  (L as { flood: unknown }).flood = flood;
  // Anywhere from which the goal can't be reached again is a trap
  const back = nodes.map(() => [] as number[]); nodes.forEach((n, i) => n.out.forEach(j => back[j]?.push(i))); const st = nodes.flatMap((n, i) => i === goalNode || Math.hypot(n.x - L.goal.x, n.y - L.goal.y, n.z - L.goal.z) < 2.5 ? [i] : []), ok = new Set(st); while (st.length) for (const j of back[st.pop()!] ?? []) if (!ok.has(j)) { ok.add(j); st.push(j); }
  const M = L.mesh, missed = [...M.spots].filter(i => !S.clean[i]); const group = new Map<string, number>(); for (const i of missed) { const k = [0, 1, 2].map(a => Math.round(M.pos[i * 3 + a] / 4) * 4).join(','); group.set(k, (group.get(k) ?? 0) + 1); }
  return { nodes: nodes.length, goal, filled: [...S.filled], polish: S.cleanCount / M.spots.length, missed: [...group], notTaken: L.pickups.filter((_, i) => !S.taken[i]), traps: nodes.filter((_, i) => !ok.has(i) && !nodes[i].moving && i < max - 1), far: nodes, chase: chase(L, nodes), full: !queue.length };
}
