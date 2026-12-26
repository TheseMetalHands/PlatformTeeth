// Progress, kept in the browser between sessions. It is written after every change, so there is nothing to press.
import type { Keys } from './keys';
import { LEARNED } from './moves';
import { ALL_MOVES, DOUBLE, GLIDE, SHOOT, WAVE } from './sim';

export interface Best { time: number; coins: boolean[]; polish: number; stars: number; }
interface Save {
  levels: Record<string, Best>; music: boolean; sfx: boolean; /** Picture quality picked by hand, 0 to 2. */ gfx?: number; /** The player's own keys, if they changed any. */ keys?: Keys; /** Levels whose gold crown has been found. */ crowns: string[];
  lives: number; /** Mints towards the next extra life. */ mints: number;
  /** Levels whose hidden extra life has been taken. */ found: string[];
  /** Moves already explained, as bits. */ told: number; /** Moves the player has pulled off at least once. */ tried: number;
}
export const LIVES = 5, MINTS_PER_LIFE = 100, /** Gold crowns hidden in the mouth: one on every tooth before the last move is learned. */ CROWNS = 14;
const KEY = 'squirt-baby-teeth', fresh = () => ({ levels: {}, lives: LIVES, mints: 0, found: [] as string[], crowns: [] as string[], told: 0, tried: 0 });
export const save: Save = { ...fresh(), music: true, sfx: true };
try {
  const old = JSON.parse(localStorage.getItem(KEY) ?? '{}'); Object.assign(save, old);
  // Saves from before the lessons: show the double jump once more, and don't re-teach a paste shot already met.
  if (old.levels && old.tried === undefined) { save.tried = save.told & SHOOT; save.told &= ~DOUBLE; }
} catch { /* storage blocked: play without saving */ }
export function store() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* as above */ } }
/** Back to the first tooth, keeping the settings. */
export function restart() { Object.assign(save, fresh()); store(); }

/** Moves learned by finishing a level, by its place in the order. */
export const UNLOCKS: { after: number; bit: number; name: string; how: string; ev: string }[] = [
  { after: LEARNED[0][0], bit: DOUBLE, name: 'Double jump', how: 'Press {jump} again in the air for a second jump.', ev: 'doublejump' },
  { after: LEARNED[1][0], bit: SHOOT, name: 'Paste shot', how: '{shoot} fires a blob of paste. It pops plaque and cleans where it lands.', ev: 'shoot' },
  { after: LEARNED[2][0], bit: GLIDE, name: 'Cape glide', how: 'After a double jump, press {jump} again and hold it to glide.', ev: 'glide' },
  { after: LEARNED[3][0], bit: WAVE, name: 'Mega splat', how: '{splat} in the air now cleans and squashes much further.', ev: 'splat' },
];
/** A move that has been earned but not explained yet. */
export const untold = (ids: string[]) => UNLOCKS.find(u => movesFor(ids) & u.bit & ~save.told) ?? null;
/** The moves earned so far, given the level ids in order. */
export const movesFor = (ids: string[]) => UNLOCKS.reduce((m, u) => (save.levels[ids[u.after]] ? m | u.bit : m), 0) & ALL_MOVES;
