// ============================================================
// Audio - a tiny WebAudio synth: layered adventure music + SFX
// No external audio files are needed.
// ============================================================

const midiToFreq = (m) => 440 * Math.pow(2, (m - 69) / 12);

const TRACKS = {
  adventure: {
    tempo: 112, root: 60, wave: 'triangle', bassWave: 'triangle', leadWave: 'sine',
    scale: [0, 2, 4, 7, 9, 12, 14, 16], prog: [0, 5, 3, 4], arp: [0, 2, 4, 2, 5, 4, 2, 1], drums: 'light', swing: 0.04
  },
  jungle: {
    tempo: 106, root: 62, wave: 'triangle', bassWave: 'sine', leadWave: 'triangle',
    scale: [0, 2, 4, 7, 9, 12, 14, 16], prog: [0, 3, 5, 4], arp: [0, 2, 4, 5, 4, 2, 3, 1], drums: 'tribal', swing: 0.06
  },
  desert: {
    tempo: 98, root: 57, wave: 'triangle', bassWave: 'sine', leadWave: 'triangle',
    scale: [0, 1, 4, 5, 7, 8, 11, 12], prog: [0, 3, 1, 4], arp: [0, 2, 3, 4, 3, 2, 1, 0], drums: 'tribal', swing: 0.03
  },
  ice: {
    tempo: 100, root: 67, wave: 'sine', bassWave: 'triangle', leadWave: 'sine',
    scale: [0, 2, 4, 7, 9, 11, 12, 14], prog: [0, 4, 5, 3], arp: [4, 2, 0, 2, 5, 4, 2, 0], drums: 'light', swing: 0.02
  },
  dragon: {
    tempo: 128, root: 50, wave: 'sawtooth', bassWave: 'triangle', leadWave: 'square',
    scale: [0, 2, 3, 5, 7, 8, 10, 12], prog: [0, 5, 3, 4], arp: [0, 2, 4, 2, 5, 4, 2, 3], drums: 'rock', swing: 0
  },
  sea: {
    tempo: 86, root: 60, wave: 'sine', bassWave: 'sine', leadWave: 'sine',
    scale: [0, 2, 4, 7, 9, 11, 12, 14], prog: [0, 3, 5, 4], arp: [0, 1, 2, 4, 3, 2, 1, 0], drums: 'soft', swing: 0.03
  },
  castle: {
    tempo: 94, root: 53, wave: 'triangle', bassWave: 'triangle', leadWave: 'sine',
    scale: [0, 1, 3, 5, 7, 8, 10, 12], prog: [0, 5, 2, 4], arp: [0, 2, 1, 3, 2, 4, 3, 1], drums: 'spooky', swing: 0.05
  },
  temple: {
    tempo: 114, root: 55, wave: 'triangle', bassWave: 'sine', leadWave: 'triangle',
    scale: [0, 2, 3, 7, 8, 10, 12, 14], prog: [0, 1, 5, 4], arp: [0, 2, 4, 3, 5, 4, 2, 1], drums: 'tribal', swing: 0.04
  },
  boss: {
    tempo: 148, root: 45, wave: 'square', bassWave: 'sawtooth', leadWave: 'square',
    scale: [0, 2, 3, 5, 7, 8, 11, 12], prog: [0, 5, 3, 6], arp: [0, 2, 4, 5, 4, 2, 3, 1], drums: 'rock', swing: 0
  },
  arcade: {
    tempo: 134, root: 64, wave: 'square', bassWave: 'triangle', leadWave: 'square',
    scale: [0, 2, 4, 7, 9, 12, 14, 16], prog: [0, 4, 5, 3], arp: [0, 2, 4, 2, 5, 4, 2, 1], drums: 'rock', swing: 0
  }
};

export const MUSIC_THEMES = Object.keys(TRACKS);

export class SoundManager {
  constructor(settings) {
    this.settings = settings || { music: true, sfx: true, master: 0.65, musicVol: 0.5, sfxVol: 0.75 };
    this.ctx = null;
    this.masterGain = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.noiseBuffer = null;
    this.theme = 'adventure';
    this.timer = null;
    this.step = 0;
    this.nextNoteTime = 0;
    this.playing = false;
  }

  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.masterGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.musicGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
      // Soft echo bus for music sparkle.
      this.musicDelay = this.ctx.createDelay(0.6);
      this.musicDelay.delayTime.value = 0.26;
      this.musicFeedback = this.ctx.createGain();
      this.musicFeedback.gain.value = 0.18;
      this.musicDelay.connect(this.musicFeedback);
      this.musicFeedback.connect(this.musicDelay);
      this.musicDelay.connect(this.musicGain);
      this.applySettings();
      this.buildNoise();
      if (this.settings.music) this.startMusic(this.theme);
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    } catch {
      this.ctx = null;
    }
  }

  buildNoise() {
    if (!this.ctx) return;
    const len = Math.floor(this.ctx.sampleRate * 0.6);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    this.noiseBuffer = buf;
  }

  applySettings() {
    if (!this.ctx) return;
    const s = this.settings;
    this.masterGain.gain.value = s.master ?? 0.65;
    this.musicGain.gain.value = s.music ? (s.musicVol ?? 0.5) : 0;
    this.sfxGain.gain.value = s.sfx ? (s.sfxVol ?? 0.75) : 0;
    if (!s.music && this.playing) this.stopMusic();
    else if (s.music && !this.playing && this.ctx) this.startMusic(this.theme);
  }

  updateSettings(settings) {
    this.settings = settings;
    this.applySettings();
  }

  startMusic(theme) {
    if (!this.ctx) return;
    const def = TRACKS[theme] || TRACKS.adventure;
    this.theme = theme;
    this.stopMusic();
    this.playing = true;
    this.trackDef = def;
    this.step = 0;
    this.nextNoteTime = this.ctx.currentTime + 0.08;
    this.timer = setInterval(() => this.scheduler(), 70);
  }

  stopMusic() {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    this.playing = false;
  }

  setMusic(theme) {
    const next = TRACKS[theme] ? theme : 'adventure';
    if (this.theme === next && this.playing) return;
    this.theme = next;
    if (this.ctx && this.settings.music) this.startMusic(next);
  }

  scheduler() {
    if (!this.ctx || !this.playing) return;
    const def = this.trackDef;
    const stepDur = 60 / def.tempo / 4; // sixteenth notes
    while (this.nextNoteTime < this.ctx.currentTime + 0.24) {
      this.scheduleStep(this.step, this.nextNoteTime, stepDur, def);
      this.step++;
      this.nextNoteTime += stepDur;
    }
  }

  scheduleStep(step, time, stepDur, def) {
    // 64-step (4 bar) loop; each bar has 16 sixteenth steps.
    const bar = Math.floor(step / 16) % 4;
    const s = step % 16;
    const chordDeg = def.prog[bar];
    const chordRoot = def.root + def.scale[chordDeg % def.scale.length];
    const swing = s % 2 === 1 ? def.swing * stepDur : 0;

    // Bass: root notes on 1, 3 (and a pickup).
    if (s === 0 || s === 8) {
      this.musicNote(midiToFreq(chordRoot - 24), time, stepDur * 2.6, def.bassWave, 0.16, 0.02, true);
    } else if (s === 6 || s === 14) {
      this.musicNote(midiToFreq(chordRoot - 24 + (s === 14 ? 7 : 12)), time, stepDur * 1.3, def.bassWave, 0.09, 0.02, true);
    }

    // Arpeggio pattern every other step; octave up for sparkle.
    if (s % 2 === 0) {
      const idx = def.arp[(s / 2 + bar * 2) % def.arp.length];
      const note = def.root + 12 + def.scale[idx % def.scale.length];
      this.musicNote(midiToFreq(note), time + swing, stepDur * 2.2, def.wave, 0.075, 0.08, true, true);
    }
    if (s === 3 || s === 11) {
      const idx = def.arp[(s + bar) % def.arp.length];
      const note = def.root + 24 + def.scale[(idx + 2) % def.scale.length];
      this.musicNote(midiToFreq(note), time + swing, stepDur * 1.6, def.leadWave, 0.045, 0.12, true, true);
    }

    // Melody flourish each 2 bars.
    const phrase = [
      [0, 2, 4, 3, 2, 1], [0, 2, 5, 4, 2, 0], [1, 2, 4, 5, 4, 2], [0, 4, 3, 2, 4, 5]
    ][bar % 4];
    const stepIndex = s - 8;
    if (stepIndex >= 0 && stepIndex % 2 === 1) {
      const k = Math.floor(stepIndex / 2) % phrase.length;
      const note = def.root + 12 + def.scale[(chordDeg + phrase[k]) % def.scale.length];
      this.musicNote(midiToFreq(note), time + swing, stepDur * 3.0, def.leadWave, 0.055, 0.14, true, true);
    }

    // Percussion
    const d = def.drums;
    const kickSteps = d === 'rock' ? [0, 4, 8, 12, 14] : d === 'tribal' ? [0, 3, 8, 10, 14] : d === 'soft' ? [0, 8] : d === 'spooky' ? [0, 10] : [0, 8];
    if (kickSteps.includes(s)) this.musicPerc('kick', time, d === 'rock' ? 0.22 : 0.16);
    const snareSteps = d === 'rock' ? [4, 12] : d === 'tribal' ? [4, 12, 15] : d === 'light' ? [4, 12] : [];
    if (snareSteps.includes(s)) this.musicPerc('snare', time, d === 'rock' ? 0.12 : 0.08);
    if (d === 'tribal' && (s === 2 || s === 6 || s === 11 || s === 13)) this.musicPerc('tom', time, 0.08);
    if (d !== 'soft' && s % 2 === 0) this.musicPerc('hat', time, 0.035);
    if (d === 'soft' && s % 4 === 2) this.musicPerc('hat', time, 0.02);
  }

  musicNote(freq, time, dur, wave, vol, attack = 0.02, echo = false, vibrato = false) {
    if (!this.ctx) return;
    try {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = wave;
      osc.frequency.setValueAtTime(freq, time);
      if (vibrato) {
        const lfo = this.ctx.createOscillator();
        const lfoG = this.ctx.createGain();
        lfo.frequency.value = 5.5;
        lfoG.gain.value = freq * 0.004;
        lfo.connect(lfoG);
        lfoG.connect(osc.frequency);
        lfo.start(time);
        lfo.stop(time + dur + 0.05);
      }
      g.gain.setValueAtTime(0.0001, time);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), time + attack);
      g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
      osc.connect(g);
      g.connect(this.musicGain);
      if (echo && this.musicDelay) g.connect(this.musicDelay);
      osc.start(time);
      osc.stop(time + dur + 0.05);
    } catch { /* audio is best-effort */ }
  }

  musicPerc(kind, time, vol) {
    if (!this.ctx) return;
    try {
      if (kind === 'kick') {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(140, time);
        osc.frequency.exponentialRampToValueAtTime(45, time + 0.12);
        g.gain.setValueAtTime(vol, time);
        g.gain.exponentialRampToValueAtTime(0.001, time + 0.16);
        osc.connect(g); g.connect(this.musicGain);
        osc.start(time); osc.stop(time + 0.18);
      } else if (kind === 'hat' || kind === 'snare') {
        if (!this.noiseBuffer) return;
        const src = this.ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        const filt = this.ctx.createBiquadFilter();
        filt.type = kind === 'hat' ? 'highpass' : 'bandpass';
        filt.frequency.value = kind === 'hat' ? 6500 : 1700;
        const g = this.ctx.createGain();
        const dur = kind === 'hat' ? 0.035 : 0.12;
        g.gain.setValueAtTime(vol, time);
        g.gain.exponentialRampToValueAtTime(0.001, time + dur);
        src.connect(filt); filt.connect(g); g.connect(this.musicGain);
        src.start(time); src.stop(time + dur + 0.02);
      } else if (kind === 'tom') {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(180, time);
        osc.frequency.exponentialRampToValueAtTime(95, time + 0.1);
        g.gain.setValueAtTime(vol, time);
        g.gain.exponentialRampToValueAtTime(0.001, time + 0.13);
        osc.connect(g); g.connect(this.musicGain);
        osc.start(time); osc.stop(time + 0.15);
      }
    } catch { /* ignore */ }
  }

  tone(freq, dur, type = 'sine', vol = 0.2, slideTo = null, delay = 0, bus = 'sfx') {
    if (!this.ctx) return;
    try {
      const t = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(20, freq), t);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(g);
      g.connect(bus === 'music' ? this.musicGain : this.sfxGain);
      osc.start(t);
      osc.stop(t + dur + 0.03);
    } catch { /* ignore */ }
  }

  noise(dur, vol = 0.15, filterFreq = 1200, type = 'lowpass', delay = 0) {
    if (!this.ctx || !this.noiseBuffer) return;
    try {
      const t = this.ctx.currentTime + delay;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filt = this.ctx.createBiquadFilter();
      filt.type = type;
      filt.frequency.value = filterFreq;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      src.connect(filt); filt.connect(g); g.connect(this.sfxGain);
      src.start(t); src.stop(t + dur + 0.02);
    } catch { /* ignore */ }
  }

  sfx(name) {
    if (!this.ctx || !this.settings.sfx) return;
    switch (name) {
      case 'click': this.tone(620, 0.06, 'triangle', 0.12, 820); break;
      case 'select': this.tone(440, 0.08, 'triangle', 0.12, 660); this.tone(660, 0.1, 'sine', 0.1, 880, 0.06); break;
      case 'back': this.tone(440, 0.09, 'triangle', 0.1, 300); break;
      case 'jump':
        this.tone(320, 0.14, 'square', 0.09, 620, 0, 'sfx'); this.tone(420, 0.12, 'triangle', 0.12, 780);
        break;
      case 'doublejump': this.tone(520, 0.12, 'triangle', 0.12, 900); break;
      case 'land': this.noise(0.08, 0.08, 380); break;
      case 'slide': this.noise(0.22, 0.1, 900, 'bandpass'); this.tone(300, 0.2, 'sine', 0.06, 160); break;
      case 'coin':
        this.tone(988, 0.07, 'square', 0.07); this.tone(1319, 0.14, 'square', 0.07, null, 0.06);
        break;
      case 'gem':
        this.tone(1047, 0.09, 'sine', 0.13); this.tone(1319, 0.09, 'sine', 0.12, null, 0.07); this.tone(1568, 0.2, 'sine', 0.13, null, 0.14);
        break;
      case 'hurt':
        this.tone(360, 0.18, 'sawtooth', 0.12, 120); this.noise(0.16, 0.1, 700);
        break;
      case 'dash': this.noise(0.3, 0.16, 2400, 'highpass'); this.tone(260, 0.28, 'sawtooth', 0.08, 940); break;
      case 'shield': this.tone(392, 0.25, 'sine', 0.13, 660); this.tone(784, 0.35, 'sine', 0.09, 1100, 0.08); break;
      case 'smash': this.noise(0.35, 0.24, 280); this.tone(120, 0.3, 'square', 0.16, 42); break;
      case 'trap': this.tone(500, 0.08, 'square', 0.1); this.tone(700, 0.08, 'square', 0.08, null, 0.07); break;
      case 'star': this.tone(880, 0.12, 'sine', 0.1, 1320); this.tone(1320, 0.16, 'triangle', 0.08, 1760, 0.05); break;
      case 'hit': this.noise(0.12, 0.15, 1500, 'bandpass'); this.tone(180, 0.12, 'square', 0.12, 90); break;
      case 'defeat':
        this.tone(520, 0.1, 'triangle', 0.12, 780); this.tone(780, 0.16, 'triangle', 0.12, 1040, 0.08); this.noise(0.2, 0.08, 2800, 'highpass');
        break;
      case 'chest':
        this.tone(523, 0.1, 'triangle', 0.11); this.tone(659, 0.1, 'triangle', 0.11, null, 0.08); this.tone(784, 0.1, 'triangle', 0.11, null, 0.16); this.tone(1047, 0.35, 'triangle', 0.13, null, 0.24);
        break;
      case 'power':
        this.tone(440, 0.09, 'sine', 0.12, 660); this.tone(660, 0.09, 'sine', 0.12, 880, 0.07); this.tone(880, 0.22, 'sine', 0.12, 1320, 0.14);
        break;
      case 'key': this.tone(740, 0.1, 'triangle', 0.12, 980); this.tone(1180, 0.22, 'triangle', 0.1, null, 0.08); break;
      case 'puzzle': this.tone(392, 0.1, 'sine', 0.12, 523); this.tone(523, 0.1, 'sine', 0.12, 659, 0.09); this.tone(659, 0.24, 'sine', 0.12, 988, 0.18); break;
      case 'wrong': this.tone(220, 0.16, 'sawtooth', 0.1, 150); this.tone(150, 0.22, 'sawtooth', 0.08, 110, 0.12); break;
      case 'gate': this.noise(0.5, 0.16, 300); this.tone(90, 0.5, 'square', 0.1, 60); break;
      case 'rescue': this.tone(784, 0.1, 'triangle', 0.11, 988); this.tone(1175, 0.2, 'triangle', 0.1, null, 0.09); break;
      case 'checkpoint': this.tone(523, 0.1, 'sine', 0.12); this.tone(784, 0.22, 'sine', 0.12, null, 0.08); break;
      case 'revive': this.tone(392, 0.1, 'sine', 0.12, 587); this.tone(587, 0.12, 'sine', 0.12, 784, 0.08); this.tone(784, 0.3, 'triangle', 0.12, 1175, 0.16); break;
      case 'boss_hit': this.tone(150, 0.16, 'square', 0.16, 70); this.noise(0.14, 0.12, 900);
        break;
      case 'boss_roar':
        this.tone(110, 0.55, 'sawtooth', 0.14, 65); this.noise(0.5, 0.16, 420); this.tone(82, 0.6, 'square', 0.08, 120, 0.1);
        break;
      case 'explosion': this.noise(0.6, 0.26, 260); this.tone(90, 0.6, 'sawtooth', 0.18, 36); break;
      case 'victory':
        [523, 659, 784, 1047, 1319].forEach((f, i) => this.tone(f, 0.26, 'triangle', 0.12, null, i * 0.11));
        [262, 330, 392].forEach((f) => this.tone(f, 0.8, 'sine', 0.08, null, 0.55));
        break;
      case 'defeat_jingle':
        [392, 349, 311, 262].forEach((f, i) => this.tone(f, 0.3, 'triangle', 0.12, null, i * 0.17));
        break;
      case 'tick': this.tone(880, 0.05, 'square', 0.05); break;
      case 'unlock': this.tone(523, 0.1, 'triangle', 0.12); this.tone(784, 0.12, 'triangle', 0.12, null, 0.09); this.tone(1047, 0.3, 'triangle', 0.13, null, 0.18); break;
      case 'sand': this.noise(0.3, 0.08, 700, 'bandpass'); break;
      default: break;
    }
  }
}
