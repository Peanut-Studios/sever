// The rules of Sever. Pure and seeded: no DOM, runs in Node.
// phase: enter -> fight -> reckon -> pick -> (enter ...) | over | won
import { ARENA, CORE, RULES, KINDS, WAVES, LAST, UPS } from './data.js';
import { SKIN, RAW, PLATE, area, centroid, half, reach, segDist, polyDist, chord, overlap } from './geo.js';
import { makeRng } from './rng.js';

const sizeOf = (p) => Math.abs(area(p)) / 100;
const TAU = Math.PI * 2;
const OUT = 700; // how far a blade runs past the screen, so slabs half outside are cut whole

export class Game {
  constructor(seed = 1) {
    this.rng = makeRng(seed);
    this.seed = seed; this.hp = RULES.hp; this.wave = 0; this.score = 0; this.killed = 0; this.best = 0; this.cutsMade = 0;
    this.ups = {}; this.pieces = []; this.pending = []; this.events = []; this.offers = []; this.nextId = 1; this.t = 0; this.aiming = false;
    this.startWave();
  }
  lv(id) { return this.ups[id] || 0; }
  get maxCuts() { return RULES.cuts + this.lv('sixth'); }
  get kill() { return RULES.kill + 20 * this.lv('brittle'); }
  get maxHp() { return RULES.hp; }
  get threats() { return this.pieces.filter((p) => !p.mirror); }
  get mass() { let m = 0; for (const p of this.pieces) if (!p.mirror) m += p.size; return m; }
  hurt(size) { return size * RULES.dmg * (1 + .12 * Math.max(0, this.wave - LAST)) * 0.75 ** this.lv('hide'); }
  emit(type, data = {}) { this.events.push({ type, ...data }); }
  take() { const e = this.events; this.events = []; return e; }

  // ---- waves
  waveDef(n) {
    if (n <= LAST) return WAVES[n - 1];
    const k = n - LAST, R = this.rng, grow = Math.min(1.3, 1 + k * 0.06), g = [{ kind: 'slab', n: R.int(3, 6), size: 380 * grow, k: 2 + (k >> 2) }];
    const pool = [{ kind: 'heart', n: 6, size: 700 * grow, k: 2 }, { kind: 'plated', n: 5, size: 430 * grow, k: 3 }, { kind: 'shard', n: 4, size: 180 * grow, k: 4 }, { kind: 'mirror', n: 4, size: 170, k: 2 }, { kind: 'slab', n: 3, size: 200 * grow, k: 6 }];
    if (k % 5 === 0) return { say: '', boss: 'ANOTHER ONE', g: [{ kind: 'boss', n: R.int(5, 9), size: 3000 * grow, k: 1, hearts: 3 + (k / 5 | 0), plates: 3 }, pool[2]] };
    g.push(...R.pickDistinct(pool, 2));
    return { say: '', g };
  }
  startWave() {
    this.wave++; const def = this.waveDef(this.wave);
    this.def = def; this.phase = 'enter'; this.clock = 0; this.waveT = 0; this.bleedT = 0; this.cuts = this.maxCuts; this.pending = []; this.pieces = [];
    const list = def.g.flatMap((g) => Array.from({ length: g.k }, () => g)).sort((a, b) => b.size - a.size);
    for (let go = 0; go < 12; go++) { // lay the slabs out until none sits inside another; a board that will not fit gets smaller slabs
      this.pieces = []; this.lay(list); if (this.settle() < 6) break;
      if (go > 2) list.forEach((g, i) => { if (g.kind !== 'boss') list[i] = { ...g, size: g.size * .95 }; });
    }
    this.emit('wave', { wave: this.wave, say: def.say, boss: def.boss });
  }
  lay(list) {
    const R = this.rng, a0 = R.next() * TAU;
    list.forEach((g, i) => {
      const boss = g.kind === 'boss', a = boss ? (R.next() < .5 ? 0 : Math.PI) : a0 + (i + (R.next() - .5) * .5) / list.length * TAU, d = 0.72 + R.next() * .3;
      this.add(g, CORE.x + Math.cos(a) * (boss ? 390 : 500 * d), CORE.y + Math.sin(a) * (boss ? 0 : 290 * d));
    });
  }
  settle() { // pushes slabs apart, off you and onto the screen; returns the worst overlap left, in px
    for (let i = 0; i < 170; i++) {
      this.separate(1);
      for (const p of this.pieces) { const q = this.near(p); if (q < 95) { const l = Math.hypot(p.c.x - CORE.x, p.c.y - CORE.y) || 1; this.shift(p, (p.c.x - CORE.x) / l * 6, (p.c.y - CORE.y) / l * 6); } this.keepIn(p); }
    }
    let worst = 0; const P = this.pieces; for (let i = 0; i < P.length; i++) { if (this.near(P[i]) < 60) worst = 99; for (let j = i + 1; j < P.length; j++) { const m = overlap(P[i].p, P[j].p); if (m) worst = Math.max(worst, Math.hypot(m.x, m.y)); } }
    return worst;
  }
  add(g, x, y) {
    const k = KINDS[g.kind], R = this.rng, n = g.n, a0 = R.next() * TAU, slim = g.slim || k.slim || 1, p = [];
    for (let i = 0; i < n; i++) { const a = (i + (R.next() - .5) * (slim < 1 ? .1 : .36)) / n * TAU + (slim < 1 ? Math.PI / n : 0), r = slim < 1 ? 1 : .88 + R.next() * .2; p.push({ x: Math.cos(a) * r, y: Math.sin(a) * r * slim, f: SKIN }); }
    const s = Math.sqrt(g.size * 100 / Math.abs(area(p))), turn = g.kind === 'boss' && slim < 1 ? Math.PI / 2 : a0, c = Math.cos(turn), q = Math.sin(turn);
    for (const v of p) { const vx = v.x * s, vy = v.y * s; v.x = x + vx * c - vy * q; v.y = y + vx * q + vy * c; }
    const plates = g.plates ?? k.plates ?? 0, hearts = [];
    if (plates) { // steel on the edges that face you
      const byFace = p.map((v, i) => { const w = p[(i + 1) % n]; return { i, d: Math.hypot((v.x + w.x) / 2 - CORE.x, (v.y + w.y) / 2 - CORE.y) }; }).sort((a, b) => a.d - b.d);
      for (let i = 0; i < plates; i++) p[g.n > 6 ? byFace[i * 2].i : byFace[i].i].f = PLATE;
    }
    const h = g.hearts ?? k.hearts ?? 0, m = centroid(p), rr = Math.sqrt(g.size * 100) * .27, ha = R.next() * TAU;
    for (let i = 0; i < h; i++) {
      if (slim < 1) { // a long slab carries its hearts in a zigzag, so no single line finds them all
        const u = Math.hypot(p[1].x - p[0].x, p[1].y - p[0].y) > Math.hypot(p[2].x - p[1].x, p[2].y - p[1].y) ? [p[0], p[1], p[2]] : [p[1], p[2], p[3]], k = (i / Math.max(1, h - 1) - .5) * .66, z = (i % 2 ? 1 : -1) * .2;
        hearts.push({ x: m.x + (u[1].x - u[0].x) * k + (u[2].x - u[1].x) * z, y: m.y + (u[1].y - u[0].y) * k + (u[2].y - u[1].y) * z });
      } else { const a = ha + i / h * TAU, q = rr * (h > 1 ? 1.2 : .7); hearts.push({ x: m.x + Math.cos(a) * q, y: m.y + Math.sin(a) * q }); }
    }
    const art = k.mirror ? [] : [.8, .6, .4, .2].map((z) => p.map((v) => ({ x: m.x + (v.x - m.x) * z, y: m.y + (v.y - m.y) * z, f: 0 })));
    const o = { id: this.nextId++, kind: g.kind, p, art, hearts, mirror: !!k.mirror, still: !!k.still, speed: (k.fast || 1) * (k.slow || 1), vx: 0, vy: 0, spin: k.mirror ? 0 : (R.next() - .5) * (g.kind === 'boss' ? .05 : .16) * (k.fast || 1), born: this.t };
    this.measure(o); this.pieces.push(o); return o;
  }
  measure(o) { o.size = sizeOf(o.p); o.c = centroid(o.p); o.r = reach(o.p, o.c); return o; }
  near(o) { return polyDist(o.p, CORE.x, CORE.y); }
  shift(o, dx, dy) { for (const v of o.p) { v.x += dx; v.y += dy; } for (const a of o.art) for (const v of a) { v.x += dx; v.y += dy; } for (const h of o.hearts) { h.x += dx; h.y += dy; } o.c.x += dx; o.c.y += dy; }
  turn(o, a) { const c = Math.cos(a), s = Math.sin(a), { x, y } = o.c, r = (v) => { const dx = v.x - x, dy = v.y - y; v.x = x + dx * c - dy * s; v.y = y + dx * s + dy * c; }; o.p.forEach(r); for (const q of o.art) q.forEach(r); o.hearts.forEach(r); }
  keepIn(o) { // the middle of a slab and its hearts stay on screen, so everything can be seen and reached
    let x0 = o.c.x, x1 = x0, y0 = o.c.y, y1 = y0; for (const h of o.hearts) { x0 = Math.min(x0, h.x); x1 = Math.max(x1, h.x); y0 = Math.min(y0, h.y); y1 = Math.max(y1, h.y); }
    const m = 36, dx = x0 < m ? m - x0 : Math.min(0, ARENA.w - m - x1), dy = y0 < m ? m - y0 : Math.min(0, ARENA.h - m - y1); if (dx || dy) this.shift(o, dx, dy);
  }
  separate(k) {
    const P = this.pieces;
    for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) {
      const a = P[i], b = P[j], dx = a.c.x - b.c.x, dy = a.c.y - b.c.y, r = a.r + b.r; if (dx * dx + dy * dy > r * r) continue;
      const m = overlap(a.p, b.p); if (!m) continue;
      const wa = a.mirror ? 1e5 : a.size, wb = b.mirror ? 1e5 : b.size, f = k / (wa + wb);
      this.shift(a, m.x * wb * f, m.y * wb * f); this.shift(b, -m.x * wa * f, -m.y * wa * f);
    }
  }

  // ---- the blade
  // The path a cut takes: it enters at the edge of the screen behind (x, y), runs along (dx, dy),
  // turns on mirrors, stops on steel, and turns on the screen edge when you have Rebound.
  trace(x, y, dx, dy, pieces = this.pieces) {
    const back = Math.min(dx > 0 ? x / dx : dx < 0 ? (x - ARENA.w) / dx : 1e9, dy > 0 ? y / dy : dy < 0 ? (y - ARENA.h) / dy : 1e9);
    let ax = x - dx * back, ay = y - dy * back, lead = OUT, walls = this.lv('rebound'); const segs = [];
    for (let n = 0; n <= RULES.bounces; n++) {
      let best = 1e9, hit = null;
      for (const o of pieces) {
        if (!o.mirror && !o.p.some((v) => v.f === PLATE)) continue;
        const c = chord(o.p, ax, ay, dx, dy); if (!c || c[0] < .01 - (n ? 0 : lead) || c[0] >= best) continue;
        if (o.mirror || o.p[c[2]].f === PLATE) { best = c[0]; hit = { o, e: c[2] }; }
      }
      const edge = Math.min(dx > 0 ? (ARENA.w - ax) / dx : dx < 0 ? -ax / dx : 1e9, dy > 0 ? (ARENA.h - ay) / dy : dy < 0 ? -ay / dy : 1e9);
      const wall = walls > 0 && best > edge, len = wall ? edge : Math.min(best, edge + OUT);
      segs.push({ a: { x: ax - dx * lead, y: ay - dy * lead }, b: { x: ax + dx * len, y: ay + dy * len }, dx, dy, end: wall ? 'wall' : hit ? (hit.o.mirror ? 'mirror' : 'steel') : 'out' });
      lead = 0;
      if (!wall && !(hit && hit.o.mirror)) break;
      ax += dx * len; ay += dy * len;
      if (wall) { walls--; if (Math.min(ax, ARENA.w - ax) < Math.min(ay, ARENA.h - ay)) dx = -dx; else dy = -dy; } else {
        const u = hit.o.p[hit.e], v = hit.o.p[(hit.e + 1) % hit.o.p.length], l = Math.hypot(v.x - u.x, v.y - u.y), nx = (v.y - u.y) / l, ny = (u.x - v.x) / l, k = 2 * (dx * nx + dy * ny); dx -= k * nx; dy -= k * ny;
      }
    }
    return segs;
  }
  // Every blade one cut sends out (Twin edge adds more).
  blades(x, y, dx, dy) {
    const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
    const all = [this.trace(x, y, dx, dy)];
    for (let i = 1; i <= this.lv('twin'); i++) { const o = i === 1 ? 46 : -46; all.push(this.trace(x - dy * o, y + dx * o, dx, dy)); }
    return all;
  }
  legal(paths) { return paths[0].every((s) => segDist(CORE.x, CORE.y, s.a, s.b) > CORE.r); }
  // What a set of blades would do. Changes nothing: the aim preview, the bot and the cut all use it.
  resolve(paths, pieces = this.pieces) {
    let now = pieces; const dead = [], hearts = [], wounds = []; const kill = this.kill;
    for (const path of paths) for (const s of path) {
      const len = Math.hypot(s.b.x - s.a.x, s.b.y - s.a.y), nx = -s.dy, ny = s.dx, next = [];
      for (const o of now) {
        const off = (o.c.x - s.a.x) * nx + (o.c.y - s.a.y) * ny;
        const c = o.mirror || Math.abs(off) > o.r ? null : chord(o.p, s.a.x, s.a.y, s.dx, s.dy);
        if (!c || c[0] < -1 || c[1] > len + 1) { next.push(o); continue; }
        const A = half(o.p, s.a.x, s.a.y, nx, ny), B = half(o.p, s.a.x, s.a.y, -nx, -ny);
        const sa = A.length > 2 ? sizeOf(A) : 0, sb = B.length > 2 ? sizeOf(B) : 0;
        if (Math.min(sa, sb) < 2) { next.push(o); continue; }
        const at = (t) => ({ x: s.a.x + s.dx * t, y: s.a.y + s.dy * t }), w = { a: at(c[0]), b: at(c[1]), size: o.size }; wounds.push(w);
        const cutH = o.hearts.filter((h) => Math.abs((h.x - s.a.x) * nx + (h.y - s.a.y) * ny) <= RULES.heartR), left = o.hearts.filter((h) => !cutH.includes(h));
        for (const h of cutH) hearts.push({ x: h.x, y: h.y });
        const all = cutH.length && !left.length;
        for (const [q, size, g] of [[A, sa, 1], [B, sb, -1]]) {
          const child = { ...o, id: 0, from: o.from || o.id, p: q, size, c: centroid(q), hearts: left.filter((h) => ((h.x - s.a.x) * nx + (h.y - s.a.y) * ny) * g > 0).map((h) => ({ ...h })), art: o.art, cuts: [...(o.cuts || []), [s.a.x, s.a.y, nx * g, ny * g]], kx: (o.kx || 0) + nx * g, ky: (o.ky || 0) + ny * g, side: g };
          child.r = reach(q, child.c);
          if (all || size < kill) dead.push({ ...child, heart: !!all }); else next.push(child);
        }
      }
      now = next;
    }
    return { pieces: now, dead, hearts, wounds };
  }
  preview(x, y, dx, dy) {
    const paths = this.blades(x, y, dx, dy), r = this.resolve(paths);
    return { paths, ok: this.legal(paths), dead: r.dead, hearts: r.hearts, wounds: r.wounds, split: r.pieces.filter((p) => p.cuts), touched: new Set([...r.dead, ...r.pieces].filter((p) => p.cuts).map((p) => p.from)), left: this.hurt(r.pieces.reduce((s, p) => s + (p.mirror ? 0 : p.size), 0)) };
  }
  cut(x, y, dx, dy) {
    if (this.phase !== 'fight' || this.cuts <= 0) return null;
    const paths = this.blades(x, y, dx, dy); if (!this.legal(paths)) return null;
    this.cuts--; this.cutsMade++;
    const n = this.land(paths);
    if (this.lv('echo')) this.pending.push({ x, y, dx: -dy, dy: dx, t: 1 });
    if (this.lv('refund') && n >= 6) { this.cuts++; this.emit('refund'); }
    if (!this.cuts) this.clock = 0;
    return n;
  }
  land(paths, echo = false) {
    const r = this.resolve(paths), shove = 92 * (1 + .7 * this.lv('shove'));
    this.emit('cut', { paths, wounds: r.wounds, echo, kills: r.dead.length, hearts: r.hearts });
    this.pieces = r.pieces;
    for (const o of r.pieces) if (o.cuts) {
      const l = Math.hypot(o.kx, o.ky) || 1; let kx = o.kx / l, ky = o.ky / l;
      if (this.lv('shove')) { const d = Math.hypot(o.c.x - CORE.x, o.c.y - CORE.y) || 1; kx += (o.c.x - CORE.x) / d * .6 * this.lv('shove'); ky += (o.c.y - CORE.y) / d * .6 * this.lv('shove'); }
      o.art = o.art.map((q) => o.cuts.reduce((p, c) => (p.length > 2 ? half(p, ...c) : p), q)).filter((q) => q.length > 2).map((q) => q.map((v) => ({ ...v })));
      o.vx += kx * shove; o.vy += ky * shove; o.spin += (this.rng.next() - .5) * .3; o.id = this.nextId++; delete o.cuts; delete o.from; delete o.kx; delete o.ky; o.hurtT = this.t;
    }
    for (const d of r.dead) this.die(d, echo ? 'echo' : 'cut');
    const n = this.chain(r.dead) + r.dead.length;
    this.best = Math.max(this.best, n); this.score += Math.round(r.dead.reduce((s, d) => s + d.size, 0) * (1 + .25 * Math.max(0, n - 1)));
    this.emit('tally', { n });
    return n;
  }
  die(o, by) { this.killed++; this.emit('die', { p: o.p, size: o.size, c: o.c, heart: o.heart, by, vx: (o.kx || 0) * 80, vy: (o.ky || 0) * 80 }); }
  shrink(o, loss) { const k = Math.sqrt(Math.max(.01, 1 - loss / o.size)), f = (v) => { v.x = o.c.x + (v.x - o.c.x) * k; v.y = o.c.y + (v.y - o.c.y) * k; }; o.p.forEach(f); o.art.forEach((a) => a.forEach(f)); o.hearts.forEach(f); this.measure(o); }
  chain(dead) { // Shrapnel: what shatters chips its neighbors, which can shatter too
    const lv = this.lv('shrapnel'); if (!lv) return 0; let n = 0; const queue = dead.slice(0, 40);
    while (queue.length) {
      const d = queue.shift(), near = this.pieces.filter((o) => !o.mirror && o.size > 0).map((o) => ({ o, q: Math.hypot(o.c.x - d.c.x, o.c.y - d.c.y) - o.r })).filter((q) => q.q < 190).sort((a, b) => a.q - b.q).slice(0, 3);
      for (const { o } of near) { this.emit('chip', { from: d.c, to: { ...o.c } }); this.shrink(o, 12 * lv); if (o.size < this.kill) { this.pieces = this.pieces.filter((q) => q !== o); this.die(o, 'chip'); this.score += Math.round(o.size); queue.push(o); n++; } }
    }
    return n;
  }
  bleed(dt) {
    const rate = this.lv('bleed') * 2.6 * dt; const gone = [];
    for (const o of this.pieces) {
      if (o.mirror) continue; let p = o.p, any = false;
      for (const v of o.p) if (v.f === RAW) { const w = o.p[(o.p.indexOf(v) + 1) % o.p.length], l = Math.hypot(w.x - v.x, w.y - v.y); if (l < 4) continue; const q = half(p, v.x, v.y, (v.y - w.y) / l, (w.x - v.x) / l, rate); if (q.length > 2) { p = q; any = true; } }
      if (any) { o.p = p; this.measure(o); if (o.size < this.kill) gone.push(o); }
    }
    if (gone.length) { this.pieces = this.pieces.filter((o) => !gone.includes(o)); for (const o of gone) { this.die(o, 'bleed'); this.score += Math.round(o.size); } this.chain(gone); }
  }

  // ---- time
  step(dt) {
    this.t += dt;
    if (this.phase === 'enter') { this.clock += dt; if (this.clock >= RULES.enter) { this.phase = 'fight'; this.clock = 0; this.emit('fight'); } return; }
    if (this.phase !== 'fight' && this.phase !== 'reckon') return;
    const k = this.aiming ? RULES.aimTime : 1, d = dt * k; this.waveT += d; this.clock += dt;
    for (const e of this.pending) e.t -= d;
    while (this.pending.length && this.pending[0].t <= 0) { const e = this.pending.shift(), l = Math.hypot(e.dx, e.dy) || 1; this.land([this.trace(e.x, e.y, e.dx / l, e.dy / l)], true); }
    if (this.lv('bleed') && this.phase === 'fight') { this.bleedT = (this.bleedT || 0) + d; if (this.bleedT > .1) { this.bleed(this.bleedT); this.bleedT = 0; } }
    const rush = this.phase === 'reckon' ? 60 + this.clock * 900 : 0, hurry = 1 + this.waveT * RULES.hurry, drag = Math.exp(-d * 2.1);
    for (const o of this.pieces) {
      if (o.still) continue;
      const dx = CORE.x - o.c.x, dy = CORE.y - o.c.y, l = Math.hypot(dx, dy) || 1, v = RULES.creep * o.speed * hurry * (1 + Math.min(1, 130 / o.size)) + rush;
      o.vx *= drag; o.vy *= drag; this.shift(o, (o.vx + dx / l * v) * d, (o.vy + dy / l * v) * d); if (o.spin) { this.turn(o, o.spin * d); o.spin *= Math.exp(-d * .12); } if (!rush) this.keepIn(o);
    }
    if (!rush) this.separate(Math.min(1, 14 * d));
    for (const o of this.pieces) if (!o.mirror && this.near(o) <= CORE.r) { o.gone = 1; const h = this.hurt(o.size); this.hp = Math.max(0, this.hp - h); this.emit('hit', { dmg: h, size: o.size, c: { ...o.c }, p: o.p }); if (this.hp <= 0) break; }
    this.pieces = this.pieces.filter((o) => !o.gone);
    if (this.hp <= 0) { this.phase = 'over'; this.emit('over'); return; }
    if (!this.pieces.some((o) => !o.mirror)) { this.clear(); return; }
    if (this.phase === 'fight' && !this.cuts && !this.pending.length && this.clock > RULES.settle + (this.lv('bleed') ? 1.5 : 0)) this.reckon();
  }
  reckon() { if (this.phase !== 'fight') return; this.phase = 'reckon'; this.clock = 0; this.emit('reckon', { mass: this.mass, dmg: this.hurt(this.mass) }); }
  clear() {
    const spare = this.cuts, heal = Math.min(this.maxHp - this.hp, spare * RULES.spare); this.hp += heal; this.pieces = []; this.pending = [];
    this.emit('clear', { spare, heal, wave: this.wave });
    if (this.wave === LAST) { this.phase = 'won'; this.emit('won'); return; }
    this.toPick();
  }
  toPick() {
    const open = Object.keys(UPS).filter((id) => this.lv(id) < UPS[id].max && !(id === 'mend' && this.hp > this.maxHp - 12));
    this.offers = this.rng.pickDistinct(open, 3); this.phase = 'pick';
  }
  goOn() { if (this.phase === 'won') this.toPick(); }
  pick(id) {
    if (this.phase !== 'pick' || !this.offers.includes(id)) return false;
    this.ups[id] = this.lv(id) + 1; if (id === 'mend') this.hp = Math.min(this.maxHp, this.hp + 30);
    this.emit('pick', { id }); this.offers = []; this.startWave(); return true;
  }
}
