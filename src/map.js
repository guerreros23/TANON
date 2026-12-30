// Mapa con piezas 3D pre-renderizadas, iconos e imágenes.
import { G, TERR, total } from './engine.js';
export const PCOL = [
  { n: 'Carmesí', c: '#ec2f3b', d: '#8f1420', j: '#e52a39' }, { n: 'Azul', c: '#3a78ff', d: '#173c8f', j: '#3563ee' }, { n: 'Marfil', c: '#fdf6e4', d: '#a08a5c', j: '#f3ecd6', k: '#c98f3f' },
  { n: 'Naranja', c: '#ff8c14', d: '#97470a', j: '#f07e35' }, { n: 'Turquesa', c: '#1fd6c2', d: '#0b6d66', j: '#13ccb9' }, { n: 'Rosa', c: '#ff66b5', d: '#96286a', j: '#ec4f9f' },
  { n: 'Verde', c: '#a4e635', d: '#4a7408', j: '#93dc22' }, { n: 'Violeta', c: '#a873ff', d: '#4b1f9c', j: '#8d4df2' },
];
/* ---------- imágenes ---------- */
const url = {};
export function art(n) {
  if (url[n]) return url[n]; const b = window.VB_ART[n]; if (!b) { console.warn('falta imagen', n); return ''; }
  const s = atob(b), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
  return (url[n] = URL.createObjectURL(new Blob([u], { type: 'image/webp' })));
}
export const pic = (n, cls, alt) => '<img class="' + (cls || '') + '" src="' + art(n) + '" alt="' + (alt || '') + '" draggable="false">';
export function preload(names) { return Promise.all(names.map(n => new Promise(ok => { const m = new Image(); m.onload = m.onerror = () => ok(m); m.src = art(n); }))); }
export function cssArt() { const r = document.documentElement.style; ['oro', 'piedra', 'rojo', 'perga', 'marco'].forEach(k => r.setProperty('--u-' + k, 'url(' + art('u_' + k) + ')')); r.setProperty('--wood', 'url(' + art('madera_f') + ')'); r.setProperty('--parch', 'url(' + art('pergamino') + ')'); r.setProperty('--sea', 'url(' + art('mar') + ')'); }
const THREE = { espadas: 'i_cuartel', cuartel: 'i_campamento' };
['madera', 'piedra', 'trigo', 'oveja', 'mana', 'tropa', 'carta', 'camino', 'aldea', 'fortaleza', 'muralla', 'mercado', 'torre', 'canon', 'templo', 'dragon', 'corona', 'punto', 'trato', 'rollo', 'barco', 'cofre'].forEach(k => { THREE[k] = 'i_' + k; });
export const icon = (k, cls) => (THREE[k] ? pic(THREE[k], 'i i3 ' + (cls || '')) : '<svg class="i ' + (cls || '') + '" viewBox="0 0 24 24" aria-hidden="true">' + (I[k] || '') + '</svg>');
export const die = (n, roll) => pic('dado' + n, 'die' + (roll ? ' roll' : ''), String(n));
const I = {
  menu: '<path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" stroke-width="2.400" stroke-linecap="round"/>',
  x: '<path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="2.600" stroke-linecap="round"/>',
  ok: '<path d="M4 13l5 5L20 6" stroke="currentColor" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
  reloj: '<circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="2.200" fill="none"/><path d="M12 7v5l3 3" stroke="currentColor" stroke-width="2.200" fill="none" stroke-linecap="round"/>',
  mapa: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" stroke="currentColor" stroke-width="2.400" fill="none" stroke-linecap="round"/>',
  son: '<path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16 9q3 3 0 6M18.500 6.500q5 5.500 0 11" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/>',
  fuego: '<path d="M12.500 1.500c.6 4 5.500 6 5.500 12a6 6 0 0 1-12 .5c0-2.600 1.300-4.300 2.600-5.700.2 1.900.9 2.900 1.900 3.300C10 8 10 4.500 12.500 1.500z" fill="currentColor"/>',
  mar: '<path d="M1.500 9.500c2.300-3 4.800-3 7 0s4.700 3 7 0 4.700-3 7 0v4c-2.300-3-4.700-3-7 0s-4.700 3-7 0-4.700-3-7 0zM1.500 16c2.300-2 4.800-2 7 0s4.700 2 7 0 4.700-2 7 0v3c-2.300-2-4.700-2-7 0s-4.700 2-7 0-4.700-2-7 0z" fill="currentColor"/>',
  luna: '<path d="M20.500 14.800A9 9 0 1 1 9.600 3.200a7.300 7.300 0 0 0 10.900 11.600z" fill="currentColor"/>',
  bosque: '<path d="M12 1.200l5.200 7h-2.700l4.500 6h-3l4 5.300h-6.400V23h-3.200v-3.500H4l4-5.300H5l4.500-6H6.800z" fill="currentColor"/>',
  salir: '<path d="M10 4H4v16h6M9 12h11M16 7l5 5-5 5" stroke="currentColor" stroke-width="2.400" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
};

/* ---------- proyección ---------- */
export const K = Math.sin(55 * Math.PI / 180), H = Math.cos(55 * Math.PI / 180); // cuánto se ve en pantalla una unidad de suelo y una de altura
const f = n => n.toFixed(3);
export const pj = p => ({ x: p.x, y: p.y * K });
export const vpos = (s, v) => pj(G(s).verts[v]);
export const hpos = (s, h) => pj(G(s).hexes[h]);
const SIZE = { 2: [1518 / 128, 1272 / 128], 3: [1961 / 128, 1586 / 128], 4: [2404 / 128, 1900 / 128] }; // tamaño de la isla en unidades
export const tokY = h => h.y * K - .06; // centro de la ficha del número
export function portPos(s, q) { const g = G(s), e = g.edges[q.e], a = pj(g.verts[e.a]), b = pj(g.verts[e.b]), h = pj(g.hexes[e.h[0]]), x = (a.x + b.x) / 2, y = (a.y + b.y) / 2, L = Math.hypot(x - h.x, y - h.y) || 1, nx = (x - h.x) / L, ny = (y - h.y) / L; return { a, b, r: q.r, nx, ny, x: x + nx * .82, y: y + ny * .74 }; }
// Dónde fondea el barco de un asentamiento: en el agua, cerca de él y donde menos estorbe a los puertos y a las demás aldeas. En puntos del mapa
export const BQ = { s: .85, y: .338 }; // tamaño del barco y lo que sube su dibujo desde la línea de flotación
const AM = {}; export function amarre(s, v) {
  const g = G(s), junto = Object.keys(s.B).filter(w => +w < +v && s.B[w].sh && Math.hypot(g.verts[w].x - g.verts[v].x, g.verts[w].y - g.verts[v].y) < 3).map(w => amarre(s, +w)), k = [s.R, (s.ports || []).map(q => q.e), v].concat(junto.map(p => p.x.toFixed(2) + p.y.toFixed(2))).join(':'); if (AM[k]) return AM[k]; // junto: los barcos que ya hay al lado
  const V = g.verts[v], C = V.h.map(h => g.hexes[h]), ox = V.x - C.reduce((a, h) => a + h.x, 0) / C.length, oy = V.y - C.reduce((a, h) => a + h.y, 0) / C.length, a0 = Math.atan2(oy, ox), PT = (s.ports || []).map(q => { const p = portPos(s, q); return { x: p.x + p.nx * .16, y: p.y + p.ny * .12 }; }), D = (x, y) => Math.min.apply(null, g.hexes.map(h => Math.hypot(h.x - x, h.y - y))); let m = null;
  for (let i = -9; i <= 9; i++) for (let j = 0; j < 14; j++) {
    const a = a0 + i * .16, d = .72 + j * .1, x = V.x + Math.cos(a) * d, y = V.y + Math.sin(a) * d, Y = y * K; let n = Math.abs(i) * .08 + d * .3 + 6 * (Math.max(0, Math.abs(x) + .62 - SIZE[s.R][0] / 2) + Math.max(0, Math.abs(Y - .25) + .55 - SIZE[s.R][1] / 2));
    [[-.42, -.05], [0, -.12], [.42, -.05], [0, .1], [-.3, .08], [.3, .08]].forEach(q => { const t = D(x + q[0], y + q[1] / K); if (t < 1.06) n += (1.06 - t) * 6; }); // el casco, siempre en el agua
    n += 12 * Math.max(0, .8 - Math.abs(V.x + .06 - x)) * Math.max(0, Math.min(V.y * K + .58, Y + .15) - Math.max(V.y * K - .55, Y - .78)); // ni tapa a la aldea ni la aldea a él
    junto.forEach(p => { n += 22 * Math.max(0, .95 - Math.abs(p.x - x)) * Math.max(0, .62 - Math.abs(p.y - Y)); });
    PT.forEach(p => { n += 9 * Math.max(0, 1.02 - Math.abs(p.x - x)) * Math.max(0, Math.min(p.y + .5, Y + .15) - Math.max(p.y - .66, Y - .78)); }); // ni los barcos de los puertos ni sus carteles
    g.verts.forEach((w, z) => { if (z === +v || !w.mar) return; const dx = Math.max(0, .82 - Math.abs(w.x - x)), dy = Math.max(0, .62 - Math.abs(w.y * K - Y + .12)); n += dx * dy * 2.4; });
    if (!m || n < m.n) m = { n, x, y: Y };
  }
  return (AM[k] = { x: m.x, y: m.y, n: m.n, f: m.x < 0 ? 1 : 0 });
}
// Por dónde navega un barco de un punto a otro: rodeando la isla por el lado más corto
export function ruta(s, A, B) {
  const g = G(s), pol = p => ({ a: Math.atan2(p.y / K, p.x), r: Math.hypot(p.x, p.y / K) }), a = pol(A), b = pol(B); let d = b.a - a.a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; const C = g.verts.filter(v => v.mar).map(v => ({ a: Math.atan2(v.y, v.x), r: Math.hypot(v.x, v.y) })), n = Math.max(2, Math.ceil(Math.abs(d) / .1)), l = [];
  const orilla = q => C.reduce((m, c) => { let z = Math.abs(c.a - q) % (2 * Math.PI); z = Math.min(z, 2 * Math.PI - z); return z < .34 ? Math.max(m, c.r) : m; }, 0) + 1.12;
  for (let i = 0; i <= n; i++) { const k = i / n, q = a.a + d * k, r0 = a.r + (b.r - a.r) * k, w = Math.min(1, Math.sin(Math.PI * k) * 2.4) * Math.min(1, Math.abs(d) / .35), R = r0 + (Math.max(r0, orilla(q)) - r0) * w; l.push({ x: Math.cos(q) * R, y: Math.sin(q) * R * K }); } l[0] = { x: A.x, y: A.y }; l[n] = { x: B.x, y: B.y }; return l;
}
export const cofre = s => { const h = G(s).hexes[s.dragon], p = hpos(s, s.dragon), hay = (x, y) => h.v.some(v => s.B[v] && Math.abs(G(s).verts[v].x - h.x - x) < .1 && Math.abs(G(s).verts[v].y - h.y - y) < .1), k = hay(.866, .5) && !hay(-.866, .5) ? -1 : 1; return { x: p.x + k * (hay(.866 * k, .5) ? .26 : .42), y: p.y + (hay(0, 1) ? .26 : .36) }; }; // dónde está el tesoro: en la casilla del dragón, por el lado que tenga libre
export function world(s) { return SIZE[s.R]; }
export function mapBox(s) { const w = Math.sqrt(3) * (2 * s.R + 1) + 1.9, h = (3 * s.R + 2) * K + 2.3; return [-w / 2, -h / 2 - .1, w, h]; }

// Terreno: se compone una sola vez en un lienzo
export async function paintTerrain(cv, s, big) { // big: en la tele, números y carteles más grandes
  const g = G(s), W = world(s), px = Math.round(Math.min(s.R === 4 ? 2700 : 2300, Math.max(1500, window.innerWidth * (window.devicePixelRatio || 1) * 1.6)) / W[0]);
  const PT = (s.ports || []).map(q => portPos(s, q)), names = ['isla' + s.R, 'ficha', 'a_barco'].concat(s.ports ? ['i_madera', 'i_piedra', 'i_trigo', 'i_oveja', 'i_mana'] : []).concat(s.hexes.map((h, i) => 't_' + h.t + (h.t === 'guarida' ? 0 : (i * 7 + 1) % 3)));
  const im = {}; (await preload(names)).forEach((m, i) => { im[names[i]] = m; });
  cv.width = Math.round(W[0] * px); cv.height = Math.round(W[1] * px); const c = cv.getContext('2d'); c.imageSmoothingQuality = 'high'; c.scale(px, px); c.translate(W[0] / 2, W[1] / 2);
  c.drawImage(im[names[0]], -W[0] / 2, -W[1] / 2, W[0], W[1]);
  g.hexes.forEach((h, i) => c.drawImage(im['t_' + s.hexes[i].t + (s.hexes[i].t === 'guarida' ? 0 : (i * 7 + 1) % 3)], h.x - 1, h.y * K - .13 * H - 1.25, 2, 2.5));
  // Puertos: muelles, barco y cartel con el cambio
  PT.forEach(q => { [q.a, q.b].forEach(v => { const dx = q.x - v.x, dy = q.y - v.y, L = Math.hypot(dx, dy), x0 = v.x + dx * .08, y0 = v.y + dy * .08, k = .74; c.lineCap = 'butt'; c.strokeStyle = 'rgba(8,30,50,.35)'; c.lineWidth = .15; c.beginPath(); c.moveTo(x0 + .03, y0 + .06); c.lineTo(x0 + dx * k + .03, y0 + dy * k + .06); c.stroke(); c.strokeStyle = '#5b3218'; c.lineWidth = .14; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x0 + dx * k, y0 + dy * k); c.stroke(); c.strokeStyle = '#b5793f'; c.lineWidth = .11; c.setLineDash([.075, .02]); c.beginPath(); c.moveTo(x0, y0); c.lineTo(x0 + dx * k, y0 + dy * k); c.stroke(); c.setLineDash([]); }); });
  PT.forEach(q => { const f = q.x < 0; c.save(); c.translate(q.x + q.nx * .16, q.y + q.ny * .12 - .16); if (f) c.scale(-1, 1); c.drawImage(im.a_barco, -.56, -.62, 1.12, 1.12); c.restore(); });
  PT.forEach(q => { const x = q.x + q.nx * .16, y = q.y + q.ny * .12 + .3, m = big ? 1.28 : 1, w = (q.r ? .74 : .5) * m, h = .3 * m; c.fillStyle = '#3a1a10'; c.strokeStyle = '#f0b440'; c.lineWidth = .035; c.beginPath(); c.moveTo(x - w / 2 + .1, y - h / 2); c.arcTo(x + w / 2, y - h / 2, x + w / 2, y + h / 2, .12); c.arcTo(x + w / 2, y + h / 2, x - w / 2, y + h / 2, .12); c.arcTo(x - w / 2, y + h / 2, x - w / 2, y - h / 2, .12); c.arcTo(x - w / 2, y - h / 2, x + w / 2, y - h / 2, .12); c.closePath(); c.fill(); c.stroke();
    c.save(); c.translate(x + (q.r ? .16 * m : 0), y); c.scale(.01 * m, .01 * m); c.font = '800 23px "Alegreya Sans",sans-serif'; c.fillStyle = '#fff'; c.textAlign = 'center'; c.fillText(q.r ? '2:1' : '3:1', 0, 8); c.restore(); if (q.r) c.drawImage(im['i_' + q.r], x - .39 * m, y - .22 * m, .42 * m, .42 * m); });
  g.hexes.forEach((h, i) => {
    const n = s.hexes[i].n; if (!n) return; const hot = n === 6 || n === 8, p = 6 - Math.abs(7 - n), x = h.x, y = tokY(h);
    const m = big ? 1.12 : 1; c.drawImage(im.ficha, x - .45 * m, y - .45 * m, .9 * m, .9 * m); c.fillStyle = hot ? '#cf1029' : '#2a1a10'; c.textAlign = 'center'; c.textBaseline = 'alphabetic';
    c.save(); c.translate(x, y); c.scale(.01, .01); c.font = '800 ' + (big ? 49 : 38) + 'px "Alegreya Sans",sans-serif'; c.fillText(String(n), 0, big ? 9 : 4); c.restore();
    for (let q = 0; q < p; q++) { c.beginPath(); c.arc(x + (q - (p - 1) / 2) * .07 * m, y + .105 + (big ? .055 : 0), .026 * m, 0, 7); c.fill(); }
  });
}
const hexPts = (g, h, k) => h.v.map(v => f(h.x + (g.verts[v].x - h.x) * k) + ',' + f((h.y + (g.verts[v].y - h.y) * k) * K)).join(' ');
const image = (n, x, y, w, extra) => '<image href="' + art(n) + '" x="' + f(x - w / 2) + '" y="' + f(y - w / 2) + '" width="' + f(w) + '" height="' + f(w) + '" ' + (extra || '') + '/>';

export const SPOT = { e: { x: -.31, y: .37 }, s: { x: .33, y: .33 } }; // dónde van el edificio especial y la tropa, respecto a la esquina
export const PIE = { torre: .052, mercado: -.001, templo: -.009, cuartel: -.024, muralla: -.017, canon: -.012 }; // dónde pisa cada edificio especial, por debajo de SPOT.e: cada dibujo está encuadrado a su altura
export const DRAG = { s: .66, y: -.42 }; // tamaño del dragón posado y dónde pone los pies, respecto al centro de la casilla
const EDGE = '#2b160a';
let vivo = ''; export const ponVivo = h => { vivo = h; }; // el dragón que respira (dragon.js), cuando sus dibujos ya están listos
// Un tramo de camino: sus extremos, su color y el dibujo de los adoquines según hacia dónde va
const tramo = (s, e) => { const E = G(s).edges[e], A = G(s).verts[E.a], B = G(s).verts[E.b], c = s.players[s.E[e]].color; let an = Math.round(Math.atan2(A.y - B.y, B.x - A.x) * 180 / Math.PI); an = (an + 360) % 180; return { a: pj(A), b: pj(B), va: E.a, vb: E.b, q: PCOL[c], n: 'road' + c + '_' + (an === 90 ? 0 : an === 150 ? 1 : 2) }; };
const CAPAS = q => [[.33, EDGE, 0], [.33, EDGE, .05], [.265, q.d, .05], [.265, q.k || '#fff6de', 0]]; // borde oscuro, canto y bordillo claro
export function camino(s, e) { // el mismo camino, para pintarlo en un lienzo con las cuentas en casillas: así se puede quemar
  const t = tramo(s, e); return { a: t.a, b: t.b, va: t.va, vb: t.vb, n: t.n, clave: e + '_' + s.E[e], pinta(c, im, codos) { c.lineCap = 'round'; CAPAS(t.q).forEach(z => { c.lineWidth = z[0]; c.strokeStyle = z[1]; c.beginPath(); c.moveTo(t.a.x, t.a.y + z[2]); c.lineTo(t.b.x, t.b.y + z[2]); c.stroke(); }); c.drawImage(im, (t.a.x + t.b.x) / 2 - .625, (t.a.y + t.b.y) / 2 - .625, 1.25, 1.25); codos.forEach(p => { c.fillStyle = t.q.j; c.beginPath(); c.ellipse(p.x, p.y, .1, .09, 0, 0, 7); c.fill(); }); } };
}
const cuerpo = (b, x, y, c) => [b.lv === 1 ? ['aldea' + c, x, y + .02, 1.2] : ['fort' + c, x, y - .03, 1.36]].concat(b.cap ? [['corona', x + (b.lv === 2 ? .47 : .38), y - (b.lv === 2 ? .5 : .4), .46]] : [], b.e ? [['e_' + b.e, x + SPOT.e.x, y + SPOT.e.y - .1, b.e === 'canon' ? .86 : .74]] : []); // los dibujos de una aldea: [cuál, x, y, ancho]
let deQuien = null, deBulto = [], sinEl = []; export function bultos(s, velado) { // lo que está de pie en el mapa y tapa a quien pasa por detrás: cada dibujo y, al final, a qué altura pisa. velado: sin el dragón, que se está transparentando
  if (s !== deQuien) { deQuien = s; deBulto = []; Object.keys(s.B).forEach(k => { const p = vpos(s, +k); cuerpo(s.B[k], p.x, p.y, 0).forEach(q => deBulto.push(q.concat(p.y + (q[0][1] === '_' ? SPOT.e.y : .13)))); }); const D = G(s).hexes[s.dragon], y = (D.y + DRAG.y) * K; deBulto.push(['dragon', D.x, y - .45 * H * DRAG.s, 2.7 * DRAG.s, y + .08]); sinEl = deBulto.slice(0, -1); } return velado ? sinEl : deBulto;
}
// Piezas vivas, cada una con su clave para no redibujar lo que no cambia
export function pieces(s, no, big) {
  const g = G(s), out = []; const col = p => s.players[p].color;
  if (no) g.hexes.forEach((h, i) => { if (TERR[s.hexes[i].t] === no) out.push({ k: 'n' + i, y: -99, h: '<polygon points="' + hexPts(g, h, .97) + '" fill="#0b1230" opacity=".5"/>' }); });
  // Caminos por capas (borde oscuro, canto, bordillo claro y adoquines): los tramos seguidos se funden en uno
  const J = {};
  Object.keys(s.E).forEach(e => {
    const E = g.edges[e], t = tramo(s, e), a = t.a, b = t.b, z = CAPAS(t.q), k = e + '_' + s.E[e];
    const ln = ([w, c, y]) => '<line x1="' + f(a.x) + '" y1="' + f(a.y + y) + '" x2="' + f(b.x) + '" y2="' + f(b.y + y) + '" stroke="' + c + '" stroke-width="' + w + '" stroke-linecap="round"/>';
    out.push({ k: 'ra' + k, y: -94, c: 'road', h: ln(z[0]) + ln(z[1]) }, { k: 'rb' + k, y: -93, c: 'road', h: ln(z[2]) },
      { k: 'rc' + k, y: -92, c: 'road', h: ln(z[3]) }, { k: 'rd' + k, y: -91, c: 'road', h: image(t.n, (a.x + b.x) / 2, (a.y + b.y) / 2, 1.25) });
    [E.a, E.b].forEach(v => { const z = v + '_' + s.E[e]; J[z] = (J[z] || 0) + 1; });
  });
  Object.keys(J).forEach(z => { const q = z.split('_'), P = vpos(s, +q[0]); if (!s.B[q[0]]) out.push({ k: 'rj' + z, y: -90, c: 'road', h: '<ellipse cx="' + f(P.x) + '" cy="' + f(P.y) + '" rx=".1" ry=".09" fill="' + PCOL[col(+q[1])].j + '"/>' }); });
  Object.keys(s.B).forEach(v => {
    const b = s.B[v], V = g.verts[v], c = col(b.o), x = V.x, y = V.y * K; let o = '';
    if (s.players[b.o].shield) o += '<ellipse class="dome" cx="' + f(x) + '" cy="' + f(y - .02) + '" rx=".74" ry=".72"/>';
    cuerpo(b, x, y, c).forEach(q => { o += image(q[0], q[1], q[2], q[3]); });
    if (b.tr) o += image('sold' + c, x + SPOT.s.x, y + SPOT.s.y - .13, .78) + '<g transform="translate(' + f(x + .37) + ' ' + f(y + .5) + ')' + (big ? ' scale(1.25)' : '') + '"><circle r=".165" fill="#1c120c" stroke="#f0b440" stroke-width=".036"/><text y=".088" text-anchor="middle" font-size=".265" font-weight="800" fill="#fff">' + b.tr + '</text></g>';
    out.push({ k: 'b' + v + '_' + b.lv + '_' + b.o, y: V.y, c: 'set', d: 'data-s="' + v + '"', h: '<ellipse cx="' + f(x) + '" cy="' + f(y) + '" rx=".5" ry=".5" fill="transparent"/>' + o });
  });
  Object.keys(s.B).forEach(v => { if (!s.B[v].sh) return; const p = amarre(s, v), c = col(s.B[v].o); out.push({ k: 'sh' + v + '_' + s.B[v].o, y: p.y / K, c: 'nave', d: 'data-s="' + v + '"', h: '<ellipse cx="' + f(p.x) + '" cy="' + f(p.y - .02) + '" rx=".55" ry=".17" fill="#eafaff" opacity=".34"/><g class="boya" style="animation-delay:-' + (v % 7 * .5) + 's"><g transform="translate(' + f(p.x) + ' ' + f(p.y - BQ.y) + ')' + (p.f ? ' scale(-1 1)' : '') + '">' + image('barco' + c, 0, 0, 1.6 * BQ.s) + '</g></g>' }); });
  const D = g.hexes[s.dragon], tes = s.tes ? total(s.tes) : 0; if (tes) { const { x, y } = cofre(s), w = .5 + .028 * Math.min(10, tes); out.push({ k: 'tes' + s.dragon, y: D.y + .3, c: 'tes', h: image('cofre', x, y - w * .36, w) + '<g transform="translate(' + f(x + w * .42) + ' ' + f(y - .02) + ')' + (big ? ' scale(1.25)' : '') + '"><circle r=".15" fill="#1c120c" stroke="#f0b440" stroke-width=".034"/><text y=".08" text-anchor="middle" font-size=".235" font-weight="800" fill="#ffe28a">' + tes + '</text></g>' }); }
  out.push({ k: 'drg', y: D.y - .1, c: 'drg', st: 'transform:translate(' + f(D.x) + 'px,' + f((D.y + DRAG.y) * K) + 'px)', h: vivo || '<g class="breath">' + image('dragon', 0, -.45 * H * DRAG.s, 2.7 * DRAG.s) + '</g>' });
  return out.sort((a, b) => a.y - b.y);
}
export function marks(s, m) {
  const g = G(s); let o = '';
  const line = (e, k) => { const a = g.verts[g.edges[e].a], b = g.verts[g.edges[e].b]; return 'x1="' + f(a.x + (b.x - a.x) * k) + '" y1="' + f((a.y + (b.y - a.y) * k) * K) + '" x2="' + f(b.x + (a.x - b.x) * k) + '" y2="' + f((b.y + (a.y - b.y) * k) * K) + '"'; };
  (m.hexes || []).forEach(i => { o += '<g class="pk' + (m.sel === 'h' + i ? ' sel' : '') + '" data-pick="h' + i + '"><polygon class="hxp" points="' + hexPts(g, g.hexes[i], .84) + '"/></g>'; });
  (m.edges || []).forEach(e => { o += '<g class="pk' + (m.sel === 'e' + e ? ' sel' : '') + '" data-pick="e' + e + '"><line ' + line(e, .1) + ' stroke="transparent" stroke-width=".6"/><line class="lb" ' + line(e, .22) + '/><line class="ln" ' + line(e, .22) + '/></g>'; });
  (m.verts || []).forEach(v => { const V = g.verts[v], on = !!s.B[v]; o += '<g class="pk' + (m.sel === 'v' + v ? ' sel' : '') + '" data-pick="v' + v + '" transform="translate(' + f(V.x) + ' ' + f(V.y * K) + ')"><ellipse rx=".48" ry=".44" fill="transparent"/>' + (on ? '<ellipse class="ring" rx=".56" ry=".46"/>' : '<ellipse class="dot" rx=".19" ry=".155"/>') + '</g>'; });
  (m.ships || []).forEach(v => { const p = amarre(s, v); o += '<g class="pk' + (m.sel === 's' + v ? ' sel' : '') + '" data-pick="s' + v + '" transform="translate(' + f(p.x) + ' ' + f(p.y - .12) + ')"><ellipse rx=".6" ry=".5" fill="transparent"/><ellipse class="ring" rx=".66" ry=".5"/></g>'; });
  const cruz = p => '<path class="cz" d="M' + f(p.x - .13) + ' ' + f(p.y - .11) + 'l.26 .22m0 -.22l-.26 .22"/>', V = i => pj(g.verts[i]), M = e => { const a = V(g.edges[e].a), b = V(g.edges[e].b); return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; };
  if (m.no) o = '<g class="czs">' + m.no.map(i => cruz(m.b === 'camino' ? M(i) : V(i)).replace(/class="cz"/, 'class="cz b"') + cruz(m.b === 'camino' ? M(i) : V(i))).join('') + '</g>' + o;
  return o;
}
export const hexGlow = (s, i) => '<polygon class="hit" points="' + hexPts(G(s), G(s).hexes[i], .98) + '"/>';
export function rise(s, i, res, k) { const h = hpos(s, i); return '<g class="rise" style="animation-delay:' + (k * .12) + 's">' + image('i_' + res, h.x + (k % 3 - 1) * .3, h.y - .2, .62) + '</g>'; }
