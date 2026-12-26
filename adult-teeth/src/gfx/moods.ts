// Colour and light for each kind of level, so neighbouring teeth don't all look alike.
import type { Look } from '../level';

export interface Mood {
  /** Enamel, the dentine under it, and its deepest part. */ enamel: string; warm: string; deep: string;
  /** Glow of the living pulp inside. */ pulp: string;
  sun: number; sky: number; ground: number; rim: number; power: number; /** Where the sun comes from. */ from: [number, number, number];
  /** Haze level with the eye, and below it. */ haze: number; low: number; /** How quickly it closes in. */ thick: number;
  /** Light-shaft strength, then the film grade in shadows and in highlights. */ shaft: number; shade: string; light: string;
  /** The blurred mouth behind: key light, sky, ground, inner glow, key strength. */ mouth: [number, number, number, number, number];
}
export const MOODS: Record<Look, Mood> = {
  incisor: { enamel: '#dcdcda', warm: '#dcb98c', deep: '#a9553a', pulp: '#ff4a3a', sun: 0xfff0dc, sky: 0xffd9d0, ground: 0x9a3a4c, rim: 0xff9fb0, power: 2.16, from: [-10, 17, 13], haze: 0xa05f61, low: 0x5a1a2c, thick: 0.0053, shaft: 1, shade: '#d8d0f0', light: '#fff6ea', mouth: [0xfff0e0, 0xffd6cc, 0x8c2840, 0xff6a62, 1.4] },
  canine: { enamel: '#d8d6ea', warm: '#c0a4d0', deep: '#6a4478', pulp: '#a04ae0', sun: 0xffe2f0, sky: 0xc9b2ff, ground: 0x5a2a72, rim: 0xb98cff, power: 2.08, from: [11, 18, 13], haze: 0x654e90, low: 0x2c1248, thick: 0.0056, shaft: 0.9, shade: '#c0c8ff', light: '#fff0fa', mouth: [0xd8c4ff, 0xb79cf0, 0x3a1450, 0xc04cff, 1.0] },
  premolar: { enamel: '#e0dacb', warm: '#dba765', deep: '#96482c', pulp: '#ff6a20', sun: 0xffe0b0, sky: 0xffcf9c, ground: 0x702a30, rim: 0xffa060, power: 2.16, from: [-15, 15, 9], haze: 0x996140, low: 0x55201c, thick: 0.0053, shaft: 1, shade: '#e4c8e0', light: '#fff2dc', mouth: [0xffe0b8, 0xffc48a, 0x5c2a30, 0xffa040, 1.25] },
  molar: { enamel: '#dcd8cc', warm: '#d4a272', deep: '#8c4430', pulp: '#ff4a20', sun: 0xffecd2, sky: 0xffd9c4, ground: 0x8a3a44, rim: 0xffa890, power: 2.08, from: [11, 18, 11], haze: 0x935954, low: 0x4c1822, thick: 0.0053, shaft: 0.9, shade: '#e0c8e8', light: '#fff4e0', mouth: [0xffe7cf, 0xffc9b0, 0x702038, 0xff7a48, 1.25] },
  mint: { enamel: '#dcebe7', warm: '#a4d2c2', deep: '#3f8a82', pulp: '#20e0c0', sun: 0xf0fff4, sky: 0xbff5e6, ground: 0x2f6a6c, rim: 0x7ff0d8, power: 2.08, from: [-11, 18, 12], haze: 0x539088, low: 0x12403f, thick: 0.0053, shaft: 1, shade: '#b8dcf0', light: '#f8fff4', mouth: [0xe4fff6, 0xa8f0e0, 0x1c5a5c, 0x4cf0d8, 1.2] },
  storm: { enamel: '#cbd3de', warm: '#9fb0c8', deep: '#4c5a80', pulp: '#4a9cff', sun: 0xd8ecff, sky: 0xa8c4e8, ground: 0x34405e, rim: 0x86c0ff, power: 1.68, from: [14, 15, 9], haze: 0x496280, low: 0x18233c, thick: 0.0074, shaft: 0.7, shade: '#b0c4ff', light: '#f0f6ff', mouth: [0xc4dcff, 0x8fb0e0, 0x24304e, 0x5aa0ff, 0.9] },
  night: { enamel: '#c4cae6', warm: '#8a7cc0', deep: '#3a3070', pulp: '#5a62e0', sun: 0xa0b0ff, sky: 0x5c68d0, ground: 0x160e34, rim: 0x8f8cff, power: 1.08, from: [-9, 19, -9], haze: 0x18143c, low: 0x08051a, thick: 0.0081, shaft: 1.1, shade: '#a8b8ff', light: '#e8f0ff', mouth: [0x8f9cff, 0x5a50b0, 0x120a2c, 0x8040ff, 0.6] },
  gold: { enamel: '#e8b23c', warm: '#c8801c', deep: '#7a3c0c', pulp: '#ffa020', sun: 0xfff0c0, sky: 0xffe6a0, ground: 0x7a4418, rim: 0xffd060, power: 2., from: [-13, 16, 12], haze: 0x8c6329, low: 0x46230a, thick: 0.0053, shaft: 1.1, shade: '#ecd0c8', light: '#fff4d0', mouth: [0xffedb0, 0xffd880, 0x6a3810, 0xffb030, 1.4] },
};
