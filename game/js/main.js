// Wires the rules (logic.js), the canvas (scene.js), the page (ui.js) and the sound together.
import { ARENA, CORE } from './data.js';
import { Game } from './logic.js';
import { Scene } from './scene.js';
import { Sound } from './audio.js';
import { Bot } from './bot.js';
import * as ui from './ui.js';

const $ = (id) => document.getElementById(id), q = new URLSearchParams(location.search), KEY = 'sever.v1';
const load = () => { try { return { wave: 0, score: 0, sound: true, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { return { wave: 0, score: 0, sound: true }; } };
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(best)); } catch { /* private window: play on without saving */ } };
const best = load();
const canvas = $('scene'), state = { screen: 'title', game: null, aim: null, freeze: 0, after: 0, cleared: null, waveDmg: 0, demo: null, scale: 1 };

function fit() {
  const s = Math.min(innerWidth / ARENA.w, innerHeight / ARENA.h); state.scale = s;
  $('frame').style.width = `${ARENA.w * s}px`; $('frame').style.height = `${ARENA.h * s}px`; $('ui').style.transform = `scale(${s})`; scene.resize();
}
const scene = new Scene(canvas), sound = new Sound(best.sound); addEventListener('resize', fit); fit(); sound.prepare();
const label = () => { $('sound').textContent = sound.on ? 'Sound on' : 'Sound off'; }; label();

// ---- screens
function toTitle() {
  state.screen = 'title'; state.aim = null; const g = new Game(41); g.wave = 4; g.startWave(); g.take(); state.game = g; state.demo = new Bot({ looks: 50, wait: 1.5, seed: 3 }); scene.clear(); ui.hud(false); ui.say(''); ui.title(best);
}
function start() {
  sound.start(); sound.pause(false); state.demo = null; state.game = new Game(q.has('seed') ? Number(q.get('seed')) : Math.floor(Math.random() * 1e9)); state.screen = 'play'; state.freeze = 0; state.waveDmg = 0; state.aim = null; scene.clear(); ui.close(); ui.hud(true); react(); ui.render(state.game);
}
function finish(kind) { const g = state.game, rec = g.score > best.score; best.wave = Math.max(best.wave, g.wave); best.score = Math.max(best.score, g.score); save(); ui.hud(false); ui.say(''); ui[kind](g, rec); state.screen = kind; }
function pause(on) {
  if (on && state.screen === 'play') { state.screen = 'paused'; state.aim = null; state.game.aiming = false; ui.hud(false); ui.paused(); sound.pause(true); } else if (!on && state.screen === 'paused') { state.screen = 'play'; ui.close(); ui.hud(true); sound.pause(false); }
}
function pick(id) { const g = state.game; if (state.screen !== 'pick' || !g.pick(id)) return; state.screen = 'play'; state.waveDmg = 0; scene.clear(); ui.close(); ui.hud(true); react(); ui.render(g); }

// ---- what the rules reported
function react() {
  const g = state.game, ev = g.take(); if (!ev.length) return; scene.handle(ev); if (!state.demo) sound.handle(ev);
  for (const e of ev) {
    if (e.type === 'cut') state.freeze = e.echo ? .03 : Math.min(.2, .05 + e.kills * .018 + e.hearts.length * .06);
    if (state.demo) continue;
    if (e.type === 'wave') ui.say(e.say); else if (e.type === 'cut' && g.wave > 1) ui.say(''); else if (e.type === 'cut' && g.wave === 1) ui.say(g.cuts > 2 ? 'Cut the pieces again. Small ones shatter.' : 'What is left after the last cut comes for you.');
    else if (e.type === 'reckon') ui.say(''); else if (e.type === 'refund') ui.say('Clean work. That cut was free.');
    else if (e.type === 'hit') { state.waveDmg += e.dmg; state.freeze = Math.max(state.freeze, .04); }
    else if (e.type === 'clear') { state.cleared = { ...e, dmg: state.waveDmg }; state.after = state.screen === 'play' ? .85 : 0; ui.say(''); }
    else if (e.type === 'over') state.after = 1.3;
    if (state.screen !== 'play') state.after = 0;
  }
}

// ---- aiming
const at = (e) => { const r = canvas.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * ARENA.w, y: (e.clientY - r.top) / r.height * ARENA.h }; };
const aimed = () => state.aim && Math.hypot(state.aim.x - state.aim.ax, state.aim.y - state.aim.ay) > 16;
function drop() { if (state.aim) { state.aim = null; state.game.aiming = false; ui.render(state.game); } }
canvas.addEventListener('pointerdown', (e) => {
  if (state.aim) { drop(); return; } if (e.button || state.screen !== 'play' || state.game.phase !== 'fight' || !state.game.cuts) return;
  const p = at(e); state.aim = { ax: p.x, ay: p.y, x: p.x, y: p.y, id: e.pointerId, n: 0 }; state.game.aiming = true; try { canvas.setPointerCapture(e.pointerId); } catch { /* synthetic events have no pointer to hold */ } sound.play('aim');
});
canvas.addEventListener('pointermove', (e) => { if (state.aim && e.pointerId === state.aim.id) Object.assign(state.aim, at(e)); });
canvas.addEventListener('pointerup', (e) => {
  if (!state.aim || e.pointerId !== state.aim.id) return; Object.assign(state.aim, at(e)); const a = state.aim, ok = aimed(); drop(); if (!ok) return;
  if (state.game.cut(a.ax, a.ay, a.x - a.ax, a.y - a.ay) === null) sound.play('no'); react(); ui.render(state.game);
});
canvas.addEventListener('pointercancel', drop); canvas.addEventListener('contextmenu', (e) => { e.preventDefault(); drop(); });

// ---- time. Real elapsed time drives everything, so it moves the same at 60, 75 or 144 Hz. Very fast screens
// draw every second or third refresh (always an even number of refreshes, so frames stay evenly spaced).
let last = performance.now(), gap = 16.7, skip = 0, slow = 0, acc = 0;
function frame(now) {
  requestAnimationFrame(frame); const raw = now - last; last = now; if (raw > 2 && raw < 60) gap += (raw - gap) * .05; acc += raw;
  if (++skip < Math.max(1, Math.floor(1000 / gap / 58))) return; skip = 0; const dt = Math.min(.05, acc / 1000); acc = 0; tick(dt);
}
function tick(dt) {
  const g = state.game, moving = state.screen === 'play' || state.screen === 'title';
  if (moving) {
    if (state.freeze > 0) state.freeze -= dt; else if (g.phase === 'enter' || g.phase === 'fight' || g.phase === 'reckon') { g.step(dt); if (state.demo) state.demo.act(g); react(); }
    if (state.demo && g.phase !== 'enter' && g.phase !== 'fight') { const n = new Game(41 + Math.floor(Math.random() * 900)); n.wave = 4; n.startWave(); n.take(); state.game = n; state.demo.next = 0; }
    if (state.screen === 'play' && state.after > 0) { state.after -= dt; if (state.after <= 0) { if (g.phase === 'over') finish('over'); else if (g.phase === 'won') finish('won'); else if (g.phase === 'pick') { state.screen = 'pick'; ui.hud(false); ui.picks(g, state.cleared); } } }
  }
  const live = moving && ['enter', 'fight', 'reckon'].includes(g.phase); if (!live && !scene.busy) return; // nothing moves: draw nothing
  let aim = null; if (aimed()) { const a = state.aim, p = g.preview(a.ax, a.ay, a.x - a.ax, a.y - a.ay); aim = { ...a, preview: p }; const n = p.ok ? p.dead.length : -1; if (n !== a.n) { if (n > a.n) sound.play('tick', { rate: .9 + n * .07 }); a.n = n; } }
  scene.update(dt);
  const t0 = performance.now(); scene.draw({ game: state.game, aim, ghost: state.screen === 'play' && g.wave === 1 && g.phase === 'fight' && !g.cutsMade && !state.aim ? ghost(g) : null, title: state.screen === 'title', dim: state.screen === 'play' || state.screen === 'title' ? 0 : .88 });
  slow = slow * .95 + (performance.now() - t0) * .05; if (slow > 9 && scene.maxDpr > 1) { scene.maxDpr = 1; slow = 0; scene.resize(); } // a weak machine gets fewer pixels
  if (state.screen === 'play') { ui.render(g, aim && aim.preview.ok ? { left: aim.preview.left } : {}); sound.mood(Math.min(1, g.hurt(g.mass) / Math.max(1, g.hp)), !!state.aim); }
}
function ghost(g) { const p = g.threats[0]; if (!p) return null; const a = .5, r = p.r + 60; return { a: { x: p.c.x - Math.cos(a) * r, y: p.c.y - Math.sin(a) * r }, b: { x: p.c.x + Math.cos(a) * r, y: p.c.y + Math.sin(a) * r } }; }

// ---- buttons and keys
const ACT = { start, title: () => { sound.pause(false); toTitle(); }, pause: () => pause(true), resume: () => pause(false), sound: () => { best.sound = sound.toggle(); save(); label(); }, end: () => { const g = state.game; if (state.screen !== 'play' || g.phase !== 'fight') return; drop(); if (g.hurt(g.mass) >= g.hp && !(performance.now() - state.sure < 2500)) { state.sure = performance.now(); ui.say('That would kill you. Press again to let it.'); sound.play('no'); return; } g.reckon(); react(); }, on: () => { state.game.goOn(); state.cleared = { ...state.cleared }; state.screen = 'pick'; ui.picks(state.game, state.cleared); } };
document.addEventListener('click', (e) => { const b = e.target.closest('[data-act],[data-pick]'); if (!b) return; b.blur(); if (b.dataset.pick) pick(b.dataset.pick); else ACT[b.dataset.act](); });
document.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  if (e.key === 'Escape') { if (state.aim) drop(); else pause(state.screen === 'play'); }
  else if (e.key === 'p') pause(state.screen === 'play'); else if (e.key === 'm') ACT.sound();
  else if (e.code === 'Space') { if (state.screen === 'play') { e.preventDefault(); if (state.game.cuts && state.game.wave > 1) ACT.end(); } else if (['title', 'over'].includes(state.screen) && document.activeElement === document.body) { e.preventDefault(); start(); } }
  else if (state.screen === 'pick' && '123'.includes(e.key)) pick(state.game.offers[Number(e.key) - 1]);
});
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(true); });

await Promise.all([document.fonts.load('80px "Six Caps"'), document.fonts.load('600 20px Archivo')]);
toTitle(); requestAnimationFrame(frame);
window.__pw = { state, scene, sound, start, pick, tick, CORE }; // the browser smoke test uses these
document.body.dataset.ready = '1';
