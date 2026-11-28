// Crystalline pentatonic frequencies (C5..G6) synthesized strictly via OscillatorNode
const CRYSTAL_SCALE = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51, 1567.98];

export class CrystalSynth {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.volume = 0.6;
    this.lastChimeAt = 0;
  }

  ensureContext(allowCreate = false) {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      if (!allowCreate) return null;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  unlock() {
    if (this.muted) return;
    this.ensureContext(true);
  }

  setMuted(nextMuted) {
    this.muted = Boolean(nextMuted);
    if (!this.muted) this.ensureContext(true);
  }

  playSeedClick() {
    if (this.muted) return;
    const ctx = this.ensureContext(true);
    if (!ctx || ctx.state !== 'running') {
      if (ctx && ctx.state === 'suspended') {
        void ctx.resume().then(() => this.triggerSeedTone(ctx));
      }
      return;
    }
    this.triggerSeedTone(ctx);
  }

  triggerSeedTone(ctx) {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(784, now);
    osc.frequency.exponentialRampToValueAtTime(1318.5, now + 0.055);

    const peak = 0.18 * this.volume;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.1);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  playFreezeChime(seedIndex = 0) {
    if (this.muted) return;
    const nowMs = performance.now();
    if (nowMs - this.lastChimeAt < 90) return;

    const ctx = this.ensureContext(false);
    if (!ctx || ctx.state !== 'running') return;
    this.lastChimeAt = nowMs;

    const now = ctx.currentTime;
    const baseFreq = CRYSTAL_SCALE[Math.abs(seedIndex) % CRYSTAL_SCALE.length];

    const osc = ctx.createOscillator();
    const overtone = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(baseFreq, now);

    overtone.type = 'sine';
    overtone.frequency.setValueAtTime(baseFreq * 2, now);

    const peak = 0.12 * this.volume;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);

    osc.connect(gain);
    overtone.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    overtone.start(now);
    osc.stop(now + 0.23);
    overtone.stop(now + 0.23);
  }
}
