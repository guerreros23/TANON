// Una mesa: un lienzo pegado al mapa, con sus partículas. Se mueve con la cámara y solo cambia lo que lleva pintado.
// Las cuentas van en casillas (x a la derecha, y hacia quien mira, z hacia arriba) y en segundos.
import { K, H } from './map.js';
import { LAM } from './laminas.js';
import { L, lienzo, halo, celda, contornea, az, tope, suave, mez, PI2 } from './taller.js';

export const cae = (p, dt, g) => { // vuelo, bote y rozamiento de un trozo; devuelve la fuerza del golpe si acaba de dar en el suelo
  if (p.quieto) return 0; p.vz -= g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.a += p.va * dt; p.s += p.vs * dt; if (p.z > p.r * .5) return 0;
  p.z = p.r * .5; const f = -p.vz; if (f > .7) { p.vz = f * .3; p.vx *= .6; p.vy *= .6; p.va *= .55; p.vs *= .5; return f; } p.vz = 0; const k = Math.exp(-7 * dt); p.vx *= k; p.vy *= k; p.va *= k; p.vs *= Math.exp(-9 * dt); if (Math.abs(p.vx) + Math.abs(p.vy) < .05) p.quieto = true; return 0;
};
export const dibuja = (E, J, m, q, s, r) => { const n = J.n, i = ((Math.round(s) % n) + n) % n, w = q[7] / J.pu, h = q[8] / J.pu; E.c.drawImage(m, q[5] + i * 2 * q[7], q[6], 2 * q[7], 2 * q[8], -w * r, -h * r, 2 * w * r, 2 * h * r); }; // un trozo de edificio, por su centro
const roca = (J, im, q, o) => Object.assign({ r: q[3] * o.k, a: az(0, 6), va: az(-9, 9), s: az(0, 8), vs: az(-9, 9), paso(dt) { cae(this, dt, 7); }, pinta(E, k) { const c = E.c; c.globalAlpha = Math.min(1, (1 - k) * 4); E.en(this.x, this.y * K - this.z * H, this.a); dibuja(E, J, im.filo, q, this.s, this.k); dibuja(E, J, im.borde, q, this.s, this.k); dibuja(E, J, im.base, q, this.s, this.k); } }, o);

const CERO = { x: 0, y: 0, z: 0 };
export function hazMesas(X, T) { // T: pon, at, quita, para()
  let aparte = null; const mesas = new Set(), pocas = () => (X.lite() ? .45 : 1);
  const NADA = {}; ['mete', 'pinta', 'fin', 'polvo', 'corona', 'chispas', 'luz', 'onda', 'cascotes', 'llama', 'fuego', 'ascuas', 'piedra', 'luego', 'dibujo'].forEach(k => { NADA[k] = () => {}; });
  function mesa(O, w, h, o) { // O: el punto del mapa que hace de origen; w y h, en casillas. o.x y o.y: en qué parte del lienzo cae; o.res: puntos por casilla, que el polvo no pide tantos; o.del: por delante del dragón; o.suelo: por debajo de las piezas
    if (T.para() || X.calm) return NADA; o = o || {}; const u = X.unit(), e = Math.min((o.res || 240) * (X.lite() ? .7 : 1), u * X.zoom() * Math.min(2, window.devicePixelRatio || 1), Math.sqrt(1.1e6 / (w * h))), ox = w * (o.x || .5), oy = h * (o.y || .6);
    const cv = lienzo(w * e, h * e), c = cv.getContext('2d'), a = T.at(O); cv.className = 'tabla' + (o.del ? ' del' : ''); cv.style.width = (w * u) + 'px'; cv.style.height = (h * u) + 'px'; cv.style.left = (a[0] - ox * u) + 'px'; cv.style.top = (a[1] - oy * u) + 'px'; T.pon(cv, o.suelo);
    const C = [[], [], [], [], []]; let id = 0, ult = 0, t = 0; // capas: suelo, detrás, piezas, delante y luces
    const E = { c, e, lento: 1, get t() { return t; }, // lento: por debajo de 1, cámara lenta
      en(x, y, g, s) { const co = Math.cos(g || 0) * e * (s || 1), si = Math.sin(g || 0) * e * (s || 1); c.setTransform(co, si, -si, co, (x + ox) * e, (y + oy) * e); },
      mete(q, capa) { q.t = -(q.en || 0); C[capa].push(q); if (!id) id = requestAnimationFrame(paso); return q; },
      luego(s, f) { return E.mete({ en: s, v: .01, y: 0, paso() { if (!this.ya) { this.ya = 1; f(); } }, pinta() {} }, 0); }, // hace algo dentro de s segundos de la mesa, que en cámara lenta también van despacio
      dibujo(o, i, x, y, k, flip, g, tinte) { // un dibujo de una lámina con contorno, por el punto que pisa el suelo; k: casillas por punto; tinte: un color por encima
        contornea(o, i); const q = celda(o.q, i); let m = o.c, X = q[0], Y = q[1]; if (tinte) { const z = (aparte = aparte || lienzo(220, 220)).getContext('2d'); z.globalCompositeOperation = 'source-over'; z.clearRect(0, 0, q[2], q[3]); z.drawImage(m, X, Y, q[2], q[3], 0, 0, q[2], q[3]); z.globalCompositeOperation = 'source-atop'; z.fillStyle = tinte; z.fillRect(0, 0, q[2], q[3]); m = aparte; X = Y = 0; }
        E.en(x, y, g || 0); if (flip) c.scale(-1, 1); c.drawImage(m, X, Y, q[2], q[3], -q[4] * k, -q[5] * k, q[2] * k, q[3] * k); },
      pinta() { c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, cv.width, cv.height); if (o.orden) C[2].sort((a, b) => a.y - b.y); C.forEach((l, i) => { if (i === 4) c.globalCompositeOperation = 'lighter'; l.forEach(q => { if (q.t >= 0) q.pinta(E, q.v ? Math.min(1, q.t / q.v) : 0); }); }); },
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
      cascotes(k, o) { const J = LAM[k], im = L[k]; if (!im) return; const l = J.t.filter(q => q[4] === 0), n = Math.ceil((o.n || 10) * pocas()); for (let i = 0; i < n; i++) { const g = o.g === undefined ? az(0, PI2) : o.g + az(-.7, .7), s = (o.s || 1.6) * az(.4, 1.1), q = l[Math.floor(Math.random() * l.length)]; E.mete(roca(J, im, q, { x: (o.x || 0) + az(-.05, .05), y: (o.y || 0) + az(-.05, .05), z: (o.z || 0) + az(0, .08), vx: Math.cos(g) * s, vy: Math.sin(g) * s, vz: az(.6, 1.5) * (o.h || 1.4), k: az(.3, .55), v: az(.7, 1.2), en: o.en }), 2); } }, // piedras pequeñas que saltan
      piedra(q) { // un pedazo suelto de una lámina: tierra, piedra o teja que salta, rueda y se borra. q.o: la lámina; q.i: su primer dibujo; q.n: cuántos tiene la vuelta
        E.mete(Object.assign({ r: .03, a: az(0, 6), va: az(-9, 9), s: az(0, 8), vs: az(-9, 9), k: 1, v: 1, z: 0, vx: 0, vy: 0, vz: 0, g: 7, paso(dt) { cae(this, dt, this.g); }, pinta(E, k) { E.c.globalAlpha = Math.min(1, (1 - k) * 4); const n = this.n || 8; E.dibujo(this.o, this.i + ((Math.round(this.s) % n) + n) % n, this.x, this.y * K - this.z * H, this.k, 0, this.a); } }, q), 2); },
      llama(o) { // una llama que baila en su sitio. o.s: alto; o.v: lo que dura
        const i0 = Math.floor(az(0, 16)), s = (o.s || .4) * az(.8, 1.2), f = Math.random() < .5 ? -1 : 1, q = LAM.llama, M = L.humo && L.humo.llama; if (!M) return;
        E.mete({ en: o.en, v: o.v || 1, x: o.x || 0, y: o.y || 0, z: o.z || 0, a: o.a || 1, g: o.g || 0, pinta(E, k) { const p = o.sigue || CERO;
          const t = this.t, e = suave(t / (o.sube || .16)) * suave((this.v - t) / (o.baja || .3)); if (e <= 0) return; const i = (i0 + Math.floor(t * 21)) % q[5], h = s * (.35 + .65 * e), w = h * 1.05 * (.75 + .25 * e), c = E.c; E.en(this.x + p.x, (this.y + p.y) * K - (this.z + p.z) * H, this.g); // o.sigue: arde encima de alguien
          c.globalAlpha = .3 * e * this.a; c.globalCompositeOperation = 'lighter'; c.drawImage(halo('255,120,30'), -h * .7, -h * .95, h * 1.4, h * 1.4); c.globalCompositeOperation = 'source-over'; c.globalAlpha = this.a * Math.min(1, e * 1.6); if (f < 0) c.scale(-1, 1); c.drawImage(M, i % q[4] * q[0], Math.floor(i / q[4]) * q[1], q[0], q[1], -w / 2, -h * .97, w, h); } }, o.capa === undefined ? 3 : o.capa); },
      fuego(o) { // una bocanada de fuego: sale blanca, se pone amarilla, naranja y roja, y acaba en humo. Si toca el suelo, se extiende
        const i = Math.floor(Math.random() * LAM.humo), R = L.humo; if (!R) return; return E.mete({ en: o.en, v: o.v || .5, x: o.x, y: o.y, z: o.z || 0, vx: o.vx || 0, vy: o.vy || 0, vz: o.vz || 0, g: az(0, 6), w: az(-3, 3), r0: o.r0 || .05, r1: o.r1 || .26, f: o.f === undefined ? 2.2 : o.f, k0: o.k0 || 0,
          paso(dt) { const k = Math.exp(-this.f * dt); this.vx *= k; this.vy *= k; this.vz = this.vz * k + 1.1 * dt; this.x += this.vx * dt; this.y += this.vy * dt; this.z += this.vz * dt; this.g += this.w * dt; if (this.z < .02) { this.z = .02; if (this.vz < 0) { const s = Math.hypot(this.vx, this.vy) * .5, g = Math.atan2(this.vy, this.vx) + az(-1.3, 1.3); this.vx = Math.cos(g) * s; this.vy = Math.sin(g) * s; this.vz *= -.12; this.r1 *= 1.15; } } },
          pinta(E, k) { const j = mez(this.k0, 1, k) * 4.7, n = Math.min(4, Math.floor(j)), m = R[['f0', 'f1', 'f2', 'f3', 'hollin'][n]], r = mez(this.r0, this.r1, 1 - (1 - k) * (1 - k)) * (1 - .5 * suave((k - .5) / .5)), h = m.height; E.c.globalAlpha = (n === 4 ? .5 : .96) * Math.min(1, k * 9) * Math.pow(1 - k, .55); E.en(this.x, this.y * K - this.z * H, this.g); E.c.drawImage(m, i * h, 0, h, h, -r, -r, 2 * r, 2 * r); } }, o.capa === undefined ? 3 : o.capa); },
      ascuas(o) { const n = Math.ceil((o.n || 8) * pocas()); for (let i = 0; i < n; i++) E.luz({ x: (o.x || 0) + az(-1, 1) * (o.r || .2), y: (o.y || 0) + az(-1, 1) * (o.r || .2) * .7, z: (o.z || 0) + az(0, .1), vx: az(-.12, .2), vy: az(-.75, -.25), r0: az(.02, .036), r1: .006, v: az(.7, 1.6), a: 1, c: Math.random() < .5 ? '255,170,60' : '255,110,30', en: (o.en || 0) + az(0, o.d || .5) }); }, // pavesas que suben
    };
    const paso = now => {
      if (id < 0) return; if (!cv.parentNode) return E.fin(); const d = Math.min(.25, ult ? (now - ult) / 1000 : .016) / Math.max(.2, X.speed()) * E.lento, n = Math.ceil(d / .035), dt = d / n; ult = now;
      for (let j = 0; j < n; j++) { t += dt; C.forEach((l, i) => { l.forEach(q => { q.t += dt; if (q.t >= 0 && q.paso) q.paso(dt); }); C[i] = l.filter(q => !q.v || q.t < q.v); }); } E.pinta(); // si la tele va lenta se avanza a pasitos: menos cuadros, pero todo acaba a su hora
      if (C.some(l => l.length)) id = requestAnimationFrame(paso); else E.fin(); // id no se borra mientras tanto: así lo que se mete desde aquí no arranca otro bucle
    };
    mesas.add(E); return E;
  }
  return { mesa, NADA, pocas, corta: () => Array.from(mesas).forEach(E => E.fin()) };
}
