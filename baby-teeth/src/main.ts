import * as THREE from 'three';
import { levels as make } from './levels';
import { Input } from './input';
import { BOUND, SLOTS, bind, defaults, keyName, reserved, unbind } from './keys';
import { Sound } from './audio';
import { Game, POLISH_GOAL, VIEW_H } from './game';
import { CREAM, GOLD, MINT, SOFT, button, keycap, label, panel, rich, showKeys, star, FONT } from './render/ui';
import { HeroRig } from './render/hero';
import { newState } from './sim';
import { CROWNS, UNLOCKS, movesFor, restart, save, store, untold } from './save';
import { Engine, QUALITY } from './gfx/engine';
import { Mouth } from './gfx/mouth';
import { Stage } from './gfx/stage';
import { Hero3 } from './gfx/hero3';
import { shootIcons } from './gfx/icons';

const canvas = document.querySelector<HTMLCanvasElement>('#ui')!, world = document.querySelector<HTMLCanvasElement>('#world')!, g = canvas.getContext('2d')!;
if (!save.keys) save.keys = defaults(); showKeys(save.keys);
const input = new Input(save.keys), sound = new Sound(), icons = shootIcons(), engine = new Engine(world);
 sound.musicOn = save.music; sound.sfxOn = save.sfx;
input.onFirstInput = () => sound.unlock();
const levels = make.map(f => f()), SPOT = levels.map(l => l.spot);

type Scene = 'title' | 'map' | 'play' | 'pause' | 'keys' | 'results' | 'unlock' | 'over';
let scene: Scene = 'title', game: Game | null = null, stage: Stage | null = null, pick = 0, item = 0, t = 0, W = 1280, scale = 1, offX = 0, offY = 0, wipe = 0, wipeTo: (() => void) | null = null;
/** First level in our suggested order that hasn't been cleaned yet, or -1. */
const nextUp = () => levels.findIndex(l => !save.levels[l.id]);
pick = Math.max(0, nextUp());
const ids = levels.map(l => l.id);
/** Teeth open one at a time; anything already cleaned stays open. */
const locked = (i: number) => { const n = nextUp(); return n >= 0 && i > n && !save.levels[ids[i]]; };
let shown = 0, learned: (typeof UNLOCKS)[number] | null = null, nope = 0, fresh = false, newBest = false, mouse = { x: 0, y: 0, nx: 0, ny: 0, click: false }, buttons: { x: number; y: number; w: number; h: number; go: () => void; hover: () => void }[] = [];

// --- The mouth: map, title and level backdrop
if (save.gfx !== undefined) { engine.fixed = true; engine.setLevel(save.gfx); }
const mouth = new Mouth(engine.env, true), backdrop = new Mouth(engine.env, false), rig = new HeroRig(), model = newState(levels[0]).p, squirt = new Hero3();
const DEEP = new THREE.Color(0x1c0410), COOL = new THREE.Color('#d4ccf2');
squirt.root.traverse(o => { o.castShadow = true; }); const perch = new THREE.Group(); squirt.addTo(perch); mouth.scene.add(perch);
const eye = new THREE.Vector3(0, 0.2, 25), aim = new THREE.Vector3(0, -0.1, 0), stand = new THREE.Vector3(); let hopT = 1, tip = 0; const hopFrom = new THREE.Vector3();
function paintTeeth(dt: number) {
  mouth.teeth.forEach((q, i) => {
    const lv = SPOT.indexOf(i), b = lv >= 0 ? save.levels[levels[lv].id] : undefined, to = scene === 'title' ? [0, 0, 0] : [0.85 * (1 - (b?.polish ?? 0)), locked(lv) ? 0.72 : 0, lv === pick ? 0.55 + Math.sin(t * 4) * 0.2 : b && b.polish >= 1 ? 0.16 : 0], k = Math.min(1, dt * 6 + 0.02);
    q.grime.value += (to[0] - q.grime.value) * k; q.dim.value += (to[1] - q.dim.value) * k; q.lit.value += (to[2] - q.lit.value) * k; const s = lv === pick && scene === 'map' ? 1.07 : 1; q.holder.scale.lerp(new THREE.Vector3(s, s, s), k);
  });
}
function mouthScene(dt: number) {
  squirt.golden(save.crowns.length >= CROWNS);
  const title = scene === 'title', to = title ? new THREE.Vector3(Math.sin(t * 0.25) * 0.6, -1.0, 16.5) : new THREE.Vector3(Math.sin(t * 0.2) * 0.35 + mouse.nx * 0.5, 0.1 - mouse.ny * 0.3, 24.5), look = title ? new THREE.Vector3(0, -1.55, 0) : new THREE.Vector3(0, -0.62, 0), k = Math.min(1, dt * 3.2);
  eye.lerp(to, k); aim.lerp(look, k); mouth.cam.position.copy(eye); mouth.cam.aspect = W / VIEW_H; mouth.cam.updateProjectionMatrix(); mouth.cam.lookAt(aim); mouth.update(t); paintTeeth(dt);
  const top = !title && mouth.teeth[SPOT[pick]].upper, a = title ? mouth.spot(14).lerp(mouth.spot(15), 0.5) : mouth.spot(SPOT[pick]); a.y += top ? 0.03 : -0.03;
  if (hopT < 1) { hopT = Math.min(1, hopT + dt * 2.6); stand.lerpVectors(hopFrom, a, hopT); stand.y += Math.sin(hopT * Math.PI) * (top ? -0.8 : 1); if (hopT >= 1) rig.squash(-6); } else stand.copy(a);
  model.x = 0; model.y = 0; model.vx = 0; model.vy = hopT < 1 ? (hopT < 0.5 ? -400 : 350) : 0; model.grounded = hopT >= 1; model.dead = 0; model.inv = 0; rig.update(model, Math.max(dt, 0.0001)); rig.sq += Math.sin(t * 2.4) * 0.0025;
  tip += ((top ? Math.PI : 0) - tip) * Math.min(1, dt * 11); perch.rotation.z = tip;      // paste is sticky, so he hangs from the upper teeth
  perch.position.copy(stand); perch.scale.setScalar(title ? 1.75 : 1.25); squirt.update(model, rig, 0, 0, t, dt); engine.render(mouth.scene, mouth.cam, { vignette: 1.25, ao: 0.8, focus: [0, mouth.cam.position.z + 1, mouth.cam.position.z + 12], lens: 0.9, fog: DEEP, fogAmount: 0.035, bloom: 0.24, sat: 1.1, shade: COOL }, t);
}
const onScreen = (v: THREE.Vector3) => { const p = v.clone().project(mouth.cam); return { x: (p.x * 0.5 + 0.5) * W, y: (0.5 - p.y * 0.5) * VIEW_H }; };

function resize() {
  const dpr = Math.min(devicePixelRatio || 1, 2), cw = Math.round(innerWidth * dpr), ch = Math.round(innerHeight * dpr); canvas.width = cw; canvas.height = ch;
  W = Math.round(Math.max(1040, Math.min(1536, VIEW_H * cw / ch))); scale = Math.min(cw / W, ch / VIEW_H); offX = Math.round((cw - W * scale) / 2); offY = Math.round((ch - VIEW_H * scale) / 2);
  const w = Math.round(W * scale), h = Math.round(VIEW_H * scale); engine.resize(w, h); Object.assign(world.style, { left: `${offX / dpr}px`, top: `${offY / dpr}px`, width: `${w / dpr}px`, height: `${h / dpr}px` }); game?.resize(W);
}
addEventListener('resize', resize);
const at = (e: MouseEvent) => { const k = canvas.width / innerWidth; mouse.x = (e.clientX * k - offX) / scale; mouse.y = (e.clientY * k - offY) / scale; mouse.nx = e.clientX / innerWidth * 2 - 1; mouse.ny = e.clientY / innerHeight * 2 - 1; };
addEventListener('mousemove', e => { at(e); buttons.find(hit)?.hover(); });
addEventListener('mousedown', e => { at(e); mouse.click = true; sound.unlock(); });
const hit = (b: { x: number; y: number; w: number; h: number }) => mouse.x > b.x && mouse.x < b.x + b.w && mouse.y > b.y && mouse.y < b.y + b.h;
document.addEventListener('visibilitychange', () => { if (document.hidden && scene === 'play') { scene = 'pause'; item = 0; sound.levels(true); } });

function go(fn: () => void) { if (!wipeTo) { wipeTo = fn; wipe = 0.001; } }
function open(i: number) { if (locked(i)) return; pick = i; hopT = 1; stage?.free(); stage = new Stage(levels[i], engine, backdrop); game = new Game(levels[i], sound, input, W, stage, icons, movesFor(ids)); scene = 'play'; sound.play(levels[i].tune ?? levels[i].theme); sound.levels(); }
function toMap() { stage?.free(); stage = null; game = null; scene = 'map'; hopT = 1; sound.play('menu'); sound.levels(); }
function choose(i: number) { if (i === pick) return; hopFrom.copy(stand); hopT = 0; pick = i; sound.fx('move'); }

function finish() {
  const G = game!, id = G.L.id, old = save.levels[id]; newBest = !old || G.S.t < old.time; shown = 0;
  save.levels[id] = { time: Math.min(G.S.t, old?.time ?? 1e9), polish: Math.max(G.polish, old?.polish ?? 0), stars: Math.max(G.stars, old?.stars ?? 0), coins: G.coins.map((c, i) => c || !!old?.coins[i]) };
  learned = untold(ids); store(); scene = 'results'; item = 0;
}
const clock = (s: number) => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`;
const pic = (c: HTMLCanvasElement, x: number, y: number, s: number, on = true) => { g.save(); if (!on) g.globalAlpha *= 0.28; g.drawImage(c, x - s / 2, y - s / 2, s, s); g.restore(); };

function menu(items: [string, () => void][], x: number, y: number, w: number) {
  if (input.pressed('navDown')) { item = (item + 1) % items.length; sound.fx('move'); }
  if (input.pressed('navUp')) { item = (item + items.length - 1) % items.length; sound.fx('move'); }
  items.forEach(([s, fn], i) => { const by = y + i * 62; button(g, s, x - w / 2, by, w, 50, i === item); buttons.push({ x: x - w / 2, y: by, w, h: 50, hover: () => { item = i; }, go: fn }); });
  if (input.pressed('confirm')) { sound.fx('select'); items[item][1](); }
}
const soundItems = (): [string, () => void][] => [
  [`Music: ${sound.musicOn ? 'on' : 'off'}`, () => { save.music = sound.musicOn = !sound.musicOn; store(); sound.levels(true); }],
  [`Sounds: ${sound.sfxOn ? 'on' : 'off'}`, () => { save.sfx = sound.sfxOn = !sound.sfxOn; store(); sound.levels(true); }],
];

/** The logo: letters of glossy paste. */
function logo(cx: number, cy: number, size: number) {
  g.save(); g.translate(cx, cy); g.font = `700 ${size}px ${FONT}`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.lineJoin = 'round'; const word = 'Squirt!', wide = g.measureText(word).width; let x = -wide / 2;
  const each = (f: (c: string, x: number, y: number, i: number) => void) => { x = -wide / 2; [...word].forEach((c, i) => { f(c, x, Math.sin(t * 1.8 + i * 0.6) * size * 0.02, i); x += g.measureText(c).width; }); };
  g.save(); g.shadowColor = 'rgba(40,0,20,.65)'; g.shadowBlur = 34; g.shadowOffsetY = 14; g.strokeStyle = '#7c0f33'; g.lineWidth = size * 0.2; each((c, a, b) => g.strokeText(c, a, b + size * 0.03)); g.restore(); g.strokeStyle = '#a81a45'; g.lineWidth = size * 0.17; each((c, a, b) => g.strokeText(c, a, b));
  each((c, a, b, i) => {
    const f = g.createLinearGradient(0, b - size * 0.42, 0, b + size * 0.42), p = i % 3 === 1 ? ['#c8fff6', '#35d8c8', '#07908b'] : i % 3 === 2 ? ['#ffd0cc', '#ff625f', '#c81f38'] : ['#ffffff', '#f3f7ff', '#b6c6e4']; p.forEach((q, j) => f.addColorStop([0.1, 0.52, 1][j], q)); g.fillStyle = f; g.fillText(c, a, b);
    g.save(); g.beginPath(); g.rect(a - 5, b - size * 0.5, size, size * 0.42); g.clip(); g.fillStyle = 'rgba(255,255,255,.34)'; g.fillText(c, a, b - size * 0.012); g.restore();
  }); g.restore();
}
function title(dt: number) {
  const going = Object.keys(save.levels).length > 0; if (going) {
    mouthScene(dt); logo(W / 2, 128, 158); label(g, 'The Baby Teeth', W / 2, 226, 34, GOLD, 'center', true, 500);
    const start = (f: () => void) => () => { f(); sound.play('menu'); scene = 'map'; hopFrom.copy(stand); hopT = 0; learned = untold(ids); if (learned) teach(); };
    menu(fresh ? [['Keep my progress', () => { fresh = false; item = 0; }], ['Erase it and start again', start(() => { restart(); fresh = false; pick = 0; })]] : [[`Continue: ${Object.keys(save.levels).length} of ${levels.length} teeth`, start(() => {})], ['New game', () => { fresh = true; item = 0; }]], W / 2, 560, 400);
    return;
  }
  mouthScene(dt); logo(W / 2, 128, 158); label(g, 'The Baby Teeth', W / 2, 226, 34, GOLD, 'center', true, 500);
  g.globalAlpha = 0.72 + Math.sin(t * 3.5) * 0.28; panel(g, W / 2 - 135, 640, 270, 52, 26); rich(g, '{ok}  to start', W / 2, 666, 23, input.device); g.globalAlpha = 1;
  if (input.pressed('confirm') || mouse.click) { sound.fx('select'); sound.play('menu'); scene = 'map'; hopFrom.copy(stand); hopT = 0; mouse.click = false; }
}
/** Opens a level from the map, or shakes the padlock. */
function enter(i: number) { if (locked(i)) { nope = 0.4; sound.fx('stuck'); } else { sound.fx('select'); go(() => open(i)); } }
function padlock(x: number, y: number, s: number) {
  g.save(); g.translate(x, y); g.shadowColor = 'rgba(30,4,20,.6)'; g.shadowBlur = s * 0.4; g.lineCap = 'round'; g.lineWidth = s * 0.17; g.strokeStyle = '#e9d3c4'; g.beginPath(); g.arc(0, -s * 0.18, s * 0.27, Math.PI, 0); g.lineTo(s * 0.27, 0); g.moveTo(-s * 0.27, -s * 0.18); g.lineTo(-s * 0.27, 0); g.stroke();
  const f = g.createLinearGradient(0, 0, 0, s * 0.6); f.addColorStop(0, '#ffd36b'); f.addColorStop(1, '#d98a1c'); g.fillStyle = f; g.beginPath(); g.roundRect(-s * 0.42, -s * 0.05, s * 0.84, s * 0.64, s * 0.14); g.fill(); g.shadowBlur = 0; g.fillStyle = '#5a2408'; g.beginPath(); g.arc(0, s * 0.2, s * 0.1, 0, 7); g.fill(); g.fillRect(-s * 0.045, s * 0.2, s * 0.09, s * 0.2); g.restore();
}
/** The gold crown here is still waiting, and Squirt now knows the move it takes. */
const canCrown = (L: (typeof levels)[number]) => !!(save.levels[L.id] && movesFor(ids) & L.crownMove && !save.crowns.includes(L.id));
function map(dt: number) {
  nope = Math.max(0, nope - dt);
  mouthScene(dt); SPOT.forEach((n, lv) => { const q = onScreen(mouth.spot(n, 0.6)); buttons.push({ x: q.x - 42, y: q.y - 42, w: 84, h: 84, hover: () => choose(lv), go: () => enter(lv) }); });
  SPOT.forEach((n, lv) => { if (locked(lv)) { const q = onScreen(mouth.spot(n, 0.55)); padlock(q.x + (lv === pick ? Math.sin(nope * 50) * nope * 14 : 0), q.y, lv === pick ? 34 : 24); } });
  SPOT.forEach((n, lv) => { if (canCrown(levels[lv])) { const q = onScreen(mouth.spot(n, 0.62)); pic(icons.crown, q.x, q.y + Math.sin(t * 3 + lv) * 3, 34); } });
  const crown = !levels[pick].crownMove || save.crowns.includes(ids[pick]) || !save.levels[ids[pick]] ? '' : canCrown(levels[pick]) ? 'You can reach the gold crown here now!' : 'A gold crown is waiting here for a move you will learn later.';
  const shut = locked(pick), L = levels[pick], b = save.levels[L.id], px = W / 2 - 400, py = 604; panel(g, px, py, 800, 94, 30, 0.8); label(g, L.name, px + 34, py + 34, 28, CREAM, 'left'); const nameW = g.measureText(L.name).width + 10; label(g, shut ? `Locked. Clean ${levels[nextUp()].name} first.` : crown ? crown : L.blurb, px + 34, py + 66, 18, crown && canCrown(L) ? GOLD : SOFT, 'left', true, 500);
  label(g, `${pick + 1} of ${levels.length}   ${L.tooth}`, px + 40 + nameW, py + 36, 17, GOLD, 'left', true, 500);
  for (let i = 0; i < 3; i++) { star(g, px + 532 + i * 32, py + 33, 13, !!b && i < b.stars); pic(icons.coin, px + 634 + i * 30, py + 33, 34, !!b?.coins[i]); } if (L.crownMove) pic(icons.crown, px + 730, py + 33, 42, save.crowns.includes(L.id)); if (b && b.polish >= 1) pic(icons.gem, px + 768, py + 33, 40);
  label(g, b ? `Best ${clock(b.time)}   ${Math.floor(b.polish * 100)}% polished` : 'Not cleaned yet', px + 518, py + 67, 18, SOFT, 'left', true, 500);
  panel(g, 24, 20, 330, 48, 24, 0.55); rich(g, '{move} choose    {ok} play', 189, 45, 19, input.device);
  const all = Object.values(save.levels), won = levels.filter(l => save.levels[l.id]).length, gems = all.filter(l => l.polish >= 1).length;
  panel(g, W - 490, 20, 466, 48, 24, 0.55); pic(icons.crown, W - 458, 44, 40); label(g, `${save.crowns.length} of ${CROWNS}`, W - 436, 46, 20, CREAM, 'left'); pic(icons.life, W - 360, 43, 44); label(g, `×${save.lives}`, W - 342, 46, 20, CREAM, 'left'); star(g, W - 274, 44, 13, true); label(g, `${all.reduce((n, l) => n + l.stars, 0)} of ${levels.length * 3}`, W - 252, 46, 20, CREAM, 'left'); pic(icons.gem, W - 134, 44, 36); label(g, `${gems} of ${levels.length}`, W - 112, 46, 20, CREAM, 'left');
  if (won === levels.length) label(g, gems === won ? 'Every single tooth is perfect!' : 'The whole mouth is clean!', W / 2, 108, 40, MINT);
  const up = nextUp(); if (up >= 0 && up !== pick) { const flip = mouth.teeth[SPOT[up]].upper, q = onScreen(mouth.spot(SPOT[up], 1.25)), y = q.y + (flip ? 1 : -1) * (12 + Math.sin(t * 4) * 4); g.save(); g.shadowColor = GOLD; g.shadowBlur = 14; g.fillStyle = GOLD; g.beginPath(); const s = flip ? -1 : 1; g.moveTo(q.x, y + 9 * s); g.lineTo(q.x - 11, y - 7 * s); g.lineTo(q.x + 11, y - 7 * s); g.fill(); g.restore(); label(g, 'Next', q.x, y - 20 * s, 17, GOLD); }
  // Left and right follow the arch; up and down swap between the arches.
  const n = SPOT[pick], d = +input.pressed('navRight') - +input.pressed('navLeft'); if (d) choose(SPOT.indexOf(Math.floor(n / 10) * 10 + (n % 10 + d + 10) % 10)); else if (input.pressed('navUp') && n > 9) choose(SPOT.indexOf(n - 10)); else if (input.pressed('navDown') && n < 10) choose(SPOT.indexOf(n + 10));
  if (input.pressed('confirm')) enter(pick); else if (input.pressed('back')) { scene = 'title'; item = 0; fresh = false; }
}

function shade(a: number) { g.fillStyle = `rgba(30,4,22,${a})`; g.fillRect(0, 0, W, VIEW_H); }
function pause() {
  game!.draw(g, false); shade(0.5); panel(g, W / 2 - 235, 36, 470, 646, 38, 0.86); label(g, 'Paused', W / 2, 84, 44);
  menu([['Keep going', resume], ['Start again', () => go(() => open(pick))], ['Controls', () => { scene = 'keys'; row = slot = 0; note = ''; }], ...soundItems(), [`Graphics: ${QUALITY[engine.level].toLowerCase()}`, () => { save.gfx = (engine.level + 2) % 3; engine.fixed = true; engine.setLevel(save.gfx); store(); }], ['Back to the map', () => go(toMap)]], W / 2, 124, 330);
  label(g, `${Math.round(engine.fps)} frames a second`, W / 2, 578, 17);
  const known = movesFor(ids); rich(g, `{jump} jump   {dash} dash   {splat} splat${known & 2 ? '   {shoot} shoot' : ''}`, W / 2, 630, 19, input.device); if (input.pressed('pause') || input.pressed('back')) resume();
}
let row = 0, slot = 0, note = '', waiting = false;
/** Every move, its keys and its PS5 button. Pick a key and press another to change it. */
function keysScreen() {
  const keys = save.keys!, done = () => { input.capture = null; waiting = false; scene = 'pause'; item = 2; }, changed = () => { input.bind(keys); showKeys(keys); store(); };
  game!.draw(g, false); shade(0.55); const x = W / 2 - 400, y0 = 158, H = 43; panel(g, x, 28, 800, 664, 38, 0.92); label(g, 'Controls', W / 2, 74, 42); label(g, 'Keyboard', x + 420, 122, 18, GOLD, 'center', true, 500); label(g, 'PS5', x + 716, 122, 18, GOLD, 'center', true, 500);
  const edit = () => { waiting = true; note = ''; input.capture = code => { waiting = false; if (code === 'Escape') return; if (reserved(code)) { note = 'That key is needed by the menus. Try another.'; sound.fx('stuck'); return; } bind(keys, BOUND[row].id, slot, code); changed(); sound.fx('checkpoint'); }; };
  BOUND.forEach((b, i) => {
    const y = y0 + i * H; if (i === row) { g.fillStyle = 'rgba(255,235,232,.09)'; g.beginPath(); g.roundRect(x + 24, y - 20, 752, 40, 20); g.fill(); } label(g, b.name, x + 48, y + 1, 21, i === row ? CREAM : SOFT, 'left', true, 500);
    for (let j = 0; j < SLOTS; j++) {
      const cx = x + 310 + j * 112, on = i === row && j === slot, k = keys[b.id][j]; g.save(); if (on) { g.shadowColor = MINT; g.shadowBlur = 14; g.strokeStyle = MINT; g.lineWidth = 2.5; } else { g.strokeStyle = 'rgba(255,225,220,.2)'; g.lineWidth = 1.5; } g.beginPath(); g.roundRect(cx - 50, y - 17, 100, 34, 17); g.stroke(); g.restore();
      if (on && waiting) label(g, 'Press a key', cx, y + 1, 15, MINT); else if (k) keycap(g, keyName(k), cx, y, 17); else label(g, '+', cx, y, 19, 'rgba(255,225,220,.4)');
      if (!waiting) buttons.push({ x: cx - 50, y: y - 17, w: 100, h: 34, hover: () => { row = i; slot = j; }, go: () => { row = i; slot = j; edit(); } });
    }
    rich(g, `{${b.pad}}`, x + 716, y, 18, 'pad');
  });
  const end: [string, () => void][] = [['Back to the original keys', () => { save.keys = defaults(); input.bind(save.keys); showKeys(save.keys); store(); note = 'All keys are back to how they started.'; }], ['Done', done]];
  end.forEach(([s, fn], i) => { const r = BOUND.length + i, bx = x + 48 + i * 364; button(g, s, bx, 588, 340, 48, row === r); if (!waiting) buttons.push({ x: bx, y: 588, w: 340, h: 48, hover: () => { row = r; }, go: fn }); });
  rich(g, note || (waiting ? 'Press the new key, or Esc to leave it as it is.' : row < BOUND.length ? '{ok} change    Delete removes    {back} done' : '{back} done'), W / 2, 556, 17, input.device, note ? GOLD : SOFT);
  if (waiting) { if (input.device === 'pad' && input.pressed('back')) { waiting = false; input.capture = null; } return; }
  const n = BOUND.length, go2 = (d: number) => { row = (row + d + n + 2) % (n + 2); sound.fx('move'); };
  if (input.pressed('navDown')) go2(row === n ? 2 : 1); else if (input.pressed('navUp')) go2(row === n + 1 ? -2 : -1);
  const d = +input.pressed('navRight') - +input.pressed('navLeft'); if (d) { if (row < n) slot = (slot + d + SLOTS) % SLOTS; else row = row === n ? n + 1 : n; sound.fx('move'); }
  if (input.pressed('confirm')) { sound.fx('select'); if (row < n) edit(); else end[row - n][1](); }
  else if (input.pressed('clear') && row < n) { if (unbind(keys, BOUND[row].id, slot)) { changed(); sound.fx('move'); } else { note = 'A move needs at least one key.'; sound.fx('stuck'); } }
  else if (input.pressed('back') || input.pressed('pause')) done();
}
function resume() { scene = 'play'; sound.levels(); }
function results(dt: number) {
  shown += dt; const next = nextUp(), G = game!, full = G.S.cleanCount === G.L.polishTotal; G.draw(g, false); shade(0.42); panel(g, W / 2 - 310, 58, 620, 604, 42, 0.86); label(g, full ? 'Perfect shine!' : 'Squeaky clean!', W / 2, 116, 50, MINT);
  const since = shown, rows: [string, boolean, string][] = [['Reached the golden brush', true, clock(G.S.t) + (newBest ? '   New best!' : '')], [`Polished ${POLISH_GOAL * 100}% of the tooth`, G.polish >= POLISH_GOAL, `${Math.floor(G.polish * 100)}%`], ['Found 3 fairy coins', G.coins.every(Boolean), `${G.coins.filter(Boolean).length} of 3`], ['Polished every last bit', full, full ? '100%' : `${G.L.polishTotal - G.S.cleanCount} spots left`]];
  rows.forEach(([s, ok, v], i) => {
    if (ok && since >= i * 0.3 && since - dt < i * 0.3) sound.fx('mint');
    const y = 190 + i * 66, k = Math.max(0, Math.min(1, (since - i * 0.3) * 4)), r = 21 * (ok ? 1 + Math.sin(k * Math.PI) * 0.5 : 1); if (i < 3) star(g, W / 2 - 246, y, r, ok && k > 0); else pic(icons.gem, W / 2 - 246, y, 60 * (ok ? r / 21 : 1), ok && k > 0);
    label(g, s, W / 2 - 202, y - 11, 23, CREAM, 'left'); label(g, v, W / 2 - 202, y + 16, 18, SOFT, 'left', true, 500);
  });
  pic(icons.mint, W / 2 - 62, 458, 34); label(g, `${G.mints} of ${G.mintTotal} mints`, W / 2 - 40, 460, 18, SOFT, 'left', true, 500); menu(learned ? [['Learn a new move', teach]] : [next >= 0 ? [`Next: ${levels[next].name}`, () => go(() => open(next))] : ['Play again', () => go(() => open(pick))], ['Back to the map', () => go(toMap)]], W / 2, 500, 400);
}

function teach() { save.told |= learned!.bit; store(); scene = 'unlock'; shown = 0; item = 0; sound.fx('gate'); }
/** Shown once, after the level that teaches a new move. */
function unlock(dt: number) {
  shown += dt; const u = learned!, next = nextUp(), k = Math.min(1, shown * 3); if (game) game.draw(g, false); else mouthScene(dt); shade(0.5); panel(g, W / 2 - 390, 84, 780, 566, 42, 0.92); label(g, 'New move', W / 2, 130, 26, GOLD); label(g, u.name, W / 2, 186, 58 * (0.7 + 0.3 * k + Math.sin(k * Math.PI) * 0.15), MINT); demo(u.ev, W / 2, 376); rich(g, u.how, W / 2, 452, 23, input.device);
  if (shown > 0.5) menu([next >= 0 ? [`Try it: ${levels[next].name}`, () => go(() => open(next))] : ['Play again', () => go(() => open(pick))], ['Back to the map', () => go(toMap)]], W / 2, 496, 400);
}
/** A looping cartoon of the move, with the buttons lighting up as they are pressed. `y` is the ground. */
function demo(kind: string, cx: number, y: number) {
  const LOOP = kind === 'glide' ? 3.4 : 2.4, T0 = 0.35, s = shown % LOOP, at = (n: number) => Math.max(0, s - T0 - n), sq = (g0: number, v: number, q: number) => v * q - g0 * q * q / 2;
  let x = cx - 190, h = 0, tilt = 0; const hits: [number, number][] = [];   // press time, release time
  const trail = (f: (q: number) => [number, number], n: number, end: number) => { for (let i = 0; i < n; i++) { const q = end * i / (n - 1), [px, ph] = f(q); g.globalAlpha = 0.5; g.fillStyle = CREAM; g.beginPath(); g.arc(px, y - 26 - ph, 2.6, 0, 7); g.fill(); g.globalAlpha = 1; } };
  g.save(); g.fillStyle = 'rgba(255,240,235,.2)'; g.beginPath(); g.roundRect(cx - 270, y, 540, 8, 4); g.fill();
  if (kind === 'doublejump' || kind === 'glide') {
    const G0 = 620, first = 0.42, arc = (q: number): [number, number] => { if (q < first) return [cx - 190 + q * 210, sq(G0, 300, q)]; const h1 = sq(G0, 300, first), r = q - first, top = 0.46, base = h1 + sq(G0, 290, Math.min(r, top)); return [cx - 190 + q * 210, kind === 'glide' && r > top ? Math.max(0, base - (r - top) * 78) : Math.max(0, h1 + sq(G0, 290, r))]; };
    let end = 0.9; while (end < 3 && arc(end)[1] > 0) end += 0.02; const scaled = (q: number): [number, number] => { const [a, b] = arc(q); return [cx - 190 + (a - cx + 190) * (kind === 'glide' ? 0.72 : 1), b * 0.68]; }; trail(scaled, 22, end); [x, h] = scaled(Math.min(end, at(0))); hits.push([0, 0.2], [first, first + 0.2]); if (kind === 'glide') hits.push([first + 0.46, end]);
    const r = at(first); if (r > 0 && r < 0.35) { g.strokeStyle = MINT; g.lineWidth = 4 * (1 - r / 0.35); g.beginPath(); const [px, ph] = scaled(first); g.ellipse(px, y - ph, 20 + r * 110, 7 + r * 30, 0, 0, 7); g.stroke(); }
    if (kind === 'glide' && at(first + 0.46) > 0 && h > 0) { g.fillStyle = '#e5343c'; g.beginPath(); g.moveTo(x - 12, y - h - 42); g.quadraticCurveTo(x - 52, y - h - 78 + Math.sin(t * 14) * 5, x - 62, y - h - 48); g.quadraticCurveTo(x - 36, y - h - 52, x - 10, y - h - 28); g.fill(); }
  } else if (kind === 'shoot') {
    const f = at(0), bx = cx - 160 + f * 620, hit = bx > cx + 150, foe = cx + 165; hits.push([0, 0.2]); x = cx - 190 - (f > 0 && f < 0.15 ? 5 : 0); if (f > 0 && !hit) { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(bx, y - 26, 15, 8, 0, 0, 7); g.fill(); g.fillStyle = MINT; g.beginPath(); g.ellipse(bx - 5, y - 26, 6, 7, 0, 0, 7); g.fill(); }
    if (!hit) { g.fillStyle = '#a9ad2c'; g.beginPath(); g.ellipse(foe, y - 18, 26, 22 + Math.sin(t * 8) * 2, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; for (const e of [-8, 8]) { g.beginPath(); g.arc(foe + e, y - 24, 7, 0, 7); g.fill(); } g.fillStyle = '#2a1020'; for (const e of [-10, 6]) { g.beginPath(); g.arc(foe + e, y - 24, 3.4, 0, 7); g.fill(); } }
    else { const r = f - 0.5; for (let i = 0; i < 9; i++) { const a = i * 0.7; g.globalAlpha = Math.max(0, 1 - r * 2); g.fillStyle = i % 2 ? '#c9c23c' : '#fff'; g.beginPath(); g.arc(foe + Math.cos(a) * r * 130, y - 20 - Math.sin(a) * r * 110, 6, 0, 7); g.fill(); } g.globalAlpha = 1; }
  } else {
    const drop = 0.55, q = at(0); x = cx; h = q < drop ? sq(620, 300, q) : Math.max(0, sq(620, 300, drop) - (q - drop) * 900); hits.push([drop, drop + 0.25]); tilt = q > drop - 0.12 && h > 0 ? (q - drop) * 26 : 0; const land = drop + sq(620, 300, drop) / 900, r = at(land); if (r > 0) { g.globalAlpha = Math.max(0, 1 - r * 1.2); g.strokeStyle = MINT; g.lineWidth = 7; g.beginPath(); g.ellipse(cx, y + 2, Math.min(255, r * 700), 16, 0, 0, 7); g.stroke(); g.globalAlpha = 1; g.fillStyle = '#eafffb'; const wd = Math.min(250, r * 700); g.beginPath(); g.roundRect(cx - wd, y, wd * 2, 8, 4); g.fill(); }
  }
  g.translate(x, y - h - 34); g.rotate(tilt); g.drawImage(icons.life, -46, -46, 92, 92); g.restore();
  // The button, pressed in time with the move
  const down = hits.findIndex(([a, b]) => s - T0 >= a && s - T0 < b), chipY = 232 + (down >= 0 ? 4 : 0), key = kind === 'shoot' ? 'shoot' : kind === 'splat' ? 'splat' : 'jump'; g.save(); if (down >= 0) { g.shadowColor = MINT; g.shadowBlur = 26; } g.globalAlpha = down >= 0 ? 1 : 0.6; rich(g, `{${key}}`, cx + 285, chipY, 30, input.device); g.restore();
  if (hits.length > 1) hits.forEach((_, i) => { g.fillStyle = s - T0 >= hits[i][0] ? MINT : 'rgba(255,240,235,.25)'; g.beginPath(); g.arc(cx + 285 + (i - (hits.length - 1) / 2) * 18, 274, 5, 0, 7); g.fill(); });
}
function gameOver(dt: number) {
  shown += dt; const n = Object.keys(save.levels).length; game!.draw(g, false); shade(0.62); panel(g, W / 2 - 310, 170, 620, 340, 42, 0.9); label(g, 'Game over', W / 2, 240, 62); label(g, `Squirt ran out of lives after cleaning ${n} ${n === 1 ? 'tooth' : 'teeth'}.`, W / 2, 312, 22, SOFT, 'center', true, 500); label(g, 'The plaque is back, so it is time to start again.', W / 2, 344, 22, SOFT, 'center', true, 500);
  if (shown > 0.8) menu([['Start again from tooth 1', () => go(() => { restart(); pick = 0; toMap(); })]], W / 2, 400, 380);
}

let last = performance.now(), halted = false;
function frame(now: number) {
  if (halted) return; const dt = Math.max(0, Math.min(0.05, (now - last) / 1000)); last = now; if (scene === 'play' && !wipeTo && wipe === 0) engine.pace(dt); input.poll(); render(dt); mouse.click = false; requestAnimationFrame(frame);
}
function render(dt: number) {
  t += dt; sound.update(); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, canvas.width, canvas.height); g.setTransform(scale, 0, 0, scale, offX, offY); g.save(); g.beginPath(); g.rect(0, 0, W, VIEW_H); g.clip(); buttons = [];
  if (input.pressed('mute')) { save.music = sound.musicOn = !sound.musicOn; store(); sound.levels(scene === 'pause'); }
  if (scene === 'title') title(dt);
  else if (scene === 'map') map(dt);
  else if (scene === 'play') {
    game!.update(dt, wipeTo ? { x: 0, y: 0, jump: false, jumpP: false, dashP: false, downP: false } : input.controls()); game!.draw(g);
    if (input.pressed('pause') && !game!.S.done && !wipeTo) { scene = 'pause'; item = 0; sound.levels(true); sound.fx('select'); } if (game!.over) { scene = 'over'; shown = 0; item = 0; sound.levels(true); sound.fx('over'); } else if (game!.finished > 1.5) finish();
  } else if (scene === 'pause') pause();
  else if (scene === 'keys') keysScreen();
  else if (scene === 'unlock') unlock(dt);
  else if (scene === 'over') gameOver(dt);
  else results(dt);
  if (mouse.click && !wipeTo) buttons.find(hit)?.go();
  if (wipe > 0) toothpasteWipe(dt);
  g.restore();
}
/** Stripes of paste squeeze across the screen between scenes. */
function toothpasteWipe(dt: number) {
  wipe += Math.min(dt, 0.034) * 2.5; if (wipe >= 1 && wipeTo) { const f = wipeTo; wipeTo = null; item = 0; f(); last = performance.now(); } const k = wipe < 1 ? wipe : 2 - wipe; if (k <= 0) { wipe = 0; return; }
  const P = [['#ffffff', '#c3d0ea'], ['#58ead9', '#078e88'], ['#ffffff', '#c3d0ea'], ['#ff8580', '#c21d36'], ['#ffffff', '#c3d0ea'], ['#58ead9', '#078e88']];
  for (let i = 0; i < 6; i++) { const y = 60 + i * 120, len = (W + 260) * Math.min(1, Math.max(0, k * 1.35 - i * 0.06)); if (len <= 0) continue; const x = wipe < 1 ? -190 : W + 190 - len, f = g.createLinearGradient(0, y - 63, 0, y + 63); f.addColorStop(0, P[i][0]); f.addColorStop(0.45, P[i][0]); f.addColorStop(1, P[i][1]); g.fillStyle = f; g.beginPath(); g.roundRect(x, y - 63, len, 126, 63); g.fill(); g.fillStyle = 'rgba(255,255,255,.4)'; g.beginPath(); g.roundRect(x + 30, y - 48, Math.max(0, len - 60), 18, 9); g.fill(); }
}

// Lets the build checks drive the game without a keyboard.
Object.assign(window, { squirt: { levels, sound, engine, open, render, finish, resize, toMap, choose, game: () => game, scene: (s: Scene) => { scene = s; }, which: () => scene, frame: (dt: number) => { input.poll(); render(dt); mouse.click = false; }, stop: () => { halted = true; } } });
resize();
void Promise.all([500, 600, 700].map(w => document.fonts.load(`${w} 20px Fredoka`))).finally(() => requestAnimationFrame(frame));
