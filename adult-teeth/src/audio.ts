// All sound is synthesised here: short effects plus a small step sequencer for music.
import type { BossKind, Look } from './level';

const N = (n: number) => 440 * 2 ** ((n - 69) / 12);
interface Song { bpm: number; chords: number[][]; lead: (number | null)[]; swing: number; }
// Lead entries are scale steps above the chord root, one per eighth note over four bars.
const _ = null;
const SONGS: Record<Look | 'menu', Song> = {
  menu: { bpm: 92, swing: 0.18, chords: [[60, 64, 67], [65, 69, 72], [57, 60, 64], [67, 71, 74]],
    lead: [12, _, _, 7, _, 4, 7, _, 12, _, 16, _, 12, _, 7, _, 12, _, _, 7, _, 3, 7, _, 14, _, 11, _, 7, _, 4, _] },
  incisor: { bpm: 146, swing: 0.06, chords: [[64, 68, 71], [61, 64, 68], [69, 73, 76], [59, 63, 66]],
    lead: [12, 12, _, 16, _, 12, 7, _, 12, _, 15, _, 19, _, 15, _, 12, _, 16, 19, _, 16, 12, _, 11, _, 12, 14, _, 11, 7, _] },
  canine: { bpm: 122, swing: 0, chords: [[52, 55, 59], [48, 52, 55], [50, 54, 57], [47, 51, 54]],
    lead: [12, _, 19, _, 15, _, 12, _, 16, _, 12, _, 19, _, _, _, 12, _, 16, _, 19, _, 21, _, 24, _, 19, _, 16, 12, _, _] },
  premolar: { bpm: 112, swing: 0.22, chords: [[65, 69, 72], [62, 65, 69], [58, 62, 65], [60, 64, 67]],
    lead: [7, _, 12, 14, _, 12, _, 9, 7, _, 12, 15, _, 12, _, _, 7, _, 11, 12, _, 16, _, 12, 14, _, 12, 7, _, 4, _, _] },
  molar: { bpm: 100, swing: 0.2, chords: [[57, 60, 64], [62, 65, 69], [53, 57, 60], [52, 56, 59]],
    lead: [_, 12, _, 7, _, 3, _, _, _, 12, _, 15, _, 12, _, _, _, 12, _, 16, _, 12, _, 7, _, 12, _, 8, 7, _, _, _] },
  mint: { bpm: 132, swing: 0.12, chords: [[67, 71, 74], [64, 67, 71], [60, 64, 67], [62, 66, 69]],
    lead: [7, _, 12, _, 16, 12, _, 7, _, 12, _, 15, _, 12, 10, _, 7, _, 12, 16, _, 19, _, 16, 12, _, 16, _, 12, 9, 7, _] },
  storm: { bpm: 138, swing: 0, chords: [[57, 60, 64], [55, 59, 62], [53, 57, 60], [55, 59, 62]],
    lead: [12, _, _, 19, _, _, 15, _, 12, _, _, 16, _, _, 19, _, 12, _, _, 16, _, _, 19, _, 23, _, 19, _, 16, _, 12, _] },
  night: { bpm: 96, swing: 0.24, chords: [[50, 53, 57], [46, 50, 53], [43, 46, 50], [45, 49, 52]],
    lead: [12, _, _, 15, _, 12, _, _, 19, _, 16, _, 12, _, _, _, 12, _, 15, _, 19, _, 18, _, 16, _, _, 13, _, 12, _, _] },
  gold: { bpm: 118, swing: 0, chords: [[60, 64, 67], [67, 71, 74], [57, 60, 64], [65, 69, 72]],
    lead: [12, _, 12, 12, 16, _, 19, _, 12, _, 11, 12, 16, _, 7, _, 12, _, 15, _, 19, _, 15, 12, 16, _, 12, _, 7, _, 12, _] },
};

/** Boss music, in sixteenths: a driving figure under a tune, with its own drums. Numbers are semitones above the bar's root. */
interface Score {
  bpm: number; roots: number[]; /** One bar of sixteenths. */ drive: (number | null)[]; driveWave: OscillatorType; /** Eight bars of eighths, above the key note. */ tune: (number | null)[]; tuneWave: OscillatorType; key: number;
  /** Held chord above each root. */ pad: number[]; kick: string; snare: string; hat: string; /** What makes this one its own: */ extra: 'stomp' | 'carousel' | 'tomb' | 'drill';
}
const SCORES: Record<BossKind, Score> = {
  // A bull in a china shop: a slow, heavy march with brass a half-step out of place
  roast: { bpm: 116, key: 62, roots: [38, 38, 39, 38, 38, 41, 39, 37], drive: [0, _, _, 0, _, _, 0, _, 0, _, _, 0, 1, _, 0, _], driveWave: 'sawtooth', tuneWave: 'sawtooth', pad: [0, 7, 13],
    tune: [0, _, _, _, 1, _, 0, _, _, _, -4, _, 0, _, _, _, 1, _, _, 3, 1, _, 0, _, _, _, _, _, _, _, _, _, 0, _, _, _, 1, _, 0, _, 3, _, 6, _, 5, _, 3, _, 1, _, _, 3, 6, _, 8, _, 7, _, _, _, _, _, 6, _],
    kick: 'x.....x.x.....x.', snare: '....x.......x..x', hat: '................', extra: 'stomp' },
  // A fairground ride that has come off its bolts: fast, chromatic, never where you expect the beat
  gob: { bpm: 158, key: 69, roots: [45, 44, 43, 42, 41, 40, 41, 40], drive: [0, _, 12, 15, _, 12, 0, _, 12, 15, _, 12, 0, _, 13, _], driveWave: 'square', tuneWave: 'square', pad: [0, 3, 6],
    tune: [0, 3, 7, 6, 7, 3, 0, -1, 0, 3, 6, 5, 6, 3, 0, _, 0, 2, 5, 4, 5, 8, 7, 6, 3, _, 2, _, -1, _, _, _, 12, 11, 12, 8, 7, 6, 7, 3, 12, 11, 12, 9, 6, 5, 6, 3, 5, 8, 12, 11, 8, 5, 4, 5, 8, 7, 11, 8, 4, 2, -1, _],
    kick: 'x.....x.....x...', snare: '...x.....x....x.', hat: 'x.xx.xx.xx.xx.x.', extra: 'carousel' },
  // Something breathing under the floor: a heartbeat, a tolling bell and an organ
  crud: { bpm: 92, key: 60, roots: [36, 36, 42, 41, 36, 39, 38, 35], drive: [0, 12, 15, 18, 15, 12, 0, 12, 14, 18, 14, 12, 0, 12, 13, 12], driveWave: 'triangle', tuneWave: 'triangle', pad: [12, 15, 18],
    tune: [12, _, _, _, 11, _, 12, _, _, _, _, _, 8, _, 6, _, 7, _, _, _, 6, _, 3, _, 5, _, _, _, _, _, _, _, 12, _, 15, _, 14, _, 11, _, 12, _, _, _, 18, _, _, _, 17, _, 15, _, 14, _, 8, _, 11, _, _, _, _, _, _, _],
    kick: 'x..x............', snare: '................', hat: '........x.......', extra: 'tomb' },
  // A runaway machine: a grinding engine, an alarm and a whine that climbs and climbs
  drill: { bpm: 172, key: 64, roots: [40, 40, 40, 41, 40, 40, 43, 46], drive: [0, 0, 12, 0, 0, 13, 0, 0, 12, 0, 0, 10, 0, 0, 6, 1], driveWave: 'sawtooth', tuneWave: 'square', pad: [0, 6, 13],
    tune: [12, _, 12, _, 13, _, 12, _, 6, _, _, _, 7, _, _, _, 12, _, 12, _, 13, _, 15, _, 18, _, _, _, 17, _, 13, _, 12, _, 12, _, 13, _, 12, _, 19, _, 18, _, 15, _, 13, _, 15, _, 13, _, 12, _, 10, _, 9, _, 10, _, 13, _, 16, _],
    kick: 'x..x..x.x..x..x.', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.xx', extra: 'drill' },
};

export class Sound {
  private ctx: AudioContext | null = null;
  private sfx!: GainNode; private music!: GainNode; private noiseBuf!: AudioBuffer;
  private song: Look | 'menu' | BossKind | null = null; private wanted: Look | 'menu' | BossKind | null = null;
  private stepAt = 0; private stepN = 0;
  musicOn = true; sfxOn = true;
  private lastMint = 0; private mintRun = 0;

  /** Browsers only allow sound after the first key, click or button. */
  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') void this.ctx.resume(); return; }
    const c = this.ctx = new AudioContext();
    const out = c.createDynamicsCompressor(); out.connect(c.destination);
    this.sfx = c.createGain(); this.sfx.connect(out);
    this.music = c.createGain(); this.music.connect(out);
    this.noiseBuf = c.createBuffer(1, c.sampleRate, c.sampleRate);
    const d = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.levels();
    if (this.wanted) this.play(this.wanted);
  }
  levels(duck = false) {
    if (!this.ctx) return;
    this.sfx.gain.value = this.sfxOn ? 0.5 : 0;
    this.music.gain.setTargetAtTime(this.musicOn ? (duck ? 0.09 : 0.24) : 0, this.ctx.currentTime, 0.1);
  }
  /** How close a boss is to losing, 0 to 1: the music speeds up and thickens. */
  heat = 0;
  play(song: Look | 'menu' | BossKind) {
    this.wanted = song;
    if (!this.ctx || this.song === song) return;
    this.song = song; this.stepN = 0; this.heat = 0; this.stepAt = this.ctx.currentTime + 0.08;
  }
  /** Queues notes slightly ahead of time. Call every frame. */
  update() {
    const c = this.ctx;
    if (!c || !this.song) return;
    if (this.stepAt < c.currentTime - 0.3) this.stepAt = c.currentTime + 0.05;
    if (this.song in SCORES) { this.fight(SCORES[this.song as BossKind]); return; }
    const s = SONGS[this.song as Look | 'menu'], eighth = 30 / s.bpm;
    while (this.stepAt < c.currentTime + 0.12) {
      const i = this.stepN % 32, bar = i >> 3, beat = i & 7, ch = s.chords[bar], t = this.stepAt + (beat & 1 ? s.swing * eighth : 0);
      const pass = Math.floor(this.stepN / 32) % 4;
      if (beat === 0 || beat === 3 || beat === 6) this.tone(N(ch[0] - 24), t, eighth * 1.4, 'triangle', 0.5, this.music);
      if (pass > 0 || this.song === 'menu') this.tone(N(ch[[0, 1, 2, 1][beat & 3]] + (beat > 3 ? 12 : 0)), t, 0.16, 'sine', 0.16, this.music);
      const l = s.lead[i];
      if (l !== null && pass !== 1) { const f = N(ch[0] + l); this.tone(f, t, 0.32, 'sine', 0.34, this.music); this.tone(f * 4, t, 0.06, 'sine', 0.1, this.music); }
      if (beat === 0 || beat === 4) this.sweep(130, 45, t, 0.13, 'sine', 0.6, this.music);
      if (beat === 4) this.noise(t, 0.09, 1900, 0.22, this.music);
      if (beat & 1) this.noise(t, 0.03, 7500, 0.12, this.music);
      this.stepAt += eighth; this.stepN++;
    }
  }

  /** Boss music. Half the score plays at first; the rest joins once the fight heats up. */
  private fight(s: Score) {
    const c = this.ctx!, m = this.music, six = 15 / (s.bpm * (1 + this.heat * 0.14)), up = this.heat > 0.6 ? 1 : 0;
    while (this.stepAt < c.currentTime + 0.12) {
      const n = this.stepN, i = n % 16, bar = (n >> 4) % 8, t = this.stepAt, root = s.roots[bar] + up, on = (p: string) => p[i] === 'x', pass = Math.floor(n / 128);
      const d = s.drive[i]; if (d !== null) this.growl(N(root + d), t, six * (s.extra === 'tomb' ? 2.4 : 1.1), s.driveWave, s.driveWave === 'square' ? 0.12 : s.driveWave === 'triangle' ? 0.3 : 0.26, 500 + this.heat * 900 + (i % 4 ? 0 : 500));
      if (i === 0) { this.tone(N(root - 12), t, six * 14, 'sine', 0.5, m); for (const q of s.pad) this.growl(N(root + 12 + q), t, six * 16, 'sawtooth', 0.075, 700 + bar * 90, 0.25); }
      if (n % 2 === 0) { const l = s.tune[(n >> 1) % 64]; if (l !== null) { const f = N(s.key + up + l), len = s.extra === 'tomb' ? 0.9 : s.extra === 'stomp' ? 0.5 : 0.2; this.growl(f, t, len, s.tuneWave, s.tuneWave === 'triangle' ? 0.4 : 0.17, 2200 + this.heat * 1200); if (this.heat > 0.3 || pass > 0) this.growl(f / 2, t, len, 'sawtooth', 0.1, 1500); } }
      if (on(s.kick)) this.sweep(120, 38, t, 0.2, 'sine', 0.95, m); if (on(s.snare)) { this.noise(t, 0.14, 1500, 0.42, m, 900); this.sweep(210, 120, t, 0.1, 'triangle', 0.3, m); } if (on(s.hat)) this.noise(t, 0.03, 8000, 0.13, m); if (this.heat > 0.5 && i % 4 === 2) this.noise(t, 0.05, 5200, 0.16, m);
      switch (s.extra) {
        case 'stomp': if (i === 0 || i === 8) { this.sweep(82, 40, t, 0.55, 'triangle', 0.6, m); this.noise(t, 0.3, 160, 0.5, m, 70); } if (bar === 7 && i > 7) this.sweep(110 + i * 4, 60, t, 0.12, 'triangle', 0.5, m); break;
        case 'carousel': if (i % 6 === 2 && i < 13) this.tone(N(root + 27), t, 0.09, 'square', 0.05, m); if (bar === 3 && i === 8) this.sweep(300, 1300, t, six * 8, 'triangle', 0.13, m); break;
        case 'tomb': if (i === 0 && bar % 2 === 0) for (const [k, v] of [[1, 0.26], [2.76, 0.12], [5.4, 0.06]]) this.tone(N(root + 24) * k, t, 3, 'sine', v, m); if (i === 8 && bar % 2) this.noise(t, six * 10, 420, 0.34, m, 1300); break;
        case 'drill': if (i === 0 && bar % 4 === 0) this.sweep(170, 1500, t, six * 60, 'sawtooth', 0.05, m); if (bar % 2 && i % 8 < 4 && this.heat > 0.2) this.tone(i % 8 < 2 ? 988 : 740, t, six * 1.6, 'square', 0.04, m); break;
      }
      this.stepAt += six; this.stepN++;
    }
  }
  /** A reedy note through a low-pass filter that closes as it fades. */
  private growl(f: number, t: number, len: number, type: OscillatorType, vol: number, cut: number, attack = 0.008) {
    const c = this.ctx!, g = c.createGain(), q = c.createBiquadFilter(); q.type = 'lowpass'; q.Q.value = 3; q.frequency.setValueAtTime(cut * 1.8, t); q.frequency.exponentialRampToValueAtTime(cut * 0.6, t + len);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0008, t + Math.max(attack + 0.02, len)); q.connect(g); g.connect(this.music);
    for (const cents of [-7, 7]) { const o = c.createOscillator(); o.type = type; o.frequency.value = f; o.detune.value = cents; o.connect(q); o.start(t); o.stop(t + len + 0.03); }
  }
  private env(t: number, len: number, vol: number, out: AudioNode) {
    const g = this.ctx!.createGain();
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0008, t + len);
    g.connect(out); return g;
  }
  private tone(f: number, t: number, len: number, type: OscillatorType, vol: number, out: AudioNode) { this.sweep(f, f, t, len, type, vol, out); }
  private sweep(a: number, b: number, t: number, len: number, type: OscillatorType, vol: number, out: AudioNode) {
    const o = this.ctx!.createOscillator(); o.type = type;
    o.frequency.setValueAtTime(a, t); if (a !== b) o.frequency.exponentialRampToValueAtTime(b, t + len);
    o.connect(this.env(t, len, vol, out)); o.start(t); o.stop(t + len + 0.02);
  }
  private noise(t: number, len: number, freq: number, vol: number, out: AudioNode, to = freq) {
    const s = this.ctx!.createBufferSource(); s.buffer = this.noiseBuf;
    const f = this.ctx!.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 0.9;
    f.frequency.setValueAtTime(freq, t); if (to !== freq) f.frequency.exponentialRampToValueAtTime(to, t + len);
    s.connect(f); f.connect(this.env(t, len, vol, out)); s.start(t, Math.random() * 0.5, len + 0.02);
  }

  fx(name: string) {
    const c = this.ctx;
    if (!c || !this.sfxOn) return;
    const t = c.currentTime, o = this.sfx;
    const S = (a: number, b: number, len: number, type: OscillatorType = 'sine', vol = 0.4, d = 0) => this.sweep(a, b, t + d, len, type, vol, o);
    const Z = (len: number, f: number, vol = 0.4, to = f, d = 0) => this.noise(t + d, len, f, vol, o, to);
    switch (name) {
      case 'jump': S(260, 560, 0.15); break;
      case 'walljump': S(320, 700, 0.14); Z(0.06, 1400, 0.25); break;
      case 'splatjump': S(200, 900, 0.28); S(300, 1350, 0.25, 'triangle', 0.2, 0.03); break;
      case 'land': Z(0.07, 420, 0.3); break;
      case 'dash': Z(0.2, 900, 0.55, 3200); S(500, 240, 0.16, 'triangle', 0.2); break;
      case 'squish': S(260, 90, 0.12, 'sine', 0.5); S(120, 420, 0.2, 'sine', 0.4, 0.07); Z(0.08, 500, 0.3, 250); break;
      case 'spin': Z(0.22, 700, 0.5, 2600); S(300, 760, 0.12, 'triangle', 0.22); S(760, 340, 0.14, 'triangle', 0.18, 0.11); break;
      case 'splatstart': S(700, 420, 0.1, 'triangle', 0.25); break;
      case 'splat': S(170, 42, 0.26, 'sine', 0.9); Z(0.2, 700, 0.6, 200); break;
      case 'kill': S(420, 110, 0.18, 'square', 0.16); Z(0.14, 1100, 0.45, 300); break;
      case 'hurt': S(420, 130, 0.28, 'sawtooth', 0.25); break;
      case 'die': S(500, 70, 0.6, 'triangle', 0.5); break;
      case 'respawn': S(300, 800, 0.25, 'sine', 0.3); break;
      case 'clean': S(1500 + Math.random() * 900, 2600, 0.06, 'sine', 0.045); break;
      case 'mint': {
        this.mintRun = t - this.lastMint < 0.6 ? Math.min(this.mintRun + 1, 12) : 0; this.lastMint = t;
        const f = N(76 + [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28][this.mintRun]); S(f, f, 0.13, 'sine', 0.24); S(f * 2, f * 2, 0.08, 'sine', 0.1, 0.03); break;
      }
      case 'coin': [79, 83, 86, 91].forEach((n, i) => S(N(n), N(n), 0.32, 'triangle', 0.35, i * 0.075)); break;
      case 'heart': [67, 72, 76].forEach((n, i) => S(N(n), N(n), 0.2, 'sine', 0.4, i * 0.06)); break;
      case 'pop': S(500, 1300, 0.09, 'sine', 0.5); Z(0.04, 3000, 0.3); break;
      case 'bounce': S(180, 760, 0.24, 'triangle', 0.5); break;
      case 'grab': Z(0.05, 2600, 0.3); S(700, 900, 0.07); break;
      case 'crumble': Z(0.3, 500, 0.4, 250); break;
      case 'break': Z(0.35, 600, 0.8, 140); S(120, 50, 0.25, 'square', 0.25); break;
      case 'checkpoint': [72, 76, 79].forEach((n, i) => S(N(n), N(n), 0.3, 'triangle', 0.35, i * 0.09)); break;
      case 'fill': [60, 67, 72, 76, 84].forEach((n, i) => S(N(n), N(n), 0.45, 'triangle', 0.36, i * 0.08)); break;
      case 'gate': [72, 76, 79, 84, 88].forEach((n, i) => S(N(n), N(n), 0.5, 'sine', 0.35, 0.5 + i * 0.07)); break;
      case 'soda': Z(1.4, 300, 0.7, 2600); S(60, 130, 1.2, 'sawtooth', 0.25); break;
      case 'goal': [67, 72, 76, 79, 84, 79, 84, 88].forEach((n, i) => { S(N(n), N(n), 0.4, 'triangle', 0.4, i * 0.11); S(N(n - 12), N(n - 12), 0.4, 'sine', 0.3, i * 0.11); }); break;
      case 'glide': Z(0.45, 500, 0.3, 1500); S(420, 640, 0.3, 'sine', 0.14); break;
      case 'clang': S(900, 640, 0.16, 'square', 0.12); Z(0.06, 2400, 0.4); break;
      case 'spit': S(520, 260, 0.12, 'triangle', 0.3); break;
      case 'rev': S(90, 240, 0.6, 'sawtooth', 0.14); Z(0.5, 300, 0.25, 900); break;
      case 'roar': S(70, 190, 0.9, 'sawtooth', 0.4); S(105, 60, 1.1, 'square', 0.16, 0.2); Z(1, 260, 0.5, 700); break;
      case 'thud': S(130, 32, 0.4, 'sine', 1); Z(0.35, 380, 0.7, 120); break;
      case 'stun': S(240, 60, 0.3, 'square', 0.3); Z(0.3, 900, 0.7, 200); [0, 1, 2, 3].forEach(i => S(1100 + i % 2 * 260, 1200, 0.12, 'sine', 0.16, 0.25 + i * 0.13)); break;
      case 'bosshit': S(190, 40, 0.4, 'square', 0.35); Z(0.3, 700, 0.8, 160); S(300, 1300, 0.35, 'triangle', 0.3, 0.05); break;
      case 'bossdie': S(260, 30, 1.2, 'sawtooth', 0.4); Z(1.1, 900, 0.8, 90); [60, 67, 72, 76, 84].forEach((n, i) => S(N(n), N(n), 0.5, 'triangle', 0.36, 0.5 + i * 0.1)); break;
      case 'double': S(420, 900, 0.16); S(840, 1500, 0.1, 'sine', 0.12, 0.04); break;
      case 'shoot': S(620, 240, 0.12, 'triangle', 0.4); Z(0.07, 1500, 0.3); break;
      case 'blob': S(300, 90, 0.12, 'sine', 0.45); Z(0.08, 900, 0.35, 300); break;
      case 'bonk': S(520, 240, 0.12, 'triangle', 0.5); S(150, 70, 0.16, 'sine', 0.6); break;
      case 'chomp': S(150, 46, 0.2, 'sine', 0.55); Z(0.1, 700, 0.4, 200); break;
      case 'life': [72, 76, 79, 84, 88, 91].forEach((n, i) => S(N(n), N(n), 0.3, 'triangle', 0.4, i * 0.07)); break;
      case 'over': [64, 62, 60, 55, 52].forEach((n, i) => S(N(n), N(n), 0.5, 'triangle', 0.4, i * 0.2)); break;
      case 'stuck': S(300, 140, 0.16, 'triangle', 0.3); Z(0.08, 500, 0.25); break;
      case 'move': S(620, 720, 0.05, 'sine', 0.25); break;
      case 'select': S(520, 1040, 0.13, 'triangle', 0.4); break;
    }
  }
}
