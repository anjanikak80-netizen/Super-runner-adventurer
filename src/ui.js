// ============================================================
// UI core - screen dispatcher, gameplay HUD, splash & main menu
// ============================================================
import {
  CHARACTERS, WORLDS, LEVELS, STORY_INTRO, getCharacter, DIFFICULTY_LABEL, ARCADE_CONFIG
} from './data.js';
import {
  xpLevel, isLevelUnlocked, isWorldCleared, worldProgress, isCharacterUnlocked, abilityMastered, syncDerivedStats
} from './save.js';
import {
  esc, fmtNum, fmtTime, clamp01, paintIcon, paintIcons, iconTag, getNextLevelAfter, medalOf,
  MEDAL_EMOJI, hudPuzzleText, missionPreview, PUZZLE_NAMES, symbolNames
} from './ui-helpers.js';
import { installMenuScreens } from './ui-menu.js';
import { installGameScreens } from './ui-game.js';
import { makeRoomCode, openRoom, closeRoom, send, onMessage } from './remote.js';

const WORLD_EMOJI = ['🌴', '🏜️', '❄️', '🌋', '🌊', '🏰', '👑'];
const WORLD_COORDS = [
  [8.5, 63], [22, 36], [35.5, 58], [49, 31], [62.5, 57], [76, 33], [90.5, 58]
];
// Semua layar selain gameplay (menu, pilih karakter, peta dunia, jeda, hasil, arcade, dll.)
// dirender seukuran layar nyata (bukan ikut panggung 1280x720) supaya teks dan tombol
// tetap besar serta utuh di HP dan tablet. Hanya layar 'game' yang memakai panggung.
const FIT_SCREENS = new Set([
  'splash', 'menu', 'characters', 'worldmap', 'tutorial', 'settings', 'shop', 'outfit',
  'collection', 'achievements', 'scoreboard', 'register', 'arena', 'chat',
  'briefing', 'pause', 'result', 'gameover', 'arcadeSetup', 'arcadeReady', 'arcadeResult', 'arcadeFinal',
  'remote', 'remoteController'
]);

export function firstAdventureLevel(profile) {
  for (const l of LEVELS) {
    if (l.worldIndex < profile.worldsUnlocked && !(profile.levels[l.id] && profile.levels[l.id].cleared) && isLevelUnlocked(profile, l)) return l;
  }
  const unlocked = LEVELS.filter((l) => isLevelUnlocked(profile, l));
  return unlocked[unlocked.length - 1] || LEVELS[0];
}

export function suggestedWorld(profile) {
  const lvl = firstAdventureLevel(profile);
  return lvl ? lvl.worldIndex : 0;
}

export class UI {
  constructor(app) {
    this.app = app;
    this.root = document.getElementById('ui');
    this.hud = document.getElementById('hud');
    this.current = null;
    this.params = {};
    this._acc = 0;
    this._hudCache = {};
    this._bossName = '';
    this._leaveHooks = [];
    this.fitMode = false;
  }

  setFitMode(on) {
    const next = !!on;
    if (this.fitMode === next) return;
    this.fitMode = next;
    this.root.classList.toggle('ui-fit', next);
    if (this.app.syncUiFit) this.app.syncUiFit();
  }

  // Jalankan pembersihan (langganan realtime, timer) saat layar ditinggalkan.
  onLeave(fn) {
    if (typeof fn === 'function') this._leaveHooks.push(fn);
  }

  runLeaveHooks() {
    const hooks = this._leaveHooks.splice(0);
    for (const fn of hooks) { try { fn(); } catch { /* ignore */ } }
  }

  hide() {
    this.runLeaveHooks();
    this.setFitMode(false);
    this.root.innerHTML = '';
    this.current = null;
  }

  show(name, params = {}) {
    const fn = this['render_' + name];
    if (!fn) { console.warn('[UI] layar tidak dikenal:', name); return; }
    this.runLeaveHooks();
    this.current = name;
    this.params = params;
    this.app.screen = name;
    this.setFitMode(FIT_SCREENS.has(name));
    this.root.innerHTML = '';
    fn.call(this, params);
    paintIcons(this.root);
  }

  bind(selector, fn, ev = 'click') {
    this.root.querySelectorAll(selector).forEach((el) => {
      el.addEventListener(ev, (e) => fn(el, e));
    });
  }

  // ------------------------------------------------------------
  // Gameplay HUD
  // ------------------------------------------------------------
  setupHud(run) {
    this.hud.classList.remove('is-hidden');
    this.hudRun = run;
    this._acc = 0;
    this._hudCache = {};
    this._bossName = '';
    const h = run.getHud();
    const isArcade = run.arcade;
    const n = run.players.length;

    const playerCards = h.players.map((p, i) => {
      const badge = isArcade ? 'PEMAIN' : `P${i + 1}`;
      return `<div class="pcard ${i === 1 ? 'p2' : ''}" id="pcard-${i}">
        <canvas class="pcard-portrait" data-char="${p.charId}" width="124" height="124"></canvas>
        <div class="pcard-info">
          <div class="pcard-name"><span class="pbadge">${badge}</span><span class="pname" title="${esc(p.charName)}">${esc(p.name)}</span><span class="pstatus" id="p${i}-status">Aktif</span></div>
          <div class="pcard-row"><span class="hearts" id="p${i}-hearts" title="Hati (kesehatan)"></span><span class="lives" id="p${i}-lives" title="Nyawa tersisa"></span></div>
          <div class="pcard-ability"><div class="cd-bar"><div class="cd-fill" id="p${i}-cdfill"></div></div><span class="cdtext" id="p${i}-cdtext"></span></div>
          <div class="pcard-powers" id="p${i}-powers"></div>
        </div>
      </div>`;
    }).join('');

    const missionRows = run.missions.map((m, idx) => `<div class="mt-row" id="mt-${idx}">
        <div class="mt-title"><span class="tag ${m.isMain ? '' : 'side'}">${m.isMain ? 'UTAMA' : 'SAMPING'}</span><span class="txt" title="${esc(m.title)} — ${esc(m.desc)}">${esc(m.title)}</span><span class="val" id="mt-val-${idx}">0/${m.target}</span></div>
        <div class="mt-bar"><i id="mt-fill-${idx}"></i></div>
      </div>`).join('');

    const hint = run.coop
      ? `<b>P1</b> A / D gerak • W lompat • S aksi &nbsp;|&nbsp; <b>P2</b> ← / → gerak • ↑ lompat • ↓ aksi &nbsp;•&nbsp; ESC jeda • R ulang`
      : `<b>A/D</b> atau <b>←/→</b> gerak • <b>W/↑</b> lompat • <b>S/↓</b> aksi (saat lari = meluncur, saat diam = kemampuan) • ESC jeda • R ulang`;

    this.hud.innerHTML = `
      <div class="hud-top">
        <div class="hud-players">${playerCards}</div>
        <div class="hud-center">
          <div class="hud-level"><span class="wt" id="hud-world"></span><span class="lt" id="hud-levelname" title="${esc(h.levelName)}"></span><span class="chip ${h.difficulty}" id="hud-diff">${DIFFICULTY_LABEL[h.difficulty] || 'Normal'}</span></div>
          <div class="hud-progress" title="Progres level"><div class="hud-progress-fill" id="hud-progfill"></div><span class="flag">🏁</span></div>
          <div class="hud-stats">
            <span class="hud-stat" title="Koin emas"><canvas data-icon="coin" width="48" height="48"></canvas><b id="hud-coins">0</b></span>
            <span class="hud-stat" title="Permata"><canvas data-icon="gem" width="48" height="48"></canvas><b id="hud-gems">0</b></span>
            <span class="hud-stat" title="Peti harta karun dibuka"><canvas data-icon="mystery" width="48" height="48"></canvas><b id="hud-chests">0</b></span>
            <span class="hud-stat time" id="hud-timepill"><span id="hud-timeicon">${isArcade ? '⏳' : '⏱'}</span><b id="hud-time">0:00</b></span>
          </div>
          <div class="hud-boss is-hidden" id="hud-boss">
            <div class="boss-top"><span class="bname" id="hud-boss-name">Bos</span><span class="boss-phases" id="hud-boss-phases"><i></i><i></i><i></i></span></div>
            <div class="boss-bar"><div class="boss-fill" id="hud-boss-fill"></div></div>
            <div class="boss-status" id="hud-boss-status"></div>
          </div>
        </div>
        <div class="hud-right">
          <button class="hud-pause" id="hud-pause" title="Jeda (Esc)" aria-label="Jeda">⏸</button>
          <div class="mission-tracker">
            <div class="mt-puzzle" id="hud-puzzle"></div>
            ${missionRows}
          </div>
        </div>
      </div>
      <div class="hud-bottom-hint">${hint}</div>`;

    paintIcons(this.hud);
    const pauseBtn = this.hud.querySelector('#hud-pause');
    if (pauseBtn) pauseBtn.addEventListener('click', () => this.app.actions.togglePause());
    this.updateHud(run, 0, true);
  }

  hideHud() {
    this.hud.classList.add('is-hidden');
  }

  updateHud(run, dt = 0.016, force = false) {
    this._acc += dt;
    if (!force && this._acc < 0.07) return;
    this._acc = 0;
    const c = this._hudCache;
    const h = run.getHud();
    const setTxt = (id, val) => {
      if (c['t' + id] === val) return;
      c['t' + id] = val;
      const el = document.getElementById(id);
      if (el) el.textContent = val;
    };
    const setHtml = (id, html) => {
      if (c['h' + id] === html) return false;
      c['h' + id] = html;
      const el = document.getElementById(id);
      if (el) el.innerHTML = html;
      return true;
    };
    const setStyle = (id, prop, val) => {
      const k = 's' + id + prop;
      if (c[k] === val) return;
      c[k] = val;
      const el = document.getElementById(id);
      if (el) el.style[prop] = val;
    };
    const setClass = (id, cls, on) => {
      const k = 'c' + id + cls;
      if (c[k] === on) return;
      c[k] = on;
      const el = document.getElementById(id);
      if (el) el.classList.toggle(cls, on);
    };
    const setAttr = (id, attr, val) => {
      const k = 'a' + id + attr;
      if (c[k] === val) return;
      c[k] = val;
      const el = document.getElementById(id);
      if (el) el.setAttribute(attr, val);
    };

    setTxt('hud-world', h.arcade ? 'ARCADE CHALLENGE' : `DUNIA ${h.worldIndex + 1} • ${h.worldName}`);
    setTxt('hud-levelname', h.levelName);
    setTxt('hud-coins', String(h.totals.coins));
    setTxt('hud-gems', String(h.totals.gems));
    setTxt('hud-chests', String(h.totals.chests));
    setStyle('hud-progfill', 'width', `${Math.round(clamp01(h.progress) * 100)}%`);
    setAttr('hud-coins', 'data-v', String(h.totals.coins));

    if (h.arcade) {
      setTxt('hud-time', fmtTime(h.timeLeft));
      setClass('hud-timepill', 'urgent', h.timeLeft <= 15 && h.state === 'playing');
      setAttr('hud-timepill', 'title', 'Sisa waktu tantangan');
    } else {
      setTxt('hud-time', fmtTime(h.time));
      setAttr('hud-timepill', 'title', 'Waktu bermain');
    }

    // players
    h.players.forEach((p, i) => {
      setTxt(`p${i}-status`, p.status);
      const stEl = document.getElementById(`p${i}-status`);
      if (stEl) stEl.className = 'pstatus' + (p.status === 'Pingsan' ? ' pingsan' : p.status === 'Habis' ? ' habis' : '');
      const hearts = `${'<span class="heart on">♥</span>'.repeat(Math.max(0, p.hp))}${'<span class="heart">♥</span>'.repeat(Math.max(0, p.maxHp - p.hp))}`;
      if (setHtml(`p${i}-hearts`, hearts)) setAttr(`p${i}-hearts`, 'title', `Hati: ${p.hp}/${p.maxHp}`);
      setTxt(`p${i}-lives`, `♥ ×${p.lives}`);
      setClass(`pcard-${i}`, 'out', p.out);
      setClass(`pcard-${i}`, 'ready', p.abilityReady);
      const ratio = p.abilityReady ? 1 : (p.abilityCdMax > 0 ? 1 - p.abilityCd / p.abilityCdMax : 0);
      setStyle(`p${i}-cdfill`, 'width', `${Math.round(clamp01(ratio) * 100)}%`);
      setTxt(`p${i}-cdtext`, p.abilityReady ? `${p.abilityName} Siap!` : `${p.abilityName} ${p.abilityCd.toFixed(1)}s`);
      const pwHtml = p.powers.map((pw) => {
        const pct = pw.t >= 0 ? Math.round(clamp01(pw.t / pw.max) * 100) : 100;
        const timeTxt = pw.t >= 0 ? ` ${pw.t.toFixed(1)}s` : '';
        return `<span class="power-pill ${pw.t < 0 ? 'reveal' : ''}" title="${esc(pw.label)}"><canvas data-icon="${esc(pw.icon)}" width="36" height="36"></canvas>${esc(pw.label)}${timeTxt}${pw.t >= 0 ? `<span class="pbar"><i style="width:${pct}%"></i></span>` : ''}</span>`;
      }).join('');
      if (setHtml(`p${i}-powers`, pwHtml)) {
        const el = document.getElementById(`p${i}-powers`);
        if (el) paintIcons(el);
      }
    });

    // puzzle hint
    if (setHtml('hud-puzzle', hudPuzzleText(h))) {
      const el = document.getElementById('hud-puzzle');
      if (el) el.className = 'mt-puzzle';
    }

    // missions
    run.missions.forEach((m, idx) => {
      setClass(`mt-${idx}`, 'done', m.done);
      setClass(`mt-${idx}`, 'failed', m.failed && !m.done);
      setTxt(`mt-val-${idx}`, m.failed && !m.done ? 'Gagal' : `${m.progress}/${m.target}`);
      setStyle(`mt-fill-${idx}`, 'width', `${m.done ? 100 : Math.round(clamp01(m.progress / m.target) * 100)}%`);
    });

    // boss bar
    const b = h.boss;
    const showBoss = !!(b && b.active && !b.cleared && b.state !== 'dead');
    setClass('hud-boss', 'is-hidden', !showBoss);
    if (showBoss) {
      if (this._bossName !== b.name) {
        this._bossName = b.name;
        setTxt('hud-boss-name', `${b.name} • ${b.title}`);
        c['t' + 'hud-boss-name'] = `${b.name} • ${b.title}`;
      }
      setStyle('hud-boss-fill', 'width', `${Math.max(0, Math.round(clamp01(b.ratio) * 100))}%`);
      const dots = document.getElementById('hud-boss-phases');
      if (dots) {
        const html = [0, 1, 2].map((k) => `<i class="${k < b.phase ? 'on' : ''}"></i>`).join('');
        if (c.bossDots !== html) { c.bossDots = html; dots.innerHTML = html; }
      }
      let status = 'Hindari serangan!';
      if (b.state === 'vulnerable') status = 'LENGAH! Serang sekarang!';
      else if (b.state === 'dormant') status = 'Masuk ke arena untuk memulai!';
      else if (b.state === 'dying') status = 'Bos dikalahkan!';
      else if (b.state === 'transition') status = `Fase ${b.phase} dimulai...`;
      else if (b.state === 'pull') status = 'Menarikmu! Menjauh!';
      else if (b.state === 'windup') status = 'Bos bersiap menyerang — hindari!';
      else if (b.state === 'recover') status = 'Bos pulih... bersiap menyerang!';
      setTxt('hud-boss-status', status);
      setClass('hud-boss', 'vuln', !!b.vulnerable);
      setClass('hud-boss', 'dormant', b.state === 'dormant');
    }
  }

  // ------------------------------------------------------------
  // Splash
  // ------------------------------------------------------------
  render_splash() {
    const deco = `<span class="splash-deco d1">🗺️</span><span class="splash-deco d2">💎</span><span class="splash-deco d3">🏝️</span><span class="splash-deco d4">👑</span>`;
    this.root.innerHTML = `<div class="screen splash">
      ${deco}
      <div class="splash-inner">
        <div class="splash-kicker">Petualangan Arcade untuk Usia 8+</div>
        <div class="game-logo">
          <span class="gl-top">Petualangan</span>
          <span class="gl-mid">Anjani dan Nabil</span>
          <span class="gl-sub">✦ Harta Karun yang Hilang ✦</span>
        </div>
        <div class="splash-tag">${esc(STORY_INTRO)}</div>
        <div class="splash-items">${iconTag('coin', 40)}${iconTag('gem', 40)}${iconTag('map', 40)}${iconTag('compass', 40)}${iconTag('key', 40)}</div>
        <div class="splash-feats">
          <span class="chip gold">🗺️ 7 Dunia</span>
          <span class="chip cyan">🎯 21 Level</span>
          <span class="chip purple">👾 16 Monster</span>
          <span class="chip">👑 7 Bos Tiga Fase</span>
          <span class="chip">🤝 Co-op 2 Pemain</span>
          <span class="chip">🏆 Arcade 2–6 Pemain</span>
        </div>
        <button class="btn btn-primary btn-lg splash-start" id="splashStart">▶ MULAI PETUALANGAN</button>
        <div class="splash-hint">Tekan <span class="key">Enter</span> atau ketuk tombol untuk memulai</div>
      </div>
      <div class="splash-foot">Petualangan Anjani dan Nabil • Disimpan otomatis di perangkatmu • Multiplayer lokal (satu perangkat)</div>
    </div>`;
    this.bind('#splashStart', () => this.app.actions.enterMenu());
  }

  // ------------------------------------------------------------
  // Main menu
  // ------------------------------------------------------------
  render_menu() {
    const app = this.app, pr = app.profile;
    const lv = xpLevel(pr.xp);
    const p1 = getCharacter(app.chars.p1), p2 = getCharacter(app.chars.p2);
    const next = firstAdventureLevel(pr);
    const nextWorld = WORLDS[next.worldIndex];
    const nextCleared = pr.levels[next.id] && pr.levels[next.id].cleared;
    const game = pr.achievements ? Object.keys(pr.achievements).length : 0;
    const acc = app.account;
    const invite = app.pendingArenaCode;

    const btn = (id, ico, title, sub, cls = '') => `<button class="menu-btn ${cls}" id="${id}"><span class="mb-ico">${ico}</span><span class="mb-txt"><span class="mb-title">${title}</span><span class="mb-sub">${sub}</span></span><span class="mb-arrow">›</span></button>`;

    this.root.innerHTML = `<div class="screen menu">
      <div class="menu-left">
        <div class="menu-logo"><div class="game-logo">
          <span class="gl-top">Petualangan</span>
          <span class="gl-mid">Anjani dan Nabil</span>
          <span class="gl-sub">✦ Harta Karun yang Hilang ✦</span>
        </div></div>
        <div class="menu-list">
          ${btn('mPlay', '🚀', 'PLAY', 'Mulai petualangan solo', 'primary')}
          ${btn('mTeam', '🤝', 'TEAM ADVENTURE', 'Buat arena tim & ajak teman bergabung', 'team')}
          ${btn('mArcade', '🏆', 'ARCADE CHALLENGE', 'Kompetisi bergantian 2–6 pemain, juga multi-perangkat', 'arcade')}
          ${btn('mChars', '🧙', 'CHARACTER', 'Lihat dan pilih karakter favoritmu')}
          ${btn('mMap', '🗺️', 'WORLD MAP', '7 dunia • 21 level • 7 bos')}
          ${btn('mCollect', '💎', 'COLLECTION', 'Item, relik, dan koleksi harta')}
          ${btn('mSettings', '⚙️', 'SETTINGS', 'Musik, suara, dan kontrol')}
        </div>
        <div class="menu-foot">
          ${acc ? `<span class="chip cyan" title="Pemain terdaftar">🎮 ${esc(acc.name)} • ${esc(acc.school)}</span>` : ''}
          <button class="btn btn-ghost btn-sm" id="mAccount">${acc ? '🚪 Keluar Akun' : '🔐 Daftar / Masuk'}</button>
          <button class="btn btn-ghost btn-sm" id="mOutfit">👗 Kustomisasi</button>
          <button class="btn btn-ghost btn-sm" id="mShop">⚔️ Toko Senjata</button>
          <button class="btn btn-ghost btn-sm" id="mScores">🏅 Papan Skor</button>
          <button class="btn btn-ghost btn-sm" id="mChat">💬 Chatroom</button>
          <button class="btn btn-ghost btn-sm" id="mAch">🎖️ Pencapaian</button>
          <button class="btn btn-ghost btn-sm" id="mTut">❓ Tutorial</button>
          ${invite && !acc ? `<div class="auth-note">🎟️ Kamu diundang ke Arena Tim kode <b>${esc(invite)}</b>. Klik Daftar / Masuk untuk bergabung.</div>` : ''}
          ${app.authNotice ? `<div class="auth-note">${esc(app.authNotice)}</div>` : ''}
        </div>
      </div>
      <div class="menu-right">
        <div class="profile-card">
          <div class="pc-top">
            <canvas class="pc-avatar" data-char="${p1.id}" width="96" height="96"></canvas>
            <div class="pc-meta">
              <div class="pc-name"><span>${esc(pr.playerName || 'Petualang')}</span><span class="pc-level">Lv. ${lv.level}</span></div>
              <div class="pc-xp"><i style="width:${Math.round(lv.progress * 100)}%"></i></div>
              <div class="pc-xp-text">${fmtNum(lv.xp)} XP • ${lv.level >= 20 ? 'Level maksimal' : `menuju Lv. ${lv.level + 1} di ${fmtNum(lv.nextAt)} XP`}</div>
            </div>
          </div>
          <div class="pc-stats">
            <span class="pc-stat" title="Koin emas">${iconTag('coin', 18)}${fmtNum(pr.coins)}</span>
            <span class="pc-stat" title="Permata">${iconTag('gem', 18)}${fmtNum(pr.gems)}</span>
            <span class="pc-stat" title="Star Core untuk Ability Master">${iconTag('relic', 18)}${pr.starCores}/3</span>
            <span class="pc-stat" title="Pencapaian">🎖️ ${game}/16</span>
          </div>
          <div class="pc-heroes">
            <span class="pc-hero"><canvas data-char="${p1.id}" width="64" height="64"></canvas><span>P1: ${p1.name}</span></span>
            <span class="pc-hero plus">+</span>
            <span class="pc-hero"><canvas data-char="${p2.id}" width="64" height="64"></canvas><span>P2: ${p2.name}</span></span>
          </div>
        </div>
        <div class="menu-world-card">
          <span class="mw-ico">${WORLD_EMOJI[next.worldIndex]}</span>
          <div class="mw-txt">
            <div class="mw-title">${nextCleared ? 'Semua dunia sudah dijelajahi!' : `Lanjutkan: Dunia ${next.worldIndex + 1} • ${esc(next.name)}`}</div>
            <div class="mw-sub">${nextCleared ? 'Ulangi level untuk skor terbaik' : `${esc(nextWorld.name)} — ${worldProgress(pr, next.worldIndex)}/3 level selesai`}</div>
          </div>
          <button class="btn btn-blue btn-sm" id="mContinue">Lanjutkan →</button>
        </div>
        <div class="menu-tip">Arena Tim: buat arena, bagikan link, teman daftar dengan nama &amp; sekolah.<br/>Progres tersimpan otomatis di browser ini.</div>
      </div>
    </div>`;

    this.bind('#mPlay', () => this.app.actions.openCharSelect('solo'));
    this.bind('#mTeam', () => this.app.actions.openTeamArena());
    this.bind('#mArcade', () => this.app.actions.openArcadeSetup());
    this.bind('#mChars', () => this.app.actions.openCharSelect('browse'));
    this.bind('#mMap', () => this.app.actions.openWorldMap(suggestedWorld(pr)));
    this.bind('#mCollect', () => this.app.actions.openCollection());
    this.bind('#mSettings', () => this.app.actions.openSettings('menu'));
    this.bind('#mScores', () => this.app.actions.openScoreboard('menu'));
    this.bind('#mChat', () => this.app.actions.openChat());
    this.bind('#mAch', () => this.app.actions.openAchievements('menu'));
    this.bind('#mTut', () => this.app.actions.openTutorial('menu'));
    this.bind('#mShop', () => this.app.actions.openShop());
    this.bind('#mOutfit', () => this.app.actions.openOutfit());
    this.bind('#mAccount', () => { if (app.account) app.actions.logoutAccount(); else app.actions.openRegister(invite ? 'arena' : 'menu', invite || ''); });
    this.bind('#mContinue', () => this.app.actions.startLevel(next.worldIndex, next.levelIndex));
  }

  // ------------------------------------------------------------
  // Remote team: host or controller
  // ------------------------------------------------------------
  render_remote() {
    const app = this.app;
    this.root.innerHTML = `<div class="screen sub remote-screen">
      <div class="sub-head"><button class="btn btn-ghost btn-sm" id="rBack">← Menu</button><div class="sub-title">Tim Jarak Jauh</div><div class="sub-sub">Main di perangkat terpisah. Setiap pemain melihat tombolnya sendiri.</div></div>
      <div class="remote-grid">
        <div class="remote-card">
          <div class="remote-ico">🖥️</div>
          <div class="remote-title">Buat Room (Host)</div>
          <div class="remote-sub">Perangkat ini menjalankan game. Pemain lain bergabung dengan kode.</div>
          <button class="btn btn-primary" id="rHost">Buat Room</button>
        </div>
        <div class="remote-card">
          <div class="remote-ico">📱</div>
          <div class="remote-title">Gabung Room (Kontroler)</div>
          <div class="remote-sub">Perangkat ini hanya menampilkan tombol Anda.</div>
          <input id="rCode" class="input" placeholder="KODE ROOM" maxlength="6" style="text-transform:uppercase;letter-spacing:4px;text-align:center;font-weight:900" />
          <button class="btn btn-blue" id="rJoin">Gabung</button>
          <div class="muted" style="font:700 11px var(--body);margin-top:6px">Ketik kode 4–6 huruf dari perangkat host. Gabung otomatis setelah 6 huruf.</div>
        </div>
      </div>
      <div id="rStatus" class="remote-status"></div>
    </div>`;
    this.bind('#rBack', () => { this.cleanupRemote(); app.actions.enterMenu(); });
    this.bind('#rHost', () => this.startHost());
    this.bind('#rJoin', () => this.joinAsController());
    const codeInput = this.root.querySelector('#rCode');
    if (codeInput) {
      codeInput.addEventListener('input', () => {
        codeInput.value = String(codeInput.value || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
        if (codeInput.value.length >= 4) this.joinAsController();
      });
      setTimeout(() => { try { codeInput.focus(); } catch { /* ignore */ } }, 60);
    }
  }

  cleanupRemote() {
    const app = this.app;
    if (app.remote.channel) { closeRoom(app.remote.channel); app.remote.channel = null; }
    app.remote.role = null; app.remote.roomCode = null; app.remote.connected = false; app.remote.remoteSlots = new Set();
  }

  async startHost() {
    const app = this.app;
    this.cleanupRemote();
    const code = makeRoomCode();
    app.remote.role = 'host';
    app.remote.roomCode = code;
    app.remote.remoteSlots = new Set();
    app.remote.connected = false;
    const ch = openRoom(code);
    app.remote.channel = ch;
    const status = this.root.querySelector('#rStatus');
    if (status) status.innerHTML = `Kode Room: <b>${code}</b>. Salin kode ini ke perangkat lain.<br/>Menunggu pemain bergabung...`;
    // subscribe for join messages
    onMessage(ch, (payload) => {
      if (!payload) return;
      if (payload.type === 'join') {
        app.remote.connected = true;
        app.remote.remoteSlots.add(1);
        // send assign with a few retries for reliability
        let tries = 0;
        const tryAssign = () => {
          send(ch, { type: 'assign', slot: 1 });
          if (++tries < 5) setTimeout(tryAssign, 300);
        };
        tryAssign();
        if (status) status.innerHTML = `Pemain bergabung sebagai P2. Membuka pilih karakter...`;
        setTimeout(() => { try { app.actions.openCharSelect('team'); } catch { /* ignore */ } }, 500);
      } else if (payload.type === 'input') {
        const code2 = payload.code;
        const pid = `remote-${payload.slot}`;
        if (payload.state === 'down') app.input.pressVirtual(code2, pid);
        else app.input.releaseVirtual(code2, pid);
      }
    }, (st) => {
      if (status && st && st !== 'SUBSCRIBED') status.textContent = `Status koneksi: ${st}`;
    });
  }

  async joinAsController() {
    const app = this.app;
    if (app.remote.role === 'controller' && app.remote.channel) return;
    const input = this.root.querySelector('#rCode');
    const code = String(input && input.value || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (code.length < 4) { alert('Masukkan kode room (minimal 4 huruf).'); if (input) input.focus(); return; }
    this.cleanupRemote();
    app.remote.role = 'controller';
    app.remote.roomCode = code;
    app.remote.slot = null;
    const ch = openRoom(code);
    app.remote.channel = ch;
    const status = this.root.querySelector('#rStatus');
    const joinBtn = this.root.querySelector('#rJoin');
    if (joinBtn) { joinBtn.disabled = true; joinBtn.textContent = 'Menghubungkan...'; }
    if (status) status.textContent = `Menghubungkan ke room ${code}...`;

    let joined = false;
    onMessage(ch, (payload) => {
      if (!payload) return;
      if (payload.type === 'assign') {
        app.remote.slot = payload.slot;
        joined = true;
        if (status) status.textContent = `Terhubung sebagai P${payload.slot + 1}.`;
        try { app.ui.show('remoteController'); } catch { /* ignore */ }
      }
    }, (st) => {
      if (status && st && st !== 'SUBSCRIBED') status.textContent = `Status: ${st}`;
      if (st === 'SUBSCRIBED' && !joined) {
        // announce join with retries until assigned
        let tries = 0;
        const tryJoin = () => {
          if (joined) return;
          send(ch, { type: 'join', name: app.profile.playerName || 'Pemain' });
          if (++tries < 10) setTimeout(tryJoin, 500);
          else if (!joined && status) status.textContent = 'Gagal terhubung. Periksa kode room.';
        };
        tryJoin();
      }
    });

    // safety timeout to re-enable button
    setTimeout(() => {
      if (joinBtn && !joined) { joinBtn.disabled = false; joinBtn.textContent = 'Gabung'; }
    }, 8000);
  }

  render_remoteController() {
    const app = this.app;
    const slot = app.remote.slot != null ? app.remote.slot : 1;
    const L = (slot === 0)
      ? [['KeyA','left','Kiri'],['KeyD','right','Kanan'],['KeyW','jump','Lompat'],['KeyS','action','Aksi']]
      : [['ArrowLeft','left','Kiri'],['ArrowRight','right','Kanan'],['ArrowUp','jump','Lompat'],['ArrowDown','action','Aksi']];
    // build buttons
    const btns = L.map(([code, role, label]) => `<button class="tc-btn ${role==='move'?'tc-dir':role==='jump'?'tc-jump':'tc-act'}" data-code="${code}" data-role="${role}">${label}</button>`).join('');
    this.root.innerHTML = `<div class="screen remote-controller">
      <div class="rc-title">Kontroler P${slot+1}</div>
      <div class="rc-sub">Tekan tombol untuk menggerakkan karakter Anda.</div>
      <div class="rc-pad">${btns}</div>
    </div>`;
    // bind press/release
    const releaseAll = () => {
      this.root.querySelectorAll('.tc-btn.is-down').forEach((b) => {
        b.classList.remove('is-down');
        send(app.remote.channel, { type: 'input', slot, code: b.dataset.code, state: 'up' });
      });
    };
    this.root.querySelectorAll('.tc-btn').forEach((b) => {
      const code = b.dataset.code;
      const down = (e) => { e.preventDefault(); b.classList.add('is-down'); send(app.remote.channel, { type: 'input', slot, code, state: 'down' }); };
      const up = (e) => { e.preventDefault(); if (b.classList.contains('is-down')) { b.classList.remove('is-down'); send(app.remote.channel, { type: 'input', slot, code, state: 'up' }); } };
      b.addEventListener('pointerdown', down);
      b.addEventListener('pointerup', up);
      b.addEventListener('pointercancel', up);
      b.addEventListener('mouseleave', up);
    });
    window.addEventListener('blur', releaseAll);
    document.addEventListener('visibilitychange', () => { if (document.hidden) releaseAll(); });
  }
}

installMenuScreens(UI);
installGameScreens(UI);
