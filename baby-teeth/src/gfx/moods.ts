// Colour and light for each level, so neighbouring teeth don't all look alike.
import type { Level, Mood } from '../level';

export interface Palette {
  /** Enamel at the surface, deeper in, and at the core. */
  enamel: string; warm: string; deep: string;
  sun: number; sky: number; ground: number; rim: number; haze: number; power: number;
  /** The blurred mouth behind: key light, sky, ground, inner glow, key strength. */
  mouth: [number, number, number, number, number];
  /** Glow of the living pulp deep inside, light-shaft strength, and the film grade in shadows and highlights. */
  pulp: string; shaft: number; shade: string; light: string;
}
const MOODS: Record<Mood, Palette> = {
  peach: { enamel: '#e2e2e0', warm: '#e4c9a6', deep: '#b9684c', sun: 0xfff0dc, sky: 0xffd9d0, ground: 0x9a3a4c, rim: 0xff9fb0, haze: 0xe8a3a0, power: 2.0, mouth: [0xfff0e0, 0xffd6cc, 0x8c2840, 0xff6a62, 2.0], pulp: '#ff5a4a', shaft: 1.0, shade: '#d8d0f0', light: '#fff6ea' },
  violet: { enamel: '#d8d6ea', warm: '#c3aed4', deep: '#8f62a0', sun: 0xffe2f0, sky: 0xc9b2ff, ground: 0x5a2a72, rim: 0xb98cff, haze: 0x8468b8, power: 1.75, mouth: [0xd8c4ff, 0xb79cf0, 0x3a1450, 0xc04cff, 1.4], pulp: '#b04cff', shaft: 0.9, shade: '#c0c8ff', light: '#fff0fa' },
  amber: { enamel: '#e4dfd2', warm: '#dcb57c', deep: '#9c553c', sun: 0xffecd2, sky: 0xffd9c4, ground: 0x8a3a44, rim: 0xffa890, haze: 0xe0a184, power: 2.0, mouth: [0xffe7cf, 0xffc9b0, 0x702038, 0xff7a48, 1.8], pulp: '#ff7a2a', shaft: 0.8, shade: '#e0c8e8', light: '#fff4e0' },
  mint: { enamel: '#dfeae6', warm: '#b4d8c4', deep: '#5f9a90', sun: 0xf2fff0, sky: 0xbff5e6, ground: 0x2f6a6c, rim: 0x7ff0d8, haze: 0x7fc4b8, power: 1.95, mouth: [0xe4fff4, 0xa6ecdc, 0x1f4a52, 0x3fd8c0, 1.7], pulp: '#20e0c0', shaft: 1.0, shade: '#b8dcf0', light: '#f8fff4' },
  candy: { enamel: '#eee0e8', warm: '#f0b4cc', deep: '#c0608c', sun: 0xfff0f4, sky: 0xffc4e4, ground: 0x96306e, rim: 0xff8fd0, haze: 0xf09ac0, power: 1.95, mouth: [0xffe6f2, 0xffb4dc, 0x7a1a5a, 0xff5ab0, 1.9], pulp: '#ff3a9c', shaft: 1.0, shade: '#dcc8f4', light: '#fff2f8' },
  night: { enamel: '#c4cae6', warm: '#8f98c8', deep: '#474a86', sun: 0xa8b8ff, sky: 0x7c88e0, ground: 0x1c1440, rim: 0x6f8cff, haze: 0x2c2560, power: 1.7, mouth: [0x7484e0, 0x4c50a8, 0x140a2c, 0x5a3cc8, 0.55], pulp: '#5a6cff', shaft: 0.9, shade: '#a8b8ff', light: '#e8f0ff' },
  frost: { enamel: '#e2eaf2', warm: '#b8d2ea', deep: '#6a96c6', sun: 0xf0f8ff, sky: 0xc4e4ff, ground: 0x3c5a92, rim: 0x90d0ff, haze: 0x94bce4, power: 2.0, mouth: [0xe6f2ff, 0xb0d6ff, 0x2a3c70, 0x5aa8ff, 1.8], pulp: '#3aa8ff', shaft: 1.0, shade: '#b8d0ff', light: '#f6fbff' },
  ember: { enamel: '#e8dccb', warm: '#e39a62', deep: '#a03c2c', sun: 0xffd9a8, sky: 0xffa880, ground: 0x6e1c22, rim: 0xff7a3c, haze: 0xd8704c, power: 1.9, mouth: [0xffc48c, 0xff9a70, 0x5a101c, 0xff5020, 1.7], pulp: '#ff4a10', shaft: 0.9, shade: '#e8c0d0', light: '#fff0d8' },
};
export const moodOf = (L: Level) => MOODS[L.mood ?? ({ incisor: 'peach', canine: 'violet', molar: 'amber' } as const)[L.theme]];
