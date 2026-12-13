// audio.js — every sound is synthesised with WebAudio: plucks for the bite,
// filtered noise for splashes, clicks for the reel. No audio files, no network.

export class RiverAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.master = null;
  }

  // Browsers only allow audio after a gesture; call this from input handlers.
  wake() {
    if (this.ctx) {
      if (this.ctx.state === "suspended") this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }

  tone(freq, dur, type = "sine", gain = 0.2, slideTo = null, delay = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(gain, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  noise(dur, filterFreq, gain = 0.25, delay = 0, type = "lowpass") {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = filterFreq;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter).connect(g).connect(this.master);
    src.start(t0);
  }

  castWhoosh() { this.noise(0.35, 1400, 0.12, 0, "bandpass"); }
  plop() { this.tone(320, 0.16, "sine", 0.22, 90); this.noise(0.18, 900, 0.14); }
  nibble() { this.tone(880, 0.07, "triangle", 0.08); }
  bite() {
    this.tone(1180, 0.12, "triangle", 0.2);
    this.tone(1560, 0.16, "triangle", 0.18, null, 0.09);
    this.noise(0.25, 1600, 0.2);
  }
  hookSet() { this.tone(520, 0.14, "square", 0.1, 760); this.noise(0.2, 2000, 0.16); }
  reelClick() { this.tone(1900 + Math.random() * 500, 0.03, "square", 0.045); }
  splash(big = false) { this.noise(big ? 0.6 : 0.3, big ? 1100 : 1500, big ? 0.34 : 0.2); }
  snap() { this.tone(2400, 0.1, "sawtooth", 0.16, 300); this.noise(0.15, 3000, 0.14, 0, "highpass"); }
  escape() { this.tone(620, 0.4, "sine", 0.16, 240); this.splash(false); }
  coin() {
    this.tone(1320, 0.1, "triangle", 0.14);
    this.tone(1760, 0.18, "triangle", 0.14, null, 0.07);
  }
  landed(rarity) {
    const base = [523, 587, 659, 784][Math.min(3, rarity - 1)] || 523;
    [0, 4, 7, 12].forEach((semi, i) => {
      this.tone(base * Math.pow(2, semi / 12), 0.34, "triangle", 0.16, null, i * 0.09);
    });
    this.splash(true);
  }
  denied() { this.tone(196, 0.18, "square", 0.1, 147); }
  uiClick() { this.tone(740, 0.05, "triangle", 0.07); }
  dayBell() {
    this.tone(659, 0.9, "sine", 0.18);
    this.tone(988, 0.9, "sine", 0.08);
    this.tone(494, 1.2, "sine", 0.14, null, 0.35);
  }
}
