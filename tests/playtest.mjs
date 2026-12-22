// Checks the rules and lets bots play whole runs. Run: node tests/playtest.mjs
import { ARENA, CORE, RULES, WAVES, UPS, LAST } from '../game/js/data.js';
import { Game } from '../game/js/logic.js';
import { area, half, RAW, PLATE, inside, overlap } from '../game/js/geo.js';
import { Bot, playRun } from '../game/js/bot.js';
import { RECIPES, drone } from '../game/js/audio.js';

let n = 0, bad = 0; const ok = (c, what) => { n++; if (!c) { bad++; console.log(`FAIL ${what}`); } };
const near = (a, b, e = .5) => Math.abs(a - b) <= e;
const box = (x, y, w, h, f = [0, 0, 0, 0]) => [{ x, y, f: f[0] }, { x: x + w, y, f: f[1] }, { x: x + w, y: y + h, f: f[2] }, { x, y: y + h, f: f[3] }];
const lone = (p, o = {}) => { const g = new Game(1); g.pieces = []; g.phase = 'fight'; const q = g.measure({ id: 900, kind: 'slab', p, art: [], hearts: [], mirror: false, still: false, speed: 1, vx: 0, vy: 0, spin: 0, ...o }); g.pieces.push(q); g.take(); return g; };

// geometry
{ const p = box(100, 100, 100, 100), a = half(p, 130, 0, 1, 0), b = half(p, 130, 0, -1, 0); ok(near(area(a), 7000) && near(area(b), 3000), 'a cut splits area exactly'); ok(a.filter((v) => v.f === RAW).length === 1, 'one raw edge per cut'); ok(inside(p, 150, 150) && !inside(p, 90, 150), 'inside'); ok(overlap(p, box(190, 100, 50, 50)) && !overlap(p, box(201, 100, 50, 50)), 'overlap'); }
// cutting
{ const g = lone(box(200, 100, 200, 200)), m = g.mass; ok(m === 400, 'size is area / 100'); const k = g.cut(300, 50, 0, 1); ok(k === 0 && g.pieces.length === 2 && near(g.mass, m), 'mass is kept when nothing shatters'); ok(g.cuts === RULES.cuts - 1, 'a cut costs a cut'); }
{ const g = lone(box(200, 100, 200, 200)); ok(g.cut(230, 50, 0, 1) === 1 && g.pieces.length === 1 && near(g.mass, 340), 'small pieces shatter, big ones stay'); ok(g.score === 60, 'score is the size that shattered'); }
{ const g = lone(box(200, 100, 200, 200)); ok(g.cut(CORE.x, 100, 0, 1) === null && g.cuts === RULES.cuts, 'a line through you is refused and free'); }
{ const g = lone(box(200, 100, 200, 200), { hearts: [{ x: 300, y: 200 }] }); ok(g.cut(300, 50, 0, 1) === 2 && !g.pieces.length, 'cutting the last heart kills the slab'); }
{ const g = lone(box(200, 100, 200, 200), { hearts: [{ x: 300, y: 150 }, { x: 300, y: 250 }] }); g.cut(100, 150, 1, 0); ok(g.pieces.reduce((s, p) => s + p.hearts.length, 0) === 1, 'two hearts: one cut takes one'); }
{ const f = [0, PLATE, 0, 0]; let g = lone(box(200, 100, 200, 200, f)); g.cut(500, 200, -1, 0); ok(g.pieces.length === 1, 'steel stops a blade from the front'); g = lone(box(200, 100, 200, 200, f)); g.cut(100, 200, 1, 0); ok(g.pieces.length === 2, 'and not from behind'); }
{ const g = lone(box(700, 80, 100, 100)); g.pieces.push(g.measure({ id: 901, kind: 'mirror', p: [{ x: 200, y: 100, f: 0 }, { x: 200, y: 200, f: 0 }, { x: 100, y: 200, f: 0 }].reverse(), art: [], hearts: [], mirror: true, still: true })); if (area(g.pieces[1].p) < 0) g.pieces[1].p.reverse(); const t = g.trace(170, 20, 0, 1); ok(t.length === 2 && t[0].end === 'mirror' && Math.abs(t[1].dx) > .9, 'mirrors turn the blade'); }
{ const g = lone(box(200, 100, 200, 200)); const before = JSON.stringify(g.pieces), v = g.preview(230, 50, 0, 1); ok(JSON.stringify(g.pieces) === before, 'the preview changes nothing'); g.cut(230, 50, 0, 1); ok(v.dead.length === 1 && near(v.left, g.hurt(g.mass), .01), 'the preview tells the truth'); }
// what is left hits you
{ const g = lone(box(200, 300, 200, 100)); const h = g.hurt(g.mass); g.cuts = 0; for (let i = 0; i < 600 && g.phase !== 'pick'; i++) g.step(1 / 60); ok(near(g.hp, 100 - h, .01) && g.phase === 'pick', 'what is left after the last cut hits you, then you pick'); ok(g.offers.length === 3, 'three offers'); const id = g.offers[0]; ok(g.pick(id) && g.lv(id) === 1 && g.wave === 2, 'a pick starts the next wave'); }
{ const g = lone(box(200, 300, 200, 100)); g.hp = 1; g.reckon(); for (let i = 0; i < 600; i++) g.step(1 / 60); ok(g.phase === 'over' && g.hp === 0, 'no health ends the run'); }
{ const g = lone(box(200, 100, 200, 200)); const x = g.pieces[0].c.x; g.aiming = true; g.step(.05); const slow = g.pieces[0].c.x - x; g.aiming = false; const x2 = g.pieces[0].c.x; g.step(.05); ok(g.pieces[0].c.x - x2 > slow * 10, 'time almost stops while you aim'); }
// upgrades do what they say
{ const u = (up, f) => { const g = lone(box(200, 100, 200, 200)); g.ups = up; return f(g); };
  ok(u({ twin: 1 }, (g) => (g.cut(300, 50, 0, 1), g.pieces.length === 3 || g.killed > 0)), 'twin edge cuts twice'); ok(u({ sixth: 1 }, (g) => (g.startWave(), g.cuts === RULES.cuts + 1)), 'another cut'); ok(u({ brittle: 1 }, (g) => g.kill === 100), 'brittle'); ok(u({ hide: 1 }, (g) => near(g.hurt(100), 100 * RULES.dmg * .75, .001)), 'thick hide');
  ok(u({ echo: 1 }, (g) => { g.cut(300, 200, 0, 1); for (let i = 0; i < 70; i++) g.step(1 / 60); return g.pieces.length === 4; }), 'echo lands crosswise'); ok(u({ bleed: 1 }, (g) => { g.cut(300, 50, 0, 1); const m = g.mass; for (let i = 0; i < 60; i++) g.step(1 / 60); return g.mass < m - 2; }), 'bleed shrinks open pieces'); ok(u({ rebound: 1 }, (g) => g.trace(300, 50, .6, .8).length === 2), 'rebound turns on the screen edge');
  ok(u({ shrapnel: 1 }, (g) => { g.pieces.push(g.measure({ ...g.pieces[0], id: 5, p: box(200, 310, 100, 100), art: [], hearts: [] })); const m = g.pieces[1].size; g.cut(230, 50, 0, 1); return g.pieces.some((p) => p.size < m && p.size > 40) || g.killed > 2; }), 'shrapnel chips neighbors'); ok(u({ mend: 0 }, (g) => { g.hp = 50; g.phase = 'pick'; g.offers = ['mend']; g.pick('mend'); return g.hp === 80; }), 'mend heals'); }
// every wave starts fair, with clean shapes
for (let seed = 1; seed <= 12; seed++) for (let w = 1; w <= LAST + 6; w++) {
  const g = new Game(seed); g.wave = w - 1; g.startWave();
  ok(g.pieces.every((p) => area(p.p) > 0 && p.p.every((v) => Number.isFinite(v.x + v.y))), `wave ${w} seed ${seed}: shapes are sound`);
  ok(g.pieces.every((p) => g.near(p) > 40), `wave ${w} seed ${seed}: nothing starts on top of you`);
  { let worst = 0; for (const a of g.pieces) for (const b of g.pieces) if (a.id < b.id) { const m = overlap(a.p, b.p); if (m) worst = Math.max(worst, Math.hypot(m.x, m.y)); } ok(worst < 6.5, `wave ${w} seed ${seed}: slabs do not start inside each other (${worst.toFixed(0)} px)`); }
  ok(g.pieces.every((p) => p.hearts.every((h) => h.x > 20 && h.x < ARENA.w - 20 && h.y > 20 && h.y < ARENA.h - 20)), `wave ${w} seed ${seed}: every heart is on screen`);
  ok(g.pieces.every((p) => p.c.x >= 0 && p.c.x <= ARENA.w && p.c.y >= 0 && p.c.y <= ARENA.h), `wave ${w} seed ${seed}: every slab is on screen`);
}
for (const w of [6, 12]) for (let seed = 1; seed <= 8; seed++) { const g = new Game(seed); g.wave = w - 1; g.startWave(); const h = g.pieces.find((p) => p.kind === 'boss').hearts; let most = 0; for (let i = 0; i < h.length; i++) for (let j = i + 1; j < h.length; j++) { const l = Math.hypot(h[j].x - h[i].x, h[j].y - h[i].y), nx = -(h[j].y - h[i].y) / l, ny = (h[j].x - h[i].x) / l; most = Math.max(most, h.filter((q) => Math.abs((q.x - h[i].x) * nx + (q.y - h[i].y) * ny) < RULES.heartR).length); } ok(most < h.length, `wave ${w}: no single line takes every heart of the boss`); }
ok(WAVES.length === 12 && Object.keys(UPS).length === 11, 'twelve waves, eleven upgrades');
{ const a = playRun(new Game(9), new Bot({ looks: 20 })), b = playRun(new Game(9), new Bot({ looks: 20 })); ok(JSON.stringify(a) === JSON.stringify(b), 'same seed, same run'); }
// skill decides, not luck: win rates per kind of player
const rate = (o, N) => { let w = 0, t = 0, waves = 0; for (let i = 0; i < N; i++) { const r = playRun(new Game(i + 1), new Bot({ ...o, seed: i + 5 })); w += r.won; t += r.time; waves += r.wave; } return { win: w / N, time: t / N, wave: waves / N }; };
const careful = rate({ looks: 140 }, 24), hasty = rate({ looks: 4 }, 40), blind = rate({ blind: true, looks: 40 }, 40);
console.log(`careful wins ${(careful.win * 100).toFixed(0)}% (${careful.time.toFixed(0)} s without aiming), hasty ${(hasty.win * 100).toFixed(0)}% (wave ${hasty.wave.toFixed(1)}), random cuts ${(blind.win * 100).toFixed(0)}% (wave ${blind.wave.toFixed(1)})`);
ok(careful.win >= .8, 'a careful player usually wins'); ok(hasty.win >= .1 && hasty.win <= .6, 'a hasty player sometimes wins'); ok(blind.win <= .05, 'random cuts never win');
// sound: loud enough, no clipping, and it starts at once
for (const [k, f] of [...Object.entries(RECIPES), ['drone', drone]]) { const a = f(); let m = 0, first = -1; for (let i = 0; i < a.length; i++) m = Math.max(m, Math.abs(a[i])); for (let i = 0; i < a.length && first < 0; i++) if (Math.abs(a[i]) > m * .1) first = i; ok(m > .1 && m <= .95, `sound ${k}: peak ${m.toFixed(2)}`); ok(k === 'drone' || first < 44100 * .012, `sound ${k} starts within 12 ms (${(first / 44.1).toFixed(1)})`); }

console.log(`${n - bad}/${n} checks passed`); if (bad) process.exit(1); console.log('PLAYTEST PASS');
