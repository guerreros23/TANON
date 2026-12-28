import { VER, act, RES, RNAME, TERR, TNAME, COST, EDIF, CARDS, EVENTS, MISSIONS, MISSION_PTS, TRUCE_ROUNDS, REACH, HAND_LIMIT, DRAGON_HP, G, total, canPay, mine, troops, cap, rate, longest,
  legalVillages, legalRoads, legalForts, legalEdif, legalTroop, targets, canHunt, attackers, burnable, power, defence, winChance, points, dragonVictims, peace, autoSize, myPorts, portsLeft, PORT_MAX, TARGETS, guns, shootable, gunNeed, GUN_REACH, GUN_HIT, GUN_FULL } from './engine.js';
import { makeShow } from './show.js';
import { icon, die, pic, art, cssArt, preload, paintTerrain, pieces, marks, hexGlow, rise, vpos, hpos, world, mapBox, PCOL } from './map.js';
import { rules, cardHTML, CHAP, SLIDES, TIPS, shotLine } from './rules.js';
import { makeTable, saved } from './table.js';
import { openTable, joinTable, newCode } from './net.js';
import { botAct } from './bot.js';
import { play, buzz, wake, awake, snd } from './fx.js';
import qrcode from 'qrcode-generator';

const DEMO = !!window.VB_DEMO;
const app = document.getElementById('app');
const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const ls = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} } };
const $ = id => document.getElementById(id);
let uid = ls.get('vb-id'); if (!uid) { uid = Math.random().toString(36).slice(2) + Date.now().toString(36); ls.set('vb-id', uid); }
/* Enlaces directos: otra app, o un favorito de la tele, abre el juego ya colocado (ver integrar/LEEME.md)
   #jugar&mesa=ABCD&nombre=Ana&id=…   #tele&mesa=ABCD&web=https://…   #practicar   #reglas   #menu */
const GO = (() => {
  const p = location.hash.slice(1).split('&'), o = { go: p[0] }; if (DEMO || ['jugar', 'tele', 'practicar', 'reglas', 'menu'].indexOf(o.go) < 0) return null;
  p.slice(1).forEach(x => { const i = x.indexOf('='); try { if (i > 0) o[x.slice(0, i)] = decodeURIComponent(x.slice(i + 1)); } catch (e) {} });
  const n = (o.nombre || '').trim().replace(/\s+/g, ' '); o.nombre = n.length > 12 ? n.split(' ')[0].slice(0, 12) : n;
  o.mesa = /^[A-Za-z]{4}$/.test(o.mesa || '') ? o.mesa.toUpperCase() : ''; return o;
})();
const APP = !!GO && window.parent !== window, leave = () => { try { window.parent.postMessage({ tanon: 'salir' }, '*'); } catch (e) {} };
if (GO && /^[\w-]{12,50}$/.test(GO.id || '')) uid = 'a-' + GO.id;

const U = { scr: 'home', role: null, v: null, lob: null, sheet: null, pick: null, err: '', net: null, fast: ls.get('vb-rap') === '1', nb: 3, len: TARGETS[1], size: 0, bv: null, all: false };
let T = null, N = null, conns = [], lastFx = 0, queue = [], pop = null, popT = 0, rises = [], flash = null, slide = 0, cache = {}, prevHand = null, delta = {}, vb = null, boardKey = '', toastT = 0;
const me = () => U.v.me;
const P = () => U.v.players[me()];
const myTurn = () => U.v.cur === me() && U.v.phase !== 'over';
const col = i => PCOL[U.v.players[i].color];
const nm = i => (i === U.v.me ? 'Tú' : esc(U.v.players[i].name));
const sw = c => '<i class="sw" style="background:' + PCOL[c].c + '"></i>';

// La mesa vive en este mismo aparato: sin copia, las escenas verían el final antes de tiempo
const copy = o => JSON.parse(JSON.stringify(o));
/* ---------- escenas sobre el mapa (tele y partida contra bots) ---------- */
let running = false;
const staged = () => U.role === 'tv' || U.role === 'solo', busy = () => (staged() ? running || queue.length > 0 : !!pop || queue.length > 0), bv = () => (staged() && U.bv) || U.v;
const show = makeShow({
  lite: () => document.documentElement.classList.contains('lite'), unit: () => unit, speed: () => (U.role === 'tv' ? 1 : U.fast ? .4 : .8) * (queue.length > 7 ? .45 : 1), big: true, calm: !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches),
  cam: (p, min) => { if (!U.v || U.pick) return; if (U.role === 'tv') min *= 1.45; const xs = p.map(q => q.x), ys = p.map(q => q.y), x0 = Math.min.apply(null, xs) - 1.8, x1 = Math.max.apply(null, xs) + 1.8, y0 = Math.min.apply(null, ys) - 2.1, y1 = Math.max.apply(null, ys) + 1.7, B = mapBox(U.v), w = Math.max(x1 - x0, min), h = Math.max(y1 - y0, min * .62); vb = w > B[2] * .92 || h > B[3] * .92 ? null : [(x0 + x1 - w) / 2, (y0 + y1 - h) / 2, w, h]; U.far = !vb; layout(); },
  home: () => { vb = null; U.far = false; layout(); }, anchor: i => (U.role === 'solo' && i === 0 ? $('hand') : $((U.role === 'tv' ? 'pl' : 'rv') + i)), name: i => nm(i), col: i => col(i), colN: i => U.v.players[i].color, isMe: i => U.v.me >= 0 && i === U.v.me,
  pop: h => put('pop', h), popHTML: f => popHTML(f), glow: h => { const g = $('glw'); if (!g) return; const a = document.createElementNS(NS, 'g'); a.innerHTML = hexGlow(U.v, h); g.appendChild(a); later(a, 1800); },
  pulse: i => { if (i === undefined) return; const e = U.role === 'solo' && i === 0 ? $('hand') : $((U.role === 'tv' ? 'pl' : 'rv') + i); if (e && e.animate) e.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.045)' }, { transform: 'scale(1)' }], 240); },
  dragon: on => { const e = $('pcs'); if (e) e.classList.toggle('nodr', !on); },
});
async function runShow() {
  if (running) return; running = true; U.pre = vb; show.preload();
  while (queue.length && U.v) { const it = queue.shift(), old = U.bv || it.v; await show.run(it.f, old, it.v, () => { U.bv = it.v; paint(); }); if (!queue.length || queue[0].v !== it.v) U.bv = it.v; if (U.v) paint(); }
  running = false; U.bv = null; U.far = false; vb = U.role === 'tv' ? null : U.pick ? vb : null; if (U.v) paint();
}

// Si la tele va justa de potencia, se apagan solos los adornos (niebla, oleaje, sombras y parte de las chispas)
let gauge = 0;
function watch() {
  const H = document.documentElement; if (gauge || H.classList.contains('lite')) return; gauge = 1; let a = 0, bad = 0, f = [];
  const tick = t => { if (a && t - a < 1000) f.push(t - a); a = t; if (f.length >= 45) { f.sort((x, y) => x - y); bad = f[22] > 38 ? bad + 1 : 0; f = []; if (bad > 2) { H.classList.add('lite'); return; } } if (U.role === 'tv' && U.scr === 'play') requestAnimationFrame(tick); else gauge = 0; };
  requestAnimationFrame(tick);
}

/* ---------- enviar jugadas ---------- */
function send(a) {
  if (U.role === 'solo') { try { T.act(0, a); return true; } catch (e) { toast(e.message); return false; } }
  if (!N || !N.send({ t: 'a', a })) toast('Sin conexión con la tele. Reconectando…'); return true;
}
function toast(m) { play('bad'); const t = $('toast'); if (!t) return; t.innerHTML = '<span role="status">' + esc(m) + '</span>'; clearTimeout(toastT); toastT = setTimeout(() => { t.innerHTML = ''; }, 2600); }

/* ---------- portada ---------- */
const LENS = TARGETS.map((n, i) => [n, n + ', ' + ['corta', 'normal', 'larga'][i]]);
const seg = (k, val, o) => '<div class="seg" role="group">' + o.map(x => '<button data-a="' + k + ':' + x[0] + '" class="' + (String(val) === String(x[0]) ? 'on' : '') + '" aria-pressed="' + (String(val) === String(x[0])) + '">' + x[1] + '</button>').join('') + '</div>';
const mist = n => Array.from({ length: n }, (_, i) => '<img class="mist m' + i + '" src="' + art('nube') + '" alt="">').join('');
const logo = t => '<h1 class="logo"><span>' + (t || 'TANON') + '</span></h1>';
const scene = () => '<div class="hero" style="background-image:url(' + art(window.innerWidth > window.innerHeight ? 'hero_h' : 'hero_v') + ')"></div><div class="mists">' + mist(4) + '</div>';
function home() {
  const so = saved('solo'), tv = !DEMO && saved('tv'), code = GO ? GO.mesa : (location.hash.match(/^#([A-Za-z]{4})$/) || [])[1], wide = window.innerWidth > 900, H = U.home || (code && !GO ? 'join' : 'main');
  const bt = (a, t, c, id) => '<button class="btn wide ' + (c || '') + '" data-a="' + a + '"' + (id ? ' id="' + id + '"' : '') + '>' + t + '</button>', back = '<button class="lnk" data-a="' + (APP && GO.go !== 'menu' ? 'leave' : 'hm:main') + '">Volver</button>';
  let h = '';
  if (H === 'main') {
    if (DEMO) h += (so ? bt('soloold', 'Seguir mi partida, ronda ' + so.g.round, 'go') : '') + bt('hm:solo', so ? 'Partida nueva' : 'Jugar', so ? '' : 'go');
    else h += (tv ? bt('tvold', 'Seguir la mesa ' + esc(tv.code)) : '') + (wide ? bt('tvnew', 'Abrir mesa en esta pantalla', 'go', 'tvb') + bt('hm:join', 'Entrar con un código') : bt('hm:join', 'Entrar en una mesa', 'go') + bt('tvnew', 'Abrir mesa en esta pantalla')) + bt('hm:solo', 'Practicar contra bots');
    h += bt('help', icon('rollo') + 'Cómo se juega') + (APP ? '<button class="lnk" data-a="leave">Volver a la app</button>' : '');
  }
  if (H === 'tele') h = '<p class="say">Hay una partida a medias' + (tv ? ', en la ronda ' + Math.max(1, tv.g.round) : '') + '.</p>' + bt('tvold', 'Seguir la partida', 'go', 'tvb') + bt('tvnew', 'Mesa nueva') + back;
  if (H === 'park') h = U.park.k === 'cede' ? '<p class="say">La mesa se ha abierto en otra pantalla.</p>' + bt('tvforce', 'Traerla otra vez aquí', 'go', 'tvb') + back
    : '<p class="say">Ya hay una mesa abierta en otra pantalla' + (U.park.r ? ', con la partida en marcha' : '') + '.</p>' + bt('enter', 'Entrar a jugar', 'go', 'tvb') + bt('tvforce', 'Cerrar aquella y abrir aquí') + back;
  if (H === 'join') h = '<form id="fj"><label for="nom">Tu nombre</label><input type="text" id="nom" maxlength="12" autocomplete="off" value="' + esc(ls.get('vb-nom') || '') + '"><label for="cod">Código de la tele</label><input type="text" id="cod" class="cd" maxlength="4" autocomplete="off" autocapitalize="characters" value="' + esc((code || '').toUpperCase()) + '"><div class="err" role="alert">' + esc(U.err) + '</div><button class="btn go wide">Entrar</button></form>' + back;
  if (H === 'solo') h = '<label>Rivales</label>' + seg('nb', U.nb, [[1, 1], [2, 2], [3, 3], [4, 4], [5, 5]]) + '<label>Puntos para ganar</label>' + seg('len', U.len, LENS) + '<label>Casillas de la isla</label>' + seg('sz', U.size || autoSize(U.nb + 1), [[2, '19, pequeña'], [3, '37, mediana'], [4, '61, grande']]) + (so ? '<p class="dim">Tienes una partida a medias. Si empiezas otra, se borra.</p>' : '') + bt('solonew', 'Empezar', 'go') + (so ? bt('soloold', 'Seguir la de antes') : '') + back;
  app.innerHTML = '<div class="home">' + scene() + '<main>' + logo() + '<div class="menu">' + h + '</div></main></div><div id="veil"></div>'; if (H !== 'join') { const e = U.err; U.err = ''; if (e) toast(e); }
  if (U.sheet) $('veil').innerHTML = wrap(sheetHTML(U.sheet));
  const f = $('fj'); if (f) f.onsubmit = e => { e.preventDefault(); wake(); join(); };
  const b = $('tvb'); if (b) b.focus();
}

/* ---------- arrancar cada modo ---------- */
function resetPlay() { lastFx = 0; queue = []; pop = null; rises = []; flash = null; if (running) show.clear(); running = false; U.bv = null; U.far = false; U.all = false; cache = {}; prevHand = null; delta = {}; vb = null; boardKey = ''; U.sheet = null; U.pick = null; }
function solo(old) {
  resetPlay(); U.role = 'solo'; if (T) T.stop();
  T = makeTable({ kind: 'solo', old, pace: U.fast ? 350 : 950, busy, change: () => { if (T && T.g) take(copy(T.view(0))); } });
  if (old) { T.seats[0].on = true; lastFx = T.g.fxn; } else {
    T.opt.target = U.len; T.opt.size = U.size; T.join('yo', ls.get('vb-nom') || 'Tú', 0); for (let i = 0; i < U.nb; i++) T.addBot(); T.start();
  }
  U.scr = 'play'; take(copy(T.view(0)));
}
// Otra pantalla se queda con la mesa: esta se aparta sin tocar la partida guardada
function park(k, m, old) { quit(); U.home = 'park'; U.park = { k, r: m && m.r, old }; home(); }
function table(old, force) {
  resetPlay(); U.role = 'tv'; document.documentElement.classList.add('tv'); window.VB_AWAKE = true; awake();
  if (T) T.stop(); conns = [];
  T = makeTable({ kind: 'tv', code: (GO && GO.mesa) || newCode(), fija: GO && GO.mesa, old, pace: 1000, busy, change: () => { sync(); } });
  if (old) lastFx = T.g.fxn;
  const seatOf = c => T.seats.findIndex(x => x.id === c.uid);
  N = openTable(T.code, {
    force, info: () => ({ n: T ? T.seats.filter(x => !x.bot && x.on).length : 0, r: T && T.g && T.g.phase !== 'over' ? Math.max(1, T.g.round) : 0 }), rival: m => park('rival', m, !!old), cede: () => park('cede', null, true),
    status: k => { U.net = k; paint(); }, gone: c => { conns = conns.filter(x => x !== c); if (T && c.uid && !conns.some(x => x.uid === c.uid)) T.leave(c.uid); },
    msg: (c, m) => {
      if (!T) return;
      if (m.t === 'hi') {
        if (m.ver !== VER) return N.send(c, m.ver ? { t: 'l', l: T.lobby(-1) } : { t: 'out' }); // ese móvil lleva otra versión del juego
        c.uid = String(m.id).slice(0, 60); if (conns.indexOf(c) < 0) conns.push(c);
        let i = typeof m.take === 'number' && T.g ? T.take(m.take, c.uid) : T.join(c.uid, String(m.name || '').trim().slice(0, 12));
        if (i < 0) N.send(c, { t: 'full', started: !!T.g, free: T.g ? T.seats.map((x, j) => ({ i: j, name: x.name, ok: x.bot || !x.on })).filter(x => x.ok) : [] });
        else sync(); return;
      }
      const i = seatOf(c); if (i < 0) return; const boss = i === T.seats.findIndex(x => !x.bot);
      try {
        if (m.t === 'a' && m.a) T.act(i, m.a);
        if (m.t === 'color') T.color(i, m.c | 0);
        if (boss) { if (m.t === 'start') T.start(); if (m.t === 'bot') T.addBot(); if (m.t === 'drop' && m.i !== i) { const x = T.seats[m.i]; T.drop(m.i); conns.filter(y => x && y.uid === x.id).forEach(y => N.send(y, { t: 'out' })); } if (m.t === 'opt') { if (TARGETS.indexOf(m.target) >= 0) T.opt.target = m.target; if ([0, 60, 90].indexOf(m.timer) >= 0) T.opt.timer = m.timer; if ([2, 3, 4].indexOf(m.size) >= 0) T.opt.size = m.size; sync(); } if (m.t === 'skip') T.skip(); if (m.t === 'again') { resetPlay(); T.again(); } }
      } catch (e) { N.send(c, { t: 'e', m: e.message }); }
    },
  });
  sync();
}
function sync() { // la tele reparte a cada móvil lo que puede ver
  if (!T) return;
  conns.forEach(c => { const i = T.seats.findIndex(x => x.id === c.uid); if (i >= 0 && N) N.send(c, T.g ? { t: 's', v: T.view(i), l: T.lobby(i) } : { t: 'l', l: T.lobby(i) }); });
  U.lob = T.lobby(-1); if (T.g) { U.scr = 'play'; take(copy(T.view(-1))); } else { U.scr = 'lobby'; U.v = null; paint(); }
}
function join(takeSeat, direct) {
  const name = direct ? GO.nombre : $('nom') ? $('nom').value.trim() : U.name || ls.get('vb-nom'), code = direct ? GO.mesa : $('cod') ? $('cod').value.trim().toUpperCase() : U.code;
  U.home = 'join'; if (!name) { U.err = 'Pon tu nombre.'; ls.set('vb-nom', ''); return home(); } U.name = name; ls.set('vb-nom', name);
  if (!/^[A-Z]{4}$/.test(code)) { U.err = 'El código son las 4 letras que salen en la tele.'; return home(); }
  resetPlay(); U.role = 'pad'; U.code = code; U.err = ''; U.lob = null; U.v = null; U.full = null; U.viejo = false; U.scr = 'wait'; U.net = 'wait'; if (!GO) history.replaceState(null, '', '#' + code);
  if (N) N.close(); let first = true;
  N = joinTable(code, () => ({ t: 'hi', ver: VER, id: uid, name, take: takeSeat }), {
    status: k => { U.net = k; paint(); },
    msg: m => {
      if (!window.VB_AWAKE) { window.VB_AWAKE = true; awake(); }
      if ((m.t === 'l' || m.t === 's') && (m.l || {}).ver !== VER) { U.v = null; U.lob = null; U.scr = 'wait'; U.viejo = true; return paint(); }
      if (m.t === 'l' || m.t === 's') U.viejo = false;
      if (m.t === 'l') { if (U.v) resetPlay(); U.lob = m.l; U.v = null; U.scr = 'lobby'; paint(); }
      if (m.t === 's') { U.lob = m.l; U.scr = 'play'; U.full = null; if (first) { lastFx = m.v.fxn; first = false; } take(m.v); }
      if (m.t === 'e') toast(m.m);
      if (m.t === 'full') { U.full = m; U.scr = 'wait'; paint(); }
      if (m.t === 'out') { quit(); U.home = 'join'; U.err = 'Te han sacado de la mesa.'; home(); }
    },
  });
  paint();
}
function quit() { if (T) { T.stop(); T = null; } if (N) { N.close(); N = null; } conns = []; document.documentElement.classList.remove('tv'); window.VB_AWAKE = false; resetPlay(); U.scr = 'home'; U.role = null; U.v = null; U.lob = null; U.net = null; U.home = null; if (location.hash && !GO) history.replaceState(null, '', location.href.split('#')[0]); home(); }

/* ---------- llega un estado nuevo ---------- */
const ctx = () => { const v = U.v; return [v.cur, v.phase, v.round, v.step, v.sub, v.freeRoads].join('|'); };
function take(v) {
  const old = U.v; U.v = v;
  if (U.pick && U.pick.ctx !== ctx()) { U.pick = null; vb = null; }
  if (U.sheet && !U.sheet.keep && old && old.cur === old.me && (old.cur !== v.cur || old.phase !== v.phase)) U.sheet = null;
  if (v.me >= 0) {
    const h = v.players[v.me].hand; delta = {}; if (prevHand) RES.forEach(r => { if (h[r] > prevHand[r]) delta[r] = h[r] - prevHand[r]; }); prevHand = Object.assign({}, h);
    const was = old && old.cur === old.me && old.phase !== 'over', is = v.cur === v.me && v.phase !== 'over';
    if (is && !was) { buzz([60, 50, 60]); play('turn'); }
    if (v.phase === 'discard' && v.need[v.me] && !(old && old.phase === 'discard')) { buzz(150); U.dis = {}; }
    if (v.trade && v.trade.p !== v.me && (!old || !old.trade || old.trade.id !== v.trade.id)) buzz(40);
  }
  const D = { dice: 1500, event: 4200, combat: 3300, shot: 5600, mission: 2600, title: 2400, dragon: 1700, play: 2100, loot: 1700, win: 2600, deal: 1200 };
  if (staged()) {
    if (!U.bv && old && old.players.length === v.players.length && old.phase !== 'over') U.bv = old;
    v.fx.forEach(f => { if (f.i <= lastFx) return; lastFx = f.i; if (show.has(f.type) && !(f.type === 'turn' && U.role === 'solo' && f.p !== v.me)) queue.push({ f, v }); });
    if (queue.length > 14) queue = queue.filter(q => ['bank', 'card', 'move', 'turn', 'dice'].indexOf(q.f.type) < 0);
    if (!queue.length && !running) U.bv = null; paint(); runShow(); return;
  }
  v.fx.forEach(f => {
    if (f.i <= lastFx) return; lastFx = f.i;
    if (f.type === 'gain') { f.hit.forEach(h => { const own = G(v).hexes[h].v.some(x => v.B[x]); rises.push({ h, r: own ? TERR[v.hexes[h].t] : null }); }); }
    if (f.type === 'build') { play('build'); if (f.v !== undefined) { flash = f.v; } }
    if (f.type === 'deal') play('coin');
    if (f.type === 'start' && f.p === v.me) G(v).verts[f.v].h.forEach(h => { if (TERR[v.hexes[h].t]) rises.push({ h, r: TERR[v.hexes[h].t] }); });
    let show = D[f.type] && f.type !== 'deal';
    if (U.role === 'pad') show = ((f.type === 'combat' || f.type === 'shot') && (f.p === v.me || f.def === v.me)) || (f.type === 'mission' && f.p === v.me) || (f.type === 'event');
    if (f.type === 'dice' && U.role === 'solo' && U.fast && f.p !== v.me) show = false;
    if (show) queue.push(Object.assign({ ms: D[f.type] * (U.role === 'solo' && U.fast ? .55 : 1) }, f));
  });
  if (queue.length > 4) queue = queue.filter(f => ['dice', 'dragon', 'play', 'loot'].indexOf(f.type) < 0);
  paint(); pump();
}
function pump() {
  if (pop || !queue.length) return; pop = queue.shift(); const p = pop;
  play({ dice: 'dice', event: 'event', combat: 'combat', shot: 'boom', mission: 'coin', title: 'coin', dragon: 'dragon', win: 'win', play: 'event', loot: 'bad' }[p.type]);
  if ((p.type === 'combat' || p.type === 'shot') && U.v.me >= 0 && (p.p === U.v.me || p.def === U.v.me)) buzz([80, 40, 80]);
  clearTimeout(popT); popT = setTimeout(nextPop, p.ms); put('pop', popHTML(p));
}
function nextPop() { clearTimeout(popT); pop = null; if (queue.length) pump(); else { put('pop', ''); paint(); } }
function popHTML(p) {
  const v = U.v, who = i => sw(v.players[i].color) + nm(i), sol = (i, c) => pic('i_sold' + v.players[i].color, 'sol ' + (c || '')); let h = '', c = '';
  if (p.type === 'dice') { const t = p.d[0] + p.d[1]; c = 'dc'; h = '<div class="dice">' + die(p.d[0], 1) + die(p.d[1], 1) + '</div><div class="sum' + (t === 7 ? ' red' : '') + '"><small>' + who(p.p) + '</small><b>' + t + '</b>' + (t === 7 ? '<em>¡Despierta el dragón!</em>' : '') + '</div>'; }
  if (p.type === 'event') { const g = v.me >= 0 && p.gains[v.me]; c = 'evp'; h = pic('e_' + p.k, 'ban') + '<div><small>Ronda ' + v.round + '</small><h2>' + EVENTS[p.k].n + '</h2><p>' + EVENTS[p.k].d + '</p>' + (g ? '<p class="got">Recibes ' + RES.filter(r => g[r]).map(r => g[r] + icon(r)).join(' ') + '</p>' : '') + '</div>'; }
  if (p.type === 'combat') {
    const A = p.a + p.da, D = p.d + p.dd; c = 'war';
    h = '<h2>' + (p.hunt ? 'Caza del dragón' : '¡Asalto!') + '</h2><div class="cb"><div class="' + (p.win ? 'win' : 'lose') + '">' + sol(p.p) + '<small>' + who(p.p) + '</small><span>' + p.a + ' + ' + die(p.da, 1) + '</span><b>' + A + '</b></div><strong>contra</strong><div class="' + (p.win ? 'lose' : 'win') + '">' + (p.hunt ? pic('dragon', 'sol') : sol(p.def, 'flip')) + '<small>' + (p.hunt ? 'Dragón' : who(p.def)) + '</small><span>' + (p.hunt ? 'Fuerza' : p.d + ' + ' + die(p.dd, 1)) + '</span><b>' + D + '</b></div></div><p class="res">' + (p.win ? (p.hunt ? '¡Dragón vencido! +1 punto' : 'Gana el ataque') : (p.hunt ? 'El dragón aguanta' : A === D ? 'Empate: aguanta la defensa' : 'Aguanta la defensa')) + '</p>' + (p.rob ? '<p class="rob">' + pic('i_saco') + (v.me === (p.win ? p.def : p.p) ? 'Te quitan 1 recurso' : v.me === (p.win ? p.p : p.def) ? 'Le quitas 1 recurso' : '1 recurso para ' + nm(p.win ? p.p : p.def)) + '</p>' : '');
  }
  if (p.type === 'shot') {
    const mio = v.me === p.p, a = v.me === p.def, l = shotLine(p, a); c = 'war gun';
    h = '<h2>¡Cañonazo!</h2><div class="cb"><div class="' + (p.hit ? 'win' : 'lose') + '">' + pic('i_canon', 'sol') + '<small>' + who(p.p) + '</small></div><div class="dd">' + die(p.die, 1) + '</div><div class="' + (p.hit ? 'lose' : 'win') + '">' + sol(p.def, 'flip') + '<small>' + who(p.def) + '</small></div></div><p class="res">' + (p.hit ? (p.full ? '¡De lleno! ' : '¡Impacto! ') + (l || (p.rob ? '' : 'Pero no había nada que llevarse.')) : p.wall && p.die >= GUN_HIT ? 'La muralla aguanta' : 'Ha fallado') + '</p>' + (p.rob ? '<p class="rob">' + pic('i_saco') + (a ? 'Te quitan 1 recurso' : mio ? 'Le quitas 1 recurso' : '1 recurso para ' + nm(p.p)) + '</p>' : '');
  }
  if (p.type === 'mission') { c = 'par'; h = icon('rollo', 'big med') + '<h2>' + MISSIONS[p.k].n + '</h2><p>' + who(p.p) + ' cumple' + (p.p === v.me ? 's' : '') + ' una misión secreta: +' + MISSION_PTS + ' puntos</p>'; }
  if (p.type === 'title') { c = 'par'; h = icon(p.k === 'Gran calzada' ? 'camino' : 'espadas', 'big') + '<h2>' + p.k + '</h2><p>' + who(p.p) + ': +2 puntos</p>'; }
  if (p.type === 'dragon') { c = 'par'; h = pic('dragon', 'big') + '<p>' + who(p.p) + (p.victim !== null && p.victim !== undefined ? (p.p === v.me ? ' robas a ' : ' roba a ') + who(p.victim) : (p.p === v.me ? ' mueves el dragón' : ' mueve el dragón')) + '</p>'; }
  if (p.type === 'play') { c = 'crd'; h = '<p class="tag">' + who(p.p) + ' juega' + (p.p === v.me ? 's' : '') + '</p>' + cardHTML(p.k); }
  if (p.type === 'loot') { c = 'par'; h = icon({ conquistar: 'aldea', saquear: 'trato', arrasar: 'muralla' }[p.k], 'big') + '<h2>' + { conquistar: '¡Aldea conquistada!', saquear: 'Saqueo', arrasar: 'Edificio arrasado' }[p.k] + '</h2><p>' + who(p.p) + ' contra ' + who(p.d) + '</p>'; }
  if (p.type === 'win') { c = 'par'; h = pic('i_coronaxl', 'big') + '<h2>' + nm(p.p) + (p.p === v.me ? ' ganas la corona' : ' gana la corona') + '</h2>'; }
  return '<div class="pp ' + c + '">' + h + '</div>';
}

/* ---------- elegir en el mapa ---------- */
function choose(o) { U.sheet = null; U.pick = Object.assign({ ctx: ctx(), sel: null }, o); fit(o); paint(); }
function autoPick() {
  const v = U.v; if (U.pick || v.me < 0 || !myTurn() || (staged() && busy())) return;
  if (v.phase === 'setup' && v.sub === 'aldea') U.pick = { ctx: ctx(), force: 1, ask: mine(v, me()).length ? 'Funda tu segunda aldea' : 'Funda tu capital. Nadie podrá conquistarla', verts: legalVillages(v, me()), ok: 'Fundar aquí', on: k => send({ t: 'place', v: +k.slice(1) }) };
  if (v.phase === 'setup' && v.sub === 'camino') { U.pick = { ctx: ctx(), force: 1, ask: 'Elige hacia dónde sale tu camino', edges: legalRoads(v, me()), ok: 'Abrir camino', on: k => send({ t: 'place', e: +k.slice(1) }) }; fit(U.pick); }
  if (v.phase === 'dragon') { vb = null; U.pick = dragonPick((hex, victim) => send({ t: 'dragon', hex, victim }), 1); }
  if (v.phase === 'main' && v.freeRoads) U.pick = { ctx: ctx(), force: 1, ask: 'Camino gratis (' + v.freeRoads + ')', edges: legalRoads(v, me()), ok: 'Abrir camino', on: k => send({ t: 'build', k: 'camino', at: +k.slice(1) }) };
}
function dragonPick(go, force) {
  const v = U.v;
  return { ctx: ctx(), sel: null, force, ask: 'Manda el dragón a una casilla', hexes: v.hexes.map((_, i) => i).filter(i => i !== v.dragon && v.hexes[i].t !== 'guarida'), ok: 'Mandar aquí', on: k => {
    const hex = +k.slice(1), vs = dragonVictims(v, me(), hex); if (vs.length < 2) go(hex, vs[0]); else { U.sheet = { k: 'who', t: '¿A quién robas?', list: vs, go: i => go(hex, i) }; paint(); }
  } };
}
function fit(o) { // acerca el mapa a las opciones
  const v = U.v, g = G(v), B = mapBox(v), p = []; (o.verts || []).forEach(i => p.push(vpos(v, i))); (o.edges || []).forEach(i => p.push(vpos(v, g.edges[i].a), vpos(v, g.edges[i].b))); (o.hexes || []).forEach(i => p.push(hpos(v, i)));
  if (!p.length || U.role === 'tv') return; const xs = p.map(q => q.x), ys = p.map(q => q.y), x0 = Math.min.apply(null, xs) - 1.4, x1 = Math.max.apply(null, xs) + 1.4, y0 = Math.min.apply(null, ys) - 1.9, y1 = Math.max.apply(null, ys) + 1.4;
  const w = Math.max(x1 - x0, 5), h = Math.max(y1 - y0, 5); if (w > B[2] * .85 && h > B[3] * .85) { vb = null; return; } vb = [(x0 + x1 - w) / 2, (y0 + y1 - h) / 2, w, h];
}

/* ---------- pintar ---------- */
function put(id, h) { const e = $(id); if (e && cache[id] !== h) { cache[id] = h; e.innerHTML = h; } }
function paint() {
  if (U.scr === 'home') return;
  if (U.role === 'tv') return U.v ? paintTV() : lobbyTV();
  if (!U.v) return U.scr === 'lobby' ? lobbyPad() : waiting();
  if (U.v.phase === 'over' && !busy() && !queue.length) return finish();
  if (!$('pcs')) {
    cache = {}; boardKey = '';
    app.innerHTML = '<div class="pad ' + (U.role === 'solo' ? 'solo' : '') + '"><div class="top" id="top"></div><div class="riv" id="riv"></div>' + MAP + '<button class="zoom" data-a="fit" aria-label="Ver todo el mapa">' + icon('mapa') + '</button><div id="ask"></div><div id="tip"></div></div><div class="bot"><div class="hand" id="hand"></div><div id="act"></div></div><div id="veil"></div><div id="pop" class="pop"></div><div class="toast" id="toast"></div><div id="nt"></div>' + OVER + '</div>';
    mapGestures($('map'));
  }
  autoPick(); const v = U.v, p = P(), ev = v.event && EVENTS[v.event], pt = points(v, me(), true).total;
  put('top', '<span class="me"><i class="shd" style="background:' + col(me()).c + '"></i>' + esc(p.name) + '</span><button class="pt" data-a="mine" aria-label="Mis puntos y misiones">' + icon('punto') + '<b>' + pt + '</b>/' + v.target + '</button>' + (ev ? '<button class="ev" data-a="event" aria-label="Evento: ' + ev.n + '" style="background-image:url(' + art('e_' + v.event) + ')"><span>' + ev.n + '</span></button>' : '') + '<button data-a="menu" aria-label="Menú">' + icon('menu') + '</button>');
  put('riv', v.order.filter(i => i !== me()).map(i => { const q = v.players[i]; return '<button id="rv' + i + '" data-a="rival:' + i + '" class="' + (v.cur === i ? 'cur ' : '') + (q.on ? '' : 'off') + '" style="--c:' + PCOL[q.color].c + '"><b>' + esc(q.name) + '</b><span>' + icon('punto') + '<strong>' + q.pts + '</strong>' + icon('madera') + (q.nHand > HAND_LIMIT ? '<em>' + q.nHand + '</em>' : q.nHand) + icon('tropa') + q.troops + '</span></button>'; }).join(''));
  board();
  const pk = staged() && busy() ? null : U.pick; put('ask', pk ? '<div class="ask"><span>' + pk.ask + '</span>' + (pk.force ? '' : '<button data-a="nopick" aria-label="Cancelar">' + icon('x') + '</button>') + '</div>' : '');
  put('hand', RES.map(r => '<div class="' + (p.hand[r] ? '' : 'z') + '" aria-label="' + RNAME[r] + ': ' + p.hand[r] + '">' + (delta[r] ? '<em data-n="' + v.fxn + '">+' + delta[r] + '</em>' : '') + icon(r) + '<b>' + p.hand[r] + '</b></div>').join('') + (v.phase !== 'over' && total(p.hand) > HAND_LIMIT ? '<p>Llevas ' + total(p.hand) + ' recursos. Si sale un 7, pierdes ' + Math.floor(total(p.hand) / 2) + '.</p>' : ''));
  put('act', actions());
  const s = autoSheet() || U.sheet; put('tip', s || busy() ? '' : tipHTML()); layout(); put('veil', s ? wrap(sheetHTML(s), s.lock) : '');
  put('nt', U.role === 'pad' && U.net !== 'ok' ? '<div class="net">Reconectando con la tele…</div>' : '');
}
const MAP = '<div class="map" id="map"><div class="sea" id="sea"><div></div></div><div class="world" id="world"><canvas id="ter"></canvas><svg class="board" id="board"><g id="pcs"></g><g id="glw"></g><g id="mrk"></g><g id="top3"></g></svg><div id="actors"></div></div><div class="sky" id="sky"></div><div class="mists">' + mist(3) + '</div><div id="hud"></div>';
const OVER = '<div id="fly"></div><canvas id="fxc"></canvas>';
// En el móvil se ve de cerca tu zona; el botón del mapa enseña la isla entera
function base() {
  const B = mapBox(U.v), m = $('map'); if (U.role === 'tv' || U.all || U.far || U.v.me < 0 || !m || m.clientWidth > 700) return B; const v = bv(), g = G(v), p = mine(v, v.me).map(x => vpos(v, x)); if (v.phase === 'setup' || !p.length) return B;
  Object.keys(v.E).forEach(e => { if (v.E[e] === v.me) p.push(vpos(v, g.edges[e].a), vpos(v, g.edges[e].b)); }); const xs = p.map(q => q.x), ys = p.map(q => q.y), x0 = Math.min.apply(null, xs) - 2, x1 = Math.max.apply(null, xs) + 2, y0 = Math.min.apply(null, ys) - 2.2, y1 = Math.max.apply(null, ys) + 1.8, w = Math.max(6.4, x1 - x0), h = Math.max(6, y1 - y0);
  return w > B[2] * .86 ? B : [(x0 + x1 - w) / 2, (y0 + y1 - h) / 2, w, h];
}
let unit = 0, moving = false;
function layout() { // coloca el mundo según el encuadre
  const m = $('map'), w = $('world'); if (!m || !U.v || !w) return; const W = world(U.v), r = m.getBoundingClientRect(); if (!r.width) return;
  const ak = $('ask'), tp = $('tip'), a0 = U.role === 'tv' ? (vb ? 0 : r.height * .055) : ak && ak.firstChild ? 58 : 0, t0 = tp && tp.firstChild ? tp.firstChild.offsetHeight + 8 : 0, rh = Math.max(180, r.height - a0 - t0);
  const B = mapBox(U.v), u = Math.min(r.width / B[2], r.height / B[3]);
  if (Math.abs(u - unit) > .01 || w.dataset.k !== boardKey) { unit = u; w.dataset.k = boardKey; w.style.width = (W[0] * u) + 'px'; w.style.height = (W[1] * u) + 'px'; $('board').setAttribute('viewBox', [-W[0] / 2, -W[1] / 2, W[0], W[1]].map(n => n.toFixed(3)).join(' ')); }
  const b = vb || base(), s = Math.min(r.width / b[2], rh / b[3]) / u, cx = b[0] + b[2] / 2, cy = b[1] + b[3] / 2;
  w.classList.toggle('mv', moving); w.style.transform = 'translate(' + (r.width / 2 - (cx + W[0] / 2) * u * s).toFixed(1) + 'px,' + (a0 + rh / 2 - (cy + W[1] / 2) * u * s).toFixed(1) + 'px) scale(' + s.toFixed(4) + ')';
  $('sea').style.transform = 'translate(' + (-cx * u * s * .6 % 380).toFixed(1) + 'px,' + (-cy * u * s * .6 % 380).toFixed(1) + 'px)';
}
window.addEventListener('resize', () => { if (U.scr === 'home') { if (!document.querySelector('input:focus')) home(); } else { unit = 0; layout(); } });
const NS = 'http://www.w3.org/2000/svg';
function sync3(g, list) { // cambia solo las piezas que han cambiado
  const old = {}; for (let n = g.firstChild; n; n = n.nextSibling) old[n.dataset.k] = n; const first = !g.firstChild; let at = g.firstChild;
  list.forEach(p => {
    let n = old[p.k]; if (n) delete old[p.k]; else { n = document.createElementNS(NS, 'g'); n.dataset.k = p.k; n.setAttribute('class', (p.c || '') + (first ? '' : ' born')); if (p.d) { const a = p.d.match(/"(\d+)"/)[1]; n.setAttribute('data-s', a); } }
    if (n.vbH !== p.h) { n.vbH = p.h; n.innerHTML = p.h; } if (p.st) n.setAttribute('style', p.st);
    if (n !== at) g.insertBefore(n, at); else at = at.nextSibling;
  });
  Object.keys(old).forEach(k => old[k].remove());
}
function later(el, ms) { setTimeout(() => el.remove(), ms); }
function board() {
  const v = U.v, key = v.R + v.hexes.map(h => h.t[0] + h.n).join('');
  if (key !== boardKey) { boardKey = key; const cv = $('ter'); paintTerrain(cv, v); unit = 0; $('pcs').innerHTML = ''; }
  const D = bv(); sync3($('pcs'), pieces(D, D.event && EVENTS[D.event].no));
  const pk = staged() && busy() ? null : U.pick; put('mrk', pk ? marks(v, pk) : '');
  if (rises.length) { const g = $('glw'), t = $('top3'); rises.forEach((r, k) => { const a = document.createElementNS(NS, 'g'); a.innerHTML = hexGlow(v, r.h); g.appendChild(a); later(a, 1800); if (r.r) { const b = document.createElementNS(NS, 'g'); b.innerHTML = rise(v, r.h, r.r, k); t.appendChild(b); later(b, 2600); } }); rises = []; }
  if (flash !== null) { const p = vpos(v, flash), a = document.createElementNS(NS, 'g'); a.innerHTML = '<ellipse class="flash" cx="' + p.x.toFixed(3) + '" cy="' + p.y.toFixed(3) + '" rx=".7" ry=".58"/>'; $('glw').appendChild(a); later(a, 1700); flash = null; }
  const sk = $('sky'), c = 'sky ' + (D.event ? 'ev-' + D.event : ''); if (sk.className !== c) sk.className = c;
  layout();
}
const canAct = () => myTurn() && U.v.phase === 'main';
function actions() {
  const v = U.v, p = P(), pk = staged() && busy() ? null : U.pick;
  if (pk) return '<button class="btn go wide" data-a="okpick" ' + (pk.sel ? '' : 'disabled') + '>' + (pk.sel ? pk.ok : 'Toca una marca en el mapa') + '</button>';
  if (v.phase === 'over') return '<div class="wait">Fin de la partida</div>';
  if (v.phase === 'setup') return '<div class="wait">Elige sitio ' + sw(v.players[v.cur].color) + esc(v.players[v.cur].name) + '</div>';
  const can = ['camino', 'aldea', 'fortaleza'].concat(Object.keys(EDIF)).filter(k => canPay(p.hand, COST[k]) && spots(k).length).length, cards = p.cards.filter(c => !c.new && c.k !== 'reliquia').length, act = canAct();
  const row4 = '<div class="acts' + (act ? '' : ' ver') + '"><button data-a="s:build">' + icon('fortaleza') + 'Construir' + (can ? '<u>' + can + '</u>' : '') + '</button><button data-a="s:army">' + icon('tropa') + 'Tropas</button><button data-a="s:cards">' + icon('carta') + 'Cartas' + (cards && !(act && v.played) ? '<u>' + cards + '</u>' : '') + '</button><button data-a="s:trade">' + icon('trato') + 'Cambiar</button></div>';
  if (!myTurn()) return row4 + '<div class="wait">' + (v.phase === 'discard' && Object.keys(v.need).length ? 'El dragón ruge: hay quien tiene que descartar' : 'Turno de&nbsp;' + sw(v.players[v.cur].color) + esc(v.players[v.cur].name)) + '</div>';
  if (v.phase === 'roll') return row4 + '<button class="btn go wide" data-a="roll">Tirar los dados</button>';
  if (v.phase !== 'main') return row4 + '<div class="wait">' + (v.phase === 'discard' ? 'Esperando a que descarten los demás' : '') + '</div>';
  return row4 + '<button class="btn go wide" data-a="end">Terminar turno</button>';
}
function tipHTML() {
  const v = U.v; if (U.tips === undefined) U.tips = (ls.get('vb-tips') || '').split(','); if (U.tips.indexOf('no') >= 0) return '';
  const c = { v, mine: myTurn(), has: mine(v, me()).length > 0, gun: v.phase === 'main' && myTurn() && !gunWhy() }, t = TIPS.filter(x => U.tips.indexOf(x[0]) < 0 && x[1](c))[0]; if (!t) return '';
  return '<div class="tip">' + icon('rollo') + '<span>' + t[2] + '</span><div><button data-a="tipok:' + t[0] + '">Vale</button>' + (t[3] ? '<button data-a="tiprule:' + t[0] + ':' + t[3] + '">Ver reglas</button>' : '<button data-a="tipok:no">No quiero consejos</button>') + '</div></div>';
}
// Por qué no se puede disparar ahora ('' si se puede)
function gunWhy(from) {
  const v = U.v, l = from === undefined ? guns(v, me()) : [from]; if (!l.length) return 'Construye un cañón para disparar a rivales que están lejos.';
  if (v.fired && myTurn()) return 'Ya has disparado este turno.'; if (peace(v)) return peace(v); if (!l.some(x => shootable(v, x).length)) return 'No hay rivales a ' + GUN_REACH + ' tramos o menos.';
  return P().hand.piedra < 1 ? 'Te falta 1 de piedra para la bala.' : '';
}
const spots = k => { const v = U.v, m = me(); return k === 'camino' ? legalRoads(v, m) : k === 'aldea' ? legalVillages(v, m) : k === 'fortaleza' ? legalForts(v, m) : k === 'tropa' ? legalTroop(v, m) : legalEdif(v, m, k); };

/* ---------- hojas ---------- */
const wrap = (h, lock) => '<div class="veil" data-a="' + (lock ? '' : 'close') + '"><div class="sheet" data-a="" role="dialog">' + h + '</div></div>';
const look = () => (canAct() ? '' : '<p class="nt">' + (myTurn() ? 'Primero tira los dados.' : 'Solo para mirar: no es tu turno. En dorado, lo que ya puedes pagar.') + '</p>');
const head = (t, lock) => '<header><h2>' + t + '</h2>' + (lock ? '' : '<button data-a="close" aria-label="Cerrar">' + icon('x') + '</button>') + '</header>';
const cost = c => { const h = P().hand; return '<span class="cost">' + RES.filter(r => c[r]).map(r => '<span class="' + (h[r] >= c[r] ? '' : 'no') + '">' + c[r] + icon(r) + '</span>').join('') + '</span>'; };
const row = (a, ic, t, d, r, off, mirar) => '<button class="it' + (mirar ? ' mira' + (off ? ' off' : '') : '') + '" data-a="' + (mirar ? 'noturn' : a) + '" ' + (off && !mirar ? 'disabled' : '') + '>' + icon(ic) + '<span><b>' + t + '</b><small>' + d + '</small></span>' + (r || '<span></span>') + '</button>';
function autoSheet() {
  const v = U.v; if (v.me < 0 || busy()) return null;
  if (v.phase === 'discard' && v.need[me()]) return { k: 'discard', lock: 1 };
  if (v.phase === 'loot' && myTurn()) return { k: 'loot', lock: 1 };
  if (v.trade && v.trade.p !== me() && v.trade.ans[me()] === undefined) return { k: 'offered', lock: 1 };
  if (v.trade && v.trade.p === me()) return { k: 'myoffer', lock: 1 };
  return null;
}
const five = f => '<div class="pick5">' + RES.map(f).join('') + '</div>';
const amounts = (o, max, key) => five(r => '<div class="step"><button data-a="' + key + ':' + r + ':1" aria-label="Más ' + RNAME[r] + '" ' + (max && (o[r] || 0) >= max[r] ? 'disabled' : '') + '>+</button><span>' + icon(r) + (o[r] || 0) + '</span><button data-a="' + key + ':' + r + ':-1" aria-label="Menos ' + RNAME[r] + '" ' + (o[r] ? '' : 'disabled') + '>−</button></div>');
const shw = o => RES.filter(r => o[r]).map(r => '<b style="font-size:24px">' + o[r] + icon(r) + '</b>').join(' ');
function sheetHTML(s) {
  if (s.k === 'help') return head('Cómo se juega') + '<div class="chap" role="tablist">' + CHAP.map(c => '<button role="tab" aria-selected="' + (c[0] === s.c) + '" data-a="chap:' + c[0] + '" class="' + (c[0] === s.c ? 'on' : '') + '">' + c[1] + '</button>').join('') + '</div><div class="rul">' + rules(s.c, U.v ? U.v.target : U.lob ? U.lob.opt.target : U.len) + '</div>';
  const v = U.v, m = me(), p = P(), b = s.v !== undefined ? v.B[s.v] : null;
  switch (s.k) {
    case 'build': {
      const free = k => spots(k).length;
      const it = (k, t, d) => row('b:' + k, k, t, free(k) ? d : 'Ahora no tienes sitio.', cost(COST[k]), !canPay(p.hand, COST[k]) || !free(k), !canAct());
      return head('Construir') + look() + it('camino', 'Camino', 'Te acerca a sitios nuevos.') + it('aldea', 'Aldea', '1 punto. Trae 1 tropa. A 2 tramos de otras.') + it('fortaleza', 'Fortaleza', 'Mejora una aldea: 2 puntos y produce el doble.') +
        '<h3 style="margin:14px 0 8px">Edificios especiales</h3><p class="dim">Uno por asentamiento.</p>' + Object.keys(EDIF).map(k => it(k, EDIF[k].n, EDIF[k].d)).join('');
    }
    case 'army': {
      const at = attackers(v, m), why = v.attacked ? 'Ya has atacado este turno.' : peace(v) && !at.length ? peace(v) : at.length ? 'Alcance: ' + REACH + ' tramos. Uno por turno.' : 'No tienes rivales al alcance de tus tropas.';
      const mv = mine(v, m).filter(x => v.B[x].tr > 0);
      return head('Tropas') + look() + '<p>Tienes <strong>' + troops(v, m) + '</strong> tropas.</p>' + row('b:tropa', 'tropa', 'Reclutar', 'Añade 1 tropa a un asentamiento tuyo.', cost(COST.tropa), !canPay(p.hand, COST.tropa) || !spots('tropa').length, !canAct()) +
        row('atk', 'espadas', 'Atacar', why, '', v.attacked || !at.length, !canAct()) + row('gun', 'canon', 'Disparar el cañón', gunWhy() || 'Hasta ' + GUN_REACH + ' tramos. Uno por turno, aparte del ataque.', guns(v, m).length ? cost({ piedra: 1 }) : '', !!gunWhy(), !canAct()) +
        row('mv', 'trato', 'Mover', 'Lleva tropas entre tus asentamientos. Gratis.', '', !mv.length || mine(v, m).length < 2, !canAct()) + '<button class="lnk" data-a="help:ataq">Reglas para atacar</button>';
    }
    case 'fight': {
      const f = v.B[s.from], n = s.n, a = power(v, s.from, n), d = s.hunt ? DRAGON_HP : defence(v, s.to), w = s.hunt ? Math.max(0, Math.min(1, (7 - (DRAGON_HP - a)) / 6)) : winChance(a, d), pc = Math.round(w * 100), D = s.hunt ? null : v.B[s.to];
      return head(s.hunt ? 'Cazar al dragón' : 'Atacar a ' + nm(D.o)) + '<div class="vs big"><div>' + pic('i_sold' + p.color, 'sol') + 'Tú<b>' + a + '</b>+ dado</div><span>contra</span><div>' + pic(s.hunt ? 'dragon' : (D.lv === 2 ? 'fort' : 'aldea') + v.players[D.o].color, 'sol') + (s.hunt ? 'Dragón' : (D.lv === 2 ? 'Fortaleza' : D.cap ? 'Capital' : 'Aldea')) + '<b>' + d + '</b>' + (s.hunt ? 'o menos pierde' : '+ dado') + '</div></div><div class="bar"><i style="width:' + pc + '%"></i></div><p style="text-align:center;font-weight:800">' + pc + ' % de ganar</p>' +
        '<div class="num"><button class="btn" data-a="fn:-1" aria-label="Menos" ' + (n < 2 ? 'disabled' : '') + '>−</button><span>' + n + (n === 1 ? ' tropa' : ' tropas') + ' de ' + f.tr + '</span><button class="btn" data-a="fn:1" aria-label="Más" ' + (n >= f.tr ? 'disabled' : '') + '>+</button></div>' +
        '<p class="dim">' + (s.hunt ? 'Si ganas: +1 punto y 2 de maná. Si pierdes: mueren la mitad.' : D.cap ? 'La capital se saquea, pero no se conquista.' : D.lv === 2 ? 'Una fortaleza se saquea, pero no se conquista.' : 'Si ganas por 3 o más y te quedan tropas, te quedas la aldea.') + (s.hunt ? '' : ' Quien pierda entrega 1 recurso.') + '</p><button class="btn war wide" data-a="fight">Atacar</button>';
    }
    case 'aim': {
      const D = v.B[s.to], need = gunNeed(v, s.to), pc = Math.round((7 - need) / 6 * 100), wall = need > GUN_HIT, li = (a, b, t) => '<li><span>' + die(a) + (b > a ? '<i>a</i>' + die(b) : '') + '</span>' + t + '</li>', rob = v.players[D.o].nHand > 0;
      return head('Cañonazo a ' + nm(D.o)) + '<div class="vs big"><div>' + pic('i_canon', 'sol') + 'Tu cañón</div><span>contra</span><div>' + pic((D.lv === 2 ? 'fort' : 'aldea') + v.players[D.o].color, 'sol') + (D.lv === 2 ? 'Fortaleza' : D.cap ? 'Capital' : 'Aldea') + ', ' + D.tr + (D.tr === 1 ? ' tropa' : ' tropas') + '</div></div><div class="bar"><i style="width:' + pc + '%"></i></div><p style="text-align:center;font-weight:800">' + pc + ' % de acertar</p>' +
        '<ul class="tiro">' + li(1, need - 1, wall ? 'Falla: la muralla resta 2.' : 'Falla.') + li(need, wall ? 6 : GUN_FULL - 1, [D.tr ? 'Cae 1 tropa' : '', rob ? 'le quitas 1 recurso' : ''].filter(Boolean).join(' y ').replace(/^l/, 'L') + (D.tr || rob ? '.' : 'Impacto, pero no tiene nada que perder.')) + (wall ? '' : li(6, 6, 'De lleno' + (D.tr > 1 || D.e ? ': ' + [D.tr > 1 ? 'caen 2 tropas' : '', D.e ? 'se rompe su ' + EDIF[D.e].n.toLowerCase() : ''].filter(Boolean).join(' y ') : '') + '.')) + '</ul><button class="btn war wide" data-a="boom">¡Fuego! ' + '<span class="cost">1' + icon('piedra') + '</span></button>';
    }
    case 'cards': {
      const n = {}; let h = head('Cartas') + look() + row('b:carta', 'carta', 'Robar una carta', 'La juegas a partir de tu próximo turno.', cost(COST.carta), !canPay(p.hand, COST.carta), !canAct());
      if (!p.cards.length) h += '<p class="dim">Aún no tienes cartas. Sirven para atacar, robar o defenderte.</p>'; if (v.played && canAct()) h += '<p class="dim">Ya has jugado una carta este turno.</p>';
      return h + (p.cards.length ? '<div class="deck">' + p.cards.map(c => { const off = c.new || v.played || !myTurn() || v.phase !== 'main'; return cardHTML(c.k, c.k === 'reliquia' ? '<em>+1 punto</em>' : c.new ? '<em>Próximo turno</em>' : '<button class="btn go" data-a="card:' + c.id + '" ' + (off ? 'disabled' : '') + '>Jugar</button>', c.new ? 'new' : ''); }).join('') + '</div>' : '');
    }
    case 'res2': return head('Coge 2 recursos') + five(r => '<button data-a="r2:' + r + '">' + icon(r) + (s.res.filter(x => x === r).length || '') + '</button>') + '<button class="btn go wide" data-a="r2ok" ' + (s.res.length === 2 ? '' : 'disabled') + '>Coger</button>';
    case 'who': return head(s.t) + s.list.map(i => '<button class="it" data-a="who:' + i + '"><i class="sw" style="width:30px;height:30px;margin:auto;background:' + col(i).c + '"></i><span><b>' + nm(i) + '</b><small>' + v.players[i].nHand + ' recursos, ' + v.players[i].pts + ' puntos</small></span><span></span></button>').join('');
    case 'trade': {
      const act = canAct(), rt = r => rate(v, m, r), mp = myPorts(v, m); let h = head('Cambiar') + look() + seg('tt', s.tab, [['j', 'Con jugadores'], ['b', 'Banca y puertos']]);
      if (s.tab === 'b') h += '<p class="dim">Das</p>' + five(r => '<button data-a="bg:' + r + '" class="' + (s.g === r ? 'on' : '') + '" ' + (p.hand[r] < rt(r) ? 'disabled' : '') + '>' + icon(r) + p.hand[r] + '<small class="rt' + (rt(r) < 4 ? ' ok' : '') + '">' + rt(r) + ':1</small></button>') + '<p class="dim">Recibes 1</p>' + five(r => '<button data-a="bw:' + r + '" class="' + (s.w === r ? 'on' : '') + '" ' + (s.g === r ? 'disabled' : '') + '>' + icon(r) + '</button>') + '<button class="btn go wide" data-a="bank" ' + (act && s.g && s.w && p.hand[s.g] >= rt(s.g) ? '' : 'disabled') + '>' + (s.g && s.w ? 'Dar ' + rt(s.g) + ' y recibir 1' : 'Cambiar') + '</button><p class="dim" style="margin-top:10px">' + (mp.length ? 'Tus puertos: ' + mp.map(q => (q.r ? '2:1 de ' + RNAME[q.r].toLowerCase() : '3:1 de lo que quieras')).join(', ') + '. ' + (portsLeft(v, m) > 0 ? (portsLeft(v, m) === 1 ? 'Te queda <strong>1 cambio</strong>' : 'Te quedan <strong>' + portsLeft(v, m) + ' cambios</strong>') + ' de puerto esta ronda.' : '<strong>Ya has hecho tus ' + PORT_MAX + ' cambios de puerto esta ronda.</strong> La banca sigue abierta.') : 'No tienes puertos. Funda una aldea junto a un muelle para cambiar más barato.') + '</p>';
      else h += '<p class="dim">Das</p>' + amounts(s.give, p.hand, 'tg') + '<p class="dim">Pides</p>' + amounts(s.want, null, 'tw') + '<button class="btn go wide" data-a="offer" ' + (act && total(s.give) && total(s.want) ? '' : 'disabled') + '>' + (act ? 'Ofrecer a todos' : 'Podrás ofrecerlo en tu turno') + '</button>';
      return h;
    }
    case 'offered': { const t = v.trade, ok = canPay(p.hand, t.want); return head('Trato de ' + nm(t.p), 1) + '<div class="vs"><div>Te da<br>' + shw(t.give) + '</div><span></span><div>Te pide<br>' + shw(t.want) + '</div></div>' + (ok ? '' : '<p class="dim">No tienes lo que pide.</p>') + '<div class="g2"><button class="btn" data-a="ans:0">No</button><button class="btn go" data-a="ans:1" ' + (ok ? '' : 'disabled') + '>Acepto</button></div>'; }
    case 'myoffer': { const t = v.trade; return head('Tu oferta', 1) + '<div class="vs"><div>Das<br>' + shw(t.give) + '</div><span></span><div>Pides<br>' + shw(t.want) + '</div></div>' + v.players.map((q, i) => i === m ? '' : '<button class="it" data-a="deal:' + i + '" ' + (t.ans[i] ? '' : 'disabled') + '><i class="sw" style="width:30px;height:30px;margin:auto;background:' + col(i).c + '"></i><span><b>' + nm(i) + '</b><small>' + (t.ans[i] === undefined ? 'Pensando…' : t.ans[i] ? 'Acepta. Toca para cerrar.' : 'No quiere') + '</small></span>' + (t.ans[i] ? icon('ok') : '<span></span>') + '</button>').join('') + '<button class="btn wide" data-a="nodeal">Retirar oferta</button>'; }
    case 'discard': { const n = v.need[m], d = U.dis || (U.dis = {}), left = n - total(d); return head('El dragón exige tributo', 1) + '<p>Tienes más de ' + HAND_LIMIT + ' recursos. Descarta <strong>' + n + '</strong>' + (left > 0 ? ', te faltan ' + left : '') + '.</p>' + amounts(d, left > 0 ? p.hand : d, 'di') + '<button class="btn go wide" data-a="discard" ' + (left === 0 ? '' : 'disabled') + '>Descartar</button>'; }
    case 'loot': { const L = v.pend, D = v.B[L.to]; return head('¡Victoria!', 1) + '<p>¿Qué haces con ' + (D.lv === 2 ? 'la fortaleza' : 'la aldea') + ' de ' + nm(D.o) + '?</p>' + L.opts.map(k => row('loot:' + k, { conquistar: 'aldea', saquear: 'trato', arrasar: 'muralla' }[k], { conquistar: 'Conquistarla', saquear: 'Saquear', arrasar: 'Arrasar' }[k], { conquistar: 'Pasa a ser tuya. Pierde su edificio especial.', saquear: D.lv === 2 ? 'Robas otros 2 recursos al azar.' : 'Robas otro recurso al azar.', arrasar: D.e ? 'Destruyes: ' + EDIF[D.e].n.toLowerCase() + '.' : '' }[k])).join(''); }
    case 'set': {
      const own = b.o === m, act = own && myTurn() && v.phase === 'main', at = act && !v.attacked && b.tr && (targets(v, s.v).length || canHunt(v, s.v));
      let h = head((b.cap ? 'Capital' : b.lv === 2 ? 'Fortaleza' : 'Aldea') + (own ? '' : ' de ' + nm(b.o))) + '<div class="who2">' + pic((b.lv === 2 ? 'fort' : 'aldea') + v.players[b.o].color) + (b.e ? pic('e_' + b.e) : '') + '</div><p>' + b.tr + ' de ' + cap(b) + ' tropas. Defensa ' + defence(v, s.v) + ' + dado.' + (b.e ? '<br><strong>' + EDIF[b.e].n + ':</strong> ' + EDIF[b.e].d : '') + '</p>';
      if (act) {
        h += row('sa:tropa', 'tropa', 'Reclutar aquí', b.tr < cap(b) ? '+1 tropa' : 'No caben más.', cost(COST.tropa), !canPay(p.hand, COST.tropa) || b.tr >= cap(b));
        if (at) h += row('af:' + s.v, 'espadas', 'Atacar desde aquí', 'Elige objetivo en el mapa.');
        if (b.e === 'canon') h += row('gf:' + s.v, 'canon', 'Disparar el cañón', gunWhy(s.v) || 'Elige a quién en el mapa.', cost({ piedra: 1 }), !!gunWhy(s.v));
        if (b.lv === 1) h += row('sa:fortaleza', 'fortaleza', 'Mejorar a fortaleza', '2 puntos y produce el doble.', cost(COST.fortaleza), !canPay(p.hand, COST.fortaleza));
        if (!b.e) h += Object.keys(EDIF).filter(k => legalEdif(v, m, k).indexOf(s.v) >= 0).map(k => row('sa:' + k, k, EDIF[k].n, EDIF[k].d, cost(COST[k]), !canPay(p.hand, COST[k]))).join('');
      } else if (!own && myTurn() && v.phase === 'main') {
        const fr = v.attacked ? [] : mine(v, m).filter(f => targets(v, f).indexOf(s.v) >= 0), gn = guns(v, m).filter(f => shootable(v, f).indexOf(s.v) >= 0); if (gn.length) h += row('gt:' + s.v, 'canon', 'Disparar con tu cañón', gunWhy(gn[0]) || Math.round((7 - gunNeed(v, s.v)) / 6 * 100) + ' % de acertar.', cost({ piedra: 1 }), !!gunWhy(gn[0]));
        h += fr.length ? row('ao:' + s.v, 'espadas', 'Atacar', 'Desde tu asentamiento con más tropas al alcance.') : '<p class="dim">' + (peace(v) || (v.players[b.o].shield ? 'Le protege un escudo arcano.' : v.attacked ? 'Tus tropas ya han atacado este turno.' : 'No tienes tropas al alcance.')) + '</p>';
      }
      return h;
    }
    case 'mine': {
      const pt = points(v, m, true), L = [['aldeas', 'Aldeas'], ['fortalezas', 'Fortalezas'], ['templo', 'Gran templo'], ['dragon', 'Dragones vencidos'], ['misiones', 'Misiones'], ['titulos', 'Títulos'], ['reliquias', 'Reliquias (secreto)']].filter(x => pt[x[0]]).map(x => x[1] + ' ' + pt[x[0]]).join(', ');
      const prog = { guerrero: p.wins + ' de 3', general: troops(v, m) + ' de 7', hechicero: p.played + ' de 2', mercader: p.deals + ' de 4', mecenas: mine(v, m).length + ' de 5', caminante: longest(v, m) + ' de 6', senor: mine(v, m).filter(x => v.B[x].lv === 2).length + ' de 3', arquitecto: new Set(mine(v, m).map(x => v.B[x].e).filter(Boolean)).size + ' de 3' };
      return head('Tus puntos: ' + pt.total + ' de ' + v.target) + '<p>' + L + '.</p><h3 style="margin:12px 0 8px">Misiones secretas</h3>' + p.missions.map(x => '<div class="it par' + (x.done ? ' done' : '') + '">' + icon(x.done ? 'corona' : 'rollo') + '<span><b>' + MISSIONS[x.k].n + '</b><small>' + MISSIONS[x.k].d + (x.done ? ' <strong>Cumplida.</strong>' : prog[x.k] ? ' Llevas ' + prog[x.k] + '.' : '') + '</small></span><span class="cost">+' + MISSION_PTS + '</span></div>').join('') +
        '<h3 style="margin:12px 0 8px">Títulos</h3><p>Señor de la guerra (+2): ' + (v.titles.guerra === null ? 'nadie. Hacen falta 4 combates ganados.' : nm(v.titles.guerra) + ', con ' + v.players[v.titles.guerra].wins + '.') + ' Tú llevas ' + p.wins + '.</p><p>Gran calzada (+2): ' + (v.titles.calzada === null ? 'nadie. Hacen falta 5 tramos seguidos.' : nm(v.titles.calzada) + ', con ' + v.players[v.titles.calzada].road + ' tramos.') + ' Tú llevas ' + p.road + '.</p>';
    }
    case 'rival': { const q = v.players[s.i]; return head(sw(q.color) + esc(q.name)) + '<p>' + q.pts + ' puntos a la vista. ' + q.nHand + ' recursos, ' + q.nCards + ' cartas y ' + q.troops + ' tropas.</p><p>Combates ganados: ' + q.wins + '. Camino más largo: ' + q.road + '.</p>' + (q.missions.length ? '<p>Misiones cumplidas: ' + q.missions.map(x => MISSIONS[x.k].n).join(', ') + '.</p>' : '') + (q.on ? '' : '<p class="dim">Está desconectado. Un bot jugará por él hasta que vuelva.</p>'); }
    case 'event': return head(EVENTS[v.event].n) + pic('e_' + v.event, 'ban') + '<p>' + EVENTS[v.event].d + '</p><h3 style="margin:12px 0 8px">Lo último</h3>' + v.log.slice(-8).reverse().map(l => '<p class="dim">' + esc(l.t) + '</p>').join('');
    case 'menu': return head('Menú') + row('help', 'rollo', 'Cómo se juega', 'Reglas con dibujos y ejemplos.') + row('son', 'son', 'Sonido', snd.on ? 'Activado' : 'Apagado') + (U.role === 'solo' ? row('fast', 'reloj', 'Bots rápidos', U.fast ? 'Activado' : 'Apagado') : '') + (U.role === 'pad' && U.lob && U.lob.me === U.lob.seats.findIndex(x => !x.bot) && !myTurn() ? row('skip', 'reloj', 'Saltar a ' + esc(v.players[v.cur].name), 'Termina su turno si se ha quedado parado.') : '') + row('quit', 'salir', 'Salir', U.role === 'solo' ? 'La partida se guarda.' : GO ? 'Puedes volver a entrar cuando quieras.' : 'Puedes volver con el mismo código.');
  }
  return '';
}
/* ---------- otras pantallas ---------- */
function waiting() {
  const f = U.full; let h = scene() + '<div class="lob"><h1>Mesa <span class="cd">' + esc(U.code) + '</span></h1>';
  if (f) h += f.started ? '<p>La partida ya ha empezado.' + (f.free.length ? ' Puedes ocupar un sitio libre:' : ' No quedan sitios.') + '</p>' + f.free.map(x => '<button class="btn wide" style="margin-bottom:8px" data-a="seat:' + x.i + '">' + esc(x.name) + '</button>').join('') : '<p>La mesa está llena: ya sois 6.</p>';
  const say = ({ wait: GO ? 'Buscando la mesa…' : 'Conectando con la tele… Puede tardar unos segundos.', ok: 'Entrando…', nocode: GO ? 'Todavía no hay mesa abierta. En cuanto se abra en la tele, entras sin tocar nada.' : 'No encuentro esa mesa. Revisa el código y que la tele siga abierta. Sigo probando…', nortc: 'Este navegador no permite la conexión. Prueba con Chrome o Safari.', old: 'La tele y este móvil llevan versiones distintas del juego. Cierra y vuelve a abrir los dos.' }[U.viejo ? 'old' : U.net] || 'Conectando…');
  if (GO && !f) { page('<div class="home">' + scene() + '<main>' + logo() + '<div class="menu"><p class="say wt">' + say + '</p><button class="btn wide" data-a="quit">Volver</button></div></main></div>'); cache = {}; return; }
  if (!f) h += '<p>' + say + '</p>';
  page(h + '<button class="btn wide" data-a="quit">Volver</button></div>'); cache = {};
}
// Solo redibuja la sala si algo ha cambiado: así no se pierden toques ni se mueve la pantalla
let pgH = '', pgN = null;
function page(h, key) {
  if (pgN && app.firstChild === pgN && pgH === (key || h)) return;
  const at = q => { const e = document.querySelector(q); return e ? e.scrollTop : 0; }, a = pgN && app.firstChild === pgN, y = a ? at('.lob') : 0, z = a ? at('.sheet') : 0;
  app.innerHTML = h; pgH = key || h; pgN = app.firstChild; [['.lob', y], ['.sheet', z]].forEach(q => { const e = q[1] && document.querySelector(q[0]); if (e) e.scrollTop = q[1]; });
}
function lobbyPad() {
  const l = U.lob, boss = l.me === l.seats.findIndex(x => !x.bot), mc = l.seats[l.me] ? l.seats[l.me].color : -1;
  page(scene() + '<div class="lob"><h1>Mesa <span class="cd">' + esc(l.code) + '</span></h1><p>' + (boss ? 'Tú mandas: empieza cuando estéis todos.' : 'Esperando a que empiece ' + esc((l.seats.filter(x => !x.bot)[0] || {}).name || '') + '.') + '</p><h3>Tu color</h3><div class="cols">' + PCOL.map((c, i) => '<button style="background:' + c.c + '" aria-label="' + c.n + '" data-a="col:' + i + '" class="' + (i === mc ? 'on' : '') + '" ' + (i !== mc && l.seats.some(x => x.color === i) ? 'disabled' : '') + '></button>').join('') + '</div><h3>Jugadores</h3><ul>' +
    l.seats.map((x, i) => '<li>' + sw(x.color) + '<span>' + esc(x.name) + (x.bot ? ' (bot)' : i === l.me ? ' (tú)' : '') + (x.on ? '' : ', sin conexión') + '</span>' + (boss && i !== l.me ? '<button data-a="drop:' + i + '" aria-label="Quitar a ' + esc(x.name) + '">' + icon('x') + '</button>' : '') + '</li>').join('') + '</ul>' +
    (boss ? '<button class="btn wide" data-a="bot" ' + (l.seats.length > 5 ? 'disabled' : '') + '>Añadir bot</button><h3>Puntos para ganar</h3>' + seg('ot', l.opt.target, LENS) + '<h3>Casillas de la isla</h3>' + seg('os', l.size || 3, [[2, '19, pequeña'], [3, '37, mediana'], [4, '61, grande']]) + '<h3>Tiempo por turno</h3>' + seg('oc', l.opt.timer, [[0, 'Sin límite'], [60, '60 s'], [90, '90 s']]) + '<button class="btn go wide" data-a="start" ' + (l.seats.length < 2 ? 'disabled' : '') + '>Empezar</button>' : '') + '<button class="btn wide" data-a="help">' + icon('rollo') + 'Cómo se juega</button><div style="text-align:center"><button class="lnk" data-a="quit">Salir</button></div></div><div id="veil">' + (U.sheet ? wrap(sheetHTML(U.sheet)) : '') + '</div>'); cache = {};
}
// Dirección para el QR. Si esta pantalla abre el juego como «localhost», un móvil no podría usarla: hace falta &web= o no se enseña
const WEB = window.VB_URL || (GO && /^https?:\/\//.test(GO.web || '') ? GO.web.split('#')[0] : /^(localhost|127\.|\[::1\])/.test(location.hostname) ? '' : location.href.split('#')[0]);
const link = () => WEB + '#' + T.code;
const slideHTML = x => pic(x[0]) + '<span><b>' + x[1] + '</b><small>' + x[2] + '</small></span>';
setInterval(() => { slide++; const e = $('sld'); if (e) e.innerHTML = slideHTML(SLIDES[slide % SLIDES.length]); }, 7000);
function lobbyTV() {
  const q = qrcode(0, 'M'); q.addData(link()); q.make(); const n = q.getModuleCount(); let d = ''; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += 'M' + x + ' ' + y + 'h1v1h-1z';
  const st = { ok: '', wait: 'Conectando…', off: 'Sin internet. Reintentando…', taken: 'Otra mesa está usando este código. Ciérrala o recarga la página.', nortc: 'El navegador de esta tele no permite la conexión. Usa un ordenador por HDMI o envía la pantalla.' }[U.net || 'wait'];
  const sl = SLIDES[slide % SLIDES.length]; const lbH = scene() + '<div class="lobby"><div class="qr' + (WEB ? '' : ' noqr') + '">' + (WEB ? '' : pic('fort0')) + '<svg viewBox="-1 -1 ' + (n + 2) + ' ' + (n + 2) + '" shape-rendering="crispEdges"><path d="' + d + '" fill="#1a1512"/></svg><b>' + T.code + '</b></div><div class="rt">' + logo() + '<p>' + (!WEB ? 'Entra desde la app.' : GO ? 'Entra desde la app o apunta con la cámara del móvil.' : 'Apunta con la cámara del móvil para entrar.') + (st ? ' <strong style="color:var(--gold)">' + st + '</strong>' : '') + '</p><div class="st">' + [0, 1, 2, 3, 4, 5].map(i => { const x = T.seats[i]; return x ? '<div>' + pic('i_sold' + x.color) + esc(x.name) + '</div>' : '<div class="e">Sitio libre</div>'; }).join('') + '</div><p>' + (T.seats.length < 2 ? 'Hacen falta al menos 2.' : 'El primero en entrar da la salida desde su móvil.') + ' Isla de ' + { 2: 19, 3: 37, 4: 61 }[U.lob.size] + ' casillas, gana quien llegue a ' + T.opt.target + '.</p><div class="sld" id="sld">'; page(lbH + slideHTML(sl) + '</div>' + (APP ? '<button class="lnk" data-a="quit">Salir</button>' : '') + '</div></div>', lbH); cache = {};
}
function paintTV() {
  const R = U.v; if (R.phase === 'over' && !busy() && !queue.length) return finish();
  if (!$('pcs')) { watch(); cache = {}; boardKey = ''; app.innerHTML = '<div class="tvg">' + MAP + '<div class="col l" id="cl"></div><div class="col r" id="cr"></div><div class="who" id="who"></div><div class="rnd" id="rnd"></div><div class="lg" id="lg"></div><div class="ft" id="ft"></div><div id="ofr"></div></div></div><div id="pop" class="pop"></div>' + OVER + '</div>'; }
  board(); const v = bv(), c = v.players[v.cur], half = Math.ceil(v.order.length / 2);
  put('who', '<i style="background:' + PCOL[c.color].c + '"></i>' + (v.phase === 'setup' ? esc(c.name) + ' elige sitio' : 'Turno de ' + esc(c.name)) + '<span id="clk"></span>');
  put('rnd', v.phase === 'setup' ? pic('e_levas', 'ban') + '<div><h2>Fundación</h2><p>Dos aldeas por casa, y las dos dan materiales. La primera es la capital.</p></div>' : v.event ? pic('e_' + v.event, 'ban') + '<div><h2>' + EVENTS[v.event].n + '</h2><p>' + EVENTS[v.event].d + '</p></div>' : pic('e_humildes', 'ban') + '<div><h2>Primera ronda</h2><p>Los ataques empiezan en la ronda ' + (TRUCE_ROUNDS + 1) + '.</p></div>');
  const plate = i => { const p = v.players[i], n = R.players[i], st = (k, x, on, ojo) => '<span class="' + (on ? 'on' : ojo ? 'ojo' : '') + '">' + icon(k) + '<b>' + x + '</b></span>'; return '<div id="pl' + i + '" class="pl ' + (v.cur === i && v.phase !== 'over' ? 'cur ' : '') + (n.on ? '' : 'off') + '" style="--c:' + PCOL[p.color].c + '"><div class="em">' + pic('i_sold' + p.color) + '</div><div class="nm"' + (p.name.length > 7 ? ' style="font-size:' + Math.max(1, 11.6 / p.name.length).toFixed(2) + 'rem"' : '') + '>' + esc(p.name) + (n.on ? '' : ' <small>(sin conexión)</small>') + '</div><div class="vp">' + icon('punto') + '<b>' + p.pts + '</b></div><div class="st5">' + st('madera', p.nHand, 0, p.nHand > HAND_LIMIT) + st('carta', p.nCards) + st('tropa', p.troops) + st('camino', p.road, v.titles.calzada === i) + st('espadas', p.wins, v.titles.guerra === i) + '</div></div>'; };
  put('cl', v.order.slice(0, half).map(plate).join('')); put('cr', v.order.slice(half).map(plate).join(''));
  put('lg', v.log.slice(-3).reverse().map(l => '<p' + (l.p !== null && l.p !== undefined ? ' style="--c:' + PCOL[v.players[l.p].color].c + '" class="c"' : '') + '>' + esc(l.t) + '</p>').join(''));
  put('ft', '<span>' + (v.round ? 'Ronda ' + v.round + ' · ' : '') + 'Gana con ' + v.target + '</span><span>' + (U.net === 'ok' ? 'Mesa ' + T.code : 'Reconectando…') + '</span><button data-a="son">' + (snd.on ? 'Sonido' : 'Sin sonido') + '</button>' + (APP ? '<button data-a="bye">' + (Date.now() - (U.bye || 0) < 5000 ? '¿Seguro?' : 'Salir') + '</button>' : ''));
  const t = R.trade; put('ofr', t ? '<div class="of" style="--c:' + PCOL[R.players[t.p].color].c + '">' + pic('i_sold' + R.players[t.p].color, 'sol') + '<div><b>' + esc(R.players[t.p].name) + ' ofrece un trato</b><p>Da ' + show2(t.give) + ' <em>' + icon('trato') + '</em> Pide ' + show2(t.want) + '</p><div class="rs">' + R.players.map((q, i) => (i === t.p ? '' : '<span class="' + (t.ans[i] === undefined ? '' : t.ans[i] ? 'si' : 'no') + '" style="--c:' + PCOL[q.color].c + '">' + esc(q.name) + (t.ans[i] === undefined ? '…' : icon(t.ans[i] ? 'ok' : 'x')) + '</span>')).join('') + '</div></div></div>' : '');
}
const show2 = o => RES.filter(r => o[r]).map(r => '<strong>' + o[r] + '</strong>' + icon(r)).join(' ');
function finish() {
  const v = U.v, L = v.players.map((_, i) => i).sort((a, b) => (b === v.winner) - (a === v.winner) || points(v, b, true).total - points(v, a, true).total);
  const boss = U.role === 'solo' || (U.role === 'pad' && U.lob && U.lob.me === U.lob.seats.findIndex(x => !x.bot));
  app.innerHTML = scene() + '<div class="fin">' + pic('i_coronaxl', 'cro') + '<h1>' + (v.winner === v.me ? 'Has ganado la corona' : esc(v.players[v.winner].name) + ' gana la corona') + '</h1><table class="tab">' + L.map(i => { const p = points(v, i, true); return '<tr><td>' + sw(v.players[i].color) + esc(v.players[i].name) + '<small>' + [['aldeas', 'aldeas'], ['fortalezas', 'fortalezas'], ['misiones', 'misiones'], ['titulos', 'títulos'], ['templo', 'templo'], ['dragon', 'dragón'], ['reliquias', 'reliquias']].filter(k => p[k[0]]).map(k => k[1] + ' ' + p[k[0]]).join(', ') + '</small></td><td>' + p.total + '</td></tr>'; }).join('') + '</table>' + (boss ? '<button class="btn go" data-a="again">Otra partida</button>' : '') + (U.role !== 'tv' || APP ? '<button class="lnk" data-a="quit">Salir</button>' : '') + '</div>'; cache = {}; boardKey = '';
}

/* ---------- toques ---------- */
const fight = (from, to, hunt) => { U.pick = null; U.sheet = { k: 'fight', from, to, hunt, n: U.v.B[from].tr }; paint(); };
function pickTarget(from) {
  const v = U.v, vs = targets(v, from), hx = canHunt(v, from) ? [v.dragon] : [];
  choose({ ask: 'Elige a quién atacas', verts: vs, hexes: hx, ok: 'Atacar aquí', on: k => k[0] === 'h' ? fight(from, null, true) : fight(from, +k.slice(1)) });
}
const aim = (from, to) => { U.pick = null; U.sheet = { k: 'aim', from, to }; paint(); };
const gunTarget = from => choose({ ask: '¿A quién disparas?', verts: shootable(U.v, from), ok: 'Apuntar aquí', on: k => aim(from, +k.slice(1)) });
const CMD = {
  close: () => { U.sheet = null; }, noturn: () => { toast(myTurn() ? 'Primero tira los dados.' : 'Todavía no es tu turno.'); }, s: k => { U.sheet = k === 'trade' ? { k, tab: 'j', give: {}, want: {}, g: null, w: null } : { k }; }, mine: () => { U.sheet = { k: 'mine', keep: 1 }; }, menu: () => { U.sheet = { k: 'menu', keep: 1 }; }, event: () => { U.sheet = { k: 'event', keep: 1 }; }, help: c => { U.sheet = { k: 'help', c: c || 'meta', keep: 1 }; if (U.scr === 'home') { $('veil').innerHTML = wrap(sheetHTML(U.sheet)); return 1; } },
  chap: c => { U.sheet.c = c; if (U.scr === 'home') $('veil').innerHTML = wrap(sheetHTML(U.sheet)); else paint(); const q = document.querySelector('.sheet'); if (q) q.scrollTop = 0; const o = document.querySelector('.chap .on'); if (o && o.parentNode.scrollTo) o.parentNode.scrollTo(o.offsetLeft - 60, 0); return 1; }, hm: k => { U.home = k; home(); return 1; },
  tipok: k => { U.tips.push(k); ls.set('vb-tips', U.tips.join(',')); }, tiprule: (k, c) => { CMD.tipok(k); CMD.help(c); },
  rival: i => { U.sheet = { k: 'rival', i: +i, keep: 1 }; },
  nb: n => { U.nb = +n; home(); return 1; }, len: n => { U.len = +n; home(); return 1; }, sz: n => { U.size = +n; home(); return 1; }, os: n => { N.send({ t: 'opt', size: +n }); }, solonew: () => { solo(); return 1; }, soloold: () => { solo(saved('solo')); return 1; }, tvnew: () => { table(); return 1; }, tvold: () => { table(saved('tv')); return 1; },
  quit: () => { quit(); if (APP) leave(); return 1; }, leave: () => { leave(); return 1; }, bye: () => { if (Date.now() - (U.bye || 0) < 5000) { U.bye = 0; return CMD.quit(); } U.bye = Date.now(); setTimeout(paint, 5100); }, enter: () => { if (GO && GO.nombre) join(undefined, true); else { U.home = 'join'; home(); } return 1; }, tvforce: () => { table(U.park.old ? saved('tv') : null, true); return 1; }, seat: i => { join(+i); return 1; },
  roll: () => { send({ t: 'roll' }); }, end: () => { U.sheet = null; send({ t: 'end' }); },
  fit: () => { U.all = vb ? U.all : !U.all; vb = null; }, nopick: () => { U.pick = null; vb = null; }, okpick: () => { const p = U.pick; if (!p || !p.sel) return; const k = p.sel; U.pick = null; vb = null; p.on(k); },
  b: k => { if (k === 'carta') { U.sheet = { k: 'cards' }; send({ t: 'build', k }); return; } const sp = spots(k), e = k === 'camino'; const o = { ask: k === 'camino' ? 'Elige un tramo' : k === 'tropa' ? '¿Dónde reclutas?' : 'Elige el sitio', ok: k === 'tropa' ? 'Reclutar aquí' : 'Construir aquí', on: x => send({ t: 'build', k, at: +x.slice(1) }) }; o[e ? 'edges' : 'verts'] = sp; if (sp.length === 1) o.pre = (e ? 'e' : 'v') + sp[0]; choose(o); if (o.pre) { U.pick.sel = o.pre; } },
  sa: k => { const at = U.sheet.v; U.sheet = null; send({ t: 'build', k, at }); },
  atk: () => { const a = attackers(U.v, me()); if (a.length === 1) pickTarget(a[0]); else choose({ ask: '¿Desde dónde atacas?', verts: a, ok: 'Desde aquí', on: k => pickTarget(+k.slice(1)) }); },
  af: v => { pickTarget(+v); }, ao: v => { const f = mine(U.v, me()).filter(x => targets(U.v, x).indexOf(+v) >= 0).sort((a, b) => power(U.v, b, U.v.B[b].tr) - power(U.v, a, U.v.B[a].tr))[0]; if (f !== undefined) fight(f, +v); },
  fn: d => { U.sheet.n = Math.max(1, Math.min(U.v.B[U.sheet.from].tr, U.sheet.n + +d)); }, fight: () => { const s = U.sheet; U.sheet = null; send(s.hunt ? { t: 'hunt', from: s.from, n: s.n } : { t: 'attack', from: s.from, to: s.to, n: s.n }); },
  gun: () => { const l = guns(U.v, me()).filter(x => shootable(U.v, x).length); if (l.length === 1) gunTarget(l[0]); else choose({ ask: '¿Qué cañón disparas?', verts: l, ok: 'Este', on: k => gunTarget(+k.slice(1)) }); }, gf: v => { gunTarget(+v); }, gt: v => { const f = guns(U.v, me()).filter(x => shootable(U.v, x).indexOf(+v) >= 0)[0]; if (f !== undefined) aim(f, +v); }, boom: () => { const s = U.sheet; U.sheet = null; send({ t: 'shoot', from: s.from, to: s.to }); },
  mv: () => { const v = U.v, m = me(); choose({ ask: '¿De dónde sale la tropa?', verts: mine(v, m).filter(x => v.B[x].tr), ok: 'Desde aquí', on: a => { const from = +a.slice(1), go = () => choose({ ask: 'Quedan ' + U.v.B[from].tr + '. ¿A dónde va?', verts: legalTroop(U.v, m).filter(x => x !== from), ok: 'Mover 1 tropa', on: b => { send({ t: 'move', from, to: +b.slice(1) }); if (U.role === 'solo' && U.v.B[from].tr && legalTroop(U.v, m).some(x => x !== from)) go(); } }); go(); } }); },
  card: id => {
    const v = U.v, m = me(), c = P().cards.filter(x => x.id === +id)[0]; if (!c) return; const go = o => { U.sheet = null; send(Object.assign({ t: 'card', id: c.id }, o)); };
    if (c.k === 'mercenarios') choose({ ask: '¿Dónde llegan los mercenarios?', verts: legalTroop(v, m), ok: 'Aquí', on: k => go({ at: +k.slice(1) }) });
    else if (c.k === 'rayo') { const l = Object.keys(v.B).map(Number).filter(x => v.B[x].o !== m && v.B[x].tr); if (l.length) choose({ ask: '¿Dónde cae el rayo?', verts: l, ok: 'Lanzar rayo', on: k => go({ at: +k.slice(1) }) }); else toast('Ningún rival tiene tropas.'); }
    else if (c.k === 'incendio') { const l = burnable(v, m); if (l.length) choose({ ask: '¿Qué camino quemas?', edges: l, ok: 'Quemar', on: k => go({ at: +k.slice(1) }) }); else toast('No hay caminos que quemar.'); }
    else if (c.k === 'espia') { const l = v.players.map((_, i) => i).filter(i => i !== m && v.players[i].nHand); if (l.length) U.sheet = { k: 'who', t: '¿A quién espías?', list: l, go: i => go({ who: i }) }; else toast('Nadie tiene recursos.'); }
    else if (c.k === 'cosecha') U.sheet = { k: 'res2', res: [], go };
    else if (c.k === 'silbato') { U.sheet = null; vb = null; U.pick = dragonPick((hex, victim) => go({ hex, victim })); }
    else go({});
  },
  r2: r => { const s = U.sheet; if (s.res.length === 2) s.res.shift(); s.res.push(r); }, r2ok: () => { U.sheet.go({ res: U.sheet.res }); }, who: i => { const s = U.sheet; U.sheet = null; s.go(+i); },
  tt: k => { U.sheet.tab = k; }, bg: r => { U.sheet.g = r; if (U.sheet.w === r) U.sheet.w = null; }, bw: r => { U.sheet.w = r; }, bank: () => { const s = U.sheet; send({ t: 'bank', give: s.g, get: s.w }); s.g = s.w = null; },
  tg: (r, d) => { const o = U.sheet.give; o[r] = Math.max(0, Math.min(P().hand[r], (o[r] || 0) + +d)); }, tw: (r, d) => { const o = U.sheet.want; o[r] = Math.max(0, Math.min(9, (o[r] || 0) + +d)); },
  offer: () => { const s = U.sheet; U.sheet = null; send({ t: 'offer', give: s.give, want: s.want }); }, ans: y => { send({ t: 'answer', yes: y === '1' }); }, deal: i => { send({ t: 'deal', with: +i }); }, nodeal: () => { send({ t: 'nodeal' }); },
  di: (r, d) => { if (+d > 0 && total(U.dis) >= U.v.need[me()]) return; U.dis[r] = Math.max(0, Math.min(P().hand[r], (U.dis[r] || 0) + +d)); }, discard: () => { send({ t: 'discard', res: U.dis }); }, loot: k => { send({ t: 'loot', k }); },
  son: () => { snd.on = !snd.on; ls.set('vb-son', snd.on ? '1' : '0'); }, fast: () => { U.fast = !U.fast; ls.set('vb-rap', U.fast ? '1' : '0'); const o = saved('solo'); if (o) solo(o); return 1; },
  skip: () => { N.send({ t: 'skip' }); U.sheet = null; }, col: i => { N.send({ t: 'color', c: +i }); }, bot: () => { N.send({ t: 'bot' }); }, drop: i => { N.send({ t: 'drop', i: +i }); }, start: () => { N.send({ t: 'start' }); }, ot: n => { N.send({ t: 'opt', target: +n }); }, oc: n => { N.send({ t: 'opt', timer: +n }); },
  again: () => { if (U.role === 'solo') { quit(); return 1; } N.send({ t: 'again' }); },
};
app.addEventListener('click', e => {
  wake(); if (window.VB_AWAKE) awake();
  if (U.role === 'solo' && running) { show.skip(); if (!e.target.closest('#act,#top,.sheet')) return; }
  const pk = e.target.closest('[data-pick]'); if (pk) { if (moved || !U.pick) return; const k = pk.getAttribute('data-pick'), sc = $('world').getBoundingClientRect().width / world(U.v)[0]; U.pick.sel = k; buzz(15);
    if (sc < 33) { const i = +k.slice(1), g = G(U.v), q = k[0] === 'v' ? vpos(U.v, i) : k[0] === 'h' ? hpos(U.v, i) : vpos(U.v, g.edges[i].a); vb = [q.x - 3.2, q.y - 3.2, 6.4, 6.4]; } paint(); return; }
  const st = e.target.closest('[data-s]'); if (st && U.v && U.v.me >= 0) { if (moved || U.pick) return; U.sheet = { k: 'set', v: +st.getAttribute('data-s') }; paint(); return; }
  const b = e.target.closest('[data-a]'); if (!b) return; const a = b.getAttribute('data-a'); if (!a) return; const x = a.split(':'), fn = CMD[x[0]]; if (!fn) return;
  if (U.scr === 'home' && a === 'close') { if (APP && GO.go === 'reglas') return leave(); U.sheet = null; $('veil').innerHTML = ''; return; }
  play('tap'); if (!fn.apply(null, x.slice(1))) paint();
});
/* mover y ampliar el mapa con los dedos */
let moved = false;
function mapGestures(el) {
  const pt = {}; let st = null, raf = 0;
  const box = () => { const r = el.getBoundingClientRect(), b = vb || base(), s = Math.min(r.width / b[2], r.height / b[3]), w = r.width / s, h = r.height / s; return [b[0] + b[2] / 2 - w / 2, b[1] + b[3] / 2 - h / 2, w, h]; };
  const start = () => { st = { vb: box(), p: Object.keys(pt).map(i => pt[i].slice()) }; };
  const draw = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; layout(); }); };
  const clamp = () => { const B = mapBox(U.v); let cx = vb[0] + vb[2] / 2, cy = vb[1] + vb[3] / 2; const d = Math.hypot(cx / (B[2] * .42), cy / (B[3] * .4)); if (d > 1) { cx /= d; cy /= d; } vb[0] = cx - vb[2] / 2; vb[1] = cy - vb[3] / 2; };
  const lim = w => Math.max(3.4, Math.min(mapBox(U.v)[2] * 1.25, w));
  el.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; if (!Object.keys(pt).length) moved = false; pt[e.pointerId] = [e.clientX, e.clientY]; start(); });
  window.addEventListener('pointermove', e => {
    if (!pt[e.pointerId] || !st || !U.v) return; pt[e.pointerId] = [e.clientX, e.clientY]; const k = Object.keys(pt), s = st.vb[2] / el.getBoundingClientRect().width;
    if (k.length === 1) { const dx = e.clientX - st.p[0][0], dy = e.clientY - st.p[0][1]; if (!moved && Math.hypot(dx, dy) < 9) return; moved = true; vb = [st.vb[0] - dx * s, st.vb[1] - dy * s, st.vb[2], st.vb[3]]; }
    else if (k.length === 2 && st.p.length === 2) { moved = true; const a = pt[k[0]], b = pt[k[1]], z = Math.hypot(st.p[0][0] - st.p[1][0], st.p[0][1] - st.p[1][1]) / Math.max(20, Math.hypot(a[0] - b[0], a[1] - b[1])), w = lim(st.vb[2] * z), h = w * st.vb[3] / st.vb[2], cx = st.vb[0] + st.vb[2] / 2 - ((a[0] + b[0] - st.p[0][0] - st.p[1][0]) / 2) * s, cy = st.vb[1] + st.vb[3] / 2 - ((a[1] + b[1] - st.p[0][1] - st.p[1][1]) / 2) * s; vb = [cx - w / 2, cy - h / 2, w, h]; }
    if (vb && moved) { clamp(); moving = true; draw(); }
  });
  const up = e => { if (!pt[e.pointerId]) return; delete pt[e.pointerId]; if (Object.keys(pt).length) start(); else { st = null; if (moving) { moving = false; draw(); } } };
  window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
  let wt = 0; el.addEventListener('wheel', e => { e.preventDefault(); const b = box(), w = lim(b[2] * (e.deltaY > 0 ? 1.12 : .89)), h = w * b[3] / b[2], r = el.getBoundingClientRect(), fx = (e.clientX - r.left) / r.width, fy = (e.clientY - r.top) / r.height; vb = [b[0] + (b[2] - w) * fx, b[1] + (b[3] - h) * fy, w, h]; clamp(); moving = true; draw(); clearTimeout(wt); wt = setTimeout(() => { moving = false; layout(); }, 180); }, { passive: false });
}
setInterval(() => { const c = $('clk'); if (c && T && T.dl && U.v && U.v.phase !== 'over') c.textContent = '  ' + Math.max(0, Math.ceil((T.dl - Date.now()) / 1000)) + ' s'; else if (c) c.textContent = ''; }, 500);
window.VB = { U, act, table: () => T, queue: () => queue.length + (pop || running ? 1 : 0), show, send, hint: i => botAct(T.g, i) };
cssArt(); (document.fonts && document.fonts.load ? Promise.all([document.fonts.load('800 33px "Alegreya Sans"', '8'), document.fonts.load('700 40px "Grenze Gotisch"', 'V')]) : Promise.resolve()).catch(() => {}).then(() => { if (U.v && $('ter')) paintTerrain($('ter'), U.v); });
(function open() {
  if (!GO || GO.go === 'menu') return home();
  if (GO.go === 'jugar') { if (GO.mesa && GO.nombre) return join(undefined, true); U.home = 'join'; }
  if (GO.go === 'practicar') U.home = 'solo';
  if (GO.go === 'reglas') U.sheet = { k: 'help', c: 'meta', keep: 1 };
  if (GO.go === 'tele') { const old = saved('tv'); if (!old || Date.now() - old.at < 9e5) return table(old); U.home = 'tele'; } // si se acaba de cerrar, sigue sola
  home();
})();
const hot = window.claude && window.claude.hot;
if (DEMO && hot && hot.snapshot) { hot.snapshot(() => (T && T.g && T.g.phase !== 'over' ? { o: { code: '', seats: T.seats, opt: T.opt, g: T.g } } : {})); const go = d => { if (d && d.o && d.o.g) solo(d.o); }; if (hot.ready) hot.ready(go); else go(hot.data); }
