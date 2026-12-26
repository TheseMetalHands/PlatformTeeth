// Traces the outline of the solid tiles as closed loops, in tiles, y down.
import { DN_45, DN_HI, DN_LO, Level, SOLID, UP_45, UP_HI, UP_LO } from '../level';

export type Pt = [number, number];

export function trace(L: Level): Pt[][] {
  const PADT = 12, at = (x: number, y: number) => L.tiles[Math.max(0, Math.min(L.h - 1, y)) * L.w + Math.max(0, Math.min(L.w - 1, x))];
  const edges = new Map<string, Pt[]>();   // start -> ends, in half tiles
  const has = new Set<string>();
  const add = (a: Pt, b: Pt) => {
    const back = `${b}|${a}`;
    if (has.has(back)) { has.delete(back); const l = edges.get(`${b}`)!; l.splice(l.findIndex(p => p[0] === a[0] && p[1] === a[1]), 1); return; }
    has.add(`${a}|${b}`); const l = edges.get(`${a}`); if (l) l.push(b); else edges.set(`${a}`, [b]);
  };
  const SHAPES: Record<number, Pt[]> = {
    [SOLID]: [[0, 0], [1, 0], [2, 0], [2, 1], [2, 2], [1, 2], [0, 2], [0, 1]],
    [UP_LO]: [[0, 2], [2, 1], [2, 2], [1, 2]], [UP_HI]: [[0, 1], [2, 0], [2, 1], [2, 2], [1, 2], [0, 2]],
    [DN_HI]: [[0, 0], [2, 1], [2, 2], [1, 2], [0, 2], [0, 1]], [DN_LO]: [[0, 1], [2, 2], [1, 2], [0, 2]],
    [UP_45]: [[0, 2], [2, 0], [2, 1], [2, 2], [1, 2]], [DN_45]: [[0, 0], [2, 2], [1, 2], [0, 2], [0, 1]],
  };
  for (let y = -PADT; y < L.h + PADT; y++) for (let x = -PADT; x < L.w + PADT; x++) {
    const s = SHAPES[at(x, y)];
    if (s) s.forEach((p, i) => { const q = s[(i + 1) % s.length]; add([p[0] + x * 2, p[1] + y * 2], [q[0] + x * 2, q[1] + y * 2]); });
  }
  const loops: Pt[][] = [];
  for (const [k, outs] of edges) while (outs.length) {
    const loop: Pt[] = []; let key = k, prev: Pt | null = null;
    for (;;) {
      const l = edges.get(key);
      if (!l || !l.length) break;
      const cur = key.split(',').map(Number) as Pt;
      let pick = 0;
      if (l.length > 1 && prev) {   // at a pinch point turn right, keeping lumps separate
        const dx = cur[0] - prev[0], dy = cur[1] - prev[1];
        pick = l.reduce((b, p, i) => (dx * (p[1] - cur[1]) - dy * (p[0] - cur[0]) > dx * (l[b][1] - cur[1]) - dy * (l[b][0] - cur[0]) ? i : b), 0);
      }
      const next = l.splice(pick, 1)[0];
      loop.push(cur); prev = cur; key = `${next}`;
    }
    const slim = loop.filter((p, i) => {
      const a = loop[(i + loop.length - 1) % loop.length], b = loop[(i + 1) % loop.length];
      return (p[0] - a[0]) * (b[1] - p[1]) !== (p[1] - a[1]) * (b[0] - p[0]);
    });
    if (slim.length > 2) loops.push(slim.map(p => [p[0] / 2, p[1] / 2]));
  }
  return loops;
}
