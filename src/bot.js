// Rival automático: decide la siguiente acción, o null si le toca esperar.
import { RES, TERR, COST, CARDS, EDIF, G, act, attackers, mine, total, canPay, rate, legalVillages, legalRoads, legalForts, legalEdif, legalTroop,
  targets, canHunt, burnable, power, defence, winChance, points, dragonVictims, cap, troops, reach, shootable, guns, gunNeed, handSize, GUN_REACH, GUN_FULL, GUN_HIT, ally, mates, aplastables, traidores, caben, cazaChance, barcos, legalBarco, left, abordables, naval, faltan, premio, TESORO_MAX } from './engine.js';
const REGALO = 2, PRESTA = .12; // lo que un bot le pasa a su compañero cuando le sobra, y lo clara que tiene que ver la victoria para usar las tropas de otro
const pips = n => n ? 6 - Math.abs(7 - n) : 0;
const R = Math.random;
const best = (arr, f) => { let b = null, bv = -Infinity; arr.forEach(x => { const v = f(x) + R() * .3; if (v > bv) { bv = v; b = x; } }); return b; };
function income(s, p) { const o = {}; RES.forEach(r => { o[r] = 0; }); mine(s, p).forEach(v => G(s).verts[v].h.forEach(h => { const r = TERR[s.hexes[h].t]; if (r) o[r] += pips(s.hexes[h].n) * s.B[v].lv; })); return o; }
function vval(s, p, v, inc) {
  const seen = {}; let t = 0;
  G(s).verts[v].h.forEach(h => { const H = s.hexes[h], r = TERR[H.t]; if (!r) return; t += pips(H.n) + (inc[r] < 3 && !seen[r] ? 2.2 : 0); seen[r] = 1; });
  (s.ports || []).forEach(q => { const e = G(s).edges[q.e]; if (e.a === v || e.b === v) t += q.r ? (inc[q.r] > 5 ? 2.6 : .7) : 1.3; }); return t;
}
const leader = (s, p) => best(s.players.map((_, i) => i).filter(i => !ally(s, i, p)), i => points(s, i).total);
function dragonMove(s, p) {
  const L = leader(s, p);
  const hex = best(s.hexes.map((_, i) => i).filter(i => i !== s.dragon && s.hexes[i].t !== 'guarida'), i => {
    let v = 0; G(s).hexes[i].v.forEach(x => { const b = s.B[x]; if (b) v += (ally(s, b.o, p) ? -3 : b.o === L ? 1.6 : 1) * b.lv * pips(s.hexes[i].n); }); return v;
  });
  const vs = dragonVictims(s, p, hex); return { hex, victim: vs.length ? best(vs, q => total(s.players[q].hand)) : undefined };
}
const missing = (h, c) => { const o = {}; RES.forEach(r => { const d = (c[r] || 0) - h[r]; if (d > 0) o[r] = d; }); return o; };

function gunShot(s, p, bv) {
  if (s.fired) return null; let b = null; const L = leader(s, p);
  guns(s, p).forEach(f => shootable(s, f).forEach(v => {
    const B = s.B[v], need = gunNeed(s, v), hit = (7 - need) / 6, full = need === GUN_HIT ? (7 - GUN_FULL) / 6 : 0;
    const w = hit * ((B.tr ? 1 : 0) + (handSize(s, B.o) ? 1 : 0)) + full * ((B.tr > 1 ? 1 : 0) + (B.e ? 1.5 : 0)) + (B.o === L ? .2 : 0) + (points(s, B.o).total >= s.target - 3 ? .4 : 0);
    if (w > bv) { bv = w; b = { t: 'shoot', from: f, to: v }; }
  }));
  return b;
}
export function botAnswer(s, p) {
  const T = s.trade, P = s.players[p]; if (!T || T.p === p || T.ans[p] !== undefined) return null;
  if (ally(s, p, T.p)) return { t: 'answer', yes: canPay(P.hand, T.want) && RES.every(r => !T.want[r] || P.hand[r] - T.want[r] >= 1) }; // a un compañero se le ayuda
  const good = canPay(P.hand, T.want) && total(T.give) >= total(T.want) && points(s, T.p).total < s.target - 2 &&
    RES.every(r => !T.want[r] || P.hand[r] - T.want[r] >= 1) && RES.some(r => T.give[r] && P.hand[r] <= 1);
  return { t: 'answer', yes: good };
}
// Un bot apuesta por quien ve ganar si lo ve claro; con lo ajustado se arriesga alguna vez, y si va corto de recursos se guarda lo suyo
export function botBet(s, p) {
  const T = s.bet, h = s.players[p].hand; if (faltan(s).indexOf(p) < 0) return null;
  const v = k => (k === 'a' ? T.w : 1 - T.w) * premio(T, k) + (R() - .5) * .35, k = v('a') > v('d') ? 'a' : 'd'; if (v(k) < 1.02 || total(h) < 3) return { t: 'bet', no: 1 };
  return { t: 'bet', k, r: best(RES.filter(r => h[r]), r => h[r]) };
}
const botin = s => (s.tes ? total(s.tes) / TESORO_MAX * .3 : 0); // lo que tienta el tesoro del dragón
export function botAct(s, p) {
  const P = s.players[p], h = P.hand;
  if (s.phase === 'over') return null;
  if (s.phase === 'discard' && s.need[p]) {
    const res = {}, c = Object.assign({}, h); for (let i = 0; i < s.need[p]; i++) { const r = best(RES, x => c[x]); c[r]--; res[r] = (res[r] || 0) + 1; } return { t: 'discard', res };
  }
  if (s.phase === 'bet') return botBet(s, p);
  if (s.trade && s.trade.p !== p) return botAnswer(s, p);
  if (s.cur !== p) return null;
  const inc = income(s, p);
  if (s.phase === 'setup') {
    if (s.sub === 'aldea') return { t: 'place', v: best(legalVillages(s, p), v => vval(s, p, v, inc)) };
    return { t: 'place', e: best(legalRoads(s, p), e => { const ed = G(s).edges[e], o = ed.a === s.last ? ed.b : ed.a; return Math.max.apply(null, G(s).verts[o].n.filter(x => x !== s.last && !s.B[x] && !G(s).verts[x].n.some(y => s.B[y])).map(x => vval(s, p, x, inc)).concat(0)); }) };
  }
  if (s.phase === 'roll') return { t: 'roll' };
  if (s.phase === 'dragon') return Object.assign({ t: 'dragon' }, dragonMove(s, p));
  if (s.phase === 'loot') return { t: 'loot', k: s.pend.opts[0] };
  if (s.phase !== 'main') return null;
  if (s.trade) { // esperar respuestas
    const others = s.players.map((_, i) => i).filter(i => i !== p), yes = others.filter(i => s.trade.ans[i]);
    if (yes.length) return { t: 'deal', with: yes[0] };
    return others.every(i => s.trade.ans[i] !== undefined) ? { t: 'nodeal' } : null;
  }
  // utilidad de un camino: acercarse al mejor hueco
  const spot = () => {
    const g = G(s), dist = {}; let q = [];
    g.verts.forEach((v, i) => { if ((s.B[i] && s.B[i].o === p) || (!s.B[i] && v.e.some(e => s.E[e] === p))) { dist[i] = 0; q.push(i); } });
    const first = {}; let bestV = null, bv = 0;
    for (let d = 0; d < 3; d++) { const nx = []; q.forEach(v => { if (s.B[v] && s.B[v].o !== p) return; g.verts[v].e.forEach(e => { if (s.E[e] !== undefined) return; const w = g.edges[e].a === v ? g.edges[e].b : g.edges[e].a; if (dist[w] !== undefined) return; dist[w] = d + 1; first[w] = first[v] === undefined ? e : first[v]; nx.push(w);
      if (!s.B[w] && !g.verts[w].n.some(j => s.B[j])) { const val = vval(s, p, w, inc) / (d + 1.6); if (val > bv) { bv = val; bestV = first[w]; } } }); }); q = nx; }
    return bestV;
  };
  if (s.freeRoads) { const e = spot(), l = legalRoads(s, p); return l.length ? { t: 'build', k: 'camino', at: e !== null ? e : best(l, () => 0) } : { t: 'end' }; }
  // cartas
  if (!s.played) for (const c of P.cards) {
    if (c.new || c.k === 'reliquia') continue;
    if (c.k === 'mercenarios' && legalTroop(s, p).length) return { t: 'card', id: c.id, at: best(legalTroop(s, p), v => (s.B[v].cap ? 0 : 1) + targets(s, v).length + (cap(s.B[v]) - s.B[v].tr >= 2 ? 2 : 0)) };
    if (c.k === 'rayo') { const t = Object.keys(s.B).map(Number).filter(v => !ally(s, s.B[v].o, p) && s.B[v].tr > 1); if (t.length) return { t: 'card', id: c.id, at: best(t, v => s.B[v].tr + points(s, s.B[v].o).total / 3) }; }
    if (c.k === 'traicion') { const t = traidores(s, p); if (t.length) return { t: 'card', id: c.id, at: best(t, v => (s.B[v].tr === 1 ? 2 : 0) + (s.B[v].lv === 2 ? 1 : 0) + points(s, s.B[v].o).total / 3) }; }
    if (c.k === 'gigante') { const t = aplastables(s, p); if (t.length) return { t: 'card', id: c.id, at: best(t, v => points(s, s.B[v].o).total * 2 + (s.B[v].e ? 1.5 : 0) + s.B[v].tr * .5) }; }
    if (c.k === 'incendio') { const t = burnable(s, p); if (t.length) return { t: 'card', id: c.id, at: best(t, e => points(s, s.E[e]).total) }; }
    if (c.k === 'espia') { const t = s.players.map((_, i) => i).filter(i => !ally(s, i, p) && total(s.players[i].hand) > 2); if (t.length) return { t: 'card', id: c.id, who: best(t, i => total(s.players[i].hand)) }; }
    if (c.k === 'cosecha') { const m = missing(h, legalForts(s, p).length ? COST.fortaleza : COST.aldea), r = []; Object.keys(m).forEach(x => { for (let i = 0; i < m[x]; i++) r.push(x); }); while (r.length < 2) r.push('trigo'); return { t: 'card', id: c.id, res: r.slice(0, 2) }; }
    if (c.k === 'silbato') { const mineHit = G(s).hexes[s.dragon].v.some(v => s.B[v] && s.B[v].o === p); if (mineHit || R() < .3) return Object.assign({ t: 'card', id: c.id }, dragonMove(s, p)); }
    if (c.k === 'escudo' && points(s, p).total >= s.target - 4) return { t: 'card', id: c.id };
    if (c.k === 'ingenieros' && spot() !== null) return { t: 'card', id: c.id };
  }
  // primero el cañón, si sobra piedra, y luego el asalto
  if (h.piedra > 1) { const b = gunShot(s, p, .9); if (b) return b; }
  // ataque
  if (!s.attacked) {
    let b = null, bv = .58;
    attackers(s, p).forEach(f => {
      const todas = s.B[f].tr, o = s.B[f].o, k = o === p ? 0 : PRESTA; if (k && !s.players[o].bot) return; // las tropas de una persona no se tocan
      targets(s, f).forEach(v => { const n = caben(s, f, v), w = winChance(power(s, f, n), defence(s, v)) + (points(s, s.B[v].o).total >= s.target - 3 ? .15 : 0) + (s.B[v].lv === 1 && !s.B[v].cap ? .06 : 0) - k; if (w > bv) { bv = w; b = { t: 'attack', from: f, to: v, n }; } });
      if (canHunt(s, f)) { const x = cazaChance(power(s, f, todas)), w = x + (x ? botin(s) : 0) - k; if (w > bv - .05) { bv = w + .1; b = { t: 'hunt', from: f, n: todas }; } }
    });
    if (b) return b;
  }
  // un abordaje: con un cañón en el puerto se va con ventaja; sin él, solo a veces y a por quien va ganando
  if (!s.zarpa) {
    const f = barcos(s, p).sort((a, b) => naval(s, b) - naval(s, a))[0], L = leader(s, p), l = f === undefined ? [] : abordables(s, p).filter(v => (naval(s, f) > naval(s, v) ? 1 : naval(s, f) === naval(s, v) && s.B[v].o === L && R() < .06));
    if (l.length) return { t: 'abordar', from: f, to: best(l, v => points(s, s.B[v].o).total) };
  }
  // objetivos de construcción por prioridad
  const goals = [], vs = legalVillages(s, p), nV = mine(s, p).filter(v => s.B[v].lv === 1).length, nF = mine(s, p).filter(v => s.B[v].lv === 2).length;
  const lb = legalBarco(s, p), nB = barcos(s, p).length, proa = v => s.B[v].tr + (s.B[v].e === 'canon' ? 1.5 : 0) + (s.ports.some(q => q.r && [G(s).edges[q.e].a, G(s).edges[q.e].b].indexOf(v) >= 0) ? 1 : 0), zarpa = lb.length && left(s, p, 'barco') > 0 && nB < 1 + (nV + nF > 3) + (p % 2);
  if (zarpa && !nB && s.round > 1) goals.push(['barco', best(lb, proa)]); // el primer barco, pronto: vuelve con algo cada turno
  if (vs.length && nV < 6) goals.push(['aldea', best(vs, v => vval(s, p, v, inc))]);
  if (legalForts(s, p).length && nF < 5) goals.push(['fortaleza', best(legalForts(s, p), v => vval(s, p, v, inc))]);
  if (zarpa && nB) goals.push(['barco', best(lb, proa)]);
  if (!vs.length && nV < 6) { const e = spot(); if (e !== null) goals.push(['camino', e]); }
  const has = k => mine(s, p).some(v => s.B[v].e === k), want = P.missions.filter(m => !m.done).map(m => m.k);
  if (mine(s, p).length > 2) {
    if (!has('templo') && legalEdif(s, p, 'templo').length) goals.push(['templo', best(legalEdif(s, p, 'templo'), v => s.B[v].lv)]);
    // cada rival tiene sus manías: empiezan por un edificio distinto
    const L = ['mercado', 'canon', 'cuartel', 'torre', 'muralla'], ks = L.map((_, i) => L[(i + p) % 5]).filter(k => !has(k)), near = v => { const d = reach(s, v, GUN_REACH); return Object.keys(d).filter(x => s.B[x] && !ally(s, s.B[x].o, p)).length; };
    if (ks.length && legalEdif(s, p, ks[0]).length > 1) goals.push([ks[0], best(legalEdif(s, p, ks[0]), v => (ks[0] === 'canon' ? near(v) : s.B[v].lv))]);
  }
  const lt = legalTroop(s, p);
  if (lt.length && (troops(s, p) < 4 || want.indexOf('general') >= 0 || total(h) > 7)) goals.push(['tropa', best(lt, v => s.B[v].tr + targets(s, v).length + (s.B[v].cap ? 0 : 1))]);
  goals.push(['carta']);
  for (const g of goals) if (canPay(h, COST[g[0]])) {
    // no gastar en menudencias si casi llego a algo grande
    const big = goals[0]; if (g !== big && (g[0] === 'tropa' || g[0] === 'carta') && total(missing(h, COST[big[0]])) === 1 && total(h) < 7) continue;
    return g[0] === 'carta' ? { t: 'build', k: 'carta' } : { t: 'build', k: g[0], at: g[1] };
  }
  // trueque para llegar al primer objetivo
  for (const g of goals.slice(0, 3)) {
    const c = COST[g[0]], m = Object.keys(missing(h, c)); if (!m.length) continue;
    const sp = RES.filter(r => h[r] - (c[r] || 0) >= rate(s, p, r)); if (sp.length && total(missing(h, c)) <= 2) return { t: 'bank', give: best(sp, r => h[r] - 2 * rate(s, p, r)), get: m[0] };
    const s1 = RES.filter(r => h[r] - (c[r] || 0) >= 2);
    if (total(missing(h, c)) === 1 && s1.length && (s.offers || 0) < 1) return { t: 'offer', give: { [best(s1, r => h[r])]: 1 }, want: { [m[0]]: 1 } };
  }
  if (h.piedra > 0) { const b = gunShot(s, p, .75); if (b) return b; } // con lo que sobra, un cañonazo
  // y si la mano va llena, algo para el compañero que menos tenga
  if (s.team && !s.gifted && total(h) > 6) {
    const m = best(mates(s, p), i => -handSize(s, i)), res = {}, c = Object.assign({}, h); if (handSize(s, m) < 6) { for (let i = 0; i < REGALO; i++) { const r = best(RES, x => c[x]); c[r]--; res[r] = (res[r] || 0) + 1; } return { t: 'gift', to: m, res }; }
  }
  return { t: 'end' };
}
