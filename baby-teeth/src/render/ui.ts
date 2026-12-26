// Shared drawing for menus, hints and the heads-up display.
type G = CanvasRenderingContext2D;
export const INK = '#3a1230', FONT = 'Fredoka, "Arial Rounded MT Bold", sans-serif';
import { Bound, Keys, mainKey } from '../keys';
export type Device = 'keys' | 'pad';

export const CREAM = '#fff6ee', SOFT = '#f0c4c8', GOLD = '#ffd36b', MINT = '#8ff5e6';

/** Text with a soft drop shadow. Pass `shadow` false on light surfaces. */
export function label(g: G, s: string, x: number, y: number, size: number, col = CREAM, align: CanvasTextAlign = 'center', shadow = true, weight = 600) {
  g.font = `${weight} ${size}px ${FONT}`; g.textAlign = align; g.textBaseline = 'middle';
  if (shadow) { g.fillStyle = 'rgba(30,4,20,.42)'; g.fillText(s, x, y + size * 0.075 + 1); g.strokeStyle = 'rgba(30,4,20,.22)'; g.lineJoin = 'round'; g.lineWidth = size * 0.14; g.strokeText(s, x, y + 1); }
  g.fillStyle = col; g.fillText(s, x, y); g.textBaseline = 'alphabetic';
}
/** Smoked-glass panel with a lit top edge. */
export function panel(g: G, x: number, y: number, w: number, h: number, r = 24, a = 0.72) {
  g.save(); g.shadowColor = 'rgba(20,0,14,.5)'; g.shadowBlur = 26; g.shadowOffsetY = 8; const f = g.createLinearGradient(0, y, 0, y + h); f.addColorStop(0, `rgba(84,24,58,${a})`); f.addColorStop(1, `rgba(38,8,32,${Math.min(1, a + 0.12)})`); g.fillStyle = f; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); g.restore();
  const e = g.createLinearGradient(0, y, 0, y + h); e.addColorStop(0, 'rgba(255,220,220,.5)'); e.addColorStop(0.4, 'rgba(255,200,205,.12)'); e.addColorStop(1, 'rgba(255,200,205,.08)'); g.strokeStyle = e; g.lineWidth = 1.5; g.beginPath(); g.roundRect(x + 0.75, y + 0.75, w - 1.5, h - 1.5, r); g.stroke();
}
/** Pill button; the chosen one is filled with glossy mint paste. */
export function button(g: G, s: string, x: number, y: number, w: number, h: number, on: boolean) {
  g.save(); if (on) { g.shadowColor = 'rgba(60,240,215,.55)'; g.shadowBlur = 24; } const f = g.createLinearGradient(0, y, 0, y + h); if (on) { f.addColorStop(0, '#5cf0dc'); f.addColorStop(1, '#0c9d96'); } else { f.addColorStop(0, 'rgba(255,235,232,.17)'); f.addColorStop(1, 'rgba(255,235,232,.07)'); }
  g.fillStyle = f; g.beginPath(); g.roundRect(x, y, w, h, h / 2); g.fill(); g.restore(); if (on) { g.fillStyle = 'rgba(255,255,255,.38)'; g.beginPath(); g.roundRect(x + 12, y + 4, w - 24, h * 0.3, h * 0.15); g.fill(); }
  label(g, s, x + w / 2, y + h / 2 + 1, 24, on ? '#053c3a' : CREAM, 'center', !on, on ? 600 : 500);
}
export function star(g: G, x: number, y: number, r: number, lit: boolean) {
  g.save(); g.lineJoin = 'round'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i & 1 ? r * 0.48 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath();
  if (lit) { g.shadowColor = 'rgba(255,190,60,.8)'; g.shadowBlur = r * 0.8; const f = g.createLinearGradient(0, y - r, 0, y + r); f.addColorStop(0, '#fff0ae'); f.addColorStop(0.5, '#ffc63c'); f.addColorStop(1, '#e8860c'); g.fillStyle = g.strokeStyle = f; g.lineWidth = r * 0.22; g.fill(); g.stroke(); } else { g.fillStyle = 'rgba(20,0,14,.45)'; g.strokeStyle = 'rgba(255,220,220,.35)'; g.lineWidth = 2; g.fill(); g.stroke(); } g.restore();
}

/** Puts the player's own keys into every hint. */
export function showKeys(keys: Keys) {
  const k = (id: Bound) => mainKey(keys, id), l = k('left'), r = k('right'); GLYPH.move[0] = `${l} ${r}`; GLYPH.jump[0] = k('jump'); GLYPH.shoot[0] = k('shoot'); GLYPH.dash[0] = k('dash'); GLYPH.splat[0] = k('down'); GLYPH.drop[0] = `${k('down')} + ${k('jump')}`;
}
/** A key cap centred on x, for the controls screen. */
export function keycap(g: G, t: string, x: number, y: number, size: number) { key(g, t, x - key(g, t, 0, 0, size, false) / 2, y, size, true); }
const GLYPH: Record<string, [keys: string, pad: string]> = {
  move: ['← →', 'L'], jump: ['Space', 'cross'], shoot: ['F', 'circle'], dash: ['Shift', 'square'], splat: ['↓', 'L↓'], drop: ['↓ + Space', 'L↓ + cross'], pause: ['Esc', 'Options'], ok: ['Enter', 'cross'], back: ['Esc', 'circle'], stick: ['', 'L'], l1: ['', 'L1'], r1: ['', 'R1'], mute: ['M', ''],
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
  if (t.includes(' + ')) { const [a] = t.split(' + '); const w = key(g, a, x, y, size, draw); if (draw) label(g, '+', x + w + size * 0.45, y, size, CREAM, 'center', false, 600); return w + size * 0.9 + chip(g, 'jump', dev, x + w + size * 0.9, y, size, draw); }
  return key(g, t, x, y, size, draw);
}
function key(g: G, t: string, x: number, y: number, size: number, draw: boolean) {
  g.font = `600 ${size * 0.82}px ${FONT}`; const w = Math.max(size * (/[←→↓↑]./.test(t) || /L↓/.test(t) ? 2 : 1.4), g.measureText(t).width + size * 0.9);
  if (draw) {
    g.fillStyle = INK; g.beginPath(); g.roundRect(x, y - size * 0.68, w, size * 1.46, size * 0.34); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.roundRect(x + 2.5, y - size * 0.68 + 2.5, w - 5, size * 1.18, size * 0.26); g.fill();
    const arrows = t.match(/[←→↓↑]/g);
    if (!arrows) label(g, t, x + w / 2, y - size * 0.02, size * 0.82, INK, 'center', false, 600);
    else {   // drawn by hand, since the font has no arrows
      const letter = t.replace(/[←→↓↑ ]/g, ''), n = arrows.length + (letter ? 1 : 0), gap = size * 0.72, x0 = x + w / 2 - (n - 1) * gap / 2, r = size * 0.27;
      if (letter) label(g, letter, x0, y - size * 0.02, size * 0.82, INK, 'center', false, 600);
      arrows.forEach((a, i) => {
        g.save(); g.translate(x0 + (i + (letter ? 1 : 0)) * gap, y - size * 0.06); g.rotate(a === '→' ? 0 : a === '↓' ? Math.PI / 2 : a === '↑' ? -Math.PI / 2 : Math.PI);
        g.beginPath(); g.moveTo(r, 0); g.lineTo(-r * 0.75, -r); g.lineTo(-r * 0.75, r); g.closePath(); g.fillStyle = INK; g.fill(); g.restore();
      });
    }
  }
  return w;
}
/** Text with button pictures written as {jump}. */
export function rich(g: G, s: string, cx: number, y: number, size: number, dev: Device, col = CREAM, draw = true): number {
  const parts = s.split(/(\{\w+\})/).filter(Boolean);
  const wOf = (p: string) => { if (p[0] === '{') return chip(g, p.slice(1, -1), dev, 0, 0, size, false); g.font = `500 ${size}px ${FONT}`; return g.measureText(p).width; };
  const total = parts.reduce((n, p) => n + wOf(p), 0);
  if (!draw) return total;
  let x = cx - total / 2;
  for (const p of parts) { const w = wOf(p); if (p[0] === '{') chip(g, p.slice(1, -1), dev, x, y, size, true); else label(g, p, x, y, size, col, 'left', true, 500); x += w; }
  return total;
}
export const HINTS: Record<string, string> = {
  gum: '{shoot} fires paste. It melts bubblegum!', high: 'Too far for one jump. {jump} again in the air, then {dash}!', glide: 'Hold {jump} as you fall to glide right across.', rock: 'That tartar is rock hard. {splat} in the air for a mega splat!',
  move: '{move} to move. Every step polishes the enamel!', jump: '{jump} to jump. Hold it to go higher.',
  stomp: 'Jump on plaque to pop it.', dash: 'Too far to jump? {dash} in the air to dash.',
  zip: 'Jump up to the floss to ride it. {jump} to let go.', splat: 'Spiky sides, soft top. {splat} in the air to splat it!',
  rope: 'Grab the floss loop, then {jump} at the top of the swing.', wall: 'Paste is sticky! Push into a wall and {jump} off it.',
  climb: 'Climb to the tip of the fang. {drop} drops through sticks.', soda: 'Soda! Keep climbing! Pop bubbles to bounce.',
  chain: 'Ride the floss to the end and you fly off. Steer onto the next line!',
  toffee: 'Toffee is sticky and your jumps get tiny. {splat} in the air to splat it off!', toffeewall: 'Splat the toffee first, then jump the wall.',
  chase: 'Here comes a gobstopper. RUN!', frost: 'Frost is slippery. Slide down a slope and jump off the end to fly!',
  yawn: 'Wait for the yawn, then jump. It carries you across.', headwind: 'This one blows against you. Go when it stops.', shelter: 'Hide behind the bumps while it blows.',
  wobbly: 'Nothing here keeps still. Plan your next jump early.', night: 'Lights out! Stay close to your own glow.',
  fountain: 'Hop into the fountain and ride it up.', pulse: 'These fountains stop and start. Wait for the fizz.', swing: 'Swing from loop to loop. {jump} at the top of the swing.',
  bull: 'Jump the charge. Once the Toffee Bull hits the wall, land on him!',
  chill: 'Keep moving! When the Big Chill gets stuck, land on its head!',
  gobbler: 'Dodge the gumballs. When it opens wide, fire {shoot} or {dash} into its mouth!',
  queenclimb: 'The Sugar Queen lives at the top.', queen: 'Bop the Sugar Queen when she swoops low: stomp or {dash} into her!',
  popcorn: 'Bouncy brushes throw you high. Three cavities to fill!', works: 'Three cavities are down in the works. Mind the soda.', mines: 'Tartar and toffee both need a {splat} splat. Fill three cavities!',
  chambers: 'Follow the fizz down and fill three cavities.', lines: 'Floss lines run through the caves. Fill three cavities!', decay: 'It is dark down there. Three cavities to fill.',
  kingroad: 'King Tartar is below. Dig down and finish this!', king: 'Dodge the slam, then {splat} on his head while he sees stars!',
  cavities: 'Three cavities are hidden below. {splat} splat to fill them!', tartar: 'Jump, then {splat} to splat through tartar.',
};
