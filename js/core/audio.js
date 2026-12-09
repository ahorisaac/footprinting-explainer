/* Tiny WebAudio synth. Every sound mirrors something visible on screen. */
class AudioEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.amb = null;
    this.muted = localStorage.getItem("trace.sound") === "off";
  }
  unlock() {
    if (this.ctx || this.muted) return;
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.9;
      this.master.connect(this.ctx.destination);
    } catch {
      /* no audio available — stay silent */
    }
  }
  setMuted(m) {
    this.muted = m;
    localStorage.setItem("trace.sound", m ? "off" : "on");
    if (m) {
      this.ambience(false);
    } else {
      this.unlock();
      this.ctx?.resume();
    }
  }
  /* one oscillator note */
  note(freq, dur, type = "sine", gain = 0.18, when = 0, slideTo = null) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime + when;
    const o = this.ctx.createOscillator(),
      g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(this.master);
    o.start(t);
    o.stop(t + dur + 0.05);
  }
  play(name) {
    this.unlock();
    if (!this.ctx || this.muted) return;
    this.ctx.resume();
    switch (name) {
      case "send":
        this.note(520, 0.14, "triangle", 0.16, 0, 680);
        break;
      case "reply":
        this.note(660, 0.1, "sine", 0.18);
        this.note(880, 0.12, "sine", 0.18, 0.09);
        break;
      case "gate":
        this.note(980, 0.09, "sine", 0.12);
        break;
      case "drop":
        this.note(140, 0.3, "sine", 0.3, 0, 55);
        this.note(90, 0.2, "square", 0.06, 0.02);
        break;
      case "tick":
        this.note(1200, 0.035, "square", 0.06);
        break;
      case "click":
        this.note(900, 0.03, "square", 0.06);
        break;
      case "good":
        [523, 659, 784].forEach((f, i) =>
          this.note(f, 0.12, "sine", 0.16, i * 0.09),
        );
        break;
      case "bad":
        this.note(190, 0.22, "sawtooth", 0.14, 0, 120);
        break;
    }
  }
  /* Low ambience hum — only while the simulation plays. */
  ambience(on) {
    if (!this.ctx || this.muted) on = false;
    if (on && !this.amb) {
      const g = this.ctx.createGain();
      g.gain.value = 0;
      const f = this.ctx.createBiquadFilter();
      f.type = "lowpass";
      f.frequency.value = 220;
      const o1 = this.ctx.createOscillator();
      o1.frequency.value = 55;
      const o2 = this.ctx.createOscillator();
      o2.frequency.value = 55.6;
      o1.connect(f);
      o2.connect(f);
      f.connect(g);
      g.connect(this.master);
      o1.start();
      o2.start();
      g.gain.linearRampToValueAtTime(0.045, this.ctx.currentTime + 1.2);
      this.amb = { g, o1, o2 };
    } else if (!on && this.amb) {
      const { g, o1, o2 } = this.amb;
      g.gain.linearRampToValueAtTime(0, this.ctx.currentTime + 0.5);
      setTimeout(() => {
        try {
          o1.stop();
          o2.stop();
        } catch {}
      }, 700);
      this.amb = null;
    }
  }
}
export const audio = new AudioEngine();
