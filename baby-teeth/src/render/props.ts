// Enemies and level furniture.
import { Bubble, Enemy, Level, Rope, T, enemyPos, moverPos, ropeEnd, sourShot } from '../level';
import { SimState, bubbleReady, crumbleSolid, gateOpen, CRUMBLE_HOLD, CRUMBLE_BACK } from '../sim';
const TAU = Math.PI * 2, INK = '#4a1f45';
type G = CanvasRenderingContext2D;

const oval = (g: G, x: number, y: number, a: number, b: number, r = 0) => { g.beginPath(); g.ellipse(x, y, a, b, r, 0, TAU); };
export function star(g: G, x: number, y: number, r: number, inner = 0.45, n = 5, rot = 0) {
  g.beginPath();
  for (let i = 0; i < n * 2; i++) { const a = -Math.PI / 2 + rot + i * Math.PI / n, q = i & 1 ? r * inner : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
  g.closePath();
}
function angryEyes(g: G, d: number, y: number, gap: number, r: number) {
  for (const s of [-1, 1]) {
    const x = d * 4 + s * gap;
    g.fillStyle = '#fff'; oval(g, x, y, r, r * 1.1); g.fill();
    g.fillStyle = INK; oval(g, x + d * r * 0.35, y + 1, r * 0.5, r * 0.6); g.fill();
    g.strokeStyle = INK; g.lineWidth = 3.2; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - s * r * 1.1, y - r * 0.55); g.lineTo(x + s * r * 1.1, y - r * 1.5); g.stroke();
  }
}

export function drawEnemy(g: G, e: Enemy, t: number) {
  const q = enemyPos(e, t);
  g.save(); g.translate(q.x, q.y); g.lineJoin = 'round'; g.strokeStyle = INK; g.lineWidth = 4;
  if (e.kind === 'gunk') {
    const w = Math.sin(t * 9) * 0.09; g.scale(1 + w, 1 - w);
    g.beginPath(); g.moveTo(-24, 0); g.bezierCurveTo(-28, -16, -20, -34, -8, -34); g.bezierCurveTo(-4, -44, 6, -43, 9, -34); g.bezierCurveTo(22, -32, 27, -15, 24, 0);
    g.quadraticCurveTo(17, 5, 12, 0); g.quadraticCurveTo(5, 6, 0, 0); g.quadraticCurveTo(-7, 5, -12, 0); g.quadraticCurveTo(-18, 5, -24, 0); g.closePath();
    g.stroke(); g.fillStyle = '#c9c23c'; g.fill();
    g.save(); g.clip(); g.fillStyle = '#a49a26'; oval(g, -q.dir * 18, -8, 16, 26); g.fill(); g.fillStyle = 'rgba(255,255,190,.7)'; oval(g, q.dir * 8 - 6, -34, 9, 4, -0.4); g.fill(); g.restore();
    angryEyes(g, q.dir, -21, 7.5, 5.6);
    g.fillStyle = INK; g.beginPath(); g.roundRect(q.dir * 4 - 9, -12, 18, 7, 3.5); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.moveTo(q.dir * 4 - 6, -12); g.lineTo(q.dir * 4 - 3, -7); g.lineTo(q.dir * 4, -12); g.lineTo(q.dir * 4 + 3, -7); g.lineTo(q.dir * 4 + 6, -12); g.fill();
  } else if (e.kind === 'bug') {
    const f = Math.sin(t * 46);
    g.globalAlpha = 0.75; g.fillStyle = '#dff6ff'; for (const s of [-1, 1]) { g.save(); g.scale(s, 1); g.rotate(-0.5 + f * 0.35); oval(g, 22, -12, 17, 8); g.stroke(); g.fill(); g.restore(); } g.globalAlpha = 1;
    g.rotate(q.dir * 0.09);
    g.beginPath(); g.roundRect(-18, -17, 36, 34, 9); g.stroke(); g.fillStyle = '#ff9ed0'; g.fill();
    g.save(); g.clip(); g.fillStyle = '#e070ae'; g.fillRect(-20, 7, 40, 12); g.fillStyle = 'rgba(255,255,255,.75)';
    for (let i = 0; i < 9; i++) g.fillRect(-15 + (i * 13) % 31, -14 + (i * 17) % 29, 3, 3); g.restore();
    g.lineWidth = 3; g.beginPath(); for (const s of [-1, 0, 1]) { g.moveTo(s * 10, 17); g.lineTo(s * 12 + f, 25); } g.moveTo(-7, -18); g.quadraticCurveTo(-9, -28, -14, -28); g.moveTo(7, -18); g.quadraticCurveTo(9, -28, 14, -28); g.stroke();
    angryEyes(g, q.dir, -3, 7, 5.4);
  } else if (e.kind === 'crust') {
    g.beginPath(); g.moveTo(-27, 0);
    for (const [x, y] of [[-30, -12], [-22, -14], [-24, -30], [-12, -27], [-7, -44], [2, -30], [14, -42], [15, -26], [27, -27], [23, -13], [31, -10], [27, 0]]) g.lineTo(x, y);
    g.closePath(); g.stroke(); g.fillStyle = '#a5714a'; g.fill();
    g.fillStyle = '#c99566'; g.beginPath(); g.moveTo(-22, -14); g.lineTo(-24, -30); g.lineTo(-12, -20); g.lineTo(-7, -44); g.lineTo(-2, -20); g.lineTo(14, -42); g.lineTo(11, -18); g.closePath(); g.fill();
    g.fillStyle = '#5b3140'; g.beginPath(); g.roundRect(q.dir * 4 - 16, -19, 32, 13, 6); g.fill();
    for (const s of [-1, 1]) { g.fillStyle = '#ffd34d'; oval(g, q.dir * 6 + s * 7, -12.5, 4, 3.4); g.fill(); }
  } else {
    const k = ((t / e.period + e.phase) % 1) * e.period, puff = k > e.period - 0.4 ? (k - e.period + 0.4) / 0.4 : k < 0.15 ? 1 - k / 0.15 : 0;
    g.scale(1 + puff * 0.2, 1 - puff * 0.12);
    g.beginPath(); g.moveTo(-26, 0); g.lineTo(-20, -10); g.lineTo(20, -10); g.lineTo(26, 0); g.closePath(); g.stroke(); g.fillStyle = '#3aa655'; g.fill();
    oval(g, 0, -25, 22, 20); g.stroke(); g.fillStyle = '#ffd93b'; g.fill();
    g.save(); g.clip(); g.fillStyle = '#f0ab1f'; oval(g, -e.dir * 18, -18, 13, 24); g.fill(); g.fillStyle = 'rgba(255,255,255,.7)'; oval(g, e.dir * 5, -38, 9, 4); g.fill(); g.restore();
    angryEyes(g, e.dir, -28, 6.5, 5);
    g.fillStyle = INK; oval(g, e.dir * 15, -17, 5 + puff * 4, 5 + puff * 4); g.fill();
  }
  g.restore();
  if (e.kind === 'sour') {
    const s = sourShot(e, t);
    if (s) { g.strokeStyle = INK; g.lineWidth = 3.5; star(g, s.x, s.y, 14, 0.78, 8, t * 6); g.stroke(); g.fillStyle = '#d6f04a'; g.fill(); g.fillStyle = 'rgba(255,255,255,.8)'; oval(g, s.x - 3, s.y - 4, 3.5, 2.4); g.fill(); }
  }
}

function brushHead(g: G, x: number, y: number, w: number, press: number) {
  const n = Math.round(w / 9), top = y - 26 + press * 14;
  g.fillStyle = INK; g.beginPath(); g.roundRect(x - 3, top - 3, w + 6, y - top + 3, 5); g.fill();
  for (let i = 0; i < n; i++) {
    g.fillStyle = i % 3 === 1 ? '#fff' : '#3fc7f4'; const bx = x + i * w / n;
    g.beginPath(); g.roundRect(bx + 0.6, top + (i % 2) * 2, w / n - 1.2, y - top, 3); g.fill();
  }
  g.fillStyle = INK; g.beginPath(); g.roundRect(x - 9, y - 9, w + 18, 15, 7); g.fill();
  g.fillStyle = '#ff7a59'; g.beginPath(); g.roundRect(x - 6, y - 6.5, w + 12, 9, 4.5); g.fill();
}
function bubble(g: G, b: Bubble, t: number, k: number) {
  const r = b.r * k, y = b.y + Math.sin(t * 2 + b.x) * 4, w = Math.sin(t * 3 + b.y) * 1.5;
  const gr = g.createRadialGradient(b.x - r * 0.3, y - r * 0.4, r * 0.1, b.x, y, r);
  gr.addColorStop(0, 'rgba(255,255,255,.55)'); gr.addColorStop(0.6, 'rgba(120,230,255,.28)'); gr.addColorStop(1, 'rgba(60,180,240,.62)');
  oval(g, b.x, y, r + w, r - w); g.fillStyle = gr; g.fill(); g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 3; g.stroke();
  g.fillStyle = '#fff'; oval(g, b.x - r * 0.38, y - r * 0.42, r * 0.2, r * 0.12, -0.7); g.fill();
}
function flossLine(g: G, x1: number, y1: number, x2: number, y2: number, sag = 0) {
  for (const [c, w] of [[INK, 7], ['#f4fffd', 3.6]] as const) { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x1, y1); g.quadraticCurveTo((x1 + x2) / 2, (y1 + y2) / 2 + sag, x2, y2); g.stroke(); }
}
function rope(g: G, r: Rope, t: number, held: boolean) {
  const e = ropeEnd(r, t); flossLine(g, r.x, r.y, e.x, e.y);
  g.strokeStyle = INK; g.lineWidth = 11; oval(g, e.x, e.y + 8, 13, 13); g.stroke(); g.strokeStyle = held ? '#ffe063' : '#2fd0c5'; g.lineWidth = 5.5; g.stroke();
  g.fillStyle = INK; oval(g, r.x, r.y, 11, 11); g.fill(); g.fillStyle = '#ffd34d'; oval(g, r.x, r.y, 7, 7); g.fill();
}
/** The Tooth Fairy's coin. */
export function fairyCoin(g: G, x: number, y: number, r: number, t: number, got = true) {
  const w = Math.cos(t * 2.4);
  g.save(); g.translate(x, y); if (!got) g.globalAlpha *= 0.35;
  g.scale(0.25 + 0.75 * Math.abs(w), 1); g.lineWidth = 4; g.strokeStyle = INK; oval(g, 0, 0, r, r); g.stroke();
  g.fillStyle = got ? '#ffcf3a' : '#b9a9bf'; g.fill(); g.fillStyle = got ? '#ffe88a' : '#d5c9da'; oval(g, 0, 0, r * 0.76, r * 0.76); g.fill();
  toothIcon(g, 0, r * 0.05, r * 0.95, got ? '#fff' : '#eee', got ? '#d99a12' : '#93839a'); g.restore();
}
export function toothIcon(g: G, x: number, y: number, s: number, fill: string, line: string) {
  g.beginPath(); g.moveTo(x - s * 0.42, y - s * 0.25); g.bezierCurveTo(x - s * 0.42, y - s * 0.62, x - s * 0.1, y - s * 0.5, x, y - s * 0.4);
  g.bezierCurveTo(x + s * 0.1, y - s * 0.5, x + s * 0.42, y - s * 0.62, x + s * 0.42, y - s * 0.25);
  g.bezierCurveTo(x + s * 0.42, y + s * 0.05, x + s * 0.3, y + s * 0.5, x + s * 0.2, y + s * 0.5); g.bezierCurveTo(x + s * 0.1, y + s * 0.5, x + s * 0.1, y + s * 0.15, x, y + s * 0.15);
  g.bezierCurveTo(x - s * 0.1, y + s * 0.15, x - s * 0.1, y + s * 0.5, x - s * 0.2, y + s * 0.5); g.bezierCurveTo(x - s * 0.3, y + s * 0.5, x - s * 0.42, y + s * 0.05, x - s * 0.42, y - s * 0.25);
  g.closePath(); g.lineWidth = Math.max(2, s * 0.12); g.strokeStyle = line; g.lineJoin = 'round'; g.stroke(); g.fillStyle = fill; g.fill();
}
/** Health: a little tube of paste. */
export function tube(g: G, x: number, y: number, s: number, full: boolean) {
  g.save(); g.translate(x, y); g.scale(s, s); g.lineWidth = 3.4; g.strokeStyle = INK; g.lineJoin = 'round';
  g.beginPath(); g.moveTo(-9, -14); g.lineTo(9, -14); g.lineTo(7, 9); g.lineTo(-7, 9); g.closePath(); g.stroke(); g.fillStyle = full ? '#fff' : '#8d7894'; g.fill();
  if (full) { g.save(); g.clip(); g.fillStyle = '#2fd0c5'; g.fillRect(-10, -6, 20, 6); g.fillStyle = '#ff6f73'; g.fillRect(-10, 1, 20, 3.5); g.restore(); }
  g.beginPath(); g.roundRect(-11, -18, 22, 5.5, 2); g.stroke(); g.fillStyle = full ? '#d8f6f3' : '#77637e'; g.fill();
  g.beginPath(); g.roundRect(-5.5, 9, 11, 8, 2); g.stroke(); g.fillStyle = full ? '#ff6f73' : '#77637e'; g.fill(); g.restore();
}
export function goldenBrush(g: G, x: number, y: number, t: number, open: boolean, left: number) {
  g.save(); g.translate(x, y);
  if (open) {
    g.save(); g.translate(0, -56); g.rotate(t * 0.35);
    for (let i = 0; i < 10; i++) { g.rotate(TAU / 10); g.fillStyle = 'rgba(255,240,150,.32)'; g.beginPath(); g.moveTo(-5, 0); g.lineTo(-17, -96); g.lineTo(17, -96); g.lineTo(5, 0); g.fill(); }
    g.restore();
  }
  const b = open ? Math.sin(t * 2.6) * 5 : 0; g.translate(0, b - 10); g.rotate(0.12 + Math.sin(t * 1.6) * 0.05); g.globalAlpha = open ? 1 : 0.6;
  g.fillStyle = INK; g.beginPath(); g.roundRect(-9, -100, 18, 104, 9); g.fill(); g.fillStyle = open ? '#ffcf3a' : '#b9a08a'; g.beginPath(); g.roundRect(-5.5, -96.5, 11, 97, 5.5); g.fill();
  g.fillStyle = INK; g.beginPath(); g.roundRect(3, -101, 23, 40, 5); g.fill();
  for (let i = 0; i < 5; i++) { g.fillStyle = i % 2 ? '#fff' : '#ff8fa0'; g.fillRect(7, -97 + i * 6.7, 16, 5.6); }
  g.fillStyle = 'rgba(255,255,255,.7)'; g.fillRect(-3, -60, 2.6, 50);
  g.restore();
  if (!open) {
    g.strokeStyle = 'rgba(170,120,220,.9)'; g.lineWidth = 5; g.fillStyle = 'rgba(150,90,200,.32)'; oval(g, x, y - 58, 62, 66); g.fill(); g.stroke();
    g.fillStyle = '#fff'; g.strokeStyle = INK; g.lineWidth = 6; g.font = '700 24px Fredoka'; g.textAlign = 'center'; const s = `${left} to fill`; g.strokeText(s, x, y - 138); g.fillText(s, x, y - 138);
  }
}
function cavity(g: G, x: number, y: number, t: number, filled: boolean) {
  g.save(); g.translate(x, y);
  if (filled) {
    g.fillStyle = 'rgba(180,255,245,.35)'; oval(g, 0, -4, 74, 30); g.fill(); g.strokeStyle = INK; g.lineWidth = 4.5;
    g.beginPath(); g.moveTo(-46, 3); g.bezierCurveTo(-46, -18, -20, -16, -16, -24); g.bezierCurveTo(-10, -38, 8, -34, 14, -22); g.bezierCurveTo(24, -18, 46, -16, 46, 3); g.closePath(); g.stroke(); g.fillStyle = '#fff'; g.fill();
    g.save(); g.clip(); g.strokeStyle = '#2fd0c5'; g.lineWidth = 7; g.beginPath(); g.moveTo(-50, -2); g.quadraticCurveTo(0, -6, 50, -16); g.stroke(); g.strokeStyle = '#ff6f73'; g.lineWidth = 4; g.beginPath(); g.moveTo(-40, -14); g.quadraticCurveTo(0, -18, 40, -30); g.stroke(); g.restore();
  } else {
    const p = 1 + Math.sin(t * 3) * 0.05; g.scale(p, 1);
    g.fillStyle = 'rgba(120,40,160,.28)'; oval(g, 0, -8, 78, 40); g.fill();
    g.fillStyle = INK; g.beginPath(); g.moveTo(-52, 4); g.bezierCurveTo(-56, -20, -30, -12, -24, -26); g.bezierCurveTo(-14, -44, 10, -38, 20, -26); g.bezierCurveTo(32, -14, 56, -20, 52, 4); g.closePath(); g.fill();
    g.fillStyle = '#7b3fa0'; oval(g, 0, -10, 34, 13); g.fill(); g.fillStyle = '#26102f'; oval(g, 0, -8, 27, 9.5); g.fill();
    for (const s of [-1, 1]) { g.fillStyle = '#ffde59'; oval(g, s * 9, -10 + Math.sin(t * 2) * 1.5, 4.5, 5.5); g.fill(); g.fillStyle = '#26102f'; oval(g, s * 9, -9 + Math.sin(t * 2) * 1.5, 2, 3.4); g.fill(); }
    // Splat-here arrow
    const a = Math.sin(t * 5) * 6; g.fillStyle = '#fff'; g.strokeStyle = INK; g.lineWidth = 4; g.beginPath(); g.moveTo(0, -56 + a); g.lineTo(-15, -74 + a); g.lineTo(-6, -74 + a); g.lineTo(-6, -92 + a); g.lineTo(6, -92 + a); g.lineTo(6, -74 + a); g.lineTo(15, -74 + a); g.closePath(); g.stroke(); g.fill();
  }
  g.restore();
}
function cup(g: G, x: number, y: number, t: number, on: boolean) {
  g.save(); g.translate(x, y); g.strokeStyle = INK; g.lineJoin = 'round';
  g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, -14); g.lineTo(9, -78); g.stroke(); g.strokeStyle = '#ffd34d'; g.lineWidth = 4; g.stroke();
  g.strokeStyle = INK; g.lineWidth = 4; g.beginPath(); const s = on ? Math.sin(t * 6) * 5 : 0;
  if (on) { g.moveTo(9, -80); g.quadraticCurveTo(28, -88 + s, 48, -74 + s); g.quadraticCurveTo(30, -66 + s, 6, -56); } else { g.moveTo(9, -78); g.quadraticCurveTo(18, -60, 13, -44); g.quadraticCurveTo(8, -54, 6, -60); }
  g.closePath(); g.stroke(); g.fillStyle = on ? '#2fd0c5' : '#b79fb4'; g.fill();
  g.beginPath(); g.moveTo(-19, -32); g.lineTo(19, -32); g.lineTo(15, 1); g.lineTo(-15, 1); g.closePath(); g.stroke(); g.fillStyle = '#eafcff'; g.fill();
  g.fillStyle = on ? '#4fc9ef' : '#c9bccb'; g.beginPath(); g.moveTo(-17, -20); g.lineTo(17, -20); g.lineTo(14, -1); g.lineTo(-14, -1); g.fill(); g.restore();
}

export interface FxView { brushHit: number[]; }
export function drawProps(g: G, L: Level, S: SimState, t: number, view: { x: number; y: number; w: number; h: number }, fx: FxView) {
  const see = (x: number, y: number, m = 120) => x > view.x - m && x < view.x + view.w + m && y > view.y - m && y < view.y + view.h + m;
  for (const z of L.zips) if (see((z.x1 + z.x2) / 2, (z.y1 + z.y2) / 2, 900)) {
    for (const [x, y] of [[z.x1, z.y1], [z.x2, z.y2]]) { g.fillStyle = INK; oval(g, x, y, 12, 12); g.fill(); g.fillStyle = '#ffd34d'; oval(g, x, y, 7.5, 7.5); g.fill(); }
    flossLine(g, z.x1, z.y1, z.x2, z.y2, S.p.zip === L.zips.indexOf(z) ? 10 : 0);
  }
  L.checkpoints.forEach((c, i) => { if (see(c.x, c.y)) cup(g, c.x, c.y, t, S.checkpoint === i); });
  L.cores.forEach((c, i) => { if (see(c.x, c.y)) cavity(g, c.x, c.y, t, !!S.filled[i]); });
  if (see(L.goal.x, L.goal.y, 200)) goldenBrush(g, L.goal.x, L.goal.y, t, gateOpen(S), S.filled.filter(v => !v).length);
  L.brushes.forEach((b, i) => { if (see(b.x, b.y)) brushHead(g, b.x, b.y, b.w, Math.max(0, 1 - (t - (fx.brushHit[i] ?? -9)) * 6)); });
  L.crumbles.forEach((c, i) => {
    if (!see(c.x, c.y)) return;
    const a = S.t - S.crumbles[i], solid = crumbleSolid(S, i), shake = a < CRUMBLE_HOLD ? Math.sin(t * 70) * 2.5 : 0;
    let y = c.y; g.globalAlpha = 1;
    if (!solid) { y += (a - CRUMBLE_HOLD) ** 2 * 900; g.globalAlpha = Math.max(0, 1 - (a - CRUMBLE_HOLD) * 2.2); if (a > CRUMBLE_BACK - 0.4) { y = c.y; g.globalAlpha = (a - CRUMBLE_BACK + 0.4) * 1.2; } }
    g.save(); g.translate(shake, 0); g.lineWidth = 4; g.strokeStyle = '#6d3b2a'; g.beginPath(); g.roundRect(c.x, y + 1, c.w, 24, 8); g.stroke(); g.fillStyle = '#e0a35c'; g.fill();
    g.fillStyle = '#f3c582'; g.beginPath(); g.roundRect(c.x + 4, y + 3, c.w - 8, 7, 3.5); g.fill(); g.fillStyle = '#a5672f';
    for (let x = c.x + 14; x < c.x + c.w - 6; x += 17) { oval(g, x, y + 16, 2.4, 2.4); g.fill(); } g.restore(); g.globalAlpha = 1;
  });
  for (const m of L.movers) {
    const p = moverPos(m, S.t); if (!see(p.x, p.y, 200)) continue;
    g.fillStyle = INK; g.beginPath(); g.roundRect(p.x - 3, p.y - 2, m.w + 6, 34, 17); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.roundRect(p.x, p.y + 1, m.w, 28, 14); g.fill(); g.fillStyle = '#d9e6f5'; g.beginPath(); g.roundRect(p.x + 6, p.y + 17, m.w - 12, 10, 5); g.fill();
    g.strokeStyle = '#c3d3e8'; g.lineWidth = 2.5; for (const x of [p.x + 15, p.x + m.w - 15]) { g.beginPath(); g.arc(x, p.y + 15, 7, 0, 5); g.stroke(); }
  }
  L.ropes.forEach((r, i) => { if (see(r.x, r.y, 420)) rope(g, r, S.t, S.p.rope === i); });
  L.bubbles.forEach((b, i) => { if (see(b.x, b.y)) { const a = S.t - S.bubbles[i]; if (bubbleReady(S, i)) bubble(g, b, t, Math.min(1, (a - 2.2) * 5)); } });
  L.pickups.forEach((k, i) => {
    if (S.taken[i] || !see(k.x, k.y)) return;
    const y = k.y + Math.sin(t * 3 + k.x * 0.02) * 3.5;
    if (k.kind === 'coin') { g.fillStyle = 'rgba(255,230,120,.3)'; oval(g, k.x, y, 36 + Math.sin(t * 4) * 3, 36 + Math.sin(t * 4) * 3); g.fill(); fairyCoin(g, k.x, y, 23, t); }
    else if (k.kind === 'heart') tube(g, k.x, y, 1.15, true);
    else {
      g.save(); g.translate(k.x, y); g.rotate(Math.sin(t * 2 + k.x) * 0.3); g.strokeStyle = INK; g.lineWidth = 3.4; oval(g, 0, 0, 10.5, 10.5); g.stroke(); g.fillStyle = '#fff'; g.fill();
      g.fillStyle = '#31cfa9'; for (let a = 0; a < 3; a++) { g.rotate(TAU / 3); g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 9.6, 0, 0.95); g.closePath(); g.fill(); }
      g.fillStyle = 'rgba(255,255,255,.85)'; oval(g, -3, -4, 3, 2, -0.6); g.fill(); g.restore();
    }
  });
  L.enemies.forEach((e, i) => { if (S.killed[i]) return; const p = enemyPos(e, S.t); if (see(p.x, p.y, 400)) drawEnemy(g, e, S.t); });
}

/** Tartar plugs, sugar spikes and still pools: tiles that sit outside the enamel mass. */
export function drawHazardTiles(g: G, L: Level, S: SimState, t: number, view: { x: number; y: number; w: number; h: number }) {
  const x0 = Math.max(0, Math.floor(view.x / T) - 1), x1 = Math.min(L.w - 1, Math.ceil((view.x + view.w) / T) + 1);
  const y0 = Math.max(0, Math.floor(view.y / T) - 1), y1 = Math.min(L.h - 1, Math.ceil((view.y + view.h) / T) + 1);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const i = y * L.w + x, k = L.tiles[i], px = x * T, py = y * T;
    if (k === 3 && !S.broken[L.breakGroup[i]]) {
      g.fillStyle = '#6d4030'; g.fillRect(px - 1, py, T + 2, T); g.fillStyle = '#b98352'; g.beginPath(); g.roundRect(px + 1, py + 3, T - 2, T - 7, 9); g.fill();
      g.fillStyle = '#d9a873'; g.beginPath(); g.roundRect(px + 6, py + 6, T - 14, 9, 4); g.fill();
      g.strokeStyle = '#7e4d33'; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.moveTo(px + 14 + (x % 3) * 6, py + 5); g.lineTo(px + 20 + (x % 2) * 8, py + 20); g.lineTo(px + 14, py + 32); g.moveTo(px + 22, py + 20); g.lineTo(px + 36, py + 27); g.stroke();
    } else if (k === 4) {
      for (let j = 0; j < 3; j++) { const sx = px + j * 16, h = 30 + ((x * 3 + j) % 3) * 7; g.beginPath(); g.moveTo(sx, py + T); g.lineTo(sx + 8, py + T - h); g.lineTo(sx + 16, py + T); g.closePath(); g.strokeStyle = INK; g.lineWidth = 4; g.lineJoin = 'round'; g.stroke(); g.fillStyle = j & 1 ? '#ff86b8' : '#ffd0e5'; g.fill(); g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.moveTo(sx + 3, py + T); g.lineTo(sx + 8, py + T - h); g.lineTo(sx + 8, py + T); g.fill(); }
    } else if (k === 5 && L.tiles[i - L.w] !== 5) {
      let d = 1; while (y + d < L.h && L.tiles[i + d * L.w] === 5) d++;
      soda(g, px, T, py + 10, d * T - 10, t);
    }
  }
}
export function soda(g: G, x: number, w: number, y: number, h: number, t: number) {
  const wave = (q: number) => Math.sin(q * 0.03 + t * 2.6) * 5 + Math.sin(q * 0.07 - t * 3.7) * 2.5;
  const shape = (o: number) => { g.beginPath(); g.moveTo(x - 0.5, y + h); for (let q = x; q <= x + w; q += 12) g.lineTo(q === x ? x - 0.5 : q, y + o + wave(q)); g.lineTo(x + w + 0.5, y + o + wave(x + w)); g.lineTo(x + w + 0.5, y + h); g.closePath(); };
  shape(0); g.fillStyle = '#ffd9a0'; g.fill();
  shape(9); g.fillStyle = 'rgba(168,58,30,.93)'; g.fill(); shape(26); g.fillStyle = 'rgba(110,28,32,.55)'; g.fill();
  for (let i = 0; i < w / 18; i++) {
    const bx = x + (i * 53.7) % w, sp = 40 + (i * 17) % 60, by = y + h - ((t * sp + i * 91) % h);
    if (by < y + 16) continue; g.fillStyle = 'rgba(255,205,160,.65)'; oval(g, bx, by, 2 + i % 4, 2 + i % 4); g.fill();
  }
}
