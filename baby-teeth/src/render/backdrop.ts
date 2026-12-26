import { Level, T } from '../level';
import { PAL } from './terrain';

const TAU = Math.PI * 2;

function toothRow(g: CanvasRenderingContext2D, off: number, w: number, base: number, size: number, up: boolean, tooth: string, gum: string, shade: string) {
  const s = up ? -1 : 1, first = Math.floor(off / size) - 1;
  for (let i = first; i * size - off < w + size; i++) {
    const x = i * size - off, v = 0.86 + 0.14 * Math.abs(Math.sin(i * 1.7)), h = size * 1.12 * v, tw = size * 0.94;
    g.fillStyle = tooth; g.beginPath();
    g.roundRect(x, s > 0 ? base - h : base, tw, h, s > 0 ? [tw * 0.42, tw * 0.42, 8, 8] : [8, 8, tw * 0.42, tw * 0.42]); g.fill();
    g.fillStyle = shade; g.beginPath();
    g.roundRect(x + tw * 0.68, s > 0 ? base - h * 0.86 : base, tw * 0.2, h * 0.8, tw * 0.1); g.fill();
  }
  g.fillStyle = gum; g.beginPath();
  g.moveTo(-10, base + s * size * 3);
  for (let i = first; i * size - off < w + size * 2; i++) {
    const x = i * size - off; g.lineTo(x - size * 0.03, base - s * size * 0.3); g.quadraticCurveTo(x + size * 0.47, base + s * size * 0.34, x + size * 0.97, base - s * size * 0.3);
  }
  g.lineTo(w + size, base + s * size * 3); g.closePath(); g.fill();
}

/** Inside of the mouth, drawn in screen space with three depths of parallax. */
export function backdrop(g: CanvasRenderingContext2D, L: Level, camX: number, camY: number, w: number, h: number, t: number) {
  const pal = PAL[L.theme], sky = g.createLinearGradient(0, 0, 0, h);
  pal.sky.forEach((c, i) => sky.addColorStop(i / 2, c));
  g.fillStyle = sky; g.fillRect(0, 0, w, h);
  const vy = L.h * T > h ? camY / (L.h * T - h) : 0.5;   // 0 at the top of the level, 1 at the bottom

  if (L.theme === 'canine') {
    // Looking up a tall mouth: soft cheek folds either side, light from the lips above.
    const glow = g.createRadialGradient(w / 2, h * (-0.15 - vy * 0.4), 40, w / 2, 0, h * 1.25);
    glow.addColorStop(0, 'rgba(255,220,190,.85)'); glow.addColorStop(1, 'rgba(255,190,190,0)');
    g.fillStyle = glow; g.fillRect(0, 0, w, h);
    for (const [k, col, amp, inset] of [[0.15, 'rgba(90,45,125,.45)', 60, 0.33], [0.3, 'rgba(75,36,110,.55)', 44, 0.22], [0.5, 'rgba(58,26,92,.7)', 30, 0.1]] as const) {
      for (const side of [0, 1]) {
        g.fillStyle = col; g.beginPath(); g.moveTo(side ? w : 0, -10);
        for (let y = -10; y <= h + 20; y += 20) {
          const x = w * inset + Math.sin((y + camY * k) * 0.011 + side * 2) * amp + Math.sin((y + camY * k) * 0.027) * amp * 0.3;
          g.lineTo(side ? w - x : x, y);
        }
        g.lineTo(side ? w : 0, h + 20); g.fill();
      }
    }
  } else {
    // The throat, with a small uvula, then rows of milk teeth.
    const cx = w * 0.62 - camX * 0.04, cy = h * 0.5 - (vy - 0.5) * 60;
    const throat = g.createRadialGradient(cx, cy, 20, cx, cy, h * 0.62);
    throat.addColorStop(0, 'rgba(120,20,50,.75)'); throat.addColorStop(0.55, 'rgba(170,45,70,.4)'); throat.addColorStop(1, 'rgba(200,70,90,0)');
    g.fillStyle = throat; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(232,95,115,.75)'; g.beginPath(); g.ellipse(cx, cy - h * 0.2, 17, 50 + Math.sin(t * 1.3) * 3, Math.sin(t) * 0.04, 0, TAU); g.fill();
    toothRow(g, camX * 0.12, w, h * 0.1 - vy * 30, 118, true, 'rgba(255,240,228,.62)', pal.far, 'rgba(230,170,165,.25)');
    toothRow(g, camX * 0.12 + 50, w, h * 0.92 - vy * 40, 118, false, 'rgba(255,240,228,.62)', pal.far, 'rgba(230,170,165,.25)');
    // Tongue
    g.fillStyle = pal.mid; g.beginPath(); g.moveTo(-10, h + 10);
    for (let x = -10; x <= w + 20; x += 24) g.lineTo(x, h * 0.93 - vy * 50 - Math.sin((x + camX * 0.25) * 0.0042) * 46 - Math.sin((x + camX * 0.25) * 0.011 + 1) * 12);
    g.lineTo(w + 20, h + 10); g.fill();
    toothRow(g, camX * 0.38 + 30, w, h * 0.02 - vy * 80, 196, true, 'rgba(255,247,238,.92)', pal.near, 'rgba(225,150,150,.28)');
  }
  // Drifting bubbles
  for (let i = 0; i < 16; i++) {
    const k = 0.2 + (i % 4) * 0.1, r = 4 + (i * 7) % 11;
    const x = ((i * 211 - camX * k) % (w + 80) + w + 80) % (w + 80) - 40 + Math.sin(t * 0.7 + i) * 12;
    const y = ((i * 137 - t * (14 + r) - camY * k) % (h + 80) + h + 80) % (h + 80) - 40;
    g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = 2; g.fillStyle = 'rgba(255,255,255,.1)';
    g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.stroke();
    g.fillStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.arc(x - r * 0.35, y - r * 0.35, r * 0.2, 0, TAU); g.fill();
  }
}

/** Behind the caves of the molar: old dentine, drawn in world space. */
export function caveWall(g: CanvasRenderingContext2D, L: Level, x: number, y: number, w: number, h: number) {
  const top = 17 * T + 8;
  if (y + h < top) return;
  const y0 = Math.max(top, y), gr = g.createLinearGradient(0, top, 0, L.h * T);
  gr.addColorStop(0, '#a4605a'); gr.addColorStop(0.25, '#7a3f50'); gr.addColorStop(1, '#3f2042');
  g.fillStyle = gr; g.fillRect(x, y0, w, y + h - y0);
  for (let j = Math.floor(y0 / 130); j * 130 < y + h; j++) for (let i = Math.floor(x / 150) - 1; i * 150 < x + w + 80; i++) {
    const r = Math.abs(Math.sin(i * 12.9 + j * 78.2)), py = j * 130 + r * 70;
    if (py < top + 30) continue;
    g.fillStyle = 'rgba(40,12,40,.16)'; g.beginPath(); g.ellipse(i * 150 + r * 90, py, 30 + r * 34, 22 + r * 20, r * 3, 0, TAU); g.fill();
    g.fillStyle = 'rgba(255,190,150,.05)'; g.beginPath(); g.ellipse(i * 150 + r * 90 + 5, py + 7, 24 + r * 30, 16 + r * 16, r * 3, 0, TAU); g.fill();
  }
}
