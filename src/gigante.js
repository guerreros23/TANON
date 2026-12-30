// El Gigante Palomo: sale de la tierra junto al asentamiento del equipo más cercano, cruza el mapa andando con la maza al hombro y revienta la fortaleza a mazazos.
// Sus dibujos salen de art/gigante.py. La fortaleza se parte con su propio dibujo: cada torre, cada tejado y la muralla van por separado. Las cuentas van en casillas y segundos.
import { K, H } from './map.js';
import { cae } from './mesa.js';
import { L, lienzo, az, tope, suave, mez, PI2, SOL } from './taller.js';

export const ALTO = 1.95; // lo que mide de alto, en casillas
const PG = 250; // puntos por gigante en su lámina
const ANDA = 0, ANDAE = 8, QUIETO = 16, CARGA = [17, 18], BAJA = 19, DA = [20, 21], RUGE = [22, 23], VIVA = [24, 25]; // dónde empieza cada cosa en su lámina: anda de cara, de espaldas, parado, coge impulso, golpea, ruge y lo celebra
const VUELTA = 1.75, BRAZO = 1.32; // casillas que avanza cada dos pasos, y a cuánto le llega la maza

// Las partes de la fortaleza en su dibujo (420 puntos de lado), de detrás a delante: polígono, a qué profundidad está y qué es
const T0 = (x, s, a, m, b) => [[[x - 45, m], [x - 6, a - 12], [x + 6, a - 12], [x + 45, m], [x + 40, m + 5], [x - 40, m + 5]], [[x - 36, m + 5], [x + 36, m + 5], [x + 38, b], [x - 38, b]]].map((p, i) => ({ p, s, t: i ? 'cuerpo' : 'tejado' }));
const PARTES = [].concat(T0(127, -1, 92, 157, 226).map(q => Object.assign(q, { y: -.16 })), T0(292, 1, 92, 157, 226).map(q => Object.assign(q, { y: -.16 })),
  { p: [[158, 184], [262, 184], [262, 258], [158, 258]], s: 0, t: 'cuerpo', y: -.02 }, { p: [[134, 176], [196, 62], [196, 6], [292, 6], [292, 72], [222, 72], [286, 176], [276, 192], [144, 192]], s: 0, t: 'tejado', y: -.02 },
  { p: [[150, 236], [268, 236], [268, 324], [150, 324]], s: 0, t: 'muro', y: .16 }, T0(127, -1, 176, 233, 336).map(q => Object.assign(q, { y: .19 })), T0(292, 1, 176, 233, 336).map(q => Object.assign(q, { y: .19 })));
const ANCHO = 1.36, CY = -.03; // cómo va puesto ese dibujo en el mapa

export function hazGigante(K_) {
  const { T, mesa, NADA, pocas } = K_, { soldado } = K_.tropa;
  function figura(E, lam, x, y) { // el gigante en una mesa. hondo: cuánto le falta por salir de la tierra
    const f = { x, y, z: 0, i: QUIETO, flip: 0, g: 0, a: 1, hondo: 0, v: 0, tie: 0 }; if (E === NADA) return f;
    f.pinta = E => { const c = E.c, s = ALTO, X = f.x + f.tie * Math.sin(f.t * 80), q = tope(1 - f.z * .16, .35, 1) * (1 - f.hondo); if (f.a <= 0) return;
      if (q > 0) { c.fillStyle = '#0a1420'; c.globalAlpha = .34 * f.a * tope(1.2 - f.z * .15, .3, 1); E.en(X + SOL.x * f.z * .5, f.y * K + SOL.y * f.z * .5); c.beginPath(); c.ellipse(0, -.02, .4 * q, .2 * q, 0, 0, PI2); c.fill(); if (f.z < .3) { E.en(X + SOL.x * .62, f.y * K + SOL.y * .62, Math.atan2(SOL.y, SOL.x)); c.globalAlpha = .22 * f.a; c.beginPath(); c.ellipse(0, 0, .82 * q, .3 * q, 0, 0, PI2); c.fill(); } } // su sombra es larga, como él
      c.globalAlpha = f.a; if (f.hondo > 0) { c.save(); E.en(0, 0); c.beginPath(); c.rect(f.x - 3, f.y * K - 8, 6, 8 + .02); c.ellipse(f.x, f.y * K, .52, .2, 0, 0, Math.PI); c.clip(); } E.dibujo(lam, f.i, X, f.y * K - f.z * H + f.hondo * s * 1.15, s / PG, f.flip, f.g); if (f.hondo > 0) c.restore(); };
    E.mete(f, 2); return f;
  }
  const pisa = (E, S, x, y, k) => { // cada paso retumba, levanta polvo y deja la huella
    T.snd('pisada'); T.shake(.5 * k); E.corona({ x, y, n: 9 * k, s: 1.5, g: .09, v: .8, r: .16, a: .6, m: 'claro' }); E.onda({ x, y, r0: .1, r1: .75, v: .4, a: .35, c: '240,224,190' }); if (L.torre) E.cascotes('torre', { x, y, n: 3 * k, s: 1.1, h: .8, tierra: 1 });
    S.mete({ v: 2.6, pinta(E, q) { const c = E.c; E.en(x, y * K); c.globalAlpha = .4 * (1 - suave((q - .55) / .45)); c.fillStyle = '#2a1a0e'; c.beginPath(); c.ellipse(0, 0, .17, .1, 0, 0, PI2); c.fill(); } }, 0);
  };

  async function sale(o, lam, P) { // la tierra se abre y sale rugiendo, a dos empujones
    const E = mesa(P, 5, 5.2, { y: .74, res: 230, orden: 1, tapan: 1 }), S = mesa(P, 3, 2, { y: .5, res: 120, suelo: 1 }); if (E === NADA) return; const f = figura(E, lam, 0, 0); f.hondo = 1; f.i = RUGE[0]; f.flip = o.a.x < P.x ? 1 : 0; let n = 0;
    S.mete({ v: 2.8, pinta(E, q) { const c = E.c, t = this.t, k = suave(t / .18), a = 1 - suave((t - 1.7) / 1); E.en(0, .02); c.globalAlpha = a; c.fillStyle = '#5a3a1e'; c.beginPath(); c.ellipse(0, 0, .66 * k, .33 * k, 0, 0, PI2); c.fill(); c.fillStyle = '#25150a'; c.beginPath(); c.ellipse(0, .01, .54 * k, .25 * k, 0, 0, PI2); c.fill(); } }, 0);
    const empuja = k => { T.snd('brota', k); T.shake(.9 + k); E.corona({ x: 0, y: .05, n: 20, s: 2.2 + k, g: .14, v: 1.1, r: .5, a: .75, m: 'tierra' }); if (L.torre) E.cascotes('torre', { x: 0, y: .1, n: 16, s: 2.2, h: 1.7, tierra: 1 }); for (let i = 0; i < 9 * pocas(); i++) E.polvo({ x: az(-.6, .6), y: az(.1, .35), vx: az(-.8, .8), vy: az(0, .4), vz: az(.3, 1.2), r0: .1, r1: az(.3, .5), v: az(.7, 1.2), a: .6, m: i % 2 ? 'tierra' : 'claro' }); };
    await T.film(1500, t => { const p = tope((t - 60) / 210, 0, 1), q = tope((t - 520) / 260, 0, 1), s = u => 1 - (1 - u) * (1 - u) * (1 - 2.2 * u); if (!n) { n = 1; empuja(.5); } if (n < 2 && t > 520) { n = 2; empuja(1); } f.hondo = 1 - (.42 * s(p) + .58 * s(q)); if (f.hondo < .004) f.hondo = 0; f.tie = t < 520 ? .012 : 0; if (t > 760) { f.i = RUGE[Math.floor(t / 70) % 2]; if (n < 3) { n = 3; T.snd('gigante'); T.shake(1.4); for (let i = 0; i < 3; i++) E.mete(rugido(f.flip ? -.12 : .12, -1.52, i * .11), 4); } } });
    f.v = f.t || .01; // lo sigue la mesa del camino
  }
  const rugido = (x, y, en) => ({ en, v: .5, pinta(E, k) { const c = E.c, r = .15 + 1.15 * k; c.globalAlpha = .5 * (1 - k); c.strokeStyle = '#fff3d6'; c.lineWidth = .045 * (1 - k * .5); E.en(x, y); c.beginPath(); c.ellipse(0, 0, r, r * .8, 0, 0, PI2); c.stroke(); } });

  function senda(A, B, coste) { // por dónde va: la curva que menos pueblos y menos agua pisa. A y B, en puntos del mapa
    const dx = B.x - A.x, dy = B.y - A.y, d = Math.hypot(dx, dy) || .01, N = 26; let m = null; [0, .5, -.5, 1, -1, 1.7, -1.7].forEach(k => { const q = { x: (A.x + B.x) / 2 - dy / d * k, y: (A.y + B.y) / 2 + dx / d * k * K }, en = u => ({ x: (1 - u) * (1 - u) * A.x + 2 * u * (1 - u) * q.x + u * u * B.x, y: (1 - u) * (1 - u) * A.y + 2 * u * (1 - u) * q.y + u * u * B.y }); let n = Math.abs(k) * 1.2; if (Math.abs(k) > d * .45) return; for (let i = 2; i < N - 1; i++) { const p = en(i / N); n += coste(p.x, p.y); } if (!m || n < m.n) m = { n, en }; }); return m.en;
  }
  async function anda(o, lam, A, B) { // cruza el mapa a zancadas
    const en = senda(A, B, o.coste), P = Array.from({ length: 41 }, (_, i) => en(i / 40)), l = [0]; for (let i = 1; i < 41; i++) l.push(l[i - 1] + Math.hypot(P[i].x - P[i - 1].x, (P[i].y - P[i - 1].y) / K)); const D = l[40], u0 = o.corto ? Math.max(0, D - 2) : 0, V = Math.max(1.75, (D - u0) / 4.4), xs = P.map(p => p.x), ys = P.map(p => p.y), x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys), O = { x: (x0 + x1) / 2, y: (y0 + y1) / 2 }, w = x1 - x0 + 3, h = y1 - y0 + 3.4, oy = ((y1 - y0) / 2 + 2.7) / h;
    const E = mesa(O, w, h, { y: oy, res: 220, orden: 1, tapan: 1, max: 2e6 }), S = mesa(O, w, h, { y: oy, res: 70, suelo: 1 }); if (E === NADA) return 0; const R = VUELTA * Math.max(1, V / 2.1), f = figura(E, lam, A.x - O.x, (A.y - O.y) / K), donde = s => { let i = 1; while (i < 40 && l[i] < s) i++; const k = tope((s - l[i - 1]) / Math.max(1e-6, l[i] - l[i - 1]), 0, 1); return { x: mez(P[i - 1].x, P[i].x, k), y: mez(P[i - 1].y, P[i].y, k) }; }; let n = 0, ya = 0;
    if (o.anda) o.anda(P); await T.film((D - u0) / V * 1000, t => { const s = u0 + t / 1000 * V, p = donde(s), q = donde(Math.min(D, s + .25)), r = donde(Math.max(0, Math.min(D, s + .25) - .3)), dx = q.x - r.x, dy = (q.y - r.y) / K, g = Math.hypot(dx, dy) || 1, k = (s - u0) / R + .02, a = Math.floor((k + .25) * 2); if (Math.abs(dx) > g * .16) f.flip = dx < 0 ? 1 : 0; f.x = p.x - O.x; f.y = (p.y - O.y) / K; f.i = (dy < -.45 * g ? ANDAE : ANDA) + Math.floor(k * 8) % 8;
      if (a > n) { n = a; pisa(E, S, f.x + dx / g * .3, f.y + dy / g * .2, 1); } if (!ya && D - s < Math.min(2.6, D * .5)) { ya = 1; if (o.llega) o.llega(); } });
    if (!ya && o.llega) o.llega(); f.v = f.t || .01; return 1;
  }

  /* ---- la fortaleza ---- */
  function trocea(im) { // recorta cada parte de su dibujo, y los cuerpos en sillares
    const W = im.width, e = W / 420, q = ANCHO / 420, l = [], corta = (p, o) => { const xs = p.map(z => z[0]), ys = p.map(z => z[1]), x0 = Math.min.apply(null, xs), y0 = Math.min.apply(null, ys), w = Math.max.apply(null, xs) - x0, h = Math.max.apply(null, ys) - y0, m = lienzo(w * e, h * e), c = m.getContext('2d'); c.setTransform(e, 0, 0, e, -x0 * e, -y0 * e); c.beginPath(); p.forEach((z, i) => c[i ? 'lineTo' : 'moveTo'](z[0], z[1])); c.closePath(); c.clip(); c.drawImage(im, 0, 0, 420, 420); const sy = (y0 + h / 2 - 210) * q + CY; l.push(Object.assign({ m, w: w * q, h: h * q, x: (x0 + w / 2 - 210) * q, z: (o.y * K - sy) / H, r: Math.min(w, h) * q * .5, a: 0, s: 0, va: 0, vs: 0, vx: 0, vy: 0, vz: 0, e: 0 }, o)); };
    const F = [[[0, 226], [150, 226], [150, 420], [0, 420]], [[268, 226], [420, 226], [420, 420], [268, 420]], [[150, 318], [268, 318], [268, 420], [150, 420]]]; F.forEach((p, i) => corta(p, { y: .2, s: i === 0 ? -1 : i === 1 ? 1 : 0, t: 'suelo', n: -1 })); // el corro del suelo, por debajo de todo
    PARTES.forEach((P, n) => { if (P.t === 'tejado') return corta(P.p, { y: P.y, s: P.s, t: P.t, n }); const x0 = Math.min(P.p[0][0], P.p[3][0]), x1 = Math.max(P.p[1][0], P.p[2][0]), y0 = P.p[0][1], y1 = P.p[2][1], fi = P.t === 'muro' ? 2 : 3, co = P.t === 'muro' ? 4 : 2, X = Array.from({ length: fi + 1 }, () => Array.from({ length: co + 1 }, (_, j) => mez(x0, x1, j / co) + (j && j < co ? az(-7, 7) : 0))), Y = Array.from({ length: fi + 1 }, (_, i) => Array.from({ length: co + 1 }, () => mez(y0, y1, i / fi) + (i && i < fi ? az(-7, 7) : 0)));
      for (let i = 0; i < fi; i++) for (let j = 0; j < co; j++) corta([[X[i][j], Y[i][j]], [X[i][j + 1], Y[i][j + 1]], [X[i + 1][j + 1], Y[i + 1][j + 1]], [X[i + 1][j], Y[i + 1][j]]], { y: P.y, s: P.s, t: P.t, n }); }); return l;
  }
  const quiebra = (x, y, g, n, caja) => { const l = [[x, y]]; for (let i = 0; i < n; i++) { g += az(-.7, .7); x += Math.cos(g) * az(.07, .15); y += Math.sin(g) * az(.07, .15); if (caja && (Math.abs(x) > .4 || y > .34 || y < -.42)) break; l.push([x, y]); } return l; }; // caja: sin salirse de la fortaleza
  function ruina(E, im, lado) { // lado: dónde está el gigante (-1 a la izquierda). golpe(1) tumba las torres de ese lado; golpe(2), todo lo demás
    const P = trocea(im), R = []; let nivel = 0, tie = 0, fin = 0;
    const suelta = (c, vx, vy, vz) => { c.e = 1; c.vx = vx; c.vy = vy; c.vz = vz; c.va = az(-7, 7); c.en = az(0, .07); };
    const F = E.mete({ y: .172, v: 0, paso(dt) { tie *= Math.exp(-5 * dt); let vivos = 0; P.forEach(c => { if (!c.e || c.t === 'suelo') return; if (c.en > 0) { c.en -= dt; return; } const g = cae(c, dt, 6.4); if (g) { if (!c.dado) { c.dado = 1; E.polvo({ x: c.x, y: c.y, z: .03, vx: c.vx * .3, vz: .2, r0: .06, r1: .1 + c.r, v: .8, a: .55, m: 'claro' }); T.snd('cascote'); if (c.t === 'tejado') { T.shake(.5); E.corona({ x: c.x, y: c.y, n: 7, s: 1.1, g: .08, v: .7, r: .15, a: .5 }); } } } c.k = (c.k || 0) + dt; if (c.k < 2.4) vivos++; }); if (nivel === 2 && !vivos && this.t > fin + .8) this.v = this.t; },
      pinta(E) { const c = E.c, x = tie * Math.sin(this.t * 74), q = nivel === 2 ? 1 - suave((this.t - fin - .15) / .7) : 1; P.slice().sort((a, b) => (a.e - b.e) || (a.e ? a.y - b.y : a.n - b.n)).forEach(p => { const a = p.t === 'suelo' ? q : p.k ? tope((2.3 - p.k) / .4, 0, 1) : 1; if (a <= 0) return; c.globalAlpha = a; if (p.e && p.t !== 'suelo') { c.globalAlpha = .28 * a; c.fillStyle = '#0a1420'; E.en(p.x + SOL.x * p.z, p.y * K + SOL.y * p.z); c.beginPath(); c.ellipse(0, 0, p.r * 1.1, p.r * .6, 0, 0, PI2); c.fill(); c.globalAlpha = a; } E.en(p.x + (p.e ? 0 : x), p.y * K - p.z * H, p.a); c.drawImage(p.m, -p.w / 2, -p.h / 2, p.w, p.h); });
        if (nivel === 1) { E.en(x, 0); c.lineCap = c.lineJoin = 'round'; [['rgba(255,244,214,.55)', .032, .012], ['#1c0f08', .02, 0]].forEach(z => { c.globalAlpha = tope((this.t - this.ini) / .12, 0, 1); c.strokeStyle = z[0]; c.lineWidth = z[1]; R.forEach(l => { c.beginPath(); l.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](p[0] + z[2], p[1] + z[2])); c.stroke(); }); }); } } }, 2);
    return { golpe(n) { nivel = n; tie = .05; F.ini = F.t; fin = F.t; if (n === 1) { P.forEach(c => { if (c.t === 'suelo' || c.s !== lado || c.y < 0) return; if (c.t === 'tejado') suelta(c, -lado * az(.5, .9), -.25, 3); else suelta(c, -lado * az(-.5, 1.5), az(.1, 1), az(.5, 2.2)); }); for (let i = 0; i < 6; i++) R.push(quiebra(lado * .16, az(-.15, .15), (lado < 0 ? 0 : Math.PI) + az(-1.2, 1.2), 5, 1)); return; }
      P.forEach(c => { if (c.t === 'suelo') { c.e = 1; return; } if (c.e) return; const dx = c.x + lado * .1; if (c.t === 'tejado') suelta(c, c.s === 0 ? -lado * .75 : dx * 2.6, az(-.1, .5), c.s === 0 ? 2.7 : az(1.6, 2.6)); else suelta(c, dx * az(1.6, 4.2) - lado * az(0, .8), az(-.5, 1.3), az(.4, 2.6)); }); } };
  }

  async function revienta(o, lam, B, lado) { // dos mazazos: el primero se lleva las torres de su lado y el segundo no deja nada
    const A = o.a, E = mesa(A, 7.4, 6, { y: .68, res: 240, orden: 1, tapan: 1, max: 1.7e6 }), S = mesa(A, 4.4, 3, { y: .5, res: 120, suelo: 1 }); if (E === NADA) return; const f = figura(E, lam, B.x - A.x, (B.y - A.y) / K), im = L['=fort' + o.d], u = o.corto ? .82 : 1; f.flip = lado > 0 ? 1 : 0; let R = null, tropa = [];
    const mazazo = async (n, quieto) => {
      const x = f.x - lado * BRAZO * (n === 1 ? .9 : 1), y = f.y + .1, t1 = 170 * u, t2 = t1 + (n === 1 ? 330 : 470) * u, t3 = t2 + 65; let v = 0; await T.film(t3, t => { f.i = t < t1 ? CARGA[0] : t < t2 ? CARGA[1] : BAJA; f.tie = t > t1 + 60 && t < t2 ? .006 : 0; if (!v && t >= t1) { v = 1; if (n === 2) T.snd('gigante'); } if (v < 2 && t > t2 - 30) { v = 2; T.snd('mazazo'); } }); f.tie = 0; f.i = DA[0]; if (T.para()) return;
      if (n === 1) { o.tapa(); R = im ? ruina(E, im, lado) : null; for (let i = 0; i < Math.min(5, o.m); i++) { const s = soldado(E, o.d, .33 + az(-.1, .25), .42 + az(-.1, .25), {}), g = az(-.5, 1.1); s.va(s.x - lado * az(1.1, 1.9), s.y + g, az(.8, 1.1), { p: 'anda' }); s.nube = 1.5; tropa.push(s); } } // las tropas echan a correr
      if (R) R.golpe(n); T.snd('impacto'); T.snd(n === 1 ? 'agrieta' : 'derrumbe'); T.shake(n === 1 ? 1.8 : 3); o.golpe(n); const k = n === 1 ? .8 : 1.35;
      E.luz({ x, y, z: .25, r0: .2, r1: 1.5 * k, v: .26, c: '255,238,196' }); E.onda({ x, y, r0: .2, r1: 2.2 * k, v: .55, a: .9 }); E.onda({ x, y, r0: .1, r1: 3 * k, v: .8, a: .4, c: '255,214,150' }); E.chispas({ x, y, z: .2, n: 30 * k, s: 4.6 * k, c: '#ffd98a' }); E.corona({ x, y, n: 26 * k, s: 3 * k, g: .16, v: 1.2, r: .4, a: .75 }); E.cascotes('muralla', { x: 0, y: .1, z: .2, n: 20 * k, s: 2.4 * k, h: 2 }); if (L.torre) E.cascotes('torre', { x, y, n: 14 * k, s: 2, h: 1.5, tierra: 1 });
      for (let i = 0; i < 20 * k * pocas(); i++) { const g = az(0, PI2), s = az(.3, 1.9); E.polvo({ x: az(-.4, .4), y: az(-.2, .4), z: az(.05, .5), vx: Math.cos(g) * s, vy: Math.sin(g) * s * .7, vz: az(.2, 1.5), r0: .12, r1: az(.3, .62) * k, v: az(.8, 1.7), a: .62, m: i % 3 ? 'claro' : 'humo', capa: i % 2 ? 1 : 3 }); }
      if (n === 2) { tropa.forEach(s => { if (s.vivo) s.cae(-lado * az(.7, 1.5), az(-.1, .5), { h: az(.7, 1.3), v: .6, gira: -lado * PI2 / .6, queda: .5 }); }); S.mete({ v: 3, pinta(E, q) { const c = E.c; E.en(0, .06); c.globalAlpha = .5 * (1 - suave((q - .5) / .5)); c.fillStyle = '#2a1a0e'; c.beginPath(); c.ellipse(0, 0, .5, .32, 0, 0, PI2); c.fill(); c.strokeStyle = '#1a0f08'; c.lineWidth = .035; c.lineCap = 'round'; grietas.forEach(l => { c.beginPath(); l.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](p[0], p[1] * K)); c.stroke(); }); } }, 0); }
      await T.film(quieto, t => { f.i = t < 110 ? DA[0] : DA[1]; });
    }, grietas = Array.from({ length: 9 }, (_, i) => quiebra(0, 0, PI2 * i / 9 + az(-.2, .2), 8));
    f.i = QUIETO; await T.wait(o.corto ? 60 : 170); await mazazo(1, 330 * u); await mazazo(2, 620 * u);
    if (!o.corto) { let n = 0; await T.film(1500, t => { f.i = t < 330 ? VIVA[0] : t < 1150 ? (Math.floor(t / 75) % 2 ? VIVA[1] : RUGE[1]) : VIVA[0]; if (t >= 330 && t < 1150) f.i = Math.floor((t - 330) / 410) ? VIVA[Math.floor(t / 90) % 2] : RUGE[Math.floor(t / 70) % 2]; if (!n && t >= 330) { n = 1; T.snd('gigante'); T.shake(1.2); for (let i = 0; i < 4; i++) E.mete(rugido(f.x, f.y * K - 1.6, i * .11), 4); } }); }
    // y se va de un salto
    f.i = DA[1]; await T.wait(150 * u); T.snd('despega'); T.shake(1.1); E.corona({ x: f.x, y: f.y, n: 22, s: 2.6, g: .14, v: 1, r: .4, a: .7 }); E.onda({ x: f.x, y: f.y, r0: .2, r1: 1.6, v: .5, a: .5 }); f.i = VIVA[0]; await T.film(470 * u, t => { const q = t / (470 * u); f.z = 9 * q * (1.5 - .5 * q); f.a = 1 - suave((q - .7) / .3); }); f.a = 0; f.v = f.t || .01;
  }

  // o: de (el asentamiento del que sale), a (la fortaleza), P0 y P1 (dónde sale y desde dónde golpea, en puntos del mapa), c y d (los colores), m (tropas que hay dentro), coste(x, y), corto (la repetición: solo el final), anda(P), llega(), tapa(), golpe(n)
  async function gigante(o) { const lam = L['gigante' + o.c]; if (!lam) return; const lado = o.P1.x < o.a.x ? -1 : 1; if (!o.corto) await sale(o, lam, o.P0); await anda(o, lam, o.P0, o.P1); await revienta(o, lam, o.P1, lado); }
  return { gigante, BRAZO };
}
