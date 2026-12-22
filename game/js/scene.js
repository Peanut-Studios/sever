// Draws the play area on one 2D canvas. Slabs never overlap, so each color is one path for all of them:
// about a dozen fills a frame however many pieces there are. No blur, no filters, no layers.
import { ARENA, CORE, RULES } from './data.js';
import { RAW, PLATE } from './geo.js';

const { w: W, h: H } = ARENA, TAU = Math.PI * 2;
export const INK = { void: '#050404', slab: '#121214', ring: '#2a2b30', edge: '#a3a7ae', steel: '#f2f5f7', bone: '#dcdee3', hot: '#ff3a22', dim: '#8c0d0e', glass: '#b9c3ca' };
const MEAT = [[150, '#260405'], [104, '#4d0708'], [66, '#8c0d0e'], [34, '#d01a13'], [12, '#ff4a2e']];
const NUM = '"Six Caps"', lerp = (a, b, t) => a + (b - a) * t;

export class Scene {
  constructor(canvas) {
    this.c = canvas; this.g = canvas.getContext('2d', { alpha: false }); this.t = 0; this.clear(); this.shakeOn = true; this.maxDpr = 1.5; this.resize();
  }
  clear() { this.bits = []; this.scars = []; this.flash = []; this.rings = []; this.beams = []; this.shake = { x: 0, y: 0, a: 0 }; this.hurt = 0; this.pop = null; this.dirty = true; }
  resize() {
    const css = this.c.clientWidth || W, k = Math.min(this.maxDpr, window.devicePixelRatio || 1), w = Math.min(1920, Math.max(640, Math.round(css * k)));
    if (this.c.width !== w) { this.c.width = w; this.c.height = Math.round(w * H / W); } this.dirty = true;
  }
  get busy() { return this.dirty || this.bits.length > 0 || this.flash.length > 0 || this.rings.length > 0 || this.beams.length > 0 || this.shake.a > .2 || this.hurt > .01 || !!this.pop; }

  // ---- things that happened
  bit(x, y, vx, vy, w, l, hot, tri) { if (this.bits.length < 420) this.bits.push({ x, y, vx, vy, a: Math.random() * TAU, s: (Math.random() - .5) * 9, w, l, m: l, hot, tri }); }
  kick(x, y, a) { if (this.shakeOn) this.shake = { x, y, a: Math.min(26, this.shake.a + a), t: 0 }; }
  handle(events) {
    for (const e of events) {
      if (e.type === 'cut') {
        for (const p of e.paths) for (const s of p) { this.flash.push({ s, l: 1, echo: e.echo }); this.scars.push({ s, l: 1 }); if (s.end === 'steel') for (let i = 0; i < 16; i++) { const a = Math.atan2(-s.dy, -s.dx) + (Math.random() - .5) * 2.2, v = 120 + Math.random() * 420; this.bit(s.b.x, s.b.y, Math.cos(a) * v, Math.sin(a) * v, 3 + Math.random() * 8, .25 + Math.random() * .3, 2); } }
        if (this.scars.length > 24) this.scars.splice(0, this.scars.length - 24);
        const s = e.paths[0][0]; this.kick(-s.dy, s.dx, 3 + Math.min(16, e.wounds.length * 1.6 + e.kills * 1.4));
        for (const w of e.wounds) { const l = Math.hypot(w.b.x - w.a.x, w.b.y - w.a.y) || 1, nx = -(w.b.y - w.a.y) / l, ny = (w.b.x - w.a.x) / l, n = Math.min(12, 3 + l / 26); for (let i = 0; i < n; i++) { const k = Math.random(), q = Math.random() < .5 ? -1 : 1, v = 70 + Math.random() * 330; this.bit(lerp(w.a.x, w.b.x, k), lerp(w.a.y, w.b.y, k), nx * q * v, ny * q * v, 4 + Math.random() * 15, .3 + Math.random() * .5, 1); } }
        for (const h of e.hearts) { this.rings.push({ x: h.x, y: h.y, l: 1, r: 250 }); for (let i = 0; i < 26; i++) { const a = Math.random() * TAU, v = 100 + Math.random() * 560; this.bit(h.x, h.y, Math.cos(a) * v, Math.sin(a) * v, 6 + Math.random() * 20, .4 + Math.random() * .6, Math.random() < .3 ? 2 : 1); } }
      } else if (e.type === 'die') { // the piece breaks along lines to its center
        const n = e.p.length; for (let i = 0; i < n; i++) { const a = e.p[i], b = e.p[(i + 1) % n], x = (a.x + b.x + e.c.x) / 3, y = (a.y + b.y + e.c.y) / 3, l = Math.hypot(x - e.c.x, y - e.c.y) || 1, v = 60 + Math.random() * 150; this.bit(x, y, (x - e.c.x) / l * v + e.vx, (y - e.c.y) / l * v + e.vy, 0, .45 + Math.random() * .4, i % 2, [a.x - x, a.y - y, b.x - x, b.y - y, e.c.x - x, e.c.y - y]); }
      } else if (e.type === 'hit') { this.hurt = 1; this.rings.push({ x: CORE.x, y: CORE.y, l: 1, r: 120 + e.size * .3 }); const dx = CORE.x - e.c.x, dy = CORE.y - e.c.y, l = Math.hypot(dx, dy) || 1; this.kick(dx / l, dy / l, 6 + e.dmg * 1.3); for (let i = 0; i < 14; i++) { const a = Math.random() * TAU, v = 80 + Math.random() * 380; this.bit(CORE.x, CORE.y, Math.cos(a) * v, Math.sin(a) * v, 5 + Math.random() * 14, .3 + Math.random() * .5, Math.random() < .5 ? 2 : 1); } }
      else if (e.type === 'chip') this.beams.push({ a: e.from, b: e.to, l: 1 });
      else if (e.type === 'tally' && e.n >= 3) this.pop = { n: e.n, l: 1 };
    }
    if (events.length) this.dirty = true;
  }
  update(dt) {
    this.t += dt; const fade = (list, k) => { for (const o of list) o.l -= dt * k; return list.filter((o) => o.l > 0); };
    for (const b of this.bits) { b.x += b.vx * dt; b.y += b.vy * dt; const q = Math.exp(-dt * 2.4); b.vx *= q; b.vy *= q; b.a += b.s * dt; b.l -= dt; }
    this.bits = this.bits.filter((b) => b.l > 0); this.flash = fade(this.flash, 5.5); this.rings = fade(this.rings, 2.2); this.beams = fade(this.beams, 4); this.scars = fade(this.scars, .1); this.hurt *= Math.exp(-dt * 3.2);
    this.shake.a *= Math.exp(-dt * 9); if (this.pop) { this.pop.l -= dt * 1.15; if (this.pop.l <= 0) this.pop = null; }
  }

  // ---- drawing. o: { game, aim: {x, y, preview} | null, ghost: bool, dim }
  draw({ game, aim = null, ghost = null, dim = 0, title = false }) {
    const g = this.g, k = this.c.width / W; this.dirty = false;
    const sh = this.shake, q = sh.a > .2 ? Math.sin(this.t * 78) * sh.a : 0; g.setTransform(k, 0, 0, k, sh.x * q * k, sh.y * q * k);
    g.fillStyle = INK.void; g.fillRect(-40, -40, W + 80, H + 80); g.lineJoin = 'miter'; g.miterLimit = 3; g.lineCap = 'butt';
    for (const s of this.scars) { g.strokeStyle = `rgba(110,10,12,${s.l * .7})`; g.lineWidth = 1 + s.l * 1.5; this.line(s.s.a, s.s.b); }
    // slabs slide in at the start of a wave
    const e = game.phase === 'enter' ? (1 - Math.min(1, game.clock / RULES.enter)) ** 3 : 0;
    const P = game.pieces, off = e ? P.map((o) => { const l = Math.hypot(o.c.x - CORE.x, o.c.y - CORE.y) || 1; return [(o.c.x - CORE.x) / l * 800 * e, (o.c.y - CORE.y) / l * 800 * e]; }) : null;
    this.pieces(P, off);
    if (aim && aim.preview) this.preview(aim);
    this.particles();
    this.labels(P, off, aim && aim.preview);
    this.core(game);
    for (const f of this.flash) { g.strokeStyle = f.echo ? INK.hot : '#fff'; g.lineWidth = 1 + f.l * (f.echo ? 9 : 17); this.line(f.s.a, f.s.b); }
    if (aim && aim.preview) this.blade(aim);
    if (ghost) this.ghost(ghost);
    if (this.pop && !title) { const n = this.pop, z = 200 + 60 * n.l; g.globalAlpha = Math.min(1, n.l * 1.8); g.font = `${z}px ${NUM}`; g.textAlign = 'center'; g.lineWidth = 16; g.strokeStyle = INK.void; g.lineJoin = 'round'; g.strokeText('×' + n.n, W / 2, 268); g.fillStyle = n.n >= 6 ? INK.hot : '#fff'; g.fillText('×' + n.n, W / 2, 268); g.globalAlpha = 1; }
    if (this.hurt > .02) { g.fillStyle = `rgba(255,40,20,${this.hurt * .34})`; g.fillRect(-40, -40, W + 80, H + 80); }
    if (title) { const f = g.createLinearGradient(0, 0, W, 0); f.addColorStop(0, 'rgba(5,4,4,.97)'); f.addColorStop(.46, 'rgba(5,4,4,.93)'); f.addColorStop(.72, 'rgba(5,4,4,.1)'); g.fillStyle = f; g.fillRect(-40, -40, W + 80, H + 80); }
    if (dim) { g.fillStyle = `rgba(5,4,4,${dim})`; g.fillRect(-40, -40, W + 80, H + 80); }
  }
  line(a, b) { const g = this.g; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke(); }
  poly(p, x = 0, y = 0) { const g = this.g; g.moveTo(p[0].x + x, p[0].y + y); for (let i = 1; i < p.length; i++) g.lineTo(p[i].x + x, p[i].y + y); g.closePath(); }
  pieces(P, off) {
    const g = this.g, each = (f) => { for (let i = 0; i < P.length; i++) f(P[i], off ? off[i][0] : 0, off ? off[i][1] : 0); };
    g.fillStyle = INK.slab; g.beginPath(); each((o, x, y) => { if (!o.mirror) this.poly(o.p, x, y); }); g.fill();
    g.strokeStyle = INK.ring; g.lineWidth = 1.2; g.beginPath(); each((o, x, y) => { for (const r of o.art) this.poly(r, x, y); }); g.stroke();
    for (const [d, col] of MEAT) {
      g.fillStyle = col; g.beginPath();
      each((o, x, y) => { if (o.mirror) return; const f = Math.min(.96, d / Math.sqrt(o.size * 100) * 1.1), n = o.p.length, cx = o.c.x + x, cy = o.c.y + y; for (let i = 0; i < n; i++) { const a = o.p[i]; if (a.f !== RAW) continue; const b = o.p[(i + 1) % n], ax = a.x + x, ay = a.y + y, bx = b.x + x, by = b.y + y; g.moveTo(ax, ay); g.lineTo(bx, by); g.lineTo(lerp(bx, cx, f), lerp(by, cy, f)); g.lineTo(lerp(ax, cx, f), lerp(ay, cy, f)); g.closePath(); } });
      g.fill();
    }
    g.strokeStyle = INK.edge; g.lineWidth = 3.2; g.beginPath(); each((o, x, y) => { if (o.mirror) return; const n = o.p.length; for (let i = 0; i < n; i++) if (!o.p[i].f) { const a = o.p[i], b = o.p[(i + 1) % n]; g.moveTo(a.x + x, a.y + y); g.lineTo(b.x + x, b.y + y); } }); g.stroke();
    // steel: a thick white slab of an edge, set inside the outline
    g.fillStyle = INK.steel; g.beginPath(); each((o, x, y) => { const n = o.p.length; for (let i = 0; i < n; i++) if (o.p[i].f === PLATE) { const a = o.p[i], b = o.p[(i + 1) % n], l = Math.hypot(b.x - a.x, b.y - a.y) || 1, nx = -(b.y - a.y) / l * 13, ny = (b.x - a.x) / l * 13, tx = (b.x - a.x) / l * 5, ty = (b.y - a.y) / l * 5; g.moveTo(a.x + x, a.y + y); g.lineTo(b.x + x, b.y + y); g.lineTo(b.x + x + nx - tx, b.y + y + ny - ty); g.lineTo(a.x + x + nx + tx, a.y + y + ny + ty); g.closePath(); } }); g.fill();
    if (P.some((o) => o.mirror)) {
      g.fillStyle = INK.glass; g.beginPath(); each((o, x, y) => { if (o.mirror) this.poly(o.p, x, y); }); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 4; g.stroke();
      g.fillStyle = '#7d8a93'; g.beginPath(); each((o, x, y) => { if (!o.mirror) return; const n = o.p.length; for (let i = 0; i < n; i += 2) { const a = o.p[i], b = o.p[(i + 1) % n]; g.moveTo(a.x + x, a.y + y); g.lineTo(b.x + x, b.y + y); g.lineTo(o.c.x + x, o.c.y + y); g.closePath(); } }); g.fill();
    }
    const beat = 1 + Math.max(0, Math.sin(this.t * 5.2)) ** 6 * .28, R = RULES.heartR;
    const dia = (r) => { g.beginPath(); each((o, x, y) => { for (const h of o.hearts) { g.moveTo(h.x + x, h.y + y - r); g.lineTo(h.x + x + r, h.y + y); g.lineTo(h.x + x, h.y + y + r); g.lineTo(h.x + x - r, h.y + y); g.closePath(); } }); };
    if (P.some((o) => o.hearts.length)) { dia(R * 2.1 * beat); g.fillStyle = INK.dim; g.fill(); dia(R * 1.45); g.fillStyle = INK.hot; g.fill(); dia(R * .62 * beat); g.fillStyle = '#fff'; g.fill(); }
  }
  labels(P, off, pv) {
    const g = this.g, skip = pv && pv.ok ? pv.touched : null; g.textAlign = 'center'; g.fillStyle = INK.bone;
    P.forEach((o, i) => { if (o.mirror || o.size < 40 || (skip && skip.has(o.id))) return; const z = Math.max(30, Math.min(64, 22 + Math.sqrt(o.size) * 1.5)); g.font = `${z}px ${NUM}`; let y = o.c.y + z * .36; for (const h of o.hearts) if (Math.abs(h.x - o.c.x) < 40 && Math.abs(h.y - o.c.y) < 40) y = h.y + 38 + z * .72; g.fillText(Math.round(o.size), o.c.x + (off ? off[i][0] : 0), y + (off ? off[i][1] : 0)); });
  }
  preview({ preview: v }) { // what this cut would do: dying parts go solid red
    if (!v.ok) return; const g = this.g;
    g.fillStyle = INK.hot; g.beginPath(); for (const d of v.dead) this.poly(d.p); g.fill();
    g.fillStyle = INK.void; g.textAlign = 'center'; for (const d of v.dead) { if (d.size < 14) continue; g.font = `${Math.max(26, Math.min(60, 20 + Math.sqrt(d.size) * 1.5))}px ${NUM}`; g.fillText(Math.round(d.size), d.c.x, d.c.y + 14); }
    for (const s of v.split) { g.fillStyle = '#fff'; g.font = `${Math.max(28, Math.min(56, 20 + Math.sqrt(s.size) * 1.4))}px ${NUM}`; let y = s.c.y + 15; for (const h of s.hearts) if (Math.abs(h.x - s.c.x) < 40 && Math.abs(h.y - s.c.y) < 44) y = h.y + 82; g.fillText(Math.round(s.size), s.c.x, y); }
  }
  blade({ x, y, preview: v }) {
    const g = this.g; g.strokeStyle = v.ok ? '#fff' : '#6b6e75'; g.fillStyle = '#fff';
    v.paths.forEach((p, i) => { g.lineWidth = i ? 1.4 : 2.4; g.setLineDash([16, 9]); g.lineDashOffset = -this.t * 46; for (const s of p) this.line(s.a, s.b); g.setLineDash([]); const z = p[p.length - 1]; if (z.end === 'steel') { g.lineWidth = 7; const r = 20; this.line({ x: z.b.x - z.dy * r, y: z.b.y + z.dx * r }, { x: z.b.x + z.dy * r, y: z.b.y - z.dx * r }); } });
    if (v.ok) for (const w of v.wounds) { g.fillRect(w.a.x - 4, w.a.y - 4, 8, 8); g.fillRect(w.b.x - 4, w.b.y - 4, 8, 8); }
    g.lineWidth = 2; g.beginPath(); g.arc(x, y, 9, 0, TAU); g.stroke();
    if (!v.ok) { g.strokeStyle = INK.hot; g.lineWidth = 5; const r = 30; this.line({ x: CORE.x - r, y: CORE.y - r }, { x: CORE.x + r, y: CORE.y + r }); this.line({ x: CORE.x + r, y: CORE.y - r }, { x: CORE.x - r, y: CORE.y + r }); }
  }
  ghost({ a, b }) { // the first wave shows the gesture until you make it
    const g = this.g, k = (this.t % 2.2) / 1.5, q = Math.min(1, k), z = q * q * (3 - 2 * q), x = lerp(a.x, b.x, z), y = lerp(a.y, b.y, z); g.globalAlpha = k > 1 ? Math.max(0, 1 - (k - 1) * 2.4) : 1; g.strokeStyle = '#fff'; g.lineWidth = 2.4; g.setLineDash([12, 8]); this.line(a, { x, y }); g.setLineDash([]); g.beginPath(); g.arc(a.x, a.y, 8, 0, TAU); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, 14, 0, TAU); g.fill(); g.globalAlpha = 1;
  }
  particles() {
    const g = this.g;
    for (const [h, col] of [[0, INK.dim], [1, INK.hot], [2, '#fff']]) {
      g.fillStyle = col; g.beginPath();
      for (const b of this.bits) if (b.hot === h) {
        const k = Math.min(1, b.l / b.m * 1.6), c = Math.cos(b.a) * k, s = Math.sin(b.a) * k;
        if (b.tri) { const t = b.tri, r = b.r ||= Math.random() * .8 - .4, u = Math.cos(r * (1 - b.l / b.m) * 3) * k, w = Math.sin(r * (1 - b.l / b.m) * 3) * k; g.moveTo(b.x + t[0] * u - t[1] * w, b.y + t[0] * w + t[1] * u); g.lineTo(b.x + t[2] * u - t[3] * w, b.y + t[2] * w + t[3] * u); g.lineTo(b.x + t[4] * u - t[5] * w, b.y + t[4] * w + t[5] * u); } else { g.moveTo(b.x + c * b.w, b.y + s * b.w); g.lineTo(b.x - c * b.w * .6 - s * b.w * .24, b.y - s * b.w * .6 + c * b.w * .24); g.lineTo(b.x - c * b.w * .6 + s * b.w * .24, b.y - s * b.w * .6 - c * b.w * .24); }
        g.closePath();
      }
      g.fill();
    }
    for (const r of this.rings) { g.strokeStyle = `rgba(255,255,255,${r.l})`; g.lineWidth = 1 + r.l * 7; const q = r.r * (1 - r.l * r.l); g.beginPath(); g.moveTo(r.x, r.y - q); g.lineTo(r.x + q, r.y); g.lineTo(r.x, r.y + q); g.lineTo(r.x - q, r.y); g.closePath(); g.stroke(); }
    for (const b of this.beams) { g.strokeStyle = `rgba(255,58,34,${b.l})`; g.lineWidth = 1 + b.l * 3; this.line(b.a, b.b); }
  }
  core(game) {
    const g = this.g, low = game.hp < 35, r = CORE.r, s = r * 1.9 + (low ? Math.sin(this.t * 9) * 2.5 : 0), { x, y } = CORE;
    const d = (q) => { g.beginPath(); g.moveTo(x, y - q); g.lineTo(x + q, y); g.lineTo(x, y + q); g.lineTo(x - q, y); g.closePath(); };
    d(s + 8); g.fillStyle = INK.void; g.fill(); d(s); g.strokeStyle = low ? INK.hot : '#fff'; g.lineWidth = 2; g.stroke(); d(r * .85); g.fillStyle = low ? INK.hot : '#fff'; g.fill();
  }
}
