// All sound is synthesised here: short effects plus a small step sequencer for music.
import { BossTune, THEMES } from './bossmusic';
import type { Tune as LevelTune } from './level';

export type Tune = LevelTune | `boss-${BossTune}`;

const N = (n: number) => 440 * 2 ** ((n - 69) / 12);
interface Song { bpm: number; chords: number[][]; lead: (number | null)[]; swing: number; }
// Lead entries are scale steps above the chord root, one per eighth note over four bars.
const _ = null;
const SONGS: Record<LevelTune | 'menu', Song> = {
  menu: { bpm: 104, swing: 0.16, chords: [[60, 64, 67], [57, 60, 64], [65, 69, 72], [67, 71, 74]],
    lead: [12, _, 7, _, 4, 7, _, _, 12, _, 7, _, 3, _, 7, _, 12, _, 16, _, 12, 7, _, _, 11, _, 7, _, 4, _, 2, _] },
  incisor: { bpm: 138, swing: 0.1, chords: [[62, 66, 69], [59, 62, 66], [67, 71, 74], [69, 73, 76]],
    lead: [12, _, 12, 7, _, 7, 4, _, 12, _, 15, 12, _, 7, 3, _, 12, 14, 16, _, 12, _, 7, _, 11, _, 7, 11, 12, _, 14, _] },
  rush: { bpm: 158, swing: 0, chords: [[57, 60, 64], [57, 60, 64], [53, 57, 60], [55, 59, 62]],
    lead: [12, 12, _, 12, 15, _, 12, _, 10, 10, _, 10, 7, _, 3, _, 12, 12, _, 12, 16, _, 14, _, 12, _, 11, _, 7, _, 11, _] },
  night: { bpm: 88, swing: 0.22, chords: [[57, 60, 64], [62, 65, 69], [53, 57, 60], [52, 56, 59]],
    lead: [_, _, 12, _, _, 7, _, _, _, _, 3, _, _, 7, _, _, _, _, 12, _, 11, _, 7, _, _, _, 4, _, _, _, 8, _] },
  canine: { bpm: 126, swing: 0, chords: [[57, 60, 64], [53, 57, 60], [55, 59, 62], [52, 56, 59]],
    lead: [12, _, _, 7, _, _, 3, _, 12, _, _, 7, _, 4, _, _, 12, _, _, 7, _, _, 11, _, 12, _, 8, _, 7, _, 4, _] },
  molar: { bpm: 96, swing: 0.2, chords: [[62, 65, 69], [58, 62, 65], [55, 58, 62], [57, 61, 64]],
    lead: [_, 7, _, 12, _, _, 3, _, _, 7, _, 12, _, 11, _, _, _, 7, _, 12, _, _, 15, _, _, 7, _, 4, _, _, _, _] },
};

export class Sound {
  private ctx: AudioContext | null = null;
  private sfx!: GainNode; private music!: GainNode; private band!: GainNode; private noiseBuf!: AudioBuffer;
  private song: Tune | 'menu' | null = null; private wanted: Tune | 'menu' | null = null;
  private stepAt = 0; private stepN = 0;
  musicOn = true; sfxOn = true;
  private lastMint = 0; private mintRun = 0;

  /** Browsers only allow sound after the first key, click or button. */
  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') void this.ctx.resume(); return; }
    const c = this.ctx = new AudioContext();
    const out = c.createDynamicsCompressor(); out.connect(c.destination);
    this.sfx = c.createGain(); this.sfx.connect(out);
    this.music = c.createGain(); this.music.connect(out); this.band = c.createGain(); this.band.gain.value = 0.72; this.band.connect(this.music);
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
  play(song: Tune | 'menu') {
    this.wanted = song;
    if (!this.ctx || this.song === song) return;
    this.song = song; this.stepN = 0; this.stepAt = this.ctx.currentTime + 0.08;
  }
  /** Queues notes slightly ahead of time. Call every frame. */
  update() {
    const c = this.ctx;
    if (!c || !this.song) return;
    if (this.stepAt < c.currentTime - 0.3) this.stepAt = c.currentTime + 0.05;
    if (this.song.startsWith('boss-')) { this.fight(this.song.slice(5) as BossTune); return; }
    const s = SONGS[this.song as LevelTune | 'menu'], eighth = 30 / s.bpm;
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

  /** How close the boss is to falling, from 0 to 1. Raises the tempo and brings in more of the band. */
  heat = 0;
  private fight(name: BossTune) {
    const c = this.ctx!, s = THEMES[name], o = this.band, hard = (r: string, i: number) => (r[i] === 'X' ? 1 : r[i] === 'x' ? 0.55 : 0);
    while (this.stepAt < c.currentTime + 0.12) {
      const len = 60 / s.bpm / s.beat / (1 + this.heat * 0.14), t = this.stepAt, i = this.stepN % s.bar, bar = Math.floor(this.stepN / s.bar), b = bar % 4, ch = s.chords[b], pass = Math.floor(bar / 4), full = pass > 0 || this.heat > 0;
      const bass = { r: 0, o: 12, f: 7, t: 6, s: 1 }[s.bass[i]]; if (bass !== undefined) { this.voice(N(ch[0] - 24 + bass), t, s.bassLen, s.bassTone, 0.5, s.bassCut * (1 + this.heat), o); this.tone(N(ch[0] - 24 + bass), t, s.bassLen * 1.2, 'sine', 0.42, o); }
      const k = hard(s.kick, i), n = hard(s.snare, i), h = hard(s.hat, i), m = hard(s.boom, i);
      if (k) { this.sweep(150, 40, t, 0.16, 'sine', 0.75 * k, o); this.noise(t, 0.02, 2600, 0.2 * k, o); }
      if (n && full) { this.noise(t, 0.16, 1500, 0.5 * n, o); this.sweep(220, 130, t, 0.1, 'triangle', 0.3 * n, o); }
      if (h && full) this.noise(t, 0.03, 8200, 0.1 * h * (1 + this.heat), o);
      if (m) { this.sweep(78, 30, t, 0.9, 'sine', 0.8 * m, o); this.noise(t, 0.5, 120, 0.7 * m, o, 60); }
      // The tune waits for the second pass, so the fight opens on drums and dread. The last hit brings an octave on top.
      const l = parseInt(s.lead[b][i], 36); if (full && l === l) { const f = N(ch[0] + l + s.leadUp); this.voice(f, t, s.leadLen, s.leadTone, 0.24, s.leadCut, o); if (s.leadTone !== 'sine') this.voice(f * 1.006, t, s.leadLen, s.leadTone, 0.16, s.leadCut, o); if (this.heat > 0.5) this.voice(f * 2, t, s.leadLen * 0.8, s.leadTone, 0.09, s.leadCut * 1.6, o); }
      const span = len * s.bar;
      if (s.pad === 'choir' && i === 0) for (const q of [0, ...ch.map(x => x - ch[0]), 12]) for (const d of [0.994, 1.007]) this.swell(N(ch[0] + q) * d, t, span * 1.1, 'sawtooth', 0.075, 760);
      if (s.pad === 'tremolo' && !(i % 2) && full) for (const q of ch) this.voice(N(q + 12), t, len * 1.7, 'sawtooth', 0.055 + (i / s.bar) * 0.05, 2200, o);
      if (s.pad === 'bells') { if (i === 0) { this.swell(N(ch[0] - 12), t, span, 'sawtooth', 0.2, 180); this.swell(N(ch[2]) * 1.004, t, span, 'triangle', 0.09, 1400); this.noise(t, span * 0.9, 500, 0.12, o, 1500); } if (i === 6 || i === 14) for (const q of [24, 25]) { const f = N(ch[0] + q); this.tone(f * 2, t, 1.3, 'sine', 0.06, o); this.tone(f * 5.4, t, 0.5, 'sine', 0.025, o); } }
      if (s.pad === 'organ' && (i === 4 || i === 8)) for (const q of ch) for (const d of [1, 1.012]) this.voice(N(q + 12) * d, t, 0.17, 'square', 0.06, 1300, o);
      if (name === 'king' && i === 0 && !(bar % 2)) for (const [r, v] of [[1, 0.2], [2.76, 0.1], [5.4, 0.05]]) this.tone(N(60) * r, t, 2.4, 'sine', v, o);   // a bell
      if (b === 3 && i === s.bar - 8) { this.noise(t, len * 8, 400, 0.3, o, 5200); this.sweep(N(ch[0] - 12), N(ch[0] + 6), t, len * 8, 'sawtooth', 0.07, o); }                       // a rush into the next round
      this.stepAt += len; this.stepN++;
    }
  }
  /** A note through a closing filter, so it has bite at the front and weight after. */
  private voice(f: number, t: number, len: number, type: OscillatorType, vol: number, cut: number, out: AudioNode) {
    const q = this.ctx!.createBiquadFilter(); q.type = 'lowpass'; q.Q.value = 3; q.frequency.setValueAtTime(cut * 2.2, t); q.frequency.exponentialRampToValueAtTime(Math.max(60, cut * 0.6), t + len); q.connect(out); this.tone(f, t, len, type, vol, q);
  }
  /** A held note that rises and fades. */
  private swell(f: number, t: number, len: number, type: OscillatorType, vol: number, cut: number) {
    const c = this.ctx!, o = c.createOscillator(), g = c.createGain(), q = c.createBiquadFilter(); o.type = type; o.frequency.value = f; q.type = 'lowpass'; q.frequency.value = cut; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + len * 0.35); g.gain.linearRampToValueAtTime(0.0001, t + len); o.connect(q); q.connect(g); g.connect(this.band); o.start(t); o.stop(t + len + 0.05);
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
      case 'doublejump': S(380, 820, 0.16); S(760, 1300, 0.12, 'triangle', 0.18, 0.04); break;
      case 'glide': Z(0.3, 500, 0.35, 1100); break;
      case 'shoot': S(620, 240, 0.12, 'triangle', 0.4); Z(0.07, 1500, 0.3); break;
      case 'blobhit': S(240, 110, 0.09, 'sine', 0.4); Z(0.06, 900, 0.3); break;
      case 'ping': S(1500, 1100, 0.09, 'square', 0.1); break;
      case 'crown': [67, 71, 74, 79, 83, 86, 91, 95].forEach((n, i) => { S(N(n), N(n), 0.5, 'triangle', 0.36, i * 0.06); S(N(n + 12), N(n + 12), 0.3, 'sine', 0.16, i * 0.06 + 0.02); }); break;
      case 'melt': Z(0.35, 900, 0.5, 260); S(520, 120, 0.3, 'sine', 0.45); S(700, 200, 0.22, 'sine', 0.3, 0.07); break;
      case 'life': [72, 76, 79, 84, 88, 91].forEach((n, i) => S(N(n), N(n), 0.3, 'triangle', 0.4, i * 0.07)); break;
      case 'over': [64, 62, 60, 55, 52].forEach((n, i) => S(N(n), N(n), 0.5, 'triangle', 0.4, i * 0.2)); break;
      case 'stuck': S(300, 140, 0.16, 'triangle', 0.3); Z(0.08, 500, 0.25); break;
      case 'roar': S(110, 48, 0.9, 'sawtooth', 0.5); Z(0.8, 260, 0.6, 120); S(165, 70, 0.7, 'square', 0.14, 0.08); break;
      case 'soda': Z(1.4, 300, 0.7, 2600); S(60, 130, 1.2, 'sawtooth', 0.25); break;
      case 'goal': [67, 72, 76, 79, 84, 79, 84, 88].forEach((n, i) => { S(N(n), N(n), 0.4, 'triangle', 0.4, i * 0.11); S(N(n - 12), N(n - 12), 0.4, 'sine', 0.3, i * 0.11); }); break;
      case 'move': S(620, 720, 0.05, 'sine', 0.25); break;
      case 'select': S(520, 1040, 0.13, 'triangle', 0.4); break;
    }
  }
}
