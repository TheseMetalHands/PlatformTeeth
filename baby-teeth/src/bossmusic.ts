// A theme for each boss. Every bar is a row of steps; the fight adds layers and speed as the boss is worn down.
export type BossTune = 'bull' | 'chill' | 'gobbler' | 'queen' | 'king';
export interface Theme {
  bpm: number; /** Steps in a bar and in a beat. */ bar: number; beat: number;
  /** Chords, one per bar, lowest note first. */ chords: number[][];
  /** Letters: r root, o octave up, f fifth, t tritone, s semitone up. */ bass: string; bassTone: OscillatorType; bassCut: number; bassLen: number;
  /** x is a hit, X a hard one. */ kick: string; snare: string; hat: string; /** A low drum with a long tail. */ boom: string;
  /** Steps above the chord root, one row per bar. A dot rests, a letter is ten and up. */ lead: string[]; leadTone: OscillatorType; leadCut: number; leadLen: number; leadUp: number;
  /** What hangs over it all: a held choir, trembling strings, icy bells or a wheezing fairground organ. */ pad: 'choir' | 'tremolo' | 'bells' | 'organ';
}
export const THEMES: Record<BossTune, Theme> = {
  // A bullfight gone wrong: galloping bass, stamping feet and flattened-second brass.
  bull: { bpm: 138, bar: 16, beat: 4, chords: [[50, 53, 57], [51, 55, 58], [50, 53, 57], [49, 52, 55]], bass: 'r.rrr.rrr.rrr.fs', bassTone: 'sawtooth', bassCut: 520, bassLen: 0.12,
    kick: 'X..xX..xX..xX.xx', snare: '....X.......X.xx', hat: 'x.xxx.xxx.xxx.xx', boom: 'X...............',
    lead: ['c...dc.a8...7...', 'c..cd.c.a.8.7.8.', 'c...dc.af...d.c.', '6.7.9.7.6.4.3.0.'], leadTone: 'sawtooth', leadCut: 1900, leadLen: 0.24, leadUp: 0, pad: 'tremolo' },
  // Something huge overhead in the cold: slow, low and hollow, with glass bells a semitone apart.
  chill: { bpm: 96, bar: 16, beat: 4, chords: [[47, 50, 54], [48, 52, 55], [47, 50, 54], [46, 49, 52]], bass: 'r.......r..r..s.', bassTone: 'sawtooth', bassCut: 240, bassLen: 0.7,
    kick: 'X.......x.X.....', snare: '........X.......', hat: '..x...x...x...x.', boom: 'X.........x.....',
    lead: ['c.f.i.f.c.f.d.c.', 'c.g.j.g.c.g.i.g.', 'i.f.c.d.c.7.6.7.', 'c.f.i.l.i.f.d.c.'], leadTone: 'sine', leadCut: 9000, leadLen: 0.9, leadUp: 12, pad: 'bells' },
  // A hungry fairground: a lurching waltz on an organ that is slightly out of tune.
  gobbler: { bpm: 172, bar: 12, beat: 4, chords: [[48, 51, 55], [48, 51, 54], [53, 56, 60], [47, 50, 53]], bass: 'r.......f...', bassTone: 'triangle', bassCut: 900, bassLen: 0.26,
    kick: 'X...........', snare: '....x...x...', hat: '..x...x...x.', boom: 'X...........',
    lead: ['c...b.c.f...', 'e.d.c.b.a.6.', 'c.d.c.8.7...', 'i.h.g.f.e.d.'], leadTone: 'square', leadCut: 1500, leadLen: 0.2, leadUp: 12, pad: 'organ' },
  // Royal fury: racing harpsichord figures over a minor key with a raised seventh.
  queen: { bpm: 152, bar: 16, beat: 4, chords: [[52, 55, 59], [48, 52, 55], [45, 48, 52], [47, 51, 54]], bass: 'r...r.o.r...r.of', bassTone: 'sawtooth', bassCut: 700, bassLen: 0.16,
    kick: 'X...x...X...x.x.', snare: '....X.......X...', hat: 'xxx.xxx.xxx.xxxx', boom: 'X...............',
    lead: ['cf7cf7cfjfcf7c37', 'cg7cg7cgjgcg7c47', 'cf7cf7cfjfcf7c37', 'cg7cg7cgmjgcb7b4'], leadTone: 'sawtooth', leadCut: 3400, leadLen: 0.13, leadUp: 12, pad: 'tremolo' },
  // The end of everything: a tolling choir, a bass that sinks a semitone at a time and war drums.
  king: { bpm: 120, bar: 16, beat: 4, chords: [[48, 51, 55], [47, 51, 54], [46, 50, 53], [45, 48, 51]], bass: 'rrr.rrr.rrr.rtrs', bassTone: 'sawtooth', bassCut: 380, bassLen: 0.15,
    kick: 'X.xX..x.X.xX..xx', snare: '....X.......X..x', hat: 'x.x.x.x.x.x.x.x.', boom: 'X.....x...X.....',
    lead: ['c.......f...e...', 'd.......c.......', 'g.......j...i...', 'f...6...c...6...'], leadTone: 'sawtooth', leadCut: 1300, leadLen: 0.95, leadUp: 0, pad: 'choir' },
};
