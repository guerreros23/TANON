// Lo que pasa en el agua: barcos que se botan, que traen mercancía, que llevan tropas y que se cañonean, y los piratas. Y la tropa que cambia de bando.
// Los dibujos salen de art/barco.py. Los puntos que llegan de show.js son del mapa; dentro de cada mesa, las cuentas van en casillas y en segundos.
import { K, H, BQ } from './map.js';
import { cae } from './mesa.js';
import { L, az, tope, suave, mez, PI2 } from './taller.js';

const PB = 190 / BQ.s; // puntos por casilla en su lámina
const VACIO = 0, LLENO = 3, PIRATA = 6; // dónde empieza cada barco en su lámina; dentro van de lado, viniendo y alejándose
const ESPUMA = '232,248,255';

export function hazMar(K_) {
  const { T, mesa, NADA, pocas } = K_, { soldado } = K_.tropa;
  const zona = (l, m, o) => { // una mesa que coge todos esos puntos, con m casillas de margen
    const xs = l.map(p => p.x), ys = l.map(p => p.y), x0 = Math.min.apply(null, xs) - m, x1 = Math.max.apply(null, xs) + m, y0 = Math.min.apply(null, ys) - m - .5, y1 = Math.max.apply(null, ys) + m * .7, O = { x: (x0 + x1) / 2, y: (y0 + y1) / 2 }; return { O, E: mesa(O, x1 - x0, y1 - y0, Object.assign({ y: .5, res: 220, orden: 1, max: 2e6 }, o)), de: p => ({ x: p.x - O.x, y: (p.y - O.y) / K }) };
  };
  const splash = (E, x, y, k) => { // salta el agua
    E.onda({ x, y, r0: .08, r1: .8 * k, v: .7, a: .8, c: ESPUMA }); E.onda({ x, y, r0: .05, r1: .5 * k, v: .5, a: .7, c: ESPUMA }); E.chispas({ x, y, z: .05, n: 14 * k, s: 2.5 * k, c: '#e4f7ff', w: .026, v: 1.4 });
    for (let i = 0; i < 9 * k * pocas(); i++) E.polvo({ x: x + az(-.1, .1) * k, y: y + az(-.05, .05), vx: az(-.4, .4), vz: az(.7, 2) * k, r0: .04, r1: az(.1, .2) * k, v: az(.4, .8), a: .75, f: 3, m: 'claro' });
  };
  const tabla = (E, x, y) => { // un madero que salta y se queda flotando
    E.mete({ r: .02, x, y, z: .15, vx: az(-1, 1), vy: az(-.5, .8), vz: az(1, 2.4), a: az(0, 6), va: az(-8, 8), s: 0, vs: 0, l: az(.1, .22), v: az(1.6, 2.4), paso(dt) { if (this.ya) { this.x += this.vx * dt; this.a += this.va * dt; return; } if (cae(this, dt, 6)) { this.ya = 1; this.vx *= .1; this.va = az(-.4, .4); E.onda({ x: this.x, y: this.y, r0: .03, r1: .25, v: .5, a: .7, c: ESPUMA }); } }, pinta(E, k) { const c = E.c; E.en(this.x, this.y * K - this.z * H + (this.ya ? .012 * Math.sin(this.t * 5) : 0), this.a); c.globalAlpha = Math.min(1, (1 - k) * 4); c.fillStyle = '#2b160a'; c.fillRect(-this.l / 2 - .012, -.034, this.l + .024, .068); c.fillStyle = '#a5622c'; c.fillRect(-this.l / 2, -.022, this.l, .044); } }, 2);
  };
  function nave(E, lam, x, y, o) { // un barco. tipo: vacío, con tropas o pirata; hunde(): se va a pique
    const f = Object.assign({ x, y, tipo: VACIO, r: 0, flip: 0, g: 0, a: 1, v: 0, z: 0, hondo: 0, bal: 0, brilla: 0, ola: az(0, 6), es: 0 }, o); if (E === NADA) return f;
    f.mira = (dx, dy) => { const n = Math.hypot(dx, dy); if (n < .001) return; if (Math.abs(dx) > n * .12) f.flip = dx < 0 ? 1 : 0; f.r = dy > n * .55 ? 1 : dy < -n * .5 ? 2 : 0; };
    f.golpe = () => { f.bal = .2; f.brilla = .1; }; f.hunde = () => { f.hund = f.t; f.bal = .12; for (let i = 0; i < 9 * pocas(); i++) tabla(E, f.x + az(-.3, .3), f.y + az(-.1, .1)); splash(E, f.x, f.y, 1.2); };
    f.paso = dt => { f.bal *= Math.exp(-2.6 * dt); if (f.brilla > 0) f.brilla -= dt; if (f.hund !== undefined) { const u = f.t - f.hund; f.hondo = suave((u - .15) / 1.25); f.g = (f.flip ? 1 : -1) * .5 * suave(u / 1); if ((f.es -= dt) < 0 && u < 1.5) { f.es = .07; E.polvo({ x: f.x + az(-.35, .35), y: f.y, vz: az(.2, .6), r0: .04, r1: az(.1, .18), v: .6, a: .7, m: 'claro' }); } if (u > 1.6) f.v = f.t; } }; // se levanta de proa y el agua se lo traga
    f.pinta = E => { const c = E.c, m = Math.sin(f.t * 2.1 + f.ola), g = f.g + .035 * m + f.bal * Math.sin(f.t * 13), y0 = f.y * K; if (f.a <= 0) return;
      c.globalAlpha = .34 * f.a * (1 - f.hondo); c.fillStyle = '#eafaff'; E.en(f.x, y0 - .02); c.beginPath(); c.ellipse(0, 0, f.r ? .42 : .55, .17 + .012 * m, 0, 0, PI2); c.fill(); c.save(); E.en(0, 0); c.beginPath(); c.rect(f.x - 2, y0 - 4, 4, 4 + .13); c.clip(); // por debajo del agua no se ve
      c.globalAlpha = f.a; E.dibujo(lam, f.tipo + f.r, f.x, y0 - f.z * H + .014 * m + f.hondo * 1.15, 1 / PB, f.flip, g, f.brilla > 0 ? 'rgba(255,250,235,.7)' : ''); c.restore(); };
    E.mete(f, 2); return f;
  }
  const curva = P => { const l = [0]; for (let i = 1; i < P.length; i++) l.push(l[i - 1] + Math.hypot(P[i].x - P[i - 1].x, P[i].y - P[i - 1].y)); const D = l[l.length - 1]; return { D, en: s => { s = tope(s, 0, D); let i = 1; while (i < P.length - 1 && l[i] < s) i++; const k = tope((s - l[i - 1]) / Math.max(1e-6, l[i] - l[i - 1]), 0, 1); return { x: mez(P[i - 1].x, P[i].x, k), y: mez(P[i - 1].y, P[i].y, k) }; } }; };
  const surca = (E, f, P, ms, o) => { // navega por esos puntos (ya en casillas de la mesa), dejando estela
    o = o || {}; const C = curva(P); let u = 0; return T.film(ms, t => { const k = t / ms, q = (o.e || suave)(k), p = C.en(q * C.D), n = C.en(Math.min(C.D, q * C.D + .12)), b = C.en(Math.max(0, Math.min(C.D, q * C.D + .12) - .2)); f.x = p.x; f.y = p.y; f.mira(n.x - b.x, n.y - b.y); if (C.D > .3) while (u + .11 / pocas() < q * C.D) { u += .11 / pocas(); const e = C.en(u - .3); E.polvo({ x: e.x + az(-.05, .05), y: e.y + az(-.05, .05), vx: az(-.12, .12), vy: az(-.08, .08), r0: .05, r1: az(.12, .2), v: az(.7, 1.2), a: .5, m: 'claro', capa: 0 }); } if (o.pasa) o.pasa(k, p); }); };
  const bala = (E, a, b, ms, o) => { // un cañonazo de barco a barco. o.falla: cae al agua
    const lado = b.x < a.x ? -1 : 1, p = { x: a.x + lado * .28, y: a.y, z: .22 }, m = L['=a_bala'], z1 = o && o.falla ? 0 : .28, h = .35 + .12 * Math.hypot(b.x - a.x, b.y - a.y); T.snd('boom'); T.shake(.8); E.luz(Object.assign({ r0: .15, r1: .8, v: .16 }, p)); for (let i = 0; i < 8 * pocas(); i++) E.fuego(Object.assign({}, p, { vx: lado * az(1, 4), vy: az(-.3, .3), vz: az(0, .8), r0: .05, r1: az(.1, .18), v: az(.15, .3), f: 6 })); for (let i = 0; i < 9 * pocas(); i++) E.polvo(Object.assign({}, p, { vx: lado * az(.3, 2), vy: az(-.3, .3), vz: az(.1, .6), r0: .07, r1: az(.18, .32), v: az(.6, 1.1), a: .6, f: 3, m: i % 3 ? 'claro' : 'humo' }));
    E.mete({ v: ms / 1000, y: a.y, pinta(E, k) { const x = mez(p.x, b.x, k), y = mez(p.y, b.y, k), z = mez(p.z, z1, k) + 4 * h * k * (1 - k), c = E.c; c.globalAlpha = .3; c.fillStyle = '#0a1420'; E.en(x, y * K); c.beginPath(); c.ellipse(0, 0, .06, .035, 0, 0, PI2); c.fill(); c.globalAlpha = 1; E.en(x, y * K - z * H); if (m) c.drawImage(m, -.085, -.085, .17, .17); } }, 3);
    return T.wait(ms).then(() => { if (T.para()) return; if (o && o.falla) { T.snd('splash'); splash(E, b.x, b.y, .8); return; } T.snd('impacto'); T.shake(.9); E.luz({ x: b.x, y: b.y, z: .28, r0: .15, r1: .8, v: .22, c: '255,190,90' }); E.chispas({ x: b.x, y: b.y, z: .28, n: 16, s: 3 }); for (let i = 0; i < 7 * pocas(); i++) E.fuego({ x: b.x, y: b.y, z: .25, vx: az(-1, 1), vy: az(-.5, .5), vz: az(.3, 1.4), r0: .06, r1: az(.14, .24), v: az(.2, .45), f: 3 }); for (let i = 0; i < 3; i++) tabla(E, b.x, b.y); });
  };
  const arde = (E, f, v) => { const q = { get x() { return f.x; }, get y() { return f.y; }, get z() { return -f.hondo * .9; } }; for (let i = 0; i < Math.ceil(4 * pocas()); i++) E.llama({ sigue: q, x: az(-.3, .3), y: .01, z: az(.12, .4), s: az(.22, .36), v: v * az(.8, 1.1), en: i * .06 }); };

  async function bota(o) { // resbala desde la orilla y cae al agua. o: de (la aldea), a (dónde fondea), c, hecho()
    const Z = zona([o.de, o.a], 1.3, { tapan: 2 }), E = Z.E; if (E === NADA) return o.hecho(); const A = Z.de(o.a), D = Z.de(o.de), n = Math.hypot(A.x - D.x, A.y - D.y) || 1, x0 = A.x - (A.x - D.x) / n * .55, y0 = A.y - (A.y - D.y) / n * .55, f = nave(E, L['flota' + o.c], x0, y0, { flip: o.f, a: 0 }); let ya = 0; T.snd('cruje');
    await T.film(900, t => { const k = tope((t - 160) / 480, 0, 1), q = k * k; f.a = suave(t / 160); f.x = mez(x0, A.x, q); f.y = mez(y0, A.y, q); f.z = .34 * (1 - suave(k)) + (k < 1 ? .1 * Math.sin(Math.PI * k) : 0); f.g = (o.f ? -1 : 1) * .16 * Math.sin(Math.PI * k); if (!ya && k >= 1) { ya = 1; f.g = 0; f.bal = .16; T.snd('splash'); T.shake(.7); splash(E, A.x - .3, A.y, 1); splash(E, A.x + .3, A.y, 1.1); } }); o.hecho(); f.v = f.t + .02;
  }
  async function viaja(o) { // lleva tropas de un puerto a otro. o: P (puntos del mapa por los que pasa), c, llega(), n
    const Z = zona(o.P, 1.2, { res: 150 }), E = Z.E; if (E === NADA) return null; const P = o.P.map(Z.de), f = nave(E, L['flota' + o.c], P[0].x, P[0].y, { tipo: o.vuelta ? VACIO : LLENO, flip: P[1].x < P[0].x ? 1 : 0 }), D = curva(P).D, ms = tope(D / (o.v || 3.4), .8, o.vuelta ? 1.2 : 2.7) * 1000; T.snd('mar'); let ya = 0; await surca(E, f, P, ms, { pasa: k => { if (!ya && k > .72) { ya = 1; if (o.cerca) o.cerca(); } } });
    return { f, vacia: () => { f.tipo = VACIO; f.bal = .08; splash(E, f.x, f.y, .5); }, fuera: () => { E.mete({ v: .4, paso() { f.a = 1 - this.t / .4; }, pinta() {} }, 0); f.v = f.t + .42; } };
  }
  async function pelea(o) { // dos barcos. o: a, b (dónde fondean), P (por dónde va el que ataca), c, d, r (1 gana quien ataca, -1 quien defiende, 0 ninguno), dado(), total(), hecho(), cerca(p), va, vb (lo que miran)
    const Z = zona(o.P.concat(o.b), 1.4, { res: 170 }), E = Z.E; if (E === NADA) return; const P = o.P.map(Z.de), B = Z.de(o.b), A = nave(E, L['flota' + o.c], P[0].x, P[0].y, { flip: o.fa }), D = nave(E, L['flota' + o.d], B.x, B.y, { flip: o.fb }), dist = curva(P).D; T.snd('mar'); let ya = 0;
    await surca(E, A, P, tope(dist / 3.2, .7, 2.4) * 1000, { pasa: k => { if (!ya && k > .6) { ya = 1; o.cerca(); } } }); A.r = 0; A.flip = B.x < A.x ? 1 : 0; D.r = 0; D.flip = A.x < B.x ? 1 : 0; await T.wait(120); o.dado();
    bala(E, A, { x: B.x + (o.r > 0 ? 0 : .45), y: B.y + .1 }, 430, { falla: o.r <= 0 }).then(() => { if (o.r > 0) D.golpe(); }); await T.wait(320); await bala(E, D, { x: A.x + (o.r < 0 ? 0 : -.45), y: A.y + .1 }, 430, { falla: o.r >= 0 }); if (o.r < 0) A.golpe(); await T.wait(260); o.total(); const pierde = o.r > 0 ? D : o.r < 0 ? A : null, gana = pierde === D ? A : D;
    if (pierde) { const p = { x: pierde.x, y: pierde.y }; await bala(E, gana, p, 380); pierde.golpe(); arde(E, pierde, 1.5); T.shake(1.6); T.snd('derrumbe'); E.corona({ x: p.x, y: p.y, n: 14, s: 2, g: .12, v: .9, r: .2, a: .6 }); await T.wait(140); pierde.hunde(); T.snd('splash'); o.hecho(); await T.wait(1250); } else { splash(E, A.x, A.y, .6); splash(E, D.x, D.y, .6); o.hecho(); await T.wait(700); }
    if (o.r >= 0) { D.v = D.t + (o.r ? 99 : .02); if (o.r) D.v = 0; const V = P.slice().reverse(); await surca(E, A, V, tope(dist / 5, .5, 1.2) * 1000, {}); A.v = A.t + .02; } else D.v = D.t + .02; // quien sigue a flote vuelve a su puerto
  }
  async function piratas(o) { // o: cada (ms entre uno y otro), fin() (justo antes de quitar los que siguen a flote), l [{ a (dónde fondea), c, f, h (si se hunde), sal (si le salva el cañón), en (de dónde viene el pirata), toca() }]
    const quedan = []; await Promise.all(o.l.map(async (q, i) => { await T.wait(i * o.cada); if (T.para()) return q.toca(); const Z = zona([q.a, q.en], 1.3, { res: 170 }), E = Z.E; if (E === NADA) return q.toca(); const A = Z.de(q.a), N = Z.de(q.en), lado = N.x < A.x ? -1 : 1, M = { x: A.x + lado * 1.15, y: A.y + .05 }, B = nave(E, L['flota' + q.c], A.x, A.y, { flip: q.f }), I = nave(E, L['flota' + q.c], N.x, N.y, { tipo: PIRATA, a: 0 }); q.tapa(); if (!q.h) quedan.push(B);
      await surca(E, I, [N, { x: mez(N.x, M.x, .5), y: mez(N.y, M.y, .5) + .1 }, M], 950, { pasa: k => { I.a = suave(k * 5); } }); I.r = 0; I.flip = lado > 0 ? 1 : 0; await T.wait(80);
      if (q.sal) { await bala(E, { x: q.can.x - Z.O.x, y: (q.can.y - Z.O.y) / K }, I, 420); I.golpe(); arde(E, I, 1.2); await T.wait(120); I.hunde(); T.snd('splash'); q.toca(); await T.wait(1000); } else { await bala(E, I, { x: A.x - (q.h ? 0 : lado * .5), y: A.y + .06 }, 420, { falla: !q.h }); if (q.h) { B.golpe(); arde(E, B, 1.5); await T.wait(120); B.hunde(); T.snd('splash'); } q.toca(); await T.wait(q.h ? 1000 : 350); }
      if (!q.sal) { const X1 = { x: M.x + lado * 1.5, y: M.y + .15 }; await surca(E, I, [M, X1], 700, { e: k => k * k, pasa: k => { I.a = 1 - suave((k - .4) / .6); } }); I.v = I.t || .01; } })); o.fin(); quedan.forEach(B => { B.v = B.t + .02; });
  }
  async function cambia(o) { // una tropa sale de su aldea, tira su color, se pone el del otro y se va con él. o: de, a (puntos del mapa donde espera la tropa), c (el nuevo), d (el viejo), se(p) (ya ha cambiado), hecho()
    const Z = zona([o.de, o.a], 1.5, { res: 200, tapan: 1 }), E = Z.E; if (E === NADA) return o.hecho(); const D = Z.de(o.de), A = Z.de(o.a), n = Math.hypot(A.x - D.x, A.y - D.y) || 1, M = { x: D.x + (A.x - D.x) / n * Math.min(.75, n * .4), y: D.y + (A.y - D.y) / n * Math.min(.6, n * .4) + .12 }; let f = soldado(E, o.d, D.x, D.y, {}); f.va(M.x, M.y, .5, { fin: () => f.mira(0, 1) }); await T.wait(700); T.snd('papel');
    f.haz('viva', 0); await T.wait(430); if (T.para()) return; T.snd('magia'); E.luz({ x: M.x, y: M.y, z: .2, r0: .2, r1: 1, v: .3 }); E.corona({ x: M.x, y: M.y, n: 14, s: 1.4, g: .1, v: .8, r: .12, a: .8, m: 'claro' }); for (let i = 0; i < 12 * pocas(); i++) E.polvo({ x: M.x + az(-.1, .1), y: M.y + .02, z: az(.05, .4), vx: az(-.6, .6), vz: az(0, .6), r0: .1, r1: az(.2, .3), v: az(.4, .8), a: .85, m: i % 2 ? 'claro' : 'magia' }); f.v = f.t || .01;
    const s = soldado(E, o.c, M.x, M.y, {}); s.mira(0, 1); s.haz('viva'); for (let i = 0; i < 3; i++) E.mete({ v: 1.4, x: M.x, y: M.y + .1, i, a0: az(-1, 1), pinta(E, k) { const c = E.c; E.en(this.x + (this.i - 1) * .22 * k + .05 * Math.sin(k * 9 + this.i), this.y * K - (.45 + .4 * Math.sin(Math.PI * Math.min(1, k * 1.3)) - .7 * k) * H, this.a0 + 4 * k); c.globalAlpha = 1 - suave((k - .6) / .4); c.fillStyle = o.tela; c.fillRect(-.06, -.035, .12, .07); } }, 3); o.se({ x: Z.O.x + M.x, y: Z.O.y + M.y * K }); await T.wait(620);
    const v = tope(n * .3, .6, 1.7); s.va(A.x, A.y, v, { gira: 1 }); T.snd('marcha'); await T.wait(v * 1000); o.hecho(); s.vete(.12);
  }
  return { bota, viaja, pelea, piratas, cambia, splash };
}
