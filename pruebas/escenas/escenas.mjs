// Las escenas que se graban. monta(g) prepara la partida g (la cambia si hace falta) y dice qué hay que hacer para que salte la escena.
import { E, nueva } from './partida.mjs';
const act = (p, a) => 'VB.table().act(' + p + ',' + JSON.stringify(a) + ');', rico = (g, p) => { E.RES.forEach(r => { g.players[p].hand[r] = 9; }); };
const turno = (g, p) => { g.cur = p; g.phase = 'main'; g.sub = null; g.attacked = g.played = g.fired = false; g.freeRoads = 0; g.need = {}; g.pend = null; rico(g, p); };
const quien = modo => (modo === 'movil' ? 0 : 1);
const obra = k => ({ monta(g, modo) { const p = quien(modo); turno(g, p); const m = E.mine(g, p); if (k === 'fortaleza') g.B[m[0]].lv = 1; else if (E.EDIF[k]) m.forEach(v => { g.B[v].e = null; }); if (E.EDIF[k]) g.event = 'feria'; if (k === 'aldea' && !E.legalVillages(g, p).length) { const G = E.G(g), v = G.verts.map((_, i) => i).filter(i => G.verts[i].h.length > 2 && !g.B[i] && G.verts[i].e.every(e => g.E[e] === undefined && g.B[G.edges[e].a] === undefined && g.B[G.edges[e].b] === undefined)); if (v.length) g.E[G.verts[v[0]].e[0]] = p; } // si no hay sitio, se le regala un camino
  const l = k === 'camino' ? E.legalRoads(g, p) : k === 'aldea' ? E.legalVillages(g, p) : k === 'fortaleza' ? [m[0]] : E.legalEdif(g, p, k); if (!l.length) throw new Error('sin sitio para ' + k); return { haz: act(p, { t: 'build', k, at: l[0] }) }; } });
export const ESCENAS = {}; ['camino', 'aldea', 'fortaleza', 'muralla', 'mercado', 'torre', 'cuartel', 'templo', 'canon'].forEach(k => { ESCENAS[k] = obra(k); });
export { act, turno, quien, rico };
ESCENAS.capital = { partida: n => { const g = nueva(n); return g; }, monta(g, modo) { const p = quien(modo); g.cur = p; g.snake[0] = p; const v = E.legalVillages(g, p)[20]; return { haz: act(p, { t: 'place', v }) + 'const T=VB.table();const e=' + E.G(g).verts[v].e[0] + ';T.act(' + p + ',{t:"place",e});' }; }, opt: {} };
