// Fuego: el chorro del dragón, las llamas que prenden y la mancha negra que deja un rato en la casilla.
import { K, H } from './map.js';
import { LAM } from './laminas.js';
import { L, lienzo, halo, az, tope, suave, mez, PI2 } from './taller.js';

export function hazFuego(K_) {
  const { mesa, NADA, pocas } = K_;
  const hex = (x, k) => { x.beginPath(); for (let i = 0; i < 6; i++) { const g = Math.PI / 6 + i * Math.PI / 3; x[i ? 'lineTo' : 'moveTo'](Math.cos(g) * k, Math.sin(g) * k * K); } x.closePath(); };
  // Suelo quemado: manchas de hollín apretadas en el centro, con brasas en las rajas. La ficha del número se queda limpia
  function tizne(P, o) { // P: por dónde ha pasado el fuego, [[x, y, radio], …] desde el centro, en casillas y ya en pantalla
    const e = 110, w = o.w, h = o.h, hace = () => { const c = lienzo(w * e, h * e), x = c.getContext('2d'); x.setTransform(e, 0, 0, e, w * e / 2, h * e / 2); return [c, x]; }, [n, x] = hace(), [b, y] = hace(), R = L.humo;
    x.save(); if (o.hex) { hex(x, 1.02); x.clip(); } P.forEach(q => { for (let i = 0; i < 9; i++) { const g = az(0, PI2), d = Math.sqrt(Math.random()) * q[2], r = q[2] * az(.5, .95), j = Math.floor(az(0, LAM.humo)), m = i % 3 ? R.negro : R.hollin, s = m.height; x.save(); x.translate(q[0] + Math.cos(g) * d, q[1] + Math.sin(g) * d * K); x.scale(1, K); x.rotate(az(0, 6)); x.globalAlpha = az(.45, .72); x.drawImage(m, j * s, 0, s, s, -r, -r, 2 * r, 2 * r); x.restore(); } });
    y.save(); if (o.hex) { hex(y, .93); y.clip(); } y.lineCap = 'round'; P.forEach(q => { for (let i = 0; i < 4; i++) { let g = az(0, PI2), a = q[0] + az(-.6, .6) * q[2], c = q[1] + az(-.6, .6) * q[2] * K; const l = [[a, c]]; for (let k = 0; k < 5; k++) { g += az(-.9, .9); a += Math.cos(g) * .055; c += Math.sin(g) * .055 * K; l.push([a, c]); } [[.05, 'rgba(255,70,10,.16)'], [.022, 'rgba(255,120,30,.5)'], [.008, '#ffe9a0']].forEach(z => { y.lineWidth = z[0]; y.strokeStyle = z[1]; y.beginPath(); l.forEach((v, k) => y[k ? 'lineTo' : 'moveTo'](v[0], v[1])); y.stroke(); }); } });
    x.restore(); y.restore(); if (o.hex) { x.globalCompositeOperation = 'destination-out'; x.strokeStyle = 'rgba(0,0,0,.3)'; [.05, .12, .2, .3, .42].forEach(g => { hex(x, 1.02); x.lineWidth = g; x.stroke(); }); } // el borde se deshace: sin canto recto
    if (o.ficha) [x, y].forEach(z => { const g = z.createRadialGradient(0, -.06, .34, 0, -.06, .56); g.addColorStop(0, 'rgba(0,0,0,.88)'); g.addColorStop(1, 'rgba(0,0,0,0)'); z.globalCompositeOperation = 'destination-out'; z.fillStyle = g; z.fillRect(-.6, -.66, 1.2, 1.2); });
    return { n, b };
  }
  function quema(O, P, o) { // deja el suelo chamuscado en el punto O del mapa: aparece según pasa el fuego, humea y se va borrando
    o = Object.assign({ w: 2, h: 1.7, v: 3.4, hex: 1, ficha: 1 }, o); if (!L.humo) return NADA; const E = mesa(O, o.w, o.h, { y: .5, res: 110, suelo: 1 }); if (E === NADA) return E; const T = tizne(P, o), w = o.w, h = o.h, B = mesa(O, o.w, o.h + 1, { y: .6, res: 90 });
    E.mete({ en: o.en, v: o.v, pinta(E, k) { const c = E.c, t = this.t, a = suave(t / (o.sube || .5)) * suave((this.v - t) / 1.3), r = Math.max(0, 1 - t / (this.v * .72)); E.en(0, 0); c.globalAlpha = .92 * a; c.drawImage(T.n, -w / 2, -h / 2, w, h); c.globalCompositeOperation = 'lighter'; c.globalAlpha = a * r * (.75 + .25 * Math.sin(t * 17) * Math.sin(t * 5.3)); c.drawImage(T.b, -w / 2, -h / 2, w, h); c.globalCompositeOperation = 'source-over'; } }, 0);
    const n = Math.ceil(P.length * 2.4 * pocas()); for (let i = 0; i < n; i++) { const q = P[Math.floor(Math.random() * P.length)]; B.polvo({ x: q[0] + az(-.7, .7) * q[2], y: q[1] / K + az(-.6, .6) * q[2], z: .05, vx: az(-.05, .16), vz: az(.35, .7), r0: .05, r1: az(.16, .28), v: az(.9, 1.5), a: .34, m: i % 2 ? 'hollin' : 'humo', f: .6, en: (o.en || 0) + .45 + az(0, o.v * .5) }); }
    P.forEach(q => B.ascuas({ x: q[0], y: q[1] / K, r: q[2] * .7, n: 3, en: (o.en || 0) + .3, d: o.v * .5 })); return E;
  }
  // El chorro: b(t) dice dónde está la boca (x, y, z) y a qué punto del suelo apunta (tx, ty). Sale del morro, da en el suelo y se abre por él
  function chorro(E, ms, b, o) {
    o = o || {}; const F = o.f || 1, TV = .25, f = 2, lejos = t => (1 - Math.exp(-f * t)) / f, M = halo('255,236,170'); let V = [], r = 0, s = 0, a = null, q = b(0), v = [0, 0, 0];
    E.mete({ v: ms / 1000, y: 0, paso(dt) {
      const t = this.t, k = Math.min(1, t / .08); q = b(t); if (a) { const d = [q.x - a.x, q.y - a.y, q.z - a.z]; if (Math.abs(d[0]) + Math.abs(d[1]) + Math.abs(d[2]) > .002) V.forEach(p => { const w = Math.max(0, 1 - p.t / TV); p.x += d[0] * w; p.y += d[1] * w; p.z += d[2] * w; }); } a = q; V = V.filter(p => p.t < TV); // si la cabeza cambia de dibujo, el fuego recién salido va con ella: el chorro no se corta
      v = [(q.tx - q.x) / lejos(TV), (q.ty - q.y) / lejos(TV), -q.z / lejos(TV)]; r += dt * 150 * pocas() * k; s += dt * 13; // la velocidad justa para dar en el suelo a su hora
      while (r > 1) { r--; const g = az(-.12, .12), n = az(.86, 1.12), p = E.fuego({ x: q.x, y: q.y, z: q.z, vx: (v[0] - v[1] * g) * n, vy: (v[1] + v[0] * g) * n, vz: v[2] * n + az(-.15, .3), r0: .035, r1: az(.2, .33) * F, v: az(.36, .62), f, k0: az(0, .16) }); if (p) V.push(p); }
      while (s > 1) { s--; E.luz({ x: q.tx, y: q.ty, r0: .3, r1: .85 * F, v: .3, a: .55, c: '255,130,40', plano: 1, capa: 0 }); if (t > TV * .8) E.chispas({ x: q.tx, y: q.ty, z: .04, n: 3, s: 2.4, c: '#ffd36a', w: .016 }); }
    }, pinta(E) { // el corazón, blanco de puro caliente
      const c = E.c, t = this.t; for (let i = 0; i < 7; i++) { const h = TV * .1 * i, l = lejos(h), z = Math.max(.02, q.z + v[2] * l), R = (.075 + .021 * i) * F * (.9 + .2 * Math.sin(t * 61 + i * 2)); c.globalAlpha = (.95 - .11 * i) * Math.min(1, t / .06) * Math.min(1, (this.v - t) / .08); E.en(q.x + v[0] * l, (q.y + v[1] * l) * K - z * H); c.drawImage(M, -R, -R, 2 * R, 2 * R); }
    } }, 4);
  }
  const arde = (E, P, o) => { // prende llamas en los puntos P, [[x, y (suelo), cuándo], …]
    o = o || {}; P.forEach(q => { const en = q[2] || 0, n = Math.ceil((o.n || 1) * (E.poco ? .6 : 1)); for (let i = 0; i < n; i++) E.llama({ x: q[0] + az(-1, 1) * (o.r || .08), y: q[1] + az(-1, 1) * (o.r || .08) * .6, s: (o.s || .4) * az(.7, 1.15), v: (o.v || 1) * az(.75, 1.15), en: en + az(0, .12), capa: o.capa }); });
  };
  return { quema, chorro, arde, tizne };
}
