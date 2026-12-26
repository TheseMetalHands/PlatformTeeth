// Progress, kept in the browser between sessions. It is written after every change, so there is nothing to press.
import { Keys, repair } from './keys';
import { CAPE, DASH2, DOUBLE, SHOOT, WAVE } from './sim';

export interface Best { time: number; coins: boolean[]; polish: number; stars: number; }
interface Save {
  levels: Record<string, Best>; music: boolean; sfx: boolean; /** Camera follows along by itself. */ guide: boolean; invert: boolean;
  lives: number; /** Mints towards the next extra life. */ mints: number;
  /** Levels whose hidden extra life has been taken. */ found: string[];
  /** Moves already explained, as bits. */ told: number; /** Moves the player has used, as bits. */ tried: number;
  /** Levels whose golden crown has been taken. */ crowns: string[];
  /** Moves earned under an older order of lessons, as bits, so an update never takes one away. */ kept: number; /** Which order of lessons this save knows. */ v: number;
  keys: Keys; /** Graphics quality picked by the player; null lets the game choose. */ gfx: number | null;
}
export const LIVES = 5, MINTS_PER_LIFE = 100;
const KEY = 'squirt-big-teeth', fresh = () => ({ levels: {}, lives: LIVES, mints: 0, found: [] as string[], told: 0, tried: 0, crowns: [] as string[], kept: 0, v: 2 });
export const save: Save = { ...fresh(), music: true, sfx: true, guide: true, invert: false, keys: repair(), gfx: null };
try { const old = JSON.parse(localStorage.getItem(KEY) ?? 'null'); if (old) { Object.assign(save, old, { v: old.v ?? 1 }); save.keys = repair(old.keys); } } catch { /* storage blocked: play without saving */ }
export function store() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* as above */ } }
/** Brings a save from before the glide had to be earned up to date. */
export function upgrade(ids: string[]) { if (save.v >= 2) return; for (const [after, bit] of [[3, DOUBLE], [7, SHOOT], [15, WAVE], [23, DASH2]]) if (save.levels[ids[after]]) save.kept |= bit; save.v = 2; store(); }
/** Back to the first tooth, keeping only the sound, camera, key and graphics settings. */
export function restart() { Object.assign(save, fresh()); store(); }

/** Moves learned by finishing a level, by its place in the order. */
export const UNLOCKS: { after: number; bit: number; name: string; how: string; /** Its moving picture on the lesson card. */ demo: string; /** The nudge shown in play until it has been used. */ try: string }[] = [
  { after: 3, bit: DOUBLE, name: 'Double jump', demo: 'doublejump', how: 'Press {jump} again in the air for a second jump. The next ledges are too high without it!', try: 'Try your double jump: {jump}, then {jump} again in the air' },
  { after: 7, bit: CAPE, name: 'Cape glide', demo: 'glide', how: 'After a double jump, press {jump} once more and hold it to glide a long way.', try: 'Try your cape: {jump}, {jump}, then hold {jump} to glide' },
  { after: 11, bit: SHOOT, name: 'Paste shot', demo: 'shoot', how: '{shoot} fires a blob of paste. It pops plaque and melts bubblegum doors.', try: 'Try your paste shot: {shoot} to fire' },
  { after: 15, bit: WAVE, name: 'Mega splat', demo: 'splat', how: '{splat} in the air now cleans much further, and shatters cracked rock.', try: 'Try your mega splat: {jump}, then {splat} in the air' },
  { after: 23, bit: DASH2, name: 'Double dash', demo: 'dash2', how: 'Press {dash} twice in the air to dash two times and cross the widest gaps.', try: 'Try your double dash: {jump}, then {dash} {dash} in the air' },
];
/** The moves earned so far, given the level ids in order. */
export const movesFor = (ids: string[]) => UNLOCKS.reduce((m, u) => (save.levels[ids[u.after]] ? m | u.bit : m), save.kept);
/** What a move is called, from its bit. */
export const moveName = (bit: number) => UNLOCKS.find(u => u.bit === bit)!.name.toLowerCase();
/** A move that has been earned but not explained yet. */
export const untold = (ids: string[]) => UNLOCKS.find(u => movesFor(ids) & u.bit & ~save.told) ?? null;
