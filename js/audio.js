'use strict';
/* Audio: all generated live with Web Audio (no sound files).
   - Music: a bouncy ukulele-and-didgeridoo bush-band loop, plus a tense "hungry Billy" mode.
   - SFX: blips, boings, chomps.
   - Voices: the browser's text-to-speech (Aussie voice when the device has one), pitched way down for
     Billy and way up for the worms, with cartoon "blah-blah" chirps on top. Works offline. */

const AUD = { ctx: null, master: null, music: null, sfx: null, noise: null, musicOn: true, soundOn: true };
(() => { try { const s = JSON.parse(localStorage.getItem('bbb_audio') || '{}'); if (s.m === false) AUD.musicOn = false; if (s.s === false) AUD.soundOn = false; } catch (e) { } })();
function saveAudioPrefs() { try { localStorage.setItem('bbb_audio', JSON.stringify({ m: AUD.musicOn, s: AUD.soundOn })); } catch (e) { } }

function audio() {
  if (!AUD.ctx) {
    try {
      const A = new (window.AudioContext || window.webkitAudioContext)();
      AUD.ctx = A;
      AUD.master = A.createGain(); AUD.master.gain.value = 0.9;
      const comp = A.createDynamicsCompressor(); AUD.master.connect(comp); comp.connect(A.destination);
      AUD.music = A.createGain(); AUD.music.gain.value = AUD.musicOn ? MUSIC_VOL : 0; AUD.music.connect(AUD.master);
      AUD.sfx = A.createGain(); AUD.sfx.gain.value = AUD.soundOn ? 1 : 0; AUD.sfx.connect(AUD.master);
      const buf = A.createBuffer(1, A.sampleRate * 0.5, A.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      AUD.noise = buf;
    } catch (e) { return; }
  }
  if (AUD.ctx.state === 'suspended') AUD.ctx.resume();
  Music.start();
}
const MUSIC_VOL = 0.42, MUSIC_DUCK = 0.14;
function setMusic(on) { AUD.musicOn = on; saveAudioPrefs(); if (AUD.music) AUD.music.gain.setTargetAtTime(on ? MUSIC_VOL : 0, AUD.ctx.currentTime, 0.1); }
function setSound(on) { AUD.soundOn = on; saveAudioPrefs(); if (AUD.sfx) AUD.sfx.gain.setTargetAtTime(on ? 1 : 0, AUD.ctx.currentTime, 0.05); if (!on) Voice.stop(); }
function duck(on) { if (AUD.music && AUD.musicOn) AUD.music.gain.setTargetAtTime(on ? MUSIC_DUCK : MUSIC_VOL, AUD.ctx.currentTime, 0.15); }

// generic synth note
function tone(f, d, type = 'square', v = 0.08, slide = 0, delay = 0, dest) {
  const A = AUD.ctx; if (!A) return;
  const t = A.currentTime + delay, o = A.createOscillator(), g = A.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), t + d);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(g).connect(dest || AUD.sfx); o.start(t); o.stop(t + d + 0.05);
}
function noiseHit(t, dur, freq, q, v, dest) {
  const A = AUD.ctx; if (!A) return;
  const s = A.createBufferSource(); s.buffer = AUD.noise;
  const f = A.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
  const g = A.createGain(); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f).connect(g).connect(dest || AUD.sfx); s.start(t); s.stop(t + dur + 0.02);
}
const SFX = {
  tap: () => tone(700, 0.07, 'triangle', 0.12),
  good: () => [523, 659, 784].forEach((f, i) => tone(f, 0.16, 'triangle', 0.12, 0, i * 0.08)),
  perfect: () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.18, 'triangle', 0.12, 0, i * 0.06)),
  bad: () => { tone(260, 0.45, 'sawtooth', 0.07, -150); tone(200, 0.45, 'square', 0.04, -100, 0.05); },
  gulp: () => { tone(340, 0.55, 'sine', 0.3, -270); tone(110, 0.7, 'square', 0.05, -50, 0.15); },
  rumble: () => { tone(75, 0.5, 'sawtooth', 0.08, -25); tone(60, 0.4, 'sawtooth', 0.06, -15, 0.2); },
  bonk: () => { tone(1100, 0.09, 'square', 0.1, -700); tone(180, 0.25, 'sine', 0.25, -60, 0.05); },
  chomp: () => { tone(200, 0.08, 'square', 0.12, -80); tone(170, 0.08, 'square', 0.12, -80, 0.13); },
  win: () => [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.11, 0, i * 0.1)),
  rise: () => tone(160, 0.5, 'sawtooth', 0.05, 120),
  boing: () => tone(220, 0.35, 'sine', 0.2, 500),
};

/* ---------------- Music ---------------- */
// C major bush-band loop: chords C F G C | Am F G C. Melody phrases are picked at random each 4 bars.
const N = s => 261.63 * Math.pow(2, s / 12);   // semitones from middle C
const CHORDS = [[0, 4, 7], [5, 9, 12], [7, 11, 14], [0, 4, 7], [-3, 0, 4], [5, 9, 12], [7, 11, 14], [0, 4, 7]];
const PHRASES = [
  [[12, null, 16, 19, 21, 19, 16, null], [17, null, 21, 24, 21, null, 17, null], [19, null, 23, 26, 24, 23, 19, null], [24, null, 19, 16, 12, null, null, null]],
  [[19, 19, 21, 19, 16, null, 14, null], [17, 17, 21, 17, 12, null, null, null], [14, 16, 19, 21, 23, 21, 19, 16], [12, null, 16, null, 12, null, null, null]],
  [[16, null, 12, null, 16, 19, null, 16], [17, null, 21, null, 24, null, 21, null], [19, 21, 19, 17, 14, null, 11, null], [12, 14, 16, 19, 24, null, null, null]],
  [[24, null, 21, null, 19, null, 16, null], [21, null, 17, null, 12, null, 17, 21], [23, 21, 19, null, 14, null, 19, null], [24, 19, 16, 12, null, 12, null, null]],
];
const Music = {
  mode: 'happy', step: 0, next: 0, timer: null, bpm: 118, phrase: 0,
  start() {
    if (this.timer || !AUD.ctx) return;
    this.next = AUD.ctx.currentTime + 0.1;
    this.timer = setInterval(() => this.tick(), 50);
  },
  setMode(m) { this.mode = m; },
  tick() {
    const A = AUD.ctx; if (!A) return;
    const e = 60 / this.bpm / 2; // eighth note
    while (this.next < A.currentTime + 0.2) { this.play(this.step, this.next, e); this.next += e; this.step++; }
  },
  pluck(f, t, d, v) { // ukulele-ish pluck
    const A = AUD.ctx, o1 = A.createOscillator(), o2 = A.createOscillator(), g = A.createGain(), lp = A.createBiquadFilter();
    o1.type = 'triangle'; o2.type = 'square'; o1.frequency.value = f; o2.frequency.value = f * 1.003;
    lp.type = 'lowpass'; lp.frequency.setValueAtTime(f * 6, t); lp.frequency.exponentialRampToValueAtTime(f * 1.5, t + d);
    const g2 = A.createGain(); g2.gain.value = 0.25;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o1.connect(lp); o2.connect(g2).connect(lp); lp.connect(g).connect(AUD.music);
    o1.start(t); o2.start(t); o1.stop(t + d + 0.05); o2.stop(t + d + 0.05);
  },
  didge(f, t, d, v, wob) { // didgeridoo drone: buzzy saw through a wobbling filter
    const A = AUD.ctx, o = A.createOscillator(), lp = A.createBiquadFilter(), g = A.createGain(), lfo = A.createOscillator(), lg = A.createGain();
    o.type = 'sawtooth'; o.frequency.value = f;
    lp.type = 'lowpass'; lp.frequency.value = 380; lp.Q.value = 9;
    lfo.frequency.value = wob; lg.gain.value = 220; lfo.connect(lg).connect(lp.frequency);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.08); g.gain.setValueAtTime(v, t + d - 0.1); g.gain.linearRampToValueAtTime(0.0001, t + d);
    o.connect(lp).connect(g).connect(AUD.music);
    o.start(t); lfo.start(t); o.stop(t + d + 0.05); lfo.stop(t + d + 0.05);
  },
  kick(t, v = 0.5) { tone(130, 0.18, 'sine', v, -85, t - AUD.ctx.currentTime, AUD.music); },
  sticks(t, v = 0.18) { noiseHit(t, 0.035, 2600, 6, v, AUD.music); },
  play(i, t, e) {
    const bar = Math.floor(i / 8) % 8, s = i % 8;
    if (i % 32 === 0) this.phrase = Math.floor(Math.random() * PHRASES.length);
    const ch = CHORDS[bar];
    if (this.mode === 'hungry') {            // tense: creeping bass, ticking sticks, growly didge
      if (s === 0) { this.didge(N(-24), t, e * 8, 0.12, 3); this.kick(t, 0.45); }
      this.sticks(t, s % 2 ? 0.06 : 0.12);
      const creep = [0, null, 1, null, 0, null, 1, 3][s];
      if (creep != null) this.pluck(N(-12 + creep), t, e * 0.9, 0.16);
      return;
    }
    // happy bush-band groove
    if (s === 0 && bar % 2 === 0) this.didge(N(ch[0] - 24), t, e * 16, 0.05, 5);
    if (s === 0 || s === 4) this.kick(t, 0.4);
    if (s === 2 || s === 6) this.sticks(t, 0.2); else if (s === 7 && Math.random() < 0.5) this.sticks(t, 0.1);
    const bassPat = [ch[0], null, null, ch[2], ch[0], null, ch[0] + 12, null][s];
    if (bassPat != null) this.pluck(N(bassPat - 24), t, e * 1.6, 0.22);
    if (s % 2 === 1) for (const n of ch) this.pluck(N(n), t, e * 0.7, 0.05); // off-beat uke strum
    if (this.mode === 'happy') {
      const m = PHRASES[this.phrase][bar % 4][s];
      if (m != null) this.pluck(N(m), t, e * 1.5, 0.13);
    }
  },
};

/* ---------------- Voices ---------------- */
const VOICE_STYLE = {
  billy:    { pitch: 0.4, rate: 0.95, blip: 150, wave: 'sawtooth', male: true },
  wazza:    { pitch: 1.9, rate: 1.2, blip: 880, wave: 'triangle' },
  shazza:   { pitch: 1.7, rate: 1.15, blip: 760, wave: 'triangle' },
  bazza:    { pitch: 0.75, rate: 0.85, blip: 330, wave: 'square', male: true },
  giant:    { pitch: 0.1, rate: 0.7, blip: 90, wave: 'sawtooth', male: true },
  narrator: { pitch: 1.0, rate: 0.95, blip: 0 },
};
const Voice = {
  voices: [], has: 'speechSynthesis' in window, token: 0, blipTimer: null,
  init() {
    if (!this.has) return;
    const load = () => { this.voices = speechSynthesis.getVoices() || []; };
    load(); try { speechSynthesis.addEventListener('voiceschanged', load); } catch (e) { speechSynthesis.onvoiceschanged = load; }
  },
  pick(style) {
    const v = this.voices.filter(x => /^en/i.test(x.lang));
    if (!v.length) return null;
    const au = v.filter(x => /AU/i.test(x.lang));
    const pool = au.length ? au : (v.filter(x => /GB/i.test(x.lang)).length ? v.filter(x => /GB/i.test(x.lang)) : v);
    const maleRe = /male|james|lee|daniel|david|george|guy|ryan|william|thomas|fred|alex/i, femRe = /female|karen|catherine|zira|samantha|natasha|hazel|susan|libby|sonia|tessa/i;
    return (style.male ? pool.find(x => maleRe.test(x.name) && !/female/i.test(x.name)) : pool.find(x => femRe.test(x.name))) || pool[0];
  },
  stop() {
    this.token++;
    if (this.has) try { speechSynthesis.cancel(); } catch (e) { }
    clearInterval(this.blipTimer); this.blipTimer = null; duck(false);
  },
  // Speak a line in a character voice. Calls done() when finished (or after a safe timeout).
  say(text, who, done) {
    this.stop();
    const my = this.token, style = VOICE_STYLE[who] || VOICE_STYLE.narrator;
    const clean = text.replace(/\*/g, '').replace(/\n/g, ' ').replace(/["“”]/g, '');
    const est = 0.9 + clean.length * 0.062 / style.rate;
    let finished = false;
    const finish = () => { if (finished || my !== this.token) return; finished = true; clearInterval(this.blipTimer); this.blipTimer = null; duck(false); done && done(); };
    if (!AUD.soundOn) { setTimeout(finish, est * 700); return est; }
    duck(true);
    // cartoon chatter blips (also the whole "voice" on devices without text-to-speech)
    if (style.blip && AUD.ctx) {
      let n = 0; const max = Math.ceil(est * 9);
      this.blipTimer = setInterval(() => {
        if (my !== this.token || n++ > max) { clearInterval(this.blipTimer); return; }
        if (Math.random() < 0.25) return;
        tone(style.blip * (0.8 + Math.random() * 0.5), 0.07, style.wave, this.has ? 0.025 : 0.06, Math.random() < 0.5 ? 60 : -40);
      }, 95);
    }
    if (this.has) {
      try {
        const u = new SpeechSynthesisUtterance(clean);
        const v = this.pick(style); if (v) u.voice = v;
        u.lang = v ? v.lang : 'en-AU'; u.pitch = style.pitch; u.rate = style.rate; u.volume = 1;
        u.onend = finish; u.onerror = finish;
        speechSynthesis.speak(u);
      } catch (e) { }
    }
    setTimeout(finish, (est * 1.9 + 1.5) * 1000); // safety net if the browser never reports the end
    if (!this.has) setTimeout(finish, est * 1000);
    return est;
  },
};
Voice.init();
