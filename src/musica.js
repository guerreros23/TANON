// Música medieval compuesta para el juego. Se toca en directo con las muestras de fx.js: así puede cambiar con lo que pasa y no se repite igual.
import { snd, mesa, sonando, alSonar, trae, muestras, toca, nota } from './fx.js';
const N = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, az = (a, b) => a + Math.random() * (b - a), uno = l => l[Math.floor(Math.random() * l.length)];
// «D4 1 E4 .5»: notas con lo que duran. Un guion es silencio
const mel = s => { const l = s.replace(/\|/g, ' ').trim().split(/\s+/), o = []; let t = 0; for (let i = 0; i < l.length; i += 2) { const d = +l[i + 1]; if (l[i] !== '-') o.push([12 * (+l[i].slice(-1) + 1) + N[l[i][0]] + (l[i][1] === '#' ? 1 : 0), t, d]); t += d; } return o; };
// Acordes: nota grave y tercera (0: solo quinta, sin mayor ni menor)
const AC = { Dm: [50, 3], D5: [50, 0], D: [50, 4], C: [48, 4], F: [53, 4], G: [43, 4], Am: [45, 3], A5: [45, 0], Bb: [46, 4], Em: [52, 3] };

/* ---------- mientras se juega: arpa, flauta y chelos, en compás de tres ---------- */
const MAPA = {
  a: { c: 'Dm Dm C Dm F C Am D5', m: mel('D4 1 E4 .5 F4 .5 A4 1 | G4 .5 F4 .5 E4 .5 F4 .5 D4 1 | E4 1.5 F4 .5 G4 1 | A4 3 | C5 1 A4 .5 B4 .5 C5 1 | B4 .5 A4 .5 G4 1 E4 1 | A4 1 G4 .5 F4 .5 E4 1 | D4 3') },
  b: { c: 'F C G Dm F C Am D5', m: mel('A4 1 C5 1.5 D5 .5 | C5 .5 B4 .5 G4 2 | B4 1 D5 1.5 C5 .5 | A4 3 | F4 1 A4 1 C5 1 | D5 .5 C5 .5 B4 .5 A4 .5 G4 1 | A4 .5 B4 .5 C5 1 A4 .5 G4 .5 | A4 3') },
  c: { c: 'Am G F C Dm C Am D5', m: mel('E5 2 D5 1 | D5 .5 C5 .5 B4 2 | C5 1 B4 .5 A4 .5 F4 1 | G4 3 | F4 1 G4 1 A4 1 | G4 .5 F4 .5 E4 1 C4 1 | E4 1 G4 .5 F4 .5 E4 1 | D4 3') },
  d: { c: 'Dm C F C Dm G Am D5', m: mel('- 1 D4 1 A4 1 | G4 2 E4 1 | F4 1 G4 .5 A4 .5 C5 1 | G4 3 | - 1 A4 1 D5 1 | B4 1.5 C5 .5 D5 1 | C5 .5 B4 .5 A4 1 G4 1 | A4 3') },
};
function mapa(e) { // cada vuelta elige una parte, unos instrumentos y, de vez en cuando, otro tono
  e.n = (e.n || 0) + 1; if (e.n % 5 === 0) { e.tono = uno([0, -2, 3, -5].filter(x => x !== e.tono)); return { d: az(3, 5.5), l: [] }; } // un respiro
  const k = uno(Object.keys(MAPA).filter(x => x !== e.p)), T = MAPA[k], q = 60 / 74, B = 3 * q, l = [], tr = e.tono || 0, modo = e.n % 5 === 1 ? 0 : uno([1, 1, 2, 2, 3, 4].filter(x => x !== e.m)), pat = uno([0, 1, 2]); e.p = k; e.m = modo; // 0 arpa sola, 1 y 2 flauta, 3 canta el arpa, 4 flauta sobre una nota tenida
  const cs = T.c.split(' ');
  cs.forEach((c, i) => {
    const t = i * B, r = AC[c][0] + tr, h = AC[c][1], w = (x, y, v, d) => l.push(['arpa', r + x, t + y * q / 2, { v: v * az(.88, 1.08), d: d || B * .95 - y * q / 2 + .5, f: .7, p: x > 11 ? .22 : -.18 }]);
    if (i === 7) [0, 7, 12, 19, 24].forEach((x, j) => w(x, j * .13, .5, 2.4)); // acorde rasgueado para cerrar
    else if (modo === 4) { if (i % 2 === 0) { w(0, 0, .5); w(7, 1, .36); w(12, 2, .4); } }
    else if (modo === 3) { w(0, 0, .5); w(7, 2, .34); w(12, 4, .36); }
    else (pat === 0 ? [0, 7, 12, h ? 12 + h : 19, 19, h ? 12 + h : 12] : pat === 1 ? [0, null, 12, 19, 24, 19] : [0, 7, 12, 19, h ? 12 + h : 24, 12]).forEach((x, j) => { if (x !== null) w(x, j, j ? .36 : .55); });
    if (modo > 1) l.push(['chelo', (modo === 4 ? 50 + tr : r) - (r > 52 && modo !== 4 ? 12 : 0), t, { v: .36, a: .35, d: B, f: .6, p: -.25 }]); if (modo === 4) l.push(['chelo', 57 + tr, t, { v: .24, a: .5, d: B, f: .6, p: .25 }]);
    if (modo === 3) { l.push(['=marco', 0, t, { v: .40, r: .9 }], ['=mano', 0, t + 2 * q, { v: .24 }]); if (i % 2) l.push(['=mano', 0, t + 2.5 * q, { v: .17 }]); }
  });
  if (modo) T.m.forEach(x => { const v = .62 * az(.92, 1.06) * (x[2] > 1 ? 1 : .9); if (modo === 3) l.push(['arpa', x[0] + 12 + tr, x[1] * q, { v: v * .95, p: .15 }]); else l.push(['flauta', x[0] + tr, x[1] * q + az(0, .012), { v, a: .03, d: x[2] * q * .96, f: .10, p: .12 }]); });
  return { d: 8 * B + (modo === 0 ? 0 : uno([0, 0, B])), l };
}

/* ---------- la sala y el final: baile de taberna en seis por ocho ---------- */
const BAILE = {
  a: { c: 'D D C D D G C D', m: mel('D5 2 A4 1 F#4 2 A4 1 | D5 1 E5 1 D5 1 C5 1 B4 1 A4 1 | G4 2 C5 1 E5 2 C5 1 | D5 3 A4 3 | D5 2 A4 1 F#4 2 A4 1 | B4 1 C5 1 D5 1 E5 1 D5 1 B4 1 | C5 1 B4 1 A4 1 B4 1 A4 1 G4 1 | A4 2 F#4 1 D4 3') },
  b: { c: 'D D C D D G C D', m: mel('A5 2 F#5 1 D5 2 F#5 1 | G5 1 F#5 1 E5 1 F#5 1 E5 1 D5 1 | E5 2 C5 1 G4 2 C5 1 | D5 3 A4 3 | A5 2 F#5 1 D5 2 F#5 1 | G5 1 F#5 1 G5 1 D5 2 B4 1 | E5 1 D5 1 C5 1 B4 1 A4 1 G4 1 | A4 2 F#4 1 D4 3') },
  c: { c: 'G D C D G D C D', m: mel('B4 2 D5 1 G5 2 D5 1 | F#5 1 E5 1 D5 1 A4 3 | E5 2 C5 1 G4 1 A4 1 C5 1 | D5 2 E5 1 F#5 3 | G5 1 F#5 1 G5 1 D5 1 B4 1 D5 1 | A5 1 F#5 1 D5 1 A4 2 F#4 1 | G4 1 A4 1 B4 1 C5 1 E5 1 C5 1 | D5 6') },
};
function sala(e) {
  const q = 60 / (108 * 3), B = 6 * q, l = [], i0 = e.n = (e.n || 0) + 1, solo = i0 % 9 === 1, k = solo ? 'a' : ['a', 'a', 'b', 'b', 'c', 'a', 'b', 'c'][(i0 - 2) % 9] || 'a', T = BAILE[k], n = solo ? 4 : 8, canta = ['pito', 'laud', 'pito', 'dos'][Math.floor(i0 / 2) % 4];
  T.c.split(' ').slice(0, n).forEach((c, i) => {
    const t = i * B, r = AC[c][0], h = AC[c][1], g = (s, y, v, o) => l.push(['=' + s, 0, t + y * q, Object.assign({ v: v * az(.88, 1.08) }, o)]), a = (y, v) => [12, 12 + (h || 7), 19].forEach((x, j) => l.push(['laud', r + x, t + y * q + j * .011, { v: v * az(.85, 1.1), d: q * 1.4, f: .12, p: .25 }]));
    l.push(['laud', r, t, { v: .36, d: q * 2.6, p: .1 }], ['laud', r + (r > 45 ? -5 : 7), t + 3 * q, { v: .28, d: q * 2.4, p: .1 }]); a(2, .17); a(5, .19); if (i % 4 === 3) a(4, .12);
    g('marco', 0, .50); g('sordo', 3, .34); g('mano', 2, .28); g('mano', 5, .32); g('sonaja', 3, .28, { p: -.3 }); [1, 2, 4, 5].forEach(y => g('sonaja2', y, .15, { p: -.3 })); if (k !== 'a') { g('palmas', 3, .42, { p: .3 }); g('palmas2', 3, .30, { p: -.35, r: 1.08 }); } if (i % 8 === 7) { g('pande', 4, .26); g('pande', 5, .32); }
    if (i % 2 === 0) l.push(['chelo', 50, t, { v: .10, a: .2, d: 2 * B, f: .3, p: -.25 }], ['chelo', 57, t, { v: .06, a: .2, d: 2 * B, f: .3, p: -.25 }]);
  });
  if (!solo) T.m.forEach(x => { const v = az(.92, 1.06), t = x[1] * q; if (canta !== 'laud') l.push(['pito', x[0], t, { v: .60 * v, a: .012, d: x[2] * q * .86, f: .07, p: -.08 }]); if (canta !== 'pito') l.push([canta === 'dos' ? 'arpa' : 'laud', x[0] + (canta === 'dos' ? -12 : 0), t, { v: (canta === 'dos' ? .42 : .62) * v, d: x[2] * q * 1.2, f: .2, p: .12 }]); });
  return { d: n * B, l };
}

/* ---------- combates, cañonazos y dragón ---------- */
function batalla(e) {
  const q = 60 / 138 / 2, B = 8 * q, l = [], g = (s, t, v, o) => l.push(['=' + s, 0, t, Object.assign({ v: v * az(.9, 1.05) }, o)]); e.n = (e.n || 0) + 1; if (e.n === 1) { g('platos', 0, .42); g('bombo2', 0, .8); }
  [50, 46, 48, 45].forEach((r, i) => {
    const t = i * B; [0, 0, 12, 0, 0, 12, 0, 7].forEach((x, j) => { const f = j === 0 || j === 3 || j === 6; l.push(['golpe', r + x, t + j * q, { v: (f ? .62 : .34) * az(.92, 1.06), d: q * 1.1, f: .1, p: -.2 }]); if (f) l.push(['golpe', r - 12 + (r < 48 ? 12 : 0), t + j * q, { v: .4, d: q * 1.2, f: .1, p: .15 }]); });
    g('bombo', t, .62); g('marco2', t + 3 * q, .52); g('marco2', t + 6 * q, .56); [1, 2, 4, 5, 7].forEach(j => g('caja', t + j * q, j === 4 ? .48 : .26)); if (i === 3) [6, 6.5, 7, 7.5].forEach((j, z) => g('caja2', t + j * q, .34 + z * .08)); if (i % 2 === 0) g('timbal', t, .34);
    (i === 0 ? [[50, 0, 3], [57, 3, 3], [62, 6, 2]] : i === 1 ? [[62, 0, 4], [58, 4, 4]] : i === 2 ? [[60, 0, 3], [55, 3, 3], [60, 6, 2]] : [[57, 0, 6]]).forEach(x => l.push(['trompa', x[0], t + x[1] * q, { v: .78, a: .02, d: x[2] * q * .92, f: .14, p: .2 }]));
  });
  return { d: 4 * B, l };
}

/* ---------- fanfarria de la victoria ---------- */
function victoria() {
  const q = 60 / 104, l = [], g = (s, t, v, o) => l.push(['=' + s, 0, t * q, Object.assign({ v }, o)]), v1 = mel('D5 .75 D5 .25 D5 .5 F#5 .5 A5 2 | G5 .5 F#5 .5 E5 .5 F#5 .5 D5 1 A4 1 | B4 .75 C#5 .25 D5 .5 E5 .5 F#5 1 E5 1 | D5 .5 F#5 .5 A5 4'), v2 = mel('A4 .75 A4 .25 A4 .5 D5 .5 F#5 2 | E5 .5 D5 .5 C#5 .5 D5 .5 A4 1 F#4 1 | G4 .75 A4 .25 B4 .5 C#5 .5 D5 1 C#5 1 | A4 .5 D5 .5 F#5 4');
  v1.forEach(x => l.push(['clarin', x[0], x[1] * q, { v: .50, a: .012, d: x[2] * q * .9, f: .1, p: .1 }])); v2.forEach(x => l.push(['clarin', x[0], x[1] * q + .008, { v: .32, a: .012, d: x[2] * q * .9, f: .1, p: -.15 }]));
  [[50, 0, 4], [57, 0, 4], [55, 4, 2], [50, 6, 2], [55, 8, 2], [57, 10, 2], [50, 12, .9], [50, 13, 4], [57, 13, 4], [62, 13, 4]].forEach(x => l.push(['trompa', x[0], x[1] * q, { v: .42, a: .02, d: x[2] * q * .92, f: .3, p: -.1 }]));
  [0, 2, 4, 6, 8, 10, 12, 13].forEach(t => g('timbal', t, .5)); [1.5, 1.75, 5.5, 5.75, 9.5, 9.75, 11.5, 11.75].forEach(t => g('caja', t, .3)); g('redoble', 10.2, .34); g('sube', 10, .30); g('plato', 13, .5); g('bombo2', 13, .7); g('aplauso', 13.3, .42);
  return { d: 19 * q, l };
}
export const TEMAS = { mapa, sala, batalla, victoria };
export const HACEN = { mapa: ['arpa', 'flauta', 'chelo', '=marco', '=mano'], sala: ['laud', 'pito', 'arpa', 'chelo', '=marco', '=sordo', '=mano', '=sonaja', '=sonaja2', '=palmas', '=palmas2', '=pande'], batalla: ['golpe', 'trompa', '=platos', '=bombo', '=bombo2', '=marco2', '=caja', '=caja2', '=timbal'], victoria: ['clarin', 'trompa', '=timbal', '=caja', '=redoble', '=sube', '=plato', '=bombo2', '=aplauso'] };
export const carga = (ac, k) => trae(ac, [].concat.apply([], HACEN[k].map(i => (i[0] === '=' ? [i.slice(1)] : muestras(i)))));
const ANTES = { golpe: .05, trompa: .03, flauta: .015, clarin: .015, chelo: .06 }; // lo que tarda en hablar cada instrumento
export const pon = (A, bus, x, t0) => { if (x[0][0] === '=') toca(A, bus, x[0].slice(1), t0 + x[2], x[3]); else nota(A, bus, x[0], x[1], Math.max(A.ac.currentTime, t0 + x[2] - (ANTES[x[0]] || 0)), x[3]); };

/* ---------- director ---------- */
let fondo = '', guerra = 0, P = {}, iv = 0; const E = {}; // P: lo que está sonando ahora, por tema. E: por dónde iba cada uno
function arranca(k) {
  const A = mesa(); if (!A || P[k]) return; const p = P[k] = { k, e: k === 'batalla' ? {} : E[k] || (E[k] = {}), bus: A.ac.createGain(), l: [], sig: 0, ok: false }; if (k === 'mapa' && (p.e.n + 1) % 5 === 0) p.e.n++; p.bus.gain.value = 0; p.bus.connect(A.mus);
  carga(A.ac, k).then(() => { if (P[k] !== p) return; const t = A.ac.currentTime; p.ok = true; p.sig = t + (k === 'batalla' ? .04 : k === 'victoria' ? .1 : .5); p.bus.gain.setValueAtTime(k === 'batalla' || k === 'victoria' ? 1 : .0001, t); if (k !== 'batalla' && k !== 'victoria') p.bus.gain.linearRampToValueAtTime(1, t + 2); late(); });
}
function para(k, s) { const p = P[k], A = mesa(); if (!p) return; delete P[k]; if (!A) return; const t = A.ac.currentTime, g = p.bus.gain; try { g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(0, t + s); } catch (e) {} setTimeout(() => { try { p.bus.disconnect(); } catch (e) {} }, s * 1000 + 300); }
function late() { // va encargando las notas un poco antes de que toquen
  const A = mesa(); if (!A) return; const sig = snd.on && snd.mus && sonando() ? (guerra ? 'batalla' : fondo) : '';
  Object.keys(P).forEach(k => { if (k !== sig) { if (k === 'batalla' && P[k].ok) { const t = A.ac.currentTime + .02; toca(A, A.mus, 'bombo2', t, { v: .7 }); [38, 50, 57].forEach(m => nota(A, A.mus, 'trompa', m + (m < 45 ? 12 : 0), t, { v: .4, d: .5, f: .5 })); } para(k, k === 'batalla' ? .35 : guerra ? .5 : 1.4); } });
  if (sig && !P[sig]) arranca(sig); const t = A.ac.currentTime;
  Object.keys(P).forEach(k => { const p = P[k]; if (!p.ok) return; if (p.sig < t - 1) p.sig = t + .1; // la tele se ha quedado parada: sigue desde ahora
    while (p.sig < t + 1.6) { if (p.una) { p.sig = 1e9; break; } const s = TEMAS[k](p.e); s.l.sort((a, b) => a[2] - b[2]); p.l = p.l.concat(s.l.map(x => [p.sig, x])); p.sig += s.d; if (k === 'victoria') { p.una = true; p.fin = p.sig; } }
    while (p.l.length && p.l[0][0] + p.l[0][1][2] < t + 1.1) { const x = p.l.shift(); if (x[0] + x[1][2] > t - .05) pon(A, p.bus, x[1], Math.max(x[0], t + .005 - x[1][2])); }
    if (k === 'victoria' && p.fin && t > p.fin - 1.5) { fondo = 'sala'; } });
}
// Qué suena: '' nada, 'sala', 'mapa' o 'victoria' (que al acabar pasa a la sala)
export function musica(k) { if (fondo === k || (k === 'victoria' && fondo === 'sala' && ya)) return; ya = k === 'victoria'; fondo = k; vivo(); }
let ya = false;
export function lucha(n) { guerra = Math.max(0, guerra + n); if (n > 0) vivo(); else setTimeout(vivo, 60); } // empieza (+1) o acaba (-1) una pelea
export function vivo() { if (!iv && (fondo || guerra)) iv = setInterval(late, 150); if (iv && !fondo && !guerra && !Object.keys(P).length) { clearInterval(iv); iv = 0; } late(); }
export const calla = () => { fondo = ''; guerra = 0; ya = false; Object.keys(P).forEach(k => para(k, .4)); vivo(); };
alSonar(() => vivo());
