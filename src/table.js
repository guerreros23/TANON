// La mesa: guarda la partida de verdad, valida jugadas y mueve a los bots.
import { newGame, act, view, autoSize, migrate, VER, MAX_J, TEAMS, teamOf, teamSize, targetsFor, faltan } from './engine.js';
import { botAct, botAnswer, botBet } from './bot.js';
const BOTS = ['Aldonza', 'Berengario', 'Cunegunda', 'Drogo', 'Elvira', 'Froilán', 'Gonzalo', 'Hildegarda'], COLORES = Array.from({ length: MAX_J }, (_, i) => i);
const KEY = 'vb-mesa';
export const REAC = ['risa', 'aplauso', 'enfado', 'susto', 'brindis', 'llanto'], CADA = 4000, TIEMPOS = [0, 60, 90, 120], APUESTA = 10000; // las reacciones que hay, cuánto se espera entre una y otra, los segundos que puede durar un turno y lo que se espera a las apuestas
// Lo espectacular que es un ataque: las tropas que caen, los edificios que se rompen y lo ajustado que ha estado en los dados. a, d: la partida antes y después; antes: la nota del combate del que sale una conquista
export function vistoso(f, a, d, antes) {
  const T = s => Object.keys(s.B).reduce((n, v) => n + s.B[v].tr, 0), caen = Math.max(0, T(a) - T(d)), justo = (x, y) => Math.max(0, 5 - 1.7 * Math.abs(x - y)) + (x >= y ? Math.max(0, f.d - f.a) * 1.2 : 0); // ganar siendo menos vale más
  if (f.type === 'shot') return .5 + (f.hit ? 2 : 0) + caen * 2 + (f.broke ? 6 : 0) + (f.full ? 2 : 0) + (f.wall && f.hit ? 2 : 0);
  if (f.type === 'play') return f.k === 'gigante' ? 40 : 0; // nada gana a un gigante
  if (f.type === 'naval') return f.r ? 5 + justo(f.da + f.ma, f.dd + f.md) * .4 : 1;
  if (f.type === 'loot') return f.k !== 'conquistar' ? 0 : 6 + (antes || 0) * .5 + (a.B[f.v] && a.B[f.v].e ? 3 : 0);
  if (f.type !== 'combat') return 0; if (f.hunt) return (f.win ? 12 : 2) + caen * 1.5 + justo(f.a + f.da, f.d); return 2 + (f.mar ? 1.5 : 0) + caen * 2 + justo(f.a + f.da, f.d + f.dd);
}
export function saved(kind) { try { const o = JSON.parse(localStorage.getItem(KEY + kind)); if (!(o && o.g && o.g.phase !== 'over' && Date.now() - o.at < 3 * 864e5)) return null; migrate(o.g); if (o.opt.len === undefined) o.opt = { len: 1, timer: o.opt.timer || 0, size: o.opt.size || 0, teams: 0 }; return o; } catch (e) { return null; } }

export function makeTable(o) { // o: kind, code, change(), busy(), old, fija (código fijo de la mesa), reac(i, k) (alguien reacciona), reloj() (el reloj arranca, se para o cambia de turno)
  const T = { code: o.code, seats: [], opt: { len: 1, timer: 0, size: 0, teams: 0 }, g: null, kind: o.kind };
  if (o.old) { T.code = o.fija || o.old.code; T.seats = o.old.seats; T.opt = o.old.opt; T.g = o.old.g; T.seats.forEach(x => { x.on = false; x.off = Date.now(); }); }
  let lastAct = Date.now(), tradeAt = 0, tradeId = 0, betAt = 0, betId = 0, turnKey = '';
  const save = () => { try { localStorage.setItem(KEY + o.kind, JSON.stringify({ code: T.code, seats: T.seats, opt: T.opt, g: T.g, at: Date.now() })); } catch (e) {} };
  const changed = () => { if (T.g) save(); o.change(); };
  const used = c => T.seats.some(x => x.color === c), cols = () => T.seats.map(x => x.color);
  // Color libre; por equipos, del que tenga menos gente
  const freeColor = () => {
    const n = T.opt.teams, li = COLORES.filter(c => !used(c)), eq = li.filter(c => teamOf(c, n) >= 0), l = eq.length ? eq : li; if (!n || !eq.length) return l.length ? l[0] : 0;
    const k = TEAMS[n].map((_, t) => cols().filter(c => teamOf(c, n) === t).length); return l.sort((a, b) => k[teamOf(a, n)] - k[teamOf(b, n)] || a - b)[0] || 0;
  };
  // Pasa gente de un equipo a otro hasta igualarlos; los bots primero y luego los últimos en llegar
  T.cuadra = () => {
    const n = T.opt.teams; if (!n) return;
    T.seats.forEach(x => { if (teamOf(x.color, n) < 0) x.color = freeColor(); }); // por parejas hay colores que no van con nadie
    for (let g = 0; g < MAX_J; g++) {
      const k = TEAMS[n].map((_, t) => T.seats.filter(x => teamOf(x.color, n) === t)), a = k.reduce((m, l, i) => (l.length > k[m].length ? i : m), 0), b = k.reduce((m, l, i) => (l.length < k[m].length ? i : m), 0); if (k[a].length - k[b].length < 2) return;
      const free = TEAMS[n][b].filter(c => !used(c))[0], who = k[a].filter(x => x.bot).pop() || k[a][k[a].length - 1]; if (free === undefined) return; who.color = free;
    }
  };
  T.reparte = () => { // al azar
    const n = T.opt.teams; if (!n || T.g) return; const mix = l => { for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)), t = l[i]; l[i] = l[j]; l[j] = t; } return l; }, gente = mix(T.seats.slice()), eq = mix(TEAMS[n].map(l => mix(l.slice()))), sobra = COLORES.filter(c => teamOf(c, n) < 0);
    gente.forEach((x, i) => { const c = eq[i % n].pop(); x.color = c === undefined ? sobra.pop() : c; }); changed();
  };
  T.set = (k, v) => { if (T.g) return; T.opt[k] = v; if (k === 'teams') T.cuadra(); changed(); };
  const per = () => (T.opt.teams ? teamSize(cols(), T.opt.teams) : 0), metas = () => targetsFor(T.opt.teams, per() || (T.opt.teams === 2 ? Math.max(2, Math.ceil(T.seats.length / 2)) : 2));
  T.join = (id, name, color) => {
    const old = T.seats.filter(x => x.id === id)[0];
    if (old) { old.on = true; if (!T.g) { if (name && !T.seats.some(x => x !== old && x.name === name)) old.name = name; } changed(); return T.seats.indexOf(old); }
    if (!T.g && T.seats.length >= MAX_J) { const g = T.seats.findIndex(x => !x.on && !x.bot); if (g >= 0) T.seats.splice(g, 1); } // un sitio vacío no bloquea a nadie
    if (T.g || T.seats.length >= MAX_J) return -1;
    let n = (name || 'Jugador').slice(0, 12), k = 2; const base = n; while (T.seats.some(x => x.name === n)) n = base.slice(0, 10) + ' ' + k++;
    if (color === undefined || T.seats.some(x => x.color === color)) color = freeColor();
    T.seats.push({ id, name: n, color, bot: false, on: true }); changed(); return T.seats.length - 1;
  };
  T.take = (i, id) => { const x = T.seats[i]; if (x && x.id === id) return T.join(id); if (!x || (x.on && !x.bot)) return -1; x.id = id; x.on = true; x.bot = false; if (T.g) T.g.players[i].bot = false; changed(); return i; };
  T.color = (i, c) => { if (T.g || !T.seats[i] || COLORES.indexOf(c) < 0 || T.seats.some((x, j) => j !== i && x.color === c)) return; T.seats[i].color = c; changed(); };
  T.cuenta = (i, c) => { if (T.seats[i]) T.seats[i].cuenta = c; }; // quién es en la app, para el ranking
  T.addBot = () => { if (T.g || T.seats.length >= MAX_J) return; const n = BOTS.filter(b => !T.seats.some(x => x.name === b))[0]; T.seats.push({ id: 'bot' + Math.random(), name: n, color: freeColor(), bot: true, on: true }); changed(); };
  T.drop = i => { if (T.g || !T.seats[i]) return; T.seats.splice(i, 1); changed(); };
  T.leave = id => { const x = T.seats.filter(y => y.id === id)[0]; if (!x) return; x.on = false; x.off = Date.now(); changed(); };
  T.start = () => { if (T.g || T.seats.length < 2) return; if (T.opt.teams && !per()) throw new Error('Los equipos tienen que ser iguales.'); T.g = newGame(T.seats.map(x => ({ id: x.id, name: x.name, color: x.color, bot: x.bot })), { size: T.opt.size, timer: T.opt.timer, teams: T.opt.teams, target: metas()[T.opt.len] }); changed(); };
  T.jug = null; let ult = 0; // la jugada de la partida: el ataque más vistoso, con cómo estaba todo antes y después. Solo vive en esta pantalla: si se recarga, se pierde y no se repite
  T.act = (i, a) => {
    if (!T.g) throw new Error('La partida no ha empezado.'); const foto = () => JSON.parse(JSON.stringify(view(T.g, -1))), ataca = ['attack', 'hunt', 'bet', 'abordar', 'shoot', 'loot', 'card'].indexOf(a.t) >= 0, antes = ataca ? foto() : null, n = T.g.fxn; act(T.g, i, a); lastAct = Date.now();
    if (ataca) try { const f = T.g.fx.filter(x => x.i > n && ['combat', 'shot', 'naval', 'loot', 'play'].indexOf(x.type) >= 0)[0], v = f && foto(), z = f ? vistoso(f, antes, v, ult) : 0; if (f && f.type === 'combat') ult = z; if (z > 0 && (!T.jug || z >= T.jug.z)) T.jug = { id: T.g.id, z, f: JSON.parse(JSON.stringify(f)), a: antes, v, r: T.g.round }; } catch (e) { console.warn('jugada', e.message); }
    changed();
  };
  T.again = () => { T.g = null; T.jug = null; turnKey = ''; queda = null; corre = false; T.seats = T.seats.filter(x => x.bot || x.on); try { localStorage.removeItem(KEY + o.kind); } catch (e) {} changed(); };
  T.view = i => { const v = view(T.g, i); v.clk = T.clk(); if (v.bet) v.bet = Object.assign({}, v.bet, { ms: betId === v.bet.id ? Math.max(0, APUESTA - Date.now() + betAt) : APUESTA }); v.players.forEach((p, j) => { p.on = T.seats[j].bot || T.seats[j].on; }); return v; };
  T.lobby = i => ({ ver: VER, code: T.code, me: i, opt: T.opt, per: per(), metas: metas(), size: T.opt.size || autoSize(Math.max(2, T.seats.length)), seats: T.seats.map(x => ({ name: x.name, color: x.color, bot: x.bot, on: x.on })) });
  // El anfitrión puede dejar que un bot termine el turno de alguien que no está
  T.skip = () => { if (T.g) T.force = T.g.cur + ':' + T.g.round + ':' + T.g.step; };
  // El reloj de turno: solo corre mientras la tele no está enseñando una escena ni se está apostando
  let queda = null, corre = false, visto = 0; T.clk = () => (queda === null ? null : { ms: Math.max(0, Math.round(queda - (corre ? Date.now() - visto : 0))), on: corre ? 1 : 0, de: T.opt.timer });
  T.prueba = ms => { if (queda !== null) { queda = ms; visto = Date.now(); if (o.reloj) o.reloj(); } }; // para probar el final de la cuenta atrás sin esperar un minuto
  const cuenta = (g, key, ocupada) => {
    const n = Date.now(), nuevo = key !== turnKey, a = queda === null, b = corre; if (corre && !nuevo) queda -= n - visto; visto = n; if (nuevo) { turnKey = key; queda = T.opt.timer && g.phase !== 'setup' && g.phase !== 'over' ? T.opt.timer * 1000 : null; }
    corre = queda !== null && !ocupada && g.phase !== 'over' && g.phase !== 'bet'; if (o.reloj && (nuevo ? !(a && queda === null) : b !== corre)) o.reloj();
  };
  // Las reacciones: una de las seis, y cada jugador una cada 4 segundos. No tocan la partida
  const dichas = {}; T.reac = (i, k) => { if (!T.g || !T.seats[i] || typeof k !== 'string' || REAC.indexOf(k) < 0 || Date.now() - (dichas[i] || 0) < CADA - 150) return false; dichas[i] = Date.now(); if (o.reac) o.reac(i, k); return true; }; // un pelín de margen, por si dos llegan más juntas de lo que salieron
  const auto = i => { const x = T.seats[i]; return x.bot || (!x.on && Date.now() - (x.off || 0) > 25000); };
  const tick = () => {
    if (!T.g) { const n = T.seats.length; T.seats = T.seats.filter(x => x.on || x.bot || Date.now() - (x.off || 0) < 40000); if (T.seats.length !== n) changed(); return; }
    const g = T.g, ocupada = !!g && o.busy(), key = g && g.cur + ':' + g.round + ':' + g.step; if (g) cuenta(g, key, ocupada); if (!g || g.phase === 'over' || ocupada) return;
    if (g.phase === 'bet') { // las apuestas: los bots eligen de uno en uno, y a quien no contesta a tiempo se le da por no apostado
      if (betId !== g.bet.id) { betId = g.bet.id; betAt = Date.now(); changed(); return; }
      const t = Date.now() - betAt, i = faltan(g).filter(q => t > APUESTA || (auto(q) && t > 500))[0]; if (i !== undefined) try { T.act(i, t > APUESTA ? { t: 'bet', no: 1 } : botBet(g, i) || { t: 'bet', no: 1 }); } catch (e) { console.warn('apuesta', e.message); } return;
    }
    const late = queda !== null && queda <= 0, forced = T.force === key || late;
    if (g.trade && g.trade.id !== tradeId) { tradeId = g.trade.id; tradeAt = Date.now(); }
    for (let i = 0; i < g.players.length; i++) {
      const must = auto(i) || (forced && (i === g.cur || g.phase === 'discard'));
      let a = null;
      if (g.trade && g.trade.p !== i && auto(i)) a = Date.now() - tradeAt > 700 ? botAnswer(g, i) : null;
      else if (must && Date.now() - lastAct > (o.pace || 1000)) {
        a = botAct(g, i);
        if (forced && !auto(i) && g.phase === 'main') a = g.trade ? { t: 'nodeal' } : { t: 'end' };
        if (!a && g.trade && g.trade.p === i && Date.now() - tradeAt > 12000) a = { t: 'nodeal' };
      }
      if (a) { try { T.act(i, a); } catch (e) { console.warn('bot', a, e.message); try { if (g.cur === i && g.phase === 'main') T.act(i, { t: 'end' }); } catch (x) {} } return; }
    }
  };
  T.iv = setInterval(tick, 250); T.stop = () => clearInterval(T.iv);
  return T;
}
