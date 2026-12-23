// Browser smoke test: the bot plays with the real mouse on the real page, a whole run, no script errors.
// Run: node tests/smoke.mjs [dir]   (dir defaults to game/; verify.sh passes build/web)
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { serve } from '../tools/serve.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const OUT = 'build/screens'; fs.mkdirSync(OUT, { recursive: true });
const server = await serve(process.argv[2] || 'game'), browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [], failures = []; page.on('pageerror', (e) => errors.push(String(e))); page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); }); page.on('requestfailed', (r) => errors.push(`request failed: ${r.url()}`));
const check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) failures.push(what); }, shot = (n) => page.screenshot({ path: `${OUT}/${n}.png` });
const info = () => page.evaluate(() => { const { state } = window.__pw, g = state.game; return { screen: state.screen, phase: g.phase, wave: g.wave, cuts: g.cuts, made: g.cutsMade, hp: g.hp, ready: g.phase === 'fight' && state.freeze <= 0 }; });
const until = async (f, ms = 20000) => { const t = Date.now(); for (;;) { const s = await info(); if (f(s)) return s; if (Date.now() - t > ms) throw new Error(`timed out: ${JSON.stringify(s)}`); await page.waitForTimeout(40); } };
const jump = (w, ups = {}) => page.evaluate(([w, ups]) => { const g = window.__pw.state.game; g.wave = w - 1; g.ups = ups; g.hp = 100; g.startWave(); }, [w, ups]);
async function cut(name) { // the bot picks the line, the mouse draws it
  const a = await page.evaluate(() => { const g = window.__pw.state.game, c = window.__bot.aim(g); if (!c) return null; const In = (x, y) => x > 12 && x < 1268 && y > 12 && y < 708, hud = (x, y) => (y < 66 && x > 470 && x < 810) || (y > 640 && x > 280 && x < 440); for (let k = -1200; k < 1200; k += 30) { const p = [c.x + c.dx * k, c.y + c.dy * k, c.x + c.dx * (k + 160), c.y + c.dy * (k + 160)]; if (In(p[0], p[1]) && In(p[2], p[3]) && !hud(p[0], p[1])) return p; } return null; });
  if (!a) return false; await page.mouse.move(a[0], a[1]); await page.mouse.down(); await page.mouse.move(a[2], a[3], { steps: 3 }); if (name) { await page.waitForTimeout(90); await shot(`${name}-aim`); } await page.mouse.up(); if (name) { await page.waitForTimeout(30); await shot(`${name}-cut`); } return true;
}
try {
  await page.goto(`http://127.0.0.1:${server.address().port}/?seed=4242`); await page.waitForSelector('body[data-ready="1"]', { timeout: 15000 }); await page.waitForTimeout(1800); await shot('1-title');
  await page.evaluate(async () => { const m = await import('./js/bot.js'); window.__bot = new m.Bot({ looks: 120 }); });
  await page.click('[data-act="start"]'); await until((s) => s.ready); await page.waitForTimeout(900); await shot('2-first-wave');
  // three waves by mouse, three picks by click, then it stops cutting until it is crushed
  let last = 0;
  for (;;) {
    const s = await until((q) => q.screen === 'pick' || q.screen === 'over' || (q.ready && q.wave !== 0));
    if (s.screen === 'over') break;
    if (s.screen === 'pick') { if (last !== s.wave) { last = s.wave; if (s.wave === 1) await shot('3-pick'); await page.click(`[data-pick] >> nth=${s.wave % 3}`); await until((q) => q.screen === 'play'); } continue; }
    if (s.wave <= 3) { if (s.cuts) await cut(s.wave === 3 && s.cuts === 4 ? '4-wave3' : ''); await page.waitForTimeout(420); } else { if (s.cuts) await page.keyboard.press('Space'); await page.waitForTimeout(200); }
  }
  const end = await info(); check(end.made >= 8, `the bot cut ${end.made} times with the mouse`); check(end.wave >= 4, `the run reached wave ${end.wave}`); await page.waitForTimeout(250); await shot('5-over'); check(await page.isVisible('[data-act="start"]'), 'the end screen offers another run');
  check(await page.evaluate(() => JSON.parse(localStorage.getItem('sever.v1')).wave >= 4), 'the best run is saved');
  await page.click('[data-act="start"]'); await until((s) => s.ready);
  // refused lines, taking an aim back, pause
  await page.mouse.move(500, 360); await page.mouse.down(); await page.mouse.move(700, 360, { steps: 3 }); await page.waitForTimeout(80); await page.mouse.up(); check((await info()).cuts === 5, 'a line through you costs nothing');
  await page.mouse.move(300, 200); await page.mouse.down(); await page.mouse.move(420, 200); await page.keyboard.press('Escape'); await page.mouse.up(); check((await info()).cuts === 5, 'Escape takes an aim back'); await page.keyboard.press('Escape'); check((await info()).screen === 'paused', 'Escape pauses'); await shot('6-pause'); await page.keyboard.press('Escape');
  for (const [w, ups, name] of [[4, {}, '7-hearts'], [6, { bleed: 1 }, '8-wall'], [8, { twin: 1 }, '9-mirrors'], [9, { shrapnel: 1, brittle: 1 }, '10-many'], [12, { twin: 1, echo: 1 }, '11-monolith']]) { await jump(w, ups); await until((s) => s.ready); await cut(); await page.waitForTimeout(700); await cut(name); await page.waitForTimeout(500); await shot(`${name}-after`); }
  // itch.io draws its own buttons over the top right (Follow, Add to collection) and bottom right (fullscreen) corners
  const under = await page.evaluate(() => { const zones = [[960, 0, 1280, 64], [1216, 656, 1280, 720]]; return [...document.querySelectorAll('#hud b, #hud button, #hud span, #hud small, #hud #cuts')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && (r.left < 0 || r.top < 0 || r.right > 1280 || r.bottom > 720 || zones.some(([x0, y0, x1, y1]) => r.left < x1 && r.right > x0 && r.top < y1 && r.bottom > y0)); }).map((e) => e.id || e.textContent); }); check(!under.length, `every number and button is on screen and clear of itch.io's own buttons${under.length ? `: ${under}` : ''}`);
  // the last wave falls: the win screen, and the endless part after it
  await page.evaluate(() => { const g = window.__pw.state.game; g.pieces = []; g.pending = []; }); await until((s) => s.screen === 'won'); await page.waitForTimeout(250); await shot('12-won'); await page.click('[data-act="on"]'); await until((s) => s.screen === 'pick'); await page.click('[data-pick] >> nth=0'); check((await until((s) => s.ready)).wave === 13, 'you can keep cutting after the win');
  // cost: the busiest boards, drawn on the CPU
  for (const w of [9, 12]) { const ms = await page.evaluate(async (w) => { const { state, scene } = window.__pw, g = state.game; g.wave = w - 1; g.hp = 100; g.ups = {}; g.startWave(); g.phase = 'fight'; const b = window.__bot; for (let i = 0; i < 4; i++) { const a = b.aim(g); if (a) g.cut(a.x, a.y, a.dx, a.dy); } scene.handle(g.take()); const cx = scene.g; let n = 0; const T = []; for (let i = 0; i < 40; i++) { const t = performance.now(); g.step(1 / 60); g.take(); scene.update(1 / 60); scene.draw({ game: g }); cx.getImageData(0, 0, 1, 1); T.push(performance.now() - t); } T.sort((a, b) => a - b); n = g.pieces.length; return { ms: T[20], n }; }, w); console.log(`wave ${w}: ${ms.n} pieces, ${ms.ms.toFixed(1)} ms a frame (rules + drawing, no graphics card)`); check(ms.ms < 16, `wave ${w} draws in time`); }
  await page.evaluate(() => { window.__pw.state.screen = 'pick'; window.__pw.scene.clear(); }); await page.waitForTimeout(300); const idle = await page.evaluate(async () => { const s = window.__pw.scene; let n = 0; const d = s.draw.bind(s); s.draw = (o) => { n++; d(o); }; await new Promise((r) => setTimeout(r, 600)); return n; }); check(idle <= 1, `nothing is drawn while a menu is open (${idle})`);
  await page.setViewportSize({ width: 844, height: 390 }); await page.waitForTimeout(200); check(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'fits a phone on its side');
} catch (e) { failures.push(String(e)); console.log(`FAIL ${e.stack}`); await shot('fail').catch(() => {}); }
check(errors.length === 0, `no script errors${errors.length ? `: ${errors.join(' | ')}` : ''}`); await browser.close(); server.close();
if (failures.length) { console.log('SMOKE FAIL'); process.exit(1); } console.log(`SMOKE PASS (screenshots in ${OUT}/)`);
