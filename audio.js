export class ArcadeAudio {
  enabled = true;
  step = 0;
  next = 0;

  unlock() {
    if (!this.enabled) return;
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    try {
      this.context ??= new Audio();
      this.context.resume().catch(() => {});
    } catch { /* The game is playable without audio. */ }
  }

  tone(from, to, length, volume, wave = 'triangle', delay = 0) {
    const ctx = this.context;
    if (!this.enabled || !ctx || ctx.state !== 'running') return;
    const start = ctx.currentTime + delay;
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = wave;
    oscillator.frequency.setValueAtTime(from, start);
    oscillator.frequency.exponentialRampToValueAtTime(to, start + length);
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(.0001, start + length);
    oscillator.connect(gain).connect(ctx.destination);
    oscillator.start(start);
    oscillator.stop(start + length);
  }

  effect(name) {
    if (name === 'glass') this.tone(1200, 860, .16, .11);
    if (name === 'beer') {
      this.tone(220, 85, .21, .09, 'sawtooth');
      this.tone(680, 290, .09, .06, 'triangle', .09);
    }
    if (name === 'cream') this.tone(290, 185, .18, .14);
    if (name === 'pop') this.tone(960, 360, .055, .06);
    if (name === 'miss') this.tone(105, 74, .13, .08, 'square');
    if (name === 'warning') this.tone(440, 660, .20, .08, 'square');
    if (name === 'beam') this.tone(210, 37, .42, .19, 'sawtooth');
    if (name === 'score') [523,659,784,1047].forEach((hz, i) => this.tone(hz, hz, .19, .1, 'triangle', i * .057));
  }

  music(time) {
    if (time < this.next) return;
    const roots = [65.41, 65.41, 87.31, 65.41, 98, 87.31, 65.41, 98];
    const pattern = [0, 4, 7, 9, 10, 9, 7, 4];
    const step = this.step++;
    const beat = step % 8;
    const root = roots[Math.floor(step / 8) % roots.length];
    const bass = root * 2 ** (pattern[beat] / 12);
    this.tone(bass, bass, .19, .055, 'triangle');
    if (beat === 2 || beat === 6) {
      this.tone(root * 6, root * 6, .12, .025, 'square');
      this.tone(root * 5, root * 5, .12, .02, 'triangle');
    }
    this.next = time + (beat % 2 ? .125 : .235);
  }
}
