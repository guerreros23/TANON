// El taller de los dibujos: abre las láminas (assets/h_*.webp), les pone el contorno de las piezas del mapa y las tiñe. Se hace una vez y en los ratos libres.
// Las láminas salen de art/laminas.py, que también apunta en laminas.js dónde está cada dibujo. Todo va dentro del juego: no se pide nada a la red.
import { art } from './map.js';
import { LAM } from './laminas.js';

export const PI2 = Math.PI * 2, RAD = Math.PI / 180;
export const SOL = { x: .487, y: -.614 }; // adónde cae la sombra de algo que está a una unidad de altura
export const az = (a, b) => a + Math.random() * (b - a), tope = (x, a, b) => Math.max(a, Math.min(b, x)), suave = t => { t = tope(t, 0, 1); return t * t * (3 - 2 * t); }, mez = (a, b, t) => a + (b - a) * t;
export const paso = (l, t) => { let i = 0; while (i < l.length - 1 && t >= l[i + 1][0]) i++; return l[i][1]; }; // qué dibujo toca: [[desde, dibujo], …]

export const lienzo = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
const abre = async n => { // descodifica fuera del hilo principal si el navegador sabe, para no dar tirones
  if (window.createImageBitmap) try { const t = atob(window.VB_ART[n]), b = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) b[i] = t.charCodeAt(i); return await createImageBitmap(new Blob([b], { type: 'image/webp' })); } catch (e) {}
  return new Promise((ok, no) => { const m = new Image(); m.onload = () => ok(m); m.onerror = no; m.src = art(n); });
};
export const copia = m => { const c = lienzo(m.width, m.height); c.getContext('2d').drawImage(m, 0, 0); if (m.close) m.close(); return c; };
export const moja = (m, col, modo) => { const c = copia(m), x = c.getContext('2d'); x.globalCompositeOperation = modo; x.fillStyle = col; x.fillRect(0, 0, c.width, c.height); if (modo === 'multiply') { x.globalCompositeOperation = 'destination-in'; x.drawImage(m, 0, 0); } return c; };
let prisa = 0; export const conPrisa = n => { prisa += n; }; const hueco = () => new Promise(r => { if (!prisa && window.requestIdleCallback) window.requestIdleCallback(r, { timeout: 150 }); else setTimeout(r, 0); }); // cede el paso: los dibujos se preparan en los ratos libres, salvo que una escena los esté esperando
const CLARO = '#fffaec', OSCURO = '#261308', rueda = (n, f) => { for (let i = 0; i < n; i++) f(Math.cos(PI2 * i / n), Math.sin(PI2 * i / n)); }; // el filo claro y el borde oscuro de las piezas del mapa
async function ensancha(m, col, r, n) { // la silueta de m crecida r puntos
  const c = lienzo(m.width, m.height), x = c.getContext('2d'), l = [[0, 0]]; rueda(n, (a, b) => l.push([a * r, b * r])); for (const q of l) { x.drawImage(m, q[0], q[1]); await hueco(); } x.globalCompositeOperation = 'source-in'; x.fillStyle = col; x.fillRect(0, 0, c.width, c.height); return c;
}
export const celda = (q, i) => (q[0].length ? q[i] : [i % q[4] * q[0], Math.floor(i / q[4]) * q[1], q[0], q[1], q[2], q[3]]); // dónde está un dibujo en su lámina: x, y, ancho, alto y el punto que pisa el suelo. Hay láminas en cuadrícula y otras con cada dibujo a su medida
let banco = null; export function contornea(o, i) { // el contorno de un solo dibujo; se guarda para las siguientes veces
  if (o.hechos[i]) return; o.hechos[i] = 1; const q = celda(o.q, i), X = q[0], Y = q[1], w = q[2], h = q[3], d = o.c.getContext('2d'), t = banco && banco.width >= w && banco.height >= h ? banco : (banco = lienzo(Math.max(360, w), Math.max(340, h))), x = t.getContext('2d'), g = o.g || [2.95, 1.85];
  [[CLARO, g[0]], [OSCURO, g[1]]].forEach(z => { x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, t.width, t.height); rueda(8, (a, b) => x.drawImage(o.m, X, Y, w, h, a * z[1], b * z[1], w, h)); x.globalCompositeOperation = 'source-in'; x.fillStyle = z[0]; x.fillRect(0, 0, w, h); d.drawImage(t, 0, 0, w, h, X, Y, w, h); }); d.drawImage(o.m, X, Y, w, h, X, Y, w, h);
}
export function velo(m, r, g, b) { // de dibujo en gris a mancha transparente de un color
  const c = copia(m), x = c.getContext('2d'), d = x.getImageData(0, 0, c.width, c.height), p = d.data; for (let i = 0; i < p.length; i += 4) { p[i + 3] = p[i]; p[i] = r; p[i + 1] = g; p[i + 2] = b; } x.putImageData(d, 0, 0); return c;
}
function ascua(m) { // de dibujo en gris a fuego: lo blanco es lo que más quema
  const P = [[0, 120, 14, 6], [.16, 190, 34, 8], [.34, 250, 96, 14], [.55, 255, 176, 36], [.8, 255, 240, 160], [1.01, 255, 252, 230]], c = copia(m), x = c.getContext('2d'), d = x.getImageData(0, 0, c.width, c.height), p = d.data, T = [];
  for (let i = 0; i < 256; i++) { const t = i / 255; let j = 0; while (t >= P[j + 1][0]) j++; const k = (t - P[j][0]) / (P[j + 1][0] - P[j][0]); T.push([1, 2, 3].map(n => mez(P[j][n], P[j + 1][n], k)).concat(255 * tope((t - .05) / .12, 0, 1))); }
  for (let i = 0; i < p.length; i += 4) { const t = T[p[i]]; p[i] = t[0]; p[i + 1] = t[1]; p[i + 2] = t[2]; p[i + 3] = t[3]; } x.putImageData(d, 0, 0); return c;
}
function tine(m, c) { // la tropa está vestida de un verde que no sale en nada más: se cambia por la tela del color c, con sus luces y sus sombras
  const o = lienzo(m.width, m.height), x = o.getContext('2d'); x.drawImage(m, 0, 0); const d = x.getImageData(0, 0, o.width, o.height), p = d.data, t = LAM.tela.t[c], r = LAM.tela.r, b = LAM.tela.b, f = 1 / (1 - Math.max(r, b)), T = [0, 1, 2].map(k => Array.from({ length: 256 }, (_, i) => { const y = i / 255 * 8, j = Math.min(7, Math.floor(y)); return mez(t[j][k], t[j + 1][k], y - j); }));
  for (let i = 0; i < p.length; i += 4) { if (!p[i + 3]) continue; const R = p[i], G = p[i + 1], B = p[i + 2], n = R > B ? R : B; if (G - n < 7) continue; const v = Math.min(255, (G - n) * f | 0); p[i] = R - v * r + T[0][v]; p[i + 1] = G - v + T[1][v]; p[i + 2] = B - v * b + T[2][v]; } x.putImageData(d, 0, 0); return o;
}
const sombras = {}; export function silueta(n) { // el contorno de una pieza del mapa, más negro cuanto más arriba: para tiznarla. La primera vez se prepara y hay que esperar
  if (sombras[n] === undefined) { sombras[n] = null; const m = new Image(); m.onload = () => { const c = lienzo(200, 200), x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 170); g.addColorStop(0, '#140a06'); g.addColorStop(.45, 'rgba(20,10,6,.75)'); g.addColorStop(1, 'rgba(20,10,6,0)'); x.drawImage(m, 0, 0, 200, 200); x.globalCompositeOperation = 'source-in'; x.fillStyle = g; x.fillRect(0, 0, 200, 200); sombras[n] = c; }; m.src = art(n); } return sombras[n];
}
const mascaras = {}; export function mascara(n) { // lo que tapa una pieza del mapa: su dibujo macizo, sin la sombra. La primera vez también hay que esperar
  if (mascaras[n] === undefined) { mascaras[n] = null; const m = new Image(); m.onload = () => { const c = lienzo(240, 240), x = c.getContext('2d'); x.drawImage(m, 0, 0, 240, 240); const d = x.getImageData(0, 0, 240, 240), p = d.data; for (let i = 3; i < p.length; i += 4) p[i] = tope((p[i] - 200) * 5.5, 0, 255); x.putImageData(d, 0, 0); mascaras[n] = c; }; m.src = art(n); } return mascaras[n];
}
const luces = {}; export function halo(col, aro) { // resplandor redondo, o solo su borde
  const k = col + (aro ? 'o' : ''); if (luces[k]) return luces[k]; const c = lienzo(96, 96), x = c.getContext('2d'), g = x.createRadialGradient(48, 48, 0, 48, 48, 48); (aro ? [[0, 0], [.62, 0], [.8, .35], [.92, 1], [1, 0]] : [[0, 1], [.22, .7], [.55, .2], [1, 0]]).forEach(q => g.addColorStop(q[0], 'rgba(' + col + ',' + q[1] + ')')); x.fillStyle = g; x.fillRect(0, 0, 96, 96); return (luces[k] = c);
}
export const L = {}; const cola = {}; // láminas listas y las que están en camino
const VER = ['v-90', 'v-60', 'v-30', 'v0', 'v30', 'v60', 'v90', 'aire', 'suelo'];
async function carga(k) {
  if (k[0] === '=') return copia(await abre(k.slice(1))); // un dibujo del juego tal cual, para pintarlo en una mesa
  if (k === 'humo') { const m = copia(await abre('h_humo')); return { polvo: moja(m, '#e2c696', 'multiply'), humo: moja(m, '#7d746c', 'multiply'), hollin: moja(m, '#4a4340', 'multiply'), claro: moja(m, '#fff4df', 'multiply'), tierra: moja(m, '#c39a68', 'multiply'), magia: moja(m, '#c9a0ff', 'multiply'), negro: moja(m, '#1d1512', 'multiply'), f0: moja(m, '#fff3b4', 'multiply'), f1: moja(m, '#ffc23a', 'multiply'), f2: moja(m, '#ff7d18', 'multiply'), f3: moja(m, '#d8380c', 'multiply'), llama: ascua(await abre('h_llama')) }; }
  const hoja = async (n, q, g) => { const m = copia(await abre('h_' + n)); return { m, c: lienzo(m.width, m.height), q, g, hechos: [] }; };
  if (k === 'dragon') { const o = {}; for (const v of VER) { o[v] = await hoja(v, LAM[v]); await hueco(); } o.sombra = velo(copia(await abre('h_sombra')), 9, 20, 34); return o; }
  if (k === 'fuego' || k === 'reposo') { const o = await hoja(k, LAM[k]); await hueco(); if (k === 'fuego') o.sombra = velo(copia(await abre('h_sombra2')), 9, 20, 34); return o; } // el dragón que sopla, da zarpazos y cae; y el que descansa
  if (k === 'orco') return hoja(k, LAM.orco, GORDO);
  if (k === 'bichos' || k === 'carreta') return hoja(k, LAM[k], k === 'bichos' ? [3, 1.9] : [3.4, 2.1]);
  if (k.indexOf('ladron') === 0) { const m = tine(copia(await abre('h_espia')), +k.slice(6)); return { m, c: lienzo(m.width, m.height), q: LAM.espia, g: GORDO, hechos: [] }; } // el espía, con el pañuelo del color de quien lo manda
  if (k.indexOf('gigante') === 0) { const m = tine(copia(await abre('h_gigante')), +k.slice(7)); return { m, c: lienzo(m.width, m.height), q: LAM.gigante, g: [4.4, 2.8], hechos: [] }; } // con la faja del color de quien lo suelta
  if (k.indexOf('flota') === 0) { const m = tine(copia(await abre('h_barco')), +k.slice(5)); return { m, c: lienzo(m.width, m.height), q: LAM.barco, g: [3.4, 2.1], hechos: [] }; } // los barcos, con la vela de su dueño; los piratas van en la misma lámina
  if (k === 'tela') return copia(await abre('h_sold')); // los soldados sin teñir
  if (k.indexOf('tropa') === 0) { await pide('tela'); await hueco(); const m = tine(L.tela, +k.slice(5)); return { m, c: lienzo(m.width, m.height), q: LAM.sold, g: GORDO, hechos: [] }; }
  const m = copia(await abre('h_' + k)); let R = {}; await hueco();
  if (LAM[k].g) { const g = copia(await abre('h_' + k + '_g')), luz = lienzo(g.width, g.height), x = luz.getContext('2d'), n = velo.apply(null, [g].concat(LUZ[k])); x.globalAlpha = .34; for (let i = 0; i < 16; i++) x.drawImage(n, Math.cos(i * .8) * (1 + i % 4), Math.sin(i * .8) * (1 + i % 4)); R = { raja: velo(g, 30, 10, 44), blanca: velo(g, 255, 240, 255), luz }; await hueco(); }
  return Object.assign(R, { filo: await ensancha(m, CLARO, 5.5, 12), borde: await ensancha(m, OSCURO, 3.5, 8), base: m, tierra: k === 'torre' ? moja(m, '#a8713c', 'multiply') : null });
}
const LUZ = { torre: [168, 84, 255], templo: [255, 186, 60], muralla: [255, 120, 30] }; // lo que se ve por las grietas
const GORDO = [4.1, 2.6]; // el contorno de los soldados del mapa es más grueso que el del dragón
export async function repasa(o) { for (let i = 0; o.m && i < (o.q[0].length ? o.q.length : o.q[5]); i++) if (!o.hechos[i]) { await hueco(); contornea(o, i); } o.m = null; } // va poniendo contornos sin prisa y suelta el original, que ya no hace falta
export const suelta = k => { delete L[k]; delete cola[k]; }; // lo que casi nunca sale no se queda ocupando memoria
export const repasaDragon = async () => { for (const v of VER) if (L.dragon) await repasa(L.dragon[v]); if (L.fuego) await repasa(L.fuego); };
const vez = []; let caben = 5; // los edificios que hay guardados: caben todos, salvo en una tele justita, que solo se queda con los últimos
export const cabe = (k, justa) => { if (justa) caben = 3; return vez.indexOf(k) < 0 && vez.length < caben; }; // si se puede ir preparando sin echar a otro
let mini = null; // el navegador deja para luego lo pintado en un lienzo y lo hace de golpe la primera vez que se usa, en plena escena: así queda hecho antes, de uno en uno
const asienta = async o => { mini = mini || lienzo(1, 1).getContext('2d'); for (const c of o && o.getContext ? [o] : Object.keys(o).map(n => o[n])) if (c && c.getContext) { await hueco(); mini.drawImage(c, 0, 0, 1, 1, 0, 0, 1, 1); mini.getImageData(0, 0, 1, 1); } return o; };
export const pide = k => { // trae una lámina y la prepara
  if (!cola[k]) cola[k] = carga(k).then(asienta).then(o => { L[k] = o; }, () => { cola[k] = null; }); if (k === 'torre' || !(LAM[k] && LAM[k].pu)) return cola[k]; // las piedras de la torre valen para más cosas
  const i = vez.indexOf(k); if (i >= 0) vez.splice(i, 1); vez.push(k); const p = cola[k]; if (vez.length > caben) { const v = vez.shift(); if (L[v]) { delete L[v]; delete cola[v]; } else vez.unshift(v); } return p;
};
