// One play-through of a level: runs the sim, turns its events into feel, and draws the world.
import { Level, T } from './level';
import { Controls, DT, Ev, HEIGHT, MAX_HP, SimState, gateOpen, newState, step } from './sim';
import { Sound } from './audio';
import { Input } from './input';
import { Terrain, surface } from './render/terrain';
import { backdrop, caveWall } from './render/backdrop';
import { HeroRig } from './render/hero';
import { drawHazardTiles, drawProps, fairyCoin, soda, star, tube } from './render/props';
import { Fx } from './render/fx';
import { HINTS, INK, label, panel, rich } from './render/ui';

export const VIEW_H = 720;
export const POLISH_GOAL = 0.7;

export class Game {
  S: SimState; terrain: Terrain; rig = new HeroRig(); fx = new Fx();
  private acc = 0; private freeze = 0; private px = 0; private py = 0;
  private cam = { x: 0, y: 0, look: 0 }; private t = 0;
  private cleaned: { i: number; at: number }[] = []; private brushHit: number[] = [];
  private hintKey = ''; private hintA = 0; mints = 0; mintTotal: number; coinIds: number[];
  finished = 0; private lastClean = 0; private banner = 2.6;

  constructor(public L: Level, private sound: Sound, private input: Input, private w: number) {
    this.S = newState(L); this.terrain = new Terrain(L);
    this.mintTotal = L.pickups.filter(p => p.kind === 'mint').length;
    this.coinIds = L.pickups.map((p, i) => (p.kind === 'coin' ? i : -1)).filter(i => i >= 0);
    this.rig.reset(this.S.p); this.px = this.S.p.x; this.py = this.S.p.y; this.snapCam();
  }
  resize(w: number) { this.w = w; this.snapCam(); }
  get polish() { return this.S.cleanCount / this.L.polishTotal; }
  get coins() { return this.coinIds.map(i => !!this.S.taken[i]); }
  get stars() { return 1 + +(this.polish >= POLISH_GOAL) + +this.coins.every(Boolean); }

  tick(c: Controls) {
    const ev: Ev[] = []; const p = this.S.p;
    this.px = p.x; this.py = p.y;
    step(this.L, this.S, c, ev);
    if (Math.hypot(p.x - this.px, p.y - this.py) > 60) { this.px = p.x; this.py = p.y; }
    for (const e of ev) this.react(e);
  }
  update(dt: number, c: Controls) {
    this.t += dt; this.banner -= dt;
    if (this.freeze > 0) { this.freeze -= dt; if (c.jumpP || c.dashP || c.downP) this.tick(c); }
    else {
      this.acc = Math.min(this.acc + dt, 0.06);
      let first = true;
      // A press must reach the sim even on a frame too short for a full tick.
      if (this.acc < DT && (c.jumpP || c.dashP || c.downP)) this.acc = DT;
      while (this.acc >= DT) { this.tick(first ? c : { ...c, jumpP: false, dashP: false, downP: false }); first = false; this.acc -= DT; }
    }
    const p = this.S.p;
    this.rig.update(p, dt); this.fx.update(dt);
    if (p.dashT > 0) this.fx.add({ back: true, x: p.x, y: p.y - 18, r: 13, col: Math.random() > 0.5 ? '#fff' : '#7ff0e6', kind: 'puff', life: 0.25 });
    if (p.splat === 2) this.fx.add({ back: true, x: p.x, y: p.y - 40, r: 11, col: '#b8fff6', kind: 'puff', life: 0.22 });
    if (p.wall && p.vy > 20 && Math.random() < 0.4) this.fx.puff(p.x + p.wall * 15, p.y - 8, 1);
    if (this.S.done) this.finished += dt;
    this.moveCam(dt);
    this.cleaned = this.cleaned.filter(q => this.t - q.at < 0.5);
    const h = this.L.hints.find(h => p.x > h.x && p.x < h.x + h.w && p.y > h.y - T && p.y < h.y + T * 9);
    if (h) this.hintKey = h.text;
    this.hintA += ((h ? 1 : 0) - this.hintA) * Math.min(1, dt * 9);
  }

  private react(e: Ev) {
    const { fx, sound, rig, input } = this;
    switch (e.k) {
      case 'jump': case 'walljump': rig.squash(4.2); fx.puff(e.x, e.y, 5, e.k === 'walljump' ? -(e.v ?? 0) : 0); sound.fx(e.k); break;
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
      case 'respawn': rig.reset(this.S.p); this.px = e.x; this.py = e.y; fx.ring(e.x, e.y - 18, 70, '#b8fff6'); fx.sparkle(e.x, e.y - 20, 8, 60); sound.fx('respawn'); break;
      case 'clean':
        this.cleaned.push({ i: e.i, at: this.t });
        if (Math.random() < 0.55) fx.sparkle(e.x, e.y, 1, 40);
        if (this.t - this.lastClean > 0.07) { this.lastClean = this.t; sound.fx('clean'); }
        if (this.polish >= POLISH_GOAL && this.polish - 1 / this.L.polishTotal < POLISH_GOAL) { fx.text(e.x, e.y - 70, 'Sparkling!', '#b8fff6'); sound.fx('heart'); }
        break;
      case 'pickup': {
        const k = this.L.pickups[e.i].kind;
        if (k === 'mint') { this.mints++; fx.sparkle(e.x, e.y, 3, 26, '#d8fff2'); }
        else if (k === 'coin') { fx.sparkle(e.x, e.y, 14, 90, '#ffe88a'); fx.ring(e.x, e.y, 90, '#ffe88a'); fx.text(e.x, e.y - 40, `Fairy coin ${this.coins.filter(Boolean).length}/3`, '#ffe88a'); this.freeze = 0.05; }
        else fx.ring(e.x, e.y, 60, '#ff9fa0');
        sound.fx(k); break;
      }
      case 'pop': fx.burst(e.x, e.y, 10, ['#d8f7ff', '#8fe3ff'], 230, 40, 5, 300); fx.ring(e.x, e.y, 55, '#d8f7ff', 0.25); rig.squash(5); sound.fx('pop'); break;
      case 'crumble': fx.burst(e.x, e.y + 14, 6, ['#e0a35c', '#a5672f'], 90, 0, 4); sound.fx('crumble'); break;
      case 'break': fx.burst(e.x, e.y + 16, 30, ['#b98352', '#6d4030', '#d9a873'], 380, 160, 10); fx.shake = 13; sound.fx('break'); break;
      case 'checkpoint': fx.sparkle(e.x, e.y - 50, 10, 70); fx.text(e.x, e.y - 105, 'Rinse!', '#b8fff6'); sound.fx('checkpoint'); break;
      case 'fill': { const n = this.S.filled.filter(Boolean).length; fx.burst(e.x, e.y - 10, 30, ['#fff', '#2fd0c5', '#ff6f73'], 420, 260, 10); fx.sparkle(e.x, e.y - 20, 18, 150); fx.text(e.x, e.y - 90, `Cavity filled! ${n}/3`); fx.shake = 12; sound.fx('fill'); input.rumble(0.8, 300); break; }
      case 'gate': fx.text(this.S.p.x, this.S.p.y - 140, 'The golden brush is free!', '#ffe88a'); sound.fx('gate'); break;
      case 'soda': fx.shake = 16; sound.fx('soda'); input.rumble(0.6, 700); break;
      case 'goal': fx.sparkle(e.x, e.y - 50, 40, 220, '#ffe88a'); fx.ring(e.x, e.y - 40, 190, '#fff', 0.6); fx.burst(e.x, e.y - 50, 40, ['#ff6f73', '#2fd0c5', '#ffcf3a', '#fff'], 480, 260, 8, 700); sound.fx('goal'); input.rumble(0.5, 400); break;
    }
  }

  private target() {
    const p = this.S.p, L = this.L, clamp = (v: number, size: number, view: number) => (size <= view ? (size - view) / 2 : Math.max(0, Math.min(size - view, v)));
    return { x: clamp(p.x + this.cam.look - this.w / 2, L.w * T, this.w), y: clamp(p.y - VIEW_H * (L.theme === 'canine' ? 0.62 : 0.58), L.h * T, VIEW_H) };
  }
  private snapCam() { const q = this.target(); this.cam.x = q.x; this.cam.y = q.y; }
  private moveCam(dt: number) {
    const p = this.S.p;
    this.cam.look += ((Math.abs(p.vx) > 60 ? Math.sign(p.vx) * 130 : this.cam.look * 0.9) - this.cam.look) * Math.min(1, dt * 2.4);
    const q = this.target();
    this.cam.x += (q.x - this.cam.x) * Math.min(1, dt * 9);
    this.cam.y += (q.y - this.cam.y) * Math.min(1, dt * (p.grounded || p.vy > 500 ? 8 : 4.5));
  }

  draw(g: CanvasRenderingContext2D, scale: number) {
    const { L, S, w } = this, p = S.p, k = this.acc / DT, t = this.t, snap = (v: number) => Math.round(v * scale) / scale;
    const sh = this.fx.shake;
    const cx = snap(this.cam.x + (sh ? Math.sin(t * 91) * sh * 0.6 : 0)), cy = snap(this.cam.y + (sh ? Math.cos(t * 77) * sh * 0.6 : 0));
    const x = this.px + (p.x - this.px) * k, y = this.py + (p.y - this.py) * k, view = { x: cx, y: cy, w, h: VIEW_H };
    backdrop(g, L, cx, cy, w, VIEW_H, t);
    g.save(); g.translate(-cx, -cy);
    if (L.theme === 'molar') caveWall(g, L, cx, cy, w, VIEW_H);
    drawHazardTiles(g, L, S, t, view);
    this.terrain.draw(g, cx, cy, w, VIEW_H, scale);
    this.drawGrime(g, view);
    drawProps(g, L, S, t, view, { brushHit: this.brushHit });
    if (!p.dead) { g.fillStyle = 'rgba(70,20,60,.16)'; if (p.grounded) { g.beginPath(); g.ellipse(x, y + 1, 19, 4, 0, 0, 7); g.fill(); } }
    this.fx.draw(g, true); this.rig.draw(g, p, x, y, t); this.fx.draw(g, false);
    if (L.soda && S.sodaOn && S.sodaY < cy + VIEW_H + 20) soda(g, cx, w, S.sodaY, cy + VIEW_H - S.sodaY + 30, t);
    g.restore();
    if (L.theme === 'molar') {
      const dark = Math.max(0, Math.min(1, (y - 19 * T) / (6 * T)));
      if (dark > 0) {
        const r = g.createRadialGradient(x - cx, y - cy - 20, 130, x - cx, y - cy - 20, 640);
        r.addColorStop(0, 'rgba(38,10,48,0)'); r.addColorStop(1, `rgba(38,10,48,${0.6 * dark})`); g.fillStyle = r; g.fillRect(0, 0, w, VIEW_H);
      }
    }
    if (p.dead > 0) { const a = 1 - Math.abs(p.dead - 0.1) / 0.35; if (a > 0) { g.fillStyle = `rgba(74,31,69,${Math.min(1, a)})`; g.fillRect(0, 0, w, VIEW_H); } }
    this.hud(g, x - cx, y - cy);
  }

  /** Yellow film on every surface that hasn't been polished, and a bright glaze where it has. */
  private drawGrime(g: CanvasRenderingContext2D, v: { x: number; y: number; w: number; h: number }) {
    const { L, S } = this, x0 = Math.max(0, Math.floor(v.x / T)), x1 = Math.min(L.w - 1, Math.floor((v.x + v.w) / T)), y0 = Math.max(0, Math.floor(v.y / T) - 1), y1 = Math.min(L.h - 1, Math.floor((v.y + v.h) / T) + 1);
    const film = new Path2D(), top = new Path2D(), glaze = new Path2D(), glint = new Path2D(), edge = new Path2D();
    const drip = (x: number) => 13 + Math.sin(x * 0.13) * 4 + Math.sin(x * 0.31 + 1) * 3.5 + Math.max(0, Math.sin(x * 0.057)) * 8;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const i = y * L.w + x;
      if (!L.polishable[i]) continue;
      const [sx, a, b] = surface(L, i);
      if (S.clean[i]) {
        glaze.moveTo(sx, a + 4.5); glaze.lineTo(sx + T, b + 4.5);
        if ((x * 7 + y) % 3 === 0) { glint.moveTo(sx + 12, a + (b - a) * 0.25 + 13); glint.lineTo(sx + 25, a + (b - a) * 0.52 + 13); }
        continue;
      }
      film.moveTo(sx - 0.5, a - 3); film.lineTo(sx + T + 0.5, b - 3);
      for (let q = T; q >= 0; q -= 8) film.lineTo(sx + q + (q === T ? 0.5 : q === 0 ? -0.5 : 0), a + (b - a) * q / T + drip(sx + q));
      film.closePath(); edge.moveTo(sx, a + drip(sx)); for (let q = 8; q <= T; q += 8) edge.lineTo(sx + q, a + (b - a) * q / T + drip(sx + q));
      top.moveTo(sx, a); top.lineTo(sx + T, b);
    }
    g.lineCap = 'butt';
    g.fillStyle = '#c4a93a'; g.fill(film); g.strokeStyle = '#8d7426'; g.lineWidth = 3; g.stroke(edge);
    g.strokeStyle = '#e3cd62'; g.lineWidth = 7; g.stroke(top);
    g.strokeStyle = '#ffffff'; g.lineWidth = 9; g.stroke(glaze); g.strokeStyle = '#8ff0e4'; g.lineWidth = 3; g.save(); g.translate(0, 5.5); g.stroke(glaze); g.restore();
    g.lineCap = 'round'; g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 4; g.stroke(glint);
    for (const q of this.cleaned) {
      const [sx, a, b] = surface(L, q.i), f = 1 - (this.t - q.at) / 0.5;
      g.strokeStyle = `rgba(190,255,246,${f})`; g.lineWidth = 6 + 26 * f; g.beginPath(); g.moveTo(sx, a); g.lineTo(sx + T, b); g.stroke();
    }
  }

  private hud(g: CanvasRenderingContext2D, hx: number, hy: number) {
    const { S, L, w } = this;
    for (let i = 0; i < MAX_HP; i++) tube(g, 42 + i * 38, 44, 1.2, i < S.p.hp);
    this.coins.forEach((c, i) => fairyCoin(g, 178 + i * 40, 44, 15, 0, c));
    label(g, `${this.mints}`, 318, 45, 26, '#d8fff2', 'left'); g.fillStyle = '#31cfa9'; g.strokeStyle = INK; g.lineWidth = 4; g.beginPath(); g.arc(300, 44, 10, 0, 7); g.stroke(); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(300, 44, 4.5, 0, 7); g.fill();
    // Polish meter
    const bw = 230, bx = w - bw - 34, f = this.polish;
    g.fillStyle = INK; g.beginPath(); g.roundRect(bx - 5, 29, bw + 10, 32, 16); g.fill();
    g.fillStyle = '#c4a93a'; g.beginPath(); g.roundRect(bx, 34, bw, 22, 11); g.fill();
    g.save(); g.clip(); g.fillStyle = '#fff'; g.fillRect(bx, 34, bw * f, 22); g.fillStyle = '#8ff0e4'; g.fillRect(bx, 48, bw * f, 8); g.restore();
    const sx = bx + bw * POLISH_GOAL; star(g, sx, 45, 17); g.strokeStyle = INK; g.lineWidth = 5; g.lineJoin = 'round'; g.stroke(); g.fillStyle = f >= POLISH_GOAL ? '#ffcf3a' : '#e9dfe6'; g.fill();
    label(g, `${Math.floor(f * 100)}% polished`, bx + bw / 2, 78, 17);
    // Point the way to the nearest unfilled cavity, or the goal once they're done.
    if (L.cores.length && !S.done) {
      const left = L.cores.filter((_, i) => !S.filled[i]).map(c => ({ x: c.x, y: c.y }));
      const q = left.length ? left.reduce((a, b) => (Math.hypot(a.x - S.p.x, a.y - S.p.y) < Math.hypot(b.x - S.p.x, b.y - S.p.y) ? a : b)) : L.goal;
      const dx = q.x - S.p.x, dy = q.y - S.p.y, d = Math.hypot(dx, dy);
      if (d > 330) {
        g.save(); g.translate(Math.max(60, Math.min(w - 60, hx + dx / d * 105)), Math.max(110, Math.min(VIEW_H - 60, hy - HEIGHT / 2 + dy / d * 105))); g.rotate(Math.atan2(dy, dx)); g.globalAlpha = 0.6 + Math.sin(this.t * 5) * 0.2;
        g.beginPath(); g.moveTo(17, 0); g.lineTo(-10, -13); g.lineTo(-4, 0); g.lineTo(-10, 13); g.closePath(); g.strokeStyle = INK; g.lineWidth = 6; g.stroke(); g.fillStyle = gateOpen(S) ? '#ffcf3a' : '#d9a8ff'; g.fill(); g.restore();
      }
    }
    if (this.hintA > 0.02 && this.hintKey) {
      const s = HINTS[this.hintKey], tw = rich(g, s, 0, 0, 23, this.input.device, INK, null, false);
      g.save(); g.globalAlpha = this.hintA; g.translate(w / 2, VIEW_H - 62 + (1 - this.hintA) * 40); panel(g, -tw / 2 - 28, -28, tw + 56, 56, 28); rich(g, s, 0, 1, 23, this.input.device); g.restore();
    }
    if (this.banner > 0) {
      const a = Math.min(1, this.banner * 2.5, (2.6 - this.banner) * 4);
      g.save(); g.globalAlpha = a; g.translate((1 - a) * -60, 0); label(g, L.name, w / 2, 216, 66); label(g, L.tooth, w / 2, 270, 27, '#ffe9a8'); g.restore();
    }
  }
}
