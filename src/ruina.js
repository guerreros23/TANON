// Edificios que se parten. Los trozos salen del modelo de Blender de cada uno (art/roto.py) y todos empiezan en su sitio: al juntarlos se ve el edificio entero.
// Cada edificio cae a su manera: la torre como un árbol, la muralla por el centro, la carpa se desinfla, el cuartel se abre, al templo le fallan las columnas y el cañón revienta.
import { K, H } from './map.js';
import { LAM } from './laminas.js';
import { cae, dibuja } from './mesa.js';
import { L, lienzo, halo, az, tope, suave, mez, PI2, SOL } from './taller.js';

const P0 = 0, CRISTAL = 1, METAL = 2, TELA = 3, MADERA = 4, FRUTA = 5; // de qué está hecho un trozo
const signo = () => (Math.random() < .5 ? -1 : 1);
const suelto = (c, vx, vy, vz, g) => { c.e = 2; c.vx = vx; c.vy = vy; c.vz = vz; c.va = vx * 2 + az(-1, 1) * (g === undefined ? 2 : g); c.vs = az(3, 8) * signo() * (g === 0 ? 0 : 1); }; // deja libre un trozo, con su empujón
const rueda = (c, vx, vy) => { c.e = 3; c.vx = vx; c.vy = vy; c.z = c.r * .8; c.s = 0; c.tum = 0; }; // se va rodando

export function hazRuinas(K_) {
  const { T, mesa, NADA, pocas } = K_;
  // Cada trozo empieza en su sitio (e 0), puede ir pegado a la parte que se vence (e 1), acaba suelto (e 2) o se va rodando (e 3). Las cuentas van en casillas y segundos.
  const nube = (E, o) => { for (let i = 0; i < o.n * pocas(); i++) { const g = az(0, PI2), r = az(.2, 1) * o.a, s = az(.5, 1.5); E.polvo({ x: o.x + Math.cos(g) * r, y: o.y + Math.sin(g) * r * .7, z: .03, vx: Math.cos(g) * s, vy: Math.sin(g) * s * .7, vz: az(.1, .6), r0: .08, r1: az(.24, .42), v: az(.7, 1.3), a: .6, f: 2.4, m: o.m || (i % 2 ? 'claro' : 'polvo'), capa: Math.sin(g) < 0 ? 1 : 3 }); } };
  function vuelco(Z, P, o) { // una parte que cae entera como un árbol, girando sobre su pie, y se deshace al dar en el suelo
    const W = 5.6, T0 = .07, zc = .03; let fin = 0; P.forEach(c => { c.e = 1; });
    return { paso(t) { const u = t - o.t0; if (fin || u < 0) return fin; const th = o.s * T0 * Math.cosh(Math.min(W * u, 3.7)), w = o.s * T0 * W * Math.sinh(Math.min(W * u, 3.7));
      if (W * u >= 3.55) { fin = 1; T.snd('derrumbe'); T.shake(1.6); P.forEach(c => { if (c.e > 1) return; suelto(c, w * (c.z - zc) * .2 + az(-.35, .35), az(-.2, .7), az(.4, 1.3)); }); const x = o.px + o.s * .16; nube(Z.E, { x, y: .02, a: .2, n: 9 }); Z.E.cascotes('muralla', { x, y: .03, z: .04, n: 7, s: 1.3 }); return 1; }
      P.forEach(c => { if (c.e > 1) return; const x = c.q[0] - o.px, z = c.q[2] - zc; c.x = o.px + x * Math.cos(th) + z * Math.sin(th); c.z = zc + z * Math.cos(th) - x * Math.sin(th); c.a = th; }); return 0; } };
  }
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
    muralla(Z) { // tiembla, revienta el portón, se hunde el paño del centro y cada torre se vence hacia su lado
      const { E, P, o } = Z, t0 = Z.t0 = o.golpe ? .1 : .5, de = l => P.filter(c => c.l === l), G = Z.G = o.golpe || { x: 0, y: .05, z: .09 }, V = [vuelco(Z, de('i'), { px: -.21, s: -1, t0: t0 + .16 }), vuelco(Z, de('d'), { px: .21, s: 1, t0: t0 + .36 })]; let paso = 0;
      de('m').forEach(c => { c.tl = t0 + .05 + Math.abs(c.x) * .9 + (c.z < .1 ? .16 : 0) + az(0, .05); });
      return { paso(t, dt) {
        if (paso < 1 && t > t0 * .3) { paso = 1; T.snd('cruje'); }
        if (paso < 2 && t >= t0) { paso = 2; T.snd('derrumbe'); T.shake(1.5); de('p').forEach(c => { suelto(c, az(-.25, .25), 1.25, 1.5, 3); }); nube(E, { x: 0, y: .06, a: .22, n: 9 }); E.luz({ x: 0, y: .06, z: .1, r0: .1, r1: .5, v: .2, c: '255,220,160' }); E.cascotes('muralla', { x: 0, y: .05, z: .08, n: 12, s: 1.6, h: 1.1 }); }
        P.forEach(c => { if (c.e < 2) c.x = c.q[0] + (t < t0 ? .005 * Math.sin(t * 60 + c.q[2] * 11) * Math.min(1, t * 6) : 0); if (c.tl && c.e < 2 && t >= c.tl) { suelto(c, c.x * 1.6 + az(-.2, .2), az(.15, .75), az(0, .7)); E.polvo({ x: c.x, y: c.y, z: c.z, vx: c.vx * .4, vy: .2, vz: .1, r0: .05, r1: az(.15, .22), v: az(.5, .8), a: .5, m: 'claro' }); } });
        const q = V.map(v => v.paso(t)); if (q[0] && q[1] && !Z.choque) Z.choque = t; return !Z.choque || t < Z.choque + 1.45;
      }, raja: t => ({ k: suave(t / t0), a: tope((t0 + .12 - t) / .12, 0, 1), px: 0, zc: 0, th: 0 }) };
    },
    mercado(Z) { // se parte el palo: la lona baja flotando, las paredes se abren, vuelan las cajas y las frutas se van botando
      const { E, P, o } = Z, t0 = Z.t0 = o.golpe ? .06 : .4, cx = -.07, cy = -.04; let paso = 0; Z.G = o.golpe;
      return { paso(t) {
        if (paso < 1 && t > t0 * .2) { paso = 1; T.snd('cruje'); }
        if (paso < 2 && t >= t0) { paso = 2; Z.choque = t + .62; T.snd('desplome'); T.shake(1);
          P.forEach(c => { const dx = c.x - cx, dy = c.y - cy, k = c.l;
            if (k === 't') { suelto(c, dx * az(1.5, 2.3), dy * 1.5 + .1, az(.35, .75), 1); c.vs = az(1.2, 2.4) * signo(); c.lona = 1; } else if (k === 'l') { suelto(c, dx * az(2.4, 3.6), dy * 2 + .2, az(.1, .5), 1); c.vs = az(1.5, 3) * signo(); c.lona = 1; } else if (k === 'b') { suelto(c, .28, .12, .95, 0); c.va = 2.4; c.vs = 0; }
            else if (k === 'c') { c.e = 0; c.tl = t0 + az(.02, .14); } else if (k === 'f') { c.tl = t0 + az(.04, .2); } else if (k === 'o') rueda(c, -.95, .42); }); nube(E, { x: cx, y: 0, a: .2, n: 8, m: 'polvo' }); }
        if (paso === 2 && t > t0 + .5) { paso = 3; T.snd('thud'); nube(E, { x: cx, y: .05, a: .3, n: 12, m: 'polvo' }); }
        P.forEach(c => { if (c.e < 2 && t < t0) c.x = c.q[0] + .006 * Math.sin(t * 52 + c.q[2] * 9) * Math.min(1, t * 6); if (c.tl && c.e < 2 && t >= c.tl) { if (c.l === 'f') suelto(c, az(-.9, 1.3), az(.1, 1), az(1.1, 2.2), 6); else suelto(c, az(-.2, .7), az(.1, .55), az(.9, 1.5), 3); } }); return !Z.choque || t < Z.choque + 1.7;
      } };
    },
    cuartel(Z) { // se parte la cumbrera y la tienda se abre como un libro; las lanzas caen una detrás de otra y el escudo se va rodando
      const { E, P, o } = Z, t0 = Z.t0 = o.golpe ? .06 : .4, xc = -.053, F0 = .99, LA = .315; let paso = 0, w = 0, f = F0; Z.G = o.golpe; const lonas = P.filter(c => c.l === 'i' || c.l === 'd'), lanzas = P.filter(c => c.l === 'l').sort((a, b) => a.x - b.x);
      lonas.forEach(c => { c.lado = c.l === 'i' ? -1 : 1; c.en = tope(Math.hypot(c.x - xc, c.z - .264) / LA, 0, 1); }); lanzas.forEach((c, i) => { c.t0 = t0 + .34 + i * .13; c.th = 0; c.w = 0; c.pie = { x: c.x, z: 0 }; c.alto = c.z; });
      return { paso(t, dt) {
        if (paso < 1 && t > t0 * .2) { paso = 1; T.snd('cruje'); }
        if (paso < 2 && t >= t0) { paso = 2; Z.choque = t + 1; T.snd('desplome'); T.shake(.9); P.forEach(c => { if (c.l === 'e') rueda(c, -1.25, .3); if (c.l === 'b') { c.tl = t0 + .05; } if (c.l === 'v') c.tl = t0 + .3 + az(0, .25); if (c.l === 'n') c.fuera = 1; }); }
        if (t < t0) P.forEach(c => { c.x = c.q[0] + .006 * Math.sin(t * 55 + c.q[2] * 9) * Math.min(1, t * 6); });
        else { w += 9.5 * dt; f = Math.max(.06, f - w * dt); if (f <= .06 && paso === 2) { paso = 3; T.snd('thud'); T.shake(1); nube(E, { x: xc, y: 0, a: .42, n: 16, m: 'polvo' }); }
          lonas.forEach(c => { if (c.e > 1) return; c.x = xc + c.lado * Math.cos(f) * LA * c.en; c.z = Math.sin(f) * LA * (1 - c.en) + .02; c.y = c.q[1] + .12 * (1 - f / F0); c.a = -c.lado * (F0 - f) * -1; }); // cada lona gira hasta quedar tendida
          lanzas.forEach((c, i) => { const u = t - c.t0; if (u < 0) { c.a = .02 * Math.sin(t * 40 + i); return; } c.w += 13 * Math.sin(Math.max(.12, c.th)) * dt; c.th += c.w * dt; if (c.th > 1.5) { c.th = 1.5; if (c.w > 1.5) { T.snd('chatarra'); E.chispas({ x: c.pie.x + .28, y: c.y, n: 4, s: 1.3, c: '#fff1c4', w: .014 }); E.polvo({ x: c.pie.x + .25, y: c.y, vz: .1, r0: .04, r1: .14, v: .5, a: .45 }); } c.w *= -.28; } c.x = c.pie.x + Math.sin(c.th) * c.alto; c.z = c.pie.z + Math.cos(c.th) * c.alto + .015; c.a = c.th; }); }
        P.forEach(c => { if (c.tl && c.e < 2 && t >= c.tl) { if (c.l === 'b') { const u = suave((t - c.tl) / .42); c.ap = mez(1, .3, u); c.z = c.q[2] * c.ap; c.y = c.q[1] + .15 * u; c.tenue = suave((c.tl + .75 - t) / .3); if (!c.tenue) c.fuera = 1; } else suelto(c, az(.1, .5), az(.1, .5), az(.3, .8), 2); } }); return !Z.choque || t < Z.choque + 1.4;
      } };
    },
    templo(Z) { // las columnas fallan de izquierda a derecha, el tejado se hunde y la cúpula rebota y se va rodando
      const { E, P, o } = Z, t0 = Z.t0 = o.golpe ? .1 : .5, G = Z.G = o.golpe || { x: -.12, y: .14, z: .12 }, cu = P.filter(c => c.l === 'u')[0], col = P.filter(c => c.l === 'c').sort((a, b) => a.x - b.x || b.z - a.z); let paso = 0, bot = 0;
      col.forEach((c, i) => { c.tl = t0 + Math.floor(i / 2) * .1 + (i % 2 ? .3 : 0); }); P.forEach(c => { if (c.l === 'r') c.tl = t0 + .3 + (c.x + .15) * .5; if (c.l === 'n') c.tl = t0 + .52 + az(0, .16) - (c.z > .16 ? .1 : 0); if (c.l === 'a') c.tl = t0 + .4 + az(0, .3); }); cu.tl = t0 + .42;
      return { paso(t) {
        if (paso < 1 && t > t0 * .3) { paso = 1; T.snd('cruje'); }
        if (paso < 2 && t >= t0) { paso = 2; T.snd('agrieta'); T.shake(.9); }
        if (paso < 3 && t >= t0 + .5) { paso = 3; T.snd('derrumbe'); T.shake(1.9); nube(E, { x: 0, y: .05, a: .36, n: 20 }); E.cascotes('templo', { x: 0, y: .08, z: .08, n: 12, s: 1.5, h: 1.2 }); Z.choque = t + .35; }
        if (t < t0 + .3) P.forEach(c => { if (c.e < 2) c.x = c.q[0] + .005 * Math.sin(t * 60 + c.q[2] * 9) * Math.min(1, t * 6); });
        P.forEach(c => { if (!c.tl || c.e > 1 || t < c.tl) return; if (c.l === 'c') { suelto(c, az(-.55, .1), az(.35, .9), az(.05, .4), 1.5); T.snd('cascote'); E.polvo({ x: c.x, y: c.y, z: c.z, vy: .2, vz: .1, r0: .05, r1: .2, v: .7, a: .55, m: 'claro' }); } else if (c.l === 'r') suelto(c, (c.x + .1) * .8 - .1, az(-.05, .5), -.2, 1); else if (c.l === 'u') { suelto(c, .05, .06, -.3, 0); c.va = .4; c.vs = 0; } else suelto(c, c.x * 1.5 + az(-.2, .2), c.y * 1.5 + az(0, .3), az(0, .5)); });
        if (cu.e === 2 && cu.z < (bot ? .115 : .2) && cu.vz < 0 && bot < 3) { bot++; T.snd('gong'); T.shake(1.3 - bot * .3); E.onda({ x: cu.x, y: cu.y, r0: .1, r1: .9 - bot * .15, v: .4, a: .6, c: '255,226,150' }); E.chispas({ x: cu.x, y: cu.y, z: .05, n: 12, s: 2.2, c: '#ffe28a' }); nube(E, { x: cu.x, y: cu.y, a: .16, n: 6 }); cu.vz = [1.5, .95, .5][bot - 1]; cu.vx = [.55, .6, .5][bot - 1]; cu.vy = [.62, .5, .3][bot - 1]; cu.va = cu.vx * 5; if (bot === 3) { rueda(cu, .55, .28); cu.firme = 1; } }
        return !Z.choque || t < Z.choque + 1.7;
      }, raja: t => ({ k: suave(t / t0), a: tope((t0 + .35 - t) / .2, 0, 1), px: 0, zc: 0, th: 0 }) };
    },
    canon(Z) { // le prende la pólvora: el tubo se abre y salta por los aires, las ruedas se escapan y la cureña queda en astillas
      const { E, P, o } = Z, t0 = Z.t0 = o.golpe ? .05 : .46, tb = P.filter(c => c.l === 't'), M = { x: .14, y: .035, z: .185 }; let paso = 0; Z.G = o.golpe;
      return { paso(t, dt) {
        if (!paso) { paso = 1; if (!o.golpe) T.snd('fuse'); } if (t < t0) { P.forEach(c => { c.x = c.q[0] + .007 * Math.sin(t * 66 + c.q[2] * 9) * Math.min(1, t * 5); }); if (Math.random() < dt * 60) E.chispas({ x: M.x, y: M.y, z: M.z + .06, n: 3, s: 1.6, g: -1.6, c: '#ffd36a', w: .016 }); if (Math.random() < dt * 24) E.polvo({ x: M.x, y: M.y, z: M.z + .06, vz: .5, r0: .03, r1: .13, v: .6, a: .6, m: 'humo' }); }
        if (paso < 2 && t >= t0) { paso = 2; Z.choque = t + .75; T.snd('impacto'); T.shake(2); E.luz({ x: M.x, y: M.y, z: M.z, r0: .15, r1: 1, v: .22, c: '255,240,200' }); E.onda({ x: M.x, y: M.y, r0: .1, r1: 1.5, v: .45, a: .9 }); E.chispas({ x: M.x, y: M.y, z: M.z, n: 34, s: 4.2, c: '#ffc24a' }); for (let i = 0; i < 12 * pocas(); i++) { const g = az(0, PI2), s = az(.3, 1.4); E.fuego({ x: M.x, y: M.y, z: M.z, vx: Math.cos(g) * s, vy: Math.sin(g) * s, vz: az(.2, 1.3), r0: .07, r1: az(.2, .32), v: az(.35, .7) }); } for (let i = 0; i < 8 * pocas(); i++) E.polvo({ x: M.x + az(-.2, .2), y: M.y + az(-.12, .12), z: M.z + az(-.08, .22), vx: az(-1, 1), vy: az(-.5, .5), vz: az(.4, 1.3), r0: .05, r1: az(.2, .4), v: az(.8, 1.5), a: .42, m: i % 2 ? 'humo' : 'hollin', en: az(.04, .45) });
          P.forEach((c, i) => { const dx = c.x - M.x, dy = c.y - M.y; if (c === tb[0]) { suelto(c, -.62, .3, 2.5, 0); c.va = -7; c.vs = 5; } else if (c === tb[4]) { suelto(c, .72, -.12, 1.9, 0); c.va = 6; c.vs = -4; } else if (c.l === 't') suelto(c, az(-1.2, 1.2), az(-.2, 1.2), az(1.2, 2.4), 8); else if (c.l === 'r') { const s = c.y > .02 ? -1 : 1; rueda(c, s * (s < 0 ? 1.35 : 1.2), s < 0 ? .5 : .12); c.salto = .9; } else suelto(c, dx * 4 + az(-.6, .6), dy * 3 + az(0, .8), az(.8, 2), 5); }); }
        return !Z.choque || t < Z.choque + 1.7;
      } };
    },
  };
  const SITIO = { torre: [3.7, 3.1, .63, .59], muralla: [3.4, 2.4, .5, .55], mercado: [3.6, 2.9, .5, .55], cuartel: [3.4, 2.5, .52, .56], templo: [3.6, 2.8, .46, .56], canon: [4, 3.6, .5, .6] }; // el hueco que necesita cada uno para caer: ancho, alto y dónde queda el pie
  const apaga = (c, t, Z) => (Z.choque ? tope((Z.choque + .95 + c.i * .012 - t) / .38, 0, 1) : 1); // los restos se hunden y se borran, uno detrás de otro
  const tenue = p => (p.tenue === undefined ? 1 : p.tenue); // lo que se borra antes que el resto
  function mueve(c, dt) { // cada cosa cae según lo que es; devuelve la fuerza del golpe si acaba de dar en el suelo
    if (c.e === 3) { // rueda: gira lo que avanza, pierde fuerza y al final se tumba
      if (c.salto) { c.vz = 1.7 * c.salto; c.salto = 0; c.enaire = 1; } const s = Math.hypot(c.vx, c.vy); if (c.enaire) { c.vz -= 6.5 * dt; c.z += c.vz * dt; if (c.z < c.r * .8) { c.z = c.r * .8; c.vz *= -.35; if (c.vz < .3) c.enaire = 0; } } c.x += c.vx * dt; c.y += c.vy * dt; c.a += (c.vx < 0 ? -1 : 1) * s / Math.max(.05, c.r * .85) * dt; const f = Math.exp(-(c.firme ? 1.7 : 1.1) * dt); c.vx *= f; c.vy *= f;
      if (s < .3 && !c.firme) { c.tum += dt; c.s = Math.min(2, c.tum * 7); c.z = c.r * (.8 - .62 * suave(c.tum / .28)); c.vx *= Math.exp(-8 * dt); c.vy *= Math.exp(-8 * dt); if (c.tum > .28 && !c.quieto) { c.quieto = 1; return 1; } } return 0;
    }
    if (c.lona) { if (c.quieto) { c.ap = Math.max(.5, c.ap - 3.4 * dt); return 0; } const v = Math.exp(-3.2 * dt); c.vz = Math.max(-.72, c.vz - 5 * dt); c.vx *= v; c.vy *= v; c.x += (c.vx + .12 * Math.sin(c.i * 2 + c.z * 16)) * dt; c.y += c.vy * dt; c.z += c.vz * dt; c.a += c.va * dt * .35; c.s += c.vs * dt; if (c.z < .025) { c.z = .025; c.s = Math.round(c.s / 4) * 4 + 2; c.quieto = 1; c.ap = 1; } return 0; } // la tela frena en el aire y acaba tendida
    if (c.m === FRUTA) { if (c.quieto) return 0; c.vz -= 7 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt; c.a += c.vx * dt / .025; if (c.z < c.r * .7) { c.z = c.r * .7; if (c.vz < -.5) { c.vz *= -.55; c.vx *= .82; c.vy *= .82; } else { c.vz = 0; const v = Math.exp(-1.6 * dt); c.vx *= v; c.vy *= v; } } return 0; }
    return cae(c, dt, c.m === CRISTAL ? 5 : 6.5);
  }
  function rompe(k, O, o) { // O: el pie del edificio en el mapa. o.golpe: dónde le dan, desde el pie; o.g: hacia dónde saltan las esquirlas. Sin golpe, se viene abajo solo
    const J = LAM[k], im = L[k], b = SITIO[k]; if (!im || !MODO[k]) return null; const E = mesa(O, b[0], b[1], { x: b[2], y: b[3] }); if (E === NADA) return null; o = o || {}; let gol = 0; E.frente = 1;
    const P = J.t.map((q, i) => ({ q, i, x: q[0], y: q[1], z: q[2], r: q[3], m: q[4], l: q[10], vx: 0, vy: 0, vz: 0, a: 0, va: 0, s: 0, vs: 0, e: 0 })).sort((a, b) => a.q[9] - b.q[9]), Z = { E, J, P, o, choque: 0 }, M = MODO[k](Z), RJ = im.raja && lienzo(im.raja.width, im.raja.height), rx = RJ && RJ.getContext('2d');
    let ya = -1; const grietas = q => { // las grietas corren desde el golpe; solo se repintan cuando avanzan
      const c = E.c, pu = J.pu, n = Math.round(q.k * 10), luz = .3 + .07 * n; if (n !== ya) {
        ya = n; const x = (J.g[0] + Z.G.x * pu) * 2, y = (J.g[1] + (Z.G.y * K - Z.G.z * H) * pu) * 2, r = 20 + 38 * n, g = rx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, '#000'); g.addColorStop(.75, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)');
        rx.globalCompositeOperation = 'source-over'; rx.clearRect(0, 0, RJ.width, RJ.height); [[im.luz, luz], [im.raja, 1], [im.blanca, luz * luz]].forEach(z => { rx.globalAlpha = z[1]; rx.drawImage(z[0], 0, 0); }); rx.globalAlpha = 1; rx.globalCompositeOperation = 'destination-in'; rx.fillStyle = g; rx.fillRect(0, 0, RJ.width, RJ.height);
      }
      c.globalAlpha = q.a; E.en(q.px, -q.zc * H, q.th); c.drawImage(RJ, -J.g[0] / pu - q.px, -J.g[1] / pu + q.zc * H, RJ.width / pu / 2, RJ.height / pu / 2);
    };
    E.mete({ v: 0,
      paso(dt) {
        const t = this.t; if (!M.paso(t, dt)) this.v = t; P.forEach(c => { if (c.e < 2 || c.fuera) return; const f = mueve(c, dt); if (!f) return;
          if (c.m === 1) { c.fuera = 1; E.chispas({ x: c.x, y: c.y, n: 6, s: 1.8, c: '#e3c8ff' }); E.luz({ x: c.x, y: c.y, r0: .05, r1: .2, v: .25, a: .7, c: '200,160,255' }); return; } // el cristal se hace añicos al tocar el suelo
          if (c.m === FRUTA || c.lona) return; E.polvo({ x: c.x, y: c.y + .02, vx: c.vx * .4, vz: .1, r0: .04, r1: .08 + c.r * 1.2, v: .6, a: .5, m: c.m ? 'polvo' : 'claro' }); if (f > 1.2 && ++gol < 6) T.snd(c.m === METAL && k !== 'torre' ? 'chatarra' : 'cascote'); });
      },
      pinta(E) {
        const c = E.c, t = this.t, V = P.filter(p => !p.fuera); c.fillStyle = '#091422'; c.globalAlpha = .36 * (Z.choque ? tope((Z.choque + 1.3 - t) / .4, 0, 1) : 1); E.en(0, 0); c.beginPath(); V.forEach(p => { if (k === 'torre' && p.m && p.e === 2) return; const x = p.x + SOL.x * p.z, y = p.y * K + SOL.y * p.z, r = p.r * (p.m === 2 ? .4 : p.e > 1 || k === 'torre' ? .85 : .55) * (p.e === 2 ? tope(1.1 - p.z, .3, 1) : 1) * (p.ap ? .5 : 1) * tenue(p) * (M.apaga || apaga)(p, t, Z); c.moveTo(x + r, y); c.ellipse(x, y, r, r * .8, 0, 0, PI2); }); c.fill();
        if (Z.choque || (Z.t0 && t > Z.t0)) V.sort((a, b) => a.y * K + a.z * .2 - b.y * K - b.z * .2); [im.filo, im.borde, im.base].forEach(m => V.forEach(p => { const a = tenue(p) * (M.apaga || apaga)(p, t, Z); if (a <= 0) return; c.globalAlpha = Math.min(1, a * 1.6); E.en(p.x, p.y * K - (p.z - (1 - a) * p.r) * H, p.ap ? 0 : p.a); if (p.ap) { c.scale(1, p.ap); c.rotate(p.a); } dibuja(E, J, m, p.q, p.s, (.35 + .65 * a) * (1 + tope(p.z - .5, 0, 1.2) * .3)); }));
        const q = RJ && M.raja(t); if (q && q.a > 0) grietas(q); const b = M.bola ? M.bola(t) : 0; if (b > 0) { const p = M.donde, r = .2 + .06 * b; c.globalCompositeOperation = 'lighter'; c.globalAlpha = b; E.en(p.x, p.y * K - p.z * H); c.drawImage(halo('190,130,255'), -r, -r, r * 2, r * 2); c.globalCompositeOperation = 'source-over'; }
      } }, 2);
    if (o.golpe) { const G = o.golpe, g = o.g || 0; E.luz({ x: G.x, y: G.y, z: G.z, r0: .1, r1: .62, v: .15, c: '255,240,200' }); E.luz({ x: G.x, y: G.y, z: G.z, r0: .12, r1: .42, v: .3, a: .8, c: '255,150,40' }); E.onda({ x: G.x, y: G.y, r0: .1, r1: 1.2, v: .35, a: .6 }); E.chispas({ x: G.x, y: G.y, z: G.z, n: 24, s: 3.6, c: '#ffd36a' }); E.cascotes(J.g ? k : 'torre', { x: G.x, y: G.y, z: G.z, n: 11, s: 1.5, g: g ? 2.5 : .65, h: 1.1 }); for (let i = 0; i < 7; i++) E.polvo({ x: G.x, y: G.y, z: G.z, vx: Math.cos(g) * az(.3, 1.6) + az(-.3, .3), vy: az(-.4, .2), vz: az(0, .8), r0: .07, r1: az(.2, .32), v: az(.5, .9), a: .6, m: i % 3 ? 'claro' : 'humo', capa: i % 2 ? 1 : 3 }); }
    T.snd('agrieta'); E.pinta(); return E;
  }
  return { rompe, sabe: k => !!MODO[k] };
}
