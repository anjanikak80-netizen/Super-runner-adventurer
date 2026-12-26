// ============================================================
// Touch controls - on-screen buttons for tablets and phones.
// Works with the same key codes the keyboard uses, so the game
// engine does not need to know where the input comes from.
// ============================================================
const SVG = {
  left: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15.5 4.2 7.5 12l8 7.8" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  right: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 4.2 16.5 12l-8 7.8" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  jump: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5.5 12.8 12 6.3l6.5 6.5M5.5 19.2 12 12.7l6.5 6.5" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  action: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13.2 1.8 4.6 13.6h6.1L9.4 22.2 18.6 10h-6.2z" fill="currentColor" stroke="currentColor" stroke-width="1" stroke-linejoin="round"/></svg>',
  pause: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="4.5" width="4.2" height="15" rx="1.4" fill="currentColor"/><rect x="13.8" y="4.5" width="4.2" height="15" rx="1.4" fill="currentColor"/></svg>'
};

function button(zone, code, role, cls, ico, label, aria) {
  return { zone, code, role, cls, ico, label, aria };
}

const LAYOUTS = {
  solo: {
    // Left thumb: movement. Right thumb: action + jump.
    left: [
      button('left', 'KeyA', 'move', 'tc-dir', 'left', 'Kiri', 'Gerak kiri'),
      button('left', 'KeyD', 'move', 'tc-dir', 'right', 'Kanan', 'Gerak kanan')
    ],
    right: [
      button('right', 'KeyS', 'action', 'tc-act', 'action', 'Aksi', 'Aksi. Saat berlari untuk meluncur, saat diam untuk kemampuan khusus.'),
      button('right', 'KeyW', 'jump', 'tc-jump', 'jump', 'Lompat', 'Lompat. Tahan untuk lompatan lebih tinggi.')
    ]
  },
  coop: {
    // Two players share the screen: P1 uses the left pad, P2 uses the right pad.
    // Order in each list: move left, move right, jump, action.
    left: [
      button('left', 'KeyA', 'move', 'tc-dir', 'left', 'Kiri', 'P1 gerak kiri'),
      button('left', 'KeyD', 'move', 'tc-dir', 'right', 'Kanan', 'P1 gerak kanan'),
      button('left', 'KeyW', 'jump', 'tc-jump', 'jump', 'Lompat', 'P1 lompat. Tahan untuk lompatan lebih tinggi.'),
      button('left', 'KeyS', 'action', 'tc-act', 'action', 'Aksi', 'P1 aksi. Saat berlari untuk meluncur, saat diam untuk kemampuan khusus.')
    ],
    right: [
      button('right', 'ArrowLeft', 'move', 'tc-dir', 'left', 'Kiri', 'P2 gerak kiri'),
      button('right', 'ArrowRight', 'move', 'tc-dir', 'right', 'Kanan', 'P2 gerak kanan'),
      button('right', 'ArrowUp', 'jump', 'tc-jump', 'jump', 'Lompat', 'P2 lompat. Tahan untuk lompatan lebih tinggi.'),
      button('right', 'ArrowDown', 'action', 'tc-act', 'action', 'Aksi', 'P2 aksi. Saat berlari untuk meluncur, saat diam untuk kemampuan khusus.')
    ]
  }
};

function btnHtml(b) {
  return `<button type="button" tabindex="-1" class="tc-btn ${b.cls}" data-code="${b.code}" data-role="${b.role}" data-zone="${b.zone}" aria-label="${b.aria}">${SVG[b.ico]}<span class="tc-lbl">${b.label}</span></button>`;
}

// True when the device most likely has a touch screen (tablet / phone).
export function isTouchCapable() {
  try {
    if (window.matchMedia && (window.matchMedia('(pointer: coarse)').matches || window.matchMedia('(any-pointer: coarse)').matches)) return true;
    if ((navigator.maxTouchPoints || 0) > 0) return true;
  } catch { /* ignore */ }
  return false;
}

export class TouchControls {
  constructor(app, input) {
    this.app = app;
    this.input = input;
    this.mode = null;
    this.visible = false;
    this.pointers = new Map();     // pointerId -> { btn, code, role, zone }
    this._touchSeen = false;
    this.tipDismissed = false;

    // ---------- control layer ----------
    this.layer = document.createElement('div');
    this.layer.id = 'touchLayer';
    this.layer.className = 'touch-layer';
    this.layer.setAttribute('aria-hidden', 'true');
    document.body.appendChild(this.layer);

    this._onDown = (e) => this.onDown(e);
    this._onMove = (e) => this.onMove(e);
    this._onUp = (e) => this.onUp(e);
    this._onClick = (e) => this.onClick(e);
    this._onPauseDown = (e) => this.onPauseDown(e);

    this.layer.addEventListener('pointerdown', this._onDown, { passive: false });
    this.layer.addEventListener('pointerdown', this._onPauseDown, { passive: false, capture: true });
    this.layer.addEventListener('click', this._onClick);
    this.layer.addEventListener('contextmenu', (e) => e.preventDefault());
    window.addEventListener('pointermove', this._onMove, { passive: false });
    window.addEventListener('pointerup', this._onUp);
    window.addEventListener('pointercancel', this._onUp);
    window.addEventListener('blur', () => this.reset());
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.reset(); });
    window.addEventListener('touchstart', () => { this._touchSeen = true; }, { passive: true, capture: true });

    // ---------- "rotate to landscape" tip (does not block the game) ----------
    this.tip = document.createElement('div');
    this.tip.id = 'rotateTip';
    this.tip.className = 'rotate-tip is-hidden';
    this.tip.innerHTML = `<span class="rt-ico" aria-hidden="true">📱</span><span class="rt-txt">Putar ke lanskap untuk layar lebih luas</span><button type="button" class="rt-ok">OK</button>`;
    document.body.appendChild(this.tip);
    const ok = this.tip.querySelector('.rt-ok');
    if (ok) ok.addEventListener('click', (e) => { e.preventDefault(); this.tipDismissed = true; this.syncTip(); });
  }

  // 'auto' | 'on' | 'off' from Settings → Permainan → Kontrol Sentuh
  setting() {
    const s = this.app.profile && this.app.profile.settings;
    const v = s ? s.touchControls : 'auto';
    return v === 'on' || v === 'off' ? v : 'auto';
  }

  capable() { return this._touchSeen || isTouchCapable(); }

  isEnabled() {
    const mode = this.setting();
    if (mode === 'on') return true;
    if (mode === 'off') return false;
    return this.capable();
  }

  // Called by syncInput() every frame; only touches the DOM when state changes.
  sync() {
    const app = this.app;
    const run = app.run;
    const playing = !!(run && app.screen === 'game' && !app.paused && !run.ended);
    const enabled = this.isEnabled();
    const show = enabled && playing;

    if (show !== this.visible) {
      this.visible = show;
      this.layer.classList.toggle('is-on', show);
      document.body.classList.toggle('touch-on', show);
      if (!show) this.reset();
    }
    if (show) {
      const mode = run.coop ? 'coop' : 'solo';
      if (mode !== this.mode) this.build(mode);
    }
    this.syncTip();
  }

  syncTip() {
    const w = window.innerWidth || 0;
    const h = window.innerHeight || 0;
    const portrait = h > w * 1.05;
    if (!portrait) this.tipDismissed = false;
    const show = portrait && !this.tipDismissed && this.capable() && this.isEnabled() && this.app.screen !== 'splash';
    this.tip.classList.toggle('is-hidden', !show);
  }

  build(mode) {
    this.reset();
    this.mode = mode;
    const L = LAYOUTS[mode];
    let html = `<button type="button" class="tc-pause" aria-label="Jeda" title="Jeda">${SVG.pause}</button>`;
    const weaponBtn = (zone) => `<button type="button" class="tc-btn tc-weapon" data-role="weapon" data-zone="${zone}" aria-label="Pilih senjata">⚔️<span class="tc-lbl">Senjata</span></button>`;
    if (mode === 'coop') {
      const remoteSlots = (this.app.remote && this.app.remote.remoteSlots) || new Set();
      const zone = (side, list) => {
        const [ml, mr, jp, ac] = list;
        return `<div class="tc-zone tc-${side} tc-coop">
          <span class="tc-badge">${side === 'left' ? 'P1' : 'P2'}</span>
          ${weaponBtn(side)}
          <div class="tc-coop-pad">
            <div class="tc-row">${btnHtml(jp)}${btnHtml(ac)}</div>
            <div class="tc-row">${btnHtml(ml)}${btnHtml(mr)}</div>
          </div>
        </div>`;
      };
      html += zone('left', L.left);
      if (!remoteSlots.has(1)) html += zone('right', L.right);
    } else {
      const [actBtn, jumpBtn] = L.right.map(btnHtml);
      html += `<div class="tc-zone tc-left">${L.left.map(btnHtml).join('')}</div>`;
      html += `<div class="tc-zone tc-right">${actBtn}<div class="tc-right-stack">${weaponBtn('right')}${jumpBtn}</div></div>`;
    }
    this.layer.innerHTML = html;
  }

  // ---------- weapon picker ----------
  openWeaponPicker() {
    if (this._weaponOverlay) return;
    const app = this.app;
    const weapons = [
      { id: null, name: 'Tanpa Senjata', emoji: '🚫', desc: 'Gunakan kemampuan khusus & meluncur.' },
      { id: 'pistol', name: 'Pistol', emoji: '🔫', desc: 'Tembakkan peluru ke depan.' },
      { id: 'bomb', name: 'Bom', emoji: '💣', desc: 'Lempar bom yang meledak.' },
      { id: 'axe', name: 'Kapak', emoji: '🪓', desc: 'Serangan jarak dekat kuat.' },
      { id: 'arrow', name: 'Panah', emoji: '🏹', desc: 'Panah cepat dan akurat.' },
      { id: 'spear', name: 'Tombak', emoji: '🔱', desc: 'Tombak berat, damage besar.' }
    ];
    const overlay = document.createElement('div');
    overlay.className = 'weapon-overlay';
    overlay.innerHTML = `
      <div class="wo-backdrop"></div>
      <div class="wo-panel">
        <div class="wo-title">⚔️ Pilih Senjata</div>
        <div class="wo-sub">Tekan Aksi (⚡) untuk menggunakan senjata yang dipilih.</div>
        <div class="wo-grid">
          ${weapons.map((w) => `<button type="button" class="wo-btn" data-weapon="${w.id === null ? '' : w.id}">
            <span class="wo-emoji">${w.emoji}</span>
            <span class="wo-name">${w.name}</span>
            <span class="wo-desc">${w.desc}</span>
          </button>`).join('')}
        </div>
        <button type="button" class="wo-close">Tutup</button>
      </div>`;
    const close = () => { overlay.remove(); this._weaponOverlay = null; };
    overlay.querySelector('.wo-backdrop').addEventListener('click', close);
    overlay.querySelector('.wo-close').addEventListener('click', close);
    overlay.querySelectorAll('.wo-btn').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        const w = btn.dataset.weapon || null;
        if (app.run) {
          for (const p of app.run.players) { p.currentWeapon = w; p.weaponCd = 0; }
          const info = weapons.find((x) => (x.id || '') === (w || ''));
          app.run.toast(`Senjata: ${info ? info.name : 'Tanpa'}`, '#ffe27a');
        }
        close();
      });
    });
    document.body.appendChild(overlay);
    this._weaponOverlay = overlay;
  }

  // ---------- pointer handling (multi-touch safe) ----------
  onDown(e) {
    const wbtn = e.target && e.target.closest ? e.target.closest('.tc-weapon') : null;
    if (wbtn && this.layer.contains(wbtn)) {
      e.preventDefault();
      try { wbtn.setPointerCapture(e.pointerId); } catch { /* ignore */ }
      this.openWeaponPicker();
      return;
    }
    const btn = e.target && e.target.closest ? e.target.closest('.tc-btn[data-code]') : null;
    if (!btn || !this.layer.contains(btn)) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    try { btn.setPointerCapture(e.pointerId); } catch { /* ignore */ }
    const id = e.pointerId;
    if (this.pointers.has(id)) this.release(id);
    this.pointers.set(id, { btn, code: btn.dataset.code, role: btn.dataset.role, zone: btn.dataset.zone });
    this.input.pressVirtual(btn.dataset.code, id);
    btn.classList.add('is-down');
  }

  onPauseDown(e) {
    const p = e.target && e.target.closest ? e.target.closest('.tc-pause') : null;
    if (!p || !this.layer.contains(p)) return;
    e.preventDefault();
    try { p.setPointerCapture(e.pointerId); } catch { /* ignore */ }
    const app = this.app;
    if (app.screen === 'game' && app.run && !app.paused && !app.run.ended) app.actions.togglePause();
  }

  onMove(e) {
    const rec = this.pointers.get(e.pointerId);
    if (!rec) return;
    e.preventDefault();
    // Allow sliding a finger between the two direction buttons of the same pad.
    if (rec.role !== 'move') return;
    let el = null;
    try { el = document.elementFromPoint(e.clientX, e.clientY); } catch { /* ignore */ }
    const btn = el && el.closest ? el.closest('.tc-btn[data-role="move"]') : null;
    if (!btn || btn.dataset.zone !== rec.zone) {
      // finger slid off the pad: release so the key does not stay stuck
      this.input.releaseVirtual(rec.code, e.pointerId);
      rec.btn.classList.remove('is-down');
      rec.btn = null;
      rec.code = null;
      return;
    }
    if (btn === rec.btn) return;
    this.input.releaseVirtual(rec.code, e.pointerId);
    rec.btn.classList.remove('is-down');
    rec.btn = btn;
    rec.code = btn.dataset.code;
    this.input.pressVirtual(rec.code, e.pointerId);
    btn.classList.add('is-down');
  }

  onUp(e) {
    if (this.pointers.has(e.pointerId)) this.release(e.pointerId);
  }

  release(id) {
    const rec = this.pointers.get(id);
    if (!rec) return;
    this.input.releaseVirtual(rec.code, id);
    rec.btn.classList.remove('is-down');
    this.pointers.delete(id);
  }

  reset() {
    for (const id of Array.from(this.pointers.keys())) this.release(id);
  }

  onClick(e) {
    const p = e.target && e.target.closest ? e.target.closest('.tc-pause') : null;
    if (!p) return;
    e.preventDefault();
    const app = this.app;
    if (app.screen === 'game' && app.run && !app.paused && !app.run.ended) app.actions.togglePause();
  }
}
