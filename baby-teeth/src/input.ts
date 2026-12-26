// Keyboard and controller input, merged into one snapshot per frame.
import type { Controls } from './sim';

type Action = 'dashL' | 'dashR' | 'shoot' | 'left' | 'right' | 'up' | 'down' | 'jump' | 'dash' | 'pause' | 'confirm' | 'back' | 'mute' | 'restart';
const KEYS: Record<string, Action[]> = {
  ArrowLeft: ['left'], KeyA: ['left'], ArrowRight: ['right'], KeyD: ['right'],
  ArrowUp: ['up'], KeyW: ['up'], ArrowDown: ['down'], KeyS: ['down'],
  Space: ['jump', 'confirm'], KeyZ: ['jump'], KeyK: ['jump'],
  ShiftLeft: ['dash'], ShiftRight: ['dash'], KeyX: ['dash'], KeyJ: ['dash'],
  KeyQ: ['dashL'], KeyE: ['dashR'], KeyF: ['shoot'], KeyC: ['shoot'],
  Enter: ['confirm'], Escape: ['pause', 'back'], KeyP: ['pause'], Backspace: ['back'], KeyM: ['mute'], KeyR: ['restart'],
};
// Standard mapping, as browsers report a DualSense: 0 cross, 1 circle, 2 square, 3 triangle, 4 L1, 5 R1, 7 R2, 9 options, 12-15 d-pad.
const PAD: Record<number, Action[]> = {
  0: ['jump', 'confirm'], 1: ['shoot', 'back'], 2: ['dash'], 3: ['shoot'], 4: ['dashL'], 5: ['dashR'], 7: ['dash'], 9: ['pause'],
  12: ['up'], 13: ['down'], 14: ['left'], 15: ['right'],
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

  constructor() {
    addEventListener('keydown', e => {
      const acts = KEYS[e.code];
      if (!acts || e.metaKey || e.ctrlKey) return;
      e.preventDefault();
      if (!e.repeat) acts.forEach(a => this.tapped.add(a));
      this.keys.add(e.code); this.device = 'keys'; this.onFirstInput();
    });
    addEventListener('keyup', e => this.keys.delete(e.code));
    addEventListener('blur', () => this.keys.clear());
  }

  private pad() { return [...(navigator.getGamepads?.() ?? [])].find(p => p && p.connected) ?? null; }

  /** Call once per frame. */
  poll() {
    const now = new Set<Action>();
    for (const k of this.keys) KEYS[k].forEach(a => now.add(a));
    this.axis = 0;
    const pad = this.pad();
    if (pad) {
      let used = false;
      pad.buttons.forEach((b, i) => { if (b.pressed && PAD[i]) { used = true; PAD[i].forEach(a => now.add(a)); } });
      const [ax = 0, ay = 0] = pad.axes;
      if (Math.abs(ax) > 0.28) { used = true; this.axis = Math.max(-1, Math.min(1, ax * 1.25)); if (Math.abs(ax) > 0.55) now.add(ax < 0 ? 'left' : 'right'); }
      if (Math.abs(ay) > 0.6) { used = true; now.add(ay < 0 ? 'up' : 'down'); }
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
    return { x: this.axis || key, y: h.has('down') ? 1 : h.has('up') ? -1 : 0, jump: h.has('jump'),
      jumpP: this.pressed('jump'), dashP: this.pressed('dash') || this.pressed('dashL') || this.pressed('dashR'), dashDir: +this.pressed('dashR') - +this.pressed('dashL'), shootP: this.pressed('shoot'), downP: this.pressed('down') };
  }
  rumble(strong: number, ms: number) {
    if (this.device !== 'pad') return;
    this.pad()?.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: strong, weakMagnitude: strong * 0.7 }).catch(() => {});
  }
}
