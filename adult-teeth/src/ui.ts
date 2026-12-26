// Shared drawing for menus, hints and the heads-up display.
import { Bound, Keys, mainKey } from './keys';
type G = CanvasRenderingContext2D;
export const INK = '#3a1230', FONT = 'Fredoka, "Arial Rounded MT Bold", sans-serif';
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

const GLYPH: Record<string, [keys: string, pad: string]> = {
  move: ['← ↑ ↓ →', 'L'], choose: ['← →', 'L'], jump: ['Space', 'cross'], dash: ['Shift', 'square'], splat: ['C', 'circle'], shoot: ['V', 'triangle'], spin: ['F', 'R1'], centre: ['R', 'R3'], look: ['Mouse', 'R'], turn: ['Q E', 'R'], pause: ['Esc', 'Options'], ok: ['Enter', 'cross'], back: ['Esc', 'circle'],
};
/** Puts the player's own keys into every hint. */
export function showKeys(keys: Keys) {
  const k = (id: Bound) => mainKey(keys, id); for (const id of ['jump', 'dash', 'splat', 'spin', 'shoot', 'centre'] as const) GLYPH[id][0] = k(id); GLYPH.turn[0] = `${k('turnL')} ${k('turnR')}`;
  const m = (['left', 'up', 'down', 'right'] as const).map(k); GLYPH.move[0] = m.join(' ');
}
/** A key cap centred on x, for the controls screen. */
export function keycap(g: G, t: string, x: number, y: number, size: number) { key(g, t, x - key(g, t, 0, 0, size, false) / 2, y, size, true); }
function chip(g: G, name: string, dev: Device, x: number, y: number, size: number, draw: boolean): number {
  const t = GLYPH[name][dev === 'keys' ? 0 : 1];
  if (!t) return 0;
  const shape = { cross: '#5b9bff', square: '#e07cc8', circle: '#ff6b6b', triangle: '#4fd6b0' }[t];
  if (shape) {
    if (draw) {
      g.fillStyle = '#2b2436'; g.beginPath(); g.arc(x + size * 0.68, y, size * 0.68, 0, 7); g.fill();
      g.strokeStyle = shape; g.lineWidth = size * 0.14; g.lineCap = 'round'; g.beginPath(); const c = x + size * 0.68, r = size * 0.27;
      if (t === 'cross') { g.moveTo(c - r, y - r); g.lineTo(c + r, y + r); g.moveTo(c + r, y - r); g.lineTo(c - r, y + r); } else if (t === 'square') g.rect(c - r, y - r, r * 2, r * 2); else if (t === 'triangle') { g.moveTo(c, y - r * 1.1); g.lineTo(c + r * 1.1, y + r * 0.8); g.lineTo(c - r * 1.1, y + r * 0.8); g.closePath(); } else g.arc(c, y, r * 1.1, 0, 7);
      g.stroke();
    }
    return size * 1.36;
  }
  return key(g, t, x, y, size, draw);
}
function key(g: G, t: string, x: number, y: number, size: number, draw: boolean) {
  g.font = `600 ${size * 0.82}px ${FONT}`; const w = Math.max(size * ((t.match(/[←→↑↓]/g)?.length ?? 1) * 0.86 + 0.54), g.measureText(t).width + size * 0.9);
  if (draw) {
    g.fillStyle = INK; g.beginPath(); g.roundRect(x, y - size * 0.68, w, size * 1.46, size * 0.34); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.roundRect(x + 2.5, y - size * 0.68 + 2.5, w - 5, size * 1.18, size * 0.26); g.fill();
    const arrows = t.match(/[←→↑↓]/g);
    if (!arrows) label(g, t, x + w / 2, y - size * 0.02, size * 0.82, INK, 'center', false, 600);
    else {   // drawn by hand, since the font has no arrows
      const letter = t.replace(/[←→↑↓ ]/g, ''), n = arrows.length + (letter ? 1 : 0), gap = size * 0.72, x0 = x + w / 2 - (n - 1) * gap / 2, r = size * 0.27;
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
  wide: 'Too wide for one jump. {jump}, then {jump} again in the air!', high: 'Too high for one jump. {jump}, then {jump} again in the air!', far: 'A very wide gap. {jump}, {jump}, then hold {jump} to glide over.', gumdoor: 'Bubblegum! Stand back and melt it with {shoot}.', rockdoor: 'Cracked rock. Only the mega splat breaks it: {jump}, then {splat}!', vast: 'The widest gap yet. {jump}, {jump}, {dash} {dash}, then hold {jump} to glide.',
  move: '{move} to run. Every step polishes the enamel!', jump: '{jump} to jump. Hold it to go higher.', stomp: 'Jump on plaque to pop it, or {spin} to spin into it.',
  crust: 'Spiky sides, soft top! {jump} over it, then {splat} to slam it.', dash: 'Too far to jump? {jump}, then {dash} in the air.', bean: 'Coffee beans charge! {spin} to spin, and send them flying.',
  crumble: 'Biscuits crumble. Keep moving!', brush: 'Hop on the brush to bounce.', zip: 'Jump up to the floss to ride it. {jump} to let go.', sour: 'Lemons spit where you stand. Do not stand still!', rush: 'Clear run ahead. {dash} through the lot!',
  orbit: 'Run right round the fang. {turn} turns the view.', climb: 'The way up starts here.', wall: 'Paste is sticky! {jump} from wall to wall.', spiral: 'Jump for the floss and ride it round.', coffee: 'Coffee rises when you climb on. Do not stop!',
  river: 'Never swim in coffee. Cross it stone by stone.', peaks: 'Two peaks to climb. The brush gets you started.', glide: 'Bounce over on the bubbles, one after the other.',
  roast: 'Something big is grumbling in there. Hop across when you are ready.', stun: 'Trick it into a stump, then jump and {splat} on it!',
  cavities: 'Three cavities need filling. The arrow shows the nearest.', well: 'Go down the stair, then {splat} through the tartar.', tunnel: 'A tunnel! Follow it under the tooth.', lake: 'Cross the lake, then {splat} on the cavity.',
  gob: 'Gobstoppers roll down here. Step aside or jump over them!', chase: 'They are coming from behind now. Run!', ice: 'Mint ice is slippery. Ease off before the edge.', sweep: 'Jump the liquorice as it comes round.', chomp: 'Watch the ring on the floor. Run under when the tooth lifts.',
  updraft: 'Jump into the rising air and hold {jump} to float up.', gust: 'The wind pushes you along. Lean into it!', wheel: 'Hop on as a cotton roll swings by, and ride it round.', lines: 'Two lines, two ways across. The left one is worth a look.', spin: 'Gobstoppers come round the ramp. Hug the wall or jump them.', root: 'It is a long way down. Hop down the stair one step at a time.', pit: 'Hop down the stair. Something lives at the bottom.',
  peaks2: 'Up one peak, across, and down the other.', bubbles: 'Bubbles pop as you bounce. Keep hopping!', corners: 'Four cavities, one in each corner. Take them in any order.', caves: 'Three caves run under this tooth. {turn} helps you look around.', canal: 'Take the low tunnel. The cup on the far side wakes the coffee!',
  midnight: 'It is dark in there. Watch for glowing eyes.', castle: 'Fill the cavity on each of the four towers, then climb the keep.',
  gobking: 'King Gob is asleep. He will not like being woken.', bounce: 'Dodge until he makes himself dizzy, then jump and {splat} on him!', crud: 'Count Crud hides in there. He breathes through three vents.', vents: 'Quick! {splat} on all three vents before he coughs one clear, then {splat} on him!', drill: 'The dentist went home. The drill did not.', gum: 'Stand by the gum, step away as it dives, then {splat} on it!',
};
