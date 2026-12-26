// ============================================================
// In-game screens: briefing, pause, result, game over, arcade flow
// ============================================================
import {
  WORLDS, LEVELS, ARCADE_CONFIG, ARCADE_TITLES, ANIMALS, DIFFICULTY_LABEL,
  getCharacter, getUnlockedCharacters, getItemInfo, getArcadeTitle, levelMood
} from './data.js';
import {
  esc, fmtNum, fmtTime, iconTag, paintIcons, getNextLevelAfter, missionPreview, hudPuzzleText,
  MEDAL_EMOJI, symbolNames
} from './ui-helpers.js';

const key = (k) => `<span class="key">${k}</span>`;

export function installGameScreens(UI) {
  Object.assign(UI.prototype, {
    // ------------------------------------------------------------
    // Level briefing
    // ------------------------------------------------------------
    render_briefing(params = {}) {
      const app = this.app, pr = app.profile;
      const def = params.levelDef || app.currentLevelDef;
      if (!def) { app.actions.enterMenu(); return; }
      const wi = def.worldIndex, li = def.levelIndex;
      const world = def.world || WORLDS[wi];
      const mode = app.playMode === 'team' ? 'team' : 'solo';
      const team = mode === 'team';
      const chars = team ? [getCharacter(app.chars.p1), getCharacter(app.chars.p2)] : [getCharacter(app.chars.p1)];
      const hiddenInfo = getItemInfo(def.hidden || 'map');
      const missions = missionPreview(def, hiddenInfo.nameId);
      const rec = pr.levels[def.id];
      const isBoss = def.gate === 'boss';
      const mood = levelMood(wi, li);
      const animal = ANIMALS[(wi + 1) % ANIMALS.length];

      const mRows = missions.map((m) => `<div class="mission-preview-row ${m.main ? '' : 'side'}">
        <span class="mp-ico">${m.main ? '🎯' : '⭐'}</span>
        <div class="mp-body">
          <div class="mp-title"><span class="tag">${m.main ? 'UTAMA' : 'SAMPING'}</span>${esc(m.title)}</div>
          <div class="mp-desc">${esc(m.desc)}</div>
        </div>
        <span class="mp-reward">+${m.reward.xp} XP<br/>+${m.reward.coins} koin</span>
      </div>`).join('');

      const teamHtml = chars.map((c, i) => `<div class="brief-player">
        <canvas data-char="${c.id}" width="88" height="88"></canvas>
        <div class="bp-t"><div class="bp-k">${team ? `PEMAIN ${i + 1}` : 'PAHLAWAN'}</div><div class="bp-n">${c.name}</div><div class="bp-a">✦ ${c.ability.name}</div></div>
      </div>`).join('');

      const tip = isBoss
        ? `<b class="gold">👑 Bos: ${esc(world.boss.name)}</b><br/>${esc(world.boss.desc)}<br/><span class="gold">Kelemahan:</span> ${esc(world.boss.weakness)}`
        : `<b class="gold">🧩 Teka-teki ${def.gate === 'keyswitches' ? 'Kunci & Sakelar' : 'Simbol'}</b><br/>${def.gate === 'keyswitches' ? 'Cari Kunci Kuno di jalur petualangan, lalu aktifkan kedua sakelar simbol untuk membuka gerbang.' : 'Amati papan petunjuk, lalu sentuh sakelar simbol sesuai urutan. Salah urutan = mulai dari awal.'}<br/><span class="gold">Harta rahasia:</span> ${esc(hiddenInfo.nameId)} • <span class="gold">Sahabat:</span> ${esc(animal.name)}`;

      const ctrl = team
        ? `<div class="ctrl-grid">
            <div class="ctrl-col"><div class="cc-t">PEMAIN 1 • WASD</div><div class="ctrl-line">${key('A')}${key('D')} Gerak</div><div class="ctrl-line">${key('W')} Lompat</div><div class="ctrl-line">${key('S')} Aksi / Luncur</div></div>
            <div class="ctrl-col p2"><div class="cc-t">PEMAIN 2 • PANAH</div><div class="ctrl-line">${key('←')}${key('→')} Gerak</div><div class="ctrl-line">${key('↑')} Lompat</div><div class="ctrl-line">${key('↓')} Aksi / Luncur</div></div>
          </div>`
        : `<div class="ctrl-col"><div class="cc-t">SOLO • WASD / PANAH</div>
            <div class="ctrl-line">${key('A')}${key('D')} / ${key('←')}${key('→')} Gerak</div>
            <div class="ctrl-line">${key('W')} / ${key('↑')} Lompat (tahan = lebih tinggi)</div>
            <div class="ctrl-line">${key('S')} / ${key('↓')} saat lari = <b>meluncur</b> (kebal)</div>
            <div class="ctrl-line">${key('S')} / ${key('↓')} saat diam = <b>kemampuan khusus</b></div>
          </div>`;
      const touchNote = `<div class="ctrl-touch">📱 <b>Tablet/ponsel:</b> tombol sentuh muncul otomatis saat bermain — ${team ? 'P1 memakai tombol kiri, P2 memakai tombol kanan.' : 'kiri untuk gerak, kanan untuk Lompat & Aksi.'}</div>`;

      const bestHtml = rec && rec.cleared
        ? `<span class="chip gold">${MEDAL_EMOJI[rec.bestMedal] || '🥉'} Terbaik: ${fmtNum(rec.bestScore || 0)}</span><span class="chip">⏱ ${fmtTime(rec.bestTime || 0)}</span>`
        : `<span class="chip">✨ Belum pernah diselesaikan</span>`;

      this.root.innerHTML = `<div class="screen modal-screen"><div class="modal pop">
        <div class="modal-head">
          <div>
            <div class="brief-hero">
              <span class="world-pill">${['🌴', '🏜️', '❄️', '🌋', '🌊', '🏰', '👑'][wi]} DUNIA ${wi + 1} • ${esc(world.name)}</span>
              <span class="chip ${def.difficulty}">${DIFFICULTY_LABEL[def.difficulty] || 'Normal'}</span>
              <span class="chip ${team ? 'cyan' : ''}">${team ? '🤝 Team Adventure' : '🚀 Solo Adventure'}</span>
              <span class="chip mood-chip">${mood.emoji} ${mood.name}</span>
              ${isBoss ? '<span class="chip purple">👑 Boss Battle</span>' : ''}
            </div>
            <div class="modal-title">${isBoss ? '👑 ' : ''}${esc(def.name)}</div>
            <div class="modal-sub">Level ${wi * 3 + li + 1} dari 21 • ${esc(world.name)} — ${esc(def.en || '')}</div>
          </div>
          <div class="brief-best" style="justify-content:flex-end;max-width:300px">${bestHtml}</div>
        </div>
        <div class="modal-body">
          <div class="brief-goal" style="margin-bottom:9px"><span class="gold" style="font-weight:900">🎯 Tujuan: </span>${esc(def.goal)}</div>
          <div class="brief-grid">
            <div class="panel" style="padding:8px 12px">
              <div class="section-label">📜 Misi Utama &amp; Misi Sampingan</div>
              ${mRows}
            </div>
            <div class="brief-side">
              <div class="panel" style="padding:9px 10px">
                <div class="section-label">${team ? '🤝 Tim Pahlawan' : '🧙 Pahlawanmu'}</div>
                <div class="brief-team">${teamHtml}</div>
              </div>
              <div class="panel" style="padding:9px 10px">
                <div class="section-label">💡 Petunjuk Level</div>
                <div class="brief-tip">${tip}</div>
              </div>
              <div class="panel" style="padding:9px 10px">
                <div class="section-label">🎮 Kontrol</div>
                ${ctrl}${touchNote}
              </div>
              <button class="btn btn-blue btn-sm" id="briefTut" style="width:100%">❓ Buka Tutorial &amp; Cara Bermain</button>
            </div>
          </div>
        </div>
        <div class="modal-foot">
          <button class="btn btn-secondary" id="briefBack">← Kembali ke Peta</button>
          <span class="spacer"></span>
          <span class="muted" style="font:700 12px var(--body)">Tekan <span class="key">Enter</span> untuk mulai</span>
          <button class="btn btn-primary btn-lg" id="briefStart">▶ Mulai Bermain!</button>
        </div>
      </div></div>`;

      this.bind('#briefTut', () => app.actions.openTutorial('briefing'));
      this.bind('#briefBack', () => app.actions.openWorldMap(wi));
      this.bind('#briefStart', () => app.actions.confirmLevel());
    },

    // ------------------------------------------------------------
    // Pause
    // ------------------------------------------------------------
    render_pause() {
      const app = this.app, run = app.run;
      if (!run) return;
      const h = run.getHud();
      const isArcade = h.arcade;
      const mRows = run.missions.map((m) => {
        const cls = m.done ? 'done' : (m.failed ? 'failed' : '');
        const pct = m.done ? 100 : Math.round(Math.min(1, m.progress / m.target) * 100);
        const val = m.failed && !m.done ? 'Gagal' : `${m.progress}/${m.target}`;
        return `<div class="pause-mission ${cls}">
          <span class="pm-check">${m.done ? '✓' : (m.failed ? '✕' : '')}</span>
          <div class="pm-body">
            <div class="pm-title"><span class="chip ${m.isMain ? 'cyan' : ''}" style="font-size:8.5px;padding:1px 6px;border-width:1.5px">${m.isMain ? 'UTAMA' : 'SAMPING'}</span>${esc(m.title)}</div>
            <div class="pm-desc">${esc(m.desc)}</div>
            <div class="pm-prog"><span class="mt-bar"><i style="width:${pct}%"></i></span><span>${val}</span></div>
          </div>
          <span class="pm-reward">+${m.reward.xp} XP<br/>+${m.reward.coins} koin</span>
        </div>`;
      }).join('');

      const buttons = isArcade
        ? `<button class="btn btn-primary" id="pauseResume">▶ Lanjutkan</button>
           <button class="btn btn-secondary" id="pauseRestart">🔄 Ulangi Tantangan</button>
           <button class="btn btn-secondary" id="pauseSettings">⚙️ Pengaturan</button>
           <button class="btn btn-ghost" id="pauseMap">🏠 Batalkan Sesi</button>`
        : `<button class="btn btn-primary" id="pauseResume">▶ Lanjutkan</button>
           <button class="btn btn-secondary" id="pauseRestart">🔄 Ulangi Level</button>
           <button class="btn btn-secondary" id="pauseSettings">⚙️ Pengaturan</button>
           <button class="btn btn-blue" id="pauseMap">🗺️ Peta Dunia</button>
           <button class="btn btn-ghost" id="pauseMenu">🏠 Menu Utama</button>`;

      this.root.innerHTML = `<div class="screen modal-screen"><div class="modal medium pop">
        <div class="modal-head">
          <div><div class="modal-title">⏸ JEDA</div><div class="modal-sub">${isArcade ? 'Arcade Challenge • Jungle Rush' : `Dunia ${h.worldIndex + 1} • ${esc(h.levelName)}`} • ${h.coop ? 'Team Adventure' : 'Solo Adventure'}</div></div>
          <div class="brief-best" style="justify-content:flex-end">
            <span class="chip">${iconTag('coin', 14)} ${h.totals.coins}</span>
            <span class="chip">${iconTag('gem', 14)} ${h.totals.gems}</span>
            <span class="chip">⏱ ${isArcade ? fmtTime(h.timeLeft) + ' tersisa' : fmtTime(h.time)}</span>
          </div>
        </div>
        <div class="modal-body">
          <div class="pause-grid">
            <div class="pause-menu">${buttons}
              <div class="panel" style="padding:8px 10px;font:700 11px var(--body);color:var(--muted);line-height:1.45;margin-top:4px">
                <span class="key">Esc</span> / <span class="key">P</span> lanjutkan • <span class="key">R</span> ulangi level<br/>Progres level tersimpan setelah misi selesai.
              </div>
            </div>
            <div>
              <div class="res-banner cyan" style="margin-bottom:8px">${hudPuzzleText(h) || 'Tetap semangat! Selesaikan misi utama untuk membuka jalan.'}</div>
              <div class="pause-stats">
                <span class="chip">🎒 Peti ${h.totals.chests}</span>
                <span class="chip">💎 Tersembunyi ${h.totals.hidden}/1</span>
                <span class="chip">🐾 Sahabat ${h.totals.rescue}/1</span>
                <span class="chip">👾 Monster ${h.totals.kills}</span>
              </div>
              <div class="section-label">📜 Daftar Misi &amp; Hadiah</div>
              ${mRows}
            </div>
          </div>
        </div>
      </div></div>`;

      this.bind('#pauseResume', () => app.actions.togglePause());
      this.bind('#pauseRestart', () => app.actions.restartCurrentLevel());
      this.bind('#pauseSettings', () => app.actions.openSettings('pause'));
      this.bind('#pauseMap', () => { if (isArcade) app.actions.cancelArcadeSession(true); else app.actions.quitToMap(); });
      if (!isArcade) this.bind('#pauseMenu', () => app.actions.quitToMenu());
    },

    // ------------------------------------------------------------
    // Mission complete result
    // ------------------------------------------------------------
    render_result(params = {}) {
      const app = this.app, pr = app.profile;
      const s = params.summary || app.lastResult;
      if (!s) return;
      const world = WORLDS[s.worldIndex] || WORLDS[0];
      const next = getNextLevelAfter(s, pr);
      const nextLabel = next ? `Lanjut: ${esc(next.name)} →` : 'Selesai • Peta Dunia →';
      const b = s.breakdown || {};
      const rw = s.rewards || { coins: 0, gems: 0, xp: 0 };

      const banners = [];
      if (s.isBoss && s.bossCleared) banners.push(`<div class="res-banner pink">👑 <b>${esc(s.bossName)}</b> berhasil dikalahkan!</div>`);
      if (s.unlockedWorld != null) banners.push(`<div class="res-banner gold">🗺️ Dunia ${s.unlockedWorld + 1} • ${esc(WORLDS[s.unlockedWorld].name)} terbuka!</div>`);
      if (s.newBoss) banners.push(`<div class="res-banner cyan">⭐ Star Core +1 (total ${pr.starCores}/3)${pr.starCores >= 3 ? ' — Ability Master terbuka!' : ' — kumpulkan 3 untuk Ability Master!'}</div>`);
      if (s.hiddenFound) {
        const info = getItemInfo(s.hiddenItemId || 'map');
        banners.push(`<div class="res-banner cyan">💎 Harta tersembunyi ditemukan: <b>${esc(info.nameId)}</b></div>`);
      }
      if (s.animalFreed) banners.push(`<div class="res-banner cyan">🐾 Sahabat yang terjebak berhasil diselamatkan!</div>`);
      if (s.coop && s.allAlive) banners.push(`<div class="res-banner pink">🤝 Bonus Kerja Sama Tim! Kedua pahlawan bertahan sampai akhir.</div>`);
      if (s.noLifeLost) banners.push(`<div class="res-banner gold">❤️ Tanpa kehilangan nyawa — luar biasa!</div>`);
      if (s.achievements && s.achievements.length) banners.push(`<div class="res-banner gold">🎖️ Pencapaian baru: ${s.achievements.map((a) => esc(a.name)).join(', ')}</div>`);
      (s.extras || []).forEach((ex) => banners.push(`<div class="res-banner cyan">${ex}</div>`));

      const mRows = s.missions.map((m) => {
        const cls = m.done ? 'done' : 'miss';
        const val = m.failed && !m.done ? 'Gagal' : `${m.progress}/${m.target}`;
        return `<div class="res-mission ${cls}">
          <span class="rm-ico">${m.done ? '✓' : (m.failed ? '✕' : '–')}</span>
          <div class="rm-body">
            <div class="rm-title" title="${esc(m.desc)}">${esc(m.title)}</div>
            <div class="rm-sub"><span>${m.isMain ? 'Utama' : 'Samping'} • ${val}</span><b>+${m.reward.xp} XP • +${m.reward.coins}</b></div>
          </div>
        </div>`;
      }).join('');

      const pRows = s.players.map((p) => {
        const ch = getCharacter(p.charId);
        const st = p.stats || {};
        return `<div class="res-player">
          <canvas data-char="${ch.id}" width="76" height="76"></canvas>
          <div><div class="rp-t">${esc(p.name || ch.name)} <span class="muted" style="font-weight:700">• ${ch.name}</span></div>
          <div class="rp-s">${iconTag('coin', 12)} ${st.coins || 0} koin • ${iconTag('gem', 12)} ${st.gems || 0} • 👾 ${st.kills || 0} monster • ❤️ ${p.lives}</div></div>
        </div>`;
      }).join('');

      this.root.innerHTML = `<div class="screen modal-screen"><div class="modal wide pop">
        <div class="modal-head">
          <div>
            <div class="modal-title">${s.isBoss ? '👑 BOS DIKALAHKAN!' : '🎉 MISI SELESAI!'}</div>
            <div class="modal-sub">Dunia ${s.worldIndex + 1} • ${esc(s.levelName)} (${esc(world.name)}) — ${s.coop ? 'Team Adventure' : 'Solo Adventure'}</div>
          </div>
          <div class="brief-best" style="justify-content:flex-end">
            <span class="chip">⏱ ${fmtTime(s.time)} / target ${fmtTime(s.parTime)}</span>
            <span class="chip ${s.difficulty}">${DIFFICULTY_LABEL[s.difficulty] || 'Normal'}</span>
            <span class="chip cyan">${s.coop ? '🤝 Tim' : '🚀 Solo'}</span>
          </div>
        </div>
        <div class="modal-body">
          <div class="result-layout">
            <div class="medal-panel ${s.medal.id}">
              <div class="medal-big">${s.medal.icon}</div>
              <div class="medal-name" style="color:${s.medal.color}">${esc(s.medal.name)}</div>
              <div class="medal-rating">Penilaian ${s.rating}/100</div>
              <div class="rating-bar"><i style="width:${s.rating}%"></i></div>
              <div class="score-lines">
                <div class="score-line"><span>💰 Harta</span><b>+${fmtNum(b.treasure || 0)}</b></div>
                <div class="score-line"><span>⚔️ Pertarungan</span><b>+${fmtNum(b.battle || 0)}</b></div>
                <div class="score-line"><span>⏱ Bonus waktu</span><b>+${fmtNum(b.time || 0)}</b></div>
                <div class="score-line"><span>❤️ Nyawa &amp; tim</span><b>+${fmtNum(b.lives || 0)}</b></div>
                <div class="score-line"><span>🎯 Misi</span><b>+${fmtNum(b.missions || 0)}</b></div>
                <div class="score-line total"><span>Skor Total</span><b>${fmtNum(s.score)}</b></div>
              </div>
              <div class="reward-row">
                <span class="reward-chip">${iconTag('coin', 16)} +${fmtNum(rw.coins)}</span>
                <span class="reward-chip">${iconTag('gem', 16)} +${fmtNum(rw.gems)}</span>
                <span class="reward-chip">✨ +${fmtNum(rw.xp)} XP</span>
              </div>
              <div class="muted" style="font:700 10.5px var(--body);line-height:1.35">${rw.firstClear ? 'Termasuk bonus penyelesaian pertama +60 koin & +100 XP.' : 'Hadiah misi, medali, dan harta sudah ditambahkan ke profilmu.'}</div>
            </div>
            <div class="res-right">
              ${banners.length ? `<div style="display:flex;flex-direction:column;gap:5px">${banners.join('')}</div>` : ''}
              <div class="section-label" style="margin-bottom:0">📜 Hasil Misi (${s.sideDone}/${s.sideTotal} sampingan • ${s.mainDone}/${s.mainTotal} utama)</div>
              <div class="res-missions">${mRows}</div>
              <div class="section-label" style="margin-top:2px;margin-bottom:0">🧑‍🤝‍🧑 Statistik Pemain</div>
              <div class="res-players">${pRows}</div>
            </div>
          </div>
        </div>
        <div class="modal-foot">
          <button class="btn btn-ghost" id="resMenu">🏠 Menu Utama</button>
          <span class="spacer"></span>
          <button class="btn btn-secondary" id="resReplay">🔄 Ulangi</button>
          <button class="btn btn-secondary" id="resMap">🗺️ Peta Dunia</button>
          <button class="btn btn-primary btn-lg" id="resNext">${nextLabel}</button>
        </div>
      </div></div>`;

      this.bind('#resMenu', () => app.actions.enterMenu());
      this.bind('#resReplay', () => app.actions.replayLevel());
      this.bind('#resMap', () => app.actions.openWorldMap(s.worldIndex));
      this.bind('#resNext', () => app.actions.afterResultNext());
    },

    // ------------------------------------------------------------
    // Game over
    // ------------------------------------------------------------
    render_gameover(params = {}) {
      const app = this.app;
      const s = params.summary || app.lastResult;
      if (!s) return;
      const world = WORLDS[s.worldIndex] || WORLDS[0];
      const tips = [];
      if (s.isBoss) tips.push('Saat bos lengah dan tulisan SERANG! muncul, dekati lalu gunakan kemampuan khusus. Hindari lingkaran merah dan garis peringatan!');
      else tips.push('Amati papan petunjuk, lalu sentuh sakelar simbol sesuai urutan. Jika salah, urutan akan diulang dari awal.');
      tips.push('Saat berlari, tekan S / ↓ untuk meluncur melewati celah sempit — kamu kebal saat meluncur! Injak kepala monster dari atas untuk mengalahkannya.');
      this.root.innerHTML = `<div class="screen modal-screen"><div class="modal narrow pop">
        <div class="gameover-panel">
          <div class="go-emoji">💫</div>
          <div class="go-title">PETUALANGAN GAGAL</div>
          <div class="go-sub">Nyawa semua pemain habis di <b class="gold">Dunia ${s.worldIndex + 1} • ${esc(s.levelName)}</b> (${esc(world.name)}).<br/>Jangan menyerah, pahlawan! Coba lagi dengan strategi baru.</div>
          <div class="go-stats">
            <div class="go-stat"><b>${s.totals.coins}</b>Koin</div>
            <div class="go-stat"><b>${s.totals.gems}</b>Permata</div>
            <div class="go-stat"><b>${s.totals.kills}</b>Monster</div>
            <div class="go-stat"><b>${s.totals.chests}</b>Peti</div>
            <div class="go-stat"><b>${fmtTime(s.time)}</b>Waktu</div>
            <div class="go-stat"><b>${s.missions.filter((m) => m.done).length}/${s.missions.length}</b>Misi</div>
          </div>
          <div class="go-tip">💡 <b>Tips:</b> ${tips.map(esc).join('<br/>💡 ')}</div>
        </div>
        <div class="modal-foot" style="justify-content:center">
          <button class="btn btn-ghost" id="goMenu">🏠 Menu Utama</button>
          <button class="btn btn-secondary" id="goMap">🗺️ Peta Dunia</button>
          <button class="btn btn-primary btn-lg" id="goRetry">🔄 Coba Lagi!</button>
        </div>
      </div></div>`;
      this.bind('#goRetry', () => app.actions.replayLevel());
      this.bind('#goMap', () => app.actions.openWorldMap(s.worldIndex));
      this.bind('#goMenu', () => app.actions.enterMenu());
    },

    // ------------------------------------------------------------
    // Arcade setup (2-4 players)
    // ------------------------------------------------------------
    collectArcadeDraft() {
      const d = this._arcDraft;
      if (!d) return null;
      this.root.querySelectorAll('input.arc-name[data-idx]').forEach((inp) => {
        const i = Number(inp.dataset.idx);
        if (d.players[i]) d.players[i].name = inp.value;
      });
      this.root.querySelectorAll('select.arc-char[data-idx]').forEach((sel) => {
        const i = Number(sel.dataset.idx);
        if (d.players[i]) d.players[i].charId = sel.value;
      });
      return d;
    },

    render_arcadeSetup(params = {}) {
      const app = this.app, pr = app.profile;
      const unlocked = getUnlockedCharacters(pr).filter((c) => c.unlocked);
      const src = params.draft || app.arcadeDraft || this._arcDraft;
      const count = Math.max(2, Math.min(6, Number(params.count ?? src?.count ?? 2)));
      const players = [];
      for (let i = 0; i < count; i++) {
        const prev = src?.players?.[i];
        let cid = prev?.charId;
        if (!unlocked.some((c) => c.id === cid)) {
          const fallbackIds = [app.chars.p1, app.chars.p2, 'rocky', 'zippy'];
          cid = unlocked.some((c) => c.id === fallbackIds[i]) ? fallbackIds[i] : unlocked[i % unlocked.length].id;
        }
        players.push({ name: prev?.name || `Pemain ${i + 1}`, charId: cid });
      }
      const draft = { count, players };
      this._arcDraft = draft;
      app.arcadeDraft = draft;

      const rows = players.map((p, i) => `<div class="arc-row p${i + 1}">
        <span class="arc-badge">P${i + 1}</span>
        <canvas class="arc-portrait" data-char="${p.charId}" width="88" height="88"></canvas>
        <input class="arc-name" data-idx="${i}" type="text" maxlength="12" value="${esc(p.name)}" placeholder="Nama Pemain ${i + 1}" aria-label="Nama pemain ${i + 1}" />
        <select class="arc-char" data-idx="${i}" aria-label="Karakter pemain ${i + 1}">
          ${unlocked.map((c) => `<option value="${c.id}" ${c.id === p.charId ? 'selected' : ''}>${c.name} — ${c.ability.name}</option>`).join('')}
        </select>
      </div>`).join('');

      const legend = ARCADE_TITLES.slice().reverse().map((t) => `<div class="tl-row"><span style="color:${t.color};font-weight:900">${t.icon} ${esc(t.name)}</span><b>${t.min > 0 ? `≥ ${fmtNum(t.min)} poin` : 'semua skor'}</b></div>`).join('');

      this.root.innerHTML = `<div class="screen modal-screen"><div class="modal wide pop">
        <div class="modal-head">
          <div>
            <div class="modal-title">🏆 ARCADE CHALLENGE</div>
            <div class="modal-sub">Kompetisi bergantian 2–6 pemain di satu perangkat. Setiap pemain mendapat tantangan hutan yang sama — skor tertinggi menjadi juara!</div>
          </div>
          <div class="brief-best" style="justify-content:flex-end"><span class="chip purple">👥 2–6 Pemain</span><span class="chip">⏳ ${ARCADE_CONFIG.timeLimit} detik / pemain</span></div>
        </div>
        <div class="modal-body">
          <div class="arcade-setup-grid">
            <div class="panel">
              <div class="section-label">👥 Jumlah Pemain</div>
              <div class="count-row">
                ${[2, 3, 4, 5, 6].map((n) => `<button class="count-pill ${n === count ? 'active' : ''}" data-count="${n}">${n}</button>`).join('')}
                <span class="muted" style="font:700 12px var(--body)">pemain akan bergiliran</span>
              </div>
              <div class="section-label">📝 Nama &amp; Karakter</div>
              ${rows}
              <button class="btn btn-primary btn-wide btn-lg" id="arcStart" style="margin-top:4px">▶ Mulai Arcade Challenge!</button>
              <div class="muted" style="font:700 11px var(--body);margin-top:7px;text-align:center">Tidak ada taruhan atau pembelian acak. Hanya keseruan dan skor!</div>
            </div>
            <div>
              <div class="panel rules-card">
                <h4>🎯 Aturan Jungle Rush</h4>
                <div class="rule-li"><span class="dot">•</span><span>Selesaikan tantangan hutan yang sama: kumpulkan koin, permata, peti, dan relik tersembunyi.</span></div>
                <div class="rule-li"><span class="dot">•</span><span>Waktu <b>${ARCADE_CONFIG.timeLimit} detik</b>. Capai portal sebelum waktu habis untuk bonus selesai <b>+800</b> dan bonus sisa waktu ×10.</span></div>
                <div class="rule-li"><span class="dot">•</span><span>Koin ×20 • Permata/peti/relik = harta • Monster ×150 • Nyawa tersisa ×100.</span></div>
                <div class="rule-li"><span class="dot">•</span><span>Kontrol: WASD atau panah — W/↑ lompat, S/↓ aksi (saat lari = meluncur, saat diam = kemampuan). Di tablet/ponsel, gunakan tombol sentuh di layar.</span></div>
                <div class="rule-li"><span class="dot">•</span><span>Papan peringkat bersifat <b>lokal</b> di perangkat ini, bukan multiplayer online.</span></div>
              </div>
              <div class="panel rules-card" style="margin-top:8px">
                <h4>🏅 Gelar Arcade</h4>
                <div class="title-legend">${legend}</div>
              </div>
            </div>
          </div>
        </div>
        <div class="modal-foot">
          <button class="btn btn-ghost" id="arcBack">← Menu Utama</button>
          <span class="spacer"></span>
          <button class="btn btn-secondary" id="arcRemote">📱 Main Jarak Jauh</button>
          <button class="btn btn-secondary" id="arcScores">🏅 Papan Skor</button>
          <button class="btn btn-primary" id="arcStart2">▶ Mulai!</button>
        </div>
      </div></div>`;

      const start = () => {
        const d = this.collectArcadeDraft();
        const clean = {
          count: d.count,
          players: d.players.slice(0, d.count).map((p, i) => ({ name: (p.name || '').trim().slice(0, 12) || `Pemain ${i + 1}`, charId: p.charId }))
        };
        app.actions.startArcadeSession(clean);
      };
      this.bind('.count-pill', (el) => {
        const d = this.collectArcadeDraft();
        const nextCount = Number(el.dataset.count);
        d.count = nextCount;
        while (d.players.length < nextCount) d.players.push({ name: `Pemain ${d.players.length + 1}`, charId: unlocked[d.players.length % unlocked.length].id });
        app.actions.openArcadeSetup({ count: nextCount, players: d.players.slice(0, nextCount) });
      });
      this.bind('input.arc-name', (el) => {
        const i = Number(el.dataset.idx);
        if (this._arcDraft.players[i]) this._arcDraft.players[i].name = el.value;
      }, 'input');
      this.bind('select.arc-char', (el) => {
        const i = Number(el.dataset.idx);
        if (this._arcDraft.players[i]) this._arcDraft.players[i].charId = el.value;
        const row = el.closest('.arc-row');
        const cv = row ? row.querySelector('canvas.arc-portrait') : null;
        if (cv) { cv.dataset.char = el.value; paintIcons(cv.parentElement); }
      }, 'change');
      this.bind('#arcStart', start);
      this.bind('#arcStart2', start);
      this.bind('#arcScores', () => app.actions.openScoreboard('arcade', this._arcDraft));
      this.bind('#arcRemote', () => app.actions.openRemote());
      this.bind('#arcBack', () => app.actions.enterMenu());
    },

    // ------------------------------------------------------------
    // Arcade turn ready screen
    // ------------------------------------------------------------
    render_arcadeReady(params = {}) {
      const app = this.app;
      const ar = app.arcade;
      if (!ar.players || !ar.players.length) { app.actions.openArcadeSetup(); return; }
      const index = params.index ?? ar.index ?? 0;
      const n = ar.players.length;
      const player = ar.players[index];
      const ch = getCharacter(player.charId);
      this.root.innerHTML = `<div class="screen modal-screen"><div class="modal medium pop">
        <div class="modal-head">
          <div>
            <div class="modal-title">🏆 ARCADE CHALLENGE</div>
            <div class="modal-sub">Giliran pemain ${index + 1} dari ${n} • Tantangan: <b class="gold">Jungle Rush</b> (${ARCADE_CONFIG.timeLimit} detik)</div>
          </div>
          <div class="brief-best" style="justify-content:flex-end"><span class="chip purple">⏳ ${ARCADE_CONFIG.timeLimit} detik</span><span class="chip">🎯 Target 2.500+</span></div>
        </div>
        <div class="modal-body">
          <div class="arcade-ready">
            <canvas class="ready-art" data-char="${ch.id}" width="460" height="480"></canvas>
            <div class="ar-info">
              <div class="ar-kicker">Sekarang giliran</div>
              <div class="ar-name">${esc(player.name)}</div>
              <div class="ar-char">${ch.name} — ${ch.title} • ✦ ${ch.ability.name}</div>
              <div class="ar-desc">${esc(ch.ability.desc)}</div>
              <div class="ar-desc">Kumpulkan koin, permata, peti, dan relik tersembunyi; kalahkan monster; lalu capai portal sebelum waktu habis. Skor tertinggi menjadi juara!</div>
              <div class="ar-facts">
                <span class="chip gold">💰 Koin ×20</span>
                <span class="chip cyan">💎 Harta = permata, peti, relik</span>
                <span class="chip">👾 Monster ×150</span>
                <span class="chip">🏁 Selesai +800</span>
                <span class="chip">❤️ Nyawa ×100</span>
              </div>
              <div class="ctrl-col" style="margin-top:9px">
                <div class="cc-t">KONTROL</div>
                <div class="ctrl-line">${key('A')}${key('D')} / ${key('←')}${key('→')} gerak • ${key('W')} / ${key('↑')} lompat</div>
                <div class="ctrl-line">${key('S')} / ${key('↓')} saat lari = meluncur • saat diam = ${ch.ability.name}</div>
              </div>
            </div>
          </div>
        </div>
        <div class="modal-foot">
          <button class="btn btn-ghost" id="arCancel">← Batalkan Sesi</button>
          <span class="spacer"></span>
          <span class="muted" style="font:700 12px var(--body)">Tekan <span class="key">Enter</span> untuk mulai</span>
          <button class="btn btn-primary btn-lg" id="arGo">▶ Mulai, ${esc(player.name)}!</button>
        </div>
      </div></div>`;
      this.bind('#arCancel', () => app.actions.cancelArcadeSession(true));
      this.bind('#arGo', () => app.actions.beginArcadeRun());
    },

    // ------------------------------------------------------------
    // Arcade result per player
    // ------------------------------------------------------------
    render_arcadeResult(params = {}) {
      const app = this.app;
      const s = params.summary;
      if (!s) return;
      const ar = app.arcade;
      const index = params.index ?? ar.index ?? 0;
      const n = ar.players.length;
      const ch = getCharacter(s.charId);
      const nextPlayer = ar.players[index + 1];
      const bd = s.breakdown;
      const st = s.stats;
      const doneMissions = (s.missions || []).filter((m) => m.done).length;
      const titleStyle = `color:${s.title.color};border-color:${s.title.color};background:rgba(10,7,28,0.55)`;
      const line = (label, value, plus = true) => `<div class="breakdown-row ${plus && value > 0 ? 'plus' : ''}"><span>${label}</span><b>+${fmtNum(value)}</b></div>`;
      const statusText = s.completed ? '🏁 Tantangan selesai — portal tercapai!' : '⏳ Tantangan belum selesai — waktu atau nyawa habis.';
      this.root.innerHTML = `<div class="screen modal-screen"><div class="modal wide pop">
        <div class="modal-head">
          <div>
            <div class="modal-title">${s.completed ? '🏁 TANTANGAN SELESAI!' : '⏳ WAKTU HABIS!'}</div>
            <div class="modal-sub">Hasil pemain ${index + 1} dari ${n} • Arcade Challenge: Jungle Rush</div>
          </div>
          <div class="brief-best" style="justify-content:flex-end"><span class="chip">⏳ ${ARCADE_CONFIG.timeLimit} detik</span><span class="chip purple">🏆 ${n} pemain bergiliran</span></div>
        </div>
        <div class="modal-body">
          <div class="arcade-score-hero">
            <canvas data-char="${ch.id}" width="156" height="156"></canvas>
            <div class="ash-main">
              <div class="ash-name">${esc(s.name)} <span class="muted" style="font:700 14px var(--body)">• ${ch.name}</span></div>
              <div class="ash-status ${s.completed ? '' : 'fail'}">${statusText}</div>
              <div class="arcade-title-badge" style="${titleStyle}">${s.title.icon} ${esc(s.title.name)}</div>
            </div>
            <div class="ash-score"><div class="s-k">Total Skor</div><div class="s-v">${fmtNum(s.score)}</div></div>
          </div>
          <div class="arcade-result-grid">
            <div class="panel">
              <div class="section-label">🧮 Rincian Skor</div>
              ${line('🪙 Koin emas (' + st.coins + ' × 20)', bd.coins)}
              ${line('💎 Harta karun (permata, peti, relik, sahabat)', bd.treasure)}
              ${line('👾 Monster dikalahkan (' + st.kills + ' × 150)', bd.battle)}
              ${line('🏁 Bonus keberhasilan', bd.finish)}
              ${line('⏳ Bonus sisa waktu (' + fmtTime(st.timeLeft) + ' × 10)', bd.time)}
              ${line('❤️ Bonus nyawa (' + st.lives + ' × 100)', bd.lives)}
              <div class="breakdown-row"><span><b>Total Skor</b></span><b style="color:#7df3ff;font-size:18px">${fmtNum(s.score)}</b></div>
            </div>
            <div class="panel">
              <div class="section-label">📊 Statistik Tantangan</div>
              <div class="arcade-stat-chips" style="margin-bottom:8px">
                <span class="chip">${iconTag('coin', 14)} ${st.coins} koin</span>
                <span class="chip">${iconTag('gem', 14)} ${st.gems} permata</span>
                <span class="chip">🎒 ${st.chests} peti</span>
                <span class="chip">🏺 Relik ${st.hidden}/1</span>
                <span class="chip">🐾 Sahabat ${st.rescue}/1</span>
                <span class="chip">👾 ${st.kills} monster</span>
                <span class="chip">❤️ ${st.lives} nyawa</span>
                <span class="chip">⏱ ${fmtTime(st.time)}</span>
              </div>
              <div class="res-banner cyan">🎯 Misi selesai: <b>${doneMissions}/${(s.missions || []).length}</b> — kumpulkan lebih banyak harta dan selesaikan portal untuk skor lebih tinggi!</div>
              <div class="section-label" style="margin-top:8px">🏅 Ambang Gelar</div>
              <div class="arcade-stat-chips">${ARCADE_TITLES.slice().reverse().map((t) => `<span class="chip" style="color:${t.color};border-color:${t.color};background:rgba(10,7,28,0.5);${t.name === s.title.name ? 'box-shadow:0 0 12px currentColor' : ''}">${t.icon} ${esc(t.name)}${t.min > 0 ? ` ≥ ${fmtNum(t.min)}` : ''}</span>`).join('')}</div>
            </div>
          </div>
        </div>
        <div class="modal-foot">
          <span class="muted" style="font:700 12px var(--body)">${nextPlayer ? `Skor ${esc(s.name)} tersimpan. Bersiap untuk giliran ${esc(nextPlayer.name)}!` : 'Semua pemain sudah bermain. Saatnya menentukan juara!'}</span>
          <span class="spacer"></span>
          <button class="btn btn-primary btn-lg" id="arNext">${nextPlayer ? `Giliran ${esc(nextPlayer.name)} →` : 'Lihat Juara & Papan Skor →'}</button>
        </div>
      </div></div>`;
      this.bind('#arNext', () => app.actions.nextArcadePlayer());
    },

    // ------------------------------------------------------------
    // Arcade final: podium + local leaderboard
    // ------------------------------------------------------------
    render_arcadeFinal(params = {}) {
      const app = this.app, pr = app.profile;
      const sessionId = app.arcade.sessionId;
      const results = (params.results || app.arcade.results || []).slice().sort((a, b) => b.score - a.score);
      if (!results.length) { app.actions.enterMenu(); return; }
      const winner = results[0];
      const top3 = results.slice(0, 3);

      const podium = top3.map((rec, i) => {
        const ch = getCharacter(rec.charId);
        return `<div class="podium-col p${i + 1}">
          <canvas data-char="${ch.id}" width="128" height="128"></canvas>
          <div class="podium-name">${esc(rec.name)}</div>
          <div class="podium-title" style="color:${rec.title.color}">${rec.title.icon} ${esc(rec.title.name)}</div>
          <div class="podium-block"><span>${i === 0 ? '🥇' : i === 1 ? '🥈' : '🥉'} #${i + 1}</span><span class="p-score">${fmtNum(rec.score)} poin</span></div>
        </div>`;
      }).join('');

      const board = [...pr.arcadeScores].sort((a, b) => b.score - a.score).slice(0, 10);
      const rows = board.map((rec, i) => {
        const title = typeof rec.title === 'string' ? { name: rec.title, color: '#ffe27a', icon: '💎' } : (rec.title || { name: 'Treasure Hunter', color: '#ffe9a8', icon: '💎' });
        const ch = getCharacter(rec.charId);
        const rank = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : String(i + 1);
        return `<tr class="${i === 0 ? 'top1' : ''} ${sessionId && rec.sessionId === sessionId ? 'me' : ''}">
          <td class="rank">${rank}</td>
          <td><b>${esc(rec.name)}</b>${rec.date ? `<div style="font:700 10px var(--body);color:var(--muted)">${esc(rec.date)}</div>` : ''}</td>
          <td>${ch.name}</td>
          <td><span class="chip" style="color:${title.color};border-color:${title.color};background:rgba(10,7,28,0.5)">${title.icon || '💎'} ${esc(title.name)}</span></td>
          <td class="sc">${fmtNum(rec.score)}</td>
        </tr>`;
      }).join('');

      const ties = results.filter((r) => r.score === winner.score);
      this.root.innerHTML = `<div class="screen modal-screen"><div class="modal wide pop">
        <div class="modal-head">
          <div>
            <div class="modal-title">🏆 ${ties.length > 1 ? 'SERI DI PUNCAK!' : `${esc(winner.name)} JUARA!`}</div>
            <div class="modal-sub">Sesi Arcade Challenge selesai • ${results.length} pemain • ${ties.length > 1 ? 'Beberapa pemain meraih skor tertinggi yang sama!' : `Skor tertinggi ${fmtNum(winner.score)} poin — gelar ${winner.title.name}!`}</div>
          </div>
          <div class="brief-best" style="justify-content:flex-end"><span class="chip gold">🥇 ${fmtNum(winner.score)} poin</span><span class="chip purple">👥 ${results.length} pemain</span></div>
        </div>
        <div class="modal-body">
          <div class="podium">${podium}</div>
          ${params.newly && params.newly.length ? `<div class="res-banner gold" style="margin-bottom:8px">🎖️ Pencapaian baru: ${params.newly.map((a) => esc(a.name)).join(', ')} — hadiah XP &amp; koin sudah ditambahkan!</div>` : ''}
          <div class="section-label">🏅 Papan Peringkat Lokal (10 teratas)</div>
          <table class="score-table">
            <thead><tr><th>#</th><th>Pemain</th><th>Karakter</th><th>Gelar</th><th style="text-align:right">Skor</th></tr></thead>
            <tbody>${rows}</tbody>
          </table>
        </div>
        <div class="modal-foot">
          <button class="btn btn-ghost" id="afMenu">🏠 Menu Utama</button>
          <span class="spacer"></span>
          <button class="btn btn-secondary" id="afAgain">🔄 Arcade Lagi</button>
          <button class="btn btn-primary btn-lg" id="afDone">Selesai →</button>
        </div>
      </div></div>`;
      this.bind('#afMenu', () => app.actions.enterMenu());
      this.bind('#afDone', () => app.actions.enterMenu());
      this.bind('#afAgain', () => app.actions.openArcadeSetup({ count: app.arcade.players.length, players: app.arcade.players }));
    }
  });
}
