// El botín de una aldea vencida: conquistarla (cae la bandera vieja y sube la nueva), saquearla (los sacos saltan por la puerta) o arrasar su edificio especial.
import { K, H, SPOT } from './map.js';
import { L, az, tope, suave, mez, PI2 } from './taller.js';
import { cae, caja } from './mesa.js';

export function hazBotin(K_) {
  const { T, mesa } = K_, { soldado } = K_.tropa, { rodea, estropea } = K_.pelea, TE = { x: -.1, y: -.44 }, S = 1.25; // TE: lo alto del tejado, desde la esquina; S: el tamaño de la bandera
  function bandera(E, c, en) { // clavada en el tejado: sube, ondea, se tambalea y cae rodando. Gira por la mitad del asta
    const o = L['tropa' + c], R = .3 * S, i0 = Math.floor(az(0, 8)), A = { en, y: .165, X: TE.x, Y: TE.y - R, g: 0, k: 0, b: 0, a: 1, suelo: 0,
      paso(dt) { this.b = Math.max(0, this.b - dt * 2.6); const f = this.f; if (this.z) { this.k = suave((this.z - this.t) / .3); if (this.t >= this.z) this.v = this.t; return; } if (!f) { const q = Math.min(1, this.t / .36) - 1; this.k = 1 + 2.7 * q * q * q + 1.7 * q * q; return; }
        f.t += dt; const u = f.t; if (u < f.v) { const k = u / f.v; this.X = mez(TE.x, f.x, k); this.Y = f.y0 + f.vy * u + f.g * u * u / 2; this.g = mez(f.g0, 1.72, k * k * (2 - k)); this.y = k > .45 ? f.y / K : .165; this.suelo = suave((k - .3) / .5); return; }
        if (!f.ya) { f.ya = 1; if (f.fin) f.fin(); } const w = Math.min(1, (u - f.v) / .26), z = Math.sin(Math.PI * w); this.X = f.x + .05 * w; this.Y = f.y - .09 * z; this.g = 1.72 - .26 * z; this.a = 1 - suave((u - f.v - 1) / .5); if (u > f.v + 1.5) this.v = this.t; },
      pinta(E) { const g = this.g + this.b * .34 * Math.sin(this.t * 26), s = Math.sin(g), co = Math.cos(g); if (this.suelo > 0) { E.c.globalAlpha = .26 * this.suelo * this.a; E.c.fillStyle = '#0a1420'; E.en(this.X + .03, this.f.y + .05); E.c.beginPath(); E.c.ellipse(0, 0, .33 * S, .07 * S, 0, 0, PI2); E.c.fill(); } E.c.globalAlpha = this.a; E.dibujo(o, 36 + (i0 + Math.floor(this.t * 15)) % 8, this.X - s * R * this.k, this.Y + R * (1 - this.k) + co * R * this.k, S * this.k / 159, 0, g); },
      tiembla() { this.b = 1; }, baja(s) { this.z = this.t + s; }, cae(x, y, v, fin) { this.f = { t: 0, x, y, v, fin, y0: this.Y, vy: -1.5, g0: this.g + .2, g: 2 * (y - this.Y + 1.5 * v) / v / v }; } }; // cae: hasta el punto x, y del mapa en v segundos
    return E.mete(A, 2);
  }
  const saco = (E, x, y, en) => { const m = L['=i_saco'], s = { r: .12, x: az(-.04, .04), y: .42, z: .12, vx: (x) / .52, vy: (y - .42) / .52, vz: 2.1, a: 0, va: 0, s: 0, vs: 0, en, paso(dt) { const f = cae(this, dt, 8); if (f > 1 && !this.ya) { this.ya = 1; T.snd('coin'); E.chispas({ x: this.x, y: this.y, z: .1, n: 9, s: 2, c: '#ffd257' }); E.corona({ x: this.x, y: this.y, n: 6, s: .8, g: .06, v: .5, r: .08, a: .5 }); } if (this.ya) { this.vx *= .9; this.vy *= .9; } }, pinta(E) { const c = E.c, z = this.z - .06; c.globalAlpha = .28; c.fillStyle = '#0a1420'; E.en(this.x + .05, this.y * K); c.beginPath(); c.ellipse(0, 0, .13, .07, 0, 0, PI2); c.fill(); c.globalAlpha = Math.min(1, this.t / .06); E.en(this.x, this.y * K - z * H, .12 * Math.sin(this.t * 14) * Math.exp(-4 * this.t)); c.drawImage(m, -.2, -.36, .4, .4); } }; return E.mete(s, 2); };

  async function botin(o) { // o: k (conquistar, saquear o arrasar), de, a (de dónde vienen y la aldea), n (cuántos llegan), c, d (colores de quien ataca y del vencido), nv (aldea o fortaleza), sacos (cuántos se lleva), hecho() (cambia el mapa), rompe() (parte el edificio), lleva(puntos) (los sacos se van con quien ataca), listo (cuando están los dibujos que faltaban)
    const B = o.a, dx = o.de.x - B.x, dy = (o.de.y - B.y) / K, lejos = Math.hypot(dx, dy) || 1, r = Math.min(lejos, 1.9), x0 = dx / lejos * r, y0 = dy / lejos * r, Q = caja(Math.min(x0, -1.4) - .4, Math.min(y0 * K, -1.1) - .4, Math.max(x0, 1.4) + .4, Math.max(y0 * K, 1) + .4), M = mesa(B, Q[0], Q[1], Object.assign({ tapan: 1 }, Q[2]));
    const pega = o.k === 'arrasar', D = pega ? { x: SPOT.e.x, y: SPOT.e.y / K } : { x: 0, y: .32 }, P = { conquistar: [[.1, .66], [.46, .74], [-.3, .72]], saquear: [[-.22, .64], [.3, .66], [.02, .92]], arrasar: [[-.86, .56], [.16, .74], [-.34, .98]] }[o.k], n = tope(o.n, 1, 3), v = tope(.36 + r * .24, .55, .8), T0 = .1 + v + (n - 1) * .05;
    const l = Array.from({ length: n }, (_, i) => { const p = P[i], x = x0 + az(-.16, .16), y = y0 + az(-.12, .12), f = soldado(M, o.c, x, y, { en: .1 + i * .05 }); return f.va(p[0], p[1], v, { en: rodea(x, y, p[0], p[1], .72), gira: 1, fin: () => f.mira(D.x - f.x, D.y - f.y) }); });
    const golpe = s => { l.forEach((f, i) => M.luego(i * .03, () => { f.mira(D.x - f.x, D.y - f.y); f.haz('ataca'); f.empuja((D.x - f.x) * .09, (D.y - f.y) * .09); })); M.luego(.14, () => { T.snd(pega ? 'choque' : 'thud'); T.shake(.6 * s); M.chispas({ x: D.x, y: D.y + .06, z: .2, n: 12, s: 2.4 }); M.corona({ x: D.x, y: D.y + .06, n: 9, s: 1.3, g: .09, v: .7, r: .12, a: .65 }); }); };
    const vuelven = (x, y, s) => l.forEach((f, i) => M.luego(i * .05, () => f.va(x + az(-.06, .06), y + az(-.05, .05), s, { en: rodea(f.x, f.y, x, y, .72), gira: 1, fin: () => f.vete(.12) }))), hurra = () => l.forEach((f, i) => M.luego(i * .07, () => f.haz('viva')));
    const vieja = o.k === 'conquistar' ? bandera(M, o.d, .02) : null; T.snd('marcha'); await T.wait(T0 * 1000); golpe(1);
    if (o.k === 'conquistar') { // dos golpes a la puerta y la bandera se viene abajo; al dar en el suelo, la aldea ya es de otro
      M.luego(.14, () => vieja.tiembla()); await Promise.all([T.wait(330), o.listo]); golpe(1.2); await T.wait(140); vieja.tiembla(); T.snd('cruje'); vieja.cae(.84, .56, .56); await T.wait(560);
      T.snd('cuerpo'); T.snd('impacto'); T.shake(1); M.corona({ x: .84, y: .62 / K, n: 10, s: 1.2, g: .09, v: .7, r: .1, a: .7 }); M.corona({ y: .3, n: 24, s: 1.9, g: .15, v: .9, r: .45, a: .8, m: 'claro' }); M.luz({ y: .1, z: .2, r0: .3, r1: 1.35, v: .5 }); M.onda({ y: .3, r0: .3, r1: 1.5, v: .5, a: .7 }); o.hecho(); if (o.rompe) o.rompe();
      await T.wait(150); const nueva = bandera(M, o.c, 0); T.snd('gong'); hurra(); M.chispas({ x: TE.x, y: 0, z: -TE.y / H, n: 16, s: 2.6, c: '#ffd257' }); return { entran: () => { vuelven(SPOT.s.x, SPOT.s.y / K + .02, .3); nueva.baja(1.3); } };
    }
    await Promise.all([T.wait(330), o.listo]); golpe(1.3); await T.wait(140);
    if (pega) { o.rompe(); o.hecho(); l.forEach((f, i) => { const a = Math.atan2(f.y - D.y, f.x - D.x); f.empuja(Math.cos(a) * .16, Math.sin(a) * .12); f.haz('guardia'); }); await T.wait(900); hurra(); await T.wait(750); vuelven(x0, y0, v); return {}; } // los trozos tapan el edificio justo cuando desaparece del mapa
    estropea(M, o.nv, o.d, 0, 2.3, 2); T.snd('desplome'); const s = [[-.36, .86], [.34, .92]].slice(0, o.sacos).map((p, i) => saco(M, p[0], p[1], i * .12)); await T.wait(620 + 120 * s.length); const van = s.map(b => { b.v = b.t; return { x: b.x, y: b.y * K - .12 }; }); vuelven(x0, y0, v); await o.lleva(van); return {};
  }
  return { botin };
}
