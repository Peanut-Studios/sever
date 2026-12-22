// The page around the canvas: counters, title, upgrade picks, endings.
import { UPS, LAST } from './data.js';
const $ = (id) => document.getElementById(id);
const slab = '<polygon class="s" points="60,18 146,8 172,84 112,118 40,92"/>';

// One small picture per upgrade, viewBox 0 0 210 130.
const PIC = {
  sixth: '<path class="d" d="M22 118 48 12h15L37 118zM56 118 82 12h15L71 118zM90 118l26-106h15l-26 106z"/><path class="r" d="M140 118 166 12h22l-26 106z"/>',
  brittle: '<polygon class="s" points="30,30 78,14 104,60 70,104 22,84"/><path class="r" d="m128 20 34-8-16 34zM170 40l26 6-22 24zM132 62l26 10-30 20zM166 86l28-4-14 34z"/>',
  bleed: `${slab}<path class="r" d="m40 92 72 26-4 12-72-26zM112 118l60-34 6 12-62 34z"/><path class="d" d="M58 112h7v16h-7zM86 118h7v12h-7zM140 112h7v16h-7z"/>`,
  echo: `${slab}<path class="l" d="M6 84 204 42"/><path d="m84 126 34-122" stroke="#ff3a22" stroke-width="4" stroke-dasharray="9 6"/>`,
  twin: `${slab}<path class="l" d="M6 62 204 28M6 98l198-34"/>`,
  rebound: '<path d="M196 4v122" stroke-width="6"/><path class="l" d="M10 24l184 40L24 122"/><path class="r" d="m24 122 22-20 8 14z"/>',
  shrapnel: '<path class="r" d="m92 48 28-10 8 26-24 14-20-10z"/><path class="f" d="M84 50 50 34M130 50l32-16M108 80l4 22"/><polygon class="s" points="16,16 46,10 48,38 22,46"/><polygon class="s" points="164,14 196,22 190,52 162,44"/><polygon class="s" points="92,104 132,102 124,126 98,126"/>',
  refund: '<text x="54" y="92" style="font-size:96px">6</text><path class="l" d="M88 68h34m-14-14 16 14-16 14"/><path class="r" d="M144 118 170 12h22l-26 106z"/>',
  shove: '<path class="w" d="m105 52 13 13-13 13-13-13z"/><polygon class="s" points="8,40 40,28 52,64 34,96 10,86"/><polygon class="s" points="202,34 168,26 158,62 176,98 200,90"/><path class="l" d="M84 65H64m8-8-8 8 8 8M126 65h20m-8-8 8 8-8 8"/>',
  hide: '<path d="m105 8 57 57-57 57-57-57z" stroke-width="8"/><path d="m105 28 37 37-37 37-37-37z"/><path class="w" d="m105 50 15 15-15 15-15-15z"/>',
  mend: '<path d="M16 50h178v30H16z"/><path class="w" d="M16 50h96v30H16z"/><path class="r" d="M112 50h54v30h-54z"/>',
};
const SHAPES = [['14,22 336,0 356,404 0,436', '0,436 356,404 356,416 0,448'], ['0,4 352,20 340,438 18,410', '18,410 340,438 340,450 18,422'], ['16,0 350,14 336,412 0,430', '0,430 336,412 336,424 0,442']];

export function render(game, extra = {}) {
  $('wave').textContent = `WAVE ${game.wave}`; $('boss').textContent = game.def.boss || ''; $('score').textContent = game.score;
  const c = $('cuts'); if (c.dataset.k !== `${game.cuts}/${game.maxCuts}`) { const had = Number((c.dataset.k || '0').split('/')[0]); c.dataset.k = `${game.cuts}/${game.maxCuts}`; c.innerHTML = Array.from({ length: Math.max(game.maxCuts, game.cuts) }, (_, i) => `<s class="${i < game.cuts ? '' : 'out'}${i >= game.cuts && i < had ? ' pop' : ''}"></s>`).join(''); }
  const live = game.phase === 'fight' || game.phase === 'enter' || game.phase === 'reckon', risk = live ? (extra.left ?? game.hurt(game.mass)) : 0, hp = Math.ceil(game.hp), hit = Math.min(game.hp, risk), key = `${hp}|${Math.round(risk * 4)}|${extra.left != null}`;
  if ($('bar').dataset.k !== key) {
    $('bar').dataset.k = key; $('hpNum').textContent = hp; $('barHp').style.width = `${game.hp - hit}%`; $('barRisk').style.left = `${game.hp - hit}%`; $('barRisk').style.width = `${hit}%`;
    $('risk').innerHTML = risk < .5 ? '' : `What is left hits for <em>${Math.round(risk)}</em>${risk >= game.hp ? '. That kills you.' : ''}`;
  }
  $('end').style.visibility = game.phase === 'fight' && game.cuts > 0 && game.wave > 1 ? 'visible' : 'hidden';
}
export const say = (t) => { const e = $('say'); if (t) e.textContent = t; e.classList.toggle('on', !!t); };
export const hud = (on) => $('hud').classList.toggle('on', on);
export const close = () => { $('modal').classList.remove('on'); $('card').innerHTML = ''; };
function open(html) { $('card').innerHTML = html; $('modal').classList.add('on'); }
export const isOpen = () => $('modal').classList.contains('on');

export function title(best) {
  open(`<div class="title in"><h1 class="m" aria-hidden="true">SEVER</h1><h1 class="t">SEVER</h1><h1 class="b" aria-hidden="true">SEVER</h1></div>
  <p class="pitch">Five cuts a wave. Whatever you leave whole hits you.</p>
  <div class="play" style="top:610px"><button class="go" data-act="start">PLAY</button>${best.wave ? `<span class="bestline">Best: wave ${best.wave}, ${best.score} points</span>` : ''}</div>`);
}
export function picks(game, cleared) {
  const note = cleared.dmg > .5 ? `Wave ${cleared.wave} hit you for ${Math.round(cleared.dmg)}.` : `Wave ${cleared.wave} never touched you.`, heal = cleared.heal > .5 ? ` ${cleared.spare} unused ${cleared.spare === 1 ? 'cut' : 'cuts'} healed ${Math.round(cleared.heal)}.` : '';
  open(`<div class="pickhead"><h2>TAKE ONE</h2><p>${note}${heal}<br>${Math.ceil(game.hp)} health left.</p></div><div class="ups">${game.offers.map((id, i) => {
    const u = UPS[id], lv = game.lv(id);
    return `<button class="up" data-pick="${id}"><svg viewBox="0 0 356 448" preserveAspectRatio="none"><polygon class="raw" points="${SHAPES[i][1]}"/><polygon class="face" points="${SHAPES[i][0]}"/></svg><svg class="pic" viewBox="-34 -52 356 448">${PIC[id]}</svg>${u.max > 1 && u.max < 10 ? `<em>${lv} of ${u.max}</em>` : ''}<strong>${u.name.toUpperCase()}</strong><span>${u.text}</span></button>`;
  }).join('')}</div>`);
}
const built = (game) => { const l = Object.entries(game.ups).map(([id, n]) => `<span>${UPS[id].name}${n > 1 ? ` ×${n}` : ''}</span>`).join(''); return l ? `<div class="built">${l}</div>` : ''; };
const stats = (game, rec) => `<div class="big"><div><b>${game.wave}</b>${game.phase === 'over' ? 'wave reached' : 'waves cut down'}</div><div class="${rec ? 'new' : ''}"><b>${game.score}</b>${rec ? 'points, your best yet' : 'points'}</div><div><b>${game.killed}</b>pieces shattered</div><div><b>×${game.best}</b>best single cut</div></div>`;
export const over = (game, rec) => open(`<div class="end"><h2>CRUSHED</h2>${stats(game, rec)}${built(game)}<div class="play"><button class="go" data-act="start">AGAIN</button><button class="go alt" data-act="title">TITLE</button></div></div>`);
export const won = (game, rec) => open(`<div class="end"><h2>SEVERED</h2>${stats(game, rec)}${built(game)}<div class="play"><button class="go" data-act="on">KEEP CUTTING</button><button class="go alt" data-act="title">TITLE</button><span class="bestline">All ${LAST} waves are down. From here they hit harder every wave.</span></div></div>`);
export const paused = () => open(`<div class="end" style="background:var(--void);inset:0;position:absolute;padding:74px 90px"><h2 style="font-size:180px">PAUSED</h2><ul class="help"><li><b>Drag</b> to aim, <b>let go</b> to cut. <b>Right click</b> or <b>Esc</b> while aiming takes it back.</li><li>Time almost stops while you aim.</li><li>Pieces that turn <b>solid red</b> will shatter. Numbers are sizes.</li><li>Cut through a <b>heart</b> and the whole slab dies. <b>Steel</b> stops the blade. <b>Mirrors</b> turn it.</li><li>The line can't pass through you.</li></ul><div class="play"><button class="go" data-act="resume">RESUME</button><button class="go alt" data-act="title">GIVE UP</button></div></div>`);
