// Synthesized sound: no audio files, everything is WebAudio oscillators.
// Created lazily on the first user gesture so headless runs stay silent.
export class AudioBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensure() {
    if (this.ctx) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
    } catch {
      this.ctx = null;
    }
  }

  tone(freq, dur, type, gain, when) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + (when || 0);
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain || 0.08, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  play(name) {
    this.ensure();
    if (!this.ctx || this.muted) return;
    if (this.ctx.state === 'suspended') this.ctx.resume();
    if (name === 'step') this.tone(180, 0.05, 'triangle', 0.03);
    else if (name === 'shard') { this.tone(880, 0.08, 'sine', 0.06); this.tone(1320, 0.1, 'sine', 0.05, 0.05); }
    else if (name === 'key') { this.tone(523, 0.1, 'square', 0.05); this.tone(784, 0.14, 'square', 0.05, 0.08); }
    else if (name === 'door') { this.tone(392, 0.12, 'sawtooth', 0.05); this.tone(523, 0.12, 'sawtooth', 0.05, 0.1); this.tone(659, 0.2, 'sawtooth', 0.05, 0.2); }
    else if (name === 'hurt') { this.tone(140, 0.25, 'sawtooth', 0.09); this.tone(90, 0.3, 'sawtooth', 0.08, 0.05); }
    else if (name === 'heart') { this.tone(659, 0.12, 'sine', 0.07); this.tone(880, 0.16, 'sine', 0.06, 0.08); }
    else if (name === 'clear') { [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.16, 'triangle', 0.07, i * 0.09)); }
    else if (name === 'over') { [392, 330, 262, 196].forEach((f, i) => this.tone(f, 0.22, 'triangle', 0.07, i * 0.12)); }
    else if (name === 'win') { [523, 659, 784, 1046, 1318, 1568].forEach((f, i) => this.tone(f, 0.2, 'triangle', 0.07, i * 0.1)); }
  }
}
