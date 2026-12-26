import { incisor } from './levels/incisor';
import { canine } from './levels/canine';
import { molar } from './levels/molar';
import { Input } from './input';
import { Sound } from './audio';
import { Game, POLISH_GOAL, VIEW_H } from './game';
import { INK, label, panel, rich } from './render/ui';
import { fairyCoin, star, toothIcon } from './render/props';
import { HeroRig } from './render/hero';
import { newState } from './sim';
import { save, store } from './save';

const canvas = document.querySelector('canvas')!, g = canvas.getContext('2d', { alpha: false })!;
const input = new Input(), sound = new Sound();
sound.musicOn = save.music; sound.sfxOn = save.sfx;
input.onFirstInput = () => sound.unlock();
const levels = [incisor(), canine(), molar()];
// Which of the 20 map teeth each playable level sits on.
const SPOT = [14, 12, 18];

type Scene = 'title' | 'map' | 'play' | 'pause' | 'results';
let scene: Scene = 'title', game: Game | null = null, pick = 0, item = 0, t = 0, W = 1280, scale = 1, offX = 0, offY = 0, wipe = 0, wipeTo: (() => void) | null = null;
let newBest = false, mouse = { x: 0, y: 0, click: false }, buttons: { x: number; y: number; w: number; h: number; go: () => void; hover: () => void }[] = [];

function resize() {
  const dpr = Math.min(devicePixelRatio || 1, 2), cw = innerWidth * dpr, ch = innerHeight * dpr;
  canvas.width = cw; canvas.height = ch;
  W = Math.round(Math.max(1040, Math.min(1536, VIEW_H * cw / ch)));
  scale = Math.max(64, Math.floor(Math.min(cw / W, ch / VIEW_H) * 512)) / 512;   // whole pixels per terrain chunk
  offX = Math.round((cw - W * scale) / 2); offY = Math.round((ch - VIEW_H * scale) / 2);
  if (game) game.resize(W);
}
addEventListener('resize', resize);
const at = (e: MouseEvent) => { const k = canvas.width / innerWidth; mouse.x = (e.clientX * k - offX) / scale; mouse.y = (e.clientY * k - offY) / scale; };
addEventListener('mousemove', e => { at(e); buttons.find(hit)?.hover(); });
addEventListener('mousedown', e => { at(e); mouse.click = true; sound.unlock(); });
const hit = (b: { x: number; y: number; w: number; h: number }) => mouse.x > b.x && mouse.x < b.x + b.w && mouse.y > b.y && mouse.y < b.y + b.h;
document.addEventListener('visibilitychange', () => { if (document.hidden && scene === 'play') { scene = 'pause'; item = 0; sound.levels(true); } });

function go(fn: () => void) { if (!wipeTo) { wipeTo = fn; wipe = 0.001; } }
function open(i: number) { pick = i; game = new Game(levels[i], sound, input, W); scene = 'play'; sound.play(levels[i].theme); sound.levels(); }
function toMap() { game = null; scene = 'map'; sound.play('menu'); sound.levels(); }

function finish() {
  const G = game!, id = G.L.id, old = save.levels[id];
  newBest = !old || G.S.t < old.time;
  save.levels[id] = { time: Math.min(G.S.t, old?.time ?? 1e9), polish: Math.max(G.polish, old?.polish ?? 0), stars: Math.max(G.stars, old?.stars ?? 0), coins: G.coins.map((c, i) => c || !!old?.coins[i]) };
  store(); scene = 'results'; item = 0;
}
const clock = (s: number) => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`;

function menu(items: [string, () => void][], x: number, y: number, w: number) {
  if (input.pressed('down')) { item = (item + 1) % items.length; sound.fx('move'); }
  if (input.pressed('up')) { item = (item + items.length - 1) % items.length; sound.fx('move'); }
  items.forEach(([s, fn], i) => {
    const on = i === item, by = y + i * 66, bx = x - w / 2;
    panel(g, bx - (on ? 6 : 0), by, w + (on ? 12 : 0), 52, 26, on ? '#2fd0c5' : '#fff'); label(g, s, x, by + 27, 25, on ? '#fff' : INK, 'center', on ? INK : null, 600);
    buttons.push({ x: bx, y: by, w, h: 52, hover: () => { item = i; }, go: fn });
  });
  if (input.pressed('confirm')) { sound.fx('select'); items[item][1](); }
}
const soundItems = (): [string, () => void][] => [
  [`Music: ${sound.musicOn ? 'on' : 'off'}`, () => { save.music = sound.musicOn = !sound.musicOn; store(); sound.levels(true); }],
  [`Sounds: ${sound.sfxOn ? 'on' : 'off'}`, () => { save.sfx = sound.sfxOn = !sound.sfxOn; store(); sound.levels(true); }],
];

// --- Title
const rig = new HeroRig(), model = newState(levels[0]).p; rig.reset(model);
function mouthBg() {
  const r = g.createRadialGradient(W / 2, 380, 60, W / 2, 380, 900);
  r.addColorStop(0, '#ff9ea3'); r.addColorStop(0.5, '#ee6f86'); r.addColorStop(1, '#a93a6b'); g.fillStyle = r; g.fillRect(-300, -100, W + 600, VIEW_H + 200);
  g.save(); g.translate(W / 2, 400); g.rotate(t * 0.03);
  for (let i = 0; i < 14; i++) { g.rotate(Math.PI / 7); g.fillStyle = 'rgba(255,255,255,.06)'; g.beginPath(); g.moveTo(0, 0); g.lineTo(-110, -1100); g.lineTo(110, -1100); g.fill(); } g.restore();
  for (let i = 0; i < 18; i++) { const x = (i * 173 + Math.sin(t * 0.5 + i) * 26) % W, y = VIEW_H + 40 - ((t * (16 + i * 2) + i * 97) % (VIEW_H + 80)); g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = 2.5; g.beginPath(); g.arc(x, y, 6 + i % 5 * 4, 0, 7); g.stroke(); }
}
function bigTooth(x: number, y: number, w: number, h: number, wob = 0) {
  g.save(); g.translate(x, y); g.rotate(wob); g.beginPath(); g.moveTo(-w / 2, h); g.bezierCurveTo(-w * 0.58, h * 0.3, -w * 0.5, 0, -w * 0.25, 0); g.quadraticCurveTo(0, h * 0.09, w * 0.25, 0); g.bezierCurveTo(w * 0.5, 0, w * 0.58, h * 0.3, w / 2, h); g.closePath();
  g.strokeStyle = INK; g.lineWidth = 9; g.stroke(); g.fillStyle = '#fff8ea'; g.fill(); g.save(); g.clip(); g.fillStyle = 'rgba(200,140,130,.22)'; g.beginPath(); g.ellipse(w * 0.46, h * 0.6, w * 0.2, h * 0.7, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(-w * 0.26, h * 0.32, w * 0.055, h * 0.17, 0.12, 0, 7); g.fill(); g.restore(); g.restore();
}
function title(dt: number) {
  mouthBg();
  for (const [i, x] of [-560, -375, 375, 560].entries()) bigTooth(W / 2 + x, 520 + Math.abs(x) * 0.08, 172, 320, Math.sin(t * 0.8 + i) * 0.012);
  bigTooth(W / 2 - 96, 508, 186, 340); bigTooth(W / 2 + 96, 508, 186, 340);
  g.fillStyle = '#d9466c'; g.beginPath(); g.moveTo(0, VIEW_H); for (let x = 0; x <= W; x += 16) g.lineTo(x, 684 - Math.abs(Math.sin((x - W / 2) / 188 * Math.PI)) * 22); g.lineTo(W, VIEW_H); g.fill();
  const hop = Math.max(0, Math.sin(t * 2.6)), before = model.vy;
  model.vy = Math.cos(t * 2.6) > 0 && hop > 0 ? -400 : hop > 0 ? 300 : 0; model.grounded = hop <= 0; model.vx = 0; model.face = 1; model.x = 0; model.y = -hop * 15;
  if (before > 0 && model.grounded) rig.squash(-5);
  rig.update(model, dt); g.save(); g.translate(W / 2, 516); g.scale(3.5, 3.5); rig.draw(g, model, 0, -hop * 15, t); g.restore();
  g.save(); g.translate(W / 2, 148); g.rotate(-0.035); 'SQUIRT!'.split('').forEach((c, i) => { const x = [-262, -166, -66, 28, 100, 188, 266][i], y = Math.sin(t * 2.2 + i * 0.7) * 6; label(g, c, x, y + 7, 142, INK); label(g, c, x, y, 142, i % 3 === 1 ? '#8ff0e4' : i % 3 === 2 ? '#ffb3b5' : '#fff'); }); g.restore();
  label(g, 'The Baby Teeth', W / 2, 250, 42, '#ffe9a8');
  if (Math.sin(t * 4) > -0.6) { panel(g, W / 2 - 150, 626, 300, 58, 29); rich(g, '{ok}  to start', W / 2, 656, 26, input.device); }
  if (input.pressed('confirm') || mouse.click) { sound.fx('select'); sound.play('menu'); go(toMap); }
}

// --- Mouth map: 20 baby teeth, ten to an arch
function spot(i: number) {
  const up = i < 10, k = (i % 10) / 9, a = Math.PI * (0.06 + k * 0.88);
  return { x: W / 2 - Math.cos(a) * 330, y: up ? 330 - Math.sin(a) * 172 : 370 + Math.sin(a) * 172, a, up, kind: [2, 2, 1, 0, 0, 0, 0, 1, 2, 2][i % 10] };
}
function map() {
  mouthBg();
  g.fillStyle = INK; g.beginPath(); g.ellipse(W / 2, 350, 448, 282, 0, 0, 7); g.fill(); g.fillStyle = '#ff7d8f'; g.beginPath(); g.ellipse(W / 2, 350, 441, 275, 0, 0, 7); g.fill();
  g.fillStyle = '#d94b6a'; g.beginPath(); g.ellipse(W / 2, 350, 402, 240, 0, 0, 7); g.fill(); g.fillStyle = '#6e1c42'; g.beginPath(); g.ellipse(W / 2, 350, 282, 128, 0, 0, 7); g.fill();
  g.fillStyle = '#f2788c'; g.beginPath(); g.ellipse(W / 2, 425, 178, 68, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(180,50,80,.5)'; g.lineWidth = 5; g.beginPath(); g.moveTo(W / 2, 385); g.lineTo(W / 2, 470); g.stroke();
  for (let i = 0; i < 20; i++) {
    const s = spot(i), lv = SPOT.indexOf(i), on = lv === pick, done = lv >= 0 && save.levels[levels[lv].id], w = [44, 42, 58][s.kind], h = [54, 60, 56][s.kind];
    g.save(); g.translate(s.x, s.y); g.rotate((s.up ? -1 : 1) * (Math.PI / 2 - s.a) * 0.62 + (s.up ? Math.PI : 0)); if (on) { const k = 1.16 + Math.sin(t * 5) * 0.05; g.scale(k, k); }
    g.beginPath(); if (s.kind === 1) { g.moveTo(-w / 2, h / 2); g.bezierCurveTo(-w * 0.6, -h * 0.1, -w * 0.25, -h * 0.4, 0, -h * 0.62); g.bezierCurveTo(w * 0.25, -h * 0.4, w * 0.6, -h * 0.1, w / 2, h / 2); g.closePath(); } else g.roundRect(-w / 2, -h / 2, w, h, s.kind ? 20 : 13);
    g.strokeStyle = on ? '#ffcf3a' : INK; g.lineWidth = on ? 9 : 5; g.stroke(); if (on) { g.strokeStyle = INK; g.lineWidth = 3; g.stroke(); } g.fillStyle = lv < 0 ? '#c9a0a4' : done ? '#fff' : '#f3e2a0'; g.fill();
    if (s.kind === 2) { g.strokeStyle = 'rgba(120,60,70,.35)'; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(-13, 0); g.lineTo(13, 0); g.moveTo(0, -12); g.lineTo(0, 12); g.stroke(); }
    if (lv >= 0) { g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.ellipse(-w * 0.24, -h * 0.12, 4, 10, 0.2, 0, 7); g.fill(); } g.restore();
    if (lv >= 0) buttons.push({ x: s.x - 36, y: s.y - 36, w: 72, h: 72, hover: () => { if (pick !== lv) { pick = lv; sound.fx('move'); } }, go: () => { sound.fx('select'); go(() => open(lv)); } });
  }
  const cur = spot(SPOT[pick]); g.save(); g.translate(cur.x, cur.y - 52 - Math.abs(Math.sin(t * 3.4)) * 13); g.scale(0.95, 0.95); model.vx = 0; model.vy = 0; model.grounded = true; rig.cape = []; rig.reset({ ...model, x: 0, y: 0 }); rig.draw(g, { ...model, x: 0, y: 0 }, 0, 0, t); g.restore();
  label(g, 'Pick a tooth', W / 2, 46, 38);
  const L = levels[pick], b = save.levels[L.id];
  panel(g, W / 2 - 390, 594, 780, 102, 28); label(g, L.name, W / 2 - 360, 628, 32, INK, 'left', null); label(g, L.blurb, W / 2 - 360, 665, 19, '#7a4a70', 'left', null, 500);
  for (let i = 0; i < 3; i++) { star(g, W / 2 + 170 + i * 40, 626, 18); g.strokeStyle = INK; g.lineWidth = 4; g.lineJoin = 'round'; g.stroke(); g.fillStyle = b && i < b.stars ? '#ffcf3a' : '#e5d5da'; g.fill(); fairyCoin(g, W / 2 + 295 + i * 32, 626, 11, 0, !!b?.coins[i]); }
  label(g, b ? `Best ${clock(b.time)}, ${Math.floor(b.polish * 100)}% polished` : 'Not cleaned yet', W / 2 + 152, 667, 19, '#7a4a70', 'left', null, 500);
  rich(g, '{move} choose', 110, 672, 19, input.device, '#fff', INK); rich(g, '{ok} play', W - 100, 672, 19, input.device, '#fff', INK);
  // Order along the lower arch: canine, incisor, molar
  const order = [1, 0, 2], d = +(input.pressed('right') || input.pressed('down')) - +(input.pressed('left') || input.pressed('up'));
  if (d) { pick = order[(order.indexOf(pick) + d + 3) % 3]; sound.fx('move'); }
  if (input.pressed('confirm')) { sound.fx('select'); go(() => open(pick)); } else if (input.pressed('back')) go(() => { scene = 'title'; });
}

function shade(a: number) { g.fillStyle = `rgba(74,31,69,${a})`; g.fillRect(0, 0, W, VIEW_H); }
function pause() {
  game!.draw(g, scale); shade(0.55); panel(g, W / 2 - 240, 96, 480, 530, 40); label(g, 'Paused', W / 2, 152, 48, '#fff');
  menu([['Keep going', resume], ['Start again', () => go(() => open(pick))], ...soundItems(), ['Back to the map', () => go(toMap)]], W / 2, 202, 330);
  rich(g, '{jump} jump   {dash} dash   {splat} splat', W / 2, 578, 20, input.device);
  if (input.pressed('pause') || input.pressed('back')) resume();
}
function resume() { scene = 'play'; sound.levels(); }
function results() {
  const G = game!; G.draw(g, scale); shade(0.5); panel(g, W / 2 - 310, 70, 620, 580, 44); label(g, 'Squeaky clean!', W / 2, 128, 54, '#8ff0e4');
  const since = G.finished - 1.5, rows: [string, boolean, string][] = [['Reached the golden brush', true, clock(G.S.t) + (newBest ? '  new best!' : '')], [`Polished ${POLISH_GOAL * 100}% of the tooth`, G.polish >= POLISH_GOAL, `${Math.floor(G.polish * 100)}%`], ['Found 3 fairy coins', G.coins.every(Boolean), `${G.coins.filter(Boolean).length}/3`]];
  rows.forEach(([s, ok, v], i) => {
    const y = 208 + i * 70, k = Math.max(0, Math.min(1, (since - i * 0.3) * 4)), r = 25 * (ok ? 1 + Math.sin(k * Math.PI) * 0.5 : 1);
    star(g, W / 2 - 250, y, ok && k > 0 ? r : 25); g.strokeStyle = INK; g.lineWidth = 5; g.lineJoin = 'round'; g.stroke(); g.fillStyle = ok && k > 0 ? '#ffcf3a' : '#e5d5da'; g.fill();
    label(g, s, W / 2 - 205, y - 12, 24, INK, 'left', null, 600); label(g, v, W / 2 - 205, y + 16, 19, '#7a4a70', 'left', null, 500);
  });
  label(g, `Mints ${G.mints}/${G.mintTotal}     Faints ${G.S.faints}`, W / 2, 410, 20, '#7a4a70', 'center', null, 500);
  menu([['Back to the map', () => go(toMap)], ['Play again', () => go(() => open(pick))]], W / 2, 446, 330);
  toothIcon(g, W / 2 + 250, 124, 46, '#fff', INK); toothIcon(g, W / 2 - 250, 124, 46, '#fff', INK);
}

let last = performance.now();
let halted = false;
function frame(now: number) {
  if (halted) return;
  const dt = Math.max(0, Math.min(0.05, (now - last) / 1000)); last = now;
  input.poll(); render(dt); mouse.click = false; requestAnimationFrame(frame);
}
function render(dt: number) {
  t += dt; sound.update();
  g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = INK; g.fillRect(0, 0, canvas.width, canvas.height);
  g.setTransform(scale, 0, 0, scale, offX, offY); g.save(); g.beginPath(); g.rect(0, 0, W, VIEW_H); g.clip();
  buttons = [];
  if (input.pressed('mute')) { save.music = sound.musicOn = !sound.musicOn; store(); sound.levels(scene === 'pause'); }
  if (scene === 'title') title(dt);
  else if (scene === 'map') map();
  else if (scene === 'play') {
    game!.update(dt, wipeTo ? { x: 0, y: 0, jump: false, jumpP: false, dashP: false, downP: false } : input.controls()); game!.draw(g, scale);
    if (input.pressed('pause') && !game!.S.done && !wipeTo) { scene = 'pause'; item = 0; sound.levels(true); sound.fx('select'); }
    if (game!.finished > 1.5) finish();
  } else if (scene === 'pause') pause();
  else results();
  if (mouse.click && !wipeTo) buttons.find(hit)?.go();
  // Toothpaste wipe between screens
  if (wipe > 0) {
    wipe += dt * 2.5;
    if (wipe >= 1 && wipeTo) { const f = wipeTo; wipeTo = null; item = 0; f(); }
    const k = wipe < 1 ? wipe : 2 - wipe;
    if (k <= 0) wipe = 0;
    else for (let i = 0; i < 6; i++) { g.strokeStyle = ['#fff', '#2fd0c5', '#fff', '#ff6f73', '#fff', '#2fd0c5'][i]; g.lineWidth = 126; g.lineCap = 'round'; const y = 60 + i * 120, len = (W + 260) * Math.min(1, Math.max(0, k * 1.35 - i * 0.06)); if (len <= 0) continue; g.beginPath(); if (wipe < 1) { g.moveTo(-130, y); g.lineTo(-130 + len, y); } else { g.moveTo(W + 130, y); g.lineTo(W + 130 - len, y); } g.stroke(); }
  }
  g.restore();
}

// Lets the build checks drive the game without a keyboard.
Object.assign(window, { squirt: { levels, sound, open, render, finish, resize, game: () => game, scene: (s: Scene) => { scene = s; }, stop: () => { halted = true; } } });
resize();
void Promise.all([500, 600, 700].map(w => document.fonts.load(`${w} 20px Fredoka`))).finally(() => requestAnimationFrame(frame));
