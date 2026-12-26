export interface Best { time: number; coins: boolean[]; polish: number; stars: number; }
interface Save { levels: Record<string, Best>; music: boolean; sfx: boolean; }
const KEY = 'squirt-baby-teeth';
export const save: Save = { levels: {}, music: true, sfx: true };
try { Object.assign(save, JSON.parse(localStorage.getItem(KEY) ?? '{}')); } catch { /* storage blocked: play without saving */ }
export function store() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* as above */ } }
