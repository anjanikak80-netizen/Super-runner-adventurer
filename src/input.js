// ============================================================
// Input - tracks held and freshly pressed keys per frame.
// Supports physical keys and virtual (on-screen touch) buttons.
// ============================================================
const CAPTURE_CODES = new Set([
  'KeyA', 'KeyD', 'KeyW', 'KeyS', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown',
  'Space', 'ShiftLeft', 'ShiftRight'
]);

export class Input {
  constructor() {
    this.phys = new Set();          // keys held on a physical keyboard
    this.virtual = new Map();       // key code -> Set of pointer ids holding it on screen
    this.down = new Set();          // all keys currently held (keyboard + touch)
    this.pressed = new Set();       // keys pressed since the last frame
    this.active = false;
    this.attached = false;
  }

  attach() {
    if (this.attached) return;
    this.attached = true;
    window.addEventListener('keydown', (e) => {
      if (this.isTyping(e)) return;
      if (this.active && CAPTURE_CODES.has(e.code)) e.preventDefault();
      if (!this.phys.has(e.code)) {
        this.phys.add(e.code);
        if (!this.down.has(e.code)) this.pressed.add(e.code);
        this.down.add(e.code);
      }
    });
    window.addEventListener('keyup', (e) => {
      this.phys.delete(e.code);
      this._refresh(e.code);
    });
    window.addEventListener('blur', () => this.clear());
  }

  isTyping(e) {
    const el = e.target || document.activeElement;
    if (!el) return false;
    const tag = el.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable === true;
  }

  _virtualHas(code) {
    const set = this.virtual.get(code);
    return !!(set && set.size);
  }

  _refresh(code) {
    if (this.phys.has(code) || this._virtualHas(code)) this.down.add(code);
    else this.down.delete(code);
  }

  // ---------- virtual (touch) input ----------
  pressVirtual(code, pointerId = 'touch') {
    let set = this.virtual.get(code);
    if (!set) { set = new Set(); this.virtual.set(code, set); }
    if (set.has(pointerId)) return;
    if (!this.down.has(code)) this.pressed.add(code);
    set.add(pointerId);
    this.down.add(code);
  }

  releaseVirtual(code, pointerId = 'touch') {
    const set = this.virtual.get(code);
    if (!set) return;
    set.delete(pointerId);
    if (!set.size) this.virtual.delete(code);
    this._refresh(code);
  }

  releasePointer(pointerId) {
    for (const code of Array.from(this.virtual.keys())) {
      const set = this.virtual.get(code);
      if (set && set.delete(pointerId) && !set.size) this.virtual.delete(code);
      this._refresh(code);
    }
  }

  isDown(codes) {
    for (const c of codes) if (this.down.has(c)) return true;
    return false;
  }

  wasPressed(codes) {
    for (const c of codes) if (this.pressed.has(c)) return true;
    return false;
  }

  endFrame() {
    this.pressed.clear();
  }

  clear() {
    this.phys.clear();
    this.virtual.clear();
    this.down.clear();
    this.pressed.clear();
  }
}
