// Keyboard and controller input, merged into one snapshot per frame.
import type { Controls } from './sim';
import { Bound, Keys, norm } from './keys';

type Action = Bound | 'navLeft' | 'navRight' | 'navUp' | 'navDown' | 'pause' | 'confirm' | 'back' | 'mute' | 'clear';
const NAV = { left: 'navLeft', right: 'navRight', down: 'navDown' } as const;
/** Menus always answer to these, whatever the moves are bound to. */
const FIXED: Record<string, Action[]> = {
  ArrowLeft: ['navLeft'], ArrowRight: ['navRight'], ArrowUp: ['navUp'], KeyW: ['navUp'], ArrowDown: ['navDown'], Enter: ['confirm'], NumpadEnter: ['confirm'], Escape: ['pause', 'back'], Backspace: ['back', 'clear'], Delete: ['clear'],
};
/** These work until the player gives the key to a move. */
const SPARE: Record<string, Action[]> = { KeyP: ['pause'], KeyM: ['mute'] };
// Standard mapping, as browsers report a DualSense: 0 cross, 1 circle, 2 square, 3 triangle, 4 L1, 5 R1, 7 R2, 9 options, 12-15 d-pad.
const PAD: Record<number, Action[]> = {
  0: ['jump', 'confirm'], 1: ['shoot', 'back'], 2: ['dash'], 3: ['shoot'], 4: ['dashL'], 5: ['dashR'], 7: ['dash'], 9: ['pause'],
  12: ['navUp'], 13: ['down', 'navDown'], 14: ['left', 'navLeft'], 15: ['right', 'navRight'],
};

export class Input {
  device: 'keys' | 'pad' = 'keys';
  private keys = new Set<string>();
  private tapped = new Set<Action>();
  private held = new Set<Action>();
  private before = new Set<Action>();
  private pressedNow = new Set<Action>();
  private axis = 0;
  onFirstInput: () => void = () => {};

  private map: Record<string, Action[]> = {};
  /** When set, the next key press goes here instead of to the game. */
  capture: ((code: string) => void) | null = null;

  /** Rebuilds the key map after a change. A jump key also confirms in menus, unless menus already use it to move about. */
  bind(keys: Keys) {
    const m: Record<string, Action[]> = {}; for (const [k, a] of Object.entries(FIXED)) m[k] = [...a];
    for (const id of Object.keys(keys) as Bound[]) for (const k of keys[id]) if (k) { const nav = NAV[id as keyof typeof NAV], a = (m[k] ??= []); a.push(id); if (!FIXED[k]) { if (nav) a.push(nav); if (id === 'jump') a.push('confirm'); } }
    for (const [k, a] of Object.entries(SPARE)) m[k] ??= a;
    this.map = m; this.keys.clear();
  }
  constructor(keys: Keys) {
    this.bind(keys);
    addEventListener('keydown', e => {
      if (this.capture) { e.preventDefault(); if (!e.repeat) { const f = this.capture; this.capture = null; f(e.code); } return; }
      const code = norm(e.code), acts = this.map[code];
      if (!acts || e.metaKey || e.ctrlKey) return;
      e.preventDefault();
      if (!e.repeat) acts.forEach(a => this.tapped.add(a));
      this.keys.add(code); this.device = 'keys'; this.onFirstInput();
    });
    addEventListener('keyup', e => this.keys.delete(norm(e.code)));
    addEventListener('blur', () => this.keys.clear());
  }

  private pad() { return [...(navigator.getGamepads?.() ?? [])].find(p => p && p.connected) ?? null; }

  /** Call once per frame. */
  poll() {
    const now = new Set<Action>();
    for (const k of this.keys) this.map[k]?.forEach(a => now.add(a));
    this.axis = 0;
    const pad = this.pad();
    if (pad) {
      let used = false;
      pad.buttons.forEach((b, i) => { if (b.pressed && PAD[i]) { used = true; PAD[i].forEach(a => now.add(a)); } });
      const [ax = 0, ay = 0] = pad.axes;
      if (Math.abs(ax) > 0.28) { used = true; this.axis = Math.max(-1, Math.min(1, ax * 1.25)); if (Math.abs(ax) > 0.55) for (const a of ax < 0 ? ['left', 'navLeft'] as const : ['right', 'navRight'] as const) now.add(a); }
      if (Math.abs(ay) > 0.6) { used = true; for (const a of ay < 0 ? ['navUp'] as const : ['down', 'navDown'] as const) now.add(a); }
      if (used) { this.device = 'pad'; this.onFirstInput(); }
    }
    this.pressedNow = new Set([...now].filter(a => !this.before.has(a)));
    this.tapped.forEach(a => this.pressedNow.add(a));
    this.tapped.clear();
    this.before = now; this.held = now;
  }
  pressed(a: Action) { return this.pressedNow.has(a); }

  controls(): Controls {
    const h = this.held, key = (h.has('right') ? 1 : 0) - (h.has('left') ? 1 : 0);
    return { x: this.axis || key, y: h.has('down') ? 1 : 0, jump: h.has('jump'),
      jumpP: this.pressed('jump'), dashP: this.pressed('dash') || this.pressed('dashL') || this.pressed('dashR'), dashDir: +this.pressed('dashR') - +this.pressed('dashL'), shootP: this.pressed('shoot'), downP: this.pressed('down') };
  }
  rumble(strong: number, ms: number) {
    if (this.device !== 'pad') return;
    this.pad()?.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: strong, weakMagnitude: strong * 0.7 }).catch(() => {});
  }
}
