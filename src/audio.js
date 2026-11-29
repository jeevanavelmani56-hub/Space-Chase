import { clamp } from './utils.js';

/**
 * Small Web Audio synthesizer. Every sound is generated at runtime, so the
 * game ships without any audio assets and never needs an external API.
 */
export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.sfxBus = null;
    this.musicBus = null;
    this.noiseBuffer = null;
    this.soundOn = true;
    this.musicOn = true;
    this.musicTimer = null;
    this.musicStep = 0;
    this.musicPlaying = false;
    this.unlocked = false;
  }

  init() {
    if (this.ctx) return;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;

    this.ctx = new Ctx();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.55;
    this.master.connect(this.ctx.destination);

    this.sfxBus = this.ctx.createGain();
    this.sfxBus.gain.value = this.soundOn ? 0.9 : 0;
    this.sfxBus.connect(this.master);

    this.musicBus = this.ctx.createGain();
    this.musicBus.gain.value = 0.22;
    this.musicBus.connect(this.master);

    // one reusable noise buffer
    const len = Math.floor(this.ctx.sampleRate * 1.2);
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
    this.noiseBuffer = buffer;
  }

  unlock() {
    this.init();
    if (!this.ctx) return;
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    if (!this.unlocked) {
      this.unlocked = true;
      if (this.musicOn) this.startMusic();
    }
  }

  setSound(on) {
    this.soundOn = on;
    if (this.sfxBus && this.ctx) {
      this.sfxBus.gain.setTargetAtTime(on ? 0.9 : 0, this.ctx.currentTime, 0.05);
    }
  }

  setMusic(on) {
    this.musicOn = on;
    if (on && this.unlocked) this.startMusic();
    else this.stopMusic();
  }

  _tone({ freq = 440, endFreq = null, dur = 0.16, type = 'sine', vol = 0.18, delay = 0 }) {
    if (!this.ctx || !this.soundOn) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (endFreq != null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t0 + dur);
    }
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(this.sfxBus);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  _noise({ dur = 0.3, vol = 0.2, type = 'bandpass', freq = 900, endFreq = null, delay = 0 }) {
    if (!this.ctx || !this.soundOn || !this.noiseBuffer) return;
    const t0 = this.ctx.currentTime + delay;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.setValueAtTime(freq, t0);
    if (endFreq != null) {
      filter.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), t0 + dur);
    }
    filter.Q.value = 0.9;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxBus);
    src.start(t0);
    src.stop(t0 + dur + 0.05);
  }

  click() {
    this._tone({ freq: 760, endFreq: 1040, dur: 0.06, type: 'square', vol: 0.05 });
  }

  hover() {
    this._tone({ freq: 1200, dur: 0.03, type: 'sine', vol: 0.025 });
  }

  energy() {
    this._tone({ freq: 880, dur: 0.1, type: 'sine', vol: 0.14 });
    this._tone({ freq: 1320, dur: 0.12, type: 'sine', vol: 0.12, delay: 0.06 });
    this._tone({ freq: 1760, dur: 0.16, type: 'sine', vol: 0.09, delay: 0.12 });
  }

  shield() {
    this._tone({ freq: 280, endFreq: 920, dur: 0.42, type: 'triangle', vol: 0.15 });
    this._noise({ dur: 0.34, vol: 0.08, type: 'highpass', freq: 600, endFreq: 2400 });
  }

  boost() {
    this._tone({ freq: 140, endFreq: 340, dur: 0.5, type: 'sawtooth', vol: 0.1 });
    this._noise({ dur: 0.6, vol: 0.14, type: 'lowpass', freq: 420, endFreq: 1800 });
  }

  hit() {
    this._noise({ dur: 0.38, vol: 0.28, type: 'lowpass', freq: 1600, endFreq: 180 });
    this._tone({ freq: 130, endFreq: 46, dur: 0.4, type: 'square', vol: 0.16 });
  }

  shieldHit() {
    this._tone({ freq: 900, endFreq: 380, dur: 0.22, type: 'triangle', vol: 0.14 });
    this._noise({ dur: 0.16, vol: 0.1, type: 'highpass', freq: 1200 });
  }

  warn() {
    this._tone({ freq: 520, dur: 0.12, type: 'square', vol: 0.07 });
    this._tone({ freq: 520, dur: 0.12, type: 'square', vol: 0.07, delay: 0.18 });
  }

  ignition() {
    this._noise({ dur: 0.9, vol: 0.2, type: 'lowpass', freq: 220, endFreq: 1400 });
    this._tone({ freq: 60, endFreq: 190, dur: 1.1, type: 'sawtooth', vol: 0.12 });
  }

  launch() {
    this._noise({ dur: 1.6, vol: 0.24, type: 'lowpass', freq: 500, endFreq: 2600 });
    this._tone({ freq: 90, endFreq: 300, dur: 1.4, type: 'sawtooth', vol: 0.1 });
  }

  gameover() {
    this._tone({ freq: 420, endFreq: 300, dur: 0.4, type: 'triangle', vol: 0.16 });
    this._tone({ freq: 300, endFreq: 200, dur: 0.5, type: 'triangle', vol: 0.15, delay: 0.28 });
    this._tone({ freq: 200, endFreq: 70, dur: 1.1, type: 'sine', vol: 0.16, delay: 0.6 });
    this._noise({ dur: 1.2, vol: 0.14, type: 'lowpass', freq: 900, endFreq: 120, delay: 0.2 });
  }

  pause() {
    this._tone({ freq: 520, endFreq: 320, dur: 0.16, type: 'sine', vol: 0.08 });
  }

  /* ---------- ambient music ---------- */

  startMusic() {
    if (!this.ctx || !this.musicOn || this.musicPlaying) return;
    this.musicPlaying = true;
    this.musicStep = 0;
    this.musicBus.gain.setTargetAtTime(0.22, this.ctx.currentTime, 0.6);

    const notes = [110, 164.81, 220, 261.63, 220, 164.81, 196, 146.83];
    const stepMs = 300;

    this.musicTimer = window.setInterval(() => {
      if (!this.musicPlaying || !this.ctx) return;
      if (this.ctx.state === 'suspended') return;
      const step = this.musicStep % 16;
      const root = notes[step % notes.length] * (step >= 8 ? 1.5 : 1);
      this._pad(root, 0.09, 0.9);
      if (step % 4 === 0) this._pad(root / 2, 0.08, 2.2, 'sine');
      if (step === 6 || step === 14) this._pad(root * 2, 0.03, 0.5, 'triangle');
      this.musicStep += 1;
    }, stepMs);
  }

  _pad(freq, vol, dur, type = 'sine') {
    if (!this.ctx || !this.musicBus) return;
    const t0 = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 900;
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicBus);
    osc.start(t0);
    osc.stop(t0 + dur + 0.1);
  }

  stopMusic() {
    this.musicPlaying = false;
    if (this.musicTimer) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    if (this.musicBus && this.ctx) {
      this.musicBus.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.3);
    }
  }

  duck(amount = 0.4) {
    if (!this.musicBus || !this.ctx) return;
    this.musicBus.gain.setTargetAtTime(clamp(amount, 0, 1) * 0.22, this.ctx.currentTime, 0.2);
  }
}
