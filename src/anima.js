// Lo que se mueve sobre el mapa con dibujos de Blender: el dragón que vuela, los edificios que se parten, el polvo y las ondas.
// Las láminas (assets/h_*.webp) las hace art/laminas.py, que también apunta en laminas.js dónde está cada dibujo.
// Todo va en lienzos pegados al mapa: se mueven con la cámara y solo se cambia su transform, su opacidad o lo que llevan pintado.
import { art, K, H, DRAG } from './map.js';
import { LAM } from './laminas.js';

const PI2 = Math.PI * 2, RAD = Math.PI / 180, PD = 112; // puntos por unidad en las láminas del dragón
const RUMBO = -50; // hacia dónde mira en tierra: 0 es a la derecha y -90, hacia quien mira
const SOL = { x: .487, y: -.614 }; // adónde cae la sombra de algo que está a una unidad de altura
const az = (a, b) => a + Math.random() * (b - a), tope = (x, a, b) => Math.max(a, Math.min(b, x)), suave = t => { t = tope(t, 0, 1); return t * t * (3 - 2 * t); }, mez = (a, b, t) => a + (b - a) * t;

/* ---------- láminas ---------- */
const lienzo = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
const abre = async n => { // descodifica fuera del hilo principal si el navegador sabe, para no dar tirones
  if (window.createImageBitmap) try { const t = atob(window.VB_ART[n]), b = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) b[i] = t.charCodeAt(i); return await createImageBitmap(new Blob([b], { type: 'image/webp' })); } catch (e) {}
  return new Promise((ok, no) => { const m = new Image(); m.onload = () => ok(m); m.onerror = no; m.src = art(n); });
};
const copia = m => { const c = lienzo(m.width, m.height); c.getContext('2d').drawImage(m, 0, 0); if (m.close) m.close(); return c; };
const moja = (m, col, modo) => { const c = copia(m), x = c.getContext('2d'); x.globalCompositeOperation = modo; x.fillStyle = col; x.fillRect(0, 0, c.width, c.height); if (modo === 'multiply') { x.globalCompositeOperation = 'destination-in'; x.drawImage(m, 0, 0); } return c; };
let prisa = 0; const hueco = () => new Promise(r => { if (!prisa && window.requestIdleCallback) window.requestIdleCallback(r, { timeout: 150 }); else setTimeout(r, 0); }); // cede el paso: los dibujos se preparan en los ratos libres, salvo que una escena los esté esperando
const CLARO = '#fffaec', OSCURO = '#261308', rueda = (n, f) => { for (let i = 0; i < n; i++) f(Math.cos(PI2 * i / n), Math.sin(PI2 * i / n)); }; // el filo claro y el borde oscuro de las piezas del mapa
async function ensancha(m, col, r, n) { // la silueta de m crecida r puntos
  const c = lienzo(m.width, m.height), x = c.getContext('2d'), l = [[0, 0]]; rueda(n, (a, b) => l.push([a * r, b * r])); for (const q of l) { x.drawImage(m, q[0], q[1]); await hueco(); } x.globalCompositeOperation = 'source-in'; x.fillStyle = col; x.fillRect(0, 0, c.width, c.height); return c;
}
let taller = null; function contornea(o, i) { // el contorno de un solo dibujo de una lámina del dragón; se guarda para las siguientes veces
  if (o.hechos[i]) return; o.hechos[i] = 1; const q = o.q, w = q[0], h = q[1], X = i % q[4] * w, Y = Math.floor(i / q[4]) * h, d = o.c.getContext('2d'), t = taller || (taller = lienzo(360, 340)), x = t.getContext('2d');
  [[CLARO, 2.95], [OSCURO, 1.85]].forEach(z => { x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, t.width, t.height); rueda(8, (a, b) => x.drawImage(o.m, X, Y, w, h, a * z[1], b * z[1], w, h)); x.globalCompositeOperation = 'source-in'; x.fillStyle = z[0]; x.fillRect(0, 0, w, h); d.drawImage(t, 0, 0, w, h, X, Y, w, h); }); d.drawImage(o.m, X, Y, w, h, X, Y, w, h);
}
function velo(m, r, g, b) { // de dibujo en gris a mancha transparente de un color
  const c = copia(m), x = c.getContext('2d'), d = x.getImageData(0, 0, c.width, c.height), p = d.data; for (let i = 0; i < p.length; i += 4) { p[i + 3] = p[i]; p[i] = r; p[i + 1] = g; p[i + 2] = b; } x.putImageData(d, 0, 0); return c;
}
const luces = {}; function halo(col, aro) { // resplandor redondo, o solo su borde
  const k = col + (aro ? 'o' : ''); if (luces[k]) return luces[k]; const c = lienzo(96, 96), x = c.getContext('2d'), g = x.createRadialGradient(48, 48, 0, 48, 48, 48); (aro ? [[0, 0], [.62, 0], [.8, .35], [.92, 1], [1, 0]] : [[0, 1], [.22, .7], [.55, .2], [1, 0]]).forEach(q => g.addColorStop(q[0], 'rgba(' + col + ',' + q[1] + ')')); x.fillStyle = g; x.fillRect(0, 0, 96, 96); return (luces[k] = c);
}
const L = {}, cola = {}; // láminas listas y las que están en camino
const VER = ['v-90', 'v-60', 'v-30', 'v0', 'v30', 'v60', 'v90', 'aire', 'suelo'];
async function carga(k) {
  if (k === 'humo') { const m = copia(await abre('h_humo')); return { polvo: moja(m, '#e2c696', 'multiply'), humo: moja(m, '#7d746c', 'multiply'), hollin: moja(m, '#4a4340', 'multiply'), claro: moja(m, '#fff4df', 'multiply'), tierra: moja(m, '#c39a68', 'multiply'), magia: moja(m, '#c9a0ff', 'multiply') }; }
  if (k === 'dragon') { const o = {}; for (const v of VER) { const m = copia(await abre('h_' + v)); o[v] = { m, c: lienzo(m.width, m.height), q: LAM[v], hechos: [] }; await hueco(); } o.sombra = velo(copia(await abre('h_sombra')), 9, 20, 34); return o; }
  const m = copia(await abre('h_' + k)), g = copia(await abre('h_' + k + '_g')), luz = lienzo(g.width, g.height), x = luz.getContext('2d'), n = velo(g, 168, 84, 255); x.globalAlpha = .34; for (let i = 0; i < 16; i++) x.drawImage(n, Math.cos(i * .8) * (1 + i % 4), Math.sin(i * .8) * (1 + i % 4));
  return { filo: await ensancha(m, CLARO, 5.5, 12), borde: await ensancha(m, OSCURO, 3.5, 8), base: m, raja: velo(g, 30, 10, 44), blanca: velo(g, 255, 240, 255), luz };
}
let repaso = null; const repasa = () => repaso || (repaso = (async () => { for (const v of VER) for (let i = 0; i < LAM[v][5]; i++) if (!L.dragon[v].hechos[i]) { await hueco(); contornea(L.dragon[v], i); } })()); // va poniendo contornos sin prisa
const pide = k => cola[k] || (cola[k] = carga(k).then(o => { L[k] = o; }, () => { cola[k] = null; }));

/* ---------- qué dibujo toca según el rumbo ---------- */
const incl = g => Math.atan2(Math.sin(g * RAD) * K, Math.cos(g * RAD)); // inclinación en pantalla de una dirección del suelo
function vista(r) { // hay siete vistas y su espejo; lo que falta hasta el rumbo exacto se gira un poco
  r = ((r + 180) % 360 + 360) % 360 - 180; const flip = Math.abs(r) > 90, q = flip ? (r > 0 ? 180 - r : -180 - r) : r, v = tope(Math.round(q / 30) * 30, -90, 90) || 0; return { lam: 'v' + v, flip, giro: incl(q) - incl(v), de: Math.cos(q * RAD) };
}

export function makeAnima(X, T) { // T: film, wait, pon, quita, at, snd, shake, para()
  const mesas = new Set(), pocas = () => (X.lite() ? .45 : 1);

  /* ---- un lienzo pegado al mapa, con sus partículas ---- */
  const NADA = { mete: () => {}, cada: () => {}, pinta: () => {}, fin: () => {}, polvo: () => {}, corona: () => {}, chispas: () => {}, luz: () => {}, onda: () => {}, cascotes: () => {} };
  function mesa(O, w, h, o) { // O: el punto del mapa que hace de origen; w y h, en casillas. o.x y o.y: en qué parte del lienzo cae; o.res: puntos por casilla, que el polvo no pide tantos; o.del: por delante del dragón
    if (T.para() || X.calm) return NADA; const u = X.unit(), e = Math.min((o.res || 240) * (X.lite() ? .7 : 1), u * X.zoom() * Math.min(2, window.devicePixelRatio || 1), Math.sqrt(1.1e6 / (w * h))), ox = w * (o.x || .5), oy = h * (o.y || .6);
    const cv = lienzo(w * e, h * e), c = cv.getContext('2d'), a = T.at(O); cv.className = 'tabla' + (o.del ? ' del' : ''); cv.style.width = (w * u) + 'px'; cv.style.height = (h * u) + 'px'; cv.style.left = (a[0] - ox * u) + 'px'; cv.style.top = (a[1] - oy * u) + 'px'; T.pon(cv);
    const C = [[], [], [], [], []]; let id = 0, ult = 0, t = 0; // capas: suelo, detrás, piezas, delante y luces
    const E = { c, e, get t() { return t; },
      en(x, y, g, s) { const co = Math.cos(g || 0) * e * (s || 1), si = Math.sin(g || 0) * e * (s || 1); c.setTransform(co, si, -si, co, (x + ox) * e, (y + oy) * e); },
      mete(q, capa) { q.t = -(q.en || 0); C[capa].push(q); if (!id) id = requestAnimationFrame(paso); return q; },
      pinta() { c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, cv.width, cv.height); C.forEach((l, i) => { if (i === 4) c.globalCompositeOperation = 'lighter'; l.forEach(q => { if (q.t >= 0) q.pinta(E, q.v ? Math.min(1, q.t / q.v) : 0); }); }); },
      fin() { if (id) cancelAnimationFrame(id); id = -1; mesas.delete(E); T.quita(cv); },
      /* ---- partículas ---- */
      polvo(o) { E.mete({ en: o.en, v: o.v || 1, x: o.x || 0, y: o.y || 0, z: o.z || 0, vx: o.vx || 0, vy: o.vy || 0, vz: o.vz || 0, a: o.a || .8, m: L.humo && L.humo[o.m || 'polvo'], i: Math.floor(Math.random() * LAM.humo), g: az(0, 6), w: az(-.8, .8), r0: o.r0 || .08, r1: o.r1 || .3, f: o.f === undefined ? 2.6 : o.f,
        paso(dt) { const k = Math.exp(-this.f * dt); this.vx *= k; this.vy *= k; this.vz *= k; this.x += this.vx * dt; this.y += this.vy * dt; this.z = Math.max(0, this.z + this.vz * dt); this.g += this.w * dt; },
        pinta(E, k) { if (!this.m) return; const r = mez(this.r0, this.r1, 1 - (1 - k) * (1 - k)), n = this.m.height; E.c.globalAlpha = this.a * Math.min(1, k * 10) * Math.pow(1 - k, 1.2); E.en(this.x, this.y * K - this.z * H, this.g, 1); E.c.drawImage(this.m, this.i * n, 0, n, n, -r, -r, 2 * r, 2 * r); } }, o.capa === undefined ? 3 : o.capa); },
      corona(o) { const n = Math.ceil((o.n || 14) * pocas()), g0 = az(0, 6); for (let i = 0; i < n; i++) { const g = g0 + PI2 * (i + az(-.3, .3)) / n, s = (o.s || 1.6) * az(.75, 1.15), y = Math.sin(g) * (o.r || .1); E.polvo({ x: (o.x || 0) + Math.cos(g) * (o.r || .1), y: (o.y || 0) + y, z: .02, vx: Math.cos(g) * s, vy: Math.sin(g) * s, vz: az(.05, .35), r0: (o.g || .12) * az(.7, 1.1), r1: (o.g || .12) * az(2.2, 3.4), v: (o.v || .9) * az(.7, 1.2), a: o.a || .75, m: o.m, f: o.f || 3.2, en: o.en, capa: Math.sin(g) < 0 ? 1 : 3 }); } }, // polvo que sale en redondo
      chispas(o) { const n = Math.ceil((o.n || 14) * pocas()); for (let i = 0; i < n; i++) { const g = o.g === undefined ? az(0, PI2) : o.g + az(-.5, .5), s = (o.s || 3) * az(.35, 1); E.mete({ v: az(.22, .5) * (o.v || 1), x: o.x || 0, y: (o.y || 0) * K - (o.z || 0) * H, vx: Math.cos(g) * s, vy: Math.sin(g) * s * .8 - s * .25, c: o.c || '#ffe28a', w: (o.w || .022) * az(.6, 1.2), en: o.en,
        paso(dt) { this.vy += 5 * dt; this.x += this.vx * dt; this.y += this.vy * dt; }, pinta(E, k) { const c = E.c; c.globalAlpha = 1 - k; c.strokeStyle = this.c; c.lineWidth = this.w; c.lineCap = 'round'; E.en(0, 0); c.beginPath(); c.moveTo(this.x, this.y); c.lineTo(this.x - this.vx * .05, this.y - this.vy * .05); c.stroke(); } }, 4); } },
      luz(o) { E.mete({ en: o.en, v: o.v || .3, x: o.x || 0, y: (o.y || 0) * K - (o.z || 0) * H, vx: o.vx || 0, vy: o.vy || 0, r0: o.r0 || .1, r1: o.r1 || .6, a: o.a || 1, m: halo(o.c || '255,236,190', o.aro), p: o.plano ? K : 1,
        paso(dt) { this.x += this.vx * dt; this.y += this.vy * dt; }, pinta(E, k) { const r = mez(this.r0, this.r1, 1 - (1 - k) * (1 - k)); E.c.globalAlpha = this.a * (1 - k) * (1 - k * .3); E.en(this.x, this.y); E.c.drawImage(this.m, -r, -r * this.p, 2 * r, 2 * r * this.p); } }, o.capa === undefined ? 4 : o.capa); },
      onda(o) { E.luz({ x: o.x, y: o.y, z: o.z, r0: o.r0 || .15, r1: o.r1 || 1.5, v: o.v || .5, a: o.a || .8, c: o.c || '255,244,222', aro: 1, plano: !o.aire, en: o.en, capa: o.aire ? 4 : 0 }); }, // onda expansiva, por el suelo o por el aire
      cascotes(k, o) { const J = LAM[k], im = L[k]; if (!im) return; const l = J.t.filter(q => q[4] === 0), n = Math.ceil((o.n || 10) * pocas()); for (let i = 0; i < n; i++) { const g = o.g === undefined ? az(0, PI2) : o.g + az(-.7, .7), s = (o.s || 1.6) * az(.4, 1.1), q = l[Math.floor(Math.random() * l.length)]; E.mete(piedra(E, J, im, q, { x: (o.x || 0) + az(-.05, .05), y: (o.y || 0) + az(-.05, .05), z: (o.z || 0) + az(0, .08), vx: Math.cos(g) * s, vy: Math.sin(g) * s, vz: az(.6, 1.5) * (o.h || 1.4), k: az(.3, .55), v: az(.7, 1.2), en: o.en }), 2); } }, // piedras pequeñas que saltan
    };
    const paso = now => {
      if (id < 0) return; if (!cv.parentNode) return E.fin(); const d = Math.min(.25, ult ? (now - ult) / 1000 : .016) / Math.max(.2, X.speed()), n = Math.ceil(d / .035), dt = d / n; ult = now;
      for (let j = 0; j < n; j++) { t += dt; C.forEach((l, i) => { l.forEach(q => { q.t += dt; if (q.t >= 0 && q.paso) q.paso(dt); }); C[i] = l.filter(q => !q.v || q.t < q.v); }); } E.pinta(); // si la tele va lenta se avanza a pasitos: menos cuadros, pero todo acaba a su hora
      if (C.some(l => l.length)) id = requestAnimationFrame(paso); else E.fin(); // id no se borra mientras tanto: así lo que se mete desde aquí no arranca otro bucle
    };
    mesas.add(E); return E;
  }
  const dibuja = (E, J, m, q, s, r) => { const n = J.n, i = ((Math.round(s) % n) + n) % n, w = q[7] / J.pu, h = q[8] / J.pu; E.c.drawImage(m, q[5] + i * 2 * q[7], q[6], 2 * q[7], 2 * q[8], -w * r, -h * r, 2 * w * r, 2 * h * r); };
  const cae = (p, dt, g) => { // vuelo, bote y rozamiento de un trozo; devuelve la fuerza del golpe si acaba de dar en el suelo
    if (p.quieto) return 0; p.vz -= g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.a += p.va * dt; p.s += p.vs * dt; if (p.z > p.r * .5) return 0;
    p.z = p.r * .5; const f = -p.vz; if (f > .7) { p.vz = f * .3; p.vx *= .6; p.vy *= .6; p.va *= .55; p.vs *= .5; return f; } p.vz = 0; const k = Math.exp(-7 * dt); p.vx *= k; p.vy *= k; p.va *= k; p.vs *= Math.exp(-9 * dt); if (Math.abs(p.vx) + Math.abs(p.vy) < .05) p.quieto = true; return 0;
  };
  const piedra = (E, J, im, q, o) => Object.assign({ r: q[3] * o.k, a: az(0, 6), va: az(-9, 9), s: az(0, 8), vs: az(-9, 9), paso(dt) { cae(this, dt, 7); }, pinta(E, k) { const c = E.c; c.globalAlpha = Math.min(1, (1 - k) * 4); E.en(this.x, this.y * K - this.z * H, this.a); dibuja(E, J, im.filo, q, this.s, this.k); dibuja(E, J, im.borde, q, this.s, this.k); dibuja(E, J, im.base, q, this.s, this.k); } }, o);

  /* ---- un edificio que se parte ---- */
  // Cada trozo empieza en su sitio (e 0), puede ir pegado a la parte que se vence (e 1) y acaba suelto (e 2). Las cuentas van en casillas y segundos.
  const MODO = {
    torre(Z) { // le revientan el pie, se agrieta, cae como un árbol hacia el lado libre y la bola estalla contra el suelo
      const { E, P, o } = Z, G = Z.G = o.golpe || { x: -.04, y: .06, z: .1 }, tc = o.golpe ? .28 : .5, px = -.07, zc = .07, W = 5.3, T0 = .075, bola = { x: 0, y: 0, z: 0 }; let u = 0, th = 0, hecho = 0;
      const cr = P.filter(c => c.m === 1), b0 = ['x', 'y', 'z'].map(k => cr.reduce((n, c) => n + c[k], 0) / cr.length), gira = (x, z) => [px + (x - px) * Math.cos(th) + (z - zc) * Math.sin(th), zc + (z - zc) * Math.cos(th) - (x - px) * Math.sin(th)], w = () => (u > 0 ? -T0 * W * Math.sinh(W * u) : 0);
      P.forEach(c => { c.e = c.z > zc + .02 ? 1 : 0; c.tl = c.e ? (c.m === 0 && c.z < .26 ? tc + az(.3, .62) : 9) : tc + az(.02, .4); }); // los de abajo se van desmoronando mientras cae el resto
      if (o.golpe) P.filter(c => c.m === 0).sort((a, b) => Math.hypot(a.x - G.x, a.z - G.z) - Math.hypot(b.x - G.x, b.z - G.z)).slice(0, 3).forEach((c, i) => { c.tl = i * .035; c.gol = 1; }); // donde pega la bala saltan trozos
      const suelta = c => {
        const v = w(); c.e = 2; c.vx = v * (c.z - zc) * .4 + az(-.3, .3); c.vy = az(-.15, .55); c.vz = az(0, .5) + Math.max(-1, -v * (c.x - px)) * .5; if (c.gol) { c.vx = Math.cos(o.g || 0) * az(.3, .8); c.vy = az(.35, .9); c.vz = az(.7, 1.3); }
        c.va = c.vx * 2.2 + az(-2, 2); c.vs = az(3, 8) * (Math.random() < .5 ? -1 : 1);
      };
      const choca = () => { // toda la torre da contra el suelo
        T.snd('derrumbe'); T.snd('cristal'); T.shake(2.2); const v = w();
        P.forEach(c => { if (c.e === 2) return; suelta(c); if (c.m === 1) { const g = az(0, PI2), s = az(.5, 1.5); c.vx = Math.cos(g) * s - .25; c.vy = Math.sin(g) * s * .8 + .2; c.vz = az(.9, 2); } else if (c.m === 2) { c.vx = az(-1.3, .5); c.vy = az(-.2, .8); c.vz = az(1.1, 2); } else { c.vx = v * (c.z - zc) * .22 + az(-.45, .4); c.vz = az(.5, 1.5) * (.5 + Math.abs(c.x - px)); } });
        const B = bola; E.luz({ x: B.x, y: B.y, z: .1, r0: .2, r1: 1.2, v: .3, c: '222,190,255' }); E.luz({ x: B.x, y: B.y, z: .1, r0: .1, r1: .45, v: .22, c: '255,250,255' }); E.onda({ x: B.x, y: B.y, r0: .15, r1: 1.7, v: .5, a: 1, c: '190,132,255' }); E.luz({ x: B.x, y: B.y, r0: .4, r1: 1.6, v: .6, a: .5, c: '160,96,255', plano: 1, capa: 0 }); E.chispas({ x: B.x, y: B.y, z: .1, n: 30, s: 3.6, c: '#ecd8ff', w: .02, v: 1.3 });
        for (let i = 0; i < 16 * pocas(); i++) { const g = az(0, PI2), s = az(.2, 1); E.luz({ x: B.x + Math.cos(g) * .06, y: B.y, z: .1, vx: Math.cos(g) * s, vy: Math.sin(g) * s * .6 - az(.3, .8), r0: .075, r1: .015, v: az(.7, 1.7), a: .95, c: i % 3 ? '186,130,255' : '150,210,255' }); }
        for (let i = 0; i < 12 * pocas(); i++) { const x = mez(.05, B.x - .1, i / 11), atras = i % 3; E.polvo({ x, y: az(-.1, .12), z: .03, vx: az(-.5, .35), vy: atras ? az(-.5, 0) : az(.2, .5), vz: az(.15, atras ? .9 : .3), r0: .08, r1: atras ? az(.34, .52) : az(.18, .26), v: az(.8, 1.5), a: atras ? .62 : .5, f: 2.2, m: i % 2 ? 'claro' : 'polvo', capa: atras ? 1 : 3 }); } E.cascotes('torre', { x: B.x * .6, n: 18, s: 1.5, z: .05, h: 1.3 });
      };
      return {
        paso(t, dt) {
          u = t - tc; th = u <= 0 ? .014 * Math.sin(t * 58) * Math.min(1, t * 9) - T0 * (t / tc) * (t / tc) : -T0 * Math.cosh(Math.min(W * u, 3.6)); const p = gira(b0[0], b0[2]); if (hecho < 2) { bola.x = p[0]; bola.y = b0[1] + .1 * Math.abs(th); bola.z = p[1]; }
          if (hecho < 1 && u >= 0) { hecho = 1; T.snd('cruje'); } if (hecho === 1 && W * u >= 3.55) { choca(); hecho = 2; Z.choque = t; }
          if (hecho === 1 && u > .2 && Math.random() < dt * 40 * pocas()) E.luz({ x: bola.x, y: bola.y, z: bola.z, vx: az(-.1, .3), vy: az(-.3, 0), r0: .06, r1: .01, v: az(.4, .8), a: .8, c: '196,146,255' }); // la bola va dejando magia
          if (hecho === 2 && t > Z.choque + .55) { hecho = 3; for (let i = 0; i < 6 * pocas(); i++) E.polvo({ x: az(-.4, .05), y: az(-.05, .12), z: .05, vx: az(-.05, .15), vz: az(.35, .6), r0: .06, r1: az(.2, .32), v: az(1, 1.5), a: .34, m: 'polvo', f: .7, en: i * .11 }); }
          P.forEach(c => { if (c.e < 2 && t >= c.tl) { suelta(c); if (c.m === 0) E.polvo({ x: c.x, y: c.y, z: c.z, vx: c.vx * .4, vy: .1, vz: .15, r0: .05, r1: az(.16, .24), v: az(.5, .8), a: .5, m: 'claro' }); } if (c.e === 1) { const q = gira(c.q[0], c.q[2]); c.x = q[0]; c.z = q[1]; c.y = c.q[1] + .1 * Math.abs(th); c.a = th; } else if (c.e === 0) c.x = c.q[0] + (u < 0 ? .006 * Math.sin(t * 58 + c.q[2] * 9) * Math.min(1, t * 9) : 0); });
          return !Z.choque || t < Z.choque + 1.75;
        },
        apaga: (c, t) => (Z.choque ? tope((Z.choque + 1.1 + c.i * .011 - t) / .38, 0, 1) : 1), // los escombros se hunden y se borran, uno detrás de otro
        raja: t => ({ k: suave(t / (tc * .9)), a: tope((.62 + th) / .45, 0, 1), px, zc, th }), bola: t => (Z.choque ? 0 : .45 + .3 * Math.sin(t * 47) * Math.sin(t * 13)), donde: bola,
      };
    },
  };
  const SITIO = { torre: [3.7, 3.1, .63, .59] }; // el hueco que necesita cada uno para caer: ancho, alto y dónde queda el pie
  function rompe(k, O, o) { // O: el pie del edificio en el mapa. o.golpe: dónde le dan, desde el pie; o.g: hacia dónde saltan las esquirlas. Sin golpe, se viene abajo solo
    const J = LAM[k], im = L[k], b = SITIO[k]; if (!im || !MODO[k]) return null; const E = mesa(O, b[0], b[1], { x: b[2], y: b[3] }); if (E === NADA) return null; o = o || {}; let gol = 0;
    const P = J.t.map((q, i) => ({ q, i, x: q[0], y: q[1], z: q[2], r: q[3], m: q[4], vx: 0, vy: 0, vz: 0, a: 0, va: 0, s: 0, vs: 0, e: 0 })).sort((a, b) => a.q[9] - b.q[9]), Z = { E, J, P, o, choque: 0 }, M = MODO[k](Z), RJ = lienzo(im.raja.width, im.raja.height), rx = RJ.getContext('2d');
    let ya = -1; const grietas = q => { // las grietas corren desde el golpe; solo se repintan cuando avanzan
      const c = E.c, pu = J.pu, n = Math.round(q.k * 10), luz = .3 + .07 * n; if (n !== ya) {
        ya = n; const x = (J.g[0] + Z.G.x * pu) * 2, y = (J.g[1] + (Z.G.y * K - Z.G.z * H) * pu) * 2, r = 20 + 38 * n, g = rx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, '#000'); g.addColorStop(.75, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)');
        rx.globalCompositeOperation = 'source-over'; rx.clearRect(0, 0, RJ.width, RJ.height); [[im.luz, luz], [im.raja, 1], [im.blanca, luz * luz]].forEach(z => { rx.globalAlpha = z[1]; rx.drawImage(z[0], 0, 0); }); rx.globalAlpha = 1; rx.globalCompositeOperation = 'destination-in'; rx.fillStyle = g; rx.fillRect(0, 0, RJ.width, RJ.height);
      }
      c.globalAlpha = q.a; E.en(q.px, -q.zc * H, q.th); c.drawImage(RJ, -J.g[0] / pu - q.px, -J.g[1] / pu + q.zc * H, RJ.width / pu / 2, RJ.height / pu / 2);
    };
    E.mete({ v: 0,
      paso(dt) {
        const t = this.t; if (!M.paso(t, dt)) this.v = t; P.forEach(c => { if (c.e < 2 || c.fuera) return; const f = cae(c, dt, c.m === 1 ? 5 : 6.5); if (!f) return;
          if (c.m === 1) { c.fuera = 1; E.chispas({ x: c.x, y: c.y, n: 6, s: 1.8, c: '#e3c8ff' }); E.luz({ x: c.x, y: c.y, r0: .05, r1: .2, v: .25, a: .7, c: '200,160,255' }); return; } // el cristal se hace añicos al tocar el suelo
          if (c.m === 0) { E.polvo({ x: c.x, y: c.y + .02, vx: c.vx * .4, vz: .1, r0: .04, r1: .08 + c.r * 1.2, v: .6, a: .5, m: 'claro' }); if (f > 1.2 && ++gol < 5) T.snd('cascote'); } });
      },
      pinta(E) {
        const c = E.c, t = this.t, V = P.filter(p => !p.fuera); c.fillStyle = '#091422'; c.globalAlpha = .36 * (Z.choque ? tope((Z.choque + 1.3 - t) / .4, 0, 1) : 1); E.en(0, 0); c.beginPath(); V.forEach(p => { if (p.m && p.e === 2) return; const x = p.x + SOL.x * p.z, y = p.y * K + SOL.y * p.z, r = p.r * (p.m === 2 ? .4 : .85) * (p.e === 2 ? tope(1.1 - p.z, .3, 1) : 1); c.moveTo(x + r, y); c.ellipse(x, y, r, r * .8, 0, 0, PI2); }); c.fill();
        if (Z.choque) V.sort((a, b) => a.y * K + a.z * .2 - b.y * K - b.z * .2); [im.filo, im.borde, im.base].forEach(m => V.forEach(p => { const a = M.apaga(p, t); if (a <= 0) return; c.globalAlpha = Math.min(1, a * 1.6); E.en(p.x, p.y * K - (p.z - (1 - a) * p.r) * H, p.a); dibuja(E, J, m, p.q, p.s, (.35 + .65 * a) * (1 + tope(p.z - .5, 0, 1.2) * .3)); }));
        const q = M.raja(t); if (q.a > 0) grietas(q); const b = M.bola ? M.bola(t) : 0; if (b > 0) { const p = M.donde, r = .2 + .06 * b; c.globalCompositeOperation = 'lighter'; c.globalAlpha = b; E.en(p.x, p.y * K - p.z * H); c.drawImage(halo('190,130,255'), -r, -r, r * 2, r * 2); c.globalCompositeOperation = 'source-over'; }
      } }, 2);
    if (o.golpe) { const G = o.golpe, g = o.g || 0; E.luz({ x: G.x, y: G.y, z: G.z, r0: .1, r1: .62, v: .15, c: '255,240,200' }); E.luz({ x: G.x, y: G.y, z: G.z, r0: .12, r1: .42, v: .3, a: .8, c: '255,150,40' }); E.onda({ x: G.x, y: G.y, r0: .1, r1: 1.2, v: .35, a: .6 }); E.chispas({ x: G.x, y: G.y, z: G.z, n: 24, s: 3.6, c: '#ffd36a' }); E.cascotes(k, { x: G.x, y: G.y, z: G.z, n: 11, s: 1.5, g: g ? 2.5 : .65, h: 1.1 }); for (let i = 0; i < 7; i++) E.polvo({ x: G.x, y: G.y, z: G.z, vx: Math.cos(g) * az(.3, 1.6) + az(-.3, .3), vy: az(-.4, .2), vz: az(0, .8), r0: .07, r1: az(.2, .32), v: az(.5, .9), a: .6, m: i % 3 ? 'claro' : 'humo', capa: i % 2 ? 1 : 3 }); }
    T.snd('agrieta'); E.pinta(); return E;
  }

  /* ---- el dragón ---- */
  function criatura() { // el cuerpo y su sombra, en dos lienzos pequeños que solo se repintan al cambiar de dibujo
    const u = X.unit(), R = 200, lado = 2 * R / PD * u, hace = (n, cls) => { const c = lienzo(n, n); c.className = 'fig ' + cls; c.style.width = c.style.height = lado + 'px'; c.style.marginLeft = c.style.marginTop = (-lado / 2) + 'px'; T.pon(c); return c; };
    const so = hace(200, 'som'), cu = hace(400, 'cue'), xs = so.getContext('2d'), xc = cu.getContext('2d'), D = L.dragon; let ant = '';
    const celda = (x, m, q, i, k) => x.drawImage(m, i % q[4] * q[0], Math.floor(i / q[4]) * q[1], q[0], q[1], -q[2] * k, -q[3] * k, q[0] * k, q[1] * k);
    return {
      ve(lam, i, flip, z) { // z: altura; cuanto más alto, más borrosa la sombra
        const f = lam === 'suelo' ? 1 : tope(.62 - (z || 0) * .17, .2, .5), F = Math.round(f * 12) / 12, k = lam + i + (flip ? 'e' : '') + F; this.f = lam === 'suelo' ? 1 : F; if (k === ant) return; ant = k; const q = LAM[lam];
        xc.setTransform(1, 0, 0, 1, 0, 0); xc.clearRect(0, 0, 400, 400); xc.setTransform(flip ? -1 : 1, 0, 0, 1, R, R); contornea(D[lam], i); celda(xc, D[lam].c, q, i, 1);
        xs.setTransform(1, 0, 0, 1, 0, 0); xs.globalCompositeOperation = 'source-over'; xs.clearRect(0, 0, 200, 200); if (lam === 'suelo') { xs.setTransform(1, 0, 0, 1, 100, 100); celda(xs, D.sombra, LAM.sombra, i, 1); } else { const n = 200 * F; xs.drawImage(cu, 100 - n / 2, 100 - n / 2, n, n); xs.globalCompositeOperation = 'source-in'; xs.fillStyle = '#091422'; xs.fillRect(0, 0, 200, 200); }
      },
      pon(p, z, esc, g) { // p: el suelo que tiene debajo
        const a = T.at(p), m = (x, y, g, s) => 'translate(' + x.toFixed(2) + 'px,' + y.toFixed(2) + 'px) rotate(' + (g || 0).toFixed(4) + 'rad) scale(' + s.toFixed(4) + ')'; cu.style.transform = m(a[0], a[1] - z * H * esc * u, g, esc); if (!z) { so.style.transform = m(a[0], a[1], 0, esc); so.style.opacity = .9; return; }
        so.style.transform = m(a[0] + z * SOL.x * DRAG.s * u, a[1] + z * SOL.y * DRAG.s * u, g, DRAG.s * (1 + z * .06) / this.f); so.style.opacity = tope(.52 - z * .11, .2, .5).toFixed(3);
      },
      fuera() { T.quita(cu); T.quita(so); }, cu, so,
    };
  }
  const paso = (l, t) => { let i = 0; while (i < l.length - 1 && t >= l[i + 1][0]) i++; return l[i][1]; }; // qué dibujo toca: [[desde, dibujo], …]
  const SALTA = [[0, 0], [70, 1], [150, 2], [345, 3], [390, 4]], POSA = [[0, 5], [45, 6], [85, 7], [215, 8], [275, 9], [330, 10], [390, 11], [700, 12], [765, 13]];
  const talla = z => DRAG.s * (1 + .24 * Math.max(0, z - .64)); // más grande cuanto más cerca de quien mira
  function viaje(A, B) { // las cuentas de un vuelo: rumbo, tiempos y, con en(q), dónde está en cada momento (de 0 a 1)
    const gx = B.x - A.x, gy = (A.y - B.y) / K, d = Math.hypot(gx, gy) || .01, rv = Math.atan2(gy, gx) / RAD; let de = ((rv - RUMBO + 180) % 360 + 360) % 360 - 180; if (de > 150) de -= 360; // si hay que dar media vuelta, la da por delante, enseñando la cara
    const T1 = 170, T2 = 230, gi = Math.min(420, Math.abs(de) * 2.6), TV = Math.max(T1 + T2 + 2 * gi + 140, tope(800 + d * 150, 980, 1900)), Z = tope(1.4 + d * .2, 1.65, 2.7), am = (de > 0 ? -1 : 1) * Math.min(.9, d * .11), nx = -gy / d, ny = gx / d;
    return { d, de, T1, T2, gi, TV, am, en(q) { const s = suave(q), c = am * Math.sin(Math.PI * s), su = Math.sin(Math.min(1, q / .4) * Math.PI / 2), ba = suave((q - .56) / ((TV - 150) / TV - .56)), fin = tope((q * TV - TV + 150) / 150, 0, 1); return { s, su, ba, x: A.x + gx * s + nx * c, y: A.y - (gy * s + ny * c) * K, z: .64 + (Z - .64) * su - (Z - .94) * ba - .42 * fin * fin }; } };
  }
  async function vuela(A, B, o) { // de un punto del mapa a otro. o.toca: lo que pasa al pisar; o.suelta: justo antes de quitarlo
    const D = criatura(), ida = viaje(A, B), { d, de, T1, T2, gi, TV, am } = ida;
    // En tierra: se encoge, coge impulso y salta
    const M = mesa(A, 4.4, 3.2, { y: .62, res: 130 }); D.ve('suelo', 0); D.pon(A, 0, DRAG.s); T.snd('bufa'); await T.film(430, t => { D.ve('suelo', paso(SALTA, t)); const v = t > 150 && t < 345 ? Math.sin(t * .21) * .006 : 0; D.pon({ x: A.x + v, y: A.y }, 0, DRAG.s); });
    T.snd('despega'); T.shake(.7); M.corona({ n: 16, s: 2.4, g: .13, v: 1, r: .4, a: .7 }); M.corona({ n: 9, s: 1.6, g: .1, v: .9, r: .35, a: .6, m: 'tierra' }); M.onda({ r0: .3, r1: 1.7, v: .5, a: .4, c: '240,224,190' });
    // En el aire: gira hacia su rumbo, aletea, planea si el viaje es largo y frena
    const G = TV > 1370 ? Math.min(420, TV - 1250) : 0, Ta = TV - T1 - T2 - G, df = Math.max(1, Math.round(Ta * .0027 - .36)) + .36, kg = Math.round(.29 + df / 2) + .27, tg = (kg - .56) / df * Ta; // los aletazos justos para llegar a la frenada con las alas arriba; el planeo cae hacia la mitad
    const fase = q => (!G || q < tg ? .56 + df * q / Ta : q < tg + G ? kg + .07 * Math.sin((q - tg) / G * PI2) : .56 + df * (q - G) / Ta); let vez = 0;
    await T.film(TV, t => {
      const q = t / TV, p = ida.en(q), { s, su, ba } = p, w = Math.min(suave((t - T1 * .6) / gi), 1 - suave((t - (TV - T2 - gi)) / gi)), r = RUMBO + (de + Math.atan2(am * Math.PI * Math.cos(Math.PI * s), d) / RAD) * w;
      let z = p.z, lam, i, flip = false, g = 0;
      if (t < T1) { lam = 'aire'; i = t < 50 ? 0 : t < 110 ? 1 : 2; } else if (t >= TV - T2) { const k = t - TV + T2; lam = 'aire'; i = 3 + (k < 50 ? 0 : k < 130 ? 1 : k < 180 ? 2 : 3); } else {
        const f = fase(t - T1), v = Math.floor(f - .1); if (v > vez) { vez = v; T.snd('ala'); if (z < 1.35) M.corona({ x: p.x - A.x, y: (p.y - A.y) / K, n: 7, s: 1.5, g: .1, v: .7, r: .4, a: .35 }); }
        const V = vista(r), sube = (su < 1 ? 1 - q / .4 : 0) - (ba > 0 && ba < 1 ? .55 : 0); lam = V.lam; flip = V.flip; i = Math.floor(f % 1 * 12) % 12; g = -(V.giro + sube * .24 * V.de) * (flip ? -1 : 1); z += .06 * Math.sin((f - .35) * PI2) * su;
      }
      D.ve(lam, i, flip, z); D.pon(p, z, talla(z), g);
    });
    // Toca tierra con todo su peso, se aplasta, se levanta y ruge
    const N = mesa(B, 5, 3.6, { res: 160 }), F = mesa(B, 2.6, 1.6, { y: .7, res: 110, del: 1 }); if (o.toca) o.toca(); T.snd('aterriza'); T.shake(2.1); N.corona({ n: 24, s: 3.1, g: .17, v: 1.3, r: .5, a: .8 }); N.corona({ n: 16, s: 2.2, g: .13, v: 1.1, r: .45, a: .75, m: 'tierra' }); N.corona({ n: 8, s: 1.3, g: .14, v: .9, r: .35, a: .5, m: 'claro' }); for (let i = 0; i < 6; i++) F.polvo({ x: az(-.45, .45), y: az(.1, .22), vx: az(-.9, .9), vy: az(.1, .4), vz: .05, r0: .05, r1: az(.14, .22), v: az(.4, .7), a: .55, m: i % 2 ? 'tierra' : 'polvo' }); N.onda({ r0: .3, r1: 2.3, v: .6, a: .7, c: '250,236,204' }); N.cascotes('torre', { n: 14, s: 2, h: 1.2 });
    let voz = 0; await T.film(830, t => { D.ve('suelo', paso(POSA, t)); D.pon(B, 0, DRAG.s); if (t > 300 && !voz) { voz = 1; T.snd('dragon'); T.shake(.8); for (let i = 0; i < 4; i++) N.mete(rugido(.25, -.31, i * .085), 4); for (let i = 0; i < 5; i++) N.polvo({ x: .27, y: 0, z: .52, vx: az(.4, .9), vy: az(.2, .7), vz: az(.1, .5), r0: .03, r1: .17, v: .9, a: .5, m: 'humo', en: .3 + i * .05, f: 1.6 }); } });
    const deja = () => { if (!D.cu.parentNode) return; if (o.suelta) o.suelta(); requestAnimationFrame(() => D.fuera()); }; if (T.para()) deja(); else T.wait(650).then(deja); // se queda encima hasta que el polvo se posa
  }
  const rugido = (x, y, en) => ({ en, v: .42, pinta(E, k) { const c = E.c, r = .1 + .75 * k; c.globalAlpha = .5 * (1 - k); c.strokeStyle = '#fff3d6'; c.lineWidth = .03 * (1 - k * .5); c.lineCap = 'round'; E.en(x, y); c.beginPath(); c.ellipse(0, 0, r, r * .86, 0, -.55, 1.05); c.stroke(); } });

  return {
    prepara: async () => { if (X.calm) return; await pide('humo'); await pide('dragon'); await pide('torre'); if (L.dragon) await repasa(); },
    lista: async l => { if (l.some(k => !L[k])) { prisa++; await Promise.race([Promise.all(l.concat('humo').map(pide)), T.wait(1500)]); prisa--; } return l.every(k => !!L[k]); }, // si no llegan a tiempo, la escena va sin ellas
    cajas: (A, B) => { if (X.calm) return null; const ida = viaje(A, B); return [0, .07, .15, .25, .35, .5, .7, 1].map(q => { const p = ida.en(q), e = talla(p.z), y = p.y - p.z * H * e; return [p.x - 1.1 * e, y - 1.25 * e, p.x + 1.1 * e, y + .75 * e]; }); }, // por dónde pasará el dragón, para que la cámara le deje sitio
    hay: k => !!LAM[k], mesa, rompe, vuela, corta: () => Array.from(mesas).forEach(E => E.fin()),
  };
}
