// Mapa con piezas 3D pre-renderizadas, iconos e imágenes.
import { G, TERR } from './engine.js';
export const PCOL = [
  { n: 'Carmesí', c: '#e5383b', d: '#8f1420' }, { n: 'Azul', c: '#3f7cf4', d: '#173c8f' }, { n: 'Marfil', c: '#f7f0df', d: '#9a8d6d' },
  { n: 'Naranja', c: '#ff8f1f', d: '#97470a' }, { n: 'Turquesa', c: '#27d6c5', d: '#0b6d66' }, { n: 'Rosa', c: '#ff76bd', d: '#96286a' },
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
['madera', 'piedra', 'trigo', 'hierro', 'mana', 'tropa', 'carta', 'camino', 'aldea', 'fortaleza', 'muralla', 'mercado', 'torre', 'templo', 'dragon', 'corona', 'punto', 'trato', 'rollo'].forEach(k => { THREE[k] = 'i_' + k; });
export const icon = (k, cls) => (THREE[k] ? pic(THREE[k], 'i i3 ' + (cls || '')) : '<svg class="i ' + (cls || '') + '" viewBox="0 0 24 24" aria-hidden="true">' + (I[k] || '') + '</svg>');
export const die = (n, roll) => pic('dado' + n, 'die' + (roll ? ' roll' : ''), String(n));
const I = {
  menu: '<path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" stroke-width="2.400" stroke-linecap="round"/>',
  x: '<path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="2.600" stroke-linecap="round"/>',
  ok: '<path d="M4 13l5 5L20 6" stroke="currentColor" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
  reloj: '<circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="2.200" fill="none"/><path d="M12 7v5l3 3" stroke="currentColor" stroke-width="2.200" fill="none" stroke-linecap="round"/>',
  mapa: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" stroke="currentColor" stroke-width="2.400" fill="none" stroke-linecap="round"/>',
  son: '<path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16 9q3 3 0 6M18.500 6.500q5 5.500 0 11" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/>',
  salir: '<path d="M10 4H4v16h6M9 12h11M16 7l5 5-5 5" stroke="currentColor" stroke-width="2.400" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
};

/* ---------- proyección ---------- */
const K = Math.sin(55 * Math.PI / 180), H = Math.cos(55 * Math.PI / 180);
const f = n => n.toFixed(3);
export const pj = p => ({ x: p.x, y: p.y * K });
export const vpos = (s, v) => pj(G(s).verts[v]);
export const hpos = (s, h) => pj(G(s).hexes[h]);
const SIZE = { 2: [1304 / 110, 1092 / 110], 3: [1685 / 110, 1362 / 110], 4: [2066 / 110, 1632 / 110] }; // tamaño de la isla en unidades
export function portPos(s, q) { const g = G(s), e = g.edges[q.e], a = pj(g.verts[e.a]), b = pj(g.verts[e.b]), h = pj(g.hexes[e.h[0]]), x = (a.x + b.x) / 2, y = (a.y + b.y) / 2, L = Math.hypot(x - h.x, y - h.y) || 1, nx = (x - h.x) / L, ny = (y - h.y) / L; return { a, b, r: q.r, nx, ny, x: x + nx * .82, y: y + ny * .74 }; }
export function world(s) { return SIZE[s.R]; }
export function mapBox(s) { const w = Math.sqrt(3) * (2 * s.R + 1) + 1.9, h = (3 * s.R + 2) * K + 2.3; return [-w / 2, -h / 2 - .1, w, h]; }

// Terreno: se compone una sola vez en un lienzo
export async function paintTerrain(cv, s) {
  const g = G(s), W = world(s), px = Math.round(Math.min(s.R === 4 ? 2700 : 2300, Math.max(1500, window.innerWidth * (window.devicePixelRatio || 1) * 1.6)) / W[0]);
  const PT = (s.ports || []).map(q => portPos(s, q)), names = ['isla' + s.R, 'ficha', 'a_barco'].concat(s.ports ? ['i_madera', 'i_piedra', 'i_trigo', 'i_hierro', 'i_mana'] : []).concat(s.hexes.map((h, i) => 't_' + h.t + (h.t === 'guarida' ? 0 : (i * 7 + 1) % 3)));
  const im = {}; (await preload(names)).forEach((m, i) => { im[names[i]] = m; });
  cv.width = Math.round(W[0] * px); cv.height = Math.round(W[1] * px); const c = cv.getContext('2d'); c.imageSmoothingQuality = 'high'; c.scale(px, px); c.translate(W[0] / 2, W[1] / 2);
  c.drawImage(im[names[0]], -W[0] / 2, -W[1] / 2, W[0], W[1]);
  c.fillStyle = 'rgba(60,36,14,.38)'; g.hexes.forEach(h => { c.beginPath(); h.v.forEach((v, i) => { const V = g.verts[v]; c[i ? 'lineTo' : 'moveTo'](V.x + .05, V.y * K + .13); }); c.fill(); });
  g.hexes.forEach((h, i) => c.drawImage(im['t_' + s.hexes[i].t + (s.hexes[i].t === 'guarida' ? 0 : (i * 7 + 1) % 3)], h.x - 1, h.y * K - .13 * H - 1.25, 2, 2.5));
  // Puertos: muelles, barco y cartel con el cambio
  PT.forEach(q => { [q.a, q.b].forEach(v => { const dx = q.x - v.x, dy = q.y - v.y, L = Math.hypot(dx, dy), x0 = v.x + dx * .08, y0 = v.y + dy * .08, k = .74; c.lineCap = 'butt'; c.strokeStyle = 'rgba(8,30,50,.35)'; c.lineWidth = .15; c.beginPath(); c.moveTo(x0 + .03, y0 + .06); c.lineTo(x0 + dx * k + .03, y0 + dy * k + .06); c.stroke(); c.strokeStyle = '#5b3218'; c.lineWidth = .14; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x0 + dx * k, y0 + dy * k); c.stroke(); c.strokeStyle = '#b5793f'; c.lineWidth = .11; c.setLineDash([.075, .02]); c.beginPath(); c.moveTo(x0, y0); c.lineTo(x0 + dx * k, y0 + dy * k); c.stroke(); c.setLineDash([]); }); });
  PT.forEach(q => { const f = q.x < 0; c.save(); c.translate(q.x + q.nx * .16, q.y + q.ny * .12 - .16); if (f) c.scale(-1, 1); c.drawImage(im.a_barco, -.56, -.62, 1.12, 1.12); c.restore(); });
  PT.forEach(q => { const x = q.x + q.nx * .16, y = q.y + q.ny * .12 + .3, w = q.r ? .74 : .5, h = .3; c.fillStyle = '#3a1a10'; c.strokeStyle = '#f0b440'; c.lineWidth = .035; c.beginPath(); c.moveTo(x - w / 2 + .1, y - h / 2); c.arcTo(x + w / 2, y - h / 2, x + w / 2, y + h / 2, .12); c.arcTo(x + w / 2, y + h / 2, x - w / 2, y + h / 2, .12); c.arcTo(x - w / 2, y + h / 2, x - w / 2, y - h / 2, .12); c.arcTo(x - w / 2, y - h / 2, x + w / 2, y - h / 2, .12); c.closePath(); c.fill(); c.stroke();
    c.save(); c.translate(x + (q.r ? .16 : 0), y); c.scale(.01, .01); c.font = '800 23px "Alegreya Sans",sans-serif'; c.fillStyle = '#fff'; c.textAlign = 'center'; c.fillText(q.r ? '2:1' : '3:1', 0, 8); c.restore(); if (q.r) c.drawImage(im['i_' + q.r], x - .39, y - .22, .42, .42); });
  g.hexes.forEach((h, i) => {
    const n = s.hexes[i].n; if (!n) return; const hot = n === 6 || n === 8, p = 6 - Math.abs(7 - n), x = h.x, y = (h.y + .36) * K;
    c.drawImage(im.ficha, x - .4, y - .03 * H - .4, .8, .8); c.fillStyle = hot ? '#c3142d' : '#2a1a10'; c.textAlign = 'center'; c.textBaseline = 'alphabetic';
    c.save(); c.translate(x, y); c.scale(.01, .01); c.font = '800 33px "Alegreya Sans",sans-serif'; c.fillText(String(n), 0, 5.5); c.restore();
    for (let q = 0; q < p; q++) { c.beginPath(); c.arc(x + (q - (p - 1) / 2) * .066, y + .12, .024, 0, 7); c.fill(); }
  });
}
const hexPts = (g, h, k) => h.v.map(v => f(h.x + (g.verts[v].x - h.x) * k) + ',' + f((h.y + (g.verts[v].y - h.y) * k) * K)).join(' ');
const image = (n, x, y, w, extra) => '<image href="' + art(n) + '" x="' + f(x - w / 2) + '" y="' + f(y - w / 2) + '" width="' + f(w) + '" height="' + f(w) + '" ' + (extra || '') + '/>';

// Piezas vivas, cada una con su clave para no redibujar lo que no cambia
export function pieces(s, no) {
  const g = G(s), out = []; const col = p => s.players[p].color;
  if (no) g.hexes.forEach((h, i) => { if (TERR[s.hexes[i].t] === no) out.push({ k: 'n' + i, y: -99, h: '<polygon points="' + hexPts(g, h, .97) + '" fill="#0b1230" opacity=".5"/>' }); });
  Object.keys(s.E).forEach(e => {
    const E = g.edges[e], a = g.verts[E.a], b = g.verts[E.b]; let an = Math.round(Math.atan2(a.y - b.y, b.x - a.x) * 180 / Math.PI); an = (an + 360) % 180;
    const o = an === 90 ? 0 : an === 150 ? 1 : 2; out.push({ k: 'r' + e + '_' + s.E[e], y: -50 + (a.y + b.y) / 2, c: 'road', h: image('road' + col(s.E[e]) + '_' + o, (a.x + b.x) / 2, (a.y + b.y) / 2 * K, 1.08) });
  });
  Object.keys(s.B).forEach(v => {
    const b = s.B[v], V = g.verts[v], c = col(b.o), x = V.x, y = V.y * K; let o = '';
    if (s.players[b.o].shield) o += '<ellipse class="dome" cx="' + f(x) + '" cy="' + f(y - .12) + '" rx=".62" ry=".6"/>';
    if (b.e) o += image('e_' + b.e, x - .46, y + .06 - .16 * H, .74);
    o += b.lv === 1 ? image('aldea' + c, x, y - .17 * H * 1.4 + .04, 1.4) : image('fort' + c, x, y - .34 * H * 1.25 + .06, 1.3 * 1.25);
    if (b.cap) o += image('i_corona', x + .43, y - (b.lv === 2 ? .52 : .36), .34);
    if (b.tr) o += image('sold' + c, x + .34, y + .17 - .2 * H, .74) + '<g transform="translate(' + f(x + .56) + ' ' + f(y + .27) + ')"><circle r=".145" fill="#1c120c" stroke="#f0b440" stroke-width=".032"/><text y=".075" text-anchor="middle" font-size=".225" font-weight="800" fill="#fff">' + b.tr + '</text></g>';
    out.push({ k: 'b' + v + '_' + b.lv + '_' + b.o, y: V.y, c: 'set', d: 'data-s="' + v + '"', h: '<ellipse cx="' + f(x) + '" cy="' + f(y - .1) + '" rx=".42" ry=".4" fill="transparent"/>' + o });
  });
  const D = g.hexes[s.dragon]; out.push({ k: 'drg', y: D.y + .16, c: 'drg', st: 'transform:translate(' + f(D.x) + 'px,' + f((D.y + .12) * K) + 'px)', h: '<g class="breath">' + image('dragon', 0, -.5 * H * .72, 2.3 * .72) + '</g>' });
  return out.sort((a, b) => a.y - b.y);
}
export function marks(s, m) {
  const g = G(s); let o = '';
  const line = (e, k) => { const a = g.verts[g.edges[e].a], b = g.verts[g.edges[e].b]; return 'x1="' + f(a.x + (b.x - a.x) * k) + '" y1="' + f((a.y + (b.y - a.y) * k) * K) + '" x2="' + f(b.x + (a.x - b.x) * k) + '" y2="' + f((b.y + (a.y - b.y) * k) * K) + '"'; };
  (m.hexes || []).forEach(i => { o += '<g class="pk' + (m.sel === 'h' + i ? ' sel' : '') + '" data-pick="h' + i + '"><polygon class="hxp" points="' + hexPts(g, g.hexes[i], .84) + '"/></g>'; });
  (m.edges || []).forEach(e => { o += '<g class="pk' + (m.sel === 'e' + e ? ' sel' : '') + '" data-pick="e' + e + '"><line ' + line(e, .1) + ' stroke="transparent" stroke-width=".6"/><line class="lb" ' + line(e, .22) + '/><line class="ln" ' + line(e, .22) + '/></g>'; });
  (m.verts || []).forEach(v => { const V = g.verts[v], on = !!s.B[v]; o += '<g class="pk' + (m.sel === 'v' + v ? ' sel' : '') + '" data-pick="v' + v + '" transform="translate(' + f(V.x) + ' ' + f(V.y * K) + ')"><ellipse rx=".48" ry=".44" fill="transparent"/>' + (on ? '<ellipse class="ring" rx=".56" ry=".46"/>' : '<ellipse class="dot" rx=".19" ry=".155"/>') + '</g>'; });
  return o;
}
export const hexGlow = (s, i) => '<polygon class="hit" points="' + hexPts(G(s), G(s).hexes[i], .98) + '"/>';
export function rise(s, i, res, k) { const h = hpos(s, i); return '<g class="rise" style="animation-delay:' + (k * .12) + 's">' + image('i_' + res, h.x + (k % 3 - 1) * .3, h.y - .2, .62) + '</g>'; }
