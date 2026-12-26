// ============================================================
// GameRun results - win / lose / arcade scoring and medal logic
// ============================================================
import { REWARD_TIERS, getArcadeTitle, getCharacter } from './data.js';

export function installResults(GameRun) {
  Object.assign(GameRun.prototype, {
    finishLevel(p) {
      if (this.state !== 'playing' || this.ended) return;
      this.finished = true;
      this.state = 'winning';
      this.winTimer = this.arcade ? 1.25 : 1.8;
      this.updateMissions();
      for (const pl of this.players) {
        if (!pl.out) { pl.invuln = 99; pl.vx = 0; pl.slideTimer = 0; pl.abilityActive = 0; }
      }
      this.playSfx('victory');
      for (const pl of this.players) {
        if (pl.out) continue;
        this.spawnParticles(pl.x, pl.y - 60, { count: 26, colors: ['#ffe27a', '#ff8ad8', '#7df3ff', '#a8ff9b', '#ffffff'], speed: 360, life: 1.2, gravity: 360, type: 'confetti', size: 7 });
      }
      this.announce(this.arcade ? 'TANTANGAN SELESAI!' : 'PETUALANGAN SELESAI!', this.arcade ? 'Menghitung skor...' : 'Menghitung harta dan medali...', '#ffe27a', 1.8);
    },

    goGameOver(reason = 'lives') {
      if (this.state !== 'playing' || this.ended) return;
      if (this.arcade) {
        this.finalizeOutcome('failed');
        return;
      }
      this.state = 'gameover';
      this.finished = false;
      this.gameOverTimer = 0.85;
      this.playSfx('defeat_jingle');
      this.updateMissions();
    },

    finalizeOutcome(kind) {
      if (this.ended) return;
      this.ended = true;
      let res;
      if (this.arcade) res = this.buildArcadeResult(kind === 'complete');
      else if (kind === 'complete') res = this.buildCompleteResult();
      else res = this.buildGameOverResult();
      this.result = res;
      if (!this.arcade && this.audio) this.audio.setMusic(this.theme);
      if (this.callbacks && this.callbacks.onEnd) this.callbacks.onEnd(res);
    },

    buildCompleteResult() {
      this.updateMissions();
      const totals = this.getTotals();
      const side = this.missions.filter((m) => !m.isMain);
      const main = this.missions.filter((m) => m.isMain);
      const sideDone = side.filter((m) => m.done).length;
      const mainDone = main.filter((m) => m.done).length;
      const noLifeLost = this.players.every((p) => p.lives === 3);
      const allAlive = this.players.every((p) => !p.out);
      const bossCleared = !!(this.arena && this.arena.cleared);
      const treasure = totals.coins * 10 + totals.gems * 50 + totals.chests * 75 + (this.hiddenFound ? 200 : 0) + (this.animalFreed ? 100 : 0);
      const battle = totals.kills * 100 + (bossCleared ? 500 : 0);
      const par = this.levelDef.parTime || 150;
      const timeBonus = Math.max(0, Math.min(600, Math.round((par - this.time) * 5)));
      const teamwork = this.coop && allAlive ? 300 : 0;
      const reviveBonus = totals.revives * 150;
      const lifeBonus = totals.lives * 150 + teamwork + reviveBonus;
      const missionBonus = sideDone * 75 + mainDone * 25;
      const score = treasure + battle + timeBonus + lifeBonus + missionBonus;

      let rating = 25;
      rating += side.length ? (sideDone / side.length) * 40 : 40;
      rating += Math.min(1, totals.coins / 25) * 10;
      rating += Math.min(1, totals.gems / 3) * 10;
      rating += this.hiddenFound ? 5 : 0;
      rating += this.animalFreed ? 5 : 0;
      rating += noLifeLost ? 5 : 0;
      rating += this.coop && allAlive ? 5 : 0;
      rating = Math.max(0, Math.min(100, Math.round(rating)));
      const medal = REWARD_TIERS.find((t) => rating >= t.min) || REWARD_TIERS[REWARD_TIERS.length - 1];

      const sideCoins = side.reduce((s, m) => s + (m.done ? m.reward.coins : 0), 0);
      const sideXp = side.reduce((s, m) => s + (m.done ? m.reward.xp : 0), 0);
      const mainCoins = main.reduce((s, m) => s + (m.done ? m.reward.coins : 0), 0);
      const mainXp = main.reduce((s, m) => s + (m.done ? m.reward.xp : 0), 0);
      const firstClear = !(this.profile && this.profile.levels && this.profile.levels[this.levelId] && this.profile.levels[this.levelId].cleared);
      const medalCoins = { bronze: 25, silver: 60, gold: 120, legendary: 250 }[medal.id] || 25;
      const rewards = {
        coins: sideCoins + mainCoins + medalCoins + (firstClear ? 60 : 0),
        gems: totals.gems,
        xp: sideXp + mainXp + Math.round(score * 0.1) + (firstClear ? 100 : 0),
        medalCoins, firstClear, sideCoins, mainCoins
      };

      const bossId = this.boss ? this.boss.id : null;
      const newBoss = bossId ? !(this.profile && this.profile.bosses && this.profile.bosses[bossId]) : false;
      let unlockedWorld = null;
      if (this.isBossLevel && bossCleared && this.worldIndex + 1 < 7) unlockedWorld = this.worldIndex + 1; // 0-based index of newly unlocked world

      return {
        type: 'complete', arcade: false, mode: this.mode, coop: this.coop,
        levelId: this.levelId, levelName: this.levelName, en: this.levelDef.en,
        worldIndex: this.worldIndex, levelIndex: this.levelIndex, isBoss: this.isBossLevel,
        theme: this.theme, difficulty: this.level.difficulty, bossId, bossName: this.boss ? this.boss.name : null,
        bossCleared, newBoss, unlockedWorld,
        time: this.time, parTime: par, totals, noLifeLost, allAlive, hiddenFound: this.hiddenFound,
        hiddenItemId: this.hiddenFound ? this.level.hidden.itemId : null,
        animalFreed: this.animalFreed,
        sideDone, sideTotal: side.length, mainDone, mainTotal: main.length,
        missions: this.missions.map((m) => ({ ...m, reward: { ...m.reward } })),
        medal: { id: medal.id, name: medal.name, color: medal.color, icon: medal.icon }, rating,
        score, breakdown: { treasure, battle, time: timeBonus, lives: lifeBonus, teamwork, reviveBonus, missions: missionBonus },
        rewards, collectedItems: { ...this.collectedItems },
        players: this.players.map((p) => ({
          slot: p.slot, charId: p.charId, charName: p.char.name, name: p.name, lives: p.out ? 0 : p.lives,
          hp: p.hp, out: p.out, stats: { ...p.stats }
        }))
      };
    },

    buildGameOverResult() {
      const totals = this.getTotals();
      return {
        type: 'gameover', arcade: false, reason: 'Semua pemain kehabisan nyawa.', mode: this.mode, coop: this.coop,
        levelId: this.levelId, levelName: this.levelName, worldIndex: this.worldIndex, levelIndex: this.levelIndex,
        isBoss: this.isBossLevel, theme: this.theme, time: this.time, totals,
        missions: this.missions.map((m) => ({ ...m, reward: { ...m.reward } })),
        players: this.players.map((p) => ({ slot: p.slot, charId: p.charId, charName: p.char.name, name: p.name, out: p.out, stats: { ...p.stats } })),
        collectedItems: {}
      };
    },

    buildArcadeResult(completed) {
      const p = this.players[0];
      const totals = this.getTotals();
      const treasure = totals.gems * 100 + totals.chests * 125 + (this.hiddenFound ? 300 : 0) + (this.animalFreed ? 200 : 0);
      const battle = totals.kills * 150;
      const coinScore = totals.coins * 20;
      const finishBonus = completed ? 800 : 0;
      const timeBonus = completed ? Math.max(0, Math.round(this.timeLeft) * 10) : 0;
      const lifeBonus = (p.out ? 0 : p.lives) * 100;
      const score = coinScore + treasure + battle + finishBonus + timeBonus + lifeBonus;
      const title = getArcadeTitle(score);
      return {
        type: 'arcade', arcade: true, completed, name: p.name, charId: p.charId, charName: p.char.name,
        levelId: 'arcade', levelName: 'Jungle Rush', time: this.time, timeLimit: 90,
        score, title: { name: title.name, color: title.color, icon: title.icon },
        breakdown: { coins: coinScore, treasure, battle, finish: finishBonus, time: timeBonus, lives: lifeBonus },
        stats: {
          coins: totals.coins, gems: totals.gems, kills: totals.kills, chests: totals.chests,
          hidden: totals.hidden, rescue: totals.rescue, treasure: totals.gems + totals.chests * 2 + totals.hidden * 3 + totals.rescue * 2,
          lives: p.out ? 0 : p.lives, timeLeft: Math.max(0, this.timeLeft), time: this.time
        },
        missions: this.missions.map((m) => ({ ...m, reward: { ...m.reward } }))
      };
    },

    // Quick helpers used by the debug console and automated smoke tests.
    debugSolveGate() {
      const pz = this.level.puzzle;
      if (!pz || pz.type === 'boss') return;
      if (pz.keyRequired) {
        pz.keyFound = true;
        if (this.level.keyPickup) this.level.keyPickup.taken = true;
        if (this.level.door) this.level.door.showKey = false;
      }
      for (const sw of this.level.switches) sw.on = true;
      pz.progress = pz.sequence.length;
      this.openDoor(null);
    }
  });
}
