// All sound is computed here, sample by sample, before it is needed, so nothing waits when you cut.
const RATE = 44100, TAU = Math.PI * 2;
const noise = (() => { let s = 1; return () => { s = (s * 16807) % 2147483647; return s / 1073741823.5 - 1; }; })();
const make = (sec, f) => { const a = new Float32Array(sec * RATE | 0); f(a); let m = 0; for (const v of a) m = Math.max(m, Math.abs(v)); const n = a.length, e = Math.min(400, n); for (let i = 0; i < e; i++) a[n - 1 - i] *= i / e; return { a, m }; };
const norm = ({ a, m }, to) => { for (let i = 0; i < a.length; i++) a[i] = Math.tanh(a[i] / m * 1.5) / Math.tanh(1.5) * to; return a; };

export const RECIPES = {
  // a blade through air, then weight
  cut: () => norm(make(.55, (o) => { let lp = 0, bp = 0; for (let i = 0; i < o.length; i++) { const t = i / RATE, f = .55 * Math.exp(-t * 14) + .05, n = noise(); lp += f * (n - lp); bp += .02 * (lp - bp); o[i] = (lp - bp) * Math.exp(-t * 13) * 1.5 + Math.sin(TAU * (62 * t + 5.5 * (1 - Math.exp(-t * 26)))) * Math.exp(-t * 9) * .95 + Math.sin(TAU * 2350 * t) * Math.exp(-t * 26) * .16 + Math.sin(TAU * 3610 * t) * Math.exp(-t * 32) * .11; } }), .8),
  // stone breaking: grains of filtered noise
  shatter: () => norm(make(.5, (o) => { for (let k = 0; k < 15; k++) { const at = k ? (noise() * .5 + .5) ** 1.6 * .24 * RATE | 0 : 0, f = 380 + (noise() * .5 + .5) * 2100, d = 40 + (noise() * .5 + .5) * 60, q = .6 + (noise() * .5 + .5) * .6; let y1 = 0, y2 = 0; const c = 2 * Math.cos(TAU * f / RATE) * .985; for (let i = at; i < o.length; i++) { const t = (i - at) / RATE, x = noise() * Math.exp(-t * d); const y = x * .14 + c * y1 - .97 * y2; y2 = y1; y1 = y; o[i] += y * q * Math.exp(-t * 9); } } for (let i = 0; i < o.length; i++) { const t = i / RATE; o[i] += Math.sin(TAU * (88 * t + 2 * (1 - Math.exp(-t * 40)))) * Math.exp(-t * 17) * 1.2; } }), .62),
  heart: () => norm(make(1.5, (o) => { let lp = 0; for (let i = 0; i < o.length; i++) { const t = i / RATE; lp += (.25 * Math.exp(-t * 5) + .01) * (noise() - lp); o[i] = Math.sin(TAU * (36 * t + 9 * (1 - Math.exp(-t * 12)))) * Math.exp(-t * 3) * 1.3 + lp * Math.exp(-t * 4) * 1.6 + (Math.sin(TAU * 196 * t) + Math.sin(TAU * 207.6 * t)) * Math.exp(-t * 4.5) * .2; } }), .92),
  steel: () => norm(make(1.1, (o) => { const F = [523, 1187, 1723, 2611, 3307, 4520]; for (let i = 0; i < o.length; i++) { const t = i / RATE; let v = noise() * Math.exp(-t * 90) * .7; F.forEach((f, k) => { v += Math.sin(TAU * f * t) * Math.exp(-t * (5 + k * 2.6)) * .34; }); o[i] = v + Math.sin(TAU * 90 * t) * Math.exp(-t * 20) * .7; } }), .55),
  mirror: () => norm(make(.8, (o) => { for (let i = 0; i < o.length; i++) { const t = i / RATE; o[i] = (Math.sin(TAU * 1318 * t) + .6 * Math.sin(TAU * 2637 * t) + .4 * Math.sin(TAU * 3956 * t)) * Math.exp(-t * 7); } }), .3),
  hit: () => norm(make(.9, (o) => { let lp = 0; for (let i = 0; i < o.length; i++) { const t = i / RATE; lp += (.4 * Math.exp(-t * 18) + .015) * (noise() - lp); o[i] = Math.sin(TAU * (31 * t + 7 * (1 - Math.exp(-t * 20)))) * Math.exp(-t * 5) * 1.5 + lp * Math.exp(-t * 8) * 1.8; } }), .92),
  aim: () => norm(make(.12, (o) => { for (let i = 0; i < o.length; i++) { const t = i / RATE; o[i] = Math.sin(TAU * 420 * t) * Math.exp(-t * 60) + noise() * Math.exp(-t * 200) * .4; } }), .16),
  tick: () => norm(make(.07, (o) => { for (let i = 0; i < o.length; i++) { const t = i / RATE; o[i] = Math.sin(TAU * 900 * t) * Math.exp(-t * 90); } }), .2),
  no: () => norm(make(.22, (o) => { for (let i = 0; i < o.length; i++) { const t = i / RATE; o[i] = Math.sign(Math.sin(TAU * 74 * t)) * Math.exp(-t * 18); } }), .24),
  wave: () => norm(make(2.2, (o) => { for (let i = 0; i < o.length; i++) { const t = i / RATE, e = Math.min(1, t * 24) * Math.exp(-t * 1.7); let v = 0; for (let k = 1; k < 9; k++) v += (Math.sin(TAU * 55 * k * t) + Math.sin(TAU * 58.3 * k * t)) / k * Math.exp(-t * k * .75); o[i] = v * e; } }), .5),
  pick: () => norm(make(.7, (o) => { for (let i = 0; i < o.length; i++) { const t = i / RATE; o[i] = (Math.sin(TAU * 110 * t) + .7 * Math.sin(TAU * 164.8 * t) + .4 * Math.sin(TAU * 329.6 * t)) * Math.exp(-t * 6) + noise() * Math.exp(-t * 60) * .5; } }), .5),
  over: () => norm(make(3.2, (o) => { for (let i = 0; i < o.length; i++) { const t = i / RATE; let v = 0; for (const f of [55, 58.3, 82.4, 27.5]) v += Math.sin(TAU * (f * t - f * .035 * t * t)); o[i] = v * Math.min(1, t * 60) * Math.exp(-t * 1.1); } }), .7),
};
// A slow machine under everything: 16 seconds, loops without a seam (every partial fits the loop).
export function drone() {
  const sec = 16, n = sec * RATE, a = new Float32Array(n), F = [[27.5, .5], [55, .42], [58.25, .24], [82.5, .2], [110.0625, .1], [116.5, .07]];
  for (const [f, v] of F) { const w = Math.round(f * sec) / sec, m = Math.round((.07 + v * .3) * sec) / sec, p = f; for (let i = 0; i < n; i++) { const t = i / RATE; a[i] += Math.sin(TAU * w * t) * v * (.62 + .38 * Math.sin(TAU * m * t + p)); } }
  for (let k = 0; k < 16; k += 2) for (const [d, v] of [[0, .8], [.27, .5]]) { const s = (k + d) * RATE | 0; for (let i = 0; i < .4 * RATE; i++) { const t = i / RATE; a[(s + i) % n] += Math.sin(TAU * (43 * t + 1.4 * (1 - Math.exp(-t * 30)))) * Math.exp(-t * 11) * v; } }
  for (let i = 0; i < n; i++) a[i] = Math.tanh(a[i] * .8) * .5; return a;
}

export class Sound {
  constructor(on = true) { this.on = on; this.buf = {}; }
  prepare() { for (const [k, f] of Object.entries(RECIPES)) this.buf[k] = f(); } // at load, before the first click
  start() { // from a click
    if (this.ctx) { this.ctx.resume(); return; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    const x = this.ctx = new C({ latencyHint: 'interactive' }); this.out = x.createGain(); this.out.gain.value = this.on ? .9 : 0; this.out.connect(x.destination);
    for (const k in this.buf) this.buf[k] = this.wrap(this.buf[k]);
    this.low = x.createBiquadFilter(); this.low.type = 'lowpass'; this.low.frequency.value = 160; this.bed = x.createGain(); this.bed.gain.value = 0; this.low.connect(this.bed); this.bed.connect(this.out);
    setTimeout(() => { const s = x.createBufferSource(); s.buffer = this.wrap(drone()); s.loop = true; s.connect(this.low); s.start(); this.bed.gain.linearRampToValueAtTime(.55, x.currentTime + 3); }, 700);
  }
  wrap(a) { const b = this.ctx.createBuffer(1, a.length, RATE); b.copyToChannel(a, 0); return b; }
  play(k, { rate = 1, gain = 1, pan = 0, after = 0 } = {}) {
    const x = this.ctx; if (!x || !this.on || !(this.buf[k] instanceof AudioBuffer)) return;
    const s = x.createBufferSource(), g = x.createGain(); s.buffer = this.buf[k]; s.playbackRate.value = rate; g.gain.value = gain; s.connect(g);
    if (pan && x.createStereoPanner) { const p = x.createStereoPanner(); p.pan.value = Math.max(-.8, Math.min(.8, pan)); g.connect(p); p.connect(this.out); } else g.connect(this.out);
    s.start(x.currentTime + after);
  }
  // 0 calm .. 1 about to die: opens the drone up. aiming: everything goes under water.
  mood(danger, aiming) { if (this.low) this.low.frequency.setTargetAtTime(aiming ? 90 : 150 + danger * 700, this.ctx.currentTime, .12); }
  toggle() { this.on = !this.on; if (this.out) this.out.gain.setTargetAtTime(this.on ? .9 : 0, this.ctx.currentTime, .02); return this.on; }
  pause(p) { if (this.ctx) (p ? this.ctx.suspend() : this.ctx.resume()); }
  handle(events) {
    let n = 0;
    for (const e of events) {
      if (e.type === 'cut') { this.play('cut', { rate: (e.echo ? .8 : 1) * Math.max(.72, 1.1 - e.wounds.length * .035), gain: e.echo ? .6 : 1 }); for (const p of e.paths) for (const s of p) { if (s.end === 'steel') this.play('steel', { pan: s.b.x / 640 - 1 }); if (s.end === 'mirror' || s.end === 'wall') this.play('mirror', { after: .02 }); } if (e.hearts.length) this.play('heart'); }
      else if (e.type === 'die' && n < 7) { this.play('shatter', { rate: 1.25 - Math.min(.5, e.size / 400) + n * .06, gain: .8, pan: e.c.x / 640 - 1, after: n * .035 }); n++; }
      else if (e.type === 'hit') this.play('hit', { rate: 1.3 - Math.min(.6, e.dmg / 30) });
      else if (e.type === 'wave') this.play('wave', { rate: e.boss ? .67 : 1 });
      else if (e.type === 'reckon') this.play('wave', { rate: .5, gain: .8 });
      else if (e.type === 'pick') this.play('pick');
      else if (e.type === 'over') this.play('over');
      else if (e.type === 'won') this.play('pick', { rate: .5 });
    }
  }
}
