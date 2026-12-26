// Progress, kept in the browser between sessions. It is written after every change, so there is nothing to press.
import { DASH2, DOUBLE, SHOOT, WAVE } from './sim';

export interface Best { time: number; coins: boolean[]; polish: number; stars: number; }
interface Save {
  levels: Record<string, Best>; music: boolean; sfx: boolean; /** Camera follows along by itself. */ guide: boolean; invert: boolean;
  lives: number; /** Mints towards the next extra life. */ mints: number;
  /** Levels whose hidden extra life has been taken. */ found: string[];
  /** Moves already explained, as bits. */ told: number; /** Moves the player has used, as bits. */ tried: number;
}
export const LIVES = 5, MINTS_PER_LIFE = 100;
const KEY = 'squirt-big-teeth', fresh = () => ({ levels: {}, lives: LIVES, mints: 0, found: [] as string[], told: 0, tried: 0 });
export const save: Save = { ...fresh(), music: true, sfx: true, guide: true, invert: false };
try { Object.assign(save, JSON.parse(localStorage.getItem(KEY) ?? '{}')); } catch { /* storage blocked: play without saving */ }
export function store() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* as above */ } }
/** Back to the first tooth, keeping only the sound and camera settings. */
export function restart() { Object.assign(save, fresh()); store(); }

/** Moves learned by finishing a level, by its place in the order. */
export const UNLOCKS: { after: number; bit: number; name: string; how: string; /** The nudge shown in play until it has been used. */ try: string }[] = [
  { after: 3, bit: DOUBLE, name: 'Double jump', how: 'Press {jump} in the air for a second jump, then again to glide.', try: 'Try your double jump: {jump}, then {jump} again in the air' },
  { after: 7, bit: SHOOT, name: 'Paste shot', how: '{shoot} fires a blob of paste. It pops plaque and cleans where it lands.', try: 'Try your paste shot: {shoot} to fire' },
  { after: 15, bit: WAVE, name: 'Mega splat', how: '{splat} in the air now cleans and squashes much further.', try: 'Try your mega splat: {jump}, then {splat} in the air' },
  { after: 23, bit: DASH2, name: 'Double dash', how: 'Press {dash} twice in the air to dash two times.', try: 'Try your double dash: {jump}, then {dash} {dash} in the air' },
];
/** The moves earned so far, given the level ids in order. */
export const movesFor = (ids: string[]) => UNLOCKS.reduce((m, u) => (save.levels[ids[u.after]] ? m | u.bit : m), 0);
/** A move that has been earned but not explained yet. */
export const untold = (ids: string[]) => UNLOCKS.find(u => movesFor(ids) & u.bit & ~save.told) ?? null;
