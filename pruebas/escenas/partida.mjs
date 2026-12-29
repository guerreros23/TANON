// Partidas a medias, siempre las mismas: las juegan los bots desde una semilla hasta la ronda que se pida.
import * as E from '../../src/engine.js'; import { botAct } from '../../src/bot.js';
export const NOMBRES = ['Lucía', 'Marcos', 'Nerea', 'Iker', 'Sara', 'Hugo', 'Carmen', 'Adrián'];
export function partida(n, ronda, o = {}) { // o.seed, o.size, o.teams, o.target, o.fin: hasta que gane alguien
  const s = E.newGame(NOMBRES.slice(0, n).map((x, i) => ({ id: 'u' + i, name: x, color: i, bot: true })), { seed: o.seed === undefined ? 77 : o.seed, size: o.size, teams: o.teams, target: o.target || 15 }); let it = 0;
  while (s.phase !== 'over' && it++ < 60000 && (o.fin || s.round < ronda || s.phase !== 'main')) { let algo = false; for (let p = 0; p < n && s.phase !== 'over'; p++) { const a = botAct(s, p); if (!a) continue; if (o.fin && o.antes && o.antes(s, p, a)) return s; try { E.act(s, p, a); algo = true; } catch (e) { if (s.cur === p && s.phase === 'main') E.act(s, p, { t: 'end' }); } } if (!algo) break; }
  s.players.forEach(p => { p.bot = false; E.RES.forEach(r => { p.hand[r] = o.pobres ? p.hand[r] : 3; }); }); s.trade = null; return s;
}
export const guarda = (g, kind, teams) => ({ k: 'vb-mesa' + kind, v: { code: 'BCDF', seats: g.players.map((p, i) => ({ id: kind === 'solo' && !i ? 'yo' : p.id, name: p.name, color: p.color, bot: false, on: true })), opt: { len: 1, timer: 0, size: g.R, teams: teams || 0 }, g } });
export { E };
export const nueva = (n, o = {}) => { const g = E.newGame(NOMBRES.slice(0, n).map((x, i) => ({ id: 'u' + i, name: x, color: i, bot: false })), { seed: 5, size: o.size, teams: o.teams, target: 15 }); return g; };
