/**
 * Synthesized Web Audio letterpress sound effects (zero external audio assets).
 */

export class PressAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  setMuted(value) {
    this.muted = Boolean(value);
  }

  toggleMute() {
    this.muted = !this.muted;
    if (!this.muted) this.playTick();
    return this.muted;
  }

  ensureContext() {
    if (this.muted) return null;
    if (typeof window === "undefined") return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      try {
        this.ctx = new AudioCtx();
      } catch {
        return null;
      }
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  tone(freq, endFreq, duration, type, peakGain, delay = 0) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(peakGain, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playLift() {
    this.tone(320, 440, 0.06, "triangle", 0.07);
  }

  playTick() {
    this.tone(540, 490, 0.03, "sine", 0.035);
  }

  playStamp(isTwin) {
    this.tone(175, 92, 0.09, "triangle", 0.14, 0);
    this.tone(isTwin ? 660 : 520, isTwin ? 784 : 587, 0.09, "sine", 0.06, 0.03);
  }

  playInvalid() {
    this.tone(190, 130, 0.14, "sawtooth", 0.055, 0);
    this.tone(150, 110, 0.12, "sawtooth", 0.045, 0.06);
  }

  playUndo() {
    this.tone(420, 290, 0.065, "triangle", 0.055);
  }

  playHint() {
    this.tone(587, 740, 0.11, "sine", 0.055, 0);
    this.tone(880, 880, 0.12, "sine", 0.045, 0.07);
  }

  playClear() {
    this.tone(523.25, 523.25, 0.16, "triangle", 0.09, 0);
    this.tone(659.25, 659.25, 0.16, "triangle", 0.09, 0.09);
    this.tone(783.99, 783.99, 0.24, "triangle", 0.1, 0.18);
    this.tone(1046.5, 1046.5, 0.36, "sine", 0.08, 0.27);
  }
}
