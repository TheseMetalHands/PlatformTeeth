// One play-through of a level: runs the sim, turns its events into feel, and draws the world.
import { BODY, Boss, Level, T } from './level';
import { Controls, DT, Ev, HEIGHT, MAX_HP, SimState, gateOpen, newState, step } from './sim';
import { CROWNS, MINTS_PER_LIFE, UNLOCKS, save, store } from './save';
import { Sound } from './audio';
import { Input } from './input';
import { HeroRig } from './render/hero';
import type { Stage } from './gfx/stage';
import type { Icons } from './gfx/icons';
import { Fx } from './render/fx';
import { CREAM, FONT, GOLD, HINTS, MINT, label, panel, rich, star } from './render/ui';

export const VIEW_H = 720;
export const POLISH_GOAL = 0.7;

const BOSS: Record<Boss['kind'], [string, string[]]> = {
  king: ['King Tartar', ['#b98352', '#6d4030', '#ffcf3a']], queen: ['The Sugar Queen', ['#ff5fae', '#ffc4e2', '#fff', '#ffcf3a']], bull: ['The Toffee Bull', ['#a8571c', '#e09a4a', '#6a3010', '#ee1a29']],
  chill: ['The Big Chill', ['#8fe4ff', '#ffffff', '#ff7ab8', '#ffd24a']], gobbler: ['The Gumball Gobbler', ['#ee1a29', '#ffc21f', '#12b5aa', '#8a4dff', '#fff']],
};
export class Game {
  S: SimState; rig = new HeroRig(); fx = new Fx();
  private acc = 0; private freeze = 0; private px = 0; private py = 0;
  private cam = { x: 0, y: 0, look: 0 }; private t = 0;
  private frameDt = 0; private grimeAt: { x: number; y: number } | null = null; private grimeWait = 0; private brushHit: number[] = [];
  private hintKey = ''; private hintA = 0; mints = 0; mintTotal: number; coinIds: number[];
  /** The last life has gone. */
  over = false; private lifeFlash = 0;
  /** The new move being practised, and how long since it was pulled off. */
  private lesson: (typeof UNLOCKS)[number] | null = null; private lessonIn = 0; private lessonDone = -1;
  finished = 0; private lastClean = 0; private banner = 2.6;

  constructor(public L: Level, private sound: Sound, private input: Input, private w: number, private stage: Stage, private icons: Icons, moves = 0) {
    this.S = newState(L, moves);
    if (save.found.includes(L.id)) L.pickups.forEach((p, i) => { if (p.kind === 'life') this.S.taken[i] = 1; });
    if (save.crowns.includes(L.id)) L.pickups.forEach((p, i) => { if (p.kind === 'crown') this.S.taken[i] = 1; });
    this.mintTotal = L.pickups.filter(p => p.kind === 'mint').length;
    this.coinIds = L.pickups.map((p, i) => (p.kind === 'coin' ? i : -1)).filter(i => i >= 0);
    stage.golden(save.crowns.length >= CROWNS); this.rig.reset(this.S.p); this.px = this.S.p.x; this.py = this.S.p.y; this.snapCam();
  }
  resize(w: number) { this.w = w; this.snapCam(); }
  get polish() { return this.S.cleanCount / this.L.polishTotal; }
  get coins() { return this.coinIds.map(i => !!this.S.taken[i]); }
  get stars() { return 1 + +(this.polish >= POLISH_GOAL) + +this.coins.every(Boolean); }

  tick(c: Controls) {
    if (this.over) return;
    const ev: Ev[] = [], p = this.S.p, faints = this.S.faints;
    this.px = p.x; this.py = p.y;
    step(this.L, this.S, c, ev);
    if (Math.hypot(p.x - this.px, p.y - this.py) > 60) { this.px = p.x; this.py = p.y; }
    for (const e of ev) this.react(e);
    if (this.S.faints > faints) { save.lives = Math.max(0, save.lives - 1); this.lifeFlash = 1.5; store(); if (!save.lives) this.over = true; else this.fx.text(p.x, p.y - 90, save.lives === 1 ? 'Last life!' : `${save.lives} lives left`, '#ffb0a8'); }
  }
  update(dt: number, c: Controls) {
    this.lifeFlash -= dt; this.t += dt; this.banner -= dt; this.frameDt = dt;
    if (this.freeze > 0) { this.freeze -= dt; if (c.jumpP || c.dashP || c.downP || c.shootP) this.tick(c); }
    else {
      this.acc = Math.min(this.acc + dt, 0.06);
      let first = true;
      // A press must reach the sim even on a frame too short for a full tick.
      if (this.acc < DT && (c.jumpP || c.dashP || c.downP || c.shootP)) this.acc = DT;
      while (this.acc >= DT) { this.tick(first ? c : { ...c, jumpP: false, dashP: false, downP: false, shootP: false }); first = false; this.acc -= DT; }
    }
    const p = this.S.p;
    this.rig.update(p, dt); this.fx.update(dt);
    if (p.dashT > 0) this.fx.add({ back: true, x: p.x, y: p.y - 18, r: 13, col: Math.random() > 0.5 ? '#fff' : '#7ff0e6', kind: 'puff', life: 0.25 });
    if (p.splat === 2) this.fx.add({ back: true, x: p.x, y: p.y - 40, r: 11, col: '#b8fff6', kind: 'puff', life: 0.22 });
    if (p.wall && p.vy > 20 && Math.random() < 0.4) this.fx.puff(p.x + p.wall * 15, p.y - 8, 1);
    if (this.S.done) this.finished += dt;
    this.moveCam(dt);
    if ((this.grimeWait -= dt) <= 0) { this.grimeWait = 0.25; this.findGrime(); }
    const h = this.L.hints.find(h => p.x > h.x && p.x < h.x + h.w && p.y > h.y - T && p.y < h.y + T * 9);
    if (h) this.hintKey = h.text;
    if (this.S.bossOn) this.hintA *= 0.9;
    // One new move at a time, on screen until the player has done it
    if (this.lessonDone >= 0) { this.lessonDone += dt; if (this.lessonDone > 1.8) { this.lessonDone = -1; this.lesson = null; this.lessonIn = 0; } }
    else this.lesson = UNLOCKS.find(u => this.S.moves & u.bit && !(save.tried & u.bit)) ?? null;
    const teach = this.lesson && this.banner <= 0 && !this.S.bossOn && !this.S.done; this.lessonIn += ((teach ? 1 : 0) - this.lessonIn) * Math.min(1, dt * 7);
    this.hintA += ((h && !this.S.bossOn ? 1 : 0) - this.hintA) * Math.min(1, dt * 9);
  }

  private gainLife(x: number, y: number) { save.lives++; this.lifeFlash = 1.5; this.fx.text(x, y - 60, 'Extra life!', '#8ff5e6'); this.fx.sparkle(x, y, 24, 140, '#b8fff6'); this.fx.ring(x, y, 130, '#b8fff6', 0.5); this.sound.fx('life'); this.input.rumble(0.4, 200); store(); }

  private react(e: Ev) {
    const { fx, sound, rig, input } = this;
    for (const u of UNLOCKS) if (u.ev === e.k && this.S.moves & u.bit && !(save.tried & u.bit)) { save.tried |= u.bit; store(); if (this.lesson === u) { this.lessonDone = 0; sound.fx('checkpoint'); fx.sparkle(this.S.p.x, this.S.p.y - 30, 16, 90, '#b8fff6'); } }
    switch (e.k) {
      case 'jump': case 'walljump': rig.squash(4.2); fx.puff(e.x, e.y, 5, e.k === 'walljump' ? -(e.v ?? 0) : 0); sound.fx(e.k); break;
      case 'doublejump': rig.squash(5); fx.ring(e.x, e.y, 62, '#b8fff6', 0.3); fx.puff(e.x, e.y, 8); fx.burst(e.x, e.y, 8, ['#fff', '#2fd0c5', '#ff6f73'], 170, -60, 5); sound.fx(e.k); break;
      case 'glide': fx.puff(e.x, e.y - 30, 5); sound.fx(e.k); break;
      case 'shoot': rig.squash(-2); fx.puff(e.x, e.y, 3, e.v ?? 0); sound.fx(e.k); break;
      case 'blobhit': fx.burst(e.x, e.y, 12, ['#fff', '#2fd0c5', '#fff', '#ff6f73'], 210, 90, 6); sound.fx(e.k); break;
      case 'ping': fx.burst(e.x, e.y, 6, ['#fff', '#d9a873'], 200, 80, 4); sound.fx(e.k); break;
      case 'splatjump': rig.squash(7); fx.ring(e.x, e.y, 80, '#b8fff6'); fx.puff(e.x, e.y, 10); sound.fx(e.k); break;
      case 'land': if ((e.v ?? 0) > 260) { rig.squash(-Math.min(6, (e.v ?? 0) / 150)); fx.puff(e.x, e.y, 5); sound.fx('land'); } break;
      case 'dash': fx.puff(e.x, e.y + 14, 7, -(e.v ?? 1)); sound.fx('dash'); input.rumble(0.25, 70); break;
      case 'splatstart': sound.fx('splatstart'); break;
      case 'splat': rig.squash(-11); fx.ring(e.x, e.y, 135); fx.burst(e.x, e.y - 6, 18, ['#fff', '#2fd0c5', '#ff6f73'], 340, 180, 8); fx.shake = 9; this.freeze = 0.035; sound.fx('splat'); input.rumble(0.7, 130); break;
      case 'bounce': rig.squash(6); fx.puff(e.x, e.y, 6); sound.fx('bounce'); this.L.brushes.forEach((b, i) => { if (Math.abs(b.x + b.w / 2 - e.x) < b.w && Math.abs(b.y - e.y) < 9) this.brushHit[i] = this.t; }); break;
      case 'grab': rig.squash(2); sound.fx('grab'); break;
      case 'kill': { const col = { gunk: ['#c9c23c', '#a49a26'], bug: ['#ff9ed0', '#fff'], crust: ['#a5714a', '#d9a873'], sour: ['#ffd93b', '#d6f04a'] }[this.L.enemies[e.i].kind]; fx.burst(e.x, e.y, 16, col, 300, 140, 8); fx.ring(e.x, e.y, 70, '#fff', 0.25); fx.sparkle(e.x, e.y, 5, 60); this.freeze = 0.05; fx.shake = Math.max(fx.shake, 5); rig.squash(4); sound.fx('kill'); input.rumble(0.4, 80); break; }
      case 'hurt': fx.burst(e.x, e.y, 14, ['#fff', '#ff6f73', '#2fd0c5'], 300, 120); fx.shake = 11; this.freeze = 0.08; sound.fx('hurt'); input.rumble(0.9, 200); break;
      case 'die': fx.burst(e.x, e.y, 26, ['#fff', '#fff', '#ff6f73', '#2fd0c5'], 380, 260, 9); fx.shake = 10; sound.fx('die'); input.rumble(0.8, 260); break;
      case 'respawn': sound.heat = 0; if (this.L.boss || this.L.chase) sound.play(this.S.chaseOn ? 'rush' : this.L.tune ?? this.L.theme); rig.reset(this.S.p); this.px = e.x; this.py = e.y; fx.ring(e.x, e.y - 18, 70, '#b8fff6'); fx.sparkle(e.x, e.y - 20, 8, 60); sound.fx('respawn'); break;
      case 'clean':
        this.stage.grime.clean(e.i);
        if (Math.random() < 0.55) fx.sparkle(e.x, e.y, 1, 40);
        if (this.t - this.lastClean > 0.07) { this.lastClean = this.t; sound.fx('clean'); }
        if (this.polish >= POLISH_GOAL && this.polish - 1 / this.L.polishTotal < POLISH_GOAL) { fx.text(e.x, e.y - 70, 'Sparkling!', '#b8fff6'); sound.fx('heart'); }
        if (this.S.cleanCount === this.L.polishTotal) { fx.text(e.x, e.y - 80, 'Perfect shine! 100%', '#8ff5e6'); fx.sparkle(e.x, e.y - 30, 36, 260, '#b8fff6'); fx.ring(e.x, e.y - 20, 200, '#b8fff6', 0.7); sound.fx('gate'); input.rumble(0.5, 400); }
        break;
      case 'pickup': {
        const k = this.L.pickups[e.i].kind;
        if (k === 'mint') { this.mints++; fx.sparkle(e.x, e.y, 3, 26, '#d8fff2'); if (++save.mints >= MINTS_PER_LIFE) { save.mints -= MINTS_PER_LIFE; this.gainLife(e.x, e.y); } }
        else if (k === 'life') { save.found.push(this.L.id); this.gainLife(e.x, e.y); break; }
        else if (k === 'crown') { save.crowns.push(this.L.id); store(); if (save.crowns.length === CROWNS) this.stage.golden(true); fx.sparkle(e.x, e.y, 40, 200, '#ffe88a'); fx.ring(e.x, e.y, 170, '#ffe88a', 0.6); fx.burst(e.x, e.y, 26, ['#ffcf3a', '#fff0ae', '#fff'], 360, 200, 8); fx.text(e.x, e.y - 60, save.crowns.length === CROWNS ? 'Every gold crown! Squirt has a golden cape!' : `Gold crown ${save.crowns.length} of ${CROWNS}!`, '#ffe88a'); this.freeze = 0.12; input.rumble(0.7, 350); }
        else if (k === 'coin') { fx.sparkle(e.x, e.y, 14, 90, '#ffe88a'); fx.ring(e.x, e.y, 90, '#ffe88a'); fx.text(e.x, e.y - 40, `Fairy coin ${this.coins.filter(Boolean).length}/3`, '#ffe88a'); this.freeze = 0.05; }
        else fx.ring(e.x, e.y, 60, '#ff9fa0');
        sound.fx(k); break;
      }
      case 'pop': fx.burst(e.x, e.y, 10, ['#d8f7ff', '#8fe3ff'], 230, 40, 5, 300); fx.ring(e.x, e.y, 55, '#d8f7ff', 0.25); rig.squash(5); sound.fx('pop'); break;
      case 'crumble': fx.burst(e.x, e.y + 14, 6, ['#e0a35c', '#a5672f'], 90, 0, 4); sound.fx('crumble'); break;
      case 'break': fx.burst(e.x, e.y + 16, 30, ['#b98352', '#6d4030', '#d9a873'], 380, 160, 10); fx.shake = 13; sound.fx('break'); break;
      case 'melt': fx.burst(e.x, e.y, 34, ['#ff7ab8', '#ffb3d6', '#fff', '#e0508f'], 340, 120, 10); fx.ring(e.x, e.y, 110, '#ffd0e6', 0.35); fx.shake = 7; sound.fx('melt'); input.rumble(0.4, 120); break;
      case 'checkpoint': store(); fx.sparkle(e.x, e.y - 50, 10, 70); fx.text(e.x, e.y - 105, 'Rinse!', '#b8fff6'); sound.fx('checkpoint'); break;
      case 'fill': { const n = this.S.filled.filter(Boolean).length; fx.burst(e.x, e.y - 10, 30, ['#fff', '#2fd0c5', '#ff6f73'], 420, 260, 10); fx.sparkle(e.x, e.y - 20, 18, 150); fx.text(e.x, e.y - 90, `Cavity filled! ${n}/${this.L.cores.length}`); fx.shake = 12; sound.fx('fill'); input.rumble(0.8, 300); break; }
      case 'drain': fx.text(e.x, e.y - 90, 'The soda is draining away', '#ffd9a0'); sound.fx('soda'); break;
      case 'stuck': fx.burst(e.x, e.y, 5, ['#a8571c', '#e09a4a'], 120, 60, 5); sound.fx('stuck'); break;
      case 'scrub': fx.burst(e.x, e.y - 6, 26, ['#a8571c', '#e09a4a', '#6a3010'], 420, 220, 9); fx.ring(e.x, e.y, 170, '#ffd9a0'); sound.fx('break'); break;
      case 'chase': fx.shake = 14; sound.fx('soda'); sound.play('rush'); input.rumble(0.8, 700); break;
      case 'chaseend': fx.burst(e.x, e.y, 60, ['#ee1a29', '#ff9e0d', '#0d9e99', '#cc298c', '#fff'], 620, 260, 13); fx.ring(e.x, e.y, 260, '#fff', 0.5); fx.shake = 20; fx.text(this.S.p.x, this.S.p.y - 120, 'It smashed! You made it!', '#ffe88a'); sound.fx('break'); sound.fx('gate'); input.rumble(1, 350); break;
      case 'boss': fx.shake = 14; sound.fx('roar'); sound.heat = 0; sound.play(`boss-${this.L.boss!.kind}`); input.rumble(0.7, 500); break;
      case 'slam': fx.shake = 17; fx.ring(e.x, e.y, 200, '#ffd9a0', 0.4); fx.puff(e.x, e.y, 16); sound.fx('splat'); input.rumble(0.8, 160); break;
      case 'bosshit': case 'bossdie': {
        sound.heat = 1 - (this.S.bossHp - 1) / Math.max(1, this.L.boss!.hp - 1); const last = e.k === 'bossdie', col = BOSS[this.L.boss!.kind][1];
        fx.burst(e.x, e.y, last ? 90 : 28, col, last ? 700 : 420, 260, last ? 14 : 9); fx.ring(e.x, e.y, last ? 320 : 150, '#fff', last ? 0.7 : 0.35); fx.shake = last ? 26 : 15; this.freeze = last ? 0.22 : 0.09; rig.squash(6); sound.fx(last ? 'break' : 'kill'); if (last) { sound.fx('fill'); sound.play(this.L.tune ?? this.L.theme); } input.rumble(1, last ? 600 : 180); break;
      }
      case 'gate': fx.text(this.S.p.x, this.S.p.y - 140, 'The golden brush is free!', '#ffe88a'); sound.fx('gate'); break;
      case 'soda': fx.shake = 16; sound.fx('soda'); input.rumble(0.6, 700); break;
      case 'goal': store(); fx.sparkle(e.x, e.y - 50, 40, 220, '#ffe88a'); fx.ring(e.x, e.y - 40, 190, '#fff', 0.6); fx.burst(e.x, e.y - 50, 40, ['#ff6f73', '#2fd0c5', '#ffcf3a', '#fff'], 480, 260, 8, 700); sound.fx('goal'); input.rumble(0.5, 400); break;
    }
  }

  private target() {
    const p = this.S.p, L = this.L, clamp = (v: number, size: number, view: number) => (size <= view ? (size - view) / 2 : Math.max(0, Math.min(size - view, v))), sky = T * 7;   // the camera may rise above the level so high spots stay near the middle
    const b = L.boss, arena = b && this.S.bossOn && this.S.bossHp > 0 ? clamp((b.x + b.x2) / 2 - this.w / 2, L.w * T, this.w) : null;   // keep the whole fight in view
    return { x: arena ?? clamp(p.x + this.cam.look - this.w / 2, L.w * T, this.w), y: arena !== null && BODY[b!.kind] ? b!.y - VIEW_H * 0.77 : clamp(p.y - VIEW_H * (L.theme === 'canine' ? 0.62 : 0.58) + sky, L.h * T + sky, VIEW_H) - sky };
  }
  private snapCam() { const q = this.target(); this.cam.x = q.x; this.cam.y = q.y; }
  private moveCam(dt: number) {
    const p = this.S.p;
    this.cam.look += ((Math.abs(p.vx) > 60 ? Math.sign(p.vx) * 130 : this.cam.look * 0.9) - this.cam.look) * Math.min(1, dt * 2.4);
    const q = this.target();
    this.cam.x += (q.x - this.cam.x) * Math.min(1, dt * 9);
    this.cam.y += (q.y - this.cam.y) * Math.min(1, dt * (p.grounded || p.vy > 500 ? 8 : 4.5));
  }

  /** Once a tooth is nearly done, remembers the closest grimy spot so the arrow can point at it. */
  private findGrime() {
    const { L, S } = this; this.grimeAt = null;
    if (this.polish < 0.85) return;
    let best = 1e9;
    for (let i = 0; i < L.polishable.length; i++) if (L.polishable[i] && !S.clean[i]) { const x = (i % L.w + 0.5) * T, y = Math.floor(i / L.w) * T, d = Math.hypot(x - S.p.x, y - S.p.y); if (d < best) { best = d; this.grimeAt = { x, y }; } }
  }

  draw(g: CanvasRenderingContext2D, moving = true) {
    const { S, w } = this, p = S.p, k = this.acc / DT, t = this.t, sh = this.fx.shake * 0.55;
    const x = this.px + (p.x - this.px) * k, y = this.py + (p.y - this.py) * k;
    this.stage.draw(S, this.rig, this.fx, { x: this.cam.x + Math.sin(t * 91) * sh, y: this.cam.y + Math.cos(t * 77) * sh, w, h: VIEW_H, heroX: x, heroY: y, t, dt: moving ? this.frameDt : 0, shake: sh, brushHit: this.brushHit });
    const at = (px: number, py: number) => { const q = this.stage.project(px, py); return { x: q.x * w, y: q.y * VIEW_H }; };
    if (p.dead > 0) { const a = 1 - Math.abs(p.dead - 0.1) / 0.35; if (a > 0) { g.fillStyle = `rgba(38,8,30,${Math.min(1, a)})`; g.fillRect(0, 0, w, VIEW_H); } }
    this.fx.words(g, at); const h = at(x, y); this.hud(g, h.x, h.y, at);
  }

  private hud(g: CanvasRenderingContext2D, hx: number, hy: number, at: (x: number, y: number) => { x: number; y: number }) {
    const { S, L, w, icons } = this, pic = (c: HTMLCanvasElement, x: number, y: number, s: number, on = true) => { g.save(); if (!on) { g.globalAlpha *= 0.3; } g.drawImage(c, x - s / 2, y - s / 2, s, s); g.restore(); };
    const x0 = L.crownMove ? 40 : 0; panel(g, 22, 18, 446 + x0, 58, 29, 0.5); if (x0) pic(icons.crown, 366, 46, 46, save.crowns.includes(L.id));
    const beat = 1 + Math.max(0, this.lifeFlash) * 0.25 * Math.abs(Math.sin(this.t * 9)); pic(icons.life, 54, 45, 52 * beat); label(g, `×${save.lives}`, 74, 49, 25, save.lives === 1 ? '#ff9a90' : CREAM, 'left');
    for (let i = 0; i < MAX_HP; i++) pic(icons.tube, 136 + i * 33, 47, 50, i < S.p.hp);
    this.coins.forEach((c, i) => pic(icons.coin, 254 + i * 37, 47, 42, c)); pic(icons.mint, 376 + x0, 47, 36); label(g, `${save.mints}`, 396 + x0, 49, 25, CREAM, 'left');
    // Polish meter
    const bw = 236, bx = w - bw - 96, f = this.polish, full = S.cleanCount === L.polishTotal; panel(g, bx - 22, 18, bw + 94, 58, 29, 0.5);
    // Level name, centred between the two meters and shrunk to fit on narrow screens
    const gap = bx - 490 - x0, mid = 468 + x0 + gap / 2; g.font = `600 26px ${FONT}`; const nw = g.measureText(L.name).width, size = 26 * Math.min(1, (gap - 60) / nw), pw = nw * size / 26 + 44; panel(g, mid - pw / 2, 24, pw, 46, 23, 0.5); label(g, L.name, mid, 48, size);
    g.save(); g.fillStyle = 'rgba(16,2,12,.55)'; g.beginPath(); g.roundRect(bx, 39, bw, 16, 8); g.fill(); g.clip(); g.fillStyle = 'rgba(214,168,40,.55)'; g.fillRect(bx, 39, bw, 16); const m = g.createLinearGradient(0, 39, 0, 55); m.addColorStop(0, '#ffffff'); m.addColorStop(0.55, '#c9fff6'); m.addColorStop(1, '#3fd9c8'); g.fillStyle = m; g.fillRect(bx, 39, bw * f, 16); g.restore();
    star(g, bx + bw * POLISH_GOAL, 47, 13, f >= POLISH_GOAL); label(g, `${Math.floor(f * 100)}%`, bx + bw + 38, 49, 22, full ? MINT : f >= POLISH_GOAL ? GOLD : CREAM); if (full) pic(icons.gem, bx - 2, 47, 44);
    // Arrows: the nearest unfilled cavity (then the goal) in the molar, and the last bits of grime anywhere.
    const arrow = (q: { x: number; y: number }, col: string, reach: number) => {
      const s = at(q.x, q.y), dx = s.x - hx, dy = s.y - (hy - HEIGHT / 2), d = Math.hypot(dx, dy); if (d < reach + 70) return;
      g.save(); g.translate(Math.max(60, Math.min(w - 60, hx + dx / d * reach)), Math.max(110, Math.min(VIEW_H - 60, hy - HEIGHT / 2 + dy / d * reach))); g.rotate(Math.atan2(dy, dx)); g.globalAlpha = 0.75 + Math.sin(this.t * 5) * 0.2; g.shadowColor = col; g.shadowBlur = 16; g.beginPath(); g.moveTo(15, 0); g.lineTo(-9, -11); g.quadraticCurveTo(-3, 0, -9, 11); g.closePath(); g.fillStyle = col; g.fill(); g.restore();
    };
    if ((L.cores.length || (L.boss && S.bossHp <= 0)) && !S.done) {
      const left = L.cores.filter((_, i) => !S.filled[i]).map(c => ({ x: c.x, y: c.y }));
      const q = left.length ? left.reduce((a, b) => (Math.hypot(a.x - S.p.x, a.y - S.p.y) < Math.hypot(b.x - S.p.x, b.y - S.p.y) ? a : b)) : L.goal; arrow(q, gateOpen(S) ? GOLD : '#d08bff', 112);
    }
    if (L.boss && S.bossOn && S.bossHp > 0) {
      const bw2 = 420, x = w / 2 - bw2 / 2; label(g, BOSS[L.boss.kind][0], w / 2, 104, 24, CREAM); g.fillStyle = 'rgba(20,2,14,.6)'; g.beginPath(); g.roundRect(x - 4, 120, bw2 + 8, 24, 12); g.fill();
      for (let i = 0; i < L.boss.hp; i++) { const s = bw2 / L.boss.hp; if (i >= S.bossHp) continue; const f = g.createLinearGradient(0, 124, 0, 140); f.addColorStop(0, '#ffd36b'); f.addColorStop(1, '#e8482c'); g.fillStyle = f; g.beginPath(); g.roundRect(x + i * s + 2, 124, s - 4, 16, 8); g.fill(); }
    }
    if (this.grimeAt && !S.done) arrow(this.grimeAt, '#f0d050', 84);
    if (this.hintA > 0.02 && this.hintKey) {
      const s = HINTS[this.hintKey], tw = rich(g, s, 0, 0, 22, this.input.device, CREAM, false);
      g.save(); g.globalAlpha = this.hintA; g.translate(w / 2, VIEW_H - 60 + (1 - this.hintA) * 40); panel(g, -tw / 2 - 30, -27, tw + 60, 54, 27, 0.74); rich(g, s, 0, 1, 22, this.input.device); g.restore();
    }
    if (this.lesson && this.lessonIn > 0.02) {
      const u = this.lesson, done = this.lessonDone >= 0, how = done ? 'Nice! You have got it.' : u.how, tw = Math.max(260, rich(g, how, 0, 0, 24, this.input.device, CREAM, false)), y = 150 - (1 - this.lessonIn) * 30, pop = done ? 1 + Math.max(0, 0.3 - this.lessonDone) * 0.3 : 1 + Math.sin(this.t * 4) * 0.008;
      g.save(); g.globalAlpha = Math.min(1, this.lessonIn) * (done ? Math.min(1, (1.8 - this.lessonDone) * 3) : 1); g.translate(w / 2, y); g.scale(pop, pop); panel(g, -tw / 2 - 36, -50, tw + 72, 100, 30, 0.86); label(g, done ? u.name : `New move: ${u.name}`, 0, -22, 22, done ? MINT : GOLD); rich(g, how, 0, 17, 24, this.input.device); g.restore();
    }
    if (this.banner > 0) {
      const a = Math.min(1, this.banner * 2.5, (2.6 - this.banner) * 4); g.save(); g.globalAlpha = a; g.translate(0, (1 - a) * 14); label(g, L.name, w / 2, 206, 62, CREAM, 'center', true, 700); label(g, L.tooth, w / 2, 256, 25, GOLD, 'center', true, 500); g.restore();
    }
  }
}
