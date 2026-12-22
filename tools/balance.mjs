// Win rates of bots of different skill. Usage: node tools/balance.mjs [runs]
import { Game } from '../game/js/logic.js';
import { Bot, playRun } from '../game/js/bot.js';
const N = Number(process.argv[2] || 20);
const kinds = { careful: { looks: 140 }, average: { looks: 14 }, hasty: { looks: 4 }, random: { blind: true, looks: 40 } };
for (const [name, o] of Object.entries(kinds)) {
  const rs = Array.from({ length: N }, (_, i) => { const g = new Game(i + 1), log = []; const b = new Bot({ ...o, seed: i + 5 }); const r = playRun(g, b); return r; });
  const avg = (f) => rs.reduce((s, r) => s + f(r), 0) / N, w = rs.map((r) => r.wave).sort((a, b) => a - b);
  console.log(name.padEnd(8), `won ${(avg((r) => r.won) * 100).toFixed(0)}%`, `median wave ${w[N >> 1]}`, `waves ${w[0]}-${w[N - 1]}`, `time ${avg((r) => r.time).toFixed(0)}s`, `hp ${avg((r) => r.hp).toFixed(0)}`, `best cut ${avg((r) => r.best).toFixed(1)}`);
}
