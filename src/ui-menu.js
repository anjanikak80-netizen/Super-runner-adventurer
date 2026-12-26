// ============================================================
// Menu screens: characters, world map, tutorial, settings,
// collection, achievements, scoreboard
// ============================================================
import {
  CHARACTERS, WORLDS, LEVELS, ITEMS, RELICS, ACHIEVEMENTS, ARCADE_TITLES, TUTORIAL_STEPS,
  getCharacter, getUnlockedCharacters, DIFFICULTY_LABEL, WEAPONS, getWeapon,
  OUTFIT_CLOTHES, OUTFIT_HAIR, OUTFIT_SHOES, OUTFIT_ACCESSORIES, DEFAULT_OUTFIT, levelMood
} from './data.js';
import {
  xpLevel, isLevelUnlocked, isWorldCleared, worldProgress, abilityMastered, getAchProgress
} from './save.js';
import {
  esc, fmtNum, iconTag, paintIcons, MEDAL_EMOJI, clamp01, getNextLevelAfter
} from './ui-helpers.js';
import { fetchLeaderboard } from './cloud.js';
import {
  fetchChatMessages, sendChatMessage, subscribeChatMessages, unsubscribeChat,
  fetchOpenArenas, fetchArenaById, fetchArenaScores, subscribeArenaChanges, unsubscribeChannel
} from './auth.js';

const WORLD_EMOJI = ['🌴', '🏜️', '❄️', '🌋', '🌊', '🏰', '👑'];
const WORLD_COORDS = [
  [8.5, 63], [22, 36], [35.5, 58], [49, 31], [62.5, 57], [76, 33], [90.5, 58]
];

export function installMenuScreens(UI) {
  Object.assign(UI.prototype, {
    // ------------------------------------------------------------
    // Character select
    // ------------------------------------------------------------
    render_characters(params = {}) {
      const app = this.app, pr = app.profile;
      const mode = params.mode || app.charMode || 'solo';
      app.charMode = mode;
      const slot = mode === 'team' ? (params.slot ?? app.charSlot ?? 0) : 0;
      app.charSlot = slot;
      const chars = getUnlockedCharacters(pr);
      const selId = slot === 0 ? app.chars.p1 : app.chars.p2;
      const sel = getCharacter(selId);
      const mastered = abilityMastered(pr);
      const p1 = getCharacter(app.chars.p1), p2 = getCharacter(app.chars.p2);

      const tabsHtml = mode === 'team'
        ? `<div class="tabs">
            <button class="tab ${slot === 0 ? 'active' : ''}" data-slot="0"><span class="tab-dot" style="background:#ffd166"></span>Pemain 1 (WASD): ${p1.name}</button>
            <button class="tab ${slot === 1 ? 'active' : ''}" data-slot="1"><span class="tab-dot" style="background:#7df3ff"></span>Pemain 2 (Panah): ${p2.name}</button>
            <span class="team-hint">Pilih karakter untuk pemain yang sedang aktif</span>
          </div>`
        : `<div class="tabs">
            <span class="chip gold">${mode === 'browse' ? '🧙 Koleksi Karakter' : '🚀 Petualangan Solo'}</span>
            <span class="team-hint">${mode === 'browse' ? 'Pilih karakter favoritmu sebagai P1.' : 'Klik kartu untuk memilih, lalu mulai petualanganmu.'}</span>
          </div>`;

      const badgesFor = (c) => {
        const out = [];
        if (mode === 'team') {
          if (c.id === app.chars.p1) out.push('<span class="chip gold">P1</span>');
          if (c.id === app.chars.p2) out.push('<span class="chip cyan">P2</span>');
        } else if (c.id === selId) {
          out.push(`<span class="chip ${mode === 'browse' ? 'gold' : 'gold'}">${mode === 'browse' ? 'DIPILIH' : 'DIPILIH'}</span>`);
        }
        if (mastered && c.id === app.chars.p1) out.push('<span class="chip purple">★ MASTER</span>');
        return out.length ? `<div class="char-badge" style="display:flex;flex-direction:column;gap:4px;align-items:flex-end">${out.join('')}</div>` : '';
      };

      const cardsHtml = chars.map((c) => {
        const isSel = c.id === selId;
        const selectedCls = isSel ? (mode === 'team' && slot === 1 ? 'p2sel' : 'selected') : '';
        const sp = Math.round(52 + clamp01((c.speed - 280) / 120) * 48);
        const jp = Math.round(55 + clamp01((c.jump - 740) / 60) * 45);
        const pw = Math.round(42 + clamp01(c.power / 3) * 58);
        return `<button class="char-card ${selectedCls} ${c.unlocked ? '' : 'locked'}" data-char-id="${c.id}" ${c.unlocked ? '' : 'disabled'}>
          ${badgesFor(c)}
          <canvas class="char-art" data-char="${c.id}" width="430" height="336" ${c.unlocked ? '' : 'data-grey="1"'}></canvas>
          <div class="char-name-row"><span class="char-name">${c.name}</span><span class="char-title">${c.title}</span></div>
          <div class="char-role">${c.role}</div>
          <div class="char-stats">
            <div class="cs-row"><span class="cs-label">Kecepatan</span><span class="cs-bar"><i style="width:${sp}%"></i></span></div>
            <div class="cs-row"><span class="cs-label">Lompatan</span><span class="cs-bar"><i style="width:${jp}%"></i></span></div>
            <div class="cs-row"><span class="cs-label">Kekuatan</span><span class="cs-bar"><i style="width:${pw}%"></i></span></div>
          </div>
          <div class="char-abil"><b>✦ ${c.ability.name}</b>${c.ability.desc}</div>
          ${c.unlocked ? '' : `<div class="char-lock"><span class="lock-ico">🔒</span><span class="lock-title">${c.name} Terkunci</span><span class="lock-sub">${c.unlock.text}</span><span class="chip">Progres bos: ${Math.min(pr.stats.bossesDefeated, c.unlock.bosses)}/${c.unlock.bosses}</span></div>`}
        </button>`;
      }).join('');

      const primaryLabel = mode === 'team' ? 'Mulai Team Adventure →' : mode === 'browse' ? 'Simpan Pilihan ✓' : 'Mulai Petualangan →';
      const footHint = mode === 'team'
        ? `Tim kamu: <b class="gold">${p1.name}</b> + <b class="cyan">${p2.name}</b>`
        : `Karakter terpilih: <b class="gold">${sel.name}</b> — ${sel.role}`;
      const lockNote = sel.unlock ? `<div class="cd-block"><div class="k">Cara Membuka</div><div class="v">${sel.unlock.text} (progres ${Math.min(pr.stats.bossesDefeated, sel.unlock.bosses)}/${sel.unlock.bosses}).</div></div>` : '';

      this.root.innerHTML = `<div class="screen sub">
        <div class="sub-head">
          <div class="sub-head-left">
            <div class="sub-title">PILIH <span class="accent">KARAKTER</span></div>
            <div class="sub-desc">${mode === 'team' ? 'Team Adventure • dua pahlawan, satu petualangan' : mode === 'browse' ? 'Kenali kemampuan setiap pahlawan' : 'Solo Adventure • pilih pahlawanmu'}</div>
          </div>
          <div class="brief-best"><span class="chip">⭐ Star Core: ${pr.starCores}/3</span>${mastered ? '<span class="chip cyan">★ Ability Master aktif!</span>' : '<span class="chip">Kalahkan 3 bos untuk Ability Master</span>'}</div>
        </div>
        ${tabsHtml}
        <div class="char-grid">${cardsHtml}</div>
        <div class="char-detail glass">
          <div class="cd-block" style="flex:1.15"><div class="k">Tentang ${sel.name}</div><div class="v">${sel.desc}</div></div>
          <div class="cd-block" style="flex:1.35"><div class="k">Kemampuan Khusus • ${sel.ability.name}</div><div class="v">${sel.ability.desc}${mastered ? `<br/><b>★ Master:</b> ${sel.ability.plus}` : `<br/><span class="muted">Cooldown ${sel.ability.cooldown}s. Kumpulkan 3 Star Core untuk membuka Ability Master.</span>`}</div></div>
          ${lockNote}
        </div>
        <div class="bottom-row">
          <button class="btn btn-secondary" id="charBack">← Kembali</button>
          <div class="team-hint grow" style="justify-content:center">${footHint}</div>
          <button class="btn btn-primary btn-lg" id="charNext">${primaryLabel}</button>
        </div>
      </div>`;

      this.bind('.tab[data-slot]', (el) => {
        app.actions.selectCharSlot(Number(el.dataset.slot));
      });
      this.bind('.char-card', (el) => {
        app.actions.selectChar(el.dataset.charId, mode, slot);
      });
      this.bind('#charBack', () => app.actions.enterMenu());
      this.bind('#charNext', () => app.actions.finishCharSelect(mode));
    },

    // ------------------------------------------------------------
    // World map + level select
    // ------------------------------------------------------------
    render_worldmap(params = {}) {
      const app = this.app, pr = app.profile;
      const wi = Math.max(0, Math.min(6, params.wi ?? app.worldIdx ?? 0));
      app.worldIdx = wi;
      const mode = app.playMode === 'team' ? 'team' : 'solo';
      const team = mode === 'team';
      const p1 = getCharacter(app.chars.p1), p2 = getCharacter(app.chars.p2);
      const world = WORLDS[wi];
      const unlockedWorld = wi < pr.worldsUnlocked;
      const clearedWorld = isWorldCleared(pr, wi);
      const prog = worldProgress(pr, wi);

      // map route (viewBox matches the approx area aspect ratio)
      const toSvg = (pt) => [pt[0], pt[1] * 0.62];
      const seg = (a, b) => { const A = toSvg(a), B = toSvg(b); return `M ${A[0]} ${A[1]} C ${A[0] + 4.5} ${A[1]}, ${B[0] - 4.5} ${B[1]}, ${B[0]} ${B[1]} `; };
      let allD = '', openD = '';
      for (let i = 0; i < WORLD_COORDS.length - 1; i++) {
        allD += seg(WORLD_COORDS[i], WORLD_COORDS[i + 1]);
        if (i + 1 < pr.worldsUnlocked) openD += seg(WORLD_COORDS[i], WORLD_COORDS[i + 1]);
      }

      const nodes = WORLDS.map((w, i) => {
        const unlocked = i < pr.worldsUnlocked;
        const cleared = isWorldCleared(pr, i);
        const [x, y] = WORLD_COORDS[i];
        const pal = w.palette;
        return `<button class="map-node ${i === wi ? 'sel' : ''} ${unlocked ? '' : 'locked'}" data-wi="${i}" style="left:${x}%;top:${y}%;--wc1:${pal.sky2};--wc2:${pal.mid}" title="${esc(w.name)}${unlocked ? '' : ' (Terkunci)'}">
          <span class="mn-orb">${unlocked ? WORLD_EMOJI[i] : '🔒'}${cleared ? '<span class="mn-crown">👑</span>' : ''}</span>
          <span class="mn-name">${w.num}. ${w.name}</span>
          <span class="mn-prog">${unlocked ? (cleared ? 'Selesai ✓' : `${worldProgress(pr, i)}/3 level`) : 'Terkunci'}</span>
        </button>`;
      }).join('');

      const levelsHtml = world.levels.map((lv, li) => {
        const unlocked = unlockedWorld && isLevelUnlocked(pr, lv);
        const rec = pr.levels[lv.id];
        const cleared = !!(rec && rec.cleared);
        const medal = rec && cleared ? (rec.bestMedal || 'bronze') : null;
        let side;
        if (!unlocked) side = `<span class="lock-emoji">🔒</span><span>Terkunci</span>`;
        else if (cleared) side = `<span class="medal-emoji" title="${medal}">${MEDAL_EMOJI[medal] || '🥉'}</span><span>${fmtNum(rec.bestScore || 0)}</span>`;
        else side = `<span style="color:#7df3ff">Main →</span>`;
        const mood = levelMood(wi, li);
        return `<button class="lvl-card ${unlocked ? '' : 'locked'} ${cleared ? 'cleared' : ''}" data-li="${li}" ${unlocked ? '' : 'disabled'}>
          <span class="lvl-num">${lv.gate === 'boss' ? '👑' : li + 1}</span>
          <span class="lvl-info">
            <span class="lvl-top"><span class="lvl-name">${esc(lv.name)}</span><span class="chip ${lv.difficulty}">${DIFFICULTY_LABEL[lv.difficulty]}</span><span class="chip mood-chip">${mood.emoji} ${mood.name}</span></span>
            <span class="lvl-goal">${esc(lv.goal)}</span>
          </span>
          <span class="lvl-side">${side}</span>
        </button>`;
      }).join('');

      const pickLevel = (() => {
        for (let li = 0; li < world.levels.length; li++) {
          const lv = world.levels[li];
          if (isLevelUnlocked(pr, lv) && !(pr.levels[lv.id] && pr.levels[lv.id].cleared)) return li;
        }
        return 0;
      })();
      const lockBanner = !unlockedWorld
        ? `<div class="res-banner pink">🔒 Kalahkan bos <b>${esc(WORLDS[Math.max(0, wi - 1)].boss.name)}</b> di Dunia ${Math.max(1, wi)} untuk membuka dunia ini.</div>`
        : (clearedWorld ? `<div class="res-banner gold">👑 Dunia selesai! Kamu bisa mengulang level untuk medali lebih tinggi.</div>` : '');

      this.root.innerHTML = `<div class="screen sub">
        <div class="sub-head">
          <div class="sub-head-left">
            <div class="sub-title">PETA <span class="accent">DUNIA</span></div>
            <div class="sub-desc">Pilih dunia, lalu pilih level. Kalahkan bos untuk membuka dunia berikutnya!</div>
          </div>
          <div class="brief-best">
            <span class="chip gold">${iconTag('coin', 16)} ${fmtNum(pr.coins)}</span>
            <span class="chip cyan">${iconTag('gem', 16)} ${fmtNum(pr.gems)}</span>
            <span class="chip purple">⭐ ${pr.starCores}/3</span>
            <span class="chip">🗺️ Dunia ${pr.worldsUnlocked}/7</span>
          </div>
        </div>
        <div class="map-wrap">
          <div class="map-area">
            <svg class="map-svg" viewBox="0 0 100 62" preserveAspectRatio="none" aria-hidden="true">
              <path class="route-locked" d="${allD}"></path>
              ${openD ? `<path class="route-open" d="${openD}"></path>` : ''}
            </svg>
            ${nodes}
            <div class="map-cta">
              <span class="chip gold">${team ? '🤝 Tim' : '🚀 Solo'}</span>
              ${team
                ? `<span class="chip">${p1.name} + ${p2.name}</span><canvas data-char="${p1.id}" width="72" height="72"></canvas><canvas data-char="${p2.id}" width="72" height="72"></canvas>`
                : `<span class="chip">${p1.name}</span><canvas data-char="${p1.id}" width="72" height="72"></canvas>`}
            </div>
            <div class="map-legend">
              <span class="chip">👑 = bos dikalahkan</span>
              <span class="chip">🔒 = kalahkan bos sebelumnya</span>
              <span class="chip">${team ? 'Mode: Team Adventure' : 'Mode: Solo'}</span>
            </div>
          </div>
          <div class="world-panel panel">
            <div class="wp-head">
              <div class="wp-num">${world.num}</div>
              <div class="wp-titles">
                <div class="wp-name">${WORLD_EMOJI[wi]} ${esc(world.name)}</div>
                <div class="wp-tag">${esc(world.nameId)} • ${prog}/3 level selesai</div>
              </div>
            </div>
            ${lockBanner}
            <div class="wp-desc">${esc(world.desc)}</div>
            <div class="wp-boss glass">
              <canvas data-boss="${world.boss.id}" width="176" height="176"></canvas>
              <div class="wp-boss-info">
                <div class="b-k">Bos Dunia • ${world.boss.hp} HP</div>
                <div class="b-n">${esc(world.boss.name)}</div>
                <div class="b-w"><b style="color:#ffd166">Kelemahan:</b> ${esc(world.boss.weakness)}</div>
              </div>
            </div>
            <div class="wp-levels">${levelsHtml}</div>
            <div class="wp-actions">
              <button class="btn btn-secondary" id="wmChars">🧙 ${team ? 'Ubah Tim' : 'Ganti Karakter'}</button>
              <button class="btn btn-primary" id="wmPlay" ${unlockedWorld ? '' : 'disabled'}>${unlockedWorld ? `▶ Mainkan Level ${pickLevel + 1}` : '🔒 Dunia Terkunci'}</button>
            </div>
          </div>
        </div>
        <div class="bottom-row">
          <button class="btn btn-ghost" id="wmBack">← Menu Utama</button>
          <div class="team-hint grow" style="justify-content:center">Kalahkan bos di level bertanda 👑 untuk mendapatkan <b class="gold">Star Core</b> dan membuka dunia selanjutnya.</div>
          <button class="btn btn-secondary" id="wmTut">❓ Cara Bermain</button>
        </div>
      </div>`;

      this.bind('.map-node', (el) => app.actions.selectWorld(Number(el.dataset.wi)));
      this.bind('.lvl-card:not([disabled])', (el) => app.actions.startLevel(wi, Number(el.dataset.li)));
      this.bind('#wmChars', () => app.actions.openCharSelect(team ? 'team' : 'solo'));
      this.bind('#wmPlay', () => { if (unlockedWorld) app.actions.startLevel(wi, pickLevel); });
      this.bind('#wmBack', () => app.actions.enterMenu());
      this.bind('#wmTut', () => app.actions.openTutorial('worldmap'));
    },

    // ------------------------------------------------------------
    // Tutorial
    // ------------------------------------------------------------
    render_tutorial() {
      const steps = TUTORIAL_STEPS.map((st, i) => `<div class="tut-step">
        <div class="ts-ico">${st.icon}</div>
        <div><span class="ts-num">${i + 1}.</span><span class="ts-title">${esc(st.title)}</span><div class="ts-text">${esc(st.text)}</div></div>
      </div>`).join('');
      this.root.innerHTML = `<div class="screen modal-screen"><div class="modal wide pop">
        <div class="modal-head">
          <div><div class="modal-title">❓ TUTORIAL &amp; CARA BERMAIN</div><div class="modal-sub">Panduan singkat untuk petualangan solo, tim, dan arcade. Selamat bermain!</div></div>
        </div>
        <div class="modal-body">
          <div class="tut-list">${steps}</div>
          <div class="tut-extra">
            <div class="panel"><b>🎯 Tujuan Level</b>Kumpulkan harta, selesaikan misi utama &amp; sampingan, lalu capai portal cahaya. Di level bos, kalahkan bos, buka peti besar, lalu masuk portal.</div>
            <div class="panel"><b>💰 Harta &amp; Hadiah</b>Koin, permata, peti, relik tersembunyi, dan misi memberi XP, koin, serta medali Bronze sampai Legendary Treasure (★ Ability Master di 3 Star Core).</div>
            <div class="panel"><b>🤝 Team &amp; Arcade</b>Co-op: sentuh teman pingsan untuk membangkitkan, buka gerbang dengan 2 sakelar, dapatkan bonus tim. Arcade: 2–6 pemain bergiliran mengejar skor tertinggi.</div>
          </div>
        </div>
        <div class="modal-foot">
          <span class="muted" style="font:700 12px var(--body)">Progres tersimpan otomatis di browser ini.</span>
          <span class="spacer"></span>
          <button class="btn btn-primary btn-lg" id="tutClose">▶ Mengerti, Ayo Main!</button>
        </div>
      </div></div>`;
      this.bind('#tutClose', () => this.app.actions.closeTutorial());
    },

    // ------------------------------------------------------------
    // Settings
    // ------------------------------------------------------------
    render_settings() {
      const app = this.app, pr = app.profile, s = pr.settings;
      const toggle = (key, title, desc) => `<div class="set-row"><div><div class="sr-t">${title}</div><div class="sr-d">${desc}</div></div><label class="toggle"><input type="checkbox" data-set="${key}" data-kind="toggle" ${s[key] ? 'checked' : ''}><span></span></label></div>`;
      const slider = (key, title, val) => `<div class="slider-row"><label for="sl-${key}">${title}</label><input id="sl-${key}" type="range" min="0" max="100" step="1" value="${Math.round((val ?? 0.5) * 100)}" data-set="${key}" data-kind="range"><output>${Math.round((val ?? 0.5) * 100)}%</output></div>`;
      const selectRow = (key, title, desc, opts) => `<div class="set-row"><div><div class="sr-t">${title}</div><div class="sr-d">${desc}</div></div><select class="set-select" data-set="${key}" data-kind="select" aria-label="${title}">${opts.map(([v, l]) => `<option value="${v}" ${(s[key] || 'auto') === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>`;
      this.root.innerHTML = `<div class="screen modal-screen"><div class="modal medium pop">
        <div class="modal-head">
          <div><div class="modal-title">⚙️ PENGATURAN</div><div class="modal-sub">Atur musik, efek suara, dan kenyamanan bermain. Perubahan langsung tersimpan.</div></div>
        </div>
        <div class="modal-body">
          <div class="settings-grid">
            <div>
              <div class="panel">
                <div class="section-label">🎵 Audio</div>
                ${toggle('music', 'Musik', 'Musik tema setiap dunia dan pertarungan bos.')}
                ${toggle('sfx', 'Efek Suara', 'Suara koin, lompat, monster, peti, dan kemenangan.')}
                ${slider('master', 'Volume Utama', s.master)}
                ${slider('musicVol', 'Volume Musik', s.musicVol)}
                ${slider('sfxVol', 'Volume Efek Suara', s.sfxVol)}
              </div>
              <div class="panel" style="margin-top:8px">
                <div class="section-label">🎮 Permainan</div>
                ${toggle('shake', 'Guncangan Layar', 'Getaran layar saat bos menyerang atau ledakan besar.')}
                ${toggle('tutorialHints', 'Pengingat Bantuan', 'Tampilkan pengingat kontrol dan petunjuk saat bermain.')}
                ${selectRow('touchControls', 'Kontrol Sentuh', 'Tombol sentuh untuk tablet/ponsel. Pilih “Selalu” untuk mencoba di komputer.', [['auto', 'Otomatis'], ['on', 'Selalu'], ['off', 'Mati']])}
              </div>
            </div>
            <div>
              <div class="panel">
                <div class="section-label">🎮 Kontrol Keyboard &amp; Sentuh</div>
                <div class="help-list">
                  <div class="hl"><b>Sentuh</b><span>Di tablet/ponsel, tombol gerak muncul di kiri dan tombol <b>Aksi</b> / <b>Lompat</b> di kanan. Team Adventure: P1 memakai tombol kiri, P2 memakai tombol kanan. Tombol jeda ada di kanan atas.</span></div>
                  <div class="hl"><b>Solo / Arcade</b><span><span class="key">A</span> <span class="key">D</span> atau <span class="key">←</span> <span class="key">→</span> bergerak • <span class="key">W</span>/<span class="key">↑</span> lompat (tahan untuk lebih tinggi) • <span class="key">S</span>/<span class="key">↓</span> aksi</span></div>
                  <div class="hl"><b>Meluncur / Kemampuan</b><span>Saat berlari, tombol aksi = meluncur (kebal). Saat berdiri, tombol aksi = kemampuan khusus (Speed Dash, Magic Shield, Power Smash, Gadget Trap, Star Burst).</span></div>
                  <div class="hl"><b>P1 (Team)</b><span><span class="key">A</span> <span class="key">D</span> gerak • <span class="key">W</span> lompat • <span class="key">S</span> aksi</span></div>
                  <div class="hl"><b>P2 (Team)</b><span><span class="key">←</span> <span class="key">→</span> gerak • <span class="key">↑</span> lompat • <span class="key">↓</span> aksi</span></div>
                  <div class="hl"><b>Jeda / Ulang</b><span><span class="key">Esc</span> atau <span class="key">P</span> menjeda permainan • <span class="key">R</span> mengulang level saat bermain.</span></div>
                </div>
              </div>
              <div class="reset-zone" style="margin-top:8px">
                <div class="rz-t">🗑️ Reset Progres</div>
                <div class="rz-d">Menghapus level, koin, permata, koleksi, pencapaian, dan papan skor di browser ini. Tidak bisa dibatalkan!</div>
                <button class="btn btn-ghost btn-sm" id="setReset">🗑️ Reset Progres</button>
              </div>
            </div>
          </div>
        </div>
        <div class="modal-foot">
          <span class="muted" style="font:700 12px var(--body)">Musik &amp; suara dibuat langsung di browser dengan WebAudio.</span>
          <span class="spacer"></span>
          <button class="btn btn-primary" id="setBack">← Kembali</button>
        </div>
      </div></div>`;

      this.bind('input[type=checkbox][data-set]', (el) => {
        app.actions.updateSettings({ [el.dataset.set]: el.checked });
      }, 'change');
      this.bind('input[type=range][data-set]', (el) => {
        const v = Number(el.value) / 100;
        const out = el.parentElement.querySelector('output');
        if (out) out.textContent = `${Math.round(v * 100)}%`;
        app.actions.updateSettings({ [el.dataset.set]: v });
      }, 'input');
      this.bind('select[data-set]', (el) => {
        app.actions.updateSettings({ [el.dataset.set]: el.value });
      }, 'change');
      let armed = false, timer = null;
      this.bind('#setReset', (btn) => {
        if (!armed) {
          armed = true;
          btn.textContent = '⚠️ Yakin? Klik lagi untuk reset';
          btn.classList.add('btn-danger');
          timer = setTimeout(() => { armed = false; btn.textContent = '🗑️ Reset Progres'; btn.classList.remove('btn-danger'); }, 3500);
        } else {
          clearTimeout(timer);
          app.actions.resetProgress();
        }
      });
      this.bind('#setBack', () => app.actions.closeSettings());
    },

    // ------------------------------------------------------------
    // Weapon shop
    // ------------------------------------------------------------
    render_shop() {
      const app = this.app, pr = app.profile;
      const owned = pr.ownedWeapons || [];
      const equipped = pr.equippedWeapon;
      const cards = WEAPONS.map((w) => {
        const isOwned = owned.includes(w.id);
        const isEquipped = equipped === w.id;
        return `<div class="collect-card ${isOwned ? 'owned' : ''} ${isEquipped ? 'relic' : ''}">
          <canvas data-icon="${w.icon}" width="104" height="104"></canvas>
          <div class="collect-info">
            <div class="collect-tag">${isOwned ? (isEquipped ? 'Dipakai' : 'Dimiliki') : 'Senjata'}</div>
            <div class="collect-name">${esc(w.nameId)} ${isOwned ? '<span class="cnt">✓</span>' : `<span class="cnt">${fmtNum(w.cost)} koin</span>`}</div>
            <div class="collect-desc">${esc(w.desc)}</div>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">
            ${isOwned
              ? `<button class="btn btn-sm ${isEquipped ? 'btn-primary' : 'btn-secondary'}" data-equip="${w.id}">${isEquipped ? 'Dipakai' : 'Pakai'}</button>`
              : `<button class="btn btn-sm btn-primary" data-buy="${w.id}" ${pr.coins < w.cost ? 'disabled' : ''}>Beli</button>`}
          </div>
        </div>`;
      }).join('');

      this.root.innerHTML = `<div class="screen modal-screen"><div class="modal wide pop">
        <div class="modal-head">
          <div><div class="modal-title">⚔️ TOKO SENJATA</div><div class="modal-sub">Beli senjata dengan koin. Senjata juga bisa ditemukan di peti. Pakai satu senjata untuk memperkuat kemampuanmu.</div></div>
          <div class="brief-best">
            <span class="chip gold">${iconTag('coin', 16)} ${fmtNum(pr.coins)} koin</span>
            <span class="chip purple">Dimiliki ${owned.length}/${WEAPONS.length}</span>
            ${equipped ? `<span class="chip cyan">Dipakai: ${esc(getWeapon(equipped).nameId)}</span>` : '<span class="chip">Belum ada senjata dipakai</span>'}
          </div>
        </div>
        <div class="modal-body">
          <div class="collect-grid">${cards}</div>
        </div>
        <div class="modal-foot">
          <button class="btn btn-secondary" id="shopBack">← Kembali</button>
          <span class="spacer"></span>
          <button class="btn btn-ghost" id="shopUnequip">Lepas Senjata</button>
        </div>
      </div></div>`;

      this.bind('[data-buy]', (el) => app.actions.buyWeapon(el.dataset.buy));
      this.bind('[data-equip]', (el) => app.actions.equipWeapon(el.dataset.equip));
      this.bind('#shopBack', () => app.actions.closeSub());
      this.bind('#shopUnequip', () => app.actions.equipWeapon(null));
    },

    // ------------------------------------------------------------
    // Outfit customization
    // ------------------------------------------------------------
    render_outfit() {
      const app = this.app, pr = app.profile;
      const outfit = { ...DEFAULT_OUTFIT, ...(pr.outfit || {}) };
      const chars = getUnlockedCharacters(pr);
      let previewId = app.outfitPreview;
      if (!chars.some((c) => c.id === previewId)) previewId = (chars.find((c) => c.id === app.chars.p1) || chars[0]).id;
      app.outfitPreview = previewId;
      const preview = getCharacter(previewId);

      const dot = (kind, c) => {
        const themed = '<span class="outfit-dot outfit-dot-themed"></span>';
        if (kind === 'clothes') return c.id === 'classic' ? themed : `<span class="outfit-dot" style="background:linear-gradient(135deg, ${c.main} 0 55%, ${c.accent} 55% 100%)"></span>`;
        if (kind === 'hair') return c.id === 'natural' ? themed : `<span class="outfit-dot" style="background:linear-gradient(135deg, ${c.hair} 0 55%, ${c.hair2} 55% 100%)"></span>`;
        if (kind === 'shoes') return c.id === 'classic' ? themed : `<span class="outfit-dot" style="background:linear-gradient(135deg, ${c.boots} 0 55%, ${c.boots2} 55% 100%)"></span>`;
        const emo = { none: '∅', cape: '🦸', wings: '🕊️', halo: '😇', sparkles: '✨' }[c.id] || '✨';
        return `<span class="outfit-dot outfit-dot-auto">${emo}</span>`;
      };
      const optBtn = (part, c) => `<button class="outfit-opt ${outfit[part] === c.id ? 'selected' : ''}" data-part="${part}" data-id="${c.id}">${dot(part, c)}<span>${esc(c.name)}</span></button>`;
      const nameOf = (list, id) => (list.find((x) => x.id === id) || list[0]).name;
      const section = (title, sub, part, list) => `<div class="outfit-section">
        <div class="section-label">${title}</div>
        <div class="outfit-sub">${sub}</div>
        <div class="outfit-opts">${list.map((c) => optBtn(part, c)).join('')}</div>
      </div>`;

      this.root.innerHTML = `<div class="screen sub">
        <div class="sub-head">
          <div class="sub-head-left">
            <div class="sub-title">KUSTOMISASI <span class="accent">PAHLAWAN</span></div>
            <div class="sub-desc">Padupadan pakaian, rambut, sepatu, dan aksesori. Perubahan langsung tersimpan.</div>
          </div>
          <div class="brief-best">
            <span class="chip gold">${iconTag('coin', 16)} ${fmtNum(pr.coins)}</span>
            <span class="chip cyan">✨ Semua gratis</span>
          </div>
        </div>
        <div class="outfit-wrap">
          <div class="panel outfit-preview">
            <div class="tabs outfit-tabs">${chars.map((c) => `<button class="tab ${c.id === previewId ? 'active' : ''}" data-preview="${c.id}">${esc(c.name)}</button>`).join('')}</div>
            <canvas class="outfit-art" data-char="${previewId}" width="600" height="460"></canvas>
            <div class="outfit-preview-name">${esc(preview.name)} <span>•</span> ${esc(preview.title)}</div>
            <div class="outfit-summary">Pakaian: <b>${esc(nameOf(OUTFIT_CLOTHES, outfit.clothes))}</b> • Rambut: <b>${esc(nameOf(OUTFIT_HAIR, outfit.hair))}</b> • Sepatu: <b>${esc(nameOf(OUTFIT_SHOES, outfit.shoes))}</b> • Aksesori: <b>${esc(nameOf(OUTFIT_ACCESSORIES, outfit.accessory))}</b></div>
          </div>
          <div class="panel outfit-options scroll-y">
            ${section('👕 Warna Pakaian', 'Ganti warna baju, celana, dan topi pahlawanmu.', 'clothes', OUTFIT_CLOTHES)}
            ${section('💇 Warna Rambut', 'Pilih warna rambut, janggut, dan kumis.', 'hair', OUTFIT_HAIR)}
            ${section('👟 Warna Sepatu', 'Pilih warna sepatu bot.', 'shoes', OUTFIT_SHOES)}
            ${section('🎀 Aksesori', 'Tambahkan jubah, sayap, halo, atau kilau bintang.', 'accessory', OUTFIT_ACCESSORIES)}
          </div>
        </div>
        <div class="bottom-row">
          <button class="btn btn-secondary" id="outfitBack">← Kembali</button>
          <div class="team-hint grow" style="justify-content:center">Tampilan dipakai di semua mode: solo, tim, dan arcade.</div>
          <button class="btn btn-ghost" id="outfitReset">↺ Reset Tampilan</button>
        </div>
      </div>`;

      this.bind('[data-part]', (el) => app.actions.setOutfit(el.dataset.part, el.dataset.id));
      this.bind('[data-preview]', (el) => app.actions.previewOutfit(el.dataset.preview));
      this.bind('#outfitBack', () => app.actions.enterMenu());
      this.bind('#outfitReset', () => app.actions.resetOutfit());
    },

    // ------------------------------------------------------------
    // Collection
    // ------------------------------------------------------------
    render_collection() {
      const app = this.app, pr = app.profile;
      const itemEntries = Object.entries(ITEMS);
      const relicEntries = Object.entries(RELICS);
      const itemsOwned = itemEntries.filter(([id]) => (pr.collection[id] || 0) > 0).length;
      const relicsOwned = relicEntries.filter(([id]) => (pr.collection[id] || 0) > 0).length;

      const card = (id, info, relic) => {
        const count = pr.collection[id] || 0;
        const owned = count > 0;
        return `<div class="collect-card ${owned ? 'owned' : ''} ${relic ? 'relic' : ''}">
          <canvas data-icon="${id}" width="104" height="104"></canvas>
          <div class="collect-info">
            <div class="collect-tag">${relic ? 'Relik Dunia' : info.kind === 'power' ? 'Power-Up' : info.kind === 'currency' ? 'Mata Uang' : 'Spesial'}</div>
            <div class="collect-name">${esc(info.nameId)} ${owned ? `<span class="cnt">×${fmtNum(count)}</span>` : ''}</div>
            <div class="collect-desc">${esc(info.desc)}${owned ? '' : ' <i>(Belum ditemukan)</i>'}</div>
          </div>
        </div>`;
      };

      this.root.innerHTML = `<div class="screen modal-screen"><div class="modal wide pop">
        <div class="modal-head">
          <div><div class="modal-title">💎 KOLEKSI HARTA</div><div class="modal-sub">Semua item, power-up, dan relik yang pernah kamu temukan tersimpan di sini.</div></div>
          <div class="brief-best">
            <span class="chip gold">${iconTag('coin', 16)} ${fmtNum(pr.coins)} koin</span>
            <span class="chip cyan">${iconTag('gem', 16)} ${fmtNum(pr.gems)} permata</span>
            <span class="chip purple">⭐ Star Core ${pr.starCores}/3</span>
            <span class="chip">Item ${itemsOwned}/12 • Relik ${relicsOwned}/7</span>
          </div>
        </div>
        <div class="modal-body">
          <div class="section-label">🎒 Item &amp; Power-Up (${itemsOwned}/12 ditemukan)</div>
          <div class="collect-grid">${itemEntries.map(([id, info]) => card(id, info, false)).join('')}</div>
          <div class="section-label" style="margin-top:10px">🏺 Relik Tujuh Dunia (${relicsOwned}/7 ditemukan)</div>
          <div class="collect-grid">${relicEntries.map(([id, info]) => card(id, info, true)).join('')}</div>
        </div>
        <div class="modal-foot">
          <button class="btn btn-secondary" id="colBack">← Kembali</button>
          <span class="spacer"></span>
          <button class="btn btn-ghost" id="colAch">🎖️ Pencapaian</button>
          <button class="btn btn-ghost" id="colScores">🏅 Papan Skor</button>
        </div>
      </div></div>`;
      this.bind('#colBack', () => app.actions.closeSub());
      this.bind('#colAch', () => app.actions.openAchievements('collection'));
      this.bind('#colScores', () => app.actions.openScoreboard('menu'));
    },

    // ------------------------------------------------------------
    // Achievements
    // ------------------------------------------------------------
    render_achievements() {
      const app = this.app, pr = app.profile;
      const doneCount = ACHIEVEMENTS.filter((a) => pr.achievements[a.id]).length;
      const cards = ACHIEVEMENTS.map((ach) => {
        const prog = getAchProgress(pr, ach);
        const done = !!pr.achievements[ach.id] || prog.done;
        const pct = Math.round(clamp01(prog.current / ach.target) * 100);
        return `<div class="ach-card ${done ? 'done' : ''}">
          <canvas data-icon="${ach.icon}" width="92" height="92"></canvas>
          <div class="ach-body">
            <div class="ach-name">${esc(ach.name)} ${done ? '<span class="done-tag">✓ SELESAI</span>' : ''}</div>
            <div class="ach-desc">${esc(ach.desc)}</div>
            <div class="ach-prog-row"><span class="mt-bar" style="flex:1"><i style="display:block;height:100%;border-radius:3px;background:${done ? 'linear-gradient(90deg,#5be08a,#b6ffcf)' : 'linear-gradient(90deg,#7df3ff,#ffe27a)'};width:${pct}%"></i></span><span>${prog.current}/${prog.target}</span><span class="ach-reward">+${ach.reward.xp} XP • +${ach.reward.coins} koin</span></div>
          </div>
        </div>`;
      }).join('');
      this.root.innerHTML = `<div class="screen modal-screen"><div class="modal wide pop">
        <div class="modal-head">
          <div><div class="modal-title">🎖️ PENCAPAIAN</div><div class="modal-sub">Selesaikan tantangan untuk membuka lencana dan mendapatkan hadiah XP serta koin.</div></div>
          <div class="brief-best"><span class="chip gold">🏅 ${doneCount}/${ACHIEVEMENTS.length} terbuka</span><span class="chip">Progres tersimpan otomatis</span></div>
        </div>
        <div class="modal-body"><div class="ach-grid">${cards}</div></div>
        <div class="modal-foot">
          <button class="btn btn-secondary" id="achBack">← Kembali</button>
          <span class="spacer"></span>
          <button class="btn btn-ghost" id="achCol">💎 Koleksi Harta</button>
        </div>
      </div></div>`;
      this.bind('#achBack', () => app.actions.closeSub());
      this.bind('#achCol', () => app.actions.openCollection());
    },

    // ------------------------------------------------------------
    // Arcade local scoreboard
    // ------------------------------------------------------------
    render_scoreboard() {
      const app = this.app, pr = app.profile;
      const scores = [...pr.arcadeScores].sort((a, b) => b.score - a.score).slice(0, 15);
      const sessionId = app.arcade.sessionId;
      let body;
      if (!scores.length) {
        body = `<div class="empty-panel"><span class="ee">🏆</span>Belum ada skor arcade.<br/>Ajak 2–6 pemain bergiliran dalam Arcade Challenge untuk mengisi papan peringkat lokal ini!</div>`;
      } else {
        const rows = scores.map((rec, i) => {
          const title = typeof rec.title === 'string' ? { name: rec.title, color: '#ffe27a', icon: '💎' } : (rec.title || { name: 'Treasure Hunter', color: '#ffe9a8', icon: '💎' });
          const ch = getCharacter(rec.charId);
          const rank = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : String(i + 1);
          return `<tr class="${i === 0 ? 'top1' : ''} ${sessionId && rec.sessionId === sessionId ? 'me' : ''}">
            <td class="rank">${rank}</td>
            <td><b>${esc(rec.name)}</b>${rec.date ? `<div style="font:700 10px var(--body);color:var(--muted)">${esc(rec.date)}</div>` : ''}</td>
            <td>${esc(ch.name)}</td>
            <td><span class="chip" style="color:${title.color};border-color:${title.color};background:rgba(10,7,28,0.5)">${title.icon || '💎'} ${esc(title.name)}</span></td>
            <td class="sc">${fmtNum(rec.score)}</td>
          </tr>`;
        }).join('');
        body = `<table class="score-table">
            <thead><tr><th>#</th><th>Pemain</th><th>Karakter</th><th>Gelar</th><th style="text-align:right">Skor</th></tr></thead>
            <tbody>${rows}</tbody>
          </table>
          <div class="section-label" style="margin-top:10px">Gelar Arcade (berdasarkan skor)</div>
          <div class="arcade-stat-chips">${ARCADE_TITLES.slice().reverse().map((t) => `<span class="chip" style="color:${t.color};border-color:${t.color};background:rgba(10,7,28,0.5)">${t.icon} ${esc(t.name)}${t.min > 0 ? ` ≥ ${fmtNum(t.min)}` : ''}</span>`).join('')}</div>`;
      }
      const onlineSection = `<div class="section-label">🌐 Papan Skor Online</div>
          <div id="onlineBoard"><div class="empty-panel"><span class="ee">📡</span>Memuat papan skor online…</div></div>
          <div class="section-label" style="margin-top:14px">🏠 Papan Skor Lokal (perangkat ini)</div>`;
      this.root.innerHTML = `<div class="screen modal-screen"><div class="modal medium pop">
        <div class="modal-head">
          <div><div class="modal-title">🏅 PAPAN SKOR ARCADE</div><div class="modal-sub">Peringkat lokal perangkat ini dan papan skor online Arcade Challenge. Kumpulkan skor tertinggi dan masuk 10 besar!</div></div>
          <div class="brief-best"><span class="chip gold">🏆 ${pr.arcadeScores.length} skor lokal</span><span class="chip">🎮 ${pr.stats.arcadeWins || 0} sesi dimainkan</span></div>
        </div>
        <div class="modal-body">${onlineSection}${body}</div>
        <div class="modal-foot">
          <button class="btn btn-secondary" id="sbBack">← Kembali</button>
          <span class="spacer"></span>
          <button class="btn btn-primary" id="sbArcade">🏆 Main Arcade Challenge</button>
        </div>
      </div></div>`;
      this.bind('#sbBack', () => app.actions.closeSub());
      this.bind('#sbArcade', () => app.actions.openArcadeSetup(app.arcadeDraft));
      this._loadOnlineBoard();
    },

    // Online leaderboard (Supabase Edge Function). Fills #onlineBoard after render.
    async _loadOnlineBoard() {
      const host = () => this.root.querySelector('#onlineBoard');
      if (!host()) return;
      host().innerHTML = '<div class="empty-panel"><span class="ee">📡</span>Memuat papan skor online…</div>';
      const rows = await fetchLeaderboard(10);
      const el = host();
      if (!el) return;
      if (rows === null) {
        el.innerHTML = `<div class="empty-panel"><span class="ee">📡</span>Papan skor online belum bisa dimuat. Periksa koneksi internet lalu coba lagi.<br/><button class="btn btn-ghost btn-sm" id="onlineRetry" style="margin-top:8px">🔄 Coba lagi</button></div>`;
        this.bind('#onlineRetry', () => this._loadOnlineBoard());
        return;
      }
      if (!rows.length) {
        el.innerHTML = '<div class="empty-panel"><span class="ee">🌐</span>Belum ada skor online. Selesaikan Arcade Challenge untuk menjadi yang pertama!</div>';
        return;
      }
      const rowsHtml = rows.map((rec, i) => {
        const title = rec.title || { name: 'Treasure Hunter', color: '#ffe9a8', icon: '💎' };
        const ch = getCharacter(rec.charId);
        const rank = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : String(i + 1);
        return `<tr class="${i === 0 ? 'top1' : ''}">
          <td class="rank">${rank}</td>
          <td><b>${esc(rec.name)}</b>${rec.date ? `<div style="font:700 10px var(--body);color:var(--muted)">${esc(rec.date)}</div>` : ''}</td>
          <td>${esc(ch.name)}</td>
          <td><span class="chip" style="color:${title.color};border-color:${title.color};background:rgba(10,7,28,0.5)">${title.icon || '💎'} ${esc(title.name)}</span></td>
          <td class="sc">${fmtNum(rec.score)}</td>
        </tr>`;
      }).join('');
      el.innerHTML = `<table class="score-table">
          <thead><tr><th>#</th><th>Pemain</th><th>Karakter</th><th>Gelar</th><th style="text-align:right">Skor</th></tr></thead>
          <tbody>${rowsHtml}</tbody>
        </table>`;
    },

    // ------------------------------------------------------------
    // Pendaftaran pemain (nama + asal sekolah, tanpa email)
    // ------------------------------------------------------------
    render_register(params = {}) {
      const app = this.app;
      const arenaCode = params.arenaCode || '';
      this.root.innerHTML = `<div class="screen modal-screen"><div class="modal narrow pop">
        <div class="modal-head"><div>
          <div class="modal-title">🔐 DAFTAR PEMAIN</div>
          <div class="modal-sub">Cukup isi nama dan asal sekolah. Tanpa email, tanpa konfirmasi. Data tersimpan di server game.</div>
        </div></div>
        <div class="modal-body">
          ${arenaCode ? `<div class="arena-invite">🎟️ Kamu diundang bergabung ke <b>Arena Tim</b> dengan kode <b>${esc(arenaCode)}</b>. Daftar dulu, lalu langsung masuk ke arena.</div>` : ''}
          <label class="field-label" for="regName">Nama Pemain</label>
          <input id="regName" class="arena-input" type="text" maxlength="30" autocomplete="name" placeholder="Contoh: Budi" />
          <label class="field-label" for="regSchool">Asal Sekolah</label>
          <input id="regSchool" class="arena-input" type="text" maxlength="60" placeholder="Contoh: SDN 1 Bandung" />
          <div class="auth-note" id="regNotice" role="status">${esc(app.authNotice || '')}</div>
          <div class="muted" style="font:700 11px var(--body);margin-top:2px">Sudah pernah daftar? Isi nama dan asal sekolah yang sama untuk masuk kembali.</div>
        </div>
        <div class="modal-foot">
          <button class="btn btn-ghost" id="regBack">← Kembali</button>
          <span class="spacer"></span>
          <button class="btn btn-primary btn-lg" id="regSubmit">Daftar &amp; Masuk</button>
        </div>
      </div></div>`;

      let busy = false;
      const submit = async () => {
        if (busy) return;
        const nameEl = this.root.querySelector('#regName');
        const schoolEl = this.root.querySelector('#regSchool');
        const notice = this.root.querySelector('#regNotice');
        const name = nameEl ? nameEl.value : '';
        const school = schoolEl ? schoolEl.value : '';
        if (String(name).trim().length < 2) { if (notice) notice.textContent = 'Nama minimal 2 huruf.'; if (nameEl) nameEl.focus(); return; }
        if (String(school).trim().length < 2) { if (notice) notice.textContent = 'Asal sekolah minimal 2 huruf.'; if (schoolEl) schoolEl.focus(); return; }
        busy = true;
        const btn = this.root.querySelector('#regSubmit');
        if (btn) { btn.disabled = true; btn.textContent = 'Mendaftar...'; }
        if (notice) notice.textContent = '';
        const res = await app.actions.submitRegister(name, school);
        busy = false;
        if (res && !res.ok) {
          if (notice) notice.textContent = res.message || 'Pendaftaran gagal. Coba lagi.';
          if (btn) { btn.disabled = false; btn.textContent = 'Daftar & Masuk'; }
        }
      };
      this.bind('#regSubmit', submit);
      this.bind('#regBack', () => { app.authNotice = ''; app.pendingArenaCode = ''; app.actions.enterMenu(); });
      this.bind('#regName', (el, e) => { if (e.key === 'Enter') { e.preventDefault(); submit(); } }, 'keydown');
      this.bind('#regSchool', (el, e) => { if (e.key === 'Enter') { e.preventDefault(); submit(); } }, 'keydown');
      setTimeout(() => { try { const el = this.root.querySelector('#regName'); if (el) el.focus(); } catch { /* ignore */ } }, 60);
    },

    // ------------------------------------------------------------
    // Arena Tim: buat arena, daftar arena, gabung lewat kode/link
    // ------------------------------------------------------------
    async render_arena(params = {}) {
      const app = this.app;
      const acc = app.account;
      if (this._arenaCleanup) { try { this._arenaCleanup(); } catch { /* ignore */ } this._arenaCleanup = null; }

      // Belum terdaftar: minta daftar nama + asal sekolah dulu.
      if (!acc) {
        const inviteCode = params.code || app.pendingArenaCode || params.arenaCode || '';
        this.root.innerHTML = `<div class="screen modal-screen"><div class="modal wide pop">
          <div class="modal-head"><div>
            <div class="modal-title">🤝 ARENA TIM</div>
            <div class="modal-sub">Buat arena tim, lalu ajak teman bergabung lewat daftar arena atau link yang kamu bagikan. Teman cukup mendaftar dengan nama dan asal sekolah.</div>
          </div><div class="brief-best" style="justify-content:flex-end"><span class="chip cyan">🔐 Belum terdaftar</span></div></div>
          <div class="modal-body">
            ${inviteCode ? `<div class="arena-invite">🎟️ Kamu diundang ke Arena Tim dengan kode <b>${esc(String(inviteCode).toUpperCase())}</b>. Daftar dulu untuk bergabung.</div>` : ''}
            <div class="panel arena-step">
              <div class="section-label">📝 Langkah 1: Daftar Pemain</div>
              <p class="arena-desc">Isi nama dan asal sekolah. Tanpa email dan tanpa konfirmasi. Akun langsung tersimpan di server game.</p>
              <button class="btn btn-primary btn-lg" id="arenaRegister">${inviteCode ? 'Daftar & Gabung Arena' : 'Daftar Sekarang'}</button>
            </div>
            <div class="panel arena-step">
              <div class="section-label">🎮 Ingin bermain berdua di satu perangkat?</div>
              <p class="arena-desc">Mode co-op lokal tetap tersedia tanpa perlu mendaftar.</p>
              <button class="btn btn-secondary" id="arenaLocalGuest">🤝 Co-op Lokal (1 perangkat)</button>
            </div>
          </div>
          <div class="modal-foot"><button class="btn btn-ghost" id="arenaBack">← Menu Utama</button></div>
        </div></div>`;
        this.bind('#arenaRegister', () => app.actions.openRegister('arena', inviteCode));
        this.bind('#arenaLocalGuest', () => app.actions.startArenaCoop());
        this.bind('#arenaBack', () => app.actions.enterMenu());
        return;
      }

      // Undangan lewat link: ?arena=KODE
      const inviteCode = params.code || app.pendingArenaCode || params.arenaCode || '';
      if (inviteCode && (!app.arena.current || app.arena.current.arena.code !== String(inviteCode).toUpperCase())) {
        this.root.innerHTML = `<div class="screen modal-screen"><div class="modal narrow pop"><div class="modal-title">🤝 ARENA TIM</div><div class="modal-sub" style="text-align:center;padding:18px">Mencari arena <b>${esc(String(inviteCode).toUpperCase())}</b>...</div></div></div>`;
        await app.actions.joinArenaByCode(inviteCode);
        return;
      }

      // Daftar arena (belum masuk arena mana pun)
      if (!app.arena.current) {
        this.root.innerHTML = `<div class="screen modal-screen"><div class="modal wide pop">
          <div class="modal-head"><div>
            <div class="modal-title">🤝 ARENA TIM</div>
            <div class="modal-sub">Buat arena tim untuk mengajak teman. Teman bisa memilih arena dari daftar di bawah atau membuka link yang kamu bagikan, lalu daftar dengan nama dan asal sekolah.</div>
          </div><div class="brief-best" style="justify-content:flex-end"><span class="chip cyan">🎮 ${esc(acc.name)} • ${esc(acc.school)}</span></div></div>
          <div class="modal-body">
            <div id="arenaNotice" class="auth-note" role="status">${esc(app.arena.notice || '')}</div>
            <div class="arena-grid">
              <div class="panel">
                <div class="section-label">➕ Buat Arena Tim Baru</div>
                <p class="arena-desc">Arena baru langsung terbuka. Kode dan link arena muncul setelah dibuat.</p>
                <label class="field-label" for="arenaName">Nama Tim</label>
                <input id="arenaName" class="arena-input" type="text" maxlength="30" value="${esc('Tim ' + acc.name)}" placeholder="Contoh: Tim Elang" />
                <button class="btn btn-primary btn-wide btn-lg" id="arenaCreate" style="margin-top:8px">➕ Buat Arena Tim</button>
                <div class="section-label" style="margin-top:12px">🔑 Gabung dengan Kode</div>
                <div class="arena-inline">
                  <input id="arenaCodeInput" class="arena-input" type="text" maxlength="10" placeholder="Kode arena" />
                  <button class="btn btn-secondary" id="arenaJoinCode">Gabung</button>
                </div>
                <div class="section-label" style="margin-top:12px">🤝 Main Berdua di Satu Perangkat</div>
                <button class="btn btn-ghost" id="arenaLocal">Co-op Lokal (Team Adventure)</button>
              </div>
              <div class="panel">
                <div class="section-label">🏟️ Arena Tim Terbuka</div>
                <div id="arenaList" class="arena-list"><div class="muted" style="padding:14px;text-align:center">Memuat arena...</div></div>
              </div>
            </div>
            <div class="muted" style="font:700 11px var(--body);margin-top:8px">Arena terbuka bisa dipilih teman selama 24 jam. Arena yang ditutup kapten tidak tampil di daftar.</div>
          </div>
          <div class="modal-foot">
            <button class="btn btn-ghost" id="arenaBack">← Menu Utama</button>
            <span class="spacer"></span>
            <button class="btn btn-secondary" id="arenaRefresh">🔄 Muat Ulang</button>
          </div>
        </div></div>`;

        const renderList = (arenas) => {
          const host = this.root.querySelector('#arenaList');
          if (!host) return;
          if (arenas === null) { host.innerHTML = '<div class="muted" style="padding:14px;text-align:center">Daftar arena belum bisa dimuat. Periksa koneksi internet.</div>'; return; }
          if (!arenas.length) { host.innerHTML = '<div class="empty-panel" style="padding:18px"><span class="ee">🏟️</span>Belum ada arena tim. Buat arena pertama dan ajak temanmu!</div>'; return; }
          host.innerHTML = arenas.map((a) => {
            const memberNames = a.members.map((m) => m.name).join(', ');
            const mine = a.members.some((m) => m.playerId === acc.id);
            return `<div class="arena-item">
              <div class="arena-item-main">
                <div class="arena-item-title">${esc(a.name)} <span class="chip gold">#${esc(a.code)}</span></div>
                <div class="arena-item-sub">Kapten: ${esc(a.captainName)} • ${esc(a.captainSchool)}</div>
                <div class="arena-item-sub">👥 ${a.members.length} anggota${memberNames ? ': ' + esc(memberNames.slice(0, 70)) : ''}</div>
              </div>
              <button class="btn ${mine ? 'btn-secondary' : 'btn-primary'} btn-sm" data-arena-id="${esc(a.id)}">${mine ? 'Buka' : 'Gabung'}</button>
            </div>`;
          }).join('');
        };
        const refreshLobby = async () => {
          const arenas = await fetchOpenArenas(12);
          renderList(arenas);
        };
        const create = async () => {
          const inp = this.root.querySelector('#arenaName');
          const btn = this.root.querySelector('#arenaCreate');
          if (btn) { btn.disabled = true; btn.textContent = 'Membuat arena...'; }
          const res = await app.actions.createTeamArena(inp ? inp.value : '');
          if ((!res || !res.ok) && btn) { btn.disabled = false; btn.textContent = '➕ Buat Arena Tim'; }
        };
        const joinCode = async () => {
          const inp = this.root.querySelector('#arenaCodeInput');
          const notice = this.root.querySelector('#arenaNotice');
          const code = String(inp ? inp.value : '').trim().toUpperCase();
          if (code.length < 4) { if (notice) notice.textContent = 'Kode arena minimal 4 huruf/angka.'; return; }
          await app.actions.joinArenaByCode(code);
        };
        this.bind('#arenaCreate', create);
        this.bind('#arenaJoinCode', joinCode);
        this.bind('#arenaName', (el, e) => { if (e.key === 'Enter') { e.preventDefault(); create(); } }, 'keydown');
        this.bind('#arenaCodeInput', (el, e) => { if (e.key === 'Enter') { e.preventDefault(); joinCode(); } }, 'keydown');
        this.bind('#arenaList', (host, e) => {
          const b = e.target && e.target.closest ? e.target.closest('[data-arena-id]') : null;
          if (b) app.actions.joinArena(b.dataset.arenaId);
        });
        this.bind('#arenaLocal', () => app.actions.startArenaCoop());
        this.bind('#arenaBack', () => app.actions.enterMenu());
        this.bind('#arenaRefresh', () => refreshLobby());

        const channel = subscribeArenaChanges(() => refreshLobby());
        const timer = setInterval(() => { if (app.screen === 'arena' && !app.arena.current) refreshLobby(); }, 6000);
        const cleanup = () => { clearInterval(timer); unsubscribeChannel(channel); };
        this._arenaCleanup = cleanup;
        this.onLeave(() => { if (this._arenaCleanup === cleanup) this._arenaCleanup = null; cleanup(); });
        await refreshLobby();
        return;
      }

      // Detail arena
      const cur = app.arena.current;
      const arena = cur.arena;
      const isCaptain = arena.captainId === acc.id;
      const shareUrl = `${window.location.origin}${window.location.pathname}?arena=${encodeURIComponent(arena.code)}`;
      this.root.innerHTML = `<div class="screen modal-screen"><div class="modal wide pop">
        <div class="modal-head"><div>
          <div class="modal-title">🤝 ${esc(arena.name)}</div>
          <div class="modal-sub">${arena.status === 'open' ? 'Arena tim sedang terbuka. Ajak teman bergabung lewat link di bawah, atau minta mereka memilih arena ini dari daftar Arena Tim.' : 'Arena tim ini sudah ditutup kapten. Anggota tidak bisa bergabung lagi.'}</div>
        </div><div class="brief-best" style="justify-content:flex-end">
          <span class="chip gold">Kode: ${esc(arena.code)}</span>
          <span class="chip">${arena.status === 'open' ? '🟢 Terbuka' : '🔒 Ditutup'}</span>
        </div></div>
        <div class="modal-body">
          <div id="arenaNotice" class="auth-note" role="status">${esc(app.arena.notice || '')}</div>
          ${arena.status === 'open' ? `<div class="panel arena-share">
            <div class="section-label">🔗 Link Undangan untuk Teman</div>
            <div class="arena-inline">
              <div id="arenaLink" class="arena-link-box" aria-label="Link arena">${esc(shareUrl)}</div>
              <button class="btn btn-primary" id="arenaCopy">📋 Salin Link</button>
            </div>
            <div class="muted" style="font:700 11px var(--body);margin-top:6px">Teman yang membuka link ini cukup mengisi nama dan asal sekolah untuk langsung bergabung.</div>
          </div>` : ''}
          <div class="arena-grid" style="margin-top:8px">
            <div class="panel">
              <div class="section-label">👥 Anggota Tim (<span id="arenaCount">${cur.members.length}</span>)</div>
              <div id="arenaMembers" class="arena-members"></div>
            </div>
            <div class="panel">
              <div class="section-label">🏆 Skor Tantangan Tim</div>
              <div id="arenaScores" class="arena-members"><div class="muted" style="padding:10px">Memuat skor...</div></div>
              <div class="arena-total">Total skor tim: <b>0</b> poin</div>
              <p class="arena-desc" style="margin-top:8px">Setiap anggota bermain <b>Tantangan Tim</b> (Jungle Rush 90 detik, level sama untuk semua) di perangkatnya masing-masing. Skor terbaik tiap anggota dijumlahkan untuk skor tim.</p>
            </div>
          </div>
        </div>
        <div class="modal-foot arena-foot">
          <button class="btn btn-ghost" id="arenaLeave">← Daftar Arena</button>
          <span class="spacer"></span>
          ${isCaptain && arena.status === 'open' ? '<button class="btn btn-ghost" id="arenaClose">🔒 Tutup Arena</button>' : ''}
          <button class="btn btn-secondary" id="arenaRefresh">🔄 Muat Ulang</button>
          <button class="btn btn-secondary" id="arenaCoop">🤝 Team Adventure (1 perangkat)</button>
          ${arena.status === 'open' ? '<button class="btn btn-primary btn-lg" id="arenaPlay">🏁 Main Tantangan Tim</button>' : ''}
        </div>
      </div></div>`;

      const renderMembers = (members) => {
        const host = this.root.querySelector('#arenaMembers');
        const count = this.root.querySelector('#arenaCount');
        if (count) count.textContent = members.length;
        if (!host) return;
        host.innerHTML = members.map((m) => {
          const cap = m.playerId === arena.captainId;
          return `<div class="arena-member">
            <span class="arena-avatar">${cap ? '👑' : '🎮'}</span>
            <div class="arena-member-txt"><b>${esc(m.name)}${m.playerId === acc.id ? ' <span class="chip cyan">Kamu</span>' : ''}</b><span>${esc(m.school)}${cap ? ' • Kapten' : ''}</span></div>
          </div>`;
        }).join('') || '<div class="muted" style="padding:10px">Belum ada anggota.</div>';
      };
      const renderScores = (members, scores) => {
        const host = this.root.querySelector('#arenaScores');
        const totalHost = this.root.querySelector('.arena-total');
        if (!host) return;
        if (scores === null) { host.innerHTML = '<div class="muted" style="padding:10px">Skor belum bisa dimuat. Periksa koneksi internet.</div>'; return; }
        const best = new Map(scores.map((s) => [s.player_id, Number(s.score) || 0]));
        const rows = members.map((m) => ({ name: m.name, playerId: m.playerId, score: best.get(m.playerId) || 0 }))
          .sort((a, b) => b.score - a.score);
        let total = 0;
        host.innerHTML = rows.map((r, i) => {
          total += r.score;
          const medal = r.score > 0 ? (i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : '⭐') : '·';
          return `<div class="arena-member">
            <span class="arena-avatar">${medal}</span>
            <div class="arena-member-txt"><b>${esc(r.name)}${r.playerId === acc.id ? ' (Kamu)' : ''}</b><span>${r.score > 0 ? fmtNum(r.score) + ' poin' : 'Belum main'}</span></div>
          </div>`;
        }).join('') || '<div class="muted" style="padding:10px">Belum ada anggota.</div>';
        if (totalHost) totalHost.innerHTML = `Total skor tim: <b>${fmtNum(total)}</b> poin`;
      };

      const refreshDetail = async () => {
        const id = app.arena.current && app.arena.current.arena.id;
        if (!id) return;
        const [found, scores] = await Promise.all([fetchArenaById(id), fetchArenaScores(id)]);
        if (app.screen !== 'arena' || !app.arena.current) return;
        if (!found) {
          app.arena.current = null;
          app.arena.notice = 'Arena sudah tidak tersedia.';
          if (this.app.screen === 'arena') this.show('arena');
          return;
        }
        app.arena.current = { arena: found.arena, members: found.members };
        if (found.arena.status !== arena.status) { this.show('arena'); return; }
        renderMembers(found.members);
        renderScores(found.members, scores);
      };

      renderMembers(cur.members);
      this.bind('#arenaPlay', () => app.actions.startArenaChallenge());
      this.bind('#arenaCoop', () => app.actions.startArenaCoop());
      this.bind('#arenaRefresh', () => { clickRefresh(); });
      this.bind('#arenaLeave', () => app.actions.leaveArenaView());
      if (isCaptain) this.bind('#arenaClose', () => app.actions.closeCurrentArena());
      this.bind('#arenaCopy', async () => {
        const notice = this.root.querySelector('#arenaNotice');
        let done = false;
        try { await navigator.clipboard.writeText(shareUrl); done = true; } catch { /* coba cara lain */ }
        if (!done) {
          try {
            const ta = document.createElement('textarea');
            ta.value = shareUrl; ta.style.position = 'fixed'; ta.style.opacity = '0';
            document.body.appendChild(ta); ta.select(); done = document.execCommand('copy'); ta.remove();
          } catch { done = false; }
        }
        if (notice) notice.textContent = done ? 'Link arena disalin! Bagikan ke temanmu.' : 'Salin manual link ini: ' + shareUrl;
      });
      const clickRefresh = async () => {
        const notice = this.root.querySelector('#arenaNotice');
        await refreshDetail();
        const n2 = this.root.querySelector('#arenaNotice');
        if (n2) n2.textContent = (notice && notice.textContent) || '';
      };

      const channel = subscribeArenaChanges(() => refreshDetail());
      const timer = setInterval(() => { if (app.screen === 'arena') refreshDetail(); }, 5000);
      const cleanup = () => { clearInterval(timer); unsubscribeChannel(channel); };
      this._arenaCleanup = cleanup;
      this.onLeave(() => { if (this._arenaCleanup === cleanup) this._arenaCleanup = null; cleanup(); });
      await refreshDetail();
    },

    // ------------------------------------------------------------
    // Chatroom (Supabase realtime)
    // ------------------------------------------------------------
    async render_chat() {
      const app = this.app;
      const account = app.account;
      const name = account ? account.name : 'Tamu';
      const userBadge = account
        ? '<span class="chip cyan">🎮 ' + esc(name) + ' • ' + esc(account.school) + '</span><button class="btn btn-ghost btn-sm" id="chatLogout">Keluar Akun</button>'
        : '<button class="btn btn-primary btn-sm" id="chatLogin">Daftar / Masuk</button>';
      const inputDisabled = account ? '' : 'disabled';

      this.root.innerHTML = '<div class="screen modal-screen"><div class="modal wide pop chat-modal">'
        + '<div class="modal-head">'
        + '<div><div class="modal-title">CHATROOM PETUALANG</div><div class="modal-sub">Ngobrol dengan pemain lain secara real-time. Daftar dengan nama &amp; asal sekolah untuk mengirim pesan.</div></div>'
        + '<div class="brief-best" style="justify-content:flex-end">' + userBadge + '</div>'
        + '</div>'
        + '<div class="modal-body" style="display:flex;flex-direction:column;gap:8px">'
        + '<div id="chatNotice" class="auth-note" role="status">' + esc(app.authNotice || '') + '</div>'
        + '<div id="chatMessages" class="chat-messages" style="flex:1;min-height:360px;max-height:420px;overflow-y:auto;padding:10px;background:rgba(10,7,28,0.55);border-radius:12px;border:1px solid rgba(125,243,255,0.25)"></div>'
        + '<div style="display:flex;gap:8px;align-items:center">'
        + '<input id="chatInput" type="text" maxlength="240" placeholder="' + (account ? 'Tulis pesan...' : 'Daftar dulu untuk chat') + '" ' + inputDisabled + ' style="flex:1;padding:10px 14px;border-radius:12px;border:1px solid rgba(125,243,255,0.35);background:rgba(18,12,45,0.8);color:#fff;font:700 14px var(--body)" />'
        + '<button class="btn btn-primary" id="chatSend" ' + inputDisabled + '>Kirim</button>'
        + '</div>'
        + '<div class="muted" style="font:700 11px var(--body)">Pesan disimpan di Supabase dan muncul real-time untuk semua pemain.</div>'
        + '</div>'
        + '<div class="modal-foot">'
        + '<button class="btn btn-secondary" id="chatBack">Kembali</button>'
        + '<span class="spacer"></span>'
        + '<button class="btn btn-ghost" id="chatRefresh">Muat Ulang</button>'
        + '</div>'
        + '</div></div>';

      const messagesHost = () => this.root.querySelector('#chatMessages');
      const renderMsg = (m) => {
        const mine = !!(account && m.user_id && m.user_id === account.id);
        const time = m.created_at ? new Date(m.created_at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) : '';
        const ava = m.avatar_url
          ? '<img src="' + esc(m.avatar_url) + '" alt="" style="width:28px;height:28px;border-radius:50%;flex-shrink:0" />'
          : '<span style="width:28px;height:28px;border-radius:50%;background:linear-gradient(135deg,#7df3ff,#ff8bd0);display:inline-flex;align-items:center;justify-content:center;font-size:14px">💬</span>';
        return '<div style="display:flex;gap:8px;align-items:flex-start;margin-bottom:8px;' + (mine ? 'flex-direction:row-reverse;' : '') + '">'
          + ava
          + '<div style="max-width:78%;background:' + (mine ? 'rgba(125,243,255,0.18)' : 'rgba(255,255,255,0.08)') + ';border:1px solid ' + (mine ? 'rgba(125,243,255,0.4)' : 'rgba(255,255,255,0.12)') + ';padding:8px 12px;border-radius:12px">'
          + '<div style="font:800 12px var(--body);color:' + (mine ? '#7df3ff' : '#ffe27a') + ';margin-bottom:2px">' + esc(m.user_name || 'Petualang') + (m.school ? ' <span style="font:700 10px var(--body);color:var(--muted)">• ' + esc(m.school) + '</span>' : '') + ' <span style="font:700 10px var(--body);color:var(--muted);margin-left:6px">' + esc(time) + '</span></div>'
          + '<div style="font:700 14px var(--body);color:#fff;white-space:pre-wrap;word-break:break-word">' + esc(m.text || '') + '</div>'
          + '</div></div>';
      };
      const loadMessages = async () => {
        const host = messagesHost();
        if (!host) return;
        host.innerHTML = '<div class="muted" style="text-align:center;padding:20px">Memuat pesan...</div>';
        const rows = await fetchChatMessages(60);
        if (rows === null) {
          host.innerHTML = '<div class="muted" style="text-align:center;padding:20px">Chat belum bisa dimuat. Pastikan tabel chat_messages ada di Supabase.</div>';
          return;
        }
        host.innerHTML = (rows.map(renderMsg).join('')) || '<div class="muted" style="text-align:center;padding:20px">Belum ada pesan. Mulai percakapan!</div>';
        host.scrollTop = host.scrollHeight;
      };
      await loadMessages();

      if (this._chatChannel) { unsubscribeChat(this._chatChannel); this._chatChannel = null; }
      this._chatChannel = subscribeChatMessages((m) => {
        const host = messagesHost();
        if (!host) return;
        if (host.querySelector('.muted')) host.innerHTML = '';
        host.insertAdjacentHTML('beforeend', renderMsg(m));
        host.scrollTop = host.scrollHeight;
      });

      const cleanupChat = () => { if (this._chatChannel) { unsubscribeChat(this._chatChannel); this._chatChannel = null; } };
      this._chatCleanup = cleanupChat;
      this.onLeave(() => { if (this._chatCleanup === cleanupChat) this._chatCleanup = null; cleanupChat(); });
      this.bind('#chatBack', () => { cleanupChat(); app.actions.closeSub(); });
      this.bind('#chatRefresh', () => loadMessages());
      this.bind('#chatLogin', () => app.actions.openRegister('chat'));
      this.bind('#chatLogout', () => app.actions.logoutAccount());
      const send = async () => {
        const input = this.root.querySelector('#chatInput');
        if (!input) return;
        const val = input.value;
        if (!val.trim()) return;
        const ok = await sendChatMessage(app.account, val);
        const notice = this.root.querySelector('#chatNotice');
        if (ok) { input.value = ''; if (notice) notice.textContent = ''; }
        else if (notice) notice.textContent = 'Pesan gagal dikirim. Periksa koneksi internet lalu coba lagi.';
      };
      this.bind('#chatSend', send);
      const inputEl = this.root.querySelector('#chatInput');
      if (inputEl) inputEl.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); send(); } });
    }
  });
}
