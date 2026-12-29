// Las escenas que se graban. monta(g) prepara la partida g (la cambia si hace falta) y dice qué hay que hacer para que salte la escena.
import { E, nueva, partida } from './partida.mjs';
const act = (p, a) => 'VB.table().act(' + p + ',' + JSON.stringify(a) + ');', rico = (g, p) => { E.RES.forEach(r => { g.players[p].hand[r] = 9; }); };
const turno = (g, p) => { g.cur = p; g.phase = 'main'; g.sub = null; g.attacked = g.played = g.fired = false; g.freeRoads = 0; g.need = {}; g.pend = null; rico(g, p); };
const quien = modo => (modo === 'movil' ? 0 : 1);
const obra = k => ({ monta(g, modo) { const p = quien(modo); turno(g, p); const m = E.mine(g, p); if (k === 'fortaleza') g.B[m[0]].lv = 1; else if (E.EDIF[k]) m.forEach(v => { g.B[v].e = null; }); if (E.EDIF[k]) g.event = 'feria'; if (k === 'aldea' && !E.legalVillages(g, p).length) { const G = E.G(g), v = G.verts.map((_, i) => i).filter(i => G.verts[i].h.length > 2 && !g.B[i] && G.verts[i].e.every(e => g.E[e] === undefined && g.B[G.edges[e].a] === undefined && g.B[G.edges[e].b] === undefined)); if (v.length) g.E[G.verts[v[0]].e[0]] = p; } // si no hay sitio, se le regala un camino
  const l = k === 'camino' ? E.legalRoads(g, p) : k === 'aldea' ? E.legalVillages(g, p) : k === 'fortaleza' ? [m[0]] : E.legalEdif(g, p, k); if (!l.length) throw new Error('sin sitio para ' + k); return { haz: act(p, { t: 'build', k, at: l[0] }) }; } });
export const ESCENAS = {}; ['camino', 'aldea', 'fortaleza', 'muralla', 'mercado', 'torre', 'cuartel', 'templo', 'canon'].forEach(k => { ESCENAS[k] = obra(k); });
export { act, turno, quien, rico };
ESCENAS.capital = { partida: n => { const g = nueva(n); return g; }, monta(g, modo) { const p = quien(modo); g.cur = p; g.snake[0] = p; const v = E.legalVillages(g, p)[20]; return { haz: act(p, { t: 'place', v }) + 'const T=VB.table();const e=' + E.G(g).verts[v].e[0] + ';T.act(' + p + ',{t:"place",e});' }; }, opt: {} };
const copia = o => JSON.parse(JSON.stringify(o)), busca = (g, p, a, vale) => { for (let r = 1; r < 4000; r++) { const c = copia(g); c.rng = r; try { E.act(c, p, a); } catch (e) { throw new Error('no se puede ' + JSON.stringify(a) + ': ' + e.message); } if (vale(c.fx.filter(f => f.i > g.fxn), c)) { g.rng = r; return a; } } throw new Error('no sale ' + JSON.stringify(a)); };
const espera = 'await __v.hasta(()=>VB.queue()==0,20000);';
// Un ataque preparado para que salga bien: k es combate, caza, canon o conquista
export function ataque(g, p, k) {
  turno(g, p); g.round = Math.max(g.round, 7); g.players.forEach(q => { q.shield = false; }); if (g.event === 'tregua') g.event = 'feria'; const m = E.mine(g, p);
  if (k === 'caza') { const G = E.G(g), f = m[0]; g.B[f].tr = 4; g.dragon = G.verts[f].h.filter(h => g.hexes[h].t !== 'guarida')[0]; return busca(g, p, { t: 'hunt', from: f, n: 4 }, l => l[0].win); }
  if (k === 'canon') { m.forEach(v => { g.B[v].e = 'canon'; }); const f = m.filter(x => E.shootable(g, x).length)[0], to = E.shootable(g, f)[0]; m.forEach(v => { if (v !== f) g.B[v].e = null; }); g.B[to].e = 'templo'; g.B[to].tr = 3; return busca(g, p, { t: 'shoot', from: f, to }, l => l[0].full); }
  let f = m.filter(x => { g.B[x].tr = Math.max(4, g.B[x].tr); return E.targets(g, x).length; })[0]; if (f === undefined) { f = m[0]; const G = E.G(g), o = Object.keys(g.B).map(Number).filter(v => g.B[v].o !== p && !(g.team && g.team[g.B[v].o] === g.team[p]))[0], w = G.verts[G.verts[f].e.map(e => (G.edges[e].a === f ? G.edges[e].b : G.edges[e].a))[0]].e.map(e => [G.edges[e].a, G.edges[e].b]).reduce((a, b) => a.concat(b), []).filter(v => v !== f && !g.B[v]).pop(); g.B[w] = g.B[o]; delete g.B[o]; }
  const l = E.targets(g, f), to = l.filter(v => g.B[v].lv === 1 && !g.B[v].cap)[0] === undefined ? l[0] : l.filter(v => g.B[v].lv === 1 && !g.B[v].cap)[0]; g.B[to].tr = k === 'conquista' ? 1 : 3; if (k === 'conquista') { g.B[to].lv = 1; g.B[to].cap = false; g.B[to].e = 'torre'; g.B[f].tr = 5; }
  return busca(g, p, { t: 'attack', from: f, to, n: Math.min(5, g.B[f].tr) }, (l, c) => (k === 'conquista' ? c.pend && c.pend.opts[0] === 'conquistar' : k === 'defensa' ? !l[0].win : l[0].win));
}
// Lo que hace falta para que p gane con lo próximo que construya
const casiGana = (g, p) => { const t = g.team ? E.teamPoints(g, g.team[p], true) : E.points(g, p, true).total; g.target = t + 1; const v = E.mine(g, p).filter(x => g.B[x].lv === 1)[0]; if (v === undefined) { const w = E.mine(g, p)[0]; g.B[w].lv = 1; g.target = t; return w; } return v; };
const final = (k, teams) => ({ ms: 40000, cola: 1200, partida: teams ? n => partida(n, 6, { teams, target: 99 }) : n => partida(n, 6, { target: 60 }), monta(g, modo) {
  const p = quien(modo), a = k && ataque(g, p, k), v = E.mine(g, p).filter(x => g.B[x].lv === 1)[0], w = v === undefined ? E.mine(g, p)[0] : v, base = 'const T=VB.table(),g=T.g;'; if (!g.B[w]) throw new Error('nada'); g.B[w].lv = 1;
  const prep = k ? base + 'VB.act;T.act(' + p + ',' + JSON.stringify(a) + ');' + espera + (k === 'conquista' ? 'T.act(' + p + ',{t:"loot",k:"conquistar"});' + espera : 'if(g.pend)T.act(' + p + ',{t:"loot",k:"saquear"});' + espera) + 'await __v.sigue(800);' : null;
  return { prep, ms: 40000, cola: 1500, haz: base + 'g.phase="main";g.pend=null;g.cur=' + p + ';g.target=1;g.players[' + p + '].hand={madera:9,piedra:9,trigo:9,oveja:9,mana:9};T.act(' + p + ',{t:"build",k:"fortaleza",at:' + w + '});' };
} });
ESCENAS.finCombate = final('combate'); ESCENAS.finCaza = final('caza'); ESCENAS.finCanon = final('canon'); ESCENAS.finConquista = final('conquista'); ESCENAS.finDefensa = final('defensa'); ESCENAS.finSolo = final(null); ESCENAS.finEquipos = final('combate', 2); ESCENAS.finParejas = final('canon', 4);
// Los eventos: se le mete a la partida el que toca y se pasa de ronda
const evento = k => ({ ms: 16000, monta(g, modo) { const p = g.order[g.order.length - 1]; turno(g, p); g.step = g.order.length - 1; g.event = null; g.target = 60; g.evDeck = [k]; g.players.forEach(q => { E.RES.forEach(r => { q.hand[r] = 1; }); }); return { haz: act(p, { t: 'end' }) }; } });
['tormenta', 'sequia', 'eclipse', 'corderos', 'luna', 'granero', 'feria', 'tregua', 'caravana', 'humildes', 'horda', 'levas', 'vuelo'].forEach(k => { ESCENAS[k] = evento(k); });
const carta = (k, o) => ({ ms: 16000, monta(g, modo) { const p = quien(modo); turno(g, p); g.players[p].cards = [{ id: 900, k }]; const q = g.players.map((_, i) => i).filter(i => i !== p); return { haz: act(p, Object.assign({ t: 'card', id: 900 }, o && o(g, p, q))) }; } });
ESCENAS.espia = carta('espia', (g, p, q) => ({ who: q[1] })); ESCENAS.escudo = carta('escudo'); ESCENAS.cosecha = carta('cosecha', () => ({ res: ['trigo', 'mana'] }));
