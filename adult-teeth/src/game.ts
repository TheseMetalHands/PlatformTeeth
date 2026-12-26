// One play-through of a level: runs the sim, turns its events into feel, and draws the overlay.
import * as THREE from 'three';
import type { Level } from './level';
import { DT, Ev, MAX_HP, State, gateOpen, newState, step } from './sim';
import type { Sound } from './audio';
import type { Input, Snapshot } from './input';
import { Camera } from './camera';
import { Fx } from './fx';
import type { Icons } from './gfx/icons';
import type { Stage } from './gfx/stage';
import { save } from './save';
import { CREAM, GOLD, HINTS, MINT, label, panel, rich, star } from './ui';

export const VIEW_H = 720, POLISH_GOAL = 0.7;
const PASTE = ['#fff', '#2fd0c5', '#ff6f73'];

export class Game {
  S: State; fx = new Fx(); cam: Camera; at = new THREE.Vector3(); mints = 0; mintTotal: number; coinIds: number[]; finished = 0;
  private acc = 0; private freeze = 0; private was = new THREE.Vector3(); private t = 0; private dt = 0; private brushHit: number[] = []; private grimeAt: THREE.Vector3 | null = null; private grimeWait = 0; private hintKey = ''; private hintA = 0; private lastClean = 0; private banner = 2.8;

  constructor(public L: Level, private sound: Sound, private input: Input, private w: number, private stage: Stage, private icons: Icons) {
    this.S = newState(L); const p = this.S.p; this.mintTotal = L.pickups.filter(p => p.kind === 'mint').length; this.coinIds = L.pickups.map((p, i) => (p.kind === 'coin' ? i : -1)).filter(i => i >= 0); this.cam = new Camera(L, p); this.at.set(p.x, p.y, p.z); this.was.copy(this.at);
  }
  resize(w: number) { this.w = w; }
  get polish() { return this.S.cleanCount / this.L.mesh.spots.length; }
  get full() { return this.S.cleanCount === this.L.mesh.spots.length; }
  get coins() { return this.coinIds.map(i => !!this.S.taken[i]); }
  get stars() { return 1 + +(this.polish >= POLISH_GOAL) + +this.coins.every(Boolean); }

  update(dt: number, c: Snapshot) {
    this.t += dt; this.dt = dt; this.banner -= dt; const p = this.S.p, f = this.cam.forward, press = c.jumpP || c.dashP || c.splatP;
    if (this.input.pressed('centre')) this.cam.centre(p);
    // Screen directions become world directions here, so the sim never needs to know about the camera.
    const go = { x: f.x * c.y - f.z * c.x, z: f.z * c.y + f.x * c.x, jump: c.jump, jumpP: c.jumpP, dashP: c.dashP, splatP: c.splatP };
    const tick = (k: typeof go) => { const ev: Ev[] = []; this.was.set(p.x, p.y, p.z); step(this.L, this.S, k, ev); if (Math.hypot(p.x - this.was.x, p.y - this.was.y, p.z - this.was.z) > 1.5) this.was.set(p.x, p.y, p.z); for (const e of ev) this.react(e); };
    if (this.freeze > 0) { this.freeze -= dt; if (press) tick(go); }
    else { this.acc = Math.min(this.acc + dt, 0.06); let first = true; if (this.acc < DT && press) this.acc = DT; while (this.acc >= DT) { tick(first ? go : { ...go, jumpP: false, dashP: false, splatP: false }); first = false; this.acc -= DT; } }
    const k = this.acc / DT; this.at.set(this.was.x + (p.x - this.was.x) * k, this.was.y + (p.y - this.was.y) * k, this.was.z + (p.z - this.was.z) * k); this.fx.update(dt); const { fx } = this;
    if (p.dashT > 0) for (let i = 0; i < 2; i++) fx.add({ x: p.x + (Math.random() - 0.5) * 0.3, y: p.y + 0.2 + Math.random() * 0.6, z: p.z + (Math.random() - 0.5) * 0.3, r: 0.22, col: Math.random() > 0.5 ? '#fff' : '#7ff0e6', kind: 'puff', life: 0.28 });
    if (p.splat === 2) fx.add({ x: p.x, y: p.y + 1, z: p.z, r: 0.22, col: '#b8fff6', kind: 'puff', life: 0.22 }); if (p.wall && p.vy < -0.5 && Math.random() < 0.4) fx.puff(p.x - p.wall[0] * 0.35, p.y + 0.1, p.z - p.wall[2] * 0.35, 1); if (p.grounded && Math.hypot(p.vx, p.vz) > 7 && Math.random() < 0.12) fx.puff(p.x, p.y, p.z, 1, 1);
    if (p.gliding && Math.random() < 0.5) fx.add({ x: p.x + (Math.random() - 0.5), y: p.y + 0.6, z: p.z + (Math.random() - 0.5), r: 0.1, kind: 'spark', col: '#ffd0cc', life: 0.3 });
    this.cam.boss = this.S.boss && this.S.boss.hp > 0 && this.S.boss.mood !== 'sleep' ? this.S.boss : null; if (this.S.done) this.finished += dt; this.cam.update(p, this.at, c.cx * (this.S.done ? 0 : 1) + (this.S.done ? dt * 0.5 : 0), c.cy * (save.invert ? -1 : 1), save.guide, dt);
    if ((this.grimeWait -= dt) <= 0) { this.grimeWait = 0.3; this.findPlaque(); }
    const h = this.L.hints.find(h => Math.hypot(p.x - h.x, p.z - h.z) < h.r && Math.abs(p.y - h.y) < 4); if (h) this.hintKey = h.text; this.hintA += ((h ? 1 : 0) - this.hintA) * Math.min(1, dt * 9);
  }

  private react(e: Ev) {
    const { fx, sound, input, stage: { hero } } = this, { x, y, z } = e;
    switch (e.k) {
      case 'jump': case 'walljump': hero.squash(4.2); fx.puff(x, y, z, 6); sound.fx(e.k); break;
      case 'splatjump': hero.squash(7); fx.ring(x, y, z, 1.8, '#b8fff6'); fx.puff(x, y, z, 10); sound.fx(e.k); break;
      case 'land': if ((e.v ?? 0) < -6) { hero.squash(-Math.min(6, -(e.v ?? 0) / 3.2)); fx.puff(x, y, z, 6); sound.fx('land'); } break;
      case 'dash': fx.puff(x, y + 0.2, z, 8); fx.shake = Math.max(fx.shake, 0.25); sound.fx('dash'); input.rumble(0.25, 70); break;
      case 'glide': hero.squash(-3); fx.puff(x, y + 0.3, z, 5); sound.fx('glide'); break;
      case 'splatstart': sound.fx('splatstart'); break;
      case 'splat': hero.squash(-11); fx.ring(x, y, z, 3.2); fx.burst(x, y + 0.2, z, 20, PASTE, 7, 4, 0.17); fx.shake = 0.9; this.freeze = 0.035; sound.fx('splat'); input.rumble(0.7, 130); break;
      case 'bounce': { hero.squash(6); fx.puff(x, y + 0.6, z, 8); sound.fx('bounce'); const i = this.L.brushes.findIndex(b => b.x === x && b.z === z); if (i >= 0) this.brushHit[i] = this.t; break; }
      case 'clang': fx.sparkle(x, y, z, 6, 0.9, '#ffe0a0'); fx.shake = 0.6; sound.fx('clang'); break;
      case 'grab': hero.squash(2); sound.fx('grab'); break;
      case 'spit': case 'rev': sound.fx(e.k); break;
      case 'kill': { const col = { gunk: ['#c9c23c', '#a49a26'], bug: ['#ff9ed0', '#fff'], crust: ['#a5714a', '#d9a873'], sour: ['#ffd93b', '#d6f04a'], bean: ['#6b3a1c', '#b87a45'] }[this.L.enemies[e.i].kind]; fx.burst(x, y, z, 18, col, 6, 3, 0.17); fx.ring(x, y, z, 1.6, '#fff', 0.25); fx.sparkle(x, y, z, 6, 1.4); this.freeze = 0.05; fx.shake = Math.max(fx.shake, 0.55); hero.squash(4); sound.fx('kill'); input.rumble(0.4, 80); break; }
      case 'hurt': fx.burst(x, y, z, 14, PASTE, 6, 3); fx.shake = 1; this.freeze = 0.08; sound.fx('hurt'); input.rumble(0.9, 200); break;
      case 'die': fx.burst(x, y, z, 28, ['#fff', ...PASTE], 8, 6, 0.19); fx.shake = 0.9; sound.fx('die'); input.rumble(0.8, 260); break;
      case 'respawn': { if (this.S.boss?.mood === 'sleep') sound.play(this.L.theme); const p = this.S.p; this.was.set(x, y, z); this.at.set(x, y, z); if (this.cam.focus.distanceTo(this.at) > 14) this.cam.snap(p); fx.ring(x, y, z, 1.6, '#b8fff6'); fx.sparkle(x, y + 0.5, z, 10, 1.4); sound.fx('respawn'); break; }
      case 'clean': {
        this.stage.wipe(e.ids); const now = this.polish, before = now - e.ids.length / this.L.mesh.spots.length; if (Math.random() < 0.3) fx.sparkle(x, y + 0.2, z, 1, 1.6, '#d8fff8'); if (this.t - this.lastClean > 0.08) { this.lastClean = this.t; sound.fx('clean'); }
        if (now >= POLISH_GOAL && before < POLISH_GOAL) { fx.text(x, y + 1.8, z, 'Sparkling!', '#b8fff6'); sound.fx('heart'); } if (this.full) { fx.text(x, y + 2, z, 'Perfect shine! 100%', '#8ff5e6'); fx.sparkle(x, y + 0.8, z, 36, 5, '#b8fff6'); fx.ring(x, y, z, 5, '#b8fff6', 0.7); sound.fx('gate'); input.rumble(0.5, 400); } break;
      }
      case 'pickup': { const k = this.L.pickups[e.i].kind; if (k === 'mint') { this.mints++; fx.sparkle(x, y, z, 4, 0.6, '#d8fff2'); } else if (k === 'coin') { fx.sparkle(x, y, z, 16, 2, '#ffe88a'); fx.ring(x, y - 0.4, z, 2, '#ffe88a'); fx.text(x, y + 1, z, `Fairy coin ${this.coins.filter(Boolean).length}/3`, '#ffe88a'); this.freeze = 0.05; } else fx.ring(x, y, z, 1.3, '#ff9fa0'); sound.fx(k); break; }
      case 'pop': fx.burst(x, y, z, 12, ['#d8f7ff', '#8fe3ff'], 5, 1, 0.1, 6); hero.squash(5); sound.fx('pop'); break;
      case 'crumble': fx.burst(x, y, z, 8, ['#e0a35c', '#a5672f'], 2.4, 1, 0.09); sound.fx('crumble'); break;
      case 'break': fx.burst(x, y + 0.2, z, 36, ['#b98352', '#6d4030', '#d9a873'], 8, 4, 0.24); fx.shake = 1.1; sound.fx('break'); break;
      case 'checkpoint': fx.sparkle(x, y + 1.4, z, 12, 1.6); fx.text(x, y + 2.8, z, 'Rinse!', '#b8fff6'); sound.fx('checkpoint'); break;
      case 'fill': { const n = this.S.filled.filter(Boolean).length; fx.burst(x, y + 0.3, z, 40, PASTE, 9, 6, 0.22); fx.sparkle(x, y + 0.8, z, 20, 3.4); fx.text(x, y + 2.4, z, `Cavity filled! ${n}/${this.S.filled.length}`); fx.shake = 1; sound.fx('fill'); input.rumble(0.8, 300); break; }
      case 'gate': fx.text(this.S.p.x, this.S.p.y + 3.2, this.S.p.z, 'The golden brush is free!', '#ffe88a'); sound.fx('gate'); break;
      case 'soda': fx.shake = 1.2; fx.text(x, y + 2.4, z, 'The coffee is rising!', '#ffd9a0'); sound.fx('soda'); input.rumble(0.6, 700); break;
      case 'roar': fx.shake = 1.3; fx.text(x, y + 5, z, `${this.L.boss!.name}!`, '#ffd9a0'); sound.fx('roar'); sound.play('boss'); input.rumble(0.8, 700); break;
      case 'thud': fx.ring(x, y, z, 4, '#ffd9a0'); fx.burst(x, y + 0.2, z, 26, ['#6b3a1c', '#b87a45', '#fff'], 8, 3, 0.18); fx.shake = 1.1; sound.fx('thud'); input.rumble(0.8, 200); break;
      case 'stun': fx.burst(x, y + 2, z, 26, ['#ffe0a0', '#fff', '#b87a45'], 8, 3, 0.16); fx.shake = 1.1; sound.fx('stun'); input.rumble(0.6, 200); break;
      case 'bosshit': case 'bossdie': { const last = e.k === 'bossdie'; hero.squash(-8); fx.burst(x, y + 1.6, z, last ? 90 : 40, [...PASTE, '#6b3a1c', '#b87a45'], last ? 13 : 9, 6, last ? 0.3 : 0.22); fx.ring(x, y, z, last ? 9 : 5, '#b8fff6', 0.6); fx.sparkle(x, y + 2, z, last ? 40 : 18, 5); fx.shake = 1.4; this.freeze = last ? 0.25 : 0.12; sound.fx(e.k); input.rumble(1, last ? 700 : 300); if (last) sound.play(this.L.theme); break; }
      case 'drain': fx.text(x, y + 3.6, z, 'The coffee is draining away', '#ffd9a0'); sound.fx('soda'); break;
      case 'goal': fx.sparkle(x, y + 1.4, z, 40, 4.6, '#ffe88a'); fx.ring(x, y, z, 5, '#fff', 0.6); fx.burst(x, y + 1.4, z, 44, [...PASTE, '#ffcf3a'], 10, 6, 0.18, 14); sound.fx('goal'); input.rumble(0.5, 400); break;
    }
  }
  /** Once most of a tooth shines, points at the nearest plaque left. */
  private findPlaque() {
    this.grimeAt = null; if (this.polish < 0.8 || this.full) return; const { pos, spots } = this.L.mesh, p = this.S.p; let best = 1e9; for (const i of spots) if (!this.S.clean[i]) { const d = (pos[i * 3] - p.x) ** 2 + (pos[i * 3 + 1] - p.y) ** 2 + (pos[i * 3 + 2] - p.z) ** 2; if (d < best) { best = d; this.grimeAt = new THREE.Vector3(pos[i * 3], pos[i * 3 + 1] + 0.4, pos[i * 3 + 2]); } }
  }

  draw(g: CanvasRenderingContext2D, hud = true) {
    this.stage.draw(this.S, this.at, this.cam, this.fx, this.t, this.dt, this.w / VIEW_H, this.brushHit); const on = (x: number, y: number, z: number) => { const q = this.stage.project(x, y, z); return { x: q.x * this.w, y: q.y * VIEW_H, ahead: q.ahead }; };
    for (const b of this.fx.bits) if (b.kind === 'text') { const q = on(b.x, b.y, b.z); if (!q.ahead) continue; g.globalAlpha = Math.min(1, b.life / b.max * 2); label(g, b.text!, q.x, q.y, b.r, b.col); } g.globalAlpha = 1; if (hud) this.hud(g, on);
  }

  private hud(g: CanvasRenderingContext2D, on: (x: number, y: number, z: number) => { x: number; y: number; ahead: boolean }) {
    const { S, L, w, icons, at } = this, pic = (c: HTMLCanvasElement, x: number, y: number, s: number, lit = true) => { g.save(); if (!lit) g.globalAlpha *= 0.3; g.drawImage(c, x - s / 2, y - s / 2, s, s); g.restore(); };
    panel(g, 22, 18, 344, 58, 29, 0.5); for (let i = 0; i < MAX_HP; i++) pic(icons.tube, 52 + i * 33, 47, 50, i < S.p.hp); this.coins.forEach((c, i) => pic(icons.coin, 172 + i * 37, 47, 42, c)); pic(icons.mint, 293, 47, 36); label(g, `${this.mints}`, 313, 49, 25, CREAM, 'left');
    const bw = 236, bx = w - bw - 96, f = this.polish; panel(g, bx - 22, 18, bw + 94, 58, 29, 0.5); g.save(); g.fillStyle = 'rgba(16,2,12,.55)'; g.beginPath(); g.roundRect(bx, 39, bw, 16, 8); g.fill(); g.clip(); g.fillStyle = 'rgba(214,168,40,.55)'; g.fillRect(bx, 39, bw, 16); const m = g.createLinearGradient(0, 39, 0, 55); m.addColorStop(0, '#ffffff'); m.addColorStop(0.55, '#c9fff6'); m.addColorStop(1, '#3fd9c8'); g.fillStyle = m; g.fillRect(bx, 39, bw * f, 16); g.restore();
    star(g, bx + bw * POLISH_GOAL, 47, 13, f >= POLISH_GOAL); label(g, `${Math.floor(f * 100)}%`, bx + bw + 38, 49, 22, this.full ? MINT : f >= POLISH_GOAL ? GOLD : CREAM); if (this.full) pic(icons.gem, bx - 2, 47, 44);
    if (L.cores.length) { const n = S.filled.length; panel(g, w / 2 - 84, 18, 168, 58, 29, 0.5); for (let i = 0; i < n; i++) { const x = w / 2 - 44 + i * 44, ok = !!S.filled[i]; g.fillStyle = ok ? '#f4fffd' : 'rgba(24,4,34,.8)'; g.strokeStyle = ok ? '#2fd0c5' : '#b679e6'; g.lineWidth = 3.5; g.beginPath(); g.arc(x, 47, 14, 0, 7); g.fill(); g.stroke(); } }
    // Arrows circle the hero, pointing to the nearest unfilled cavity (then the brush), or the last of the plaque.
    const h = on(at.x, at.y + 0.6, at.z), arrow = (q: { x: number; y: number; z: number }, col: string, reach: number) => {
      const s = on(q.x, q.y, q.z), far = Math.hypot(q.x - at.x, q.y - at.y, q.z - at.z); if (far < 3.5) return; let dx = s.x - h.x, dy = s.y - h.y; if (!s.ahead) { dx = -dx; dy = Math.abs(dy); } const d = Math.hypot(dx, dy) || 1; if (s.ahead && d < reach + 30) return;
      const x = h.x + dx / d * reach, y = h.y + dy / d * reach; g.save(); g.translate(x, y); g.rotate(Math.atan2(dy, dx)); g.globalAlpha = 0.8 + Math.sin(this.t * 5) * 0.2; g.shadowColor = col; g.shadowBlur = 16; g.beginPath(); g.moveTo(17, 0); g.lineTo(-10, -12); g.quadraticCurveTo(-3, 0, -10, 12); g.closePath(); g.fillStyle = col; g.fill(); g.restore();
    };
    if (S.boss && S.boss.hp > 0 && S.boss.mood !== 'sleep') { const B = L.boss!, bw2 = 380, x = w / 2 - bw2 / 2, s = bw2 / B.hp; panel(g, x - 24, 14, bw2 + 48, 60, 26, 0.6); label(g, B.name, w / 2, 33, 21, CREAM); for (let i = 0; i < B.hp; i++) { g.fillStyle = 'rgba(20,2,14,.6)'; g.beginPath(); g.roundRect(x + i * s + 3, 49, s - 6, 14, 7.5); g.fill(); if (i >= S.boss.hp) continue; const f = g.createLinearGradient(0, 49, 0, 63); f.addColorStop(0, '#ffc98a'); f.addColorStop(1, '#a5521c'); g.fillStyle = f; g.beginPath(); g.roundRect(x + i * s + 3, 49, s - 6, 14, 7.5); g.fill(); } }
    if (S.boss && S.boss.hp <= 0 && !S.done) arrow({ ...L.goal, y: L.goal.y + 1.5 }, GOLD, 118);
    if (L.cores.length && !S.done) { const left = L.cores.filter((_, i) => !S.filled[i]), d = (c: { x: number; y: number; z: number }) => Math.hypot(c.x - at.x, c.y - at.y, c.z - at.z); arrow(left.length ? left.reduce((a, b) => (d(a) < d(b) ? a : b)) : { ...L.goal, y: L.goal.y + 1.5 }, gateOpen(S) ? GOLD : '#d08bff', 118); } if (this.grimeAt && !S.done) arrow(this.grimeAt, '#f0d050', 88);
    if (this.hintA > 0.02 && this.hintKey) { const s = HINTS[this.hintKey], tw = rich(g, s, 0, 0, 22, this.input.device, CREAM, false); g.save(); g.globalAlpha = this.hintA; g.translate(w / 2, VIEW_H - 60 + (1 - this.hintA) * 40); panel(g, -tw / 2 - 30, -27, tw + 60, 54, 27, 0.74); rich(g, s, 0, 1, 22, this.input.device); g.restore(); }
    else if (this.input.device === 'keys' && !this.input.looking && this.t < 14) { g.save(); g.globalAlpha = Math.min(1, this.t, 14 - this.t); label(g, 'Click to look around with the mouse', w / 2, VIEW_H - 40, 18, CREAM, 'center', true, 500); g.restore(); }
    if (this.banner > 0) { const a = Math.max(0, Math.min(1, this.banner * 2.5, (2.8 - this.banner) * 4)); g.save(); g.globalAlpha = a; g.translate(0, (1 - a) * 14); label(g, L.name, w / 2, 206, 62, CREAM, 'center', true, 700); label(g, L.tooth, w / 2, 256, 25, GOLD, 'center', true, 500); g.restore(); }
  }
}
