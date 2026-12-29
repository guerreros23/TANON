// Soldados y orcos: corren, atacan, reciben, caen y celebran. Cada uno es una ficha de la mesa, que los pinta del más lejano al más cercano.
import { K, H } from './map.js';
import { LAM } from './laminas.js';
import { L, az, tope, suave, mez, PI2, SOL } from './taller.js';

const PU = 159; // puntos por casilla en sus láminas
const POSES = { // [dibujos, lo que dura una vuelta, si se repite]. Las que acaban en E son de espaldas, para quien se aleja
  sold: { quieto: [[0], 1, 1], anda: [[1, 2, 3, 4, 5, 6, 7, 8], .46, 1], andaE: [[24, 25, 26, 27, 28, 29, 30, 31], .46, 1], guardia: [[9], 1, 1], guardiaE: [[32], 1, 1], ataca: [[10, 11, 12, 13], .36], atacaE: [[33, 34, 34, 35], .36], tajo: [[14, 14, 15, 15], .4], recibe: [[16, 17, 17], .3], cae: [[18, 19, 20, 21], .44], viva: [[22, 23], .36, 1] },
  orco: { anda: [[0, 1, 2, 3, 4, 5, 6, 7], .5, 1], ataca: [[8, 9, 10], .34], cae: [[11, 12, 13], .42] },
};
const sale = q => 1 - (1 - q) * (1 - q), llega = q => (q < .8 ? q * 1.111 : 1 - (1 - q) * (1 - q) * 2.78); // arranca de golpe; frena solo al final

export function hazTropa(K_) {
  const { T, pocas } = K_;
  const centro = f => (f.p === 'cae' ? mez(.15, .35, Math.min(1, 2 * f.pt / (f.vuelta || .44))) * f.tam * (f.flip ? 1 : -1) : 0); // al caer, el cuerpo se queda a un lado del pie
  function figura(E, tipo, lam, x, y, o) {
    const P = POSES[tipo], f = Object.assign({ x, y, z: 0, vx: 0, vy: 0, flip: 0, atras: 0, tam: 1, p: 'anda', pt: 0, vuelta: 0, vivo: 1, brilla: 0, negro: 0, g: 0, huella: 0 }, o); // nube: levanta más polvo
    f.haz = (p, v, sig) => { f.p = p; f.pt = 0; f.vuelta = v || 0; f.sig = sig; return f; }; // v: lo que dura, si no es lo suyo; sig: lo que hace después
    f.mira = (dx, dy) => { const n = Math.hypot(dx, dy); if (n < .001) return f; if (Math.abs(dx) > n * .16) f.flip = dx < 0 ? 1 : 0; f.atras = dy < -n * .42 ? 1 : 0; return f; };
    f.va = (x1, y1, v, o) => { const x0 = f.x, y0 = f.y; f.m = Object.assign({ v: Math.max(.05, v), t: 0, e: llega }, o); if (!f.m.en) f.m.en = q => [mez(x0, x1, q), mez(y0, y1, q)]; if (!f.m.fijo) { f.haz(f.m.p || 'anda', tope(.62 * f.m.v / Math.max(.05, Math.hypot(x1 - x0, y1 - y0)), .24, .6)); f.mira(x1 - x0, y1 - y0); } return f; }; // o.en: por dónde va, si no es en línea recta; o.h: da un salto; o.fijo: sin cambiar de postura; o.fin: al llegar
    f.empuja = (dx, dy) => { f.vx += dx * 9; f.vy += dy * 9; return f; }; // lo que se mueve de un golpe, con frenada
    f.recibe = (dx, dy) => { f.brilla = .09; f.empuja(dx, dy); return f.haz('recibe'); };
    f.cae = (dx, dy, o) => { // sale despedido, da en el suelo y al rato se desvanece. o.gira: dando vueltas por el aire
      o = o || {}; f.vivo = 0; f.brilla = .1; f.vx = f.vy = 0; f.atras = 0; if (Math.abs(dx) > .03) f.flip = dx > 0 ? 1 : 0; const v = o.v || .46; f.va(f.x + dx, f.y + dy, v, { fijo: 1, h: o.h === undefined ? .24 : o.h, e: sale, fin: () => { f.vg = f.g = 0; E.corona({ x: f.x, y: f.y, n: 6, s: .8, g: .07, v: .6, r: .1, a: .5 }); T.snd('cuerpo'); f.vete(.4, o.queda === undefined ? .75 : o.queda); } }); f.vg = o.gira || 0; return f.haz('cae', v * .95);
    };
    f.vete = (s, en) => { f.v = f.t + (en || 0) + (s || .25); f.fuera = s || .25; return f; };
    f.paso = dt => {
      f.pt += dt; if (f.vg) f.g += f.vg * dt; if (f.brilla > 0) f.brilla -= dt / Math.max(.1, E.lento); // el destello dura lo mismo a cámara lenta
      const q = P[f.p], d = f.vuelta || q[1]; if (!q[2] && f.pt >= d && f.p !== 'cae') f.haz(f.sig || (P.guardia ? 'guardia' : 'anda'));
      if (f.m) { const m = f.m, a = f.x, b = f.y; m.t += dt; const k = Math.min(1, m.t / m.v), p = m.en(m.e(k)); f.x = p[0]; f.y = p[1]; if (m.h) f.z = Math.sin(Math.PI * k) * m.h; if (m.gira) f.mira(f.x - a, f.y - b);
        if (!m.h && f.p === 'anda' && (f.huella -= dt) < 0) { f.huella = .11 / pocas(); const n = f.nube || 1; E.polvo({ x: f.x, y: f.y - .01, vx: (a - f.x) / dt * .12, vy: (b - f.y) / dt * .12, vz: .12 * n, r0: .03 * n, r1: az(.08, .13) * n, v: az(.35, .55) * (n > 1 ? 1.7 : 1), a: .42, m: n > 1 ? 'claro' : 0, capa: 1 }); }
        if (k >= 1) { f.m = null; f.z = 0; if (f.p === 'anda' && P.guardia) f.haz('guardia'); if (m.fin) m.fin(); } }
      if (f.vx || f.vy) { f.x += f.vx * dt; f.y += f.vy * dt; const k = Math.exp(-9 * dt); f.vx *= k; f.vy *= k; if (Math.abs(f.vx) + Math.abs(f.vy) < .02) f.vx = f.vy = 0; }
    };
    f.pinta = E => { // la mesa que lo pinta puede ser otra: la de detrás del dragón
      const n = f.atras && P[f.p + 'E'] ? f.p + 'E' : f.p, q = P[n], l = q[0], u = Math.floor(f.pt / (f.vuelta || q[1]) * l.length), i = l[q[2] ? u % l.length : Math.min(l.length - 1, u)], a = Math.min(1, f.t / .13) * (f.fuera ? tope((f.v - f.t) / f.fuera, 0, 1) : 1), c = E.c, ba = f.p === 'viva' ? .07 * Math.abs(Math.sin(f.pt * 9)) : 0, z = f.z + ba; if (a <= 0) return;
      c.globalAlpha = .3 * a; c.fillStyle = '#0a1420'; E.en(f.x + .04 + SOL.x * z * .6, f.y * K - .02 + SOL.y * z * .6); c.beginPath(); c.ellipse(0, 0, .15 * f.tam, .085 * f.tam, 0, 0, PI2); c.fill();
      c.globalAlpha = a; const b = .2 * f.tam, m = f.g ? centro(f) : 0, s = Math.sin(f.g), o = Math.cos(f.g); E.dibujo(lam, i, f.x + m * (1 - o) - b * s, f.y * K - z * H - b * (1 - o) - m * s, f.tam / PU, f.flip, f.g, f.brilla > 0 ? 'rgba(255,250,235,.78)' : f.negro > 0 ? 'rgba(24,12,8,' + (f.negro * .8).toFixed(2) + ')' : '');
    };
    E.mete(f, 2); return f;
  }
  const soldado = (E, c, x, y, o) => figura(E, 'sold', L['tropa' + c], x, y, o), orco = (E, x, y, o) => figura(E, 'orco', L.orco, x, y, o);
  const prende = (E, f, v) => { const q = { get x() { return f.x + centro(f); }, get y() { return f.y; }, get z() { return f.z; } }; for (let i = 0; i < Math.ceil(3 * pocas()); i++) E.llama({ sigue: q, x: az(-.08, .08), y: .01, z: az(.02, .2), s: az(.24, .36), v: v * az(.8, 1.1), en: i * .05 }); }; // arde: las llamas van con él
  return { soldado, orco, prende, sale, llega };
}
