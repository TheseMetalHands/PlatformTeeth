// Which keyboard keys do what. The player can change them, and the choice is kept with the save.
export type Bound = 'left' | 'right' | 'up' | 'down' | 'jump' | 'spin' | 'dash' | 'splat' | 'shoot' | 'turnL' | 'turnR' | 'centre';
/** Every action on the controls screen, with its name and what the PS5 pad uses for it. */
export const BOUND: { id: Bound; name: string; pad: string }[] = [
  { id: 'up', name: 'Run away from you', pad: 'move' }, { id: 'down', name: 'Run towards you', pad: 'move' }, { id: 'left', name: 'Run left', pad: 'move' }, { id: 'right', name: 'Run right', pad: 'move' },
  { id: 'jump', name: 'Jump and glide', pad: 'jump' }, { id: 'spin', name: 'Spin attack', pad: 'spin' }, { id: 'dash', name: 'Dash', pad: 'dash' }, { id: 'splat', name: 'Splat', pad: 'splat' }, { id: 'shoot', name: 'Paste shot', pad: 'shoot' },
  { id: 'turnL', name: 'Turn view left', pad: 'turn' }, { id: 'turnR', name: 'Turn view right', pad: 'turn' }, { id: 'centre', name: 'View behind Squirt', pad: 'centre' },
];
export const SLOTS = 3;
export type Keys = Record<Bound, (string | null)[]>;
export const defaults = (): Keys => ({
  up: ['ArrowUp', 'KeyW', null], down: ['ArrowDown', 'KeyS', null], left: ['ArrowLeft', 'KeyA', null], right: ['ArrowRight', 'KeyD', null],
  jump: ['Space', 'KeyZ', 'KeyK'], spin: ['KeyF', 'KeyH', null], dash: ['ShiftLeft', 'KeyX', 'KeyJ'], splat: ['KeyC', 'KeyL', null], shoot: ['KeyV', 'KeyG', null],
  turnL: ['KeyQ', null, null], turnR: ['KeyE', null, null], centre: ['KeyR', null, null],
});
/** Left and right Shift count as one key. */
export const norm = (code: string) => (code === 'ShiftRight' ? 'ShiftLeft' : code);
/** Keys the browser or the menus need, so they can't be given to a move. */
export const reserved = (code: string) => !code || /^(Escape|Enter|NumpadEnter|Tab|CapsLock|Meta|Control|Alt|OS|ContextMenu|F\d+$)/.test(code);
const NAMES: Record<string, string> = {
  ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓', ShiftLeft: 'Shift', Minus: '-', Equal: '=', BracketLeft: '[', BracketRight: ']', Semicolon: ';', Quote: "'", Comma: ',', Period: '.', Slash: '/', Backslash: '\\', Backquote: '`', IntlBackslash: '\\', Backspace: 'Bksp', Delete: 'Del', Insert: 'Ins', PageUp: 'PgUp', PageDown: 'PgDn',
};
export const keyName = (code: string) => NAMES[code] ?? code.replace(/^Key|^Digit/, '').replace(/^Numpad/, 'Num ');
/** Gives `code` to one slot. If another action had it, that action takes the old key in exchange. */
export function bind(keys: Keys, id: Bound, slot: number, code: string) {
  const old = keys[id][slot]; code = norm(code); if (old === code) return;
  // An action must never be left with no key, so its last key can only be swapped, not taken
  for (const b of BOUND) if (b.id !== id && !old && keys[b.id].includes(code) && keys[b.id].filter(Boolean).length < 2) return b.name;
  for (const b of BOUND) keys[b.id].forEach((k, i) => { if (k === code) keys[b.id][i] = b.id === id ? null : old; });
  keys[id][slot] = code;
}
/** Empties a slot, unless it is the only key an action has. */
export function unbind(keys: Keys, id: Bound, slot: number) { if (keys[id].filter(Boolean).length < 2) return false; keys[id][slot] = null; return true; }
/** The first key an action has, for pictures in hints. */
export const mainKey = (keys: Keys, id: Bound) => keyName(keys[id].find(Boolean) ?? '?');
/** Keys read back from the browser, with anything missing filled in. */
export const repair = (k?: Partial<Keys>): Keys => { const d = defaults(); if (k) for (const b of BOUND) if (Array.isArray(k[b.id]) && k[b.id]!.some(Boolean)) d[b.id] = Array.from({ length: SLOTS }, (_, i) => k[b.id]![i] ?? null); return d; };
