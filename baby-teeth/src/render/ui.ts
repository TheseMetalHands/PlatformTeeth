// Shared drawing for menus, hints and the heads-up display.
type G = CanvasRenderingContext2D;
export const INK = '#4a1f45', FONT = 'Fredoka, "Arial Rounded MT Bold", sans-serif';
export type Device = 'keys' | 'pad';

export function label(g: G, s: string, x: number, y: number, size: number, col = '#fff', align: CanvasTextAlign = 'center', line: string | null = INK, weight = 700) {
  g.font = `${weight} ${size}px ${FONT}`; g.textAlign = align; g.textBaseline = 'middle'; g.lineJoin = 'round';
  if (line) { g.strokeStyle = line; g.lineWidth = size * 0.26; g.strokeText(s, x, y); }
  g.fillStyle = col; g.fillText(s, x, y); g.textBaseline = 'alphabetic';
}
export function panel(g: G, x: number, y: number, w: number, h: number, r = 26, fill = '#fff7ee', line = INK) {
  g.fillStyle = 'rgba(60,15,55,.28)'; g.beginPath(); g.roundRect(x, y + 8, w, h, r); g.fill();
  g.fillStyle = fill; g.strokeStyle = line; g.lineWidth = 5; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); g.stroke();
}

const GLYPH: Record<string, [keys: string, pad: string]> = {
  move: ['← →', 'L'], jump: ['Space', 'cross'], dash: ['Shift', 'square'], splat: ['↓', 'L↓'], drop: ['↓ + Space', 'L↓ + cross'], pause: ['Esc', 'Options'], ok: ['Space', 'cross'], back: ['Esc', 'circle'], mute: ['M', ''],
};
function chip(g: G, name: string, dev: Device, x: number, y: number, size: number, draw: boolean): number {
  const t = GLYPH[name][dev === 'keys' ? 0 : 1];
  if (!t) return 0;
  const shape = { cross: '#5b9bff', square: '#e07cc8', circle: '#ff6b6b' }[t];
  if (shape) {
    if (draw) {
      g.fillStyle = '#2b2436'; g.beginPath(); g.arc(x + size * 0.68, y, size * 0.68, 0, 7); g.fill();
      g.strokeStyle = shape; g.lineWidth = size * 0.14; g.lineCap = 'round'; g.beginPath(); const c = x + size * 0.68, r = size * 0.27;
      if (t === 'cross') { g.moveTo(c - r, y - r); g.lineTo(c + r, y + r); g.moveTo(c + r, y - r); g.lineTo(c - r, y + r); } else if (t === 'square') g.rect(c - r, y - r, r * 2, r * 2); else g.arc(c, y, r * 1.1, 0, 7);
      g.stroke();
    }
    return size * 1.36;
  }
  if (t.includes(' + ')) { const [a] = t.split(' + '); const w = key(g, a, x, y, size, draw); if (draw) label(g, '+', x + w + size * 0.45, y, size, INK, 'center', null, 600); return w + size * 0.9 + (dev === 'keys' ? key(g, 'Space', x + w + size * 0.9, y, size, draw) : chip(g, 'jump', dev, x + w + size * 0.9, y, size, draw)); }
  return key(g, t, x, y, size, draw);
}
function key(g: G, t: string, x: number, y: number, size: number, draw: boolean) {
  g.font = `600 ${size * 0.82}px ${FONT}`; const w = Math.max(size * (/[←→↓]./.test(t) || /L↓/.test(t) ? 2 : 1.4), g.measureText(t).width + size * 0.9);
  if (draw) {
    g.fillStyle = INK; g.beginPath(); g.roundRect(x, y - size * 0.68, w, size * 1.46, size * 0.34); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.roundRect(x + 2.5, y - size * 0.68 + 2.5, w - 5, size * 1.18, size * 0.26); g.fill();
    const arrows = t.match(/[←→↓]/g);
    if (!arrows) label(g, t, x + w / 2, y - size * 0.02, size * 0.82, INK, 'center', null, 600);
    else {   // drawn by hand, since the font has no arrows
      const letter = t.replace(/[←→↓ ]/g, ''), n = arrows.length + (letter ? 1 : 0), gap = size * 0.72, x0 = x + w / 2 - (n - 1) * gap / 2, r = size * 0.27;
      if (letter) label(g, letter, x0, y - size * 0.02, size * 0.82, INK, 'center', null, 600);
      arrows.forEach((a, i) => {
        g.save(); g.translate(x0 + (i + (letter ? 1 : 0)) * gap, y - size * 0.06); g.rotate(a === '→' ? 0 : a === '↓' ? Math.PI / 2 : Math.PI);
        g.beginPath(); g.moveTo(r, 0); g.lineTo(-r * 0.75, -r); g.lineTo(-r * 0.75, r); g.closePath(); g.fillStyle = INK; g.fill(); g.restore();
      });
    }
  }
  return w;
}
/** Text with button pictures written as {jump}. */
export function rich(g: G, s: string, cx: number, y: number, size: number, dev: Device, col = INK, line: string | null = null, draw = true): number {
  const parts = s.split(/(\{\w+\})/).filter(Boolean);
  const wOf = (p: string) => { if (p[0] === '{') return chip(g, p.slice(1, -1), dev, 0, 0, size, false); g.font = `600 ${size}px ${FONT}`; return g.measureText(p).width; };
  const total = parts.reduce((n, p) => n + wOf(p), 0);
  if (!draw) return total;
  let x = cx - total / 2;
  for (const p of parts) { const w = wOf(p); if (p[0] === '{') chip(g, p.slice(1, -1), dev, x, y, size, true); else label(g, p, x, y, size, col, 'left', line, 600); x += w; }
  return total;
}
export const HINTS: Record<string, string> = {
  move: '{move} to move. Every step polishes the enamel!', jump: '{jump} to jump. Hold it to go higher.',
  stomp: 'Jump on plaque to pop it.', dash: 'Too far to jump? {dash} in the air to dash.',
  zip: 'Jump up to the floss to ride it. {jump} to let go.', splat: 'Tartar is too hard to stomp. {splat} in the air to splat it!',
  rope: 'Grab the floss loop, then {jump} at the top of the swing.', wall: 'Paste is sticky! Push into a wall and {jump} off it.',
  climb: 'Climb to the tip of the fang. {drop} drops through sticks.', soda: 'Soda! Keep climbing! Pop bubbles to bounce.',
  cavities: 'Three cavities are hidden below. {splat} splat to fill them!', tartar: 'Jump, then {splat} to splat through tartar.',
};
