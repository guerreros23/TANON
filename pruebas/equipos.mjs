// Partidas por equipos entre bots: cuánto duran y si están igualadas
import * as E from '../src/engine.js'; import { botAct } from '../src/bot.js';
const N = +process.argv[2] || 80, casos = process.argv[3] ? JSON.parse(process.argv[3]) : [[4, 0, 15], [4, 2, 20], [4, 2, 24], [4, 2, 28], [6, 0, 15], [6, 2, 28], [6, 2, 32], [6, 2, 36], [6, 3, 20], [6, 3, 24], [6, 3, 28], [8, 0, 15], [8, 2, 46], [8, 4, 26]];
for (const [n, eq, target] of casos) {
  const R = [], w = [0, 0, 0, 0]; let mal = 0, dif = 0, gift = 0, presta = 0, first = 0; const t0 = Date.now();
  for (let k = 0; k < N; k++) {
    const cols = n === 4 ? (k % 2 ? [0, 1, 3, 4] : [5, 2, 0, 1]) : [0, 1, 2, 3, 4, 5, 6, 7].slice(0, n), s = E.newGame(cols.map((c, i) => ({ name: 'B' + i, color: c, bot: true })), { seed: k * 97 + 5, target, teams: eq }); if (!!eq !== !!s.team) throw 'equipos'; if (eq) for (let i = 1; i < n; i++) if (s.team[s.order[i]] === s.team[s.order[i - 1]]) throw 'orden';
    let g = 0; while (s.phase !== 'over' && g++ < 60000) { let any = 0; for (let p = 0; p < n; p++) { const a = botAct(s, p); if (!a) continue; any = 1; if (a.t === 'gift') gift++; if ((a.t === 'attack' || a.t === 'hunt') && s.B[a.from].o !== p) presta++;
      const T0 = a.t === 'gift' ? s.players.reduce((x, q) => x + E.total(q.hand), 0) : 0; try { E.act(s, p, a); } catch (e) { mal++; if (mal < 4) console.log('ERR', a, e.message); if (s.cur === p && s.phase === 'main') E.act(s, p, { t: 'end' }); }
      if (a.t === 'gift' && T0 !== s.players.reduce((x, q) => x + E.total(q.hand), 0)) throw 'regalo';
      if (eq) s.fx.forEach(f => { if ((f.type === 'combat' && !f.hunt || f.type === 'shot') && s.team[f.p] === s.team[f.def]) throw 'fuego amigo'; }); } if (!any) { mal++; break; } }
    R.push(s.round); if (s.winner !== null) { if (s.order[0] === s.winner) first++; if (eq) { w[s.team[s.winner]]++; const T = [...new Set(s.team)].map(t => E.teamPoints(s, t, true)).sort((a, b) => b - a); dif += T[0] - T[1]; if (T[0] < target) throw 'meta'; } else { const T = s.players.map((_, i) => E.points(s, i, true).total).sort((a, b) => b - a); dif += T[0] - T[1]; } }
  }
  R.sort((a, b) => a - b); console.log(`${n} jugadores, ${eq ? eq + ' equipos' : 'todos contra todos'}, a ${target}: rondas ${R[N * .1 | 0]}/${R[N / 2 | 0]}/${R[N * .9 | 0]} | gana ${eq ? w.slice(0, eq).map(x => Math.round(x / N * 100) + '%').join(' ') : '-'} | ventaja al acabar ${(dif / N).toFixed(1)} | regalos ${(gift / N).toFixed(1)} | ataques con tropas del compañero ${(presta / N).toFixed(1)} | fallos ${mal} | ${Date.now() - t0} ms`);
}
