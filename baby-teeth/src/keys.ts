// Which keyboard keys do what. The player can change them, and the choice is kept with the save.
export type Bound = 'left' | 'right' | 'down' | 'jump' | 'dash' | 'dashL' | 'dashR' | 'shoot';
/** Every action on the controls screen, with its name and what the PS5 pad uses for it. */
export const BOUND: { id: Bound; name: string; pad: string }[] = [
  { id: 'left', name: 'Move left', pad: 'stick' }, { id: 'right', name: 'Move right', pad: 'stick' }, { id: 'down', name: 'Splat', pad: 'splat' },
  { id: 'jump', name: 'Jump', pad: 'jump' }, { id: 'dash', name: 'Dash', pad: 'dash' }, { id: 'dashL', name: 'Dash left', pad: 'l1' }, { id: 'dashR', name: 'Dash right', pad: 'r1' }, { id: 'shoot', name: 'Paste shot', pad: 'shoot' },
];
export const SLOTS = 3;
export type Keys = Record<Bound, (string | null)[]>;
export const defaults = (): Keys => ({
  left: ['ArrowLeft', 'KeyA', null], right: ['ArrowRight', 'KeyD', null], down: ['ArrowDown', 'KeyS', null],
  jump: ['Space', 'KeyZ', 'KeyK'], dash: ['ShiftLeft', 'KeyX', 'KeyJ'], dashL: ['KeyQ', null, null], dashR: ['KeyE', null, null], shoot: ['KeyF', 'KeyC', null],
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
  for (const b of BOUND) keys[b.id].forEach((k, i) => { if (k === code) keys[b.id][i] = b.id === id ? null : old; });
  keys[id][slot] = code;
}
/** Empties a slot, unless it is the only key an action has. */
export function unbind(keys: Keys, id: Bound, slot: number) { if (keys[id].filter(Boolean).length < 2) return false; keys[id][slot] = null; return true; }
/** The first key an action has, for pictures in hints. */
export const mainKey = (keys: Keys, id: Bound) => keyName(keys[id].find(Boolean) ?? '?');
