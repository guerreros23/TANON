// Motor de reglas de TANON. Sin pantalla ni red: solo estado + acciones.
export const VER = 10; // súbelo si cambian las reglas o los recursos: tele y móviles tienen que llevar la misma
export const RES = ['madera', 'piedra', 'trigo', 'oveja', 'mana'];
export const RNAME = { madera: 'Madera', piedra: 'Piedra', trigo: 'Trigo', oveja: 'Ovejas', mana: 'Maná' };
export const cuanto = (n, r) => (r === 'oveja' ? n + (n === 1 ? ' oveja' : ' ovejas') : n + ' de ' + RNAME[r].toLowerCase());
export const TERR = { bosque: 'madera', cantera: 'piedra', campo: 'trigo', prado: 'oveja', circulo: 'mana', guarida: null };
export const TNAME = { bosque: 'Bosque', cantera: 'Cantera', campo: 'Campos', prado: 'Prado', circulo: 'Círculo arcano', guarida: 'Guarida' };
export const COST = {
  camino: { madera: 1, piedra: 1 },
  aldea: { madera: 1, piedra: 1, trigo: 1, oveja: 1 },
  fortaleza: { trigo: 1, piedra: 2, oveja: 2 },
  tropa: { trigo: 1, oveja: 1 },
  carta: { madera: 1, trigo: 1, mana: 1 },
  barco: { madera: 2, oveja: 1 },
  muralla: { madera: 1, piedra: 2 },
  mercado: { madera: 2, trigo: 1 },
  torre: { piedra: 1, mana: 2 },
  cuartel: { madera: 1, oveja: 2 },
  canon: { madera: 1, piedra: 2, mana: 1 },
  templo: { piedra: 2, oveja: 1, mana: 2 },
};
export const EDIF = {
  muralla: { n: 'Muralla', d: '+2 al defender este asentamiento.' },
  mercado: { n: 'Mercado', d: 'Cambias con la banca 3 a 1. Con dos mercados, 2 a 1.' },
  torre: { n: 'Torre arcana', d: 'Ganas 1 de maná al empezar cada turno tuyo.' },
  cuartel: { n: 'Cuartel', d: '+1 al atacar desde aquí y caben 2 tropas más.' },
  canon: { n: 'Cañón', d: 'Dispara a rivales que están lejos. Cada disparo gasta 1 de piedra.' },
  templo: { n: 'Gran templo', d: '+1 punto. Solo puedes tener uno.' },
};
export const CARDS = {
  mercenarios: { n: 'Mercenarios', d: 'Pon 2 tropas gratis en un asentamiento tuyo.', w: 4, need: 'mine' },
  rayo: { n: 'Rayo', d: 'Elimina hasta 2 tropas de un asentamiento rival.', w: 3, need: 'troops' },
  incendio: { n: 'Incendio', d: 'Quema un camino rival que esté en un extremo.', w: 2, need: 'road' },
  espia: { n: 'Espía', d: 'Roba 2 recursos al azar a un rival.', w: 3, need: 'player' },
  cosecha: { n: 'Cosecha mágica', d: 'Coge los 2 recursos que quieras.', w: 3, need: 'res2' },
  silbato: { n: 'Silbato de hueso', d: 'Mueve el dragón y roba 1 recurso a quien moleste.', w: 3, need: 'dragon' },
  escudo: { n: 'Escudo arcano', d: 'Nadie puede atacarte hasta tu próximo turno.', w: 2, need: null },
  ingenieros: { n: 'Ingenieros', d: 'Construye 2 caminos gratis.', w: 3, need: null },
  traicion: { n: 'Traición', d: 'Una tropa rival se pasa a tu bando y va al asentamiento tuyo más cercano donde quepa.', w: 3, need: 'traidor' },
  reliquia: { n: 'Reliquia', d: 'Vale 1 punto en secreto. No se juega, se guarda.', w: 3, need: 'none' },
  gigante: { n: 'Gigante Palomo', d: 'Destruye una fortaleza rival que no sea capital, por lejos que esté.', w: 0, need: 'fort', rara: true }, // no va en el montón: sale una de cada GIGANTE_CADA
};
export const GIGANTE_CADA = 50;    // de cada cuántas cartas robadas sale, de media, un Gigante Palomo
export const EVENTS = {
  tormenta: { n: 'Tormenta', d: 'Los bosques no producen esta ronda.', no: 'madera' },
  sequia: { n: 'Plaga en los campos', d: 'Los campos no producen esta ronda.', no: 'trigo' },
  eclipse: { n: 'Eclipse', d: 'Los círculos arcanos no producen esta ronda.', no: 'mana' },
  corderos: { n: 'Año de corderos', d: 'Los prados producen el doble esta ronda.', x2: 'oveja' },
  luna: { n: 'Luna de maná', d: 'Los círculos arcanos producen el doble esta ronda.', x2: 'mana' },
  granero: { n: 'Año de bienes', d: 'Los campos producen el doble esta ronda.', x2: 'trigo' },
  feria: { n: 'Feria real', d: 'Todos cambian con la banca 2 a 1 esta ronda.' },
  tregua: { n: 'Tregua sagrada', d: 'Nadie puede atacar a otro jugador esta ronda.' },
  horda: { n: 'Horda de orcos', d: 'Quien tenga menos de 2 tropas pierde 2 recursos. Los demás ganan 1.' },
  levas: { n: 'Llamada a las armas', d: 'Cada capital recibe 1 tropa gratis.' },
  caravana: { n: 'Caravana perdida', d: 'Todos reciben 1 recurso al azar.' },
  vuelo: { n: 'El dragón alza el vuelo', d: 'El dragón cambia de sitio por su cuenta.' },
  humildes: { n: 'Favor de los humildes', d: 'Quien va último en puntos recibe 2 recursos.' },
  piratas: { n: 'Piratas a la vista', d: 'Cada barco tira un dado: con 1 o 2, se hunde. Con un cañón en su puerto, se salva.' },
};
export const MISSIONS = {
  arquitecto: { n: 'Arquitecto', d: 'Ten 3 edificios especiales distintos.' },
  guerrero: { n: 'Sangre y acero', d: 'Gana 3 combates, atacando o defendiendo.' },
  general: { n: 'Gran ejército', d: 'Ten 7 tropas a la vez.' },
  viajero: { n: 'Cinco tierras', d: 'Ten asentamientos junto a los 5 tipos de terreno y 4 asentamientos o más.' },
  senor: { n: 'Señor feudal', d: 'Ten 3 fortalezas.' },
  caminante: { n: 'Caminante', d: 'Ten un camino seguido de 6 tramos.' },
  conquistador: { n: 'Conquistador', d: 'Conquista una aldea rival.' },
  tesorero: { n: 'Cámara del tesoro', d: 'Termina tu turno con 8 recursos o más.' },
  hechicero: { n: 'Hechicero', d: 'Juega 2 cartas.' },
  mecenas: { n: 'Colono', d: 'Ten 5 asentamientos.' },
  cazador: { n: 'Matadragones', d: 'Vence al dragón una vez.' },
  mercader: { n: 'Mercader', d: 'Cierra 4 tratos con otros jugadores.' },
};
export const MISSION_PTS = 2;
export const TRUCE_ROUNDS = 2;     // rondas iniciales sin ataques
export const REACH = 3;            // alcance de un ataque, en tramos de camino
export const GUN_REACH = 6;         // alcance del cañón, en tramos: el doble que las tropas
export const GUN_HIT = 3, GUN_FULL = 6, GUN_WALL = 2; // con un dado: acierta, da de lleno y lo que resta la muralla
export const HAND_LIMIT = 8;       // con más, al salir un 7 se descarta la mitad
export const PORT_MAX = 2;         // cambios en puertos por turno
export const TARGETS = [10, 15, 20]; // puntos para ganar: corta, normal y larga
export const DRAGON_HP = 7;
export const TESORO_MAX = 10;      // recursos que caben en el tesoro del dragón: gana 1 por ronda y lo que se descarta con un 7
export const BODEGA = 3;           // tropas que lleva un barco cuando se ataca por mar
export const PIRATA = 2;           // con este número o menos, los piratas hunden un barco
export const APU_GANA = 2, APU_SORPRESA = 3, APU_RARO = .35; // lo que devuelve la banca por el recurso apostado, y lo que devuelve si gana quien tenía menos de esa probabilidad
export const MAX_J = 8;           // jugadores como mucho, y colores que hay
// Equipos: el color decide con quién vas. Colores cálidos contra fríos; por parejas, el rosa va con el marfil y el verde con el violeta
export const TEAMS = { 2: [[0, 3, 5, 7], [1, 4, 2, 6]], 3: [[0, 3], [1, 4], [5, 2]], 4: [[0, 3], [1, 4], [5, 2], [6, 7]] };
export const TEAM_NAME = ['Fuego', 'Mar', 'Luna', 'Bosque'];
export const TEAM_N = { 2: [4, 6, 8], 3: [6], 4: [8] }; // con cuánta gente salen iguales
export const teamOf = (color, n) => (TEAMS[n] ? TEAMS[n].findIndex(l => l.indexOf(color) >= 0) : -1);
export const TEAM_TARGETS = { 2: [18, 26, 34], 3: [24, 36, 48], 4: [30, 46, 62] }; // puntos entre todos, según cuántos sois por equipo
// ¿Salen equipos iguales con estos colores? Devuelve cuántos hay en cada uno, o null si no cuadra
export function teamSize(colors, n) { if (!TEAMS[n]) return null; const c = TEAMS[n].map((_, t) => colors.filter(x => teamOf(x, n) === t).length); return c[0] > 0 && c.every(x => x === c[0]) && c[0] * n === colors.length && colors.length > n ? c[0] : null; }
export const targetsFor = (n, per) => (n ? TEAM_TARGETS[per] || TEAM_TARGETS[2] : TARGETS);
export const LIMITS = { camino: 26, aldea: 8, fortaleza: 6, barco: 3 };
// Radio de la isla según jugadores: 2 = 19 casillas, 3 = 37, 4 = 61
export const autoSize = n => (n > 4 ? 4 : n > 2 ? 3 : 2);
const S3 = Math.sqrt(3);

/* ---------- geometría del mapa ---------- */
const GEO = {};
export function geo(R) {
  if (GEO[R]) return GEO[R];
  const hexes = [], verts = [], edges = [], vk = {}, ek = {};
  for (let r = -R; r <= R; r++) for (let q = -R; q <= R; q++) {
    if (Math.abs(q + r) > R) continue;
    hexes.push({ q, r, x: S3 * (q + r / 2), y: 1.5 * r, v: [], e: [], n: [] });
  }
  hexes.forEach((h, hi) => {
    for (let i = 0; i < 6; i++) {
      const a = Math.PI / 180 * (60 * i - 30);
      const x = h.x + Math.cos(a), y = h.y + Math.sin(a);
      const k = Math.round(x * 50) + ',' + Math.round(y * 50);
      if (vk[k] === undefined) { vk[k] = verts.length; verts.push({ x, y, h: [], e: [], n: [] }); }
      h.v.push(vk[k]); verts[vk[k]].h.push(hi);
    }
    for (let i = 0; i < 6; i++) {
      const a = h.v[i], b = h.v[(i + 1) % 6], k = Math.min(a, b) + '-' + Math.max(a, b);
      if (ek[k] === undefined) {
        ek[k] = edges.length; edges.push({ a, b, h: [] });
        verts[a].e.push(ek[k]); verts[b].e.push(ek[k]); verts[a].n.push(b); verts[b].n.push(a);
      }
      h.e.push(ek[k]); edges[ek[k]].h.push(hi);
    }
  });
  edges.forEach(e => { if (e.h.length === 2) { hexes[e.h[0]].n.push(e.h[1]); hexes[e.h[1]].n.push(e.h[0]); } });
  verts.forEach(v => { v.mar = v.e.some(e => edges[e].h.length === 1); }); // da a la costa
  return (GEO[R] = { R, hexes, verts, edges });
}
export const G = s => geo(s.R);

/* ---------- azar reproducible ---------- */
function rnd(s) {
  s.rng = (s.rng + 0x6D2B79F5) | 0;
  let t = Math.imul(s.rng ^ (s.rng >>> 15), 1 | s.rng);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const ri = (s, n) => Math.floor(rnd(s) * n);
function shuffle(s, a) { for (let i = a.length - 1; i > 0; i--) { const j = ri(s, i + 1); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

/* ---------- crear partida ---------- */
export function newGame(players, opt) {
  opt = opt || {};
  const s = {
    rng: (opt.seed === undefined ? Math.floor(Math.random() * 2 ** 31) : opt.seed) | 0,
    R: [2, 3, 4].indexOf(opt.size) >= 0 ? opt.size : autoSize(players.length), target: opt.target || TARGETS[1], timer: opt.timer || 0,
    phase: 'setup', round: 0, turn: 0, step: 0, order: [], event: null, dice: null,
    hexes: [], dragon: 0, B: {}, E: {}, log: [], fx: [], fxn: 0, trade: null, pend: null, need: {}, bet: null, tes: { madera: 0, piedra: 0, trigo: 0, oveja: 0, mana: 0 },
    id: Math.random().toString(36).slice(2, 10) + Date.now().toString(36), team: null, hist: [], attacked: false, played: false, freeRoads: 0, titles: { guerra: null, calzada: null }, winner: null, cid: 1, evDeck: [],
  };
  s.players = players.map((p, i) => ({
    id: p.id, name: p.name, color: p.color === undefined ? i : p.color, bot: !!p.bot,
    hand: { madera: 0, piedra: 0, trigo: 0, oveja: 0, mana: 0 }, cards: [], missions: [],
    wins: 0, conq: 0, scales: 0, played: 0, deals: 0, shield: false, st: {},
  }));
  if (teamSize(s.players.map(p => p.color), opt.teams)) { s.nteam = opt.teams; s.team = s.players.map(p => teamOf(p.color, opt.teams)); }
  const g = geo(s.R), center = g.hexes.findIndex(h => h.q === 0 && h.r === 0);
  const TT = { 2: [4, 4, 4, 3, 3], 3: [8, 7, 8, 7, 6], 4: [13, 12, 13, 11, 11] }[s.R], NN = { 2: [1, 1, 2, 3, 2, 3, 3, 1, 1, 1], 3: [1, 3, 4, 5, 5, 5, 5, 4, 3, 1], 4: [1, 5, 7, 9, 8, 8, 9, 7, 5, 1] }[s.R];
  const land = shuffle(s, g.hexes.map((_, i) => i).filter(i => i !== center));
  // Terrenos: se cambian de sitio hasta que no quedan manchas grandes del mismo tipo
  const bagT = []; ['bosque', 'cantera', 'campo', 'prado', 'circulo'].forEach((t, k) => { for (let i = 0; i < TT[k]; i++) bagT.push(t); }); shuffle(s, bagT);
  const T = {}; land.forEach((h, k) => { T[h] = bagT[k]; });
  const same = i => g.hexes[i].n.filter(j => T[j] === T[i]).length, sq = i => same(i) * same(i);
  for (let k = 0; k < land.length * 60; k++) {
    const a = land[ri(s, land.length)], b = land[ri(s, land.length)]; if (T[a] === T[b]) continue;
    const sum = () => { const z = {}; [a, b].concat(g.hexes[a].n, g.hexes[b].n).forEach(x => { if (T[x]) z[x] = sq(x); }); return Object.keys(z).reduce((t, x) => t + z[x], 0); };
    const before = sum(), t = T[a]; T[a] = T[b]; T[b] = t; if (sum() > before) { T[b] = T[a]; T[a] = t; }
  }
  // Números: hay más fichas de las que salen a menudo (5, 6, 8 y 9) que de las raras. Los rojos (6 y 8) nunca se tocan, y dos iguales tampoco si se puede evitar
  const VAL = [2, 3, 4, 5, 6, 8, 9, 10, 11, 12], hot = x => x === 6 || x === 8, N = {};
  const bagN = []; VAL.forEach((x, k) => { for (let i = 0; i < NN[k]; i++) bagN.push(x); }); shuffle(s, bagN); land.forEach((h, k) => { N[h] = bagN[k]; });
  const cost = i => g.hexes[i].n.reduce((t, j) => t + (N[j] === undefined ? 0 : (hot(N[i]) && hot(N[j]) ? 20 : 0) + (N[i] === N[j] ? 3 : 0)), 0);
  for (let k = 0; k < 9000; k++) {
    const a = land[ri(s, land.length)], b = land[ri(s, land.length)]; if (N[a] === N[b]) continue;
    const bad = cost(a) + cost(b), t = N[a]; if (!bad && k > 2000) continue; N[a] = N[b]; N[b] = t; if (cost(a) + cost(b) > bad) { N[b] = N[a]; N[a] = t; }
  }
  s.hexes = g.hexes.map((_, i) => (i === center ? { t: 'guarida', n: 0 } : { t: T[i], n: N[i] }));
  // Puertos: repartidos por la costa. Cada uno da servicio a las dos esquinas de su borde
  const coast = g.edges.map((e, i) => i).filter(i => g.edges[i].h.length === 1).map(i => ({ i, a: Math.atan2(g.verts[g.edges[i].a].y + g.verts[g.edges[i].b].y, g.verts[g.edges[i].a].x + g.verts[g.edges[i].b].x) })).sort((a, b) => a.a - b.a);
  const kinds = shuffle(s, RES.concat({ 2: [null, null, null, null], 3: [null, null, null, null, null, null], 4: RES.concat([null, null, null, null]) }[s.R])), off = ri(s, coast.length);
  s.ports = kinds.map((k, i) => ({ e: coast[(off + Math.round(i * coast.length / kinds.length)) % coast.length].i, r: k }));
  s.dragon = center;
  let ord = shuffle(s, s.players.map((_, i) => i));
  if (s.team) { // los equipos se van turnando
    const T = TEAMS[s.nteam].map((_, t) => ord.filter(i => s.team[i] === t)), k = shuffle(s, T.map((_, t) => t)); ord = []; for (let j = 0; j < T[0].length; j++) k.forEach(t => ord.push(T[t][j]));
  }
  s.order = ord; s.snake = ord.concat(ord.slice().reverse());
  s.cur = s.snake[0]; s.sub = 'aldea';
  const ms = shuffle(s, Object.keys(MISSIONS));
  s.players.forEach((p, i) => { p.missions = [ms[(i * 2) % ms.length], ms[(i * 2 + 1) % ms.length]].map(k => ({ k, done: false })); });
  say(s, 'La niebla se levanta. Cada casa funda su capital.');
  return s;
}

/* ---------- ayudas ---------- */
function say(s, t, p) { s.log.push({ t, p: p === undefined ? null : p, i: s.fxn }); if (s.log.length > 40) s.log.shift(); }
function fx(s, type, d) { s.fx.push(Object.assign({ i: ++s.fxn, type }, d)); if (s.fx.length > 14) s.fx.shift(); }
export const ally = (s, a, b) => a === b || (!!s.team && s.team[a] === s.team[b]); // del mismo equipo (uno mismo también cuenta)
export const mates = (s, p) => s.players.map((_, i) => i).filter(i => i !== p && ally(s, i, p));
const st = (s, p, k, n) => { const o = s.players[p].st || (s.players[p].st = {}); o[k] = (o[k] || 0) + (n === undefined ? 1 : n); }; // lo que hace cada uno, para los premios
export const total = h => RES.reduce((a, r) => a + (h[r] || 0), 0);
export const canPay = (h, c) => RES.every(r => (h[r] || 0) >= (c[r] || 0));
const pay = (p, c) => RES.forEach(r => { p.hand[r] -= c[r] || 0; });
export const mine = (s, p) => Object.keys(s.B).map(Number).filter(v => s.B[v].o === p);
export const troops = (s, p) => mine(s, p).reduce((a, v) => a + s.B[v].tr, 0);
export const cap = b => (b.lv === 2 ? 5 : 3) + (b.e === 'cuartel' ? 2 : 0);
export const myPorts = (s, p) => (s.ports || []).filter(q => { const e = G(s).edges[q.e]; return (s.B[e.a] && s.B[e.a].o === p) || (s.B[e.b] && s.B[e.b].o === p); });
// Cuántos iguales pide la banca por 1. Depende del recurso, por los puertos, que solo sirven unas veces por turno
export const portsLeft = (s, p) => PORT_MAX - (s.cur === p ? s.ported || 0 : 0);
const bankRate = (s, p) => { if (s.event === 'feria') return 2; const m = mine(s, p).filter(v => s.B[v].e === 'mercado').length; return m >= 2 ? 2 : m === 1 ? 3 : 4; };
const portRate = (s, p, res) => { const q = portsLeft(s, p) > 0 ? myPorts(s, p) : []; return res && q.some(x => x.r === res) ? 2 : q.some(x => !x.r) ? 3 : 4; };
export const byPort = (s, p, res) => portRate(s, p, res) < bankRate(s, p);
export const rate = (s, p, res) => Math.min(portRate(s, p, res), bankRate(s, p));
function takeRandom(s, from, n) {
  const got = {};
  for (let i = 0; i < n; i++) {
    const bag = []; RES.forEach(r => { for (let k = 0; k < from.hand[r]; k++) bag.push(r); });
    if (!bag.length) break;
    const r = bag[ri(s, bag.length)]; from.hand[r]--; got[r] = (got[r] || 0) + 1;
  }
  return got;
}
const give = (p, got) => Object.keys(got).forEach(r => { p.hand[r] += got[r]; });

export function legalVillages(s, p) {
  const g = G(s), out = [];
  g.verts.forEach((v, i) => {
    if (s.B[i] || v.n.some(j => s.B[j])) return;
    if (s.phase === 'setup' || v.e.some(e => s.E[e] !== undefined && ally(s, s.E[e], p))) out.push(i);
  });
  return out;
}
export function legalRoads(s, p) {
  const g = G(s);
  if (s.phase === 'setup') return s.last === undefined || s.last === null ? [] : g.verts[s.last].e.filter(e => s.E[e] === undefined);
  const out = [];
  g.edges.forEach((e, i) => {
    if (s.E[i] !== undefined) return;
    const ok = v => (s.B[v] ? ally(s, s.B[v].o, p) : g.verts[v].e.some(j => s.E[j] !== undefined && ally(s, s.E[j], p)));
    if (ok(e.a) || ok(e.b)) out.push(i);
  });
  return out;
}
export const legalForts = (s, p) => mine(s, p).filter(v => s.B[v].lv === 1);
export const legalEdif = (s, p, k) => (k === 'templo' && mine(s, p).some(v => s.B[v].e === 'templo')) ? [] : mine(s, p).filter(v => !s.B[v].e);
export const legalTroop = (s, p) => mine(s, p).filter(v => s.B[v].tr < cap(s.B[v]));
export const barcos = (s, p) => mine(s, p).filter(v => s.B[v].sh);
export const legalBarco = (s, p) => mine(s, p).filter(v => G(s).verts[v].mar && !s.B[v].sh);
export const left = (s, p, k) => (k === 'barco' ? LIMITS.barco - barcos(s, p).length : k === 'camino' ? LIMITS.camino - Object.keys(s.E).filter(e => s.E[e] === p).length : LIMITS[k] ? LIMITS[k] - mine(s, p).filter(v => s.B[v].lv === (k === 'aldea' ? 1 : 2)).length : 99); // piezas que te quedan
// Por qué no se puede poner algo en un sitio ('' si se puede). El motor y el móvil dicen lo mismo
export function whyNot(s, p, k, at) {
  const g = G(s), b = s.B[at], mio = b && b.o === p, eq = s.team ? ' de tu equipo' : ' tuyo';
  if (k === 'camino') {
    if (legalRoads(s, p).indexOf(at) >= 0) return ''; if (s.E[at] !== undefined) return 'Ahí ya hay un camino.';
    const e = g.edges[at], llega = e && [e.a, e.b].some(v => g.verts[v].e.some(j => s.E[j] !== undefined && ally(s, s.E[j], p))); return llega ? 'Un asentamiento rival te corta el paso.' : 'El camino tiene que salir de otro camino o asentamiento' + eq + '.';
  }
  if (k === 'aldea') {
    if (legalVillages(s, p).indexOf(at) >= 0) return ''; if (b) return 'Ahí ya hay un asentamiento.';
    const v = g.verts[at]; return v && v.n.some(j => s.B[j]) ? 'Demasiado cerca: entre dos aldeas tiene que haber 2 tramos.' : 'Hasta ahí no llega ningún camino' + eq + '.';
  }
  if (k === 'fortaleza') return legalForts(s, p).indexOf(at) >= 0 ? '' : mio ? 'Ya es una fortaleza.' : 'Elige una aldea tuya.';
  if (k === 'tropa') return legalTroop(s, p).indexOf(at) >= 0 ? '' : mio ? 'Ahí no caben más tropas.' : 'Elige un asentamiento tuyo.';
  if (k === 'barco') return legalBarco(s, p).indexOf(at) >= 0 ? '' : !mio ? 'Elige un asentamiento tuyo.' : b.sh ? 'Ahí ya tienes un barco.' : 'Ese asentamiento no da al mar.';
  return legalEdif(s, p, k).indexOf(at) >= 0 ? '' : k === 'templo' && mine(s, p).some(v => s.B[v].e === k) ? 'Solo puedes tener un gran templo.' : mio ? 'Ahí ya hay un edificio especial.' : 'Elige un asentamiento tuyo.';
}
// Las tropas también pueden ir a reforzar a un compañero
export const legalMove = (s, p, from) => Object.keys(s.B).map(Number).filter(v => v !== from && ally(s, s.B[v].o, p) && s.B[v].tr < cap(s.B[v]));
export function reach(s, from, max) {
  const g = G(s), d = { [from]: 0 }; let q = [from];
  for (let k = 1; k <= (max || REACH); k++) { const nx = []; q.forEach(v => g.verts[v].n.forEach(w => { if (d[w] === undefined) { d[w] = k; nx.push(w); } })); q = nx; }
  return d;
}
export function peace(s, p) {
  if (s.round <= TRUCE_ROUNDS) return 'Los ataques empiezan en la ronda ' + (TRUCE_ROUNDS + 1) + '.';
  if (s.event === 'tregua') return 'Esta ronda hay tregua sagrada.';
  return null;
}
export function targets(s, from) {
  const b = s.B[from]; if (!b || b.tr < 1 || peace(s)) return [];
  const d = reach(s, from), mar = b.sh && G(s).verts; // con un barco se llega a cualquier asentamiento de la costa
  return Object.keys(s.B).map(Number).filter(v => (d[v] !== undefined || (mar && mar[v].mar)) && !ally(s, s.B[v].o, b.o) && !s.players[s.B[v].o].shield);
}
export const porMar = (s, from, to) => to !== null && to !== undefined && reach(s, from)[to] === undefined; // ese ataque solo puede ir en barco
export const caben = (s, from, to) => (porMar(s, from, to) ? Math.min(BODEGA, s.B[from].tr) : s.B[from].tr); // tropas que pueden ir a ese ataque
export const abordables = (s, p) => (peace(s) ? [] : Object.keys(s.B).map(Number).filter(v => s.B[v].sh && !ally(s, s.B[v].o, p) && !s.players[s.B[v].o].shield)); // barcos rivales
export const naval = (s, v) => (s.B[v].e === 'canon' ? 1 : 0); // lo que suma un cañón en el puerto cuando dos barcos pelean
// Cañón: a quién llega y qué puede pasar
export function shootable(s, from) {
  const b = s.B[from]; if (!b || b.e !== 'canon' || peace(s)) return [];
  return Object.keys(reach(s, from, GUN_REACH)).map(Number).filter(v => s.B[v] && !ally(s, s.B[v].o, b.o) && !s.players[s.B[v].o].shield);
}
export const guns = (s, p) => mine(s, p).filter(v => s.B[v].e === 'canon');
export const gunNeed = (s, v) => GUN_HIT + (s.B[v].e === 'muralla' ? GUN_WALL : 0); // lo que hay que sacar para acertar
export const canHunt = (s, from) => s.B[from] && s.B[from].tr > 0 && s.hexes[s.dragon].t !== 'guarida' && G(s).hexes[s.dragon].v.indexOf(from) >= 0;
// En tu turno también puedes atacar o cazar con las tropas de un asentamiento de tu equipo
export const attackers = (s, p) => Object.keys(s.B).map(Number).filter(v => ally(s, s.B[v].o, p) && s.B[v].tr > 0 && (targets(s, v).length || canHunt(s, v)));
export function burnable(s, p) {
  const g = G(s);
  return Object.keys(s.E).map(Number).filter(e => {
    const o = s.E[e]; if (ally(s, o, p)) return false;
    const free = v => !(s.B[v] && s.B[v].o === o) && !g.verts[v].e.some(j => j !== e && s.E[j] === o);
    return free(g.edges[e].a) || free(g.edges[e].b);
  });
}
// Gigante Palomo: qué fortalezas puede destruir y de qué asentamiento del equipo sale, que es el que tenga más cerca
export const aplastables = (s, p) => Object.keys(s.B).map(Number).filter(v => s.B[v].lv === 2 && !s.B[v].cap && !ally(s, s.B[v].o, p));
export function cuna(s, p, at) {
  const g = G(s), A = g.verts[at], d = v => Math.hypot(g.verts[v].x - A.x, g.verts[v].y - A.y), l = Object.keys(s.B).map(Number).filter(v => v !== at && ally(s, s.B[v].o, p));
  return l.sort((a, b) => d(a) - d(b) || a - b)[0];
}
// Traición: de dónde se puede sacar una tropa, y a dónde va, que es el asentamiento tuyo con sitio que esté más cerca
export function refugio(s, p, at) {
  const g = G(s), A = g.verts[at], d = v => Math.hypot(g.verts[v].x - A.x, g.verts[v].y - A.y);
  return legalTroop(s, p).sort((a, b) => d(a) - d(b) || a - b)[0];
}
export const traidores = (s, p) => (legalTroop(s, p).length ? Object.keys(s.B).map(Number).filter(v => s.B[v].tr > 0 && !ally(s, s.B[v].o, p)) : []);
export function power(s, from, n) { return n + (s.B[from].e === 'cuartel' ? 1 : 0); }
export function defence(s, v) { const b = s.B[v]; return b.tr + (b.e === 'muralla' ? 2 : 0) + (b.lv === 2 ? 1 : 0); }
export function winChance(a, d) { let w = 0; for (let i = 1; i <= 6; i++) for (let j = 1; j <= 6; j++) if (a + i > d + j) w++; return w / 36; }

export const cazaChance = a => Math.max(0, Math.min(1, (7 - (DRAGON_HP - a)) / 6));
// Apuestas: solo en las peleas gordas, que son las de una fortaleza, una capital o el dragón. Apuesta quien no pelea ni va con quien pelea y tenga algo que poner
export const gorda = (s, a) => a.t === 'hunt' || (!!s.B[a.to] && (s.B[a.to].lv === 2 || s.B[a.to].cap));
export const apostantes = (s, p, def) => s.players.map((_, i) => i).filter(i => !ally(s, i, p) && (def === null || !ally(s, i, def)) && total(s.players[i].hand) > 0);
export const faltan = s => (s.phase === 'bet' && s.bet ? s.bet.can.filter(i => s.bet.on[i] === undefined) : []); // quién no ha dicho nada todavía
export const premio = (T, k) => ((k === 'a' ? T.w : 1 - T.w) < APU_RARO ? APU_SORPRESA : APU_GANA);

export function longest(s, p) {
  const g = G(s), es = Object.keys(s.E).map(Number).filter(e => s.E[e] === p);
  let best = 0; const used = {};
  const go = (v, len) => {
    if (len > best) best = len;
    if (len && s.B[v] && !ally(s, s.B[v].o, p)) return;
    g.verts[v].e.forEach(e => { if (s.E[e] === p && !used[e]) { used[e] = 1; const ed = g.edges[e]; go(ed.a === v ? ed.b : ed.a, len + 1); used[e] = 0; } });
  };
  const seen = {}; es.forEach(e => [g.edges[e].a, g.edges[e].b].forEach(v => { if (!seen[v]) { seen[v] = 1; go(v, 0); } }));
  return best;
}
// Desglose de puntos. secret=true incluye las reliquias guardadas.
export function points(s, p, secret) {
  const P = s.players[p], b = mine(s, p); const out = {
    aldeas: b.filter(v => s.B[v].lv === 1).length, fortalezas: 2 * b.filter(v => s.B[v].lv === 2).length,
    templo: b.filter(v => s.B[v].e === 'templo').length, dragon: P.scales,
    misiones: MISSION_PTS * (P.missions ? P.missions.filter(m => m.done).length : 0),
    titulos: (s.titles.guerra === p ? 2 : 0) + (s.titles.calzada === p ? 2 : 0),
    reliquias: secret && P.cards ? P.cards.filter(c => c.k === 'reliquia').length : 0,
  };
  out.total = Object.keys(out).reduce((a, k) => a + out[k], 0); return out;
}
export const teamPoints = (s, t, secret) => s.players.reduce((a, _, i) => a + (s.team[i] === t ? points(s, i, secret).total : 0), 0);
function missionOk(s, p, k, endTurn) {
  const P = s.players[p], b = mine(s, p);
  switch (k) {
    case 'arquitecto': return new Set(b.map(v => s.B[v].e).filter(Boolean)).size >= 3;
    case 'guerrero': return P.wins >= 3;
    case 'general': return troops(s, p) >= 7;
    case 'viajero': { const t = new Set(); b.forEach(v => G(s).verts[v].h.forEach(h => { if (s.hexes[h].t !== 'guarida') t.add(s.hexes[h].t); })); return b.length >= 4 && t.size >= 5; }
    case 'senor': return b.filter(v => s.B[v].lv === 2).length >= 3;
    case 'caminante': return longest(s, p) >= 6;
    case 'conquistador': return P.conq >= 1;
    case 'tesorero': return !!endTurn && total(P.hand) >= 8;
    case 'hechicero': return P.played >= 2;
    case 'mecenas': return b.length >= 5;
    case 'cazador': return P.scales >= 1;
    case 'mercader': return P.deals >= 4;
  }
  return false;
}
function refresh(s, endTurn) {
  // títulos
  const lead = (vals, min, cur) => {
    const mx = Math.max.apply(null, vals); if (mx < min) return null;
    if (cur !== null && vals[cur] === mx) return cur;
    const w = vals.map((v, i) => v === mx ? i : -1).filter(i => i >= 0); return w.length === 1 ? w[0] : null;
  };
  const g0 = s.titles.guerra, c0 = s.titles.calzada;
  s.titles.guerra = lead(s.players.map(p => p.wins), 4, g0);
  s.titles.calzada = lead(s.players.map((_, i) => longest(s, i)), 5, c0);
  if (s.titles.guerra !== null && s.titles.guerra !== g0) { say(s, name(s, s.titles.guerra) + ' es ahora Señor de la guerra (+2).', s.titles.guerra); fx(s, 'title', { p: s.titles.guerra, k: 'Señor de la guerra' }); }
  if (s.titles.calzada !== null && s.titles.calzada !== c0) { say(s, name(s, s.titles.calzada) + ' domina la Gran calzada (+2).', s.titles.calzada); fx(s, 'title', { p: s.titles.calzada, k: 'Gran calzada' }); }
  s.players.forEach((P, i) => P.missions.forEach(m => {
    if (!m.done && missionOk(s, i, m.k, endTurn === i)) {
      m.done = true; say(s, P.name + ' cumple su misión secreta: ' + MISSIONS[m.k].n + ' (+' + MISSION_PTS + ').', i); fx(s, 'mission', { p: i, k: m.k });
    }
  }));
  if (s.phase !== 'setup' && s.winner === null && (s.team ? teamPoints(s, s.team[s.cur], true) : points(s, s.cur, true).total) >= s.target) {
    s.winner = s.cur; s.phase = 'over'; s.trade = null; say(s, (s.team ? 'El equipo ' + TEAM_NAME[s.team[s.cur]] : name(s, s.cur)) + ' gana la corona de TANON.', s.cur); fx(s, 'win', { p: s.cur });
  }
}
const name = (s, p) => s.players[p].name;
const err = m => { throw new Error(m); };
const lista = a => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' y ' + a[a.length - 1]);
const listRes = o => lista(RES.filter(r => o[r]).map(r => cuanto(o[r], r)));
const cuenta = o => (o && RES.every(r => (o[r] || 0) >= 0 && (o[r] || 0) % 1 === 0) ? total(o) : -1); // cuántos recursos hay, o -1 si está mal puesto
function pasa(s, p, q, res) { // p se los da a q sin nada a cambio
  pay(s.players[p], res); give(s.players[q], res); st(s, p, 'dado', total(res)); fx(s, 'gift', { p, q, res }); say(s, name(s, p) + ' le pasa ' + listRes(res) + ' a ' + name(s, q) + '.', p);
}
function cierra(s, q) { // el trato que hay en la mesa se hace con q
  const T = s.trade, p = T.p, P = s.players[p], Q = s.players[q]; if (!canPay(P.hand, T.give) || !canPay(Q.hand, T.want)) err('Alguien ya no tiene los recursos.');
  s.trade = null; if (!total(T.give)) return pasa(s, q, p, T.want);
  pay(P, T.give); pay(Q, T.want); give(P, T.want); give(Q, T.give); P.deals++; Q.deals++; st(s, p, 'cambio'); st(s, q, 'cambio');
  fx(s, 'deal', { p, q, give: T.give, want: T.want }); say(s, P.name + ' y ' + Q.name + ' cierran un trato.', p);
}

/* ---------- rondas y turnos ---------- */
function startTurn(s) {
  s.phase = 'roll'; s.dice = null; s.attacked = false; s.played = false; s.freeRoads = 0; s.trade = null; s.offers = 0; s.ported = 0; s.fired = false; s.zarpa = false; s.gifted = 0;
  const P = s.players[s.cur]; P.shield = false;
  const t = mine(s, s.cur).filter(v => s.B[v].e === 'torre').length;
  if (t) P.hand.mana += t;
  // Los barcos vuelven con 1 recurso cada uno. Si salen de un puerto con mercancía, traen esa; si no, al azar
  const flota = barcos(s, s.cur).map(v => { const q = (s.ports || []).filter(x => x.r && [G(s).edges[x.e].a, G(s).edges[x.e].b].indexOf(v) >= 0)[0]; return { v, r: q ? q.r : RES[ri(s, 5)] }; });
  fx(s, 'turn', { p: s.cur });
  if (flota.length) { flota.forEach(q => { P.hand[q.r]++; }); st(s, s.cur, 'mar', flota.length); fx(s, 'flota', { p: s.cur, l: flota }); }
}
function newRound(s) {
  s.round++; s.event = null; if (s.hist) s.hist.push(s.players.map((_, i) => points(s, i).total));
  if (s.round < 2) return;
  if (!s.evDeck.length) s.evDeck = shuffle(s, Object.keys(EVENTS));
  let k = s.evDeck.pop();
  const flota = Object.keys(s.B).map(Number).filter(v => s.B[v].sh), nada = x => (x === 'tregua' && s.round <= TRUCE_ROUNDS) || (x === 'piratas' && !flota.length);
  for (let i = 0; nada(k) && i < 3; i++) { if (!s.evDeck.length) s.evDeck = shuffle(s, Object.keys(EVENTS).filter(x => x !== k)); s.evDeck.unshift(k); k = s.evDeck.pop(); } // un evento que ahora no haría nada se deja para más tarde
  engorda(s, { [RES[ri(s, 5)]]: 1 });
  s.event = k; say(s, 'Ronda ' + s.round + '. ' + EVENTS[k].n + ': ' + EVENTS[k].d);
  const gains = {}, asalto = [];
  if (k === 'piratas') flota.forEach(v => { const d = 1 + ri(s, 6), sal = s.B[v].e === 'canon', h = !sal && d <= PIRATA; asalto.push({ v, o: s.B[v].o, d, h, sal }); if (h) delete s.B[v].sh; });
  const rand = (i, n) => { const g = {}; for (let j = 0; j < n; j++) { const r = RES[ri(s, 5)]; g[r] = (g[r] || 0) + 1; } give(s.players[i], g); gains[i] = g; };
  if (k === 'horda') s.players.forEach((P, i) => { if (troops(s, i) < 2) takeRandom(s, P, 2); else rand(i, 1); });
  if (k === 'levas') s.players.forEach((P, i) => { const c = mine(s, i).filter(v => s.B[v].cap)[0]; if (c !== undefined && s.B[c].tr < cap(s.B[c])) s.B[c].tr++; });
  if (k === 'caravana') s.players.forEach((P, i) => rand(i, 1));
  if (k === 'humildes') { const t = s.players.map((_, i) => points(s, i).total), mn = Math.min.apply(null, t); t.forEach((v, i) => { if (v === mn) rand(i, 2); }); }
  if (k === 'vuelo') { s.was = s.dragon; let h; do { h = ri(s, s.hexes.length); } while (h === s.dragon || s.hexes[h].t === 'guarida'); s.dragon = h; }
  const f = { k, gains, from: s.was, hex: s.dragon }; if (asalto.length) { f.asalto = asalto; const n = asalto.filter(x => x.h).length; say(s, n ? 'Los piratas hunden ' + n + (n === 1 ? ' barco.' : ' barcos.') : 'Los piratas no consiguen hundir ningún barco.'); }
  fx(s, 'event', f);
}
// El tesoro del dragón: crece con el tiempo y con lo que se descarta. Lo que no cabe se pierde
function engorda(s, res) { const T = s.tes; RES.forEach(r => { for (let i = 0; i < (res[r] || 0) && total(T) < TESORO_MAX; i++) T[r]++; }); }
function nextTurn(s) {
  s.step = (s.step + 1) % s.players.length;
  if (s.step === 0) newRound(s);
  s.cur = s.order[s.step]; startTurn(s);
}
// ¿Alguien cobra si sale este número?
const cobra = (s, sum) => s.hexes.some((h, i) => h.n === sum && i !== s.dragon && TERR[h.t] && !(s.event && EVENTS[s.event].no === TERR[h.t]) && G(s).hexes[i].v.some(v => s.B[v]));
// Los dados se repiten solos si el número no le da nada a nadie, y también si sale un 7 mientras dura la paz del principio. Una repetición nunca acaba en 7
function tirar(s) {
  let d, vale = false;
  for (let k = 0; !vale && k < 200; k++) { d = [1 + ri(s, 6), 1 + ri(s, 6)]; const n = d[0] + d[1]; vale = n === 7 ? !k && s.round > TRUCE_ROUNDS : cobra(s, n); }
  return d;
}
function produce(s, sum) {
  const g = G(s), gains = {}, ev = s.event ? EVENTS[s.event] : {}, hit = [];
  s.hexes.forEach((h, i) => {
    if (h.n !== sum || i === s.dragon) return;
    const r = TERR[h.t]; if (!r || ev.no === r) return;
    hit.push(i);
    g.hexes[i].v.forEach(v => { const b = s.B[v]; if (!b) return; const n = b.lv * (ev.x2 === r ? 2 : 1); gains[b.o] = gains[b.o] || {}; gains[b.o][r] = (gains[b.o][r] || 0) + n; });
  });
  Object.keys(gains).forEach(p => { give(s.players[p], gains[p]); st(s, p, 'prod', total(gains[p])); });
  fx(s, 'gain', { gains, hit });
}
const robo = (s, a, b, got) => { const n = total(got); if (n) { st(s, a, 'robo', n); st(s, b, 'perd', n); } };
function moveDragon(s, p, hex, victim) {
  if (hex === s.dragon || !s.hexes[hex] || s.hexes[hex].t === 'guarida') err('Elige otra casilla para el dragón.');
  const vs = dragonVictims(s, p, hex);
  if (vs.length && vs.indexOf(victim) < 0) err('Elige a quién robar.');
  s.was = s.dragon; s.dragon = hex; let got = {};
  if (vs.length) { got = takeRandom(s, s.players[victim], 1); give(s.players[p], got); robo(s, p, victim, got); }
  say(s, name(s, p) + ' manda el dragón a ' + TNAME[s.hexes[hex].t].toLowerCase() + ' ' + s.hexes[hex].n + (vs.length ? ' y roba a ' + name(s, victim) : '') + '.', p);
  fx(s, 'dragon', { p, from: s.was, hex, victim: vs.length ? victim : null });
}
export function dragonVictims(s, p, hex) {
  const set = {}; G(s).hexes[hex].v.forEach(v => { const b = s.B[v]; if (b && !ally(s, b.o, p) && handSize(s, b.o) > 0) set[b.o] = 1; });
  return Object.keys(set).map(Number);
}
export const handSize = (s, p) => s.players[p].hand ? total(s.players[p].hand) : s.players[p].nHand;

// La pelea de verdad: se tiran los dados. Si ha habido apuestas, llega aquí cuando ya han elegido todos
function pelea(s, p, a) {
  const P = s.players[p], A = s.B[a.from], n = a.n, hunt = a.t === 'hunt', suyas = A.o === p ? '' : 'las tropas de ' + name(s, A.o), con = suyas && ' con ' + suyas, ya = suyas && ' y a ' + suyas; s.phase = 'main';
  const d1 = 1 + ri(s, 6), A1 = power(s, a.from, n);
  if (hunt) {
    const win = A1 + d1 >= DRAGON_HP, from = s.dragon, bot = {};
    if (win) { P.scales++; RES.forEach(r => { if (s.tes[r]) bot[r] = s.tes[r]; s.tes[r] = 0; }); bot.mana = (bot.mana || 0) + 2; give(P, bot); st(s, p, 'botin', total(bot)); A.tr -= 1; s.dragon = s.hexes.findIndex(h => h.t === 'guarida'); say(s, P.name + ' vence al dragón' + con + ': +1 punto y un tesoro de ' + total(bot) + ' recursos.', p); }
    else { const l = Math.ceil(n / 2); A.tr -= l; say(s, 'El dragón rechaza a ' + P.name + ya + (suyas ? ' (caen ' : ' (pierde ') + l + ').', p); }
    fx(s, 'combat', { p, n, hunt: true, hex: from, a: A1, da: d1, d: DRAGON_HP, dd: 0, win, from: a.from, bot: win ? bot : null });
    return apuestas(s, win);
  }
  const B = s.B[a.to], D = s.players[B.o], def = B.o, mar = porMar(s, a.from, a.to), d2 = 1 + ri(s, 6), D1 = defence(s, a.to), win = A1 + d1 > D1 + d2, had = B.tr;
  // Quien pierde la batalla entrega siempre 1 recurso al azar, si le queda alguno
  st(s, p, 'atq'); st(s, def, 'def'); st(s, p, 'dn'); st(s, p, 'ds', d1); st(s, def, 'dn'); st(s, def, 'ds', d2); st(s, win ? p : def, win ? 'atqG' : 'defG');
  const prize = takeRandom(s, win ? D : P, 1), rob = total(prize), tail = rob ? ' y le quita 1 recurso' : ''; give(win ? P : D, prize); robo(s, win ? p : def, win ? def : p, prize);
  fx(s, 'combat', { p, def, n, mar: mar ? 1 : 0, m: had, a: A1, da: d1, d: D1, dd: d2, win, rob, from: a.from, v: a.to });
  if (win) {
    P.wins++; B.tr = 0; let left = n; if (had) { A.tr--; left--; st(s, p, 'baja', had); st(s, def, 'baja'); }
    say(s, P.name + ' vence a ' + D.name + con + ' (' + (A1 + d1) + ' contra ' + (D1 + d2) + ')' + tail + '.', p);
    const opts = ['saquear'];
    if (B.lv === 1 && !B.cap && left >= 1 && A1 + d1 - D1 - d2 >= 3) opts.unshift('conquistar');
    if (B.e) opts.push('arrasar');
    s.pend = { from: a.from, to: a.to, n: left, opts }; s.phase = 'loot';
  } else {
    D.wins++; const l = Math.ceil(n / 2); A.tr -= l; st(s, def, 'baja', l); if (B.tr > 1) { B.tr--; st(s, p, 'baja'); }
    say(s, D.name + ' rechaza a ' + P.name + ya + ' (' + (D1 + d2) + ' contra ' + (A1 + d1) + ')' + tail + '.', def);
  }
  apuestas(s, win);
}
function apuestas(s, win) { // paga a quien ha acertado
  const T = s.bet, l = []; s.bet = null; if (!T) return;
  Object.keys(T.on).forEach(i => { const q = T.on[i]; if (!q) return; const ok = (q.k === 'a') === win, n = ok ? premio(T, q.k) : 0; s.players[i].hand[q.r] += n; st(s, i, ok ? 'apuG' : 'apuP'); l.push({ i: +i, k: q.k, r: q.r, ok, n }); });
  if (!l.length) return; const g = l.filter(x => x.ok).map(x => name(s, x.i)); say(s, g.length ? lista(g) + (g.length > 1 ? ' aciertan' : ' acierta') + ' la apuesta.' : 'Nadie acierta la apuesta.'); fx(s, 'cobro', { l, win, p: T.p, def: T.def });
}

/* ---------- acciones ---------- */
export function act(s, p, a) {
  const P = s.players[p]; if (!P) err('Jugador desconocido.');
  if (s.phase === 'over') err('La partida ha terminado.');
  const cur = s.cur === p;
  // Fuera de turno solo se puede descartar, responder a tratos y pasar recursos a quien juega si es de tu equipo.
  if (a.t === 'discard') {
    const n = s.need[p]; if (s.phase !== 'discard' || !n) err('No tienes que descartar.');
    if (RES.some(r => (a.res[r] || 0) < 0 || (a.res[r] || 0) % 1) || total(a.res) !== n || !canPay(P.hand, a.res)) err('Descarta exactamente ' + n + '.');
    pay(P, a.res); engorda(s, a.res); delete s.need[p]; st(s, p, 'quema', n); fx(s, 'burn', { p, n }); say(s, P.name + ' pierde ' + n + ' recursos por el fuego.', p);
    if (!Object.keys(s.need).length) s.phase = 'dragon';
    return done(s);
  }
  if (a.t === 'answer') {
    const T = s.trade; if (!T || T.p === p) err('Ese trato ya no está.');
    if (T.to !== undefined && T.to !== p) err('Ese trato no es para ti.'); if (a.yes && !canPay(P.hand, T.want)) err('No tienes lo que pide.');
    if (a.yes && T.to === p) cierra(s, p); else T.ans[p] = !!a.yes; return done(s); // si te lo pide un compañero, con tu sí ya está hecho
  }
  if (a.t === 'gift') { // pasar recursos a un compañero sin nada a cambio, en el turno de cualquiera del equipo
    const Q = s.players[a.to], n = cuenta(a.res); if (!Q || a.to === p || !ally(s, a.to, p)) err('Solo puedes pasar recursos a tu equipo.');
    if (!ally(s, s.cur, p)) err('Espera al turno de tu equipo.'); if (s.phase !== 'main') err(s.phase === 'roll' ? 'Antes hay que tirar los dados.' : 'Ahora no.');
    if (n < 1) err('Elige qué le pasas.'); if (!canPay(P.hand, a.res)) err('No tienes tanto.'); if (cur) s.gifted = (s.gifted || 0) + n; pasa(s, p, a.to, a.res); return done(s);
  }
  if (a.t === 'bet') { // apostar por uno de los dos, o pasar: { k: 'a' o 'd', r: recurso } o { no: 1 }
    const T = s.bet; if (s.phase !== 'bet' || !T || T.can.indexOf(p) < 0) err('Ahora no puedes apostar.'); if (T.on[p] !== undefined) err('Ya has elegido.');
    if (a.no) T.on[p] = null; else { if ((a.k !== 'a' && a.k !== 'd') || RES.indexOf(a.r) < 0) err('Elige por quién apuestas.'); if (P.hand[a.r] < 1) err('No tienes ese recurso.'); P.hand[a.r]--; T.on[p] = { k: a.k, r: a.r }; }
    if (!faltan(s).length) pelea(s, T.p, T.a); return done(s);
  }
  if (!cur) err('No es tu turno.');
  switch (a.t) {
    case 'place': { // colocación inicial
      if (s.phase !== 'setup') err('Ahora no.');
      if (s.sub === 'aldea') {
        if (legalVillages(s, p).indexOf(a.v) < 0) err('Ahí no se puede fundar.');
        const first = mine(s, p).length === 0;
        s.B[a.v] = { o: p, lv: 1, e: null, tr: 1, cap: first }; s.last = a.v; s.sub = 'camino';
        { const got = {}; G(s).verts[a.v].h.forEach(h => { const r = TERR[s.hexes[h].t]; if (r) got[r] = (got[r] || 0) + 1; }); give(P, got); }
        say(s, P.name + (first ? ' funda su capital.' : ' funda su segunda aldea.'), p); fx(s, 'build', { p, k: 'aldea', v: a.v }); fx(s, 'start', { p, v: a.v });
      } else {
        if (legalRoads(s, p).indexOf(a.e) < 0) err('El camino debe salir de la aldea.');
        s.E[a.e] = p; s.last = null; s.sub = 'aldea'; s.step++; fx(s, 'build', { p, k: 'camino', e: a.e });
        if (s.step >= s.snake.length) { s.step = 0; s.cur = s.order[0]; newRound(s); startTurn(s); } else s.cur = s.snake[s.step];
      }
      return done(s);
    }
    case 'roll': {
      if (s.phase !== 'roll') err('Ya has tirado.');
      const d = tirar(s), sum = d[0] + d[1]; s.dice = d; fx(s, 'dice', { p, d });
      if (sum === 7) {
        st(s, p, 'siete'); s.need = {}; s.players.forEach((q, i) => { const t = total(q.hand); if (t > HAND_LIMIT) s.need[i] = Math.floor(t / 2); });
        s.phase = Object.keys(s.need).length ? 'discard' : 'dragon';
        say(s, P.name + ' saca un 7: despierta el dragón.', p);
      } else { s.phase = 'main'; produce(s, sum); say(s, P.name + ' saca un ' + sum + '.', p); }
      return done(s);
    }
    case 'dragon': if (s.phase !== 'dragon') err('Ahora no.'); moveDragon(s, p, a.hex, a.victim); s.phase = 'main'; return done(s);
    case 'loot': {
      const L = s.pend; if (s.phase !== 'loot' || !L) err('No hay botín.');
      if (L.opts.indexOf(a.k) < 0) err('Esa opción no vale aquí.');
      const b = s.B[L.to], D = s.players[b.o], home = s.B[L.from], old = b.o;
      if (a.k === 'conquistar') {
        const k = Math.min(L.n, cap(b)); if (b.sh && left(s, p, 'barco') < 1) delete b.sh; b.o = p; b.e = null; b.tr = k; home.tr -= k; P.conq++;
        say(s, P.name + ' conquista una aldea de ' + D.name + '.', p);
      } else if (a.k === 'arrasar') { say(s, P.name + ' arrasa ' + EDIF[b.e].n.toLowerCase() + ' de ' + D.name + '.', p); b.e = null; }
      else { const got = takeRandom(s, D, b.lv); give(P, got); robo(s, p, old, got); say(s, P.name + ' saquea ' + total(got) + (total(got) === 1 ? ' recurso más a ' : ' recursos más a ') + D.name + '.', p); }
      fx(s, 'loot', { p, k: a.k, v: L.to, d: old }); s.pend = null; s.phase = 'main'; return done(s);
    }
  }
  if (s.phase !== 'main') err(s.phase === 'roll' ? 'Primero tira los dados.' : 'Ahora no.');
  if (s.freeRoads && a.t !== 'build' && a.t !== 'end') err('Coloca antes los caminos gratis.');
  switch (a.t) {
    case 'build': {
      const k = a.k, c = COST[k]; if (!c) err('No existe.');
      const free = k === 'camino' && s.freeRoads > 0, no = () => { const x = whyNot(s, p, k, a.at); if (x) err(x); };
      if (s.freeRoads && k !== 'camino') err('Coloca antes los caminos gratis.');
      if (k !== 'carta' && !free && !canPay(P.hand, c)) err('Te faltan recursos.');
      if (k === 'camino') {
        if (left(s, p, k) < 1) err('No te quedan caminos.'); no();
        s.E[a.at] = p; if (free) { s.freeRoads--; if (!legalRoads(s, p).length) s.freeRoads = 0; }
        fx(s, 'build', { p, k, e: a.at }); say(s, P.name + ' abre un camino.', p);
      } else if (k === 'aldea') {
        if (left(s, p, k) < 1) err('No te quedan aldeas. Mejora una a fortaleza.'); no();
        s.B[a.at] = { o: p, lv: 1, e: null, tr: 1, cap: false }; fx(s, 'build', { p, k, v: a.at }); say(s, P.name + ' funda una aldea.', p);
      } else if (k === 'fortaleza') {
        if (left(s, p, k) < 1) err('No te quedan fortalezas.'); no();
        s.B[a.at].lv = 2; fx(s, 'build', { p, k, v: a.at }); say(s, P.name + ' levanta una fortaleza.', p);
      } else if (k === 'tropa') {
        no();
        s.B[a.at].tr++; fx(s, 'build', { p, k, v: a.at }); say(s, P.name + ' recluta una tropa.', p);
      } else if (k === 'barco') {
        if (left(s, p, k) < 1) err('No te quedan barcos.'); no();
        s.B[a.at].sh = 1; fx(s, 'build', { p, k, v: a.at }); say(s, P.name + ' bota un barco.', p);
      } else if (EDIF[k]) {
        no();
        s.B[a.at].e = k; fx(s, 'build', { p, k, v: a.at }); say(s, P.name + ' construye: ' + EDIF[k].n.toLowerCase() + '.', p);
      } else {
        if (!canPay(P.hand, c)) err('Te faltan recursos.');
        const bag = []; Object.keys(CARDS).forEach(x => { for (let i = 0; i < CARDS[x].w; i++) bag.push(x); });
        P.cards.push({ id: s.cid++, k: ri(s, GIGANTE_CADA) === 0 ? 'gigante' : bag[ri(s, bag.length)], new: true }); fx(s, 'card', { p }); say(s, P.name + ' roba una carta.', p);
      }
      if (!free) pay(P, c);
      if (k !== 'carta' && k !== 'tropa') st(s, p, 'obra');
      return done(s);
    }
    case 'move': {
      const A = s.B[a.from], B = s.B[a.to];
      if (!A || !B || A.o !== p || !ally(s, B.o, p) || a.from === a.to || A.tr < 1) err('No se puede mover esa tropa.');
      if (B.tr >= cap(B)) err('Ahí no caben más tropas.');
      A.tr--; B.tr++; if (B.o !== p) say(s, P.name + ' manda una tropa de refuerzo a ' + name(s, B.o) + '.', p); fx(s, 'move', { p, from: a.from, to: a.to }); return done(s);
    }
    case 'attack': case 'hunt': {
      if (s.attacked) err('Solo un ataque por turno.');
      const A = s.B[a.from], n = a.n | 0; if (!A || !ally(s, A.o, p)) err('Solo puedes atacar desde un asentamiento ' + (s.team ? 'de tu equipo.' : 'tuyo.')); if (n < 1 || n > A.tr) err('Elige cuántas tropas mandas.');
      const hunt = a.t === 'hunt';
      if (hunt) { if (!canHunt(s, a.from)) err('El dragón no está a tu alcance.'); }
      else if (targets(s, a.from).indexOf(a.to) < 0) err(peace(s) || 'Ese objetivo no está a tu alcance.');
      if (!hunt && n > caben(s, a.from, a.to)) err('En el barco caben ' + BODEGA + ' tropas.');
      s.attacked = true; const b = { t: a.t, from: a.from, n }; if (!hunt) b.to = a.to;
      const def = hunt ? null : s.B[a.to].o, can = gorda(s, b) ? apostantes(s, p, def) : []; if (!can.length) { pelea(s, p, b); return done(s); }
      s.trade = null; s.phase = 'bet'; s.bet = { id: s.cid++, p, def, a: b, can, on: {}, w: hunt ? cazaChance(power(s, a.from, n)) : winChance(power(s, a.from, n), defence(s, a.to)) };
      say(s, P.name + (hunt ? ' sale a cazar al dragón' : ' va a por ' + (s.B[a.to].cap ? 'la capital' : 'una fortaleza') + ' de ' + name(s, def)) + '. Se abren las apuestas.', p); fx(s, 'bet', { p, def, from: a.from, v: hunt ? null : a.to, hex: s.dragon }); return done(s);
    }
    case 'abordar': { // un barco contra otro: un dado cada uno, y el que saca menos se hunde
      if (s.zarpa) err('Tu flota ya ha peleado este turno.'); const A = s.B[a.from], B = s.B[a.to]; if (!A || A.o !== p || !A.sh) err('Ahí no tienes un barco.');
      if (abordables(s, p).indexOf(a.to) < 0) err(peace(s) || 'Ahí no hay un barco rival.'); s.zarpa = true;
      const def = B.o, D = s.players[def], d1 = 1 + ri(s, 6), d2 = 1 + ri(s, 6), x = d1 + naval(s, a.from) - d2 - naval(s, a.to), got = x > 0 ? takeRandom(s, D, 1) : {}, rob = total(got);
      st(s, p, 'dn'); st(s, p, 'ds', d1); st(s, def, 'dn'); st(s, def, 'ds', d2); if (x > 0) { delete B.sh; give(P, got); robo(s, p, def, got); st(s, p, 'hunde'); } if (x < 0) { delete A.sh; st(s, def, 'hunde'); }
      say(s, x > 0 ? P.name + ' hunde un barco de ' + D.name + (rob ? ' y le quita 1 recurso' : '') + '.' : x < 0 ? P.name + ' ataca un barco de ' + D.name + ' y pierde el suyo.' : 'Los barcos de ' + P.name + ' y ' + D.name + ' se cañonean y ninguno se hunde.', x < 0 ? def : p);
      fx(s, 'naval', { p, def, from: a.from, v: a.to, da: d1, dd: d2, ma: naval(s, a.from), md: naval(s, a.to), r: x > 0 ? 1 : x < 0 ? -1 : 0, rob }); return done(s);
    }
    case 'shoot': { // el cañón: de lejos, sin tropas de por medio y sin conquistar
      if (s.fired) err('Solo un cañonazo por turno.');
      const A = s.B[a.from], B = s.B[a.to]; if (!A || A.o !== p || A.e !== 'canon') err('Ahí no tienes un cañón.');
      if (shootable(s, a.from).indexOf(a.to) < 0) err(peace(s) || 'Ese objetivo no está al alcance del cañón.');
      if (P.hand.piedra < 1) err('Te falta 1 de piedra para la bala.');
      P.hand.piedra--; s.fired = true;
      const D = s.players[B.o], def = B.o, d = 1 + ri(s, 6), wall = B.e === 'muralla', r = d - (wall ? GUN_WALL : 0), hit = r >= GUN_HIT, full = r >= GUN_FULL, had = B.tr;
      const kill = hit ? Math.min(B.tr, full ? 2 : 1) : 0, broke = full && B.e ? B.e : null; B.tr -= kill; if (broke) B.e = null;
      const prize = hit ? takeRandom(s, D, 1) : {}, rob = total(prize); give(P, prize); robo(s, p, def, prize); st(s, p, 'tiro'); st(s, p, 'dn'); st(s, p, 'ds', d); if (hit) st(s, p, 'diana'); if (kill) st(s, p, 'baja', kill);
      const bits = [kill ? 'cae' + (kill > 1 ? 'n ' : ' ') + kill + (kill > 1 ? ' tropas' : ' tropa') : '', broke ? 'se rompe su ' + EDIF[broke].n.toLowerCase() : '', rob ? 'le quita 1 recurso' : ''].filter(Boolean);
      say(s, P.name + (hit ? ' acierta un cañonazo a ' : ' dispara el cañón a ') + D.name + (hit ? (bits.length ? ': ' + lista(bits) : '') : ' y falla') + '.', p);
      fx(s, 'shot', { p, def, from: a.from, v: a.to, die: d, wall, hit, full, kill, broke, rob, m: had }); return done(s);
    }
    case 'card': {
      const i = P.cards.findIndex(c => c.id === a.id), c = P.cards[i]; if (!c) err('No tienes esa carta.');
      if (c.k === 'reliquia') err('La reliquia no se juega: ya cuenta.');
      if (c.new) err('Esta carta podrás jugarla en tu próximo turno.'); if (s.played) err('Solo una carta por turno.');
      const B = s.B[a.at]; let gig = null, tra = null;
      if (c.k === 'mercenarios') { if (legalTroop(s, p).indexOf(a.at) < 0) err('Elige un asentamiento tuyo con sitio.'); B.tr = Math.min(cap(B), B.tr + 2); }
      if (c.k === 'rayo') { if (!B || ally(s, B.o, p) || !B.tr) err('Elige un rival con tropas.'); st(s, p, 'baja', Math.min(2, B.tr)); B.tr = Math.max(0, B.tr - 2); }
      if (c.k === 'gigante') { // la fortaleza desaparece entera, con sus tropas y su edificio especial, y el sitio queda libre
        if (aplastables(s, p).indexOf(a.at) < 0) err(B && B.lv === 2 && B.cap ? 'Las capitales no se pueden destruir.' : 'Elige una fortaleza rival.');
        gig = { v: a.at, who: B.o, from: cuna(s, p, a.at), m: B.tr, broke: B.e }; if (B.tr) st(s, p, 'baja', B.tr); delete s.B[a.at];
      }
      if (c.k === 'traicion') { if (traidores(s, p).indexOf(a.at) < 0) err(legalTroop(s, p).length ? 'Elige un rival con tropas.' : 'No tienes sitio para otra tropa.'); tra = { v: a.at, who: B.o, to: refugio(s, p, a.at) }; B.tr--; s.B[tra.to].tr++; st(s, p, 'trai'); }
      if (c.k === 'incendio') { if (burnable(s, p).indexOf(a.at) < 0) err('Ese camino no se puede quemar.'); delete s.E[a.at]; }
      if (c.k === 'espia') { const V = s.players[a.who]; if (!V || ally(s, a.who, p) || !total(V.hand)) err('Elige un rival con recursos.'); const got = takeRandom(s, V, 2); give(P, got); robo(s, p, a.who, got); }
      if (c.k === 'cosecha') { if (!Array.isArray(a.res) || a.res.length !== 2 || a.res.some(r => RES.indexOf(r) < 0)) err('Elige 2 recursos.'); a.res.forEach(r => P.hand[r]++); }
      if (c.k === 'silbato') moveDragon(s, p, a.hex, a.victim);
      if (c.k === 'escudo') P.shield = true;
      if (c.k === 'ingenieros') { const n = Math.min(2, left(s, p, 'camino')); if (n < 1 || !legalRoads(s, p).length) err('No tienes dónde poner caminos.'); s.freeRoads = n; }
      P.cards.splice(i, 1); P.played++; s.played = true;
      if (gig) { say(s, P.name + ' suelta al Gigante Palomo, que destruye una fortaleza de ' + name(s, gig.who) + '.', p); fx(s, 'play', Object.assign({ p, k: c.k }, gig)); return done(s); }
      if (tra) { say(s, 'Una tropa de ' + name(s, tra.who) + ' se pasa al bando de ' + P.name + '.', p); fx(s, 'play', Object.assign({ p, k: c.k }, tra)); return done(s); }
      say(s, P.name + ' juega ' + CARDS[c.k].n + (a.who !== undefined ? ' contra ' + name(s, a.who) : B && B.o !== p ? ' contra ' + name(s, B.o) : '') + '.', p);
      fx(s, 'play', { p, k: c.k, v: c.k === 'mercenarios' || c.k === 'rayo' ? a.at : null, e: c.k === 'incendio' ? a.at : null, who: c.k === 'espia' ? a.who : null });
      if (c.k === 'silbato') { const q = s.fx.length, x = s.fx[q - 1], y = s.fx[q - 2], t = x.i; x.i = y.i; y.i = t; s.fx[q - 1] = y; s.fx[q - 2] = x; }
      return done(s);
    }
    case 'bank': {
      const r = rate(s, p, a.give); if (RES.indexOf(a.give) < 0 || RES.indexOf(a.get) < 0 || a.give === a.get) err('Elige recursos distintos.');
      if (P.hand[a.give] < r) err('Necesitas ' + r + ' iguales.'); const port = byPort(s, p, a.give); if (port) s.ported = (s.ported || 0) + 1; P.hand[a.give] -= r; P.hand[a.get]++; st(s, p, 'cambio');
      say(s, P.name + ' cambia ' + cuanto(r, a.give) + ' por ' + cuanto(1, a.get) + (port ? ' en el puerto' : '') + '.', p); fx(s, 'bank', { p, give: a.give, n: r, get: a.get }); return done(s);
    }
    case 'offer': {
      const d = cuenta(a.give), q = cuenta(a.want), eq = a.to !== undefined; // a.to: solo para ese compañero, y entonces no hace falta darle nada
      if (eq && (a.to === p || !s.players[a.to] || !ally(s, a.to, p))) err('Eso solo se le pide a tu equipo.');
      if (d < 0 || q < 1 || (!d && !eq)) err(eq ? 'Elige qué le pides.' : 'Pon algo en los dos lados.'); if (!canPay(P.hand, a.give)) err('No tienes lo que ofreces.');
      s.offers = (s.offers || 0) + 1; s.trade = { id: s.cid++, p, give: a.give, want: a.want, ans: {} }; if (eq) { s.trade.to = a.to; s.players.forEach((_, i) => { if (i !== p && i !== a.to) s.trade.ans[i] = false; }); }
      fx(s, 'offer', { p }); say(s, P.name + (d ? ' ofrece ' + (eq ? 'a ' + name(s, a.to) + ' ' : '') + listRes(a.give) + ' a cambio de ' + listRes(a.want) : ' le pide ' + listRes(a.want) + ' a ' + name(s, a.to)) + '.', p); return done(s);
    }
    case 'deal': {
      if (!s.trade || !s.trade.ans[a.with]) err('Ese jugador no ha aceptado.'); cierra(s, a.with); return done(s);
    }
    case 'nodeal': s.trade = null; return done(s);
    case 'end': s.freeRoads = 0; s.trade = null; P.cards.forEach(c => { c.new = false; }); refresh(s, p); if (s.phase !== 'over') { nextTurn(s); refresh(s); } return s;
  }
  err('Acción desconocida.');
}
function done(s) { refresh(s); return s; }

/* ---------- lo que ve cada uno ---------- */
export function view(s, me) {
  const o = Object.assign({}, s); delete o.rng; delete o.evDeck;
  o.me = me; o.players = s.players.map((p, i) => {
    const mio = i === me || (me >= 0 && ally(s, i, me)); // entre compañeros no hay secretos
    const q = Object.assign({}, p, { nHand: total(p.hand), nCards: p.cards.length, pts: points(s, i, mio || s.phase === 'over').total, troops: troops(s, i), road: longest(s, i) });
    if (!mio && s.phase !== 'over') { delete q.hand; delete q.cards; q.missions = p.missions.filter(m => m.done); }
    return q;
  });
  return o;
}

/* ---------- partidas guardadas de antes de las ovejas ---------- */
export function migrate(s) {
  if (!s.tes) s.tes = { madera: 0, piedra: 0, trigo: 0, oveja: 0, mana: 0 }; if (s.bet === undefined) s.bet = null;
  const f = o => { if (o && o.hierro !== undefined) { o.oveja = (o.oveja || 0) + o.hierro; delete o.hierro; } };
  s.players.forEach(p => f(p.hand)); f(s.tes); if (s.trade) { f(s.trade.give); f(s.trade.want); }
  s.hexes.forEach(h => { if (h.t === 'mina') h.t = 'prado'; }); (s.ports || []).forEach(q => { if (q.r === 'hierro') q.r = 'oveja'; });
  if (s.event === 'fiebre') s.event = 'corderos'; s.evDeck = (s.evDeck || []).map(k => (k === 'fiebre' ? 'corderos' : k)); s.fx = (s.fx || []).filter(x => JSON.stringify(x).indexOf('hierro') < 0 && x.k !== 'fiebre'); return s;
}
