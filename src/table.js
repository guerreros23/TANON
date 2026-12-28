// La mesa: guarda la partida de verdad, valida jugadas y mueve a los bots.
import { newGame, act, view, autoSize, migrate, TARGETS, VER } from './engine.js';
import { botAct, botAnswer } from './bot.js';
const BOTS = ['Aldonza', 'Berengario', 'Cunegunda', 'Drogo', 'Elvira', 'Froilán'];
const KEY = 'vb-mesa';
export function saved(kind) { try { const o = JSON.parse(localStorage.getItem(KEY + kind)); if (!(o && o.g && o.g.phase !== 'over' && Date.now() - o.at < 3 * 864e5)) return null; migrate(o.g); return o; } catch (e) { return null; } }

export function makeTable(o) { // o: kind, code, change(), busy(), old, fija (código fijo de la mesa)
  const T = { code: o.code, seats: [], opt: { target: TARGETS[1], timer: 0, size: 0 }, g: null, kind: o.kind, dl: 0 };
  if (o.old) { T.code = o.fija || o.old.code; T.seats = o.old.seats; T.opt = o.old.opt; T.g = o.old.g; T.seats.forEach(x => { x.on = false; x.off = Date.now(); }); }
  let lastAct = Date.now(), tradeAt = 0, tradeId = 0, turnKey = '';
  const save = () => { try { localStorage.setItem(KEY + o.kind, JSON.stringify({ code: T.code, seats: T.seats, opt: T.opt, g: T.g, at: Date.now() })); } catch (e) {} };
  const changed = () => { if (T.g) save(); o.change(); };
  const freeColor = () => { for (let c = 0; c < 6; c++) if (!T.seats.some(x => x.color === c)) return c; return 0; };
  T.join = (id, name, color) => {
    const old = T.seats.filter(x => x.id === id)[0];
    if (old) { old.on = true; if (!T.g) { if (name && !T.seats.some(x => x !== old && x.name === name)) old.name = name; } changed(); return T.seats.indexOf(old); }
    if (!T.g && T.seats.length >= 6) { const g = T.seats.findIndex(x => !x.on && !x.bot); if (g >= 0) T.seats.splice(g, 1); } // un sitio vacío no bloquea a nadie
    if (T.g || T.seats.length >= 6) return -1;
    let n = (name || 'Jugador').slice(0, 12), k = 2; const base = n; while (T.seats.some(x => x.name === n)) n = base.slice(0, 10) + ' ' + k++;
    if (color === undefined || T.seats.some(x => x.color === color)) color = freeColor();
    T.seats.push({ id, name: n, color, bot: false, on: true }); changed(); return T.seats.length - 1;
  };
  T.take = (i, id) => { const x = T.seats[i]; if (x && x.id === id) return T.join(id); if (!x || (x.on && !x.bot)) return -1; x.id = id; x.on = true; x.bot = false; if (T.g) T.g.players[i].bot = false; changed(); return i; };
  T.color = (i, c) => { if (T.g || T.seats.some((x, j) => j !== i && x.color === c)) return; T.seats[i].color = c; changed(); };
  T.addBot = () => { if (T.g || T.seats.length >= 6) return; const n = BOTS.filter(b => !T.seats.some(x => x.name === b))[0]; T.seats.push({ id: 'bot' + Math.random(), name: n, color: freeColor(), bot: true, on: true }); changed(); };
  T.drop = i => { if (T.g || !T.seats[i]) return; T.seats.splice(i, 1); changed(); };
  T.leave = id => { const x = T.seats.filter(y => y.id === id)[0]; if (!x) return; x.on = false; x.off = Date.now(); changed(); };
  T.start = () => { if (T.g || T.seats.length < 2) return; T.g = newGame(T.seats.map(x => ({ id: x.id, name: x.name, color: x.color, bot: x.bot })), T.opt); changed(); };
  T.act = (i, a) => { if (!T.g) throw new Error('La partida no ha empezado.'); act(T.g, i, a); lastAct = Date.now(); changed(); };
  T.again = () => { T.g = null; T.seats = T.seats.filter(x => x.bot || x.on); try { localStorage.removeItem(KEY + o.kind); } catch (e) {} changed(); };
  T.view = i => { const v = view(T.g, i); v.left = T.dl ? Math.max(0, Math.round((T.dl - Date.now()) / 1000)) : null; v.players.forEach((p, j) => { p.on = T.seats[j].bot || T.seats[j].on; }); return v; };
  T.lobby = i => ({ ver: VER, code: T.code, me: i, opt: T.opt, size: T.opt.size || autoSize(Math.max(2, T.seats.length)), seats: T.seats.map(x => ({ name: x.name, color: x.color, bot: x.bot, on: x.on })) });
  // El anfitrión puede dejar que un bot termine el turno de alguien que no está
  T.skip = () => { if (T.g) T.force = T.g.cur + ':' + T.g.round + ':' + T.g.step; };
  const auto = i => { const x = T.seats[i]; return x.bot || (!x.on && Date.now() - (x.off || 0) > 25000); };
  const tick = () => {
    if (!T.g) { const n = T.seats.length; T.seats = T.seats.filter(x => x.on || x.bot || Date.now() - (x.off || 0) < 40000); if (T.seats.length !== n) changed(); return; }
    const g = T.g; if (!g || g.phase === 'over' || o.busy()) return;
    const key = g.cur + ':' + g.round + ':' + g.step;
    if (key !== turnKey) { turnKey = key; T.dl = T.opt.timer && g.phase !== 'setup' ? Date.now() + T.opt.timer * 1000 : 0; }
    const late = T.dl && Date.now() > T.dl, forced = T.force === key || late;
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
