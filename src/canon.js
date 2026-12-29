// El cañonazo: la mecha, el retroceso, la bala con su estela y el golpe donde cae. Quién cae y qué se rompe lo dice show.js.
import { K, H, SPOT, PIE } from './map.js';
import { L, az, tope, suave, mez, halo, PI2, RAD } from './taller.js';
import { cae, caja } from './mesa.js';

const W = 1.7, PISA = .72, sitio = l => l.map(p => [(p[0] - .5) * W, (p[1] - PISA) * W]); // lo que mide el dibujo del cañón, en casillas, y a qué altura pisa
const BOCA = sitio([[.574, .66], [.715, .588], [.794, .479], [.803, .353], [.726, .23], [.588, .182], [.444, .153]]), OIDO = sitio([[.55, .34], [.47, .33], [.397, .353], [.35, .42], [.353, .53], [.368, .53], [.42, .55]]); // por dónde sale la bala y dónde arde la mecha en cada uno de los siete rumbos dibujados

export function hazCanon(K_) {
  const { X, T, mesa, pocas } = K_, { soldado, sale } = K_.tropa, BL = '=a_bala';
  const bola = (E, x, y, z, w) => E.c.drawImage(L[BL], x - w / 2, y * K - z * H - w / 2, w, w);
  function canon(o) { // o: de (el pie del cañón), B (la aldea), tipo ('roto', 'tropa', 'aldea', 'muro' o 'falla'), k (el edificio), caen, c (el color de quien recibe), nv, hueco (dónde cae si falla, desde la aldea)
    const g = o.de, D = { x: o.B.x - g.x, y: (o.B.y - g.y) / K }, lejos = Math.hypot(D.x, D.y) || 1, ux = D.x / lejos, uy = D.y / lejos, lado = ux < 0 ? -1 : 1, an = Math.atan2(-uy, ux) / RAD, n = tope(Math.round(((Math.abs(an) > 90 ? (an > 0 ? 180 - an : -180 - an) : an) + 90) / 30), 0, 6), s = Math.abs(an) > 90 ? -1 : 1, CASA = { x: SPOT.e.x, y: SPOT.e.y + (PIE[o.k] || 0) }, CN = '=a_can' + n;
    const A = { roto: { x: CASA.x - lado * .06, y: CASA.y / K + .05, z: .14 }, muro: { x: CASA.x - lado * .08, y: CASA.y / K + .06, z: .17 }, tropa: { x: SPOT.s.x - lado * .06, y: SPOT.s.y / K + .04, z: .03 }, aldea: { x: lado * -.12, y: .5, z: .08 }, falla: o.hueco }[o.tipo], P0 = { x: BOCA[n][0] * s, y: uy * .42 }; P0.z = (P0.y * K - BOCA[n][1]) / H;
    const P1 = { x: D.x + A.x, y: D.y + A.y, z: A.z || 0 }, arco = Math.min(2.3, .5 + lejos * .2), en = q => ({ x: mez(P0.x, P1.x, q), y: mez(P0.y, P1.y, q), z: mez(P0.z, P1.z, q) + 4 * arco * q * (1 - q) }), ms = Math.min(1150, 480 + lejos * 105); let E = null, muro = null;
    const C = { y: 0, x0: 0, y0: 0, z: 0, g: 0, k: .4, a: 1, pinta(E) { E.c.globalAlpha = this.a; E.en(this.x0, this.y0 * K - this.z * H, this.g, this.k); if (s < 0) E.c.scale(-1, 1); E.c.drawImage(L[CN], -W / 2, -W * PISA, W, W); } };
    return {
      usa: [CN, BL, 'torre'].concat(o.tipo === 'muro' ? '=e_muralla' : [], o.caen || o.tipo === 'aldea' ? 'tropa' + o.c : []), luego: o.tipo === 'roto' ? [o.k] : [], ms, // los trozos del edificio pueden llegar mientras arde la mecha
      async mecha() { // aparece, chisporrotea y se encoge un poco antes de soltar el tiro
        E = mesa.apply(null, [g].concat(caja(-2.1, -1.9, 2.1, 1.25))); E.mete(C, 2); T.snd('fuse'); const m = { x: OIDO[n][0] * s, y: 0, z: -OIDO[n][1] / H }; let u = 0;
        await T.film(650, t => { const q = t / 650, b = q * q * .016, a = suave((t - 540) / 100); C.k = t < 200 ? mez(.4, 1.1, suave(t / 200)) : mez(1.1, 1, suave((t - 200) / 120)) - .05 * a; C.x0 = az(-b, b) + ux * .06 * a; C.y0 = az(-b, b) + uy * .06 * a; while (u < Math.min(t, 600)) { u += 32; E.chispas(Object.assign({ n: 3, s: 1.5, w: .018, c: u % 64 ? '#ffd36a' : '#fff6d8' }, m)); if (u % 96 === 0) E.polvo(Object.assign({ vx: az(-.1, .1), vz: .6, r0: .03, r1: .13, v: .6, a: .5, m: 'humo' }, m)); } });
      },
      async vuela(cerca) { // el tiro: lengua de fuego, anillo de humo y el cañón saltando hacia atrás. Acaba cuando la bala llega
        const b = P0, pon = f => Object.assign({}, b, f); T.snd('boom'); T.snd('whistle'); T.shake(1.9);
        E.luz(pon({ r0: .25, r1: 1.2, v: .15 })); E.luz(pon({ r0: .2, r1: 1.6, v: .32, a: .85, c: '255,160,60' })); E.luz({ x: b.x + ux * .5, y: b.y + uy * .5, r0: .4, r1: 1.6, v: .36, a: .6, c: '255,150,60', plano: 1, capa: 0 }); E.onda({ r0: .3, r1: 1.7, v: .4, a: .7 }); E.chispas(pon({ n: 26, s: 6, g: Math.atan2(uy * K - .3, ux), w: .03 }));
        for (let i = 0; i < 18 * pocas(); i++) { const w = az(-.2, .2), v = az(1, 7); E.fuego(pon({ vx: (ux - uy * w) * v, vy: (uy + ux * w) * v, vz: az(.35, .65) * v, r0: .08, r1: az(.15, .28) * (1.2 - v * .07), v: az(.16, .36), f: 7 })); }
        const N = Math.ceil(20 * pocas()); for (let i = 0; i < N; i++) { const h = PI2 * i / N, r = 1.75; E.polvo(pon({ vx: -uy * Math.cos(h) * r + ux * 2.1, vy: ux * Math.cos(h) * r + uy * 2.1, vz: Math.sin(h) * r + 1, r0: .05, r1: .17, v: .85, a: .85, f: 3.2, m: 'claro' })); } // el anillo
        for (let i = 0; i < 15 * pocas(); i++) { const v = az(.3, 3.4); E.polvo(pon({ vx: ux * v + az(-.5, .5), vy: uy * v + az(-.4, .4), vz: v * az(.2, .5) + az(.1, .4), r0: .1, r1: az(.28, .5), v: az(.8, 1.7), a: .55, f: 3, m: i % 3 ? 'claro' : 'humo' })); }
        E.corona({ n: 16, s: 2.1, g: .12, v: .9, r: .3, a: .7 }); let hu = 0; for (let i = 0; i < 8 * pocas(); i++) E.polvo({ x: -ux * .2 + az(-.12, .12), y: -uy * .2 + az(-.1, .1), vx: -ux * az(1, 3), vy: -uy * az(1, 3), vz: az(.1, .5), r0: .07, r1: az(.2, .34), v: az(.6, 1), a: .6, m: 'tierra', capa: 1 });
        E.mete({ v: 1.1, paso(dt) { const t = this.t, r = t < .08 ? sale(t / .08) : t < .2 ? 1 : 1 - suave((t - .2) / .78); C.k = 1; C.x0 = -ux * .56 * r; C.y0 = -uy * .56 * r; C.z = t < .21 ? .19 * Math.sin(Math.PI * t / .21) : t < .31 ? .045 * Math.sin(Math.PI * (t - .21) / .1) : 0; C.g = -s * (.06 + .17 * Math.abs(ux)) * Math.exp(-6 * t) * Math.cos(17 * t); // salta hacia atrás, cabecea y vuelve rodando a su sitio
          if (t > .19 && t < .9 && (hu -= dt) < 0) { hu = .07 / pocas(); E.polvo({ x: C.x0 + az(-.2, .2), y: C.y0 + az(.02, .14), vz: .15, r0: .04, r1: az(.1, .16), v: .5, a: .45, capa: 3 }); } }, pinta() {} }, 0);
        E.luego(.21, () => { T.snd('thud'); E.corona({ x: C.x0, y: C.y0, n: 9, s: 1.3, g: .09, v: .7, r: .25, a: .6 }); });
        const q = caja(Math.min(b.x, P1.x) - .9, Math.min(b.y * K - b.z * H, P1.y * K) - arco * H - .6, Math.max(b.x, P1.x) + .9, Math.max(b.y, P1.y) * K + .5); q[2].res = 150; const V = mesa.apply(null, [g].concat(q)), M = halo('255,214,140'), B = { q: 0, pinta(E) {
          const c = E.c, p = en(this.q), w = mez(.19, .36, suave(this.q * 7)) * (1 + .25 * p.z / arco); c.fillStyle = '#0a1420'; c.globalAlpha = .36 - .2 * p.z / arco; E.en(p.x, p.y * K); c.beginPath(); c.ellipse(0, 0, .15 - .05 * p.z / arco, .09 - .03 * p.z / arco, 0, 0, PI2); c.fill(); E.en(0, 0); // la sombra corre por el suelo
          c.globalCompositeOperation = 'lighter'; const l = []; for (let i = 0; i <= 9; i++) { const k = this.q - i * 14 / ms; if (k < 0) break; const r = en(k); l.push([r.x, r.y * K - r.z * H]); } for (let i = l.length - 1; i > 0; i--) { const k = 1 - i / 10; c.globalAlpha = .75 * k; c.strokeStyle = k > .7 ? '#fff0c0' : k > .4 ? '#ffb84a' : '#ff7a22'; c.lineWidth = w * .72 * k; c.lineCap = 'round'; c.beginPath(); c.moveTo(l[i][0], l[i][1]); c.lineTo(l[i - 1][0], l[i - 1][1]); c.stroke(); } // la cola encendida
          c.globalAlpha = .8; c.drawImage(M, l[0][0] - w, l[0][1] - w, 2 * w, 2 * w); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; bola(E, p.x, p.y, p.z, w); } };
        V.mete(B, 3); let u = 0, i = 0, ya = 0; const p = .085 / (lejos + arco * 1.4) / pocas();
        await T.film(ms, t => { const k = t / ms; while (u + p < k) { u += p; i++; const r = en(u); V.polvo({ x: r.x, y: r.y, z: r.z, vx: az(-.1, .1), vz: az(-.05, .25), r0: .08, r1: az(.18, .32), v: az(.7, 1.3), a: .68, f: .8, m: i % 3 ? 'claro' : 'humo', capa: 1 }); if (i % 2) V.luz({ x: r.x, y: r.y, z: r.z, vx: az(-.2, .2), vy: az(.1, .5), r0: .035, r1: .008, v: az(.3, .6), c: '255,150,50' }); } B.q = k; if (!ya && ms - t < 380) { ya = 1; if (cerca) cerca(); } }); B.v = B.t; // la estela sale igual de tupida vaya como vaya la tele
      },
      golpe() { // lo que pasa donde cae
        const p = A, R = o.tipo === 'roto' && K_.ruina.rompe(o.k, { x: o.B.x + CASA.x, y: o.B.y + CASA.y }, { golpe: { x: -lado * .06, y: .05, z: .14 }, g: lado > 0 ? Math.PI : 0 }), M = mesa.apply(null, [o.B].concat(caja(-2.4, -2.1, 2.4, 1.8))), f = { roto: 1.05, tropa: 1, aldea: .8, muro: .7, falla: .75 }[o.tipo], suelo = o.tipo !== 'muro', pon = q => Object.assign({ x: p.x, y: p.y, z: p.z }, q);
        T.snd(o.tipo === 'falla' ? 'thud' : 'impacto'); T.shake(o.tipo === 'falla' ? 1.1 : o.tipo === 'muro' ? 1.5 : o.lleno ? 2.6 : 2);
        M.luz(pon({ r0: .3 * f, r1: 1.7 * f, v: .2 })); M.luz(pon({ r0: .25, r1: 1.1 * f, v: .45, a: .9, c: '255,150,40' })); M.luz(pon({ z: 0, r0: .5, r1: 1.9 * f, v: .5, a: .55, c: '255,140,50', plano: 1, capa: 0 })); M.onda(pon({ z: 0, r0: .2, r1: 2.2 * f, v: .5, a: 1 })); M.onda(pon({ r0: .1, r1: 1.2 * f, v: .3, a: .7, aire: 1 })); M.chispas(pon({ n: 34 * f, s: 5 * f, w: .028 }));
        if (suelo) { // saltan tierra y piedras, y queda un boquete humeando
          for (let i = 0; i < (R ? 9 : 16) * pocas(); i++) { const h = az(0, PI2), v = az(0, .7); M.polvo(pon({ vx: Math.cos(h) * v, vy: Math.sin(h) * v * .6, vz: az(1, 4.4) * f, r0: .07, r1: az(.2, .42), v: az(.7, 1.4), a: .7, f: 2.9, m: i % 3 ? 'tierra' : 'hollin', en: az(.02, .14) })); }
          const F = o.tipo === 'falla' ? 5 : 15; for (let i = 0; i < F * pocas(); i++) { const h = az(0, PI2), v = az(.3, 1.9) * f; M.fuego(pon({ vx: Math.cos(h) * v, vy: Math.sin(h) * v * .7, vz: az(.4, 2.2) * f, r0: .09, r1: az(.2, .36) * f, v: az(.28, .6), f: 3.4 })); }
          M.corona(pon({ n: 20, s: 2.7 * f, g: .15, v: 1.1, r: .15, a: .8, m: 'tierra' })); M.frente = o.tipo === 'roto' || o.tipo === 'tropa' ? 1 : 0; M.cascotes('torre', pon({ n: 13 * f, s: 2.2 * f, h: 1.9, tierra: 1 })); if (o.tipo !== 'roto') M.cascotes('torre', pon({ n: 6, s: 1.7, h: 1.5 })); for (let i = 0; i < (R ? 3 : 7) * pocas(); i++) M.polvo(pon({ x: p.x + az(-.2, .2), vx: az(-.05, .2), vz: az(.4, .9), r0: .08, r1: az(.25, .42), v: az(1.1, 1.8), a: R ? .28 : .4, f: .6, m: i % 2 ? 'hollin' : 'humo', en: az(.2, 1) }));
          K_.fuego.quema({ x: o.B.x + p.x, y: o.B.y + p.y * K }, [[0, 0, .24 * f + .04]], { w: 1.4, h: 1.2, hex: 0, ficha: 0, v: 2.4, sube: .06 });
        } else { // la muralla aguanta: retumba, suelta esquirlas y la bala sale rebotada
          const m = L['=e_muralla'], w = .74, x = SPOT.e.x, y = SPOT.e.y - .1; muro = M.mete({ v: 4, pinta(E) { const t = this.t, a = Math.exp(-6 * t), h = lado * .07 * a * Math.cos(t * 34); E.en(x + h * .5, y + w / 2, h, 1); E.c.globalAlpha = 1; E.c.drawImage(m, -w / 2, -w, w, w); if (t < .16) { E.c.globalCompositeOperation = 'lighter'; E.c.globalAlpha = .8 * (1 - t / .16); E.c.drawImage(m, -w / 2, -w, w, w); E.c.globalCompositeOperation = 'source-over'; } } }, 1);
          M.frente = 1; M.cascotes('torre', pon({ n: 13, s: 1.9, h: 1.3 })); M.corona(pon({ z: 0, n: 12, s: 1.7, g: .12, v: .9, r: .2, a: .7, m: 'claro' })); for (let i = 0; i < 8 * pocas(); i++) M.polvo(pon({ vx: -lado * az(.1, 1.4), vy: az(0, .6), vz: az(0, .9), r0: .07, r1: az(.2, .34), v: az(.6, 1), a: .6, m: 'claro' }));
          M.mete({ v: 1.7, x: p.x, y: p.y + .06, z: .25, r: .24, vx: -lado * .72, vy: .5, vz: 2.9, a: 0, va: 0, s: 0, vs: 0, paso(dt) { if (cae(this, dt, 7)) { T.snd('cascote'); M.polvo({ x: this.x, y: this.y, vz: .2, r0: .05, r1: .2, v: .6, a: .55 }); } }, pinta(E) { const c = E.c, a = tope((this.v - this.t) / .3, 0, 1); c.fillStyle = '#0a1420'; c.globalAlpha = .34 * a; E.en(this.x, this.y * K); c.beginPath(); c.ellipse(0, 0, .14, .08, 0, 0, PI2); c.fill(); c.globalAlpha = a; E.en(0, 0); bola(E, this.x, this.y, this.z, .34); } }, 3); T.snd('agrieta');
        }
        if (o.tipo === 'aldea') { K_.pelea.estropea(M, o.nv, o.c, .02, 2, 2); T.snd('desplome'); }
        for (let i = 0; i < (o.caen || 0); i++) { const j = i % 2 ? -1 : 1, z = soldado(M, o.c, SPOT.s.x + (i ? -.24 : .06), SPOT.s.y / K + i * .05, { p: 'recibe' }), h = lado * j; z.negro = .22; z.cae(h * az(.75, 1) + (i ? 0 : .1), az(.12, .32), { v: .7 + i * .06, h: 1.05 - i * .15, gira: h * 10.5, queda: .55 }); } // la tropa sale por los aires
        return R || M;
      },
      fuera() { if (muro) muro.v = muro.t + .1; if (E) E.mete({ v: .3, paso() { C.a = Math.max(0, 1 - this.t / .25); if (this.t > .25) C.v = C.t; }, pinta() {} }, 0); },
    };
  }
  return { canon };
}
