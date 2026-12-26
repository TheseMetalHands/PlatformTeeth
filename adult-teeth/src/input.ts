// Keyboard and controller input, merged into one snapshot per frame.

type Action = 'left' | 'right' | 'up' | 'down' | 'jump' | 'dash' | 'pause' | 'confirm' | 'back' | 'mute' | 'splat' | 'shoot' | 'turnL' | 'turnR' | 'centre';
export interface Snapshot { x: number; y: number; /** Camera turn and tilt this frame. */ cx: number; cy: number; jump: boolean; jumpP: boolean; dashP: boolean; splatP: boolean; shootP: boolean; }
const KEYS: Record<string, Action[]> = {
  ArrowLeft: ['left'], KeyA: ['left'], ArrowRight: ['right'], KeyD: ['right'],
  ArrowUp: ['up'], KeyW: ['up'], ArrowDown: ['down'], KeyS: ['down'],
  Space: ['jump', 'confirm'], KeyZ: ['jump'], KeyK: ['jump'],
  ShiftLeft: ['dash'], ShiftRight: ['dash'], KeyX: ['dash'], KeyJ: ['dash'], KeyC: ['splat'], KeyF: ['shoot'], KeyV: ['shoot'], KeyL: ['splat'], KeyQ: ['turnL'], KeyE: ['turnR'], KeyR: ['centre'],
  Enter: ['confirm'], Escape: ['pause', 'back'], KeyP: ['pause'], Backspace: ['back'], KeyM: ['mute'],
};
// Standard mapping, as browsers report a DualSense: 0 cross, 1 circle, 2 square, 3 triangle, 4 L1, 5 R1, 6 L2, 7 R2, 9 options, 11 R3, 12-15 d-pad.
const PAD: Record<number, Action[]> = {
  0: ['jump', 'confirm'], 1: ['splat', 'back'], 2: ['dash'], 3: ['shoot'], 4: ['splat'], 5: ['dash'], 6: ['splat'], 7: ['dash'], 9: ['pause'], 11: ['centre'],
  12: ['up'], 13: ['down'], 14: ['left'], 15: ['right'],
};

export class Input {
  device: 'keys' | 'pad' = 'keys';
  private keys = new Set<string>();
  private tapped = new Set<Action>();
  private held = new Set<Action>();
  private before = new Set<Action>();
  private pressedNow = new Set<Action>();
  private stick = { x: 0, y: 0, cx: 0, cy: 0 }; private mouse = { x: 0, y: 0 }; 
  /** Only a level captures the mouse; menus keep the pointer. */ playing = false;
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
    addEventListener('blur', () => { this.keys.clear(); });
    // Click once to look around with the mouse; then left is dash and right is splat.
    addEventListener('mousemove', e => { if (document.pointerLockElement) { this.mouse.x += e.movementX; this.mouse.y += e.movementY; } });
    addEventListener('mousedown', e => { if (!this.playing) return; if (!document.pointerLockElement) { this.lock(); return; } this.device = 'keys'; this.tapped.add(e.button === 2 ? 'splat' : 'dash'); });
    addEventListener('contextmenu', e => e.preventDefault());
  }

  lock() { try { void Promise.resolve(document.body.requestPointerLock()).catch(() => {}); } catch { /* the keys still turn the camera */ } }
  release() { if (document.pointerLockElement) document.exitPointerLock(); }
  get looking() { return !!document.pointerLockElement; }
  private pad() { return [...(navigator.getGamepads?.() ?? [])].find(p => p && p.connected) ?? null; }

  /** Call once per frame. */
  poll() {
    const now = new Set<Action>();
    for (const k of this.keys) KEYS[k].forEach(a => now.add(a));
    this.stick = { x: 0, y: 0, cx: 0, cy: 0 };
    const pad = this.pad();
    if (pad) {
      let used = false;
      pad.buttons.forEach((b, i) => { if (b.pressed && PAD[i]) { used = true; PAD[i].forEach(a => now.add(a)); } });
      const [ax = 0, ay = 0, bx = 0, by = 0] = pad.axes, round = (x: number, y: number) => { const m = Math.hypot(x, y); if (m < 0.2) return [0, 0]; const k = Math.min(1, (m - 0.2) / 0.7) / m; return [x * k, y * k]; }; const l = round(ax, ay), c = round(bx, by); this.stick = { x: l[0], y: -l[1], cx: c[0], cy: c[1] }; if (l[0] || l[1] || c[0] || c[1]) used = true;
      if (Math.abs(ax) > 0.55) now.add(ax < 0 ? 'left' : 'right');
      if (Math.abs(ay) > 0.6) now.add(ay < 0 ? 'up' : 'down');
      if (used) { this.device = 'pad'; this.onFirstInput(); }
    }
    this.pressedNow = new Set([...now].filter(a => !this.before.has(a)));
    this.tapped.forEach(a => this.pressedNow.add(a));
    this.tapped.clear();
    this.before = now; this.held = now;
  }
  pressed(a: Action) { return this.pressedNow.has(a); }

  /** `x, y` is the wanted heading on screen: right and away. */
  controls(dt: number): Snapshot {
    const h = this.held, s = this.stick; let x = s.x, y = s.y; if (!x && !y) { x = +h.has('right') - +h.has('left'); y = +h.has('up') - +h.has('down'); const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; } }
    const m = this.mouse, cx = s.cx * 2.9 * dt + (+h.has('turnR') - +h.has('turnL')) * 2.2 * dt + m.x * 0.0026, cy = s.cy * 1.8 * dt + m.y * 0.0022; this.mouse = { x: 0, y: 0 };
    return { x, y, cx, cy, jump: h.has('jump'), jumpP: this.pressed('jump'), dashP: this.pressed('dash'), splatP: this.pressed('splat'), shootP: this.pressed('shoot') };
  }
  rumble(strong: number, ms: number) {
    if (this.device !== 'pad') return;
    this.pad()?.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: strong, weakMagnitude: strong * 0.7 }).catch(() => {});
  }
}
