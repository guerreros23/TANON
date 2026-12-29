// El dragón: vuela, aterriza, echa fuego, pelea y descansa en su casilla. Sus dibujos salen del modelo articulado de art/dragon.py.
import { K, H, DRAG, ponVivo } from './map.js';
import { LAM } from './laminas.js';
import { L, lienzo, contornea, repasa, pide, az, tope, suave, mez, paso, PI2, RAD, SOL } from './taller.js';

const PD = 112; // puntos por unidad de modelo en sus láminas
const RUMBO = -50; // hacia dónde mira en tierra: 0 es a la derecha y -90, hacia quien mira
const TIERRA = { suelo: 1, fuego: 1 }; // láminas en las que está posado
const incl = g => Math.atan2(Math.sin(g * RAD) * K, Math.cos(g * RAD)); // inclinación en pantalla de una dirección del suelo
function vista(r) { // hay siete vistas y su espejo; lo que falta hasta el rumbo exacto se gira un poco
  r = ((r + 180) % 360 + 360) % 360 - 180; const flip = Math.abs(r) > 90, q = flip ? (r > 0 ? 180 - r : -180 - r) : r, v = tope(Math.round(q / 30) * 30, -90, 90) || 0; return { lam: 'v' + v, flip, giro: incl(q) - incl(v), de: Math.cos(q * RAD) };
}

export function hazDragon(K_) {
  const { X, T, mesa, NADA, pocas } = K_;
  function criatura() { // el cuerpo y su sombra, en dos lienzos pequeños que solo se repintan al cambiar de dibujo
    const u = X.unit(), R = 200, lado = 2 * R / PD * u, hace = (n, cls) => { const c = lienzo(n, n); c.className = 'fig ' + cls; c.style.width = c.style.height = lado + 'px'; c.style.marginLeft = c.style.marginTop = (-lado / 2) + 'px'; T.pon(c); return c; };
    const so = hace(200, 'som'), cu = hace(400, 'cue'), xs = so.getContext('2d'), xc = cu.getContext('2d'), D = L.dragon; let ant = '';
    const celda = (x, m, q, i, k) => x.drawImage(m, i % q[4] * q[0], Math.floor(i / q[4]) * q[1], q[0], q[1], -q[2] * k, -q[3] * k, q[0] * k, q[1] * k);
    return {
      ve(lam, i, flip, z) { // z: altura; cuanto más alto, más borrosa la sombra
        const t = TIERRA[lam], f = t ? 1 : tope(.62 - (z || 0) * .17, .2, .5), F = Math.round(f * 12) / 12, k = lam + i + (flip ? 'e' : '') + F; this.f = t ? 1 : F; if (k === ant) return; ant = k; const q = LAM[lam], o = lam === 'fuego' ? L.fuego : D[lam];
        xc.setTransform(1, 0, 0, 1, 0, 0); xc.clearRect(0, 0, 400, 400); xc.setTransform(flip ? -1 : 1, 0, 0, 1, R, R); contornea(o, i); celda(xc, o.c, q, i, 1);
        xs.setTransform(1, 0, 0, 1, 0, 0); xs.globalCompositeOperation = 'source-over'; xs.clearRect(0, 0, 200, 200); if (t) { xs.setTransform(1, 0, 0, 1, 100, 100); if (lam === 'suelo') celda(xs, D.sombra, LAM.sombra, i, 1); else celda(xs, L.fuego.sombra, LAM.sombra2, i, 1); } else { const n = 200 * F; xs.drawImage(cu, 100 - n / 2, 100 - n / 2, n, n); xs.globalCompositeOperation = 'source-in'; xs.fillStyle = '#091422'; xs.fillRect(0, 0, 200, 200); }
      },
      pon(p, z, esc, g) { // p: el suelo que tiene debajo
        const a = T.at(p), m = (x, y, g, s) => 'translate(' + x.toFixed(2) + 'px,' + y.toFixed(2) + 'px) rotate(' + (g || 0).toFixed(4) + 'rad) scale(' + s.toFixed(4) + ')'; cu.style.transform = m(a[0], a[1] - z * H * esc * u, g, esc); if (!z) { so.style.transform = m(a[0], a[1], 0, esc); so.style.opacity = .9; return; }
        so.style.transform = m(a[0] + z * SOL.x * DRAG.s * u, a[1] + z * SOL.y * DRAG.s * u, g, DRAG.s * (1 + z * .06) / this.f); so.style.opacity = tope(.52 - z * .11, .2, .5).toFixed(3);
      },
      entra() { so.style.visibility = 'hidden'; cu.style.opacity = 0; void cu.offsetWidth; cu.style.transition = 'opacity .13s'; cu.style.opacity = 1; setTimeout(() => { so.style.visibility = cu.style.transition = ''; X.dragon(false); }, 140); }, // al revés que vete(): sale del dibujo del mapa
      fuera() { T.quita(cu); T.quita(so); }, cu, so,
      vete() { [cu, so].forEach(e => { e.style.transition = 'opacity .16s'; e.style.opacity = 0; }); setTimeout(() => this.fuera(), 180); }, // se funde con el dibujo del mapa, que ya está debajo
    };
  }
  const SALTA = [[0, 0], [70, 1], [150, 2], [345, 3], [390, 4]], POSA = [[0, 5], [45, 6], [85, 7], [215, 8], [275, 9], [330, 10], [390, 11], [700, 12], [765, 13]];
  const SOPLA = [[0, 0], [75, 1], [160, 2], [330, 3], [385, 4], [570, 5], [750, 6], [930, 7], [1110, 8], [1200, 9]], CHORRO = [350, 750]; // coge aire, sopla de un lado a otro y descansa; de cuándo a cuándo echa fuego
  const DA = [[0, .16, .96], [120, -.02, .98], [300, .36, .95], [480, .7, .62], [640, .76, .32], [750, .7, .12]]; // por dónde barre el suelo el chorro, desde donde pisa el dragón: rodea la ficha del número
  const barre = t => { let i = 0; while (i < DA.length - 2 && t >= DA[i + 1][0]) i++; const a = DA[i], b = DA[i + 1], k = tope((t - a[0]) / (b[0] - a[0]), 0, 1); return [mez(a[1], b[1], k), mez(a[2], b[2], k)]; };
  const talla = z => DRAG.s * (1 + .24 * Math.max(0, z - .64)); // más grande cuanto más cerca de quien mira
  function viaje(A, B, r_) { // las cuentas de un vuelo: rumbo, tiempos y, con en(q), dónde está en cada momento (de 0 a 1)
    const gx = B.x - A.x, gy = (A.y - B.y) / K, d = Math.hypot(gx, gy) || .01, rv = Math.atan2(gy, gx) / RAD; let de = ((rv - RUMBO + 180) % 360 + 360) % 360 - 180; if (de > 150) de -= 360; // si hay que dar media vuelta, la da por delante, enseñando la cara
    const T1 = 170, T2 = 230, gi = Math.min(420, Math.abs(de) * 2.6), TV = Math.max(T1 + T2 + 2 * gi + 140, tope(800 + d * 150, 980, 1900) * (r_ || 1)), Z = tope(1.4 + d * .2, 1.65, 2.7), am = (de > 0 ? -1 : 1) * Math.min(.9, d * .11), nx = -gy / d, ny = gx / d;
    return { d, de, T1, T2, gi, TV, am, en(q) { const s = suave(q), c = am * Math.sin(Math.PI * s), su = Math.sin(Math.min(1, q / .4) * Math.PI / 2), ba = suave((q - .56) / ((TV - 150) / TV - .56)), fin = tope((q * TV - TV + 150) / 150, 0, 1); return { s, su, ba, x: A.x + gx * s + nx * c, y: A.y - (gy * s + ny * c) * K, z: .64 + (Z - .64) * su - (Z - .94) * ba - .42 * fin * fin }; } };
  }
  async function vuela(A, B, o) { // de un punto del mapa a otro. o.toca: lo que pasa al pisar; o.suelta: justo antes de quitarlo; o.sopla: abrasa la casilla al llegar; o.herido: huye malherido, dando tumbos
    const D = o.D || criatura(), mal = o.herido, ida = viaje(A, B, mal ? .66 : 1), { d, de, T1, T2, gi, TV, am } = ida;
    // En tierra: se encoge, coge impulso y salta
    const M = mesa(A, 4.4, 3.2, { y: .62, res: 130 }); D.ve('suelo', 0); D.pon(A, 0, DRAG.s); if (mal) await T.film(330, t => { const l = t < 70 ? 20 : t < 140 ? 19 : 0; if (l) D.ve('fuego', l); else D.ve('suelo', paso(SALTA, t + 20)); D.pon(A, 0, DRAG.s); }); else { T.snd('bufa'); await T.film(430, t => { D.ve('suelo', paso(SALTA, t)); const v = t > 150 && t < 345 ? Math.sin(t * .21) * .006 : 0; D.pon({ x: A.x + v, y: A.y }, 0, DRAG.s); }); }
    T.snd('despega'); T.shake(.7); M.corona({ n: 16, s: 2.4, g: .13, v: 1, r: .4, a: .7 }); M.corona({ n: 9, s: 1.6, g: .1, v: .9, r: .35, a: .6, m: 'tierra' }); M.onda({ r0: .3, r1: 1.7, v: .5, a: .4, c: '240,224,190' });
    // En el aire: gira hacia su rumbo, aletea, planea si el viaje es largo y frena
    const G = TV > 1370 && !mal ? Math.min(420, TV - 1250) : 0, Ta = TV - T1 - T2 - G, df = Math.max(1, Math.round(Ta * .0027 - .36)) + .36, kg = Math.round(.29 + df / 2) + .27, tg = (kg - .56) / df * Ta; // los aletazos justos para llegar a la frenada con las alas arriba; el planeo cae hacia la mitad
    const fase = q => (!G || q < tg ? .56 + df * q / Ta : q < tg + G ? kg + .07 * Math.sin((q - tg) / G * PI2) : .56 + df * (q - G) / Ta); let vez = 0, hum = 0; const cx = (A.x + B.x) / 2, cy = (A.y + B.y) / 2, S = mal ? mesa({ x: cx, y: cy }, Math.abs(A.x - B.x) + 2.4, Math.abs(A.y - B.y) + 4, { y: .65, res: 80 }) : null;
    await T.film(TV, t => {
      const q = t / TV, p = ida.en(q), { s, su, ba } = p, w = Math.min(suave((t - T1 * .6) / gi), 1 - suave((t - (TV - T2 - gi)) / gi)), r = RUMBO + (de + Math.atan2(am * Math.PI * Math.cos(Math.PI * s), d) / RAD) * w;
      let z = p.z, lam, i, flip = false, g = 0;
      if (t < T1) { lam = 'aire'; i = t < 50 ? 0 : t < 110 ? 1 : 2; } else if (t >= TV - T2) { const k = t - TV + T2; lam = 'aire'; i = 3 + (k < 50 ? 0 : k < 130 ? 1 : k < 180 ? 2 : 3); } else {
        const f = fase(t - T1), v = Math.floor(f - .1); if (v > vez) { vez = v; T.snd('ala'); if (z < 1.35) M.corona({ x: p.x - A.x, y: (p.y - A.y) / K, n: 7, s: 1.5, g: .1, v: .7, r: .4, a: .35 }); }
        const V = vista(r), sube = (su < 1 ? 1 - q / .4 : 0) - (ba > 0 && ba < 1 ? .55 : 0); lam = V.lam; flip = V.flip; i = Math.floor(f % 1 * 12) % 12; g = -(V.giro + sube * .24 * V.de) * (flip ? -1 : 1); z += .06 * Math.sin((f - .35) * PI2) * su;
      }
      if (mal && t >= T1 && t < TV - T2) { const w = Math.sin(Math.PI * tope((t - T1) / (TV - T1 - T2), 0, 1)); g += Math.sin(t * .0135) * .17 * w; p.x += Math.sin(t * .0105) * .1 * w; z -= (.12 + .1 * Math.sin(t * .019)) * w; } // malherido, va dando tumbos y soltando humo
      if (mal && t > hum) { hum = t + 38; S.polvo({ x: p.x - cx + az(-.08, .08), y: (p.y - cy) / K, z: z * .95, vx: az(-.1, .1), vz: az(-.1, .25), r0: .09, r1: az(.24, .4), v: az(.8, 1.3), a: .75, m: Math.random() < .5 ? 'hollin' : 'humo' }); if (Math.random() < .3) S.luz({ x: p.x - cx, y: (p.y - cy) / K, z, vy: az(.2, .6), vx: az(-.3, .3), r0: .03, r1: .008, v: .5, c: '255,140,50' }); }
      D.ve(lam, i, flip, z); D.pon(p, z, talla(z), g);
    });
    // Toca tierra con todo su peso, se aplasta, se levanta y ruge
    const N = mesa(B, 5, 3.6, { res: 160 }), F = mesa(B, 2.6, 1.6, { y: .7, res: 110, del: 1 }); if (o.toca) o.toca(); T.snd(mal ? 'thud' : 'aterriza'); T.shake(mal ? 1.3 : 2.1); N.corona({ n: 24, s: 3.1, g: .17, v: 1.3, r: .5, a: .8 }); N.corona({ n: 16, s: 2.2, g: .13, v: 1.1, r: .45, a: .75, m: 'tierra' }); N.corona({ n: 8, s: 1.3, g: .14, v: .9, r: .35, a: .5, m: 'claro' }); for (let i = 0; i < 6; i++) F.polvo({ x: az(-.45, .45), y: az(.1, .22), vx: az(-.9, .9), vy: az(.1, .4), vz: .05, r0: .05, r1: az(.14, .22), v: az(.4, .7), a: .55, m: i % 2 ? 'tierra' : 'polvo' }); N.onda({ r0: .3, r1: 2.3, v: .6, a: .7, c: '250,236,204' }); N.cascotes('torre', { n: 14, s: 2, h: 1.2 });
    const deja = () => { if (!D.cu.parentNode) return; desde = performance.now(); if (o.suelta) o.suelta(); D.vete(); };
    if (o.sopla && L.fuego) { await T.film(275, t => { D.ve('suelo', paso(POSA, t)); D.pon(B, 0, DRAG.s); }); await sopla(D, B); deja(); return; }
    if (mal) { T.wait(260).then(() => { if (!T.para()) T.snd('bufa'); }); await T.film(500, t => { D.ve('suelo', t < 440 ? paso(POSA, t) : 13); D.pon(B, 0, DRAG.s); }); return deja(); }
    let voz = 0; await T.film(830, t => { D.ve('suelo', paso(POSA, t)); D.pon(B, 0, DRAG.s); if (t > 300 && !voz) { voz = 1; ruge(N); } }); if (T.para()) deja(); else T.wait(650).then(deja); // se queda encima hasta que el polvo se posa
  }
  async function pasa(A, C, R) { // sale volando de donde está posado, cruza por encima de C y se pierde de vista. R: a cuánto queda el borde de lo que se ve
    let dx = C.x - A.x, dy = C.y - A.y, d = Math.hypot(dx, dy); if (d < .8) { dx = 1; dy = -.25; d = 1.03; } dx /= d; dy /= d; const cerca = d < R + .6, a = cerca ? A : { x: C.x - dx * (R + 1.6), y: C.y - dy * (R + 1.6) }, b = { x: C.x + dx * (R + 2.4), y: C.y + dy * (R + 2.4) - .6 }, D = criatura(), q1 = { x: 2 * C.x - (a.x + b.x) / 2, y: 2 * C.y - (a.y + b.y) / 2 + .5 }, TV = tope(700 + 170 * Math.hypot(b.x - a.x, b.y - a.y), 1500, 2100); let vez = 0, voz = 0; // una curva que pasa por delante de C
    if (cerca) { X.dragon(false); D.ve('suelo', 0); D.pon(A, 0, DRAG.s); T.snd('bufa'); await T.film(380, t => { D.ve('suelo', paso(SALTA, t)); D.pon(A, 0, DRAG.s); }); T.snd('despega'); T.shake(.7); mesa(A, 4.4, 3.2, { y: .62, res: 130 }).corona({ n: 16, s: 2.4, g: .13, v: 1, r: .4, a: .7 }); }
    await T.film(TV, t => { const q = t / TV, p = 1 - q, x = p * p * a.x + 2 * p * q * q1.x + q * q * b.x, y = p * p * a.y + 2 * p * q * q1.y + q * q * b.y, vx = p * (q1.x - a.x) + q * (b.x - q1.x), vy = p * (q1.y - a.y) + q * (b.y - q1.y), V = vista(Math.atan2(-vy / K, vx) / RAD), f = .56 + t * .0025, n = Math.floor(f - .1), z = (cerca ? mez(.64, 2.1, Math.sin(Math.min(1, q / .4) * Math.PI / 2)) : 2) + .07 * Math.sin((f - .35) * PI2);
      if (n > vez) { vez = n; T.snd('ala'); } if (q > .36 && !voz) { voz = 1; T.snd('dragon'); T.shake(1.1); } if (cerca && t < 170) D.ve('aire', t < 50 ? 0 : t < 110 ? 1 : 2, false, z); else D.ve(V.lam, Math.floor(f % 1 * 12) % 12, V.flip, z); D.pon({ x, y }, z, talla(z), -V.giro * (V.flip ? -1 : 1)); });
    D.fuera();
  }
  const boca = (n, i) => { const q = LAM.bocas[n][i], s = DRAG.s, z = q[2] * s; return { x: q[0] * s, y: (q[1] * s + z * H) / K, z, dx: q[3], dys: q[4], dz: q[5] }; }; // dónde le queda la boca en un dibujo, desde donde pisa
  const posa = D => { desde = performance.now(); X.dragon(true); D.vete(); }; // vuelve a ser el dibujo del mapa
  function ruge(N, i, d) { const b = boca('dl', i || 6); if (d) { b.x += d.x; b.y += d.y; } T.snd('dragon'); T.shake(.8); for (let i = 0; i < 4; i++) N.mete(rugido(b.x, b.y * K - b.z * H, i * .085), 4); for (let i = 0; i < 5; i++) N.polvo({ x: b.x, y: b.y, z: b.z, vx: az(.4, .9), vy: az(.2, .7), vz: az(.1, .5), r0: .03, r1: .17, v: .9, a: .5, m: 'humo', en: .3 + i * .05, f: 1.6 }); }
  async function sopla(D, B, o) { // coge aire, abre la boca y barre la casilla con un chorro
    o = o || {}; const N = mesa(B, 4.4, 3.4, { x: .42, y: .42, res: 170, del: 1 }), [C0, CD] = CHORRO; let v = 0;
    const apunta = t => { const q = boca('ds', tope(paso(SOPLA, C0 + t * 1000), 3, 7)), d = (o.da || barre)(t * 1000); return { x: q.x, y: q.y, z: q.z, tx: d[0], ty: d[1] }; }; // la boca es la del dibujo que se ve; el suelo lo barre sin saltos
    await T.film(o.ms || 1290, t => { const tb = t > 160 && t < 330 ? Math.sin(t * .3) * .005 : t > C0 && t < C0 + CD ? Math.sin(t * .24) * .006 : 0; D.ve('fuego', paso(SOPLA, t)); D.pon({ x: B.x + tb, y: B.y }, 0, DRAG.s);
      if (!v) { v = 1; T.snd('aspira'); for (let i = 0; i < 12 * pocas(); i++) { const b = boca('ds', 2), g = az(-.9, 1.4), r = az(.4, .75); N.luz({ x: b.x + Math.cos(g) * r, y: 0, z: b.z - Math.sin(g) * r / H, vx: -Math.cos(g) * r / .3, vy: -Math.sin(g) * r / .3, r0: .035, r1: .012, v: .3, a: .9, c: '255,170,70', en: az(0, .16) }); } }
      if (v < 2 && t >= C0) { v = 2; T.snd('aliento'); T.shake(1.1); K_.fuego.chorro(N, CD, apunta); if (o.quema !== 0) prende(B, N, o.da); }
    });
  }
  function prende(B, N, da) { // la casilla queda chamuscada un momento, con algunas llamas
    const y0 = -DRAG.y, P = [0, 90, 200, 300, 390, 480, 570, 660, 750].map(t => { const d = (da || barre)(t); return [d[0], d[1], .3, t / 1000 + .2]; }); // x, y, radio y cuándo le llega el fuego
    K_.fuego.quema({ x: B.x, y: B.y + y0 * K }, P.map(q => [q[0], (q[1] - y0) * K, q[2]]), { en: .15, v: 3.6 }); K_.fuego.arde(N, P.concat(P).map((q, i) => [q[0] + az(-.1, .1), q[1] + az(-.1, .1), q[3] + (i < P.length ? 0 : .12)]), { s: .4, v: 1.15, r: .13, n: pocas() < 1 ? .5 : 1 });
  }
  const rugido = (x, y, en) => ({ en, v: .42, pinta(E, k) { const c = E.c, r = .1 + .75 * k; c.globalAlpha = .5 * (1 - k); c.strokeStyle = '#fff3d6'; c.lineWidth = .03 * (1 - k * .5); c.lineCap = 'round'; E.en(x, y); c.beginPath(); c.ellipse(0, 0, r, r * .86, 0, -.55, 1.05); c.stroke(); } });
  // Posado en el mapa: respira, mueve la cola y de vez en cuando echa humo por la nariz. Los dibujos van dentro de su pieza, así que lo que tiene delante lo sigue tapando
  const VUELTA = 3400; let desde = 0, vive = 0;
  async function descansa() {
    if (vive || X.calm || X.lite()) return; vive = 1; await pide('reposo'); if (!L.reposo || !L.fuego) { vive = 0; return; } await repasa(L.reposo); const q = LAM.reposo, s = LAM.sombra2, k = DRAG.s / PD, n = v => v.toFixed(4), $ = i => document.getElementById(i);
    const url = c => new Promise(ok => c.toBlob(b => { const u = URL.createObjectURL(b), m = new Image(); m.onload = m.onerror = () => ok(u); m.src = u; })), so = lienzo(s[0], s[1]), z = s[5] - 1; so.getContext('2d').drawImage(L.fuego.sombra, z % s[4] * s[0], Math.floor(z / s[4]) * s[1], s[0], s[1], 0, 0, s[0], s[1]); const us = await url(so), uc = await url(L.reposo.c); delete L.reposo;
    const caja = (i, o) => '<svg x="' + n(-q[2] * k) + '" y="' + n(-q[3] * k) + '" width="' + n(q[0] * k) + '" height="' + n(q[1] * k) + '" viewBox="0 0 ' + q[0] + ' ' + q[1] + '"><image id="viv' + i + '" opacity="' + o + '" href="' + uc + '" width="' + q[0] * q[4] + '" height="' + q[1] * Math.ceil(q[5] / q[4]) + '"/></svg>'; // una ventana por la que solo se ve un dibujo de la lámina
    ponVivo('<image opacity=".9" href="' + us + '" x="' + n(-2 * s[2] * k) + '" y="' + n(-2 * s[3] * k) + '" width="' + n(2 * s[0] * k) + '" height="' + n(2 * s[1] * k) + '"/>' + caja(0, 1) + caja(1, 0));
    const pon = (e, i) => { i %= q[5]; e.setAttribute('x', -(i % q[4]) * q[0]); e.setAttribute('y', -Math.floor(i / q[4]) * q[1]); }; let ant = -1, ult = null, toca = 0;
    const late = () => { // catorce veces por segundo: el dibujo siguiente aparece encima y luego se va el de debajo, así no hay saltos ni se transparenta
      setTimeout(late, 72); if (document.hidden || X.lite()) return; const a = $('viv0'), b = $('viv1'), h = performance.now(); if (!a || $('pcs').classList.contains('nodr')) return;
      const t = (h - desde) / VUELTA % 1 * q[5], i = Math.floor(t), f = t - i; if (i !== ant || a !== ult) { ant = i; ult = a; pon(a, i); pon(b, i + 1); } b.setAttribute('opacity', Math.min(1, 2 * f).toFixed(2)); a.setAttribute('opacity', Math.min(1, 2 - 2 * f).toFixed(2));
      if (h > toca) { if (toca) resopla(i); toca = h + az(6500, 12000); }
    }; late();
  }
  function resopla(i) { // dos bocanadas de humo por la nariz
    const p = T.posado(); if (!p) return; const b = boca('dr', i), E = mesa({ x: p.x, y: p.y + DRAG.y * K }, 2.2, 2.2, { x: .26, y: .72, res: 120 }); for (let j = 0; j < 16; j++) { const en = Math.floor(j / 8) * .55 + az(0, .18); E.polvo({ x: b.x, y: b.y, z: b.z, vx: b.dx * az(.5, 1.25), vy: az(.05, .45), vz: az(.05, .55), r0: .045, r1: az(.17, .29), v: az(1, 1.9), a: .85, f: 1.6, m: j % 2 ? 'claro' : 'humo', en }); if (j % 8 === 0) E.luz({ x: b.x, y: b.y, z: b.z, r0: .05, r1: .16, v: .4, a: .9, c: '255,140,50', en }); }
  }
  return { descansa, criatura, pasa, viaje, vuela, sopla, ruge, posa, talla, boca, CHORRO };
}
