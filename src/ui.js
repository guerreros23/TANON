import { VER, MAX_J, TEAM_N, act, RES, RNAME, TERR, TNAME, COST, EDIF, CARDS, EVENTS, MISSIONS, MISSION_PTS, TRUCE_ROUNDS, REACH, HAND_LIMIT, DRAGON_HP, G, total, canPay, mine, troops, cap, rate, longest,
  legalVillages, legalRoads, legalForts, legalEdif, legalTroop, targets, canHunt, attackers, burnable, power, defence, winChance, points, dragonVictims, peace, autoSize, myPorts, portsLeft, PORT_MAX, targetsFor, TEAMS, TEAM_NAME, teamOf, teamPoints, ally, mates, legalMove, whyNot, left, guns, shootable, gunNeed, GUN_REACH, GUN_HIT, GUN_FULL, aplastables, traidores, legalBarco, barcos, abordables, naval, porMar, caben, cazaChance, faltan, premio, BODEGA, LIMITS } from './engine.js';
import { makeShow } from './show.js';
import { icon, die, pic, art, cssArt, preload, paintTerrain, pieces, marks, hexGlow, rise, vpos, hpos, amarre, world, mapBox, portPos, PCOL } from './map.js';
import { rules, cardHTML, CHAP, SLIDES, TIPS, shotLine } from './rules.js';
import { makeTable, saved, REAC, CADA, TIEMPOS, APUESTA } from './table.js';
import { awards } from './premios.js';
import { openTable, joinTable, newCode } from './net.js';
import { botAct } from './bot.js';
import { play, buzz, wake, awake, snd, sonando, alSonar, ligera, mesa, camaraLenta } from './fx.js';
import { musica, lucha, vivo, calla } from './musica.js';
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
/* Ranking: las partidas las guarda la app que contiene el juego. Al acabar una se le cuenta cómo ha quedado, y ella devuelve la tabla */
let contada = null;
function contar() {
  const g = T && T.g; if (!APP || !g || g.phase !== 'over' || contada === g.id) return; contada = g.id;
  const partida = { id: g.id, rondas: g.round, meta: g.target, casillas: g.hexes.length, equipos: g.nteam || 0, jugadores: g.players.map((p, i) => ({ nombre: p.name, cuenta: T.seats[i].cuenta || '', bot: !!T.seats[i].bot, puntos: points(g, i, true).total, gana: ally(g, i, g.winner), equipo: g.team ? TEAM_NAME[g.team[i]] : '' })) };
  try { window.parent.postMessage({ tanon: 'fin', partida }, location.origin); } catch (e) {}
}
window.addEventListener('message', e => {
  const d = e.data; if (!APP || e.source !== window.parent || e.origin !== location.origin || !d || d.tanon !== 'ranking' || !Array.isArray(d.filas)) return;
  U.rank = d.filas.slice(0, 40).map(f => ({ n: String(f.nombre || '').slice(0, 24), c: String(f.cuenta || ''), g: +f.ganadas || 0, j: +f.jugadas || 0, r: +f.racha || 0, p: +f.puesto || 0, k: !!f.campeon })).filter(f => f.n);
  if (U.role === 'tv' && U.scr !== 'home') { if (U.v && U.v.phase === 'over') sync(); else paint(); }
});
const campeon = x => !!x && !x.bot && (U.rank || []).some(c => c.k && (c.c ? x.cuenta === c.c : x.name.toLowerCase() === c.n.toLowerCase()));
const rankHTML = () => !(U.rank && U.rank.length) ? '' : '<h2>' + icon('corona') + 'Ranking del local</h2><table><tr class="cab"><td colspan="3">Victorias</td></tr>' + U.rank.slice(0, 8).map(f => '<tr class="' + (f.k ? 'uno' : '') + '"><td>' + f.p + '</td><td>' + esc(f.n) + (f.r > 1 ? '<small>' + f.r + ' seguidas</small>' : '') + '</td><td><b>' + f.g + '</b> de ' + f.j + '</td></tr>').join('') + '</table>';

const U = { scr: 'home', role: null, v: null, lob: null, sheet: null, pick: null, err: '', net: null, fast: ls.get('vb-rap') === '1', nb: 3, eq: 0, len: 1, size: 0, bv: null, all: false };
let T = null, N = null, conns = [], lastFx = 0, queue = [], pop = null, popT = 0, rises = [], flash = null, slide = 0, cache = {}, prevHand = null, delta = {}, vb = null, boardKey = '', toastT = 0;
const me = () => U.v.me;
const P = () => U.v.players[me()];
const myTurn = () => U.v.cur === me() && U.v.phase !== 'over';
const col = i => PCOL[U.v.players[i].color];
// Equipos: nombre, color y dibujo
const ECOL = ['#ff7a45', '#35b8ee', '#dcb0ff', '#8fdd5a'], EIC = ['fuego', 'mar', 'luna', 'bosque'];
const eqTag = (t, c) => '<span class="eqt ' + (c || '') + '" style="--e:' + ECOL[t] + '">' + icon(EIC[t]) + TEAM_NAME[t] + '</span>';
const mate = i => !!U.v.team && U.v.me >= 0 && i !== U.v.me && ally(U.v, i, U.v.me);
const won = (v, i) => v.winner !== null && ally(v, i, v.winner);
// Sonido: 2 con música, 1 solo efectos, 0 nada. En un móvil que hace de mando no hay música, porque suena en la tele
const SON = ['Sin sonido', 'Solo efectos', 'Con música'], sonN = () => (!snd.on ? 0 : snd.mus ? 2 : 1), ponSon = n => { snd.on = n > 0; snd.mus = n === 2; ls.set('vb-son', snd.on ? '1' : '0'); ls.set('vb-mus', snd.mus ? '1' : '0'); vivo(); };
alSonar(() => { if (U.mudo) { U.mudo = false; paint(); } });
const nm = i => (i === U.v.me ? 'Tú' : esc(U.v.players[i].name));
const sw = c => '<i class="sw" style="background:' + PCOL[c].c + '"></i>';

// La mesa vive en este mismo aparato: sin copia, las escenas verían el final antes de tiempo
const copy = o => JSON.parse(JSON.stringify(o));
/* ---------- escenas sobre el mapa (tele y partida contra bots) ---------- */
let running = false;
const staged = () => U.role === 'tv' || U.role === 'solo', busy = () => (staged() ? running || queue.length > 0 : !!pop || queue.length > 0), bv = () => (staged() && U.bv) || U.v;
const ritmo = () => U.lento || (U.role === 'tv' ? 1 : U.fast ? .4 : .8) * (queue.length > 7 ? .45 : 1);
const show = makeShow({
  fase: k => { if (U.lento) camara(CAMARA[U.repe][k]); }, // en la repetición, lo que decide va a cámara lenta y lo demás más ligero
  fast: i => U.role === 'solo' && U.fast && i !== 0, lite: () => document.documentElement.classList.contains('lite'), unit: () => unit, zoom: () => cerca, speed: ritmo, big: true, calm: !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches),
  cam: (p, min, m, L) => { if (!U.v || U.pick) return; m = m || 1; // L: recuadros que ni los bordes ni los paneles pueden tapar
    if (U.role === 'tv') min *= 1.45; const xs = p.map(q => q.x), ys = p.map(q => q.y), x0 = Math.min.apply(null, xs) - 1.8 * m, x1 = Math.max.apply(null, xs) + 1.8 * m, y0 = Math.min.apply(null, ys) - 2.1 * m, y1 = Math.max.apply(null, ys) + 1.7 * m, B = mapBox(U.v), w = Math.max(x1 - x0, min), h = Math.max(y1 - y0, min * .62); b = [(x0 + x1 - w) / 2, (y0 + y1 - h) / 2, w, h]; vb = L && $('map') ? despeja(b, L) : w > B[2] * .92 || h > B[3] * .92 ? null : b; U.far = !vb; layout(); },
  home: () => { vb = null; U.far = false; layout(); }, mapa: () => bv(), anchor: i => (U.role === 'solo' && i === 0 ? $('hand') : $((U.role === 'tv' ? 'pl' : 'rv') + i)), name: i => nm(i), col: i => col(i), colN: i => U.v.players[i].color, isMe: i => U.v.me >= 0 && i === U.v.me,
  pop: h => put('pop', h), popHTML: f => popHTML(f), glow: h => { const g = $('glw'); if (!g) return; const a = document.createElementNS(NS, 'g'); a.innerHTML = hexGlow(U.v, h); g.appendChild(a); later(a, 1800); },
  pulse: i => { if (i === undefined) return; const e = U.role === 'solo' && i === 0 ? $('hand') : $((U.role === 'tv' ? 'pl' : 'rv') + i); if (e && e.animate) e.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.045)' }, { transform: 'scale(1)' }], 240); },
  tele: () => U.role === 'tv', cuadro: () => vb || mapBox(U.v), cine: on => { if (app.firstChild) app.firstChild.classList.toggle('repe', on); }, titulo: f => corona(f.p),
  repite: () => !!U.lento, lucha, victoria: () => { musica('victoria'); if (!snd.mus) play('win'); }, dragon: on => { const e = $('pcs'); if (e) e.classList.toggle('nodr', !on); },
});
const camara = n => { if (n) { U.lento = n; camaraLenta(Math.max(1, n)); } }, CAMARA = { combat: { ini: .7, choque: 1, golpe: 2.1, luego: .7 }, hunt: { ini: .7, choque: .9, golpe: 1.5, luego: .55 }, naval: { ini: .6, choque: .9, golpe: 1.3, luego: .7 }, shot: { ini: .75, choque: 1.25, golpe: 1.45 }, loot: { ini: .95, golpe: 1.6 }, play: { ini: .85, golpe: 1.5, luego: .7 } };
// La jugada de la partida: al acabar, el ataque más vistoso otra vez y a cámara lenta. Solo se pinta: la partida, los puntos y el ranking no se tocan
const JUGADA = f => { const n = i => esc(U.v.players[i].name); return f.type === 'naval' ? [f.r < 0 ? f.def : f.p, 'Batalla naval contra ' + n(f.r < 0 ? f.p : f.def)] : f.type === 'play' ? [f.p, 'El Gigante Palomo contra ' + n(f.who)] : f.type === 'shot' ? [f.p, (f.full ? 'Cañonazo de lleno a ' : f.hit ? 'Cañonazo a ' : 'Cañonazo fallido a ') + n(f.def)] : f.type === 'loot' ? [f.p, 'Conquista de la aldea de ' + n(f.d)] : f.hunt ? [f.p, f.win ? 'Caza del dragón' : 'Derrota ante el dragón'] : f.win ? [f.p, (f.mar ? 'Desembarco contra ' : 'Asalto a ') + n(f.def)] : [f.def, 'Defensa contra ' + n(f.p)]; };
async function repite() {
  const J = T && T.jug; if (!J || !U.v || J.id !== U.v.id || !show.has(J.f.type)) return; const v0 = U.bv, q = JUGADA(J.f), p = U.v.players[q[0]], marco = $('map'), d = document.createElement('div'); let fuera = 0; if (!marco) return;
  const t0 = performance.now(), tope = setTimeout(() => { fuera = 1; show.skip(); }, 7300), raiz = app.firstChild; d.className = 'jug'; d.style.setProperty('--c', PCOL[p.color].c); d.innerHTML = '<i></i><i></i><div><small>Fin de la partida</small><b>La jugada de la partida</b><span>' + pic('i_sold' + p.color) + '<strong>' + esc(p.name) + '</strong><em>' + q[1] + ', ronda ' + J.r + '</em></span></div>'; marco.appendChild(d); raiz.classList.add('repe'); play('jugada');
  try { U.bv = J.a; vb = null; U.repe = J.f.hunt ? 'hunt' : J.f.type; camara(CAMARA[U.repe].ini); paint(); await show.run(J.f, J.a, J.v, () => { if (U.v && U.lento) { camara(CAMARA[U.repe].luego); U.bv = J.v; paint(); } }); if (!fuera && U.v) await show.respira(Math.min(500, 7700 - (performance.now() - t0))); } catch (e) { console.warn('jugada', e.message); }
  clearTimeout(tope); U.lento = 0; camaraLenta(1); raiz.classList.remove('repe'); d.classList.add('sale'); later(d, 400); if (!U.v) return; U.bv = v0; vb = null; paint();
}
async function runShow() {
  if (running) return; running = true; U.pre = vb; show.preload();
  while (queue.length && U.v) { const it = queue.shift(), old = U.bv || it.v; if (it.f.type === 'win') await repite(); if (!U.v) break; await show.run(it.f, old, it.v, () => { U.bv = it.v; paint(); }); if (!queue.length || queue[0].v !== it.v) U.bv = it.v; if (U.v) paint(); }
  running = false; U.bv = null; U.far = false; vb = (U.role === 'tv' ? U.v && U.v.phase === 'bet' : U.pick) ? vb : null; // mientras se apuesta, la tele sigue mirando a los que pelean
  if (U.v) paint();
}

// Si la tele va justa de potencia, se apagan solos los adornos (niebla, oleaje, sombras y parte de las chispas) y las escenas se pintan con menos puntos.
// Las escenas se miden aparte del mapa quieto: si solo van lentas ellas, el rato tranquilo entre una y otra no borra la cuenta
let gauge = 0;
function watch() {
  const H = document.documentElement, mesas = document.getElementsByClassName('tabla'), quieto = { f: [], mal: 0, max: 3 }, escena = { f: [], mal: 0, max: 2 }; if (gauge || H.classList.contains('lite')) return; gauge = 1; let a = 0;
  const tick = t => {
    const q = running && mesas.length ? escena : quieto; if (a && t - a < 1000) q.f.push(t - a); a = t;
    if (q.f.length >= 45) { q.f.sort((x, y) => x - y); q.mal = q.f[22] > 38 ? q.mal + 1 : 0; q.f = []; if (q.mal >= q.max) { H.classList.add('lite'); ligera(); return; } }
    if (U.role === 'tv' && U.scr === 'play') requestAnimationFrame(tick); else gauge = 0;
  };
  requestAnimationFrame(tick);
}

/* ---------- enviar jugadas ---------- */
function send(a) {
  if (U.role === 'solo') { try { T.act(0, a); return true; } catch (e) { toast(e.message); return false; } }
  if (!N || !N.send({ t: 'a', a })) toast('Sin conexión con la tele. Reconectando…'); return true;
}
function toast(m) { play('bad'); const t = $('toast'); if (!t) return; t.innerHTML = '<span role="status">' + esc(m) + '</span>'; clearTimeout(toastT); toastT = setTimeout(() => { t.innerHTML = ''; }, 2600); }

/* ---------- portada ---------- */
const LENS = m => m.map((n, i) => [i, n + ', ' + ['corta', 'normal', 'larga'][i]]);
const seg = (k, val, o) => '<div class="seg" role="group">' + o.map(x => '<button data-a="' + k + ':' + x[0] + '" class="' + (String(val) === String(x[0]) ? 'on' : '') + '" aria-pressed="' + (String(val) === String(x[0])) + '">' + x[1] + '</button>').join('') + '</div>';
const mist = n => Array.from({ length: n }, (_, i) => '<img class="mist m' + i + '" src="' + art('nube') + '" alt="">').join('');
const logo = t => '<h1 class="logo"><span>' + (t || 'TANON') + '</span></h1>';
const scene = () => '<div class="hero" style="background-image:url(' + art(window.innerWidth > window.innerHeight ? 'hero_h' : 'hero_v') + ')"></div><div class="mists">' + mist(4) + '</div>';
function home() {
  calla();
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
  if (H === 'solo') h = '<label>Rivales</label>' + seg('nb', U.nb, Array.from({ length: MAX_J - 1 }, (_, i) => [i + 1, i + 1])) + (soloEqs().length ? '<label>Equipos</label>' + seg('eq', soloEq(), [[0, 'Cada uno por su lado']].concat(soloEqs().map(e => [e, e === 2 ? (U.nb + 1) / 2 + ' contra ' + (U.nb + 1) / 2 : e + ' parejas']))) : '') + '<label>Puntos para ganar</label>' + seg('len', U.len, LENS(targetsFor(soloEq(), soloEq() ? (U.nb + 1) / soloEq() : 0))) + '<label>Casillas de la isla</label>' + seg('sz', U.size || autoSize(U.nb + 1), [[2, '19, pequeña'], [3, '37, mediana'], [4, '61, grande']]) + (so ? '<p class="dim">Tienes una partida a medias. Si empiezas otra, se borra.</p>' : '') + bt('solonew', 'Empezar', 'go') + (so ? bt('soloold', 'Seguir la de antes') : '') + back;
  app.innerHTML = '<div class="home">' + scene() + '<main>' + logo() + '<div class="menu">' + h + '</div></main></div><div id="veil"></div>'; if (H !== 'join') { const e = U.err; U.err = ''; if (e) toast(e); }
  if (U.sheet) $('veil').innerHTML = wrap(sheetHTML(U.sheet));
  const f = $('fj'); if (f) f.onsubmit = e => { e.preventDefault(); wake(); join(); };
  const b = $('tvb'); if (b) b.focus();
}

const soloEqs = () => [2, 3, 4].filter(e => TEAM_N[e].indexOf(U.nb + 1) >= 0), soloEq = () => (soloEqs().indexOf(U.eq) >= 0 ? U.eq : 0);

/* ---------- arrancar cada modo ---------- */
function resetPlay() { lastFx = 0; queue = []; pop = null; rises = []; flash = null; if (running) show.clear(); running = false; U.bv = null; U.far = false; U.all = false; cache = {}; prevHand = null; delta = {}; vb = null; boardKey = ''; U.sheet = null; U.pick = null; U.reac = false; clk = null; const z = $('reacs'); if (z) z.remove(); }
function solo(old) {
  resetPlay(); U.role = 'solo'; if (T) T.stop();
  T = makeTable({ kind: 'solo', old, pace: U.fast ? 350 : 950, busy, reac, change: () => { if (T && T.g) take(copy(T.view(0))); } });
  if (old) { T.seats[0].on = true; lastFx = T.g.fxn; } else {
    T.opt.len = U.len; T.opt.size = U.size; T.opt.teams = soloEq(); T.join('yo', ls.get('vb-nom') || 'Tú', 0); for (let i = 0; i < U.nb; i++) T.addBot(); T.start();
  }
  U.scr = 'play'; take(copy(T.view(0))); setTimeout(show.preload, 700); // los dibujos de las escenas, listos antes de la primera
}
// Otra pantalla se queda con la mesa: esta se aparta sin tocar la partida guardada
function park(k, m, old) { quit(); U.home = 'park'; U.park = { k, r: m && m.r, old }; home(); }
function table(old, force) {
  resetPlay(); U.role = 'tv'; document.documentElement.classList.add('tv'); window.VB_AWAKE = true; awake(); wake(); U.mudo = false; setTimeout(() => { if (U.role === 'tv' && !sonando()) { U.mudo = true; paint(); } }, 1800);
  if (T) T.stop(); conns = [];
  T = makeTable({ kind: 'tv', code: (GO && GO.mesa) || newCode(), fija: GO && GO.mesa, old, pace: 1000, busy, change: () => { sync(); }, reac, reloj: () => { const k = T.clk(); conns.forEach(c => N && N.send(c, { t: 'clk', k })); pintaReloj(); } });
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
        else { if (typeof m.cuenta === 'string') T.cuenta(i, m.cuenta.slice(0, 60)); sync(); } return;
      }
      const i = seatOf(c); if (i < 0) return; if (m.t === 'r') { T.reac(i, m.k); return; } const boss = i === T.seats.findIndex(x => !x.bot);
      try {
        if (m.t === 'a' && m.a) T.act(i, m.a);
        if (m.t === 'color') T.color(i, m.c | 0);
        if (boss) { if (m.t === 'start') T.start(); if (m.t === 'bot') T.addBot(); if (m.t === 'drop' && m.i !== i) { const x = T.seats[m.i]; T.drop(m.i); conns.filter(y => x && y.uid === x.id).forEach(y => N.send(y, { t: 'out' })); } if (m.t === 'opt') { [['len', [0, 1, 2]], ['timer', TIEMPOS], ['size', [2, 3, 4]], ['teams', [0, 2, 3, 4]]].forEach(o => { if (o[1].indexOf(m[o[0]]) >= 0) T.set(o[0], m[o[0]]); }); } if (m.t === 'reparte') T.reparte(); if (m.t === 'son') { ponSon((sonN() + 2) % 3); sync(); } if (m.t === 'skip') T.skip(); if (m.t === 'again') { resetPlay(); T.again(); } }
      } catch (e) { N.send(c, { t: 'e', m: e.message }); }
    },
  });
  sync(); setTimeout(show.preload, 700);
}
function sync() { // la tele reparte a cada móvil lo que puede ver
  if (!T) return;
  contar(); const rk = T.g && T.g.phase === 'over' && U.rank && U.rank.length ? { rank: U.rank.slice(0, 8).map(f => ({ n: f.n, g: f.g, j: f.j, r: f.r, p: f.p, k: f.k })) } : null; // sin decir qué cuenta es cada uno
  conns.forEach(c => { const i = T.seats.findIndex(x => x.id === c.uid); if (i >= 0 && N) N.send(c, T.g ? { t: 's', v: T.view(i), l: Object.assign(T.lobby(i), { son: sonN(), fin: T.g.phase === 'over' && U.finD === T.g.id ? 1 : 0 }, rk) } : { t: 'l', l: Object.assign(T.lobby(i), { son: sonN() }) }); });
  U.lob = T.lobby(-1); if (T.g) { U.scr = 'play'; take(copy(T.view(-1))); } else { U.scr = 'lobby'; U.v = null; paint(); }
}
function join(takeSeat, direct) {
  const name = direct ? GO.nombre : $('nom') ? $('nom').value.trim() : U.name || ls.get('vb-nom'), code = direct ? GO.mesa : $('cod') ? $('cod').value.trim().toUpperCase() : U.code;
  U.home = 'join'; if (!name) { U.err = 'Pon tu nombre.'; ls.set('vb-nom', ''); return home(); } U.name = name; ls.set('vb-nom', name);
  if (!/^[A-Z]{4}$/.test(code)) { U.err = 'El código son las 4 letras que salen en la tele.'; return home(); }
  resetPlay(); U.role = 'pad'; U.code = code; U.err = ''; U.lob = null; U.v = null; U.full = null; U.viejo = false; U.scr = 'wait'; U.net = 'wait'; if (!GO) history.replaceState(null, '', '#' + code);
  if (N) N.close(); let first = true;
  N = joinTable(code, () => ({ t: 'hi', ver: VER, id: uid, name, take: takeSeat, cuenta: GO ? GO.cuenta || '' : '' }), {
    status: k => { U.net = k; paint(); },
    msg: m => {
      if (!window.VB_AWAKE) { window.VB_AWAKE = true; awake(); }
      if ((m.t === 'l' || m.t === 's') && (m.l || {}).ver !== VER) { U.v = null; U.lob = null; U.scr = 'wait'; U.viejo = true; return paint(); }
      if (m.t === 'l' || m.t === 's') U.viejo = false;
      if (m.t === 'l') { if (U.v) resetPlay(); U.lob = m.l; U.v = null; U.scr = 'lobby'; paint(); }
      if (m.t === 's') { U.lob = m.l; U.scr = 'play'; if (m.l.rank) U.rank = m.l.rank; U.full = null; if (first) { lastFx = m.v.fxn; first = false; } ponReloj(m.v.clk); take(m.v); }
      if (m.t === 'clk') ponReloj(m.k);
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
    if (v.trade && v.trade.p !== v.me && v.trade.ans[v.me] === undefined && (!old || !old.trade || old.trade.id !== v.trade.id)) buzz(40);
  }
  const gigante = f => f.type === 'play' && f.k === 'gigante' && f.who === v.me && v.me >= 0; if (v.fx.some(f => f.i > lastFx && gigante(f))) buzz([200, 120, 200, 120, 400]); // sus pasos se notan en el móvil de la víctima
  if (v.bet) { U.bt = Date.now() + v.bet.ms; if (v.me >= 0 && faltan(v).indexOf(v.me) >= 0 && (!old || !old.bet || old.bet.id !== v.bet.id)) buzz(60); } // hasta cuándo se puede apostar
  const D = { naval: 3800, cobro: 2800, dice: 3000, event: 4200, combat: 3300, shot: 5600, mission: 2600, title: 2400, dragon: 1700, play: 2100, loot: 1700, win: 2600, deal: 1200, gift: 2600 };
  if (staged()) {
    if (!U.bv && old && old.players.length === v.players.length && old.phase !== 'over') U.bv = old;
    v.fx.forEach(f => { if (f.i <= lastFx) return; lastFx = f.i; if (show.has(f.type) && !(f.type === 'turn' && U.role === 'solo' && f.p !== v.me)) queue.push({ f, v }); });
    if (queue.length > 14) queue = queue.filter(q => ['bank', 'card', 'move', 'turn', 'dice'].indexOf(q.f.type) < 0);
    if (!queue.length && !running) U.bv = null; paint(); runShow(); return;
  }
  const nuevos = v.fx.filter(f => f.i > lastFx);
  v.fx.forEach(f => {
    if (f.i <= lastFx) return; lastFx = f.i;
    if (f.type === 'gain') setTimeout(() => { if (U.v !== v && !(U.v && U.v.id === v.id)) return; f.hit.forEach(h => { const own = G(v).hexes[h].v.some(x => v.B[x]); rises.push({ h, r: own ? TERR[v.hexes[h].t] : null }); }); if ($('pcs')) board(); }, TIRA); // cuando los dados ya se han parado
    if (f.type === 'build') { play('build', f.k); if (f.v !== undefined) { flash = f.v; } }
    if (f.type === 'deal') play('coin');
    if (f.type === 'start' && f.p === v.me) G(v).verts[f.v].h.forEach(h => { if (TERR[v.hexes[h].t]) rises.push({ h, r: TERR[v.hexes[h].t] }); });
    let show = D[f.type] && f.type !== 'deal';
    if (U.role === 'pad') show = ((f.type === 'combat' || f.type === 'shot' || f.type === 'naval') && (f.p === v.me || f.def === v.me)) || (f.type === 'mission' && ally(v, f.p, v.me)) || (f.type === 'gift' && f.q === v.me) || f.type === 'event' || f.type === 'dice' || (f.type === 'cobro' && f.l.some(q => q.i === v.me)) || gigante(f);
    if (f.type === 'dice' && U.role === 'solo' && U.fast && f.p !== v.me) show = false;
    if (show) queue.push(Object.assign({ ms: D[f.type] * (U.role === 'solo' && U.fast ? .55 : 1) }, f));
  });
  tarde = nuevos.some(f => f.type === 'dice');
  if (queue.length > 4) queue = queue.filter(f => ['dice', 'dragon', 'play', 'loot'].indexOf(f.type) < 0);
  paint(); pump();
}
const TIRA = 1100; let tarde = false; // lo que tardan los dados en pararse en el móvil
function pump() {
  if (pop || !queue.length) return; pop = queue.shift(); const p = pop;
  play({ dice: 'dice', event: 'event', combat: 'combat', shot: 'boom', mission: 'premio', title: 'premio', dragon: 'dragon', win: 'win', play: 'papel', loot: 'coin', gift: 'coin', naval: 'boom', cobro: 'coin' }[p.type], 5);
  if ((p.type === 'combat' || p.type === 'shot' || p.type === 'naval') && U.v.me >= 0 && (p.p === U.v.me || p.def === U.v.me)) buzz([80, 40, 80]);
  clearTimeout(popT); popT = setTimeout(nextPop, p.ms); put('pop', popHTML(p));
}
function nextPop() { clearTimeout(popT); pop = null; if (queue.length) pump(); else { put('pop', ''); paint(); } }
const corona = p => { const v = U.v; return v.team ? 'El equipo ' + TEAM_NAME[v.team[p]] + ' gana la corona' : nm(p) + (p === v.me ? ' ganas la corona' : ' gana la corona'); };
function popHTML(p) {
  const v = U.v, who = i => sw(v.players[i].color) + nm(i), sol = (i, c) => pic('i_sold' + v.players[i].color, 'sol ' + (c || '')); let h = '', c = '';
  if (p.type === 'dice') { const t = p.d[0] + p.d[1]; c = 'dc'; h = '<div class="dice">' + die(p.d[0], 1) + die(p.d[1], 1) + '</div><div class="sum' + (t === 7 ? ' red' : '') + '"><small>' + who(p.p) + '</small><b>' + t + '</b>' + (t === 7 ? '<em>¡Despierta el dragón!</em>' : '') + '</div>'; }
  if (p.type === 'event') { const g = v.me >= 0 && p.gains[v.me]; c = 'evp'; h = pic('e_' + p.k, 'ban') + '<div><small>Ronda ' + v.round + '</small><h2>' + EVENTS[p.k].n + '</h2><p>' + EVENTS[p.k].d + '</p>' + (p.asalto && v.me >= 0 && p.asalto.some(q => q.o === v.me) ? '<p class="got">' + (n => (n ? 'Te hunden ' + n + (n > 1 ? ' barcos' : ' barco') : 'Tu flota se salva'))(p.asalto.filter(q => q.o === v.me && q.h).length) + '</p>' : '') + (g ? '<p class="got">Recibes ' + RES.filter(r => g[r]).map(r => g[r] + icon(r)).join(' ') + '</p>' : '') + '</div>'; }
  if (p.type === 'combat') {
    const A = p.a + p.da, D = p.d + p.dd; c = 'war';
    h = '<h2>' + (p.hunt ? 'Caza del dragón' : p.mar ? '¡Desembarco!' : '¡Asalto!') + '</h2><div class="cb"><div class="' + (p.win ? 'win' : 'lose') + '">' + sol(p.p) + '<small>' + who(p.p) + '</small><span>' + p.a + ' + ' + die(p.da, 1) + '</span><b>' + A + '</b></div><strong>contra</strong><div class="' + (p.win ? 'lose' : 'win') + '">' + (p.hunt ? pic('dragon', 'sol') : sol(p.def, 'flip')) + '<small>' + (p.hunt ? 'Dragón' : who(p.def)) + '</small><span>' + (p.hunt ? 'Fuerza' : p.d + ' + ' + die(p.dd, 1)) + '</span><b>' + D + '</b></div></div><p class="res">' + (p.win ? (p.hunt ? '¡Dragón vencido! +1 punto y ' + total(p.bot || {}) + ' recursos' : 'Gana el ataque') : (p.hunt ? 'El dragón aguanta' : A === D ? 'Empate: aguanta la defensa' : 'Aguanta la defensa')) + '</p>' + (p.rob ? '<p class="rob">' + pic('i_saco') + (v.me === (p.win ? p.def : p.p) ? 'Te quitan 1 recurso' : v.me === (p.win ? p.p : p.def) ? 'Le quitas 1 recurso' : '1 recurso para ' + nm(p.win ? p.p : p.def)) + '</p>' : '');
  }
  if (p.type === 'naval') { const L = (i, m, d, ok) => '<div class="' + (ok ? 'win' : 'lose') + '">' + pic('barco' + v.players[i].color, 'sol') + '<small>' + who(i) + '</small><span>' + (m ? m + ' + ' : '') + die(d, 1) + '</span><b>' + (m + d) + '</b></div>'; c = 'war';
    h = '<h2>¡Al abordaje!</h2><div class="cb">' + L(p.p, p.ma, p.da, p.r >= 0) + '<strong>contra</strong>' + L(p.def, p.md, p.dd, p.r <= 0) + '</div><p class="res">' + (p.r ? 'Se hunde ' + ((p.r > 0 ? p.def : p.p) === v.me ? 'tu barco' : 'el barco de ' + nm(p.r > 0 ? p.def : p.p)) : 'Empate: ninguno se hunde') + '</p>' + (p.rob ? '<p class="rob">' + pic('i_saco') + (v.me === p.def ? 'Te quitan 1 recurso' : v.me === p.p ? 'Le quitas 1 recurso' : '1 recurso para ' + nm(p.p)) + '</p>' : ''); }
  if (p.type === 'cobro') { const q = p.l.filter(z => z.i === v.me)[0]; c = 'par'; h = q ? icon(q.r, 'big') + '<h2>' + (q.ok ? '¡Has acertado!' : 'Has perdido la apuesta') + '</h2><p>' + (q.ok ? 'Recibes ' + q.n + icon(q.r) + ' por el que habías puesto' : 'Se queda tu recurso la banca') + '</p>' : ''; }
  if (p.type === 'shot') {
    const mio = v.me === p.p, a = v.me === p.def, l = shotLine(p, a); c = 'war gun';
    h = '<h2>¡Cañonazo!</h2><div class="cb"><div class="' + (p.hit ? 'win' : 'lose') + '">' + pic('i_canon', 'sol') + '<small>' + who(p.p) + '</small></div><div class="dd">' + die(p.die, 1) + '</div><div class="' + (p.hit ? 'lose' : 'win') + '">' + sol(p.def, 'flip') + '<small>' + who(p.def) + '</small></div></div><p class="res">' + (p.hit ? (p.full ? '¡De lleno! ' : '¡Impacto! ') + (l || (p.rob ? '' : 'Pero no había nada que llevarse.')) : p.wall && p.die >= GUN_HIT ? 'La muralla aguanta' : 'Ha fallado') + '</p>' + (p.rob ? '<p class="rob">' + pic('i_saco') + (a ? 'Te quitan 1 recurso' : mio ? 'Le quitas 1 recurso' : '1 recurso para ' + nm(p.p)) + '</p>' : '');
  }
  if (p.type === 'mission') { c = 'par'; h = icon('rollo', 'big med') + '<h2>' + MISSIONS[p.k].n + '</h2><p>' + who(p.p) + ' cumple' + (p.p === v.me ? 's' : '') + ' una misión secreta: +' + MISSION_PTS + ' puntos</p>'; }
  if (p.type === 'title') { c = 'par'; h = icon(p.k === 'Gran calzada' ? 'camino' : 'espadas', 'big') + '<h2>' + p.k + '</h2><p>' + who(p.p) + ': +2 puntos</p>'; }
  if (p.type === 'dragon') { c = 'par'; h = pic('dragon', 'big') + '<p>' + who(p.p) + (p.victim !== null && p.victim !== undefined ? (p.p === v.me ? ' robas a ' : ' roba a ') + who(p.victim) : (p.p === v.me ? ' mueves el dragón' : ' mueve el dragón')) + '</p>'; }
  if (p.type === 'play') { c = 'crd'; h = '<p class="tag">' + who(p.p) + ' juega' + (p.p === v.me ? 's' : '') + '</p>' + cardHTML(p.k) + (p.k === 'gigante' && p.who === v.me && v.me >= 0 ? '<p class="tag">¡Va a por tu fortaleza!</p>' : ''); }
  if (p.type === 'loot') { c = 'par'; h = icon({ conquistar: 'aldea', saquear: 'trato', arrasar: 'muralla' }[p.k], 'big') + '<h2>' + { conquistar: '¡Aldea conquistada!', saquear: 'Saqueo', arrasar: 'Edificio arrasado' }[p.k] + '</h2><p>' + who(p.p) + ' contra ' + who(p.d) + '</p>'; }
  if (p.type === 'gift') { c = 'par'; h = icon('trato', 'big') + '<h2>' + nm(p.p) + (p.p === v.me ? ' pasas ' : p.q === v.me ? ' te pasa ' : ' pasa ') + '</h2><p style="font-size:26px">' + shw(p.res) + '</p>'; }
  if (p.type === 'win') { c = 'par'; h = pic('i_coronaxl', 'big') + '<h2>' + corona(p.p) + '</h2>'; }
  return '<div class="pp ' + c + '">' + h + '</div>';
}

/* ---------- elegir en el mapa ---------- */
function choose(o) { U.sheet = null; U.pick = Object.assign({ ctx: ctx(), sel: null }, o); fit(o); paint(); }
function autoPick() {
  const v = U.v; if (U.pick || v.me < 0 || !myTurn() || (staged() && busy())) return;
  if (v.phase === 'setup' && v.sub === 'aldea') U.pick = { ctx: ctx(), force: 1, ask: mine(v, me()).length ? 'Funda tu segunda aldea' : 'Funda tu capital. Nadie podrá conquistarla', verts: legalVillages(v, me()), ok: 'Fundar aquí', on: k => send({ t: 'place', v: +k.slice(1) }) };
  if (v.phase === 'setup' && v.sub === 'camino') { U.pick = { ctx: ctx(), force: 1, ask: 'Elige hacia dónde sale tu camino', edges: legalRoads(v, me()), ok: 'Abrir camino', on: k => send({ t: 'place', e: +k.slice(1) }) }; fit(U.pick); }
  if (v.phase === 'dragon') { vb = null; U.pick = dragonPick((hex, victim) => send({ t: 'dragon', hex, victim }), 1); }
  if (v.phase === 'main' && v.freeRoads) { U.pick = { ctx: ctx(), force: 1, b: 'camino', ask: 'Camino gratis (' + v.freeRoads + ')', edges: legalRoads(v, me()), no: casi('camino'), ok: 'Abrir camino', on: k => send({ t: 'build', k: 'camino', at: +k.slice(1) }) }; fit(U.pick); }
}
function dragonPick(go, force) {
  const v = U.v;
  return { ctx: ctx(), sel: null, force, ask: 'Manda el dragón a una casilla', hexes: v.hexes.map((_, i) => i).filter(i => i !== v.dragon && v.hexes[i].t !== 'guarida'), ok: 'Mandar aquí', on: k => {
    const hex = +k.slice(1), vs = dragonVictims(v, me(), hex); if (vs.length < 2) go(hex, vs[0]); else { U.sheet = { k: 'who', t: '¿A quién robas?', list: vs, go: i => go(hex, i) }; paint(); }
  } };
}
function fit(o) { // acerca el mapa a las opciones
  const v = U.v, g = G(v), B = mapBox(v), p = []; (o.verts || []).forEach(i => p.push(vpos(v, i))); (o.edges || []).forEach(i => p.push(vpos(v, g.edges[i].a), vpos(v, g.edges[i].b))); (o.hexes || []).forEach(i => p.push(hpos(v, i))); (o.ships || []).forEach(i => p.push(amarre(v, i))); if (!p.length && o.no) o.no.forEach(i => p.push(vpos(v, o.b === 'camino' ? g.edges[i].a : i)));
  if (!p.length || U.role === 'tv') return; const xs = p.map(q => q.x), ys = p.map(q => q.y), x0 = Math.min.apply(null, xs) - 1.4, x1 = Math.max.apply(null, xs) + 1.4, y0 = Math.min.apply(null, ys) - 1.9, y1 = Math.max.apply(null, ys) + 1.4;
  const w = Math.max(x1 - x0, 5), h = Math.max(y1 - y0, 5); if (w > B[2] * .85 && h > B[3] * .85) { vb = null; return; } vb = [(x0 + x1 - w) / 2, (y0 + y1 - h) / 2, w, h];
}

/* ---------- pintar ---------- */
function put(id, h) { const e = $(id); if (e && cache[id] !== h) { cache[id] = h; e.innerHTML = h; } }
function paint() {
  if (U.scr === 'home') return;
  if (U.role === 'tv') return U.v ? paintTV() : lobbyTV();
  if (!U.v) return U.scr === 'lobby' ? lobbyPad() : waiting();
  if (U.v.phase === 'over' && !busy() && !queue.length) return U.role === 'pad' && miraTele() ? 0 : finish();
  if (!$('pcs')) {
    cache = {}; boardKey = '';
    app.innerHTML = '<div class="pad ' + (U.role === 'solo' ? 'solo' : '') + '"><div class="top" id="top"></div><div class="riv" id="riv"></div>' + MAP + '<button class="zoom" data-a="fit" aria-label="Ver todo el mapa">' + icon('mapa') + '</button><div id="rea"></div><div id="ask"></div><div id="tip"></div></div><div class="bot"><div class="hand" id="hand"></div><div id="act"></div></div><div id="veil"></div><div id="clkp"></div><div id="pop" class="pop"></div><div class="toast" id="toast"></div><div id="nt"></div>' + OVER + '</div>';
    mapGestures($('map'));
  }
  if (U.role === 'solo' && U.v.phase !== 'over') musica('mapa');
  autoPick(); const v = U.v, p = P(), ev = v.event && EVENTS[v.event], pt = v.team ? teamPoints(v, v.team[me()], true) : points(v, me(), true).total, tr = troops(v, me()), nh = total(p.hand), rv = v.order.filter(i => i !== me()).sort((a, b) => mate(b) - mate(a));
  put('top', '<span class="me" style="--c:' + col(me()).c + '">' + pic('i_sold' + p.color) + '<span><b>' + esc(p.name) + '</b><small>' + tr + (tr === 1 ? ' tropa' : ' tropas') + '</small></span></span><button class="pt" data-a="mine" aria-label="' + (v.team ? 'Puntos de mi equipo' : 'Mis puntos') + ' y misiones"' + (v.team ? ' style="box-shadow:0 0 0 2px ' + ECOL[v.team[me()]] + '"' : '') + '>' + icon('punto') + '<b>' + pt + '</b>/' + v.target + '<i style="width:' + Math.min(100, Math.round(pt / v.target * 100)) + '%"></i></button>' + (ev ? '<button class="ev" data-a="event" aria-label="Evento: ' + ev.n + '" style="background-image:url(' + art('e_' + v.event) + ')"><span>' + ev.n + '</span></button>' : '') + '<button data-a="menu" aria-label="Menú">' + icon('menu') + '</button>');
  $('riv').className = 'riv' + (rv.length > 5 ? ' dos n' + Math.ceil(rv.length / 2) : rv.length > 3 ? ' muchos' : ''); put('riv', rv.map(i => { const q = v.players[i]; return '<button id="rv' + i + '" data-a="rival:' + i + '" class="' + (v.cur === i ? 'cur ' : '') + (q.on ? '' : 'off') + (mate(i) ? ' mate' : '') + '" aria-label="' + esc(q.name) + ': ' + q.pts + ' puntos, ' + q.nHand + ' recursos, ' + q.troops + ' tropas' + (v.cur === i ? '. Es su turno' : '') + '" style="--c:' + PCOL[q.color].c + '"><b>' + (v.team ? '<i style="color:' + ECOL[v.team[i]] + '">' + icon(EIC[v.team[i]]) + '</i>' : '') + esc(q.name) + '</b><span><strong>' + icon('punto') + q.pts + '</strong><span' + (q.nHand > HAND_LIMIT ? ' class="ojo"' : '') + '>' + pic('i_saco', 'i') + q.nHand + '</span><span>' + pic('i_sold' + q.color, 'i') + q.troops + '</span></span></button>'; }).join(''));
  board();
  const pk = staged() && busy() ? null : U.pick; put('ask', pk ? '<div class="ask"><span>' + pk.ask + '</span>' + (pk.force ? '' : '<button data-a="nopick" aria-label="Cancelar">' + icon('x') + '</button>') + '</div>' : '');
  put('hand', '<p class="lim' + (nh > HAND_LIMIT ? ' mal' : '') + '"><b>' + nh + '<small>/' + HAND_LIMIT + '</small></b><i>' + Array.from({ length: HAND_LIMIT }, (_, k) => '<u' + (k < nh ? ' class="on"' : '') + '></u>').join('') + '</i><span>' + (nh > HAND_LIMIT ? 'Si sale un 7, pierdes ' + Math.floor(nh / 2) : 'Con más de ' + HAND_LIMIT + ', ojo al 7') + '</span></p>' +
    RES.map(r => '<div class="r-' + r + (p.hand[r] ? '' : ' z') + '" aria-label="' + RNAME[r] + ': ' + p.hand[r] + '">' + (delta[r] ? '<em' + (tarde ? ' class="tarde"' : '') + ' data-n="' + v.fxn + '">+' + delta[r] + '</em>' : '') + icon(r) + '<b>' + p.hand[r] + '</b></div>').join(''));
  put('act', actions());
  const s = autoSheet() || U.sheet; put('tip', s || busy() ? '' : tipHTML()); layout(); put('veil', s ? wrap(sheetHTML(s), s.lock) : '');
  put('rea', reHTML()); if (U.role === 'pad') $('clkp').style.setProperty('--ym', ($('map').offsetTop + ($('ask').firstChild ? 70 : 8)) + 'px'); pintaReloj();
  put('nt', U.role === 'pad' && U.net !== 'ok' ? '<div class="net">Reconectando con la tele…</div>' : '');
}
const MAP = '<div class="map" id="map"><div class="sea" id="sea"><div></div></div><div class="world" id="world"><canvas id="ter"></canvas><div id="suelo"></div><svg class="board" id="board"><g id="pcs"></g><g id="glw"></g><g id="mrk"></g><g id="top3"></g></svg><div id="actors"></div></div><div class="sky" id="sky"></div><div class="mists">' + mist(3) + '</div><div id="hud"></div>';
const OVER = '<div id="fly"></div><canvas id="fxc"></canvas>';
// En el móvil se ve de cerca tu zona; el botón del mapa enseña la isla entera
function base() {
  const B = mapBox(U.v), m = $('map'); if (U.role === 'tv' || U.pick || U.all || U.far || U.v.me < 0 || !m || m.clientWidth > 700) return B; const v = bv(), g = G(v), p = mine(v, v.me).map(x => vpos(v, x)); if (v.phase === 'setup' || !p.length) return B;
  Object.keys(v.E).forEach(e => { if (v.E[e] === v.me) p.push(vpos(v, g.edges[e].a), vpos(v, g.edges[e].b)); }); const xs = p.map(q => q.x), ys = p.map(q => q.y), x0 = Math.min.apply(null, xs) - 2, x1 = Math.max.apply(null, xs) + 2, y0 = Math.min.apply(null, ys) - 2.2, y1 = Math.max.apply(null, ys) + 1.8, w = Math.max(6.4, x1 - x0), h = Math.max(6, y1 - y0);
  return w > B[2] * .86 ? B : [(x0 + x1 - w) / 2, (y0 + y1 - h) / 2, w, h];
}
let unit = 0, cerca = 1, moving = false, hueco = { k: '', z: 1, y: 0 };
function cabe(r, a0, B) { // [cuánto se encoge la isla, cuánto baja]
  const ids = ['cl', 'cr', 'rnd', 'lg', 'eqs', 'clk'].map($).filter(e => e && e.firstChild), k = [boardKey, r.width, r.height, a0].concat(ids.map(e => (e.id === 'lg' ? 1 : e.offsetHeight)), Object.keys(bv().B).filter(x => bv().B[x].sh)).join(); if (hueco.k === k) return hueco;
  const v = U.v, g = G(v), R = [], rem = parseFloat(getComputedStyle(document.documentElement).fontSize), H = r.height - a0, s0 = Math.min(r.width / B[2], H / B[3]), cx = B[0] + B[2] / 2, cy = B[1] + B[3] / 2;
  ids.forEach(e => (e.id === 'eqs' ? Array.from(e.children) : [e]).forEach(x => { const q = x.getBoundingClientRect(); if (q.width) R.push([q.left - 5, e.id === 'lg' ? Math.min(q.top, q.bottom - rem * 9.6) : q.top - 5, q.right + 5, q.bottom + 5]); }));
  const P = (v.ports || []).map(q => { const p = portPos(v, q), x = p.x + p.nx * .16, y = p.y + p.ny * .12; return [x - .48, y - .6, x + .48, y + .5]; }).concat(Object.keys(g.verts).map(i => { const p = vpos(v, i); return [p.x - .55, p.y - .6, p.x + .58, p.y + .65]; }), Object.keys(bv().B).filter(i => bv().B[i].sh).map(i => { const p = amarre(bv(), i); return [p.x - .55, p.y - .8, p.x + .55, p.y + .2]; }));
  const va = (z, dy) => { const s = s0 * z, X = x => r.width / 2 + (x - cx) * s, Y = y => a0 + H / 2 + dy + (y - cy) * s; return !P.some(p => R.some(q => X(p[2]) > q[0] && X(p[0]) < q[2] && Y(p[3]) > q[1] && Y(p[1]) < q[3])); };
  let z = 1, y = 0; for (let ok = false; !ok && z > .84; ) { const m = (1 - z) * H / 2; for (let d = 0; d <= m + 1 && !ok; d += 6) { if (va(z, d)) { y = d; ok = true; } else if (va(z, -d)) { y = -d; ok = true; } } if (!ok) z -= .01; }
  return (hueco = { k, z, y });
}
const marco = (r, cerca) => { // lo que queda libre entre la barra de arriba y el aviso de abajo: [dónde empieza, cuánto mide]
  const ak = $('ask'), tp = $('tip'), a0 = U.lento ? r.height * (U.role === 'tv' ? .17 : .24) : U.role === 'tv' ? (cerca ? 0 : r.height * (U.v.nteam === 3 ? .1 : .055)) : ak && ak.firstChild ? 58 : 0; return [a0, Math.max(180, r.height - a0 - (tp && tp.firstChild ? tp.firstChild.offsetHeight + 8 : 0))]; };
function despeja(b, L) { // corre o aleja el encuadre lo justo para que esos recuadros se vean enteros
  const r = $('map').getBoundingClientRect(), [a0, rh] = marco(r, 1), P = ['cl', 'cr', 'rnd', 'lg', 'who', 'clk'].map($).filter(e => e && e.firstChild).map(e => e.getBoundingClientRect()).concat({ left: r.left, right: r.right, top: r.top, bottom: r.top + rh + a0, fuera: 1 }); let mejor = b, menos = 1e9;
  for (let z = 1; z < 1.62 && (z - 1) * 8 < menos; z += .06) for (let i = -6; i < 7; i++) for (let j = -6; j < 7; j++) {
    const w = b[2] * z, h = b[3] * z, s = Math.min(r.width / w, rh / h), cx = b[0] + b[2] / 2 + i * .3, cy = b[1] + b[3] / 2 + j * .3, X0 = r.left + r.width / 2, Y0 = r.top + a0 + rh / 2; let c = (z - 1) * 8 + Math.hypot(i, j) * .1;
    for (let k = 0; k < L.length && c < menos; k++) { const q = L[k], x0 = X0 + (q[0] - cx) * s, y0 = Y0 + (q[1] - cy) * s, x1 = X0 + (q[2] - cx) * s, y1 = Y0 + (q[3] - cy) * s; P.forEach(p => { const t = Math.max(0, Math.min(x1, p.right) - Math.max(x0, p.left)) * Math.max(0, Math.min(y1, p.bottom) - Math.max(y0, p.top)) / ((x1 - x0) * (y1 - y0)); c += 8 * (p.fuera ? 1 - t : t); }); }
    if (c < menos) { menos = c; mejor = [cx - w / 2, cy - h / 2, w, h]; }
  }
  return mejor;
}
function layout() { // coloca el mundo según el encuadre
  const m = $('map'), w = $('world'); if (!m || !U.v || !w) return; const W = world(U.v), r = m.getBoundingClientRect(); if (!r.width) return;
  const [a0, rh] = marco(r, vb);
  const B = mapBox(U.v), u = Math.min(r.width / B[2], r.height / B[3]);
  if (Math.abs(u - unit) > .01 || w.dataset.k !== boardKey) { unit = u; w.dataset.k = boardKey; w.style.width = (W[0] * u) + 'px'; w.style.height = (W[1] * u) + 'px'; $('board').setAttribute('viewBox', [-W[0] / 2, -W[1] / 2, W[0], W[1]].map(n => n.toFixed(3)).join(' ')); }
  const q = U.role === 'tv' && !vb ? cabe(r, a0, B) : { z: 1, y: 0 }, b = vb || base(), s = Math.min(r.width / b[2], rh / b[3]) / u * q.z, cx = b[0] + b[2] / 2, cy = b[1] + b[3] / 2;
  cerca = s; w.classList.toggle('mv', moving); w.style.transform = 'translate(' + (r.width / 2 - (cx + W[0] / 2) * u * s).toFixed(1) + 'px,' + (a0 + q.y + rh / 2 - (cy + W[1] / 2) * u * s).toFixed(1) + 'px) scale(' + s.toFixed(4) + ')';
  const zb = m.querySelector('.zoom'), op = U.pick && !moving ? (U.pick.verts || []).map(i => vpos(U.v, i)).concat((U.pick.edges || []).map(i => { const e = G(U.v).edges[i], p = vpos(U.v, e.a), z = vpos(U.v, e.b); return { x: (p.x + z.x) / 2, y: (p.y + z.y) / 2 }; }), (U.pick.hexes || []).map(i => hpos(U.v, i)), (U.pick.ships || []).map(i => amarre(U.v, i))) : []; // el botón del mapa se aparta si tapa una marca
  if (zb && !moving) zb.classList.toggle('izq', op.some(p => r.width / 2 + (p.x - cx) * u * s > r.width - 66 && a0 + rh / 2 + (p.y - cy) * u * s > r.height - 66));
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
  if (key !== boardKey) { boardKey = key; const cv = $('ter'); paintTerrain(cv, v, U.role === 'tv'); unit = 0; $('pcs').innerHTML = ''; }
  const D = bv(); sync3($('pcs'), pieces(D, D.event && EVENTS[D.event].no, U.role === 'tv'));
  const pk = staged() && busy() ? null : U.pick; put('mrk', pk ? marks(v, pk) : '');
  if (rises.length) { const g = $('glw'), t = $('top3'); rises.forEach((r, k) => { const a = document.createElementNS(NS, 'g'); a.innerHTML = hexGlow(v, r.h); g.appendChild(a); later(a, 1800); if (r.r) { const b = document.createElementNS(NS, 'g'); b.innerHTML = rise(v, r.h, r.r, k); t.appendChild(b); later(b, 2600); } }); rises = []; }
  if (flash !== null) { const p = vpos(v, flash), a = document.createElementNS(NS, 'g'); a.innerHTML = '<ellipse class="flash" cx="' + p.x.toFixed(3) + '" cy="' + p.y.toFixed(3) + '" rx=".7" ry=".58"/>'; $('glw').appendChild(a); later(a, 1700); flash = null; }
  const sk = $('sky'), c = 'sky ' + (D.event ? 'ev-' + D.event : ''); if (sk.className !== c) sk.className = c;
  layout();
}
const turno = t => { const q = U.v.players[U.v.cur]; return '<div class="wait turno" style="--c:' + PCOL[q.color].c + '">' + pic('i_sold' + q.color) + '<span>' + t + '</span><b>' + esc(q.name) + '</b></div>'; };
const canAct = () => myTurn() && U.v.phase === 'main';
function actions() {
  const v = U.v, p = P(), pk = staged() && busy() ? null : U.pick;
  if (pk && pk.nada) return '<button class="btn go wide" data-a="nopick">Volver</button>';
  if (pk) return '<button class="btn go wide" data-a="okpick" ' + (pk.sel ? '' : 'disabled') + '>' + (pk.sel ? pk.ok : 'Toca una marca en el mapa') + '</button>';
  if (v.phase === 'over') return '<div class="wait">Fin de la partida</div>';
  if (v.phase === 'setup') return turno('Elige sitio');
  const can = ['camino', 'aldea', 'fortaleza', 'barco'].concat(Object.keys(EDIF)).filter(k => canPay(p.hand, COST[k]) && spots(k).length).length, cards = p.cards.filter(c => !c.new && c.k !== 'reliquia').length, act = canAct();
  const row4 = '<div class="acts' + (act ? '' : ' ver') + '"><button data-a="s:build">' + icon('fortaleza') + 'Construir' + (can ? '<u>' + can + '</u>' : '') + '</button><button data-a="s:army">' + icon('tropa') + 'Tropas</button><button data-a="s:cards">' + icon('carta') + 'Cartas' + (cards && !(act && v.played) ? '<u>' + cards + '</u>' : '') + '</button><button data-a="s:trade">' + icon('trato') + 'Cambiar</button></div>';
  if (v.phase === 'bet') { const l = faltan(v), yo = v.bet.on[me()]; return row4 + '<div class="wait">' + (yo ? 'Apuestas por ' + (yo.k === 'a' ? nm(v.bet.p) : v.bet.def === null ? 'el dragón' : nm(v.bet.def)) + '. ' : '') + (l.length ? 'Falta' + (l.length > 1 ? 'n ' : ' ') + l.map(nm).join(', ') : 'Ya han elegido todos') + '</div>'; }
  if (!myTurn()) return row4 + (v.phase === 'discard' && Object.keys(v.need).length ? '<div class="wait">El dragón ruge: hay quien tiene que descartar</div>' : turno('Turno de'));
  if (v.phase === 'roll') return row4 + '<button class="btn go wide" data-a="roll">Tirar los dados</button>';
  if (v.phase !== 'main') return row4 + '<div class="wait">' + (v.phase === 'discard' ? 'Esperando a que descarten los demás' : '') + '</div>';
  return row4 + '<button class="btn go wide" data-a="end">Terminar turno</button>';
}
function tipHTML() {
  const v = U.v; if (U.tips === undefined) U.tips = (ls.get('vb-tips') || '').split(','); if (U.tips.indexOf('no') >= 0) return '';
  const c = { v, mine: myTurn(), has: mine(v, me()).length > 0, gun: v.phase === 'main' && myTurn() && !gunWhy(), barco: v.phase === 'main' && myTurn() && spots('barco').length > 0 && canPay(P().hand, COST.barco), caza: v.phase === 'main' && myTurn() && !v.attacked && mine(v, me()).some(x => canHunt(v, x)) }, t = TIPS.filter(x => U.tips.indexOf(x[0]) < 0 && x[1](c))[0]; if (!t) return '';
  return '<div class="tip">' + icon('rollo') + '<span>' + t[2] + '</span><div><button data-a="tipok:' + t[0] + '">Vale</button>' + (t[3] ? '<button data-a="tiprule:' + t[0] + ':' + t[3] + '">Ver reglas</button>' : '<button data-a="tipok:no">No quiero consejos</button>') + '</div></div>';
}
// Por qué no se puede disparar ahora ('' si se puede)
function gunWhy(from) {
  const v = U.v, l = from === undefined ? guns(v, me()) : [from]; if (!l.length) return 'Construye un cañón para disparar a rivales que están lejos.';
  if (v.fired && myTurn()) return 'Ya has disparado este turno.'; if (peace(v)) return peace(v); if (!l.some(x => shootable(v, x).length)) return 'No hay rivales a ' + GUN_REACH + ' tramos o menos.';
  return P().hand.piedra < 1 ? 'Te falta 1 de piedra para la bala.' : '';
}
// Sitios a los que llega un camino tuyo pero donde no se puede: se marcan con una cruz
const casi = k => { const v = U.v, m = me(), g = G(v), n = i => g.verts[i].e.some(j => v.E[j] !== undefined && ally(v, v.E[j], m)); return k === 'aldea' ? g.verts.map((_, i) => i).filter(i => !v.B[i] && n(i) && whyNot(v, m, k, i)) : k === 'camino' ? g.edges.map((_, i) => i).filter(i => v.E[i] === undefined && (n(g.edges[i].a) || n(g.edges[i].b)) && whyNot(v, m, k, i)) : []; };
// Por qué no se puede abordar ahora ('' si se puede), y con qué barco se va: el que tenga cañón, y si no el más cercano
function navWhy() { const v = U.v; if (!barcos(v, me()).length) return 'Construye un barco para atacar a otros barcos.'; if (v.zarpa && myTurn()) return 'Tu flota ya ha peleado este turno.'; return peace(v) || (abordables(v, me()).length ? '' : 'Ningún rival tiene barcos.'); }
const proa = to => { const v = U.v, q = amarre(v, to), d = x => { const p = amarre(v, x); return Math.hypot(p.x - q.x, p.y - q.y); }; return barcos(v, me()).sort((a, b) => naval(v, b) - naval(v, a) || d(a) - d(b))[0]; };
const falta = k => { const v = U.v, m = me(); return left(v, m, k) < 1 ? (k === 'aldea' ? 'No te quedan. Mejora una a fortaleza.' : 'No te quedan más.') : k === 'aldea' ? 'Ahora no tienes sitio. Toca y verás por qué.' : k === 'camino' ? 'No tienes por dónde seguir.' : k === 'fortaleza' ? 'No tienes aldeas que mejorar.' : k === 'barco' ? (barcos(v, m).length ? 'No tienes más asentamientos en la costa.' : 'Hace falta un asentamiento que dé al mar.') : k === 'templo' && mine(v, m).some(x => v.B[x].e === k) ? 'Ya tienes uno.' : 'Todos tus asentamientos tienen ya el suyo.'; };
const spots = k => { const v = U.v, m = me(); return left(v, m, k) < 1 ? [] : k === 'camino' ? legalRoads(v, m) : k === 'aldea' ? legalVillages(v, m) : k === 'fortaleza' ? legalForts(v, m) : k === 'tropa' ? legalTroop(v, m) : k === 'barco' ? legalBarco(v, m) : legalEdif(v, m, k); };

/* ---------- hojas ---------- */
const manda = () => !!U.lob && U.lob.me === U.lob.seats.findIndex(x => !x.bot); // el primero que entró
const wrap = (h, lock) => '<div class="veil" data-a="' + (lock ? '' : 'close') + '"><div class="sheet" data-a="" role="dialog">' + h + '</div></div>';
const look = () => (canAct() ? '' : '<p class="nt">' + (myTurn() ? (U.v.phase === 'bet' ? 'Espera a que se cierren las apuestas.' : 'Primero tira los dados.') : 'Solo para mirar: no es tu turno. En dorado, lo que ya puedes pagar.') + '</p>');
const head = (t, lock) => '<header><h2>' + t + '</h2>' + (lock ? '' : '<button data-a="close" aria-label="Cerrar">' + icon('x') + '</button>') + '</header>';
const cost = c => { const h = P().hand; return '<span class="cost">' + RES.filter(r => c[r]).map(r => '<span class="' + (h[r] >= c[r] ? '' : 'no') + '">' + c[r] + icon(r) + '</span>').join('') + '</span>'; };
const row = (a, ic, t, d, r, off, mirar) => '<button class="it' + (mirar ? ' mira' + (off ? ' off' : '') : '') + '" data-a="' + (mirar ? 'noturn' : a) + '" ' + (off && !mirar ? 'disabled' : '') + '>' + icon(ic) + '<span><b>' + t + '</b><small>' + d + '</small></span>' + (r || '<span></span>') + '</button>';
function autoSheet() {
  const v = U.v; if (v.me < 0 || busy()) return null;
  if (v.phase === 'discard' && v.need[me()]) return { k: 'discard', lock: 1 };
  if (v.phase === 'loot' && myTurn()) return { k: 'loot', lock: 1 };
  if (v.phase === 'bet' && faltan(v).indexOf(me()) >= 0) return { k: 'bet', lock: 1 };
  if (v.trade && v.trade.p !== me() && v.trade.ans[me()] === undefined) return { k: 'offered', lock: 1 };
  if (v.trade && v.trade.p === me()) return { k: 'myoffer', lock: 1 };
  return null;
}
// Lo que se va a apostar: si no se ha tocado nada, el recurso del que más hay
const apuesta = () => { const T = U.v.bet, h = P().hand; if (!U.ap || U.ap.id !== T.id) U.ap = { id: T.id, k: null, r: RES.slice().sort((a, b) => h[b] - h[a])[0] }; return U.ap; };
const five = f => '<div class="pick5">' + RES.map(f).join('') + '</div>';
const amounts = (o, max, key, have, tiene) => five(r => '<div class="step">' + (have ? '<small class="ten">' + (tiene || 'Tienes') + ' <b>' + have[r] + '</b></small>' : '') + '<button data-a="' + key + ':' + r + ':1" aria-label="Más ' + RNAME[r] + '" ' + (max && (o[r] || 0) >= (max[r] || 0) ? 'disabled' : '') + '>+</button><span>' + icon(r) + (o[r] || 0) + '</span><button data-a="' + key + ':' + r + ':-1" aria-label="Menos ' + RNAME[r] + '" ' + (o[r] ? '' : 'disabled') + '>−</button></div>');
const shw = o => RES.filter(r => o[r]).map(r => '<b style="font-size:24px">' + o[r] + icon(r) + '</b>').join(' ');
function sheetHTML(s) {
  if (s.k === 'help') return head('Cómo se juega') + '<div class="chap" role="tablist">' + CHAP.map(c => '<button role="tab" aria-selected="' + (c[0] === s.c) + '" data-a="chap:' + c[0] + '" class="' + (c[0] === s.c ? 'on' : '') + '">' + c[1] + '</button>').join('') + '</div><div class="rul">' + rules(s.c, U.v ? U.v.target : U.lob ? U.lob.metas[U.lob.opt.len] : targetsFor(0)[U.len], U.v ? U.v.nteam || 0 : U.lob ? U.lob.opt.teams : 0) + '</div>';
  const v = U.v, m = me(), p = P(), b = s.v !== undefined ? v.B[s.v] : null;
  switch (s.k) {
    case 'build': {
      const it = (k, t, d) => { const n = spots(k).length, ver = !n && k === 'aldea' && left(v, m, k) > 0 && casi(k).length; return row('b:' + k, k, t, n ? d : falta(k), cost(COST[k]), !ver && (!n || !canPay(p.hand, COST[k])), !canAct()); };
      return head('Construir') + look() + it('camino', 'Camino', 'Te acerca a sitios nuevos.') + it('aldea', 'Aldea', '1 punto. Trae 1 tropa. A 2 tramos de otras.') + it('fortaleza', 'Fortaleza', 'Mejora una aldea: 2 puntos y produce el doble.') + it('barco', 'Barco', 'En la costa. Trae 1 recurso cada turno y lleva tropas por mar. Te quedan ' + Math.max(0, left(v, m, 'barco')) + ' de ' + LIMITS.barco + '.') +
        '<h3 style="margin:14px 0 8px">Edificios especiales</h3><p class="dim">Uno por asentamiento.</p>' + Object.keys(EDIF).map(k => it(k, EDIF[k].n, EDIF[k].d)).join('');
    }
    case 'army': {
      const at = attackers(v, m), why = v.attacked ? 'Ya has atacado este turno.' : peace(v) && !at.length ? peace(v) : at.length ? 'Alcance: ' + REACH + ' tramos. Uno por turno.' + (at.some(x => v.B[x].o !== m) ? ' También desde la base de un compañero.' : '') + (at.some(x => v.B[x].sh) ? ' Con barco, a toda la costa.' : '') : 'No tienes rivales al alcance de tus tropas.';
      const mv = mine(v, m).filter(x => v.B[x].tr > 0);
      return head('Tropas') + look() + '<p>Tienes <strong>' + troops(v, m) + '</strong> tropas.</p>' + row('b:tropa', 'tropa', 'Reclutar', 'Añade 1 tropa a un asentamiento tuyo.', cost(COST.tropa), !canPay(p.hand, COST.tropa) || !spots('tropa').length, !canAct()) +
        row('atk', 'espadas', 'Atacar', why, '', v.attacked || !at.length, !canAct()) + row('gun', 'canon', 'Disparar el cañón', gunWhy() || 'Hasta ' + GUN_REACH + ' tramos. Uno por turno, aparte del ataque.', guns(v, m).length ? cost({ piedra: 1 }) : '', !!gunWhy(), !canAct()) +
        row('nav', 'barco', 'Abordar un barco', navWhy() || 'Un barco tuyo contra otro: el que saque menos se hunde. Uno por turno, aparte del ataque.', '', !!navWhy(), !canAct()) +
        row('mv', 'trato', 'Mover', v.team ? 'Lleva tropas a otro asentamiento, tuyo o de tu equipo. Gratis.' : 'Lleva tropas entre tus asentamientos. Gratis.', '', !mv.some(x => legalMove(v, m, x).length), !canAct()) + '<button class="lnk" data-a="help:ataq">Reglas para atacar</button>';
    }
    case 'fight': {
      const f = v.B[s.from], n = s.n, mar = !s.hunt && porMar(v, s.from, s.to), hay = s.hunt ? f.tr : caben(v, s.from, s.to), tes = total(v.tes) + 2, a = power(v, s.from, n), d = s.hunt ? DRAGON_HP : defence(v, s.to), w = s.hunt ? cazaChance(a) : winChance(a, d), pc = Math.round(w * 100), D = s.hunt ? null : v.B[s.to], suyas = f.o !== m;
      return head(s.hunt ? 'Cazar al dragón' : (mar ? 'Por mar a ' : 'Atacar a ') + nm(D.o)) + '<div class="vs big"><div>' + pic('i_sold' + v.players[f.o].color, 'sol') + (suyas ? 'Tropas de ' + nm(f.o) : 'Tú') + '<b>' + a + '</b>+ dado</div><span>contra</span><div>' + pic(s.hunt ? 'dragon' : (D.lv === 2 ? 'fort' : 'aldea') + v.players[D.o].color, 'sol') + (s.hunt ? 'Dragón' : (D.lv === 2 ? 'Fortaleza' : D.cap ? 'Capital' : 'Aldea')) + '<b>' + d + '</b>' + (s.hunt ? 'o menos pierde' : '+ dado') + '</div></div><div class="bar"><i style="width:' + pc + '%"></i></div><p style="text-align:center;font-weight:800">' + pc + ' % de ganar</p>' +
        '<div class="num"><button class="btn" data-a="fn:-1" aria-label="Menos" ' + (n < 2 ? 'disabled' : '') + '>−</button><span>' + n + (n === 1 ? ' tropa' : ' tropas') + ' de ' + f.tr + '</span><button class="btn" data-a="fn:1" aria-label="Más" ' + (n >= hay ? 'disabled' : '') + '>+</button></div>' + (s.hunt ? '<p class="tesoro">' + icon('cofre') + '<span>Si ganas, <b>1 punto</b> y su tesoro, <b>' + tes + ' recursos</b>: ' + RES.map(q => [q, v.tes[q] + (q === 'mana' ? 2 : 0)]).filter(q => q[1]).map(q => '<span class="nb">' + q[1] + icon(q[0]) + '</span>').join(' ') + '</span></p>' : mar ? '<p class="tesoro">' + icon('barco') + '<span>Van en barco: caben <b>' + BODEGA + ' tropas</b>.</span></p>' : '') +
        '<p class="dim">' + (s.hunt ? 'Si pierdes, mueren la mitad de las tropas que mandes.' : D.cap ? 'La capital se saquea, pero no se conquista.' : D.lv === 2 ? 'Una fortaleza se saquea, pero no se conquista.' : 'Si ganas por 3 o más y te quedan tropas, te quedas la aldea.') + (s.hunt ? '' : ' Quien pierda entrega 1 recurso.') + (s.hunt || D.lv === 2 || D.cap ? ' Los demás podrán apostar antes de los dados.' : '') + (suyas ? ' Las tropas son de ' + nm(f.o) + ', pero atacas tú: lo que ganes es para ti.' : '') + '</p><button class="btn war wide" data-a="fight">Atacar</button>';
    }
    case 'nav': {
      const D = v.B[s.to], a = naval(v, s.from), d = naval(v, s.to), P = f => { let n = 0; for (let i = 1; i < 7; i++) for (let j = 1; j < 7; j++) if (f(i + a - j - d)) n++; return Math.round(n / 36 * 100); }, lado = (c, t, n) => '<div>' + pic('barco' + c, 'sol') + t + '<b>' + n + '</b>+ dado</div>';
      return head('Abordar a ' + nm(D.o)) + '<div class="vs big">' + lado(p.color, 'Tu barco', a) + '<span>contra</span>' + lado(v.players[D.o].color, 'Su barco', d) + '</div><ul class="tiro nv"><li><b>' + P(x => x > 0) + ' %</b>Hundes su barco y le quitas 1 recurso.</li><li><b>' + P(x => x === 0) + ' %</b>Empate: no pasa nada.</li><li><b>' + P(x => x < 0) + ' %</b>Se hunde el tuyo.</li></ul><p class="dim">Un cañón en el asentamiento del barco suma 1.</p><button class="btn war wide" data-a="navok">Al abordaje</button>';
    }
    case 'bet': {
      const T = v.bet, caza = T.def === null, ap = apuesta(), w = { a: T.w, d: 1 - T.w }, A = v.players[T.p], B = caza ? null : v.B[T.a.to], quien = k => (k === 'a' ? nm(T.p) : caza ? 'El dragón' : nm(T.def)), lado = (k, im, q) => '<button class="apb' + (ap.k === k ? ' on' : '') + '" data-a="apk:' + k + '" aria-pressed="' + (ap.k === k) + '" style="--c:' + (k === 'a' ? PCOL[A.color].c : caza ? '#c3202f' : PCOL[v.players[T.def].color].c) + '">' + pic(im, 'sol') + '<b>' + quien(k) + '</b><small>' + q + '</small><em>' + Math.round(w[k] * 100) + ' %</em><span>Ganas ' + premio(T, k) + '</span></button>';
      return head('¿Quién gana?', 1) + '<div class="tpo"><i id="btb"></i></div><div class="ap2">' + lado('a', 'i_sold' + A.color, 'Ataca') + lado('d', caza ? 'dragon' : (B.lv === 2 ? 'fort' : 'aldea') + v.players[T.def].color, caza ? 'Aguanta' : B.cap ? 'Defiende su capital' : 'Defiende su fortaleza') + '</div><p class="dim">Qué recurso apuestas</p>' + five(q => '<button data-a="apr:' + q + '" class="' + (ap.r === q ? 'on' : '') + '" ' + (p.hand[q] ? '' : 'disabled') + '>' + icon(q) + p.hand[q] + '</button>') + '<div class="g2"><button class="btn" data-a="apno">No apuesto</button><button class="btn go" data-a="apok" ' + (ap.k ? '' : 'disabled') + '>Apostar 1' + icon(ap.r) + '</button></div>';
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
      const act = canAct(), rt = r => rate(v, m, r), mp = myPorts(v, m), eq = s.tab === 'e'; let h = head('Cambiar') + (eq ? '' : look()) + seg('tt', s.tab, (v.team ? [['e', 'Tu equipo']] : []).concat([['j', v.team ? 'Todos' : 'Con jugadores'], ['b', 'Banca y puertos']]));
      if (eq) { // entre compañeros no hace falta dar nada a cambio, y se puede ayudar también en el turno del otro
        const q = v.players[s.to], suyo = !act && v.phase === 'main' && ally(v, v.cur, m), da = total(s.give), pide = total(s.want), M = mates(v, m);
        return h + (act ? '' : '<p class="nt">' + (suyo ? 'Es el turno de ' + nm(v.cur) + ': puedes pasarle lo que necesite.' : myTurn() ? 'Primero tira los dados.' : 'Podréis pasaros recursos en cuanto le toque a alguien de tu equipo.') + '</p>') + (M.length > 1 ? seg('pasaa', s.to, M.map(i => [i, nm(i)])) : '') +
          '<p class="dim">Le das a ' + nm(s.to) + '</p>' + amounts(s.give, p.hand, 'tg', p.hand) + (suyo ? '' : '<p class="dim">Le pides</p>' + amounts(s.want, q.hand, 'tw', q.hand, 'Tiene')) +
          '<button class="btn go wide" data-a="pasaok" ' + ((act || suyo) && (da || pide) ? '' : 'disabled') + '>' + (pide ? (da ? 'Proponerle el cambio' : 'Pedírselo') : 'Pasárselo') + '</button><p class="dim" style="margin-top:10px">' + (suyo ? 'Le llega al momento, sin que tenga que darte nada.' : 'No hace falta que deis los dos: puedes solo dar o solo pedir. Si pides, tiene que decirte que sí.') + '</p>';
      }
      if (s.tab === 'b') h += '<p class="dim">Das</p>' + five(r => '<button data-a="bg:' + r + '" class="' + (s.g === r ? 'on' : '') + '" ' + (p.hand[r] < rt(r) ? 'disabled' : '') + '>' + icon(r) + p.hand[r] + '<small class="rt' + (rt(r) < 4 ? ' ok' : '') + '">' + rt(r) + ':1</small></button>') + '<p class="dim">Recibes 1</p>' + five(r => '<button data-a="bw:' + r + '" class="' + (s.w === r ? 'on' : '') + '" ' + (s.g === r ? 'disabled' : '') + '>' + icon(r) + '</button>') + '<button class="btn go wide" data-a="bank" ' + (act && s.g && s.w && p.hand[s.g] >= rt(s.g) ? '' : 'disabled') + '>' + (s.g && s.w ? 'Dar ' + rt(s.g) + ' y recibir 1' : 'Cambiar') + '</button><p class="dim" style="margin-top:10px">' + (mp.length ? 'Tus puertos: ' + mp.map(q => (q.r ? '2:1 de ' + RNAME[q.r].toLowerCase() : '3:1 de lo que quieras')).join(', ') + '. ' + (portsLeft(v, m) > 0 ? (portsLeft(v, m) === 1 ? 'Te queda <strong>1 cambio</strong>' : 'Te quedan <strong>' + portsLeft(v, m) + ' cambios</strong>') + ' de puerto esta ronda.' : '<strong>Ya has hecho tus ' + PORT_MAX + ' cambios de puerto esta ronda.</strong> La banca sigue abierta.') : 'No tienes puertos. Funda una aldea junto a un muelle para cambiar más barato.') + '</p>';
      else h += '<p class="dim">Das</p>' + amounts(s.give, p.hand, 'tg', p.hand) + '<p class="dim">Pides</p>' + amounts(s.want, null, 'tw') + '<button class="btn go wide" data-a="offer" ' + (act && total(s.give) && total(s.want) ? '' : 'disabled') + '>' + (act ? 'Ofrecer a todos' : 'Podrás ofrecerlo en tu turno') + '</button>';
      return h;
    }
    case 'offered': { const t = v.trade, ok = canPay(p.hand, t.want); if (t.to === m && !total(t.give)) return head(nm(t.p) + ' te pide', 1) + '<div class="vs pide"><div>' + shw(t.want) + '</div></div><p style="text-align:center">Es de tu equipo. Tú tienes ' + RES.filter(r => t.want[r]).map(r => '<b>' + p.hand[r] + '</b>' + icon(r)).join(' ') + '</p><div class="g2"><button class="btn" data-a="ans:0">Ahora no</button><button class="btn go" data-a="ans:1" ' + (ok ? '' : 'disabled') + '>Dárselo</button></div>';
      return head('Trato de ' + nm(t.p), 1) + '<div class="vs"><div>Te da<br>' + shw(t.give) + '</div><span></span><div>Te pide<br>' + shw(t.want) + '</div></div>' + (ok ? '' : '<p class="dim">No tienes lo que pide.</p>') + '<div class="g2"><button class="btn" data-a="ans:0">No</button><button class="btn go" data-a="ans:1" ' + (ok ? '' : 'disabled') + '>Acepto</button></div>'; }
    case 'myoffer': { const t = v.trade, solo = t.to !== undefined && !total(t.give); return head(solo ? 'Le pides a ' + nm(t.to) : 'Tu oferta', 1) + (solo ? '<div class="vs pide"><div>' + shw(t.want) + '</div></div>' : '<div class="vs"><div>Das<br>' + shw(t.give) + '</div><span></span><div>Pides<br>' + shw(t.want) + '</div></div>') + v.players.map((q, i) => i === m || (t.to !== undefined && i !== t.to) ? '' : '<button class="it" data-a="deal:' + i + '" ' + (t.ans[i] ? '' : 'disabled') + '><i class="sw" style="width:30px;height:30px;margin:auto;background:' + col(i).c + '"></i><span><b>' + nm(i) + '</b><small>' + (t.ans[i] === undefined ? 'Pensando…' : t.ans[i] ? 'Acepta. Toca para cerrar.' : t.to === i ? 'Ahora no puede' : 'No quiere') + '</small></span>' + (t.ans[i] ? icon('ok') : '<span></span>') + '</button>').join('') + '<button class="btn wide" data-a="nodeal">' + (!solo ? 'Retirar oferta' : t.ans[t.to] === undefined ? 'Ya no hace falta' : 'Volver') + '</button>'; }
    case 'discard': { const n = v.need[m], d = U.dis || (U.dis = {}), left = n - total(d); return head('El dragón exige tributo', 1) + '<p>Tienes más de ' + HAND_LIMIT + ' recursos. Descarta <strong>' + n + '</strong>' + (left > 0 ? ', te faltan ' + left : '') + '.</p>' + amounts(d, left > 0 ? p.hand : d, 'di', p.hand) + '<button class="btn go wide" data-a="discard" ' + (left === 0 ? '' : 'disabled') + '>Descartar</button>'; }
    case 'loot': { const L = v.pend, D = v.B[L.to]; return head('¡Victoria!', 1) + '<p>¿Qué haces con ' + (D.lv === 2 ? 'la fortaleza' : 'la aldea') + ' de ' + nm(D.o) + '?</p>' + L.opts.map(k => row('loot:' + k, { conquistar: 'aldea', saquear: 'trato', arrasar: 'muralla' }[k], { conquistar: 'Conquistarla', saquear: 'Saquear', arrasar: 'Arrasar' }[k], { conquistar: 'Pasa a ser tuya. Pierde su edificio especial.', saquear: D.lv === 2 ? 'Robas otros 2 recursos al azar.' : 'Robas otro recurso al azar.', arrasar: D.e ? 'Destruyes: ' + EDIF[D.e].n.toLowerCase() + '.' : '' }[k])).join(''); }
    case 'set': {
      const own = b.o === m, amigo = !own && ally(v, b.o, m), act = own && myTurn() && v.phase === 'main', at = (act || (amigo && canAct())) && !v.attacked && attackers(v, m).indexOf(s.v) >= 0;
      let h = head((b.cap ? 'Capital' : b.lv === 2 ? 'Fortaleza' : 'Aldea') + (own ? '' : ' de ' + nm(b.o)) + (amigo ? '<small class="eqn">Tu equipo</small>' : '')) + '<div class="who2">' + pic((b.lv === 2 ? 'fort' : 'aldea') + v.players[b.o].color) + (b.e ? pic('e_' + b.e) : '') + (b.sh ? pic('barco' + v.players[b.o].color) : '') + '</div><p>' + b.tr + ' de ' + cap(b) + ' tropas. Defensa ' + defence(v, s.v) + ' + dado.' + (b.sh ? '<br><strong>Barco:</strong> trae 1 recurso al empezar ' + (own ? 'tu turno' : 'su turno') + ' y puede llevar ' + BODEGA + ' tropas a cualquier sitio de la costa.' : '') + (b.e ? '<br><strong>' + EDIF[b.e].n + ':</strong> ' + EDIF[b.e].d : '') + '</p>';
      if (act) {
        h += row('sa:tropa', 'tropa', 'Reclutar aquí', b.tr < cap(b) ? '+1 tropa' : 'No caben más.', cost(COST.tropa), !canPay(p.hand, COST.tropa) || b.tr >= cap(b));
        if (at) h += row('af:' + s.v, 'espadas', 'Atacar desde aquí', 'Elige objetivo en el mapa.');
        if (b.e === 'canon') h += row('gf:' + s.v, 'canon', 'Disparar el cañón', gunWhy(s.v) || 'Elige a quién en el mapa.', cost({ piedra: 1 }), !!gunWhy(s.v));
        if (b.lv === 1) h += row('sa:fortaleza', 'fortaleza', 'Mejorar a fortaleza', '2 puntos y produce el doble.', cost(COST.fortaleza), !canPay(p.hand, COST.fortaleza));
        if (b.sh) h += row('nav:' + s.v, 'barco', 'Abordar otro barco', navWhy() || 'Elige a quién en el mapa.', '', !!navWhy()); else if (G(v).verts[s.v].mar) h += row('sa:barco', 'barco', 'Barco', left(v, m, 'barco') < 1 ? 'Ya tienes ' + LIMITS.barco + ', que es el tope.' : 'Trae 1 recurso cada turno y lleva tropas por mar.', cost(COST.barco), left(v, m, 'barco') < 1 || !canPay(p.hand, COST.barco));
        if (!b.e) h += Object.keys(EDIF).filter(k => legalEdif(v, m, k).indexOf(s.v) >= 0).map(k => row('sa:' + k, k, EDIF[k].n, EDIF[k].d, cost(COST[k]), !canPay(p.hand, COST[k]))).join('');
      } else if (amigo) {
        const desde = mine(v, m).filter(f => v.B[f].tr && legalMove(v, m, f).indexOf(s.v) >= 0); if (at) h += row('af:' + s.v, 'espadas', 'Atacar desde aquí', 'Con las tropas de ' + nm(b.o) + '. Lo que ganes es para ti.'); if (canAct()) h += row('ref:' + s.v, 'tropa', 'Mandar refuerzos', b.tr < cap(b) ? 'Lleva aquí una tropa tuya. Pasa a ser suya.' : 'No caben más tropas.', '', !desde.length);
      } else if (myTurn() && v.phase === 'main') {
        const fr = v.attacked ? [] : [m].concat(mates(v, m)).map(o => mejorBase(v, o, s.v)).filter(f => f !== undefined), gn = guns(v, m).filter(f => shootable(v, f).indexOf(s.v) >= 0); if (gn.length) h += row('gt:' + s.v, 'canon', 'Disparar con tu cañón', gunWhy(gn[0]) || Math.round((7 - gunNeed(v, s.v)) / 6 * 100) + ' % de acertar.', cost({ piedra: 1 }), !!gunWhy(gn[0]));
        if (b.sh && barcos(v, m).length) h += row('nt:' + s.v, 'barco', 'Abordar su barco', navWhy() || 'Barco contra barco: el que saque menos se hunde.', '', !!navWhy() || abordables(v, m).indexOf(s.v) < 0);
        h += fr.length ? fr.map(f => { const o = v.B[f].o; return o === m ? row('ao:' + s.v, 'espadas', 'Atacar', 'Desde tu asentamiento con más tropas al alcance.') : row('ao:' + s.v + ':' + o, 'espadas', 'Atacar desde la base de ' + nm(o), 'Con sus tropas: tiene ' + v.B[f].tr + ' al alcance.'); }).join('') : '<p class="dim">' + (peace(v) || (v.players[b.o].shield ? 'Le protege un escudo arcano.' : v.attacked ? 'Tus tropas ya han atacado este turno.' : 'No tienes tropas al alcance.')) + '</p>';
      }
      return h;
    }
    case 'mine': {
      const pt = points(v, m, true), L = [['aldeas', 'Aldeas'], ['fortalezas', 'Fortalezas'], ['templo', 'Gran templo'], ['dragon', 'Dragones vencidos'], ['misiones', 'Misiones'], ['titulos', 'Títulos'], ['reliquias', 'Reliquias (secreto)']].filter(x => pt[x[0]]).map(x => x[1] + ' ' + pt[x[0]]).join(', ');
      const prog = { guerrero: p.wins + ' de 3', general: troops(v, m) + ' de 7', hechicero: p.played + ' de 2', mercader: p.deals + ' de 4', mecenas: mine(v, m).length + ' de 5', caminante: longest(v, m) + ' de 6', senor: mine(v, m).filter(x => v.B[x].lv === 2).length + ' de 3', arquitecto: new Set(mine(v, m).map(x => v.B[x].e).filter(Boolean)).size + ' de 3' };
      return head(v.team ? 'Tu equipo: ' + teamPoints(v, v.team[m], true) + ' de ' + v.target : 'Tus puntos: ' + pt.total + ' de ' + v.target) + (v.team ? '<p>Tú llevas ' + pt.total + ' y ' + mates(v, m).map(i => nm(i) + ' ' + points(v, i, true).total).join(' y ') + '.</p>' : '') + '<p>' + (v.team ? 'Los tuyos: ' : '') + L + '.</p><h3 style="margin:12px 0 8px">Misiones secretas</h3>' + p.missions.map(x => '<div class="it par' + (x.done ? ' done' : '') + '">' + icon(x.done ? 'corona' : 'rollo') + '<span><b>' + MISSIONS[x.k].n + '</b><small>' + MISSIONS[x.k].d + (x.done ? ' <strong>Cumplida.</strong>' : prog[x.k] ? ' Llevas ' + prog[x.k] + '.' : '') + '</small></span><span class="cost">+' + MISSION_PTS + '</span></div>').join('') +
        '<h3 style="margin:12px 0 8px">Títulos</h3><p>Señor de la guerra (+2): ' + (v.titles.guerra === null ? 'nadie. Hacen falta 4 combates ganados.' : nm(v.titles.guerra) + ', con ' + v.players[v.titles.guerra].wins + '.') + ' Tú llevas ' + p.wins + '.</p><p>Gran calzada (+2): ' + (v.titles.calzada === null ? 'nadie. Hacen falta 5 tramos seguidos.' : nm(v.titles.calzada) + ', con ' + v.players[v.titles.calzada].road + ' tramos.') + ' Tú llevas ' + p.road + '.</p>';
    }
    case 'rival': {
      const q = v.players[s.i], am = mate(s.i), t = v.team ? v.team[s.i] : 0; let h = head(sw(q.color) + esc(q.name) + (v.team ? '<small class="eqn">' + (am ? 'Tu equipo' : 'Equipo ' + TEAM_NAME[t]) + '</small>' : ''));
      if (am) h += five(r => '<div>' + icon(r) + q.hand[r] + '</div>') + row('pasa:' + s.i, 'trato', 'Pasarle o pedirle recursos', 'Sin dar nada a cambio, en cualquier turno de tu equipo.') +
        (q.cards.length ? '<p>Sus cartas: ' + q.cards.map(c => CARDS[c.k].n).join(', ') + '.</p>' : '<p>No tiene cartas.</p>') + '<p>Sus misiones: ' + q.missions.map(x => MISSIONS[x.k].n + (x.done ? ' (cumplida)' : '')).join(' y ') + '.</p>';
      h += '<p>' + q.pts + ' puntos' + (am ? '' : ' a la vista') + (v.team ? '. Su equipo lleva ' + teamPoints(v, t, false) : '') + '. ' + (am ? '' : q.nHand + ' recursos, ' + q.nCards + ' cartas y ') + q.troops + ' tropas.</p><p>Combates ganados: ' + q.wins + '. Camino más largo: ' + q.road + '.</p>';
      return h + (!am && q.missions.length ? '<p>Misiones cumplidas: ' + q.missions.map(x => MISSIONS[x.k].n).join(', ') + '.</p>' : '') + (q.on ? '' : '<p class="dim">Está desconectado. Un bot jugará por él hasta que vuelva.</p>');
    }
    case 'event': return head(EVENTS[v.event].n) + pic('e_' + v.event, 'ban') + '<p>' + EVENTS[v.event].d + '</p><h3 style="margin:12px 0 8px">Lo último</h3>' + v.log.slice(-8).reverse().map(l => '<p class="dim">' + esc(l.t) + '</p>').join('');
    case 'menu': return head('Menú') + row('help', 'rollo', 'Cómo se juega', 'Reglas con dibujos y ejemplos.') + row('son', 'son', U.role === 'pad' ? 'Sonido de este móvil' : 'Sonido', U.role === 'pad' ? (snd.on ? 'Activado' : 'Apagado') : SON[sonN()]) + (U.role === 'pad' && manda() ? row('tson', 'son', 'Sonido de la tele', SON[U.lob.son === undefined ? 2 : U.lob.son]) : '') + (U.role === 'solo' ? row('fast', 'reloj', 'Bots rápidos', U.fast ? 'Activado' : 'Apagado') : '') + (U.role === 'pad' && manda() && !myTurn() ? row('skip', 'reloj', 'Saltar a ' + esc(v.players[v.cur].name), 'Termina su turno si se ha quedado parado.') : '') + row('quit', 'salir', 'Salir', U.role === 'solo' ? 'La partida se guarda.' : GO ? 'Puedes volver a entrar cuando quieras.' : 'Puedes volver con el mismo código.');
  }
  return '';
}
/* ---------- reacciones ---------- */
const RN = { risa: 'Risa', aplauso: 'Aplauso', enfado: 'Enfado', susto: 'Susto', brindis: 'Brindis', llanto: 'Llanto' }; let reT = 0; // cuándo se podrá mandar la siguiente
const reHTML = () => { const f = Date.now() < reT; return '<button class="rb' + (f ? ' esp' : '') + '" data-a="reac" aria-label="Reaccionar" aria-expanded="' + !!U.reac + '">' + pic('r_' + (U.ultR || 'risa')) + '</button>' + (U.reac ? '<div class="rp">' + REAC.map(k => '<button data-a="re:' + k + '" aria-label="' + RN[k] + '"' + (f ? ' disabled' : '') + '>' + pic('r_' + k) + '</button>').join('') + '</div>' : ''); };
function reac(i, k) { // alguien reacciona: sale junto a su nombre unos segundos. Va por encima de todo y no espera a nadie
  const v = U.v; if (!v || !v.players[i] || U.scr !== 'play') return; let z = $('reacs'); if (!z) { z = document.createElement('div'); z.id = 'reacs'; document.body.appendChild(z); }
  const old = z.querySelector('[data-j="' + i + '"]'); if (old) old.remove(); const p = v.players[i], e = U.role === 'tv' ? $('pl' + i) : i === v.me ? $('top') : $('rv' + i), r = e && e.getBoundingClientRect(), d = document.createElement('div'), W = window.innerWidth, H = window.innerHeight;
  d.dataset.j = i; d.className = 'rea ' + k; d.style.setProperty('--c', PCOL[p.color].c); d.innerHTML = '<div>' + pic('r_' + k) + '</div><b>' + esc(p.name) + '</b>'; z.appendChild(d); if (!(r && r.width)) d.classList.add('sola'); else if (U.role === 'tv') d.style.fontSize = Math.min(H * .032, r.height / 5.7) + 'px'; const w = d.offsetWidth, h = d.offsetHeight; // en la tele, del alto de su placa: así no se pisan unas a otras
  if (r && r.width && U.role === 'tv') { const izq = r.left < W / 2; d.classList.add(izq ? 'izq' : 'der'); d.style.left = (izq ? r.right + h * .1 : r.left - w - h * .1) + 'px'; d.style.top = Math.max(4, Math.min(H - h - 4, r.top + r.height / 2 - h / 2)) + 'px'; } // en la tele, al lado de su placa
  else if (r && r.width) { d.classList.add('aba'); d.style.left = Math.max(4, Math.min(W - w - 4, r.left + Math.min(r.width, 120) / 2 - w / 2)) + 'px'; d.style.top = (r.bottom + 6) + 'px'; }
  else { d.style.left = (W * (.07 + .86 * (i + .5) / v.players.length) - w / 2) + 'px'; d.style.top = (H - h - H * .03) + 'px'; } // en la clasificación final ya no hay placas: abajo, con el nombre
  play('reac', k); setTimeout(() => d.classList.add('sale'), 2900); later(d, 3250);
}

/* ---------- reloj de turno ---------- */
let clk = null, clkS = -1; const ponReloj = k => { clk = k ? { ms: k.ms, on: k.on, de: k.de, at: Date.now() } : null; pintaReloj(); }; // en el móvil sigue solo entre aviso y aviso de la tele
const reloj = () => { const k = U.role === 'tv' ? (T && T.g ? T.clk() : null) : clk && { ms: Math.max(0, clk.ms - (clk.on ? Date.now() - clk.at : 0)), on: clk.on, de: clk.de }; return k && U.v && U.v.phase !== 'over' && U.v.phase !== 'setup' && !(U.bv && U.bv.cur !== U.v.cur) && (U.role === 'tv' || U.role === 'pad') ? k : null; };
function pintaReloj() {
  const z = $('btb'); if (z && U.bt) z.style.width = Math.max(0, Math.min(100, (U.bt - Date.now()) / APUESTA * 100)).toFixed(1) + '%';
  const tv = U.role === 'tv', c = $(tv ? 'clk' : 'clkp'); if (!c) { clkS = -1; return; } const k = reloj(), s = k ? Math.ceil(k.ms / 1000) : -1; if (!k) { if (c.firstChild) { c.innerHTML = ''; c.className = ''; if (tv && !vb) layout(); } clkS = -1; return; }
  if (!c.firstChild) { c.innerHTML = '<canvas width="168" height="168"></canvas><b></b>'; if (tv && !vb) layout(); } const mal = s <= 10, n = 'rl' + (mal ? ' mal' : '') + (k.on ? '' : ' quieto') + (!tv && $('veil') && $('veil').firstChild ? ' alto' : '') + (tv && U.v.team ? ' equ' : '') + (!tv && !myTurn() ? ' otro' : ''); if (c.className !== n) c.className = n;
  const x = c.firstChild.getContext('2d'), q = Math.max(0, Math.min(1, k.ms / (k.de * 1000))); x.clearRect(0, 0, 168, 168); x.fillStyle = '#1c100a'; x.beginPath(); x.arc(84, 84, 82, 0, 7); x.fill(); x.lineWidth = 15; x.strokeStyle = '#4a2f1c'; x.beginPath(); x.arc(84, 84, 71, 0, 7); x.stroke(); x.strokeStyle = !k.on ? '#a58c66' : mal ? '#ff4b3e' : q < .5 ? '#ffb23a' : '#8fdd5a'; x.lineCap = 'round'; if (q > .005) { x.beginPath(); x.arc(84, 84, 71, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * q); x.stroke(); }
  if (s === clkS) return; const antes = clkS; clkS = s; c.lastChild.textContent = s; if (!mal || !k.on || antes < 0 || antes < s || (!tv && !myTurn())) return; // los últimos diez segundos, un golpe por segundo; en el móvil, solo a quien le toca
  const b = c.lastChild; if (b.animate) b.animate([{ transform: 'scale(1.45)' }, { transform: 'scale(1)' }], { duration: 420, easing: 'ease-out' }); if (s > 0) play('tic', s <= 3); else play('fuera'); if (!tv && s <= 5) buzz(s ? 45 : [90, 60, 90]);
}
setInterval(pintaReloj, 200);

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
  const l = U.lob, S = l.seats, boss = l.me === S.findIndex(x => !x.bot), mc = S[l.me] ? S[l.me].color : -1, eq = l.opt.teams, n = S.length;
  const chip = i => '<button style="background:' + PCOL[i].c + '" aria-label="' + PCOL[i].n + '" data-a="col:' + i + '" class="' + (i === mc ? 'on' : '') + '" ' + (i !== mc && S.some(x => x.color === i) ? 'disabled' : '') + '></button>';
  const li = (x, i) => '<li>' + sw(x.color) + '<span>' + esc(x.name) + (x.bot ? ' (bot)' : i === l.me ? ' (tú)' : '') + (x.on ? '' : ', sin conexión') + '</span>' + (boss && i !== l.me ? '<button data-a="drop:' + i + '" aria-label="Quitar a ' + esc(x.name) + '">' + icon('x') + '</button>' : '') + '</li>';
  const gente = eq ? TEAMS[eq].map((c, t) => '<div class="eqb" style="--e:' + ECOL[t] + '"><h3>' + icon(EIC[t]) + 'Equipo ' + TEAM_NAME[t] + '</h3><ul>' + S.map((x, i) => (c.indexOf(x.color) >= 0 ? li(x, i) : '')).join('') + '</ul><div class="cols n' + c.length + '">' + c.map(chip).join('') + '</div></div>').join('') + '<p class="dim">Toca un color libre para cambiar de equipo.</p>' + (boss ? '<button class="btn wide" data-a="rep">Repartir al azar</button>' : '')
    : '<h3>Tu color</h3><div class="cols">' + PCOL.map((c, i) => chip(i)).join('') + '</div><h3>Jugadores</h3><ul>' + S.map(li).join('') + '</ul>';
  const falta = eq && !l.per ? (TEAM_N[eq].indexOf(n) >= 0 ? 'Los equipos no están igualados. Cambiad de color o repartid al azar.' : (k => 'Sois ' + n + '. Para ' + (eq === 2 ? '2 equipos iguales' : eq + ' parejas') + (k ? ' hacen falta ' + k + ': añade bots.' : ' tenéis que ser ' + TEAM_N[eq][0] + '.'))(TEAM_N[eq].filter(x => x > n)[0])) : '';
  page(scene() + '<div class="lob"><h1>Mesa <span class="cd">' + esc(l.code) + '</span></h1><p>' + (boss ? 'Tú mandas: empieza cuando estéis todos.' : 'Esperando a que empiece ' + esc((S.filter(x => !x.bot)[0] || {}).name || '') + '.') + '</p>' + gente +
    (boss ? '<button class="btn wide" data-a="bot" ' + (n >= MAX_J ? 'disabled' : '') + '>Añadir bot</button><h3>Equipos</h3>' + seg('oe', eq, [[0, 'Sin equipos'], [2, '2 equipos'], [3, '3 parejas'], [4, '4 parejas']]) + '<h3>Puntos para ganar' + (eq ? ', por equipo' : '') + '</h3>' + seg('ot', l.opt.len, LENS(l.metas)) + '<h3>Casillas de la isla</h3>' + seg('os', l.size || 3, [[2, '19, pequeña'], [3, '37, mediana'], [4, '61, grande']]) + '<h3>Tiempo por turno</h3>' + seg('oc', l.opt.timer, TIEMPOS.map(n => [n, n ? n + ' s' : 'Sin límite'])) + (falta ? '<p class="falta">' + falta + '</p>' : '') + '<button class="btn go wide" data-a="start" ' + (n < 2 || falta ? 'disabled' : '') + '>Empezar</button>' : (falta ? '<p class="falta">' + falta + '</p>' : '')) + '<button class="btn wide" data-a="help">' + icon('rollo') + 'Cómo se juega</button><div style="text-align:center">' + (boss ? '<button class="lnk" data-a="tson">Tele: ' + SON[l.son === undefined ? 2 : l.son].toLowerCase() + '</button>' : '') + '<button class="lnk" data-a="quit">Salir</button></div></div><div id="veil">' + (U.sheet ? wrap(sheetHTML(U.sheet)) : '') + '</div>'); cache = {};
}
// Dirección para el QR. Si esta pantalla abre el juego como «localhost», un móvil no podría usarla: hace falta &web= o no se enseña
const WEB = window.VB_URL || (GO && /^https?:\/\//.test(GO.web || '') ? GO.web.split('#')[0] : /^(localhost|127\.|\[::1\])/.test(location.hostname) ? '' : location.href.split('#')[0]);
const link = () => WEB + '#' + T.code;
const slideHTML = x => pic(x[0], x[3]) + '<span><b>' + x[1] + '</b><small>' + x[2] + '</small></span>';
const diapo = () => { // de vez en cuando, cómo va el ranking
  const R = (U.rank || []).filter(f => f.g > 0), C = R.filter(f => f.k), y = l => l.slice(0, -1).join(', ') + (l.length > 1 ? ' y ' : '') + l[l.length - 1], vic = n => n + (n === 1 ? ' victoria' : ' victorias');
  if (C.length && slide % 4 === 3) return ['i_coronaxl', (C.length > 1 ? 'Campeones: ' : 'Campeón: ') + y(C.map(f => esc(f.n))), (C.length > 1 ? 'Llevan ' : 'Lleva ') + vic(C[0].g) + ' en ' + C[0].j + (C[0].j === 1 ? ' partida.' : ' partidas.') + (R.length > C.length ? ' Detrás, ' + y(R.slice(C.length, C.length + 3).map(f => esc(f.n) + ' con ' + f.g)) + '.' : ''), 'ico'];
  const L = SLIDES.concat(T && T.opt.teams ? [['e_levas', 'Por equipos', 'No podéis atacaros entre compañeros. Podéis pasaros recursos sin dar nada a cambio, construir desde los caminos del otro y atacar con las tropas de su base.']] : []); return L[slide % L.length];
};
setInterval(() => { slide++; const e = $('sld'); if (e) e.innerHTML = slideHTML(diapo()); }, 7000);
function lobbyTV() {
  musica('sala');
  const q = qrcode(0, 'M'); q.addData(link()); q.make(); const n = q.getModuleCount(); let d = ''; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += 'M' + x + ' ' + y + 'h1v1h-1z';
  const st = { ok: '', wait: 'Conectando…', off: 'Sin internet. Reintentando…', taken: 'Otra mesa está usando este código. Ciérrala o recarga la página.', nortc: 'El navegador de esta tele no permite la conexión. Usa un ordenador por HDMI o envía la pantalla.' }[U.net || 'wait'];
  const eq = T.opt.teams, hueco = x => (x ? '<div>' + (campeon(x) ? pic('i_coronaxl', 'cpn') : '') + pic('i_sold' + x.color) + '<span>' + esc(x.name) + '</span></div>' : '<div class="e">Sitio libre</div>');
  const lbH = scene() + '<div class="lobby"><div class="qr' + (WEB ? '' : ' noqr') + '">' + (WEB ? '' : pic('fort0')) + '<svg viewBox="-1 -1 ' + (n + 2) + ' ' + (n + 2) + '" shape-rendering="crispEdges"><path d="' + d + '" fill="#1a1512"/></svg><b>' + T.code + '</b></div><div class="rt">' + logo() + '<p>' + (!WEB ? 'Entra desde la app.' : GO ? 'Entra desde la app o apunta con la cámara del móvil.' : 'Apunta con la cámara del móvil para entrar.') + (st ? ' <strong style="color:var(--gold)">' + st + '</strong>' : '') + (U.mudo && snd.on ? ' <strong style="color:var(--gold)">Pulsa OK en el mando para oír la música.</strong>' : '') + '</p><div class="st' + (eq ? ' eq' + eq : '') + '">' + (eq ? TEAMS[eq].map((c, t) => { const l = T.seats.filter(x => c.indexOf(x.color) >= 0); return '<section style="--e:' + ECOL[t] + '"><h3>' + icon(EIC[t]) + TEAM_NAME[t] + '</h3>' + c.map((_, k) => hueco(l[k])).join('') + '</section>'; }).join('') : PCOL.map((_, i) => hueco(T.seats[i])).join('')) + '</div><p>' + (T.seats.length < 2 ? 'Hacen falta al menos 2.' : eq && !U.lob.per ? 'Los equipos tienen que ser iguales.' : 'El primero en entrar da la salida desde su móvil.') + ' Isla de ' + { 2: 19, 3: 37, 4: 61 }[U.lob.size] + ' casillas, gana ' + (eq ? 'el equipo que' : 'quien') + ' llegue a ' + U.lob.metas[T.opt.len] + '.</p><div class="sld" id="sld">'; page(lbH + slideHTML(diapo()) + '</div>' + (APP ? '<button class="lnk" data-a="quit">Salir</button>' : '') + '</div></div>', lbH); cache = {};
}
// Lo que ocupa un nombre, para que quepa entero en su placa
let lapiz = null; const ancho = n => { if (!lapiz) { lapiz = document.createElement('canvas').getContext('2d'); lapiz.font = '800 100px "Alegreya Sans","Trebuchet MS",sans-serif'; } return Math.max(1, lapiz.measureText(n).width / 100); };
function paintTV() {
  const R = U.v; if (R.phase === 'over' && !busy() && !queue.length) return finish(); if (R.phase !== 'over') musica('mapa');
  if (!$('pcs')) { watch(); cache = {}; boardKey = ''; app.innerHTML = '<div class="tvg">' + MAP + '<div class="col l" id="cl"></div><div class="col r" id="cr"></div><div class="who" id="who"></div><div id="clk"></div><div class="eqs" id="eqs"></div><div class="rnd" id="rnd"></div><div class="lg" id="lg"></div><div class="ft" id="ft"></div><div id="ofr"></div></div></div><div id="pop" class="pop"></div>' + OVER + '</div>'; }
  board(); const v = bv(), c = v.players[v.cur], half = Math.ceil(v.order.length / 2);
  put('who', '<i style="background:' + PCOL[c.color].c + '"></i>' + (v.phase === 'setup' ? esc(c.name) + ' elige sitio' : 'Turno de ' + esc(c.name)));
  put('rnd', v.phase === 'setup' ? pic('e_levas', 'ban') + '<div><h2>Fundación</h2><p>Dos aldeas por casa, y las dos dan materiales. La primera es la capital.</p></div>' : v.event ? pic('e_' + v.event, 'ban') + '<div><h2>' + EVENTS[v.event].n + '</h2><p>' + EVENTS[v.event].d + '</p></div>' : pic('e_humildes', 'ban') + '<div><h2>Primera ronda</h2><p>Los ataques empiezan en la ronda ' + (TRUCE_ROUNDS + 1) + '.</p></div>');
  put('eqs', v.team ? v.order.slice(0, v.nteam).map(i => v.team[i]).map(t => '<span class="' + (v.team[v.cur] === t && v.phase !== 'over' ? 'on' : '') + '" style="--e:' + ECOL[t] + '">' + icon(EIC[t]) + '<em>' + TEAM_NAME[t] + '</em><b>' + teamPoints(v, t, false) + '</b></span>').join('') : '');
  if (v.team) { const e = $('eqs'), w = $('who').offsetWidth; e.className = 'eqs t' + v.nteam + (v.players.some(p => ancho(p.name) > 4.7) ? ' corto' : ''); e.style.setProperty('--w', (w / 2) + 'px'); }
  if (!v.team) $('clk').style.left = ($('who').getBoundingClientRect().right + parseFloat(getComputedStyle(document.documentElement).fontSize) * 1.1) + 'px'; // el reloj, a la derecha del turno; por equipos ahí están sus puntos, y va abajo, junto al evento
  const plate = i => { const p = v.players[i], n = R.players[i], st = (k, x, on, ojo) => '<span class="' + (on ? 'on' : ojo ? 'ojo' : '') + '">' + icon(k) + '<b>' + x + '</b></span>'; return '<div id="pl' + i + '" class="pl ' + (v.cur === i && v.phase !== 'over' ? 'cur ' : '') + (n.on ? '' : 'off') + (v.team ? ' eq' : '') + '" style="--c:' + PCOL[p.color].c + (v.team ? ';--e:' + ECOL[v.team[i]] : '') + '"><div class="em">' + pic('i_sold' + p.color) + '</div>' + (campeon(T.seats[i]) ? pic('i_coronaxl', 'cpn') : '') + '<div class="nm" style="font-size:' + Math.max(1.2, Math.min(1.95, 8.1 / ancho(p.name))).toFixed(2) + 'rem">' + esc(p.name) + '</div><div class="vp">' + icon('punto') + '<b>' + p.pts + '</b></div><div class="st5">' + st('madera', p.nHand, 0, p.nHand > HAND_LIMIT) + st('carta', p.nCards) + st('tropa', p.troops) + st('camino', p.road, v.titles.calzada === i) + st('espadas', p.wins, v.titles.guerra === i) + '</div></div>'; };
  // Con dos equipos, cada uno a un lado; por parejas, cada una en su fila
  const izq = v.nteam === 2 ? v.order.filter(i => v.team[i] === v.team[v.order[0]]) : v.order.slice(0, half); put('cl', izq.map(plate).join('')); put('cr', v.order.filter(i => izq.indexOf(i) < 0).map(plate).join('')); $('cl').className = 'col l' + (half > 3 ? ' n4' : ''); $('cr').className = 'col r' + (half > 3 ? ' n4' : '');
  put('lg', v.log.filter(l => !/^Ronda \d/.test(l.t)).slice(-3).reverse().map(l => '<p' + (l.p !== null && l.p !== undefined ? ' style="--c:' + PCOL[v.players[l.p].color].c + '" class="c"' : '') + '>' + esc(l.t) + '</p>').join(''));
  put('ft', '<span>' + (v.round ? 'Ronda ' + v.round + ' · ' : '') + 'Gana con ' + v.target + '</span><span>' + (U.net === 'ok' ? 'Mesa ' + T.code : 'Reconectando…') + '</span><button data-a="son">' + (U.mudo && snd.on ? 'Pulsa para oír' : SON[sonN()]) + '</button>' + (APP ? '<button data-a="bye">' + (Date.now() - (U.bye || 0) < 5000 ? '¿Seguro?' : 'Salir') + '</button>' : ''));
  if (!vb) layout(); // ya con los paneles puestos
  const Z = R.phase === 'bet' && !queue.length ? R.bet : null, lz = Z && ((k, i, im) => { const w = k === 'a' ? Z.w : 1 - Z.w; return '<div class="lz" style="--c:' + (i === null ? '#c3202f' : PCOL[R.players[i].color].c) + '">' + pic(im, 'sol') + '<div><b>' + (i === null ? 'Dragón' : esc(R.players[i].name)) + '</b><p>' + Math.round(w * 100) + ' %, paga ' + premio(Z, k) + '</p><div class="rs">' + Z.can.filter(j => Z.on[j] && Z.on[j].k === k).map(j => '<span style="--c:' + PCOL[R.players[j].color].c + '">' + esc(R.players[j].name) + icon(Z.on[j].r) + '</span>').join('') + '</div></div></div>'; });
  const t = R.trade; put('ofr', Z ? '<div class="of apt"><h3>¿Quién gana? Apostad en el móvil</h3><div class="ap">' + lz('a', Z.p, 'i_sold' + R.players[Z.p].color) + '<em>' + icon('espadas') + '</em>' + (Z.def === null ? lz('d', null, 'i_dragon') : lz('d', Z.def, (R.B[Z.a.to].lv === 2 ? 'fort' : 'aldea') + R.players[Z.def].color)) + '</div><div class="tpo"><i id="btb"></i></div><p class="fal">' + (l => (l.length ? 'Falta' + (l.length > 1 ? 'n ' : ' ') + l.map(i => esc(R.players[i].name)).join(', ') : '&nbsp;'))(faltan(R)) + '</p></div>' : t ? '<div class="of" style="--c:' + PCOL[R.players[t.p].color].c + '">' + pic('i_sold' + R.players[t.p].color, 'sol') + '<div><b>' + esc(R.players[t.p].name) + ' ' + (t.to === undefined ? 'ofrece un trato' : (total(t.give) ? 'propone un cambio a ' : 'le pide a ') + esc(R.players[t.to].name)) + '</b><p>' + (total(t.give) ? 'Da ' + show2(t.give) + ' <em>' + icon('trato') + '</em> Pide ' : '') + show2(t.want) + '</p><div class="rs">' + R.players.map((q, i) => (i === t.p || (t.to !== undefined && i !== t.to) ? '' : '<span class="' + (t.ans[i] === undefined ? '' : t.ans[i] ? 'si' : 'no') + '" style="--c:' + PCOL[q.color].c + '">' + esc(q.name) + (t.ans[i] === undefined ? '…' : icon(t.ans[i] ? 'ok' : 'x')) + '</span>')).join('') + '</div></div></div>' : '');
}
const show2 = o => RES.filter(r => o[r]).map(r => '<strong>' + o[r] + '</strong>' + icon(r)).join(' ');
// El móvil no se adelanta: mientras la tele repite la jugada y corona a quien gana, espera. Si la tele no contesta, a los 25 segundos lo enseña igual
function miraTele() {
  if (U.lob && U.lob.fin) return false; if (U.finV !== U.v.id) { U.finV = U.v.id; U.finH = Date.now(); setTimeout(() => { if (U.role === 'pad' && U.v) paint(); }, 25200); } if (Date.now() - U.finH > 25000) return false;
  page(scene() + '<div class="fin mira">' + pic('i_coronaxl', 'cro') + '<h1>Fin de la partida</h1><p>Mirad la tele: ahora sale quién se lleva la corona.</p><div id="reaf"></div></div>'); put('reaf', reHTML()); cache = {}; boardKey = ''; return true;
}
function finish() {
  if (staged()) musica('victoria');
  const v = U.v, eq = v.team, tot = i => points(v, i, true).total, tv = U.role === 'tv', boss = U.role === 'solo' || (U.role === 'pad' && U.lob && U.lob.me === U.lob.seats.findIndex(x => !x.bot));
  const fila = i => { const p = points(v, i, true); return '<tr class="' + (won(v, i) ? 'gn' : '') + '"><td>' + sw(v.players[i].color) + esc(v.players[i].name) + '<small>' + [['aldeas', 'aldeas'], ['fortalezas', 'fortalezas'], ['misiones', 'misiones'], ['titulos', 'títulos'], ['templo', 'templo'], ['dragon', 'dragón'], ['reliquias', 'reliquias']].filter(k => p[k[0]]).map(k => k[1] + ' ' + p[k[0]]).join(', ') + '</small></td><td>' + p.total + '</td></tr>'; };
  const orden = l => l.sort((a, b) => won(v, b) - won(v, a) || tot(b) - tot(a)), todos = v.players.map((_, i) => i);
  const tabla = eq ? TEAMS[v.nteam].map((_, t) => t).sort((a, b) => (b === eq[v.winner]) - (a === eq[v.winner]) || teamPoints(v, b, true) - teamPoints(v, a, true)).map(t => '<tr class="et" style="--e:' + ECOL[t] + '"><td>' + icon(EIC[t]) + 'Equipo ' + TEAM_NAME[t] + '</td><td>' + teamPoints(v, t, true) + '</td></tr>' + orden(todos.filter(i => eq[i] === t)).map(fila).join('')).join('') : orden(todos).map(fila).join('');
  const titulo = eq ? (v.me >= 0 && won(v, v.me) ? 'Tu equipo gana la corona' : 'El equipo ' + TEAM_NAME[eq[v.winner]] + ' gana la corona') : v.winner === v.me ? 'Has ganado la corona' : esc(v.players[v.winner].name) + ' gana la corona';
  const A = awards(v), pr = '<h2>Premios</h2><div class="prs">' + A.map((x, k) => '<div class="pr' + (x.p === v.me ? ' mio' : '') + '" style="--c:' + PCOL[v.players[x.p].color].c + ';animation-delay:' + (tv ? 1.2 + k * 1.25 : .3 + k * .15).toFixed(2) + 's">' + pic(x.ic) + '<span><b>' + x.n + '</b><em>' + esc(v.players[x.p].name) + '</em><small>' + x.d + '</small></span></div>').join('') + '</div>';
  page(scene() + '<div class="fin' + (tv ? ' dos' : '') + (v.players.length > 6 ? ' ocho' : '') + '" id="fin">' + pic('i_coronaxl', 'cro') + '<h1>' + titulo + '</h1><div class="fa"><table class="tab">' + tabla + '</table></div><div class="fb"><div class="prem">' + pr + '</div><div class="rank" id="rank"></div></div>' + (U.role === 'pad' ? '<div id="reaf"></div>' : '') +
    (boss ? '<button class="btn go" data-a="again">Otra partida</button>' : '') + (U.role !== 'tv' || APP ? '<button class="lnk" data-a="quit">Salir</button>' : '') + '</div>'); if ($('reaf')) put('reaf', reHTML()); const rk = $('rank'), rh = rankHTML(); if (rk.dataset.h !== rh) { rk.dataset.h = rh; rk.innerHTML = rh; } cache = {}; boardKey = '';
  if (tv && U.finD !== v.id) { // en la tele salen de uno en uno, y luego se alternan con el ranking
    U.finD = v.id; setTimeout(sync); A.forEach((x, k) => setTimeout(() => { if ($('fin')) play('premio', k); }, 1200 + k * 1250)); clearInterval(U.finT);
    U.finT = setInterval(() => { const f = $('fin'); if (!f) return clearInterval(U.finT); f.classList.toggle('rk', !!(U.rank && U.rank.length) && !f.classList.contains('rk')); }, 13000);
  }
}

/* ---------- toques ---------- */
const mejorBase = (v, o, to) => mine(v, o).filter(x => targets(v, x).indexOf(to) >= 0).sort((a, b) => power(v, b, v.B[b].tr) - power(v, a, v.B[a].tr))[0]; // el asentamiento de ese jugador que mejor ataca a otro
const fight = (from, to, hunt) => { U.pick = null; U.sheet = { k: 'fight', from, to, hunt, n: hunt ? U.v.B[from].tr : caben(U.v, from, to) }; paint(); };
const nave = (to, from) => { U.pick = null; U.sheet = { k: 'nav', to, from: from === undefined ? proa(to) : from }; paint(); };
function pickTarget(from) {
  const v = U.v, vs = targets(v, from), hx = canHunt(v, from) ? [v.dragon] : [];
  choose({ ask: 'Elige a quién atacas', verts: vs, hexes: hx, ok: 'Atacar aquí', on: k => k[0] === 'h' ? fight(from, null, true) : fight(from, +k.slice(1)) });
}
const aim = (from, to) => { U.pick = null; U.sheet = { k: 'aim', from, to }; paint(); };
const gunTarget = from => choose({ ask: '¿A quién disparas?', verts: shootable(U.v, from), ok: 'Apuntar aquí', on: k => aim(from, +k.slice(1)) });
const CMD = {
  close: () => { U.sheet = null; }, noturn: () => { toast(myTurn() ? (U.v.phase === 'bet' ? 'Espera a que se cierren las apuestas.' : 'Primero tira los dados.') : 'Todavía no es tu turno.'); }, s: k => { U.sheet = k === 'trade' ? { k, tab: U.v.team ? 'e' : 'j', to: mates(U.v, me())[0], give: {}, want: {}, g: null, w: null } : { k }; }, mine: () => { U.sheet = { k: 'mine', keep: 1 }; }, menu: () => { U.sheet = { k: 'menu', keep: 1 }; }, event: () => { U.sheet = { k: 'event', keep: 1 }; }, help: c => { U.sheet = { k: 'help', c: c || 'meta', keep: 1 }; if (U.scr === 'home') { $('veil').innerHTML = wrap(sheetHTML(U.sheet)); return 1; } },
  chap: c => { U.sheet.c = c; if (U.scr === 'home') $('veil').innerHTML = wrap(sheetHTML(U.sheet)); else paint(); const q = document.querySelector('.sheet'); if (q) q.scrollTop = 0; const o = document.querySelector('.chap .on'); if (o && o.parentNode.scrollTo) o.parentNode.scrollTo(o.offsetLeft - 60, 0); return 1; }, hm: k => { U.home = k; home(); return 1; },
  tipok: k => { U.tips.push(k); ls.set('vb-tips', U.tips.join(',')); }, tiprule: (k, c) => { CMD.tipok(k); CMD.help(c); },
  rival: i => { U.sheet = { k: 'rival', i: +i, keep: 1 }; },
  nb: n => { U.nb = +n; home(); return 1; }, eq: n => { U.eq = +n; home(); return 1; }, len: n => { U.len = +n; home(); return 1; }, sz: n => { U.size = +n; home(); return 1; }, os: n => { N.send({ t: 'opt', size: +n }); }, solonew: () => { solo(); return 1; }, soloold: () => { solo(saved('solo')); return 1; }, tvnew: () => { table(); return 1; }, tvold: () => { table(saved('tv')); return 1; },
  quit: () => { quit(); if (APP) leave(); return 1; }, leave: () => { leave(); return 1; }, bye: () => { if (Date.now() - (U.bye || 0) < 5000) { U.bye = 0; return CMD.quit(); } U.bye = Date.now(); setTimeout(paint, 5100); }, enter: () => { if (GO && GO.nombre) join(undefined, true); else { U.home = 'join'; home(); } return 1; }, tvforce: () => { table(U.park.old ? saved('tv') : null, true); return 1; }, seat: i => { join(+i); return 1; },
  reac: () => { U.reac = !U.reac; }, re: k => { if (Date.now() < reT) return; U.reac = false; U.ultR = k; reT = Date.now() + CADA; setTimeout(() => { if (U.scr === 'play') { if ($('rea')) put('rea', reHTML()); if ($('reaf')) put('reaf', reHTML()); } }, CADA + 30); if (U.role === 'solo') T.reac(0, k); else { play('reac', k); if (!N || !N.send({ t: 'r', k })) toast('Sin conexión con la tele. Reconectando…'); } },
  roll: () => { send({ t: 'roll' }); }, end: () => { U.sheet = null; send({ t: 'end' }); },
  fit: () => { if (U.pick) { if (vb) vb = null; else fit(U.pick); return; } U.all = vb ? U.all : !U.all; vb = null; }, nopick: () => { U.pick = null; vb = null; }, okpick: () => { const p = U.pick; if (!p || !p.sel) return; const k = p.sel; U.pick = null; vb = null; p.on(k); },
  b: k => { if (k === 'carta') { U.sheet = { k: 'cards' }; send({ t: 'build', k }); return; } const sp = spots(k), e = k === 'camino'; const o = { b: k, no: casi(k), nada: !sp.length, ask: !sp.length ? 'No hay sitio. Toca una cruz y verás por qué' : k === 'camino' ? 'Elige un tramo' : k === 'tropa' ? '¿Dónde reclutas?' : 'Elige el sitio', ok: k === 'tropa' ? 'Reclutar aquí' : 'Construir aquí', on: x => send({ t: 'build', k, at: +x.slice(1) }) }; o[e ? 'edges' : 'verts'] = sp; if (sp.length === 1) o.pre = (e ? 'e' : 'v') + sp[0]; choose(o); if (o.pre) { U.pick.sel = o.pre; } },
  sa: k => { const at = U.sheet.v; U.sheet = null; send({ t: 'build', k, at }); },
  atk: () => { const a = attackers(U.v, me()); if (a.length === 1) pickTarget(a[0]); else choose({ ask: '¿Desde dónde atacas?', verts: a, ok: 'Desde aquí', on: k => pickTarget(+k.slice(1)) }); },
  af: v => { pickTarget(+v); }, ao: (v, o) => { const f = mejorBase(U.v, o === undefined ? me() : +o, +v); if (f !== undefined) fight(f, +v); },
  fn: d => { U.sheet.n = Math.max(1, Math.min(U.sheet.hunt ? U.v.B[U.sheet.from].tr : caben(U.v, U.sheet.from, U.sheet.to), U.sheet.n + +d)); }, fight: () => { const s = U.sheet; U.sheet = null; send(s.hunt ? { t: 'hunt', from: s.from, n: s.n } : { t: 'attack', from: s.from, to: s.to, n: s.n }); },
  gun: () => { const l = guns(U.v, me()).filter(x => shootable(U.v, x).length); if (l.length === 1) gunTarget(l[0]); else choose({ ask: '¿Qué cañón disparas?', verts: l, ok: 'Este', on: k => gunTarget(+k.slice(1)) }); }, gf: v => { gunTarget(+v); }, gt: v => { const f = guns(U.v, me()).filter(x => shootable(U.v, x).indexOf(+v) >= 0)[0]; if (f !== undefined) aim(f, +v); }, boom: () => { const s = U.sheet; U.sheet = null; send({ t: 'shoot', from: s.from, to: s.to }); },
  nav: v => { const f = v === undefined ? undefined : +v; choose({ ask: '¿Qué barco atacas?', ships: abordables(U.v, me()), ok: 'Abordar este', on: k => nave(+k.slice(1), f) }); }, nt: v => { nave(+v); }, navok: () => { const s = U.sheet; U.sheet = null; send({ t: 'abordar', from: s.from, to: s.to }); },
  apk: k => { apuesta().k = k; }, apr: q => { apuesta().r = q; }, apno: () => { send({ t: 'bet', no: 1 }); }, apok: () => { const a = apuesta(); if (a.k) send({ t: 'bet', k: a.k, r: a.r }); },
  mv: () => { const v = U.v, m = me(); choose({ ask: '¿De dónde sale la tropa?', verts: mine(v, m).filter(x => v.B[x].tr && legalMove(v, m, x).length), ok: 'Desde aquí', on: a => { const from = +a.slice(1), go = () => choose({ ask: 'Quedan ' + U.v.B[from].tr + '. ¿A dónde va?', verts: legalMove(U.v, m, from), ok: 'Mover 1 tropa', on: b => { send({ t: 'move', from, to: +b.slice(1) }); if (U.role === 'solo' && U.v.B[from].tr && legalMove(U.v, m, from).length) go(); } }); go(); } }); },
  ref: v => { const m = me(), l = mine(U.v, m).filter(f => U.v.B[f].tr && legalMove(U.v, m, f).indexOf(+v) >= 0), go = from => send({ t: 'move', from, to: +v }); if (l.length === 1) { U.sheet = null; go(l[0]); } else choose({ ask: '¿De dónde sale la tropa?', verts: l, ok: 'Desde aquí', on: k => go(+k.slice(1)) }); },
  pasa: i => { CMD.s('trade'); U.sheet.to = +i; }, pasaa: i => { U.sheet.to = +i; U.sheet.want = {}; }, pasaok: () => { const s = U.sheet; U.sheet = null; send(total(s.want) ? { t: 'offer', to: s.to, give: s.give, want: s.want } : { t: 'gift', to: s.to, res: s.give }); },
  card: id => {
    const v = U.v, m = me(), c = P().cards.filter(x => x.id === +id)[0]; if (!c) return; const go = o => { U.sheet = null; send(Object.assign({ t: 'card', id: c.id }, o)); };
    if (c.k === 'mercenarios') choose({ ask: '¿Dónde llegan los mercenarios?', verts: legalTroop(v, m), ok: 'Aquí', on: k => go({ at: +k.slice(1) }) });
    else if (c.k === 'rayo') { const l = Object.keys(v.B).map(Number).filter(x => !ally(v, v.B[x].o, m) && v.B[x].tr); if (l.length) choose({ ask: '¿Dónde cae el rayo?', verts: l, ok: 'Lanzar rayo', on: k => go({ at: +k.slice(1) }) }); else toast('Ningún rival tiene tropas.'); }
    else if (c.k === 'incendio') { const l = burnable(v, m); if (l.length) choose({ ask: '¿Qué camino quemas?', edges: l, ok: 'Quemar', on: k => go({ at: +k.slice(1) }) }); else toast('No hay caminos que quemar.'); }
    else if (c.k === 'traicion') { const l = traidores(v, m); if (l.length) choose({ ask: '¿Qué tropa se pasa a tu bando?', verts: l, ok: 'Que cambie de bando', on: k => go({ at: +k.slice(1) }) }); else toast(legalTroop(v, m).length ? 'Ningún rival tiene tropas.' : 'No te cabe ni una tropa más.'); }
    else if (c.k === 'gigante') { const l = aplastables(v, m); if (l.length) choose({ ask: '¿Qué fortaleza destruye el gigante?', verts: l, ok: 'Destruirla', on: k => go({ at: +k.slice(1) }) }); else toast('Ningún rival tiene una fortaleza que no sea su capital.'); }
    else if (c.k === 'espia') { const l = v.players.map((_, i) => i).filter(i => !ally(v, i, m) && v.players[i].nHand); if (l.length) U.sheet = { k: 'who', t: '¿A quién espías?', list: l, go: i => go({ who: i }) }; else toast('Nadie tiene recursos.'); }
    else if (c.k === 'cosecha') U.sheet = { k: 'res2', res: [], go };
    else if (c.k === 'silbato') { U.sheet = null; vb = null; U.pick = dragonPick((hex, victim) => go({ hex, victim })); }
    else go({});
  },
  r2: r => { const s = U.sheet; if (s.res.length === 2) s.res.shift(); s.res.push(r); }, r2ok: () => { U.sheet.go({ res: U.sheet.res }); }, who: i => { const s = U.sheet; U.sheet = null; s.go(+i); },
  tt: k => { const s = U.sheet; if ((s.tab === 'e') !== (k === 'e')) { s.give = {}; s.want = {}; } s.tab = k; }, bg: r => { U.sheet.g = r; if (U.sheet.w === r) U.sheet.w = null; }, bw: r => { U.sheet.w = r; }, bank: () => { const s = U.sheet; send({ t: 'bank', give: s.g, get: s.w }); s.g = s.w = null; },
  tg: (r, d) => { const o = U.sheet.give; o[r] = Math.max(0, Math.min(P().hand[r], (o[r] || 0) + +d)); }, tw: (r, d) => { const s = U.sheet, o = s.want; o[r] = Math.max(0, Math.min(s.tab === 'e' ? U.v.players[s.to].hand[r] : 9, (o[r] || 0) + +d)); },
  offer: () => { const s = U.sheet; U.sheet = null; send({ t: 'offer', give: s.give, want: s.want }); }, ans: y => { send({ t: 'answer', yes: y === '1' }); }, deal: i => { send({ t: 'deal', with: +i }); }, nodeal: () => { send({ t: 'nodeal' }); },
  di: (r, d) => { if (+d > 0 && total(U.dis) >= U.v.need[me()]) return; U.dis[r] = Math.max(0, Math.min(P().hand[r], (U.dis[r] || 0) + +d)); }, discard: () => { send({ t: 'discard', res: U.dis }); }, loot: k => { send({ t: 'loot', k }); },
  son: () => { if (U.role === 'pad') ponSon(snd.on ? 0 : 2); else if (!U.mudo) ponSon((sonN() + 2) % 3); }, tson: () => { N.send({ t: 'son' }); }, fast: () => { U.fast = !U.fast; ls.set('vb-rap', U.fast ? '1' : '0'); const o = saved('solo'); if (o) solo(o); return 1; },
  skip: () => { N.send({ t: 'skip' }); U.sheet = null; }, col: i => { N.send({ t: 'color', c: +i }); }, bot: () => { N.send({ t: 'bot' }); }, drop: i => { N.send({ t: 'drop', i: +i }); }, start: () => { N.send({ t: 'start' }); }, ot: n => { N.send({ t: 'opt', len: +n }); }, oe: n => { N.send({ t: 'opt', teams: +n }); }, rep: () => { N.send({ t: 'reparte' }); }, oc: n => { N.send({ t: 'opt', timer: +n }); },
  again: () => { if (U.role === 'solo') { quit(); return 1; } N.send({ t: 'again' }); },
};
// El dedo no es exacto: vale la marca más cercana. Si lo que se toca es un sitio que no vale, se explica por qué
function apunta(x, y) {
  const v = U.v, g = G(v), P = U.pick, W = world(v), r = $('world').getBoundingClientRect(), s = r.width / W[0], mx = (x - r.left) / s - W[0] / 2, my = (y - r.top) / s - W[1] / 2, dedo = 28 / s;
  const lejos = { v: i => { const p = vpos(v, i), d = Math.hypot(p.x - mx, p.y - my); return v.B[i] ? Math.min(d, Math.hypot(p.x - mx, p.y - .4 - my)) : d; }, h: i => { const p = hpos(v, i); return Math.hypot(p.x - mx, p.y - my); }, s: i => { const p = amarre(v, i); return Math.hypot(p.x - mx, p.y - .2 - my); }, e: i => { const a = vpos(v, g.edges[i].a), b = vpos(v, g.edges[i].b), dx = b.x - a.x, dy = b.y - a.y, t = Math.max(.15, Math.min(.85, ((mx - a.x) * dx + (my - a.y) * dy) / (dx * dx + dy * dy))); return Math.hypot(a.x + dx * t - mx, a.y + dy * t - my); } };
  const cerca = (c, l) => l.reduce((m, i) => { const d = lejos[c](i); return d < m.d ? { c, i, d } : m; }, { c, i: -1, d: 1e9 }), hasta = c => (c === 'h' ? .95 : c === 's' ? Math.max(.8, dedo) : Math.max(.5, dedo));
  const M = [cerca('v', P.verts || []), cerca('e', P.edges || []), cerca('h', P.hexes || []), cerca('s', P.ships || [])].filter(m => m.d < hasta(m.c)).sort((a, b) => a.d - b.d)[0];
  if (P.b) { const o = P.b === 'camino' ? cerca('e', g.edges.map((_, i) => i)) : cerca('v', g.verts.map((_, i) => i)), no = o.d < hasta(o.c) && whyNot(v, me(), P.b, o.i); if (no && (!M || o.d < M.d - Math.min(.22, dedo * .4))) return toast(no); }
  if (!M) return; P.sel = M.c + M.i; buzz(15);
  if (s < 33) { const q = M.c === 's' ? amarre(v, M.i) : M.c === 'h' ? hpos(v, M.i) : vpos(v, M.c === 'v' ? M.i : g.edges[M.i].a); vb = [q.x - 3.2, q.y - 3.2, 6.4, 6.4]; } paint();
}
app.addEventListener('click', e => {
  wake(); if (window.VB_AWAKE) awake();
  if (U.role === 'pad' && pop && pop.type === 'dice') { const p = pop; setTimeout(() => { if (pop === p) nextPop(); }); } // un toque quita los dados
  if (U.reac && !e.target.closest('#rea,#reaf')) { U.reac = false; if ($('rea')) put('rea', reHTML()); if ($('reaf')) put('reaf', reHTML()); }
  if (U.role === 'solo' && running && !e.target.closest('#rea')) { show.skip(); if (!e.target.closest('#act,#top,.sheet')) return; }
  if (U.pick && U.v && !(staged() && busy()) && e.target.closest('#map') && !e.target.closest('button,.ask,.tip')) { if (!moved) apunta(e.clientX, e.clientY); return; }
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
  el.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; if (e.isPrimary) Object.keys(pt).forEach(i => { delete pt[i]; }); if (!Object.keys(pt).length) moved = false; pt[e.pointerId] = [e.clientX, e.clientY]; start(); });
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
window.VB = { U, get red() { return N; }, son: mesa, act, table: () => T, queue: () => queue.length + (pop || running ? 1 : 0), show, send, hint: i => botAct(T.g, i) };
cssArt(); (document.fonts && document.fonts.load ? Promise.all([document.fonts.load('800 33px "Alegreya Sans"', '8'), document.fonts.load('700 40px "Grenze Gotisch"', 'V')]) : Promise.resolve()).catch(() => {}).then(() => { if (U.v && $('ter')) paintTerrain($('ter'), U.v, U.role === 'tv'); });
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
