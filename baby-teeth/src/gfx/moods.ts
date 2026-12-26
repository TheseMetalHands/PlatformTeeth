// Colour and light for each level, so neighbouring teeth don't all look alike.
import type { Level, Mood } from '../level';

interface Palette {
  /** Enamel at the surface, deeper in, and at the core. */
  enamel: string; warm: string; deep: string;
  sun: number; sky: number; ground: number; rim: number; haze: number; power: number;
  /** The blurred mouth behind: key light, sky, ground, inner glow, key strength. */
  mouth: [number, number, number, number, number];
}
const MOODS: Record<Mood, Palette> = {
  peach: { enamel: '#e2e2e0', warm: '#e0c594', deep: '#c98a62', sun: 0xfff0dc, sky: 0xffd9d0, ground: 0x9a3a4c, rim: 0xff9fb0, haze: 0xe8a3a0, power: 2.0, mouth: [0xfff0e0, 0xffd6cc, 0x8c2840, 0xff6a62, 2.0] },
  violet: { enamel: '#d8d6ea', warm: '#c3aed4', deep: '#8f62a0', sun: 0xffe2f0, sky: 0xc9b2ff, ground: 0x5a2a72, rim: 0xb98cff, haze: 0x8468b8, power: 1.75, mouth: [0xd8c4ff, 0xb79cf0, 0x3a1450, 0xc04cff, 1.4] },
  amber: { enamel: '#e4dfd2', warm: '#dcb57c', deep: '#9c553c', sun: 0xffecd2, sky: 0xffd9c4, ground: 0x8a3a44, rim: 0xffa890, haze: 0xe0a184, power: 2.0, mouth: [0xffe7cf, 0xffc9b0, 0x702038, 0xff7a48, 1.8] },
  mint: { enamel: '#dfeae6', warm: '#b4d8c4', deep: '#5f9a90', sun: 0xf2fff0, sky: 0xbff5e6, ground: 0x2f6a6c, rim: 0x7ff0d8, haze: 0x7fc4b8, power: 1.95, mouth: [0xe4fff4, 0xa6ecdc, 0x1f4a52, 0x3fd8c0, 1.7] },
  candy: { enamel: '#eee0e8', warm: '#f0b4cc', deep: '#c0608c', sun: 0xfff0f4, sky: 0xffc4e4, ground: 0x96306e, rim: 0xff8fd0, haze: 0xf09ac0, power: 1.95, mouth: [0xffe6f2, 0xffb4dc, 0x7a1a5a, 0xff5ab0, 1.9] },
  night: { enamel: '#c4cae6', warm: '#8f98c8', deep: '#474a86', sun: 0xa8b8ff, sky: 0x7c88e0, ground: 0x1c1440, rim: 0x6f8cff, haze: 0x2c2560, power: 1.7, mouth: [0x7484e0, 0x4c50a8, 0x140a2c, 0x5a3cc8, 0.55] },
  frost: { enamel: '#e2eaf2', warm: '#b8d2ea', deep: '#6a96c6', sun: 0xf0f8ff, sky: 0xc4e4ff, ground: 0x3c5a92, rim: 0x90d0ff, haze: 0x94bce4, power: 2.0, mouth: [0xe6f2ff, 0xb0d6ff, 0x2a3c70, 0x5aa8ff, 1.8] },
  ember: { enamel: '#e8dccb', warm: '#e39a62', deep: '#a03c2c', sun: 0xffd9a8, sky: 0xffa880, ground: 0x6e1c22, rim: 0xff7a3c, haze: 0xd8704c, power: 1.9, mouth: [0xffc48c, 0xff9a70, 0x5a101c, 0xff5020, 1.7] },
};
export const moodOf = (L: Level) => MOODS[L.mood ?? ({ incisor: 'peach', canine: 'violet', molar: 'amber' } as const)[L.theme]];
