// The playtest bot: looks at many lines, plays out each one with the real rules, takes the best.
import { CORE, RULES } from './data.js';

const WANT = ['twin', 'echo', 'sixth', 'brittle', 'bleed', 'shrapnel', 'rebound', 'refund', 'hide', 'shove', 'mend'];

export class Bot {
  // looks: how many lines it considers per cut (skill). wait: seconds between cuts. blind: cuts at random.
  constructor({ looks = 140, wait = .9, blind = false, seed = 7 } = {}) { this.o = { looks, wait, blind }; this.s = seed; this.next = 0; }
  rnd() { this.s = (this.s * 1664525 + 1013904223) >>> 0; return this.s / 4294967296; }
  worth(r) { let v = 0; for (const p of r.pieces) if (!p.mirror) v += p.size * (1 + .1 * p.hearts.length) + 26; return v; }
  aim(game) {
    const T = game.threats; if (!T.length) return null; const pts = [];
    for (const p of T) { pts.push(p.c); for (const h of p.hearts) pts.push(h, h, h); }
    let best = null;
    for (let i = 0; i < this.o.looks; i++) {
      const a = pts[this.rnd() * pts.length | 0], b = pts[this.rnd() * pts.length | 0]; let dx = b.x - a.x, dy = b.y - a.y;
      if (a === b || this.rnd() < .5 || Math.hypot(dx, dy) < 5) { const q = this.rnd() * Math.PI * 2; dx = Math.cos(q); dy = Math.sin(q); }
      const l = Math.hypot(dx, dy), c = { x: a.x, y: a.y, dx: dx / l, dy: dy / l }, paths = game.blades(c.x, c.y, c.dx, c.dy); if (!game.legal(paths)) continue;
      if (this.o.blind) return c;
      const v = this.worth(game.resolve(paths)); if (!best || v < best.v) best = { ...c, v };
    }
    return best;
  }
  choose(game) { return this.o.blind ? game.offers[this.rnd() * game.offers.length | 0] : game.hp < 45 && game.offers.includes('mend') ? 'mend' : [...game.offers].sort((a, b) => WANT.indexOf(a) - WANT.indexOf(b))[0]; }
  act(game) { // plays one decision when it is time
    if (game.phase === 'pick') { game.pick(this.choose(game)); this.next = 0; return; }
    if (game.phase === 'fight' && game.cuts > 0 && game.waveT >= this.next) { const a = this.aim(game); if (a) game.cut(a.x, a.y, a.dx, a.dy); this.next = game.waveT + this.o.wait; if (game.waveT < .1) this.next = this.o.wait; }
  }
}
export function playRun(game, bot, maxWave = 12) {
  let steps = 0; bot.next = 0; let w = game.wave;
  while (game.phase !== 'over' && game.phase !== 'won' && game.wave <= maxWave && steps < 60 * 60 * 20) { game.step(1 / 60); if (game.wave !== w) { w = game.wave; bot.next = 0; } bot.act(game); steps++; }
  return { wave: game.wave, won: game.phase === 'won', hp: game.hp, time: steps / 60, score: game.score, best: game.best };
}
export { CORE, RULES };
