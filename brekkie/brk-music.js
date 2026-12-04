'use strict';
/* A bouncy brekkie track (drums, bass, uke skank, whistly lead) and the crunchy eating sounds.
   Replaces the ambient loop from the first game; everything is synthesised live. */
const BM = {
  bpm: 126, step: 0, next: 0, timer: null, mode: 'happy',
  // I – vi – IV – V in C, one bar each
  roots: [0, -3, -7, -5],
  chords: [[0, 4, 7], [-3, 0, 4], [-7, -3, 0], [-5, -1, 2]],
  lead: [
    [7, null, 9, null, 7, null, 4, null, 0, null, 2, null, 4, null, null, null],
    [9, null, null, 7, 9, null, 12, null, 9, null, 7, null, 4, null, null, null],
    [5, null, 9, null, 12, null, 9, null, 5, null, 7, null, 9, null, 7, null],
    [7, null, 11, null, 14, null, 11, null, 7, null, 5, null, 2, null, null, null],
  ],
  lead2: [
    [12, null, 11, 12, null, 7, null, null, 4, null, 7, null, 12, null, 14, null],
    [12, null, null, null, 9, null, 7, null, 9, null, 12, null, 16, null, null, null],
    [17, null, 16, null, 14, null, 12, null, 9, null, 12, null, 14, null, null, null],
    [14, null, 12, null, 11, null, 7, null, 11, null, 14, null, 19, null, null, null],
  ],
  start() {
    if (this.timer || !AUD.ctx) return;
    this.next = AUD.ctx.currentTime + 0.12;
    this.timer = setInterval(() => this.tick(), 25);
  },
  tick() {
    const A = AUD.ctx; if (!A) return;
    const e = 60 / this.bpm / 4;
    while (this.next < A.currentTime + 0.15) { this.play(this.step, this.next, e); this.next += e; this.step++; }
  },
  kick(t, v = 0.9) {
    const A = AUD.ctx, o = A.createOscillator(), g = A.createGain();
    o.frequency.setValueAtTime(160, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.16);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
    o.connect(g).connect(AUD.music); o.start(t); o.stop(t + 0.25);
  },
  bass(f, t, d, v = 0.32) {
    const A = AUD.ctx, o = A.createOscillator(), lp = A.createBiquadFilter(), g = A.createGain();
    o.type = 'square'; o.frequency.value = f;
    lp.type = 'lowpass'; lp.frequency.setValueAtTime(900, t); lp.frequency.exponentialRampToValueAtTime(220, t + d); lp.Q.value = 6;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(lp).connect(g).connect(AUD.music); o.start(t); o.stop(t + d + 0.05);
  },
  whistle(f, t, d, v = 0.13) {
    const A = AUD.ctx, o = A.createOscillator(), g = A.createGain(), vib = A.createOscillator(), vg = A.createGain();
    o.type = 'triangle'; o.frequency.setValueAtTime(f * 0.97, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.03);
    vib.frequency.value = 6; vg.gain.value = f * 0.012; vib.connect(vg).connect(o.frequency);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.015); g.gain.setValueAtTime(v * 0.8, t + d * 0.6); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g).connect(AUD.music); o.start(t); vib.start(t); o.stop(t + d + 0.05); vib.stop(t + d + 0.05);
  },
  play(i, t, e) {
    const s = i % 16, bar = Math.floor(i / 16) % 4, loop = Math.floor(i / 64);
    if (this.mode === 'hungry') { Music.play(Math.floor(i / 2), t, e * 2); return; } // game over: the old tense groove
    const root = this.roots[bar], ch = this.chords[bar];
    if (s === 0 || s === 8 || (s === 10 && bar === 3)) this.kick(t);
    if (s === 4 || s === 12) { noiseHit(t, 0.13, 1900, 1.2, 0.5, AUD.music); tone(220, 0.08, 'triangle', 0.15, -80, t - AUD.ctx.currentTime, AUD.music); }
    if (s % 2 === 0) noiseHit(t, 0.025, 8000, 1, s % 4 === 2 ? 0.22 : 0.1, AUD.music);
    const bp = [0, null, null, 0, null, null, 7, null, 0, null, null, 0, 12, null, 7, null][s];
    if (bp != null) this.bass(N(root + bp - 24), t, e * 1.8);
    if (s % 4 === 2) for (const n of ch) Music.pluck(N(n), t, e * 1.5, 0.07);
    const mel = (loop % 2 ? this.lead2 : this.lead)[bar][s];
    if (mel != null) this.whistle(N(mel + 12), t, e * 1.7);
    if (this.mode === 'sizzle' && s % 2 === 1) Music.pluck(N(ch[(s >> 1) % 3] + 24), t, e * 0.9, 0.08);
  },
};
// take over the shared music player for this game
Music.start = () => BM.start();
Music.setMode = m => { BM.mode = m; };
duck = on => { if (AUD.music && AUD.musicOn) AUD.music.gain.setTargetAtTime(on ? 0.3 : 0.5, AUD.ctx.currentTime, 0.15); };
const _setMusic = setMusic;
setMusic = on => { _setMusic(on); if (on && AUD.music) AUD.music.gain.setTargetAtTime(0.5, AUD.ctx.currentTime, 0.1); };

// eating sounds — they climb the scale as the combo grows, so a streak sounds like a little tune
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21];
Object.assign(SFX, {
  crunch: combo => {
    const A = AUD.ctx; if (!A) return;
    const t = A.currentTime;
    noiseHit(t, 0.09, 3200, 0.8, 0.9); noiseHit(t + 0.03, 0.07, 1500, 1.5, 0.6);
    tone(260, 0.12, 'square', 0.16, -170);
    const n = SCALE[Math.min(SCALE.length - 1, combo - 1)];
    tone(N(n + 12), 0.14, 'triangle', 0.16, 0, 0.04); tone(N(n + 19), 0.18, 'triangle', 0.1, 0, 0.09);
  },
  slurp: () => {
    const A = AUD.ctx; if (!A) return;
    const o = A.createOscillator(), g = A.createGain(), lp = A.createBiquadFilter();
    o.type = 'sawtooth'; o.frequency.setValueAtTime(220, A.currentTime); o.frequency.exponentialRampToValueAtTime(1100, A.currentTime + 0.24);
    lp.type = 'bandpass'; lp.frequency.setValueAtTime(600, A.currentTime); lp.frequency.exponentialRampToValueAtTime(2600, A.currentTime + 0.24); lp.Q.value = 4;
    g.gain.setValueAtTime(0.0001, A.currentTime); g.gain.linearRampToValueAtTime(0.18, A.currentTime + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, A.currentTime + 0.27);
    o.connect(lp).connect(g).connect(AUD.sfx); o.start(); o.stop(A.currentTime + 0.3);
  },
  gulp2: () => { tone(420, 0.18, 'sine', 0.35, -300); tone(160, 0.14, 'sine', 0.2, -60, 0.08); },
  whoosh: () => { if (AUD.ctx) noiseHit(AUD.ctx.currentTime, 0.25, 700, 0.7, 0.35); },
  // the worm's big wet CHOMP on Billy
  wormChomp: () => { const A = AUD.ctx; if (!A) return; noiseHit(A.currentTime, 0.14, 900, 0.9, 0.9); tone(120, 0.3, 'square', 0.18, -60); tone(70, 0.4, 'sine', 0.4, -30, 0.02); },
  // Billy going "mmph! mmph!" inside the worm
  mmph: () => { const f = rnd(260, 380); tone(f, 0.09, 'square', 0.05, -40); tone(f * 1.2, 0.08, 'square', 0.04, -60, 0.1); },
  burp: () => { tone(95, 0.7, 'sawtooth', 0.14, -35); tone(140, 0.5, 'square', 0.05, -60, 0.05); },
  bonk: () => { tone(520, 0.12, 'sine', 0.2, -260); tone(260, 0.1, 'triangle', 0.1, 180, 0.04); },
});
