export interface Best { time: number; coins: boolean[]; polish: number; stars: number; }
interface Save { levels: Record<string, Best>; music: boolean; sfx: boolean; /** Camera follows along by itself. */ guide: boolean; invert: boolean; }
const KEY = 'squirt-big-teeth';
export const save: Save = { levels: {}, music: true, sfx: true, guide: true, invert: false };
try { Object.assign(save, JSON.parse(localStorage.getItem(KEY) ?? '{}')); } catch { /* storage blocked: play without saving */ }
export function store() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* as above */ } }
