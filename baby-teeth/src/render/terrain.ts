// Turns the tile grid into smooth enamel: traces the outline, rounds it, and caches it in chunks.
import { DN_45, DN_HI, DN_LO, Level, ONEWAY, SOLID, T, Theme, UP_45, UP_HI, UP_LO, isSlope, slopeHeight } from '../level';

export const PAL: Record<Theme, { enamel: [string, string]; shade: string; line: string; sky: [string, string, string]; far: string; mid: string; near: string }> = {
  incisor: { enamel: ['#fff6e3', '#f3dcc0'], shade: '190,120,110', line: '#8a4a56', sky: ['#ffd0c4', '#ff9fa0', '#e8697f'], far: '#ffb9b2', mid: '#f68a92', near: '#d9566f' },
  canine: { enamel: ['#f6ecff', '#d9c8ee'], shade: '110,70,150', line: '#5a3a78', sky: ['#5b3b8c', '#a3569c', '#f08a94'], far: '#7d4a99', mid: '#91528f', near: '#6a3a7c' },
  molar: { enamel: ['#fff0d6', '#ecca9f'], shade: '160,90,60', line: '#7a4238', sky: ['#7fd6d2', '#f7b9a4', '#ef7f83'], far: '#f3a59b', mid: '#e27f83', near: '#c55a69' },
};

type Pt = [number, number];
const rand = (n: number) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };

function trace(L: Level): Pt[][] {
  const PADT = 4, at = (x: number, y: number) => L.tiles[Math.max(0, Math.min(L.h - 1, y)) * L.w + Math.max(0, Math.min(L.w - 1, x))];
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
    if (slim.length > 2) loops.push(slim.map(p => [p[0] * T / 2, p[1] * T / 2]));
  }
  return loops;
}

function outline(loops: Pt[][], radius: number) {
  const path = new Path2D();
  for (const l of loops) {
    const n = l.length, mid = (a: Pt, b: Pt): Pt => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const s = mid(l[n - 1], l[0]); path.moveTo(...s);
    for (let i = 0; i < n; i++) {
      const p = l[i], a = l[(i + n - 1) % n], b = l[(i + 1) % n];
      const r = Math.min(radius, Math.hypot(p[0] - a[0], p[1] - a[1]) / 2, Math.hypot(p[0] - b[0], p[1] - b[1]) / 2);
      path.arcTo(p[0], p[1], b[0], b[1], r); path.lineTo(...mid(p, b));
    }
    path.closePath();
  }
  return path;
}

const CHUNK = 512;
export class Terrain {
  private path: Path2D; private chunks = new Map<string, HTMLCanvasElement>(); private scale = 0;
  constructor(private L: Level) { this.path = outline(trace(L), 17); }

  draw(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, scale: number) {
    if (scale !== this.scale) { this.chunks.clear(); this.scale = scale; }
    for (let cy = Math.floor(y / CHUNK); cy * CHUNK < y + h; cy++) for (let cx = Math.floor(x / CHUNK); cx * CHUNK < x + w; cx++) {
      const key = `${cx},${cy}`; let c = this.chunks.get(key);
      if (c) this.chunks.delete(key); else c = this.paint(cx, cy);
      this.chunks.set(key, c);
      g.drawImage(c, cx * CHUNK, cy * CHUNK, CHUNK, CHUNK);
    }
    while (this.chunks.size > 28) this.chunks.delete(this.chunks.keys().next().value!);
  }

  private paint(cx: number, cy: number) {
    const L = this.L, pal = PAL[L.theme], c = document.createElement('canvas');
    // One extra device pixel each side would need offset maths; instead sizes are kept whole.
    c.width = c.height = Math.ceil(CHUNK * this.scale);
    const g = c.getContext('2d')!, k = c.width / CHUNK;
    g.scale(k, k); g.translate(-cx * CHUNK, -cy * CHUNK);
    g.lineJoin = 'round';

    // One-way ledges: little shelves of floss-tied brush handle.
    const y0 = cy * CHUNK, x0 = cx * CHUNK;
    g.save();
    const base = g.createLinearGradient(0, y0 - 200, 0, y0 + CHUNK + 200);
    base.addColorStop(0, pal.enamel[0]); base.addColorStop(1, pal.enamel[1]);
    g.fillStyle = pal.enamel[0]; g.fill(this.path); g.clip(this.path);
    g.fillStyle = base; g.globalAlpha = 0.5; g.fillRect(x0, y0, CHUNK, CHUNK); g.globalAlpha = 1;
    // Deep interior warms up, like dentine under enamel.
    for (const [lw, a] of [[190, 0.05], [130, 0.05], [84, 0.055]] as const) { g.strokeStyle = `rgba(255,255,255,${a * 4})`; g.lineWidth = lw; g.stroke(this.path); }
    // Soft shading under overhangs and on the lower sides.
    for (const [dy, lw, a] of [[-10, 26, 0.10], [-6, 16, 0.12], [-3, 9, 0.14]] as const) {
      g.save(); g.translate(0, dy); g.strokeStyle = `rgba(${pal.shade},${a})`; g.lineWidth = lw; g.stroke(this.path); g.restore();
    }
    // Speckles and faint growth lines.
    for (let j = Math.floor(y0 / 96) - 1; j * 96 < y0 + CHUNK + 96; j++) for (let i = Math.floor(x0 / 96) - 1; i * 96 < x0 + CHUNK + 96; i++) {
      const r = rand(i * 57 + j * 131), q = rand(i * 13 + j * 71 + 5);
      const px = i * 96 + r * 90, py = j * 96 + q * 90;
      if (r > 0.45) { g.fillStyle = `rgba(${pal.shade},0.07)`; g.beginPath(); g.ellipse(px, py, 10 + q * 22, 6 + q * 9, r * 3, 0, 7); g.fill(); }
      else if (q > 0.5) { g.strokeStyle = 'rgba(255,255,255,0.6)'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(px, py); g.quadraticCurveTo(px + 8, py + 14, px + 4, py + 32); g.stroke(); }
    }
    // Rim light along the top edges.
    g.save(); g.translate(0, 7); g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 6; g.stroke(this.path); g.restore();
    g.restore();
    g.strokeStyle = pal.line; g.lineWidth = 4.5; g.stroke(this.path);

    const tx0 = Math.floor(x0 / T) - 1, ty0 = Math.floor(y0 / T) - 1;
    for (let y = Math.max(0, ty0); y <= ty0 + CHUNK / T + 3 && y < L.h; y++) for (let x = 0; x < L.w; x++) {
      if (L.tiles[y * L.w + x] !== ONEWAY || L.tiles[y * L.w + x - 1] === ONEWAY) continue;
      let n = 1; while (x + n < L.w && L.tiles[y * L.w + x + n] === ONEWAY) n++;
      if ((x + n) * T < x0 - 20 || x * T > x0 + CHUNK + 20) continue;
      stick(g, x * T, y * T, n * T);
    }
    return c;
  }
}

/** A lolly-stick ledge. */
function stick(g: CanvasRenderingContext2D, x: number, y: number, w: number) {
  g.fillStyle = '#7a4a3a'; g.beginPath(); g.roundRect(x - 2, y - 1, w + 4, 20, 10); g.fill();
  g.fillStyle = '#f0c48a'; g.beginPath(); g.roundRect(x + 1.5, y + 2, w - 3, 13.5, 7); g.fill();
  g.fillStyle = '#ffe2b4'; g.beginPath(); g.roundRect(x + 5, y + 3.5, w - 10, 4.5, 2); g.fill();
  g.strokeStyle = 'rgba(150,90,50,.35)'; g.lineWidth = 1.5; g.beginPath();
  for (let i = 0; i < w / 40; i++) { g.moveTo(x + 10 + i * 40, y + 12); g.lineTo(x + 28 + i * 40, y + 11.5); }
  g.stroke();
}

/** Left and right surface heights of a tile that can be polished. */
export function surface(L: Level, i: number): [number, number, number] {
  const x = i % L.w, y = (i / L.w) | 0, t = L.tiles[i];
  return isSlope(t) ? [x * T, (y + 1) * T - slopeHeight(t, 0), (y + 1) * T - slopeHeight(t, 1)] : [x * T, y * T, y * T];
}
