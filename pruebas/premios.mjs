import * as E from '../src/engine.js'; import { botAct } from '../src/bot.js'; import { awards } from '../src/premios.js';
const cu = {}, por = {}; let part = 0, sin = 0, jug = 0;
for (const [n, eq] of [[2, 0], [3, 0], [4, 0], [4, 2], [6, 0], [6, 3]]) for (let k = 0; k < 40; k++) {
  const cols = n === 4 ? [0, 1, 3, 4] : [0, 1, 2, 3, 4, 5].slice(0, n), s = E.newGame(cols.map((c, i) => ({ name: 'J' + (i + 1), color: c })), { seed: k * 17 + n, target: eq ? 26 : 15, teams: eq }); let g = 0;
  while (s.phase !== 'over' && g++ < 60000) for (let p = 0; p < n; p++) { const a = botAct(s, p); if (a) E.act(s, p, a); }
  const A = awards(s); part++; por[n + '/' + eq] = (por[n + '/' + eq] || 0) + A.length / 40; const con = new Set(A.map(a => a.p)); jug += n; sin += n - con.size; A.forEach(a => { cu[a.k] = (cu[a.k] || 0) + 1; if (a.p < 0 || a.p >= n || /undefined|NaN/.test(a.d)) throw JSON.stringify(a); });
  if (k === 3) console.log(n + ' jugadores' + (eq ? ', equipos' : '') + ':', A.map(a => s.players[a.p].name + ' «' + a.n + '» ' + a.d).join(' | '));
  if (k === 3) console.log('   ', JSON.stringify(s.players.map(p => p.st)));
}
console.log(por, cu, 'jugadores sin premio ' + Math.round(sin / jug * 100) + '%');
