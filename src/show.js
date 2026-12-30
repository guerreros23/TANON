// El espectáculo: cámara, soldados que marchan, dragón que vuela, edificios que caen y recursos que viajan a cada jugador.
import { G, ally, RES, TERR, EVENTS, EDIF, GUN_HIT, GUN_WALL } from './engine.js';
import { art, pic, icon, die, vpos, hpos, world, mapBox, bultos, camino, preload, amarre, ruta, cofre, SPOT, PIE, DRAG, K, H } from './map.js';
import { makeAnima } from './anima.js';
import { play as snd, buzz } from './fx.js';
import { shotLine } from './rules.js';
const $ = id => document.getElementById(id);
const rnd = (a, b) => a + Math.random() * (b - a);

export function makeShow(X) { // X: unit, speed, cam, anchor, name, col, pop, card, glow
  let skip = false, corre = false; const pend = new Set(), live = new Set();
  const S = () => X.speed();
  // En una tele lenta cada paso acaba un poco tarde. El que viene justo detrás empieza donde este tenía que haber acabado, y así la escena dura lo mismo en todas
  let fue = 0, tocaba = 0; const desde = () => { const n = performance.now(); return n - fue < 50 ? Math.max(tocaba, n - 200) : n; }, acaba = t => { fue = performance.now(); tocaba = Math.min(t, fue); };
  const wait = ms => (skip ? Promise.resolve() : new Promise(r => { const t = desde() + ms * S(), o = { r: () => { clearTimeout(o.t); pend.delete(o); r(); } }; o.t = setTimeout(() => { acaba(t); o.r(); }, Math.max(0, t - performance.now())); pend.add(o); }));
  const anim = (el, kf, ms, o) => new Promise(r => {
    o = o || {}; if (skip || !el.animate) return r(); const t = desde() + ((o.delay || 0) + ms * (o.n || 1)) * S(); let a; try { a = el.animate(kf, { duration: Math.max(1, ms * S()), delay: (o.delay || 0) * S(), easing: o.ease || 'ease-in-out', iterations: o.n || 1, fill: o.keep === false ? 'none' : 'both', composite: 'replace' }); } catch (e) { return r(); }
    const p = { r: () => { pend.delete(p); try { a.finish(); } catch (e) {} r(); } }; a.onfinish = () => { pend.delete(p); acaba(t); r(); }; pend.add(p);
  });
  const film = (ms, fn) => new Promise(r => { // llama a fn(ms pasados) en cada cuadro; si contesta { s: ms que le han sobrado }, se acaba antes
    if (skip) { fn(ms); return r(); } const k = S(), t0 = desde(); let id = 0; const o = { r: () => { cancelAnimationFrame(id); clearTimeout(o.t); pend.delete(o); r(); } }, paso = now => { const t = Math.max(0, Math.min(ms, (now - t0) / k)), z = fn(t); if (z || t >= ms) { acaba(z ? now - z.s * k : t0 + ms * k); o.r(); } else id = requestAnimationFrame(paso); };
    pend.add(o); id = requestAnimationFrame(paso); o.t = setTimeout(o.r, ms * k + 1500); // por si la pestaña está dormida y no hay cuadros
  });
  const all = l => Promise.all(l);
  const drop = el => { live.delete(el); if (el && el.remove) el.remove(); };
  const mk = (cls, html, parent) => { const d = document.createElement('div'); d.className = cls; d.innerHTML = html || ''; parent.appendChild(d); live.add(d); return d; };

  /* ---- coordenadas ---- */
  let V = null; const W = () => world(V), at = p => [(p.x + W()[0] / 2) * X.unit(), (p.y + W()[1] / 2) * X.unit()];
  const box = e => (e ? e.getBoundingClientRect() : { left: 0, top: 0, width: 1, height: 1 }); // si se sale a mitad de una escena, ya no hay mapa
  const scr = p => { const r = box($('world')), w = W(); return { x: r.left + (p.x + w[0] / 2) / w[0] * r.width, y: r.top + (p.y + w[1] / 2) / w[1] * r.height, u: r.width / w[0] }; };
  const mid = el => { const r = box(el); return { x: r.left + r.width / 2, y: r.top + r.height / 2, h: r.height }; };
  const mapMid = k => { const r = box($('map')); return { x: r.left + r.width / 2, y: r.top + r.height * (k || .5) }; };

  /* ---- figuras sobre el mapa ---- */
  function actor(img, p, w, o) {
    o = o || {}; const u = X.unit(), d = mk('actor ' + (o.cls || ''), '<i></i><img src="' + art(img) + '" alt="">', $('actors')), im = d.lastChild; let pos = p; const base = o.base === undefined ? .86 : o.base;
    d.style.width = d.style.height = (w * u) + 'px'; d.style.marginLeft = (-w * u / 2) + 'px'; d.style.marginTop = (-w * u * base) + 'px'; if (o.flip) im.style.transform = 'scaleX(-1)';
    const T = q => { const a = at(q); return 'translate(' + a[0].toFixed(1) + 'px,' + a[1].toFixed(1) + 'px)'; }; d.style.transform = T(p); const fl = o.flip ? ' scaleX(-1)' : '';
    return {
      el: d, im, get p() { return pos; },
      async to(q, ms, k) { k = k || {}; const A = T(pos), B = T(q), jobs = [anim(d, [{ transform: A }, { transform: B }], ms, { ease: k.ease || 'linear', delay: k.delay })]; pos = q; const st = Math.max(1, Math.round(ms / 270));
        if (k.hop !== false) jobs.push(anim(im, [{ transform: 'translateY(0) rotate(-5deg)' + fl }, { transform: 'translateY(-13%) rotate(0deg)' + fl }, { transform: 'translateY(0) rotate(5deg)' + fl }, { transform: 'translateY(-13%) rotate(0deg)' + fl }, { transform: 'translateY(0) rotate(-5deg)' + fl }], ms / st, { n: st, ease: 'ease-out', delay: k.delay, keep: false }));
        await all(jobs); d.style.transform = B; },
      gone: () => drop(d),
    };
  }
  const label = (p, i, txt, pie) => { // pie: p es donde se apoya el rótulo, y no su centro
    const a = at(p), d = mk('lab', '<b style="--c:' + X.col(i).c + '">' + X.name(i) + '</b>' + txt, $('actors')), q = scr(p), k = q.u / X.unit(), m = box($('map')); d.style.setProperty('--z', (1 / Math.max(.5, k)).toFixed(2)); const w = d.offsetWidth * k / 2 + 6, h = d.offsetHeight * k / 2 + m.height * .07; // sin salirse del mapa ni meterse bajo la barra de arriba
    d.style.left = (a[0] + (Math.max(0, m.left + w - q.x) - Math.max(0, q.x + w - m.right)) / k) + 'px'; const y = q.y - (pie ? d.offsetHeight * k / 2 : 0); d.style.top = (a[1] + (Math.max(m.top + h, y) - q.y) / k) + 'px'; return d; };

  /* ---- partículas ---- */
  let P = [], raf = 0, cx = null, cv = null, lastT = 0;
  const KIND = {
    dust: { n: 16, c: ['#e8d2a4', '#cdb07c', '#b99a68'], sp: 1.1, g: -.1, life: 700, s: .16, t: 'puff' }, smoke: { n: 3, c: ['#5b5550', '#77706a', '#3f3a37'], sp: .35, g: -1.1, life: 1100, s: .2, t: 'puff' },
    fire: { n: 5, c: ['#ff9a1a', '#ffce3a', '#ff5a12'], sp: .4, g: -1.9, life: 620, s: .15, t: 'glow' },
    magic: { n: 22, c: ['#b89bff', '#7fd8ff', '#ffffff'], sp: 1.6, g: -.5, life: 900, s: .05, t: 'glow' }, conf: { n: 70, c: ['#ffcb5c', '#e5383b', '#3f7cf4', '#27d6c5', '#ff76bd', '#f7f0df'], sp: 4.2, g: 4.4, life: 1900, s: .09, t: 'rect' }, gold: { n: 14, c: ['#ffe9a0', '#ffcb5c'], sp: 1.7, g: 2.4, life: 650, s: .05, t: 'glow' },
  };
  function tick(t) {
    raf = 0; const dt = Math.min(50, t - (lastT || t)) / 1000; lastT = t; cv = $('fxc'); if (!cv) { P = []; return; } cx = cv.getContext('2d'); const w = window.innerWidth, h = window.innerHeight; if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } cx.clearRect(0, 0, w, h);
    P = P.filter(q => (q.l -= dt * 1000) > 0);
    P.forEach(q => {
      const a = q.l / q.life; q.vy += q.g * dt; q.vx *= 1 - q.f * dt; q.vy *= 1 - q.f * dt; q.x += q.vx * dt; q.y += q.vy * dt; cx.fillStyle = cx.strokeStyle = q.c;
      if (q.t === 'puff') { cx.globalCompositeOperation = 'source-over'; cx.globalAlpha = a * .55; cx.beginPath(); cx.arc(q.x, q.y, q.s * (1.9 - a), 0, 7); cx.fill(); }
      else if (q.t === 'glow') { cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = a * .75; cx.beginPath(); cx.arc(q.x, q.y, q.s * (.35 + a), 0, 7); cx.fill(); }
      else { cx.globalCompositeOperation = 'source-over'; cx.globalAlpha = Math.min(1, a * 3); cx.save(); cx.translate(q.x, q.y); cx.rotate(q.r += dt * q.w); cx.fillRect(-q.s / 2, -q.s / 4, q.s, q.s / 2); cx.restore(); }
    });
    cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over'; if (P.length) go(); else { cx.clearRect(0, 0, w, h); lastT = 0; }
  }
  const go = () => { if (!raf) raf = requestAnimationFrame(tick); };
  function burst(k, q, o) { // q en pantalla
    if (skip || X.calm) return; o = o || {}; const K = KIND[k], u = o.u || q.u || 60, lite = X.lite && X.lite(), n = Math.ceil((o.n || K.n) * (lite ? .4 : 1)); if (P.length > (lite ? 90 : 420)) return;
    for (let i = 0; i < n; i++) { const an = o.dir === undefined ? Math.random() * 6.283 : o.dir + rnd(-.32, .32), sp = K.sp * u * rnd(.35, 1) * (o.pow || 1); P.push({ x: q.x + rnd(-.12, .12) * u, y: q.y + rnd(-.08, .08) * u, vx: Math.cos(an) * sp, vy: Math.sin(an) * sp * (o.dir === undefined ? .62 : 1) - (k === 'conf' || k === 'gold' ? sp * .8 : 0), g: K.g * u, f: k === 'conf' ? .9 : 1.6, l: K.life * rnd(.6, 1), life: K.life, s: K.s * u * rnd(.7, 1.3), c: K.c[i % K.c.length], t: K.t, r: Math.random() * 6, w: rnd(-9, 9) }); } go();
  }
  const emit = (k, fn, ms, o) => { const t0 = Date.now(), end = ms * S(), it = setInterval(() => { if (skip || Date.now() - t0 > end || !$('world')) return clearInterval(it); burst(k, fn(), o); }, 45); };
  let temblor = { k: 0, t: 0, id: 0 }; const shake = k => { // temblor que se va apagando; uno flojo no corta a otro más fuerte
    k = k || 1; const now = Date.now(); if (skip || X.calm || !$('actors') || (now < temblor.t && k < temblor.k * .7)) return;
    const ms = 260 + 170 * k, z = k * .0085 * Math.min(window.innerWidth, window.innerHeight) / X.zoom(), n = 11, g = rnd(0, 6), l = ['actors', 'board', 'suelo', 'ter'].map($).filter(e => e), id = temblor.id + 1; temblor = { k, t: now + ms * S() * .5, id };
    const P = Array.from({ length: n + 1 }, (_, i) => { const f = i === n ? 0 : z * Math.exp(-3.1 * i / n) * (i % 2 ? -1 : 1), a = g + i * .7; return [f * Math.cos(a) * .7, f * (.55 + .45 * Math.abs(Math.sin(a)))]; });
    l.forEach(e => { e.style.willChange = 'transform'; }); // a mano y no con animate: así los navegadores viejos no emborronan el mapa ampliado
    film(ms, t => { if (temblor.id !== id) return; const q = Math.min(n - .001, t / ms * n), i = Math.floor(q), f = q - i, m = j => (P[i][j] + (P[i + 1][j] - P[i][j]) * f).toFixed(2) + 'px'; l.forEach(e => { e.style.transform = 'translate(' + m(0) + ',' + m(1) + ')'; }); }).then(() => { if (temblor.id === id) l.forEach(e => { e.style.transform = e.style.willChange = ''; }); }); // también si se salta a medias
  };

  /* ---- recursos que viajan ---- */
  async function fly(img, a, b, o) {
    o = o || {}; if (skip || !a || !b) return; const z = o.size || Math.max(34, Math.min(76, window.innerHeight * .062)), d = mk('flyr', '<img src="' + art(img) + '" alt="">', $('fly')); d.style.width = d.style.height = z + 'px'; d.style.marginLeft = d.style.marginTop = (-z / 2) + 'px'; const kf = [], lift = Math.min(160, Math.abs(b.x - a.x) * .22 + 50);
    for (let i = 0; i <= 12; i++) { const t = i / 12; kf.push({ transform: 'translate(' + (a.x + (b.x - a.x) * t).toFixed(1) + 'px,' + (a.y + (b.y - a.y) * t - Math.sin(Math.PI * t) * lift).toFixed(1) + 'px) scale(' + (t < .15 ? .4 + t * 5 : 1.15 - .55 * t).toFixed(2) + ')', opacity: i === 12 ? .4 : 1 }); }
    d.style.opacity = 0; await anim(d, kf, o.ms || 850, { delay: o.delay || 0, ease: 'cubic-bezier(.4,.1,.5,1)' }); drop(d); if (!skip) { snd(RES.indexOf(img.slice(2)) >= 0 ? 'r_' + img.slice(2) : 'coin'); X.pulse(o.who); }
  }
  const A = i => { const e = X.anchor(i); return e ? mid(e) : null; };

  /* ---- cartel inferior de los combates ---- */
  const nom = i => '<small' + (X.name(i).length > 10 ? ' class="largo"' : '') + '>' + X.name(i) + '</small>';
  const side = (i, n, right) => '<div class="sd ' + (i === null ? '' : 'so ') + (right ? 'r' : '') + '" style="--c:' + (i === null ? '#c3202f' : X.col(i).c) + '">' + (i === null ? pic('i_dragon') : pic('i_sold' + X.colN(i))) + '<div>' + (i === null ? '<small>Dragón</small>' : nom(i)) + '<span><u>' + n + '</u>' + (i === null ? '' : ' + <s></s>') + '</span></div><b></b></div>';
  function vsBar(i, a, j, d) { const h = $('hud'); h.innerHTML = '<div class="lt">' + side(i, a) + '<em>' + icon('espadas') + '</em>' + side(j, d, 1) + '<p></p></div>'; return h.firstChild; }
  function gunBar(f) { // quién dispara, el dado y a quién
    const h = $('hud'), who = (i, t, right) => '<div class="sd so ' + (right ? 'r' : '') + '" style="--c:' + X.col(i).c + '">' + pic('i_sold' + X.colN(i)) + '<div>' + nom(i) + '<span>' + t + '</span></div></div>', need = GUN_HIT + (f.wall ? GUN_WALL : 0);
    h.innerHTML = '<div class="lt gun">' + who(f.p, 'Cañón') + '<em><s></s></em>' + who(f.def, f.wall ? 'Muralla' : f.m + (f.m === 1 ? ' tropa' : ' tropas'), 1) + '<p>Acierta con un ' + need + ' o más</p></div>'; return h.firstChild;
  }
  const bajo = (a, b) => [a, b, { x: (a.x + b.x) / 2, y: Math.max(a.y, b.y) + 1.5 }]; // encuadre que deja sitio al cartel de abajo
  const encima = (p, min, m) => { X.cam([p], min, m); const h = $('hud'), c = h && h.firstChild; if (c) X.cam([{ x: p.x, y: p.y + (box($('map')).bottom - box(c).top) / 2 / X.unit() / X.zoom() }], min, m); }; // centra un punto en lo que el cartel deja libre
  const botin = (w, l) => (X.isMe(w) ? 'Le quitas 1 recurso a ' + X.name(l) : X.name(w) + (X.isMe(l) ? ' te quita 1 recurso' : ' le quita 1 recurso a ' + X.name(l)));
  const nohud = () => { const h = $('hud'); if (h) h.innerHTML = ''; };

  const dirOf = (a, b) => { const x = b.x - a.x, y = b.y - a.y, l = Math.hypot(x, y) || 1; return { x: x / l, y: y / l, l }; };
  function marcador(f, j, suma, fin) { // el cartel del combate: los dados ruedan con dado() y total() dice quién gana
    const h = vsBar(f.p, f.a, j, f.d), q = c => h.querySelectorAll(c), dice = t => { h.querySelector('p').textContent = t; };
    dice(j === null ? '¡A por el dragón!' : X.isMe(f.p) ? 'Atacas a ' + X.name(j) : X.name(f.p) + (X.isMe(j) ? ' te ataca' : ' ataca a ' + X.name(j))); // desde el principio, para que el cartel no cambie de alto
    const fase = X.fase || (() => {}); return { dice, dado() { fase('choque'); q('s').forEach((e, i) => { e.innerHTML = die(i ? f.dd : f.da, 1); }); }, total() { fase('golpe'); const t = q('.sd > b'), s = q('.sd'); t[0].textContent = f.a + f.da; t[1].textContent = suma; s[f.win ? 1 : 0].classList.add('lose'); s[f.win ? 0 : 1].classList.add('win'); dice(fin); } };
  }
  const F = makeAnima(X, { film, wait, at, snd, shake, para: () => skip, posado: () => { const v = !corre && $('pcs') && X.mapa(); if (!v) return null; V = v; return hpos(v, v.dragon); }, bultos: () => bultos(X.mapa(), velado), pon: (e, suelo) => { live.add(e); $(suelo ? 'suelo' : 'actors').appendChild(e); }, quita: drop });
  async function dragonFly(from, to, toca, mas, sopla) { // toca: lo que pasa al pisar la casilla nueva; mas: otros recuadros que se tienen que ver; sopla: la abrasa al llegar
    const pie = h => { const p = hpos(V, h); return { x: p.x, y: p.y + DRAG.y * K }; }, a = pie(from), b = pie(to), L = F.cajas(a, b); X.cam([hpos(V, from), hpos(V, to)], 6, 1, L && L.concat(mas || [])); await wait(280); if (!X.calm && await F.lista(sopla ? ['dragon', 'fuego'] : ['dragon'])) { X.dragon(false); return F.vuela(a, b, { toca: () => { if (sopla) X.cam([{ x: hpos(V, to).x + .15, y: hpos(V, to).y + .1 }], 4, 1.3); if (toca) toca(); }, sopla, suelta: () => X.dragon(true) }); } // la cámara se acerca a ver el fuego
    const ve = (p, de, hasta, ms) => { const k = actor('dragon', p, 2.7 * DRAG.s, { base: .5 + .45 * H / 2.7, cls: 'fijo' }); return anim(k.el, [{ opacity: de }, { opacity: hasta }], ms).then(() => k.gone()); }; // sin movimiento: se desvanece en un sitio y aparece en el otro
    X.dragon(false); await ve(a, 1, 0, 400); if (toca) toca(); snd('dragon'); await ve(b, 0, 1, 500); X.dragon(true);
  }
  const tapados = new Set(), tapa = (x, n) => { const e = Array.from(document.querySelectorAll('[data-s="' + x + '"] image')).filter(i => i.getAttribute('href') === art(n))[0]; if (!e) return; e.style.opacity = 0; tapados.add(e); return e; }, destapa = () => { tapados.forEach(e => { e.style.opacity = ''; }); tapados.clear(); }; // esconde una pieza del mapa mientras la escena pinta la suya
  const tapaTropa = (x, c) => { tapa(x, 'sold' + c); const g = document.querySelector('.set[data-s="' + x + '"] g'); if (g) { g.style.opacity = 0; tapados.add(g); } }; // también su número
  let velado = false; const vela = (v, p) => { const e = $('pcs'), D = hpos(v, v.dragon); if (e && Math.abs(p.x - D.x) < .6 && p.y < D.y - .2 && p.y > D.y - 1) { velado = true; e.classList.add('velo', 'velando'); } }, desvela = () => { const e = $('pcs'); if (velado && e) { e.classList.remove('velo'); setTimeout(() => { if (!velado) e.classList.remove('velando'); }, 400); } velado = false; }; // si el dragón está posado justo delante de lo que se ataca, se transparenta mientras dura la escena
  const casa = (p, k) => ({ x: p.x + SPOT.e.x, y: p.y + SPOT.e.y + PIE[k] }); // el pie del edificio especial de una esquina

  const junto = p => ({ x: p.x + SPOT.s.x, y: p.y + .45 * K }); // donde espera la tropa de una aldea
  async function marchan(l, commit, viva, tam) { // tropas que van andando a su sitio. l: [{ de, a, c }]
    if (!X.calm && await F.lista(['humo'].concat(l.map(q => 'tropa' + q.c)))) return F.marcha({ l, llegan: commit, viva, tam });
    const s = l.map(q => actor('i_sold' + q.c, q.de, .72)); await all(s.map((a, i) => a.to(l[i].a, 450 + dirOf(l[i].de, l[i].a).l * 190))); commit(); s.forEach(a => a.gone());
  }
  const lado = (v, p) => { // por qué lado le llegan refuerzos a una aldea: el más despejado
    const e = estorba(v, p), S = [SPOT.s.x, .45], nota = q => [.35, .7, 1].reduce((s, k) => s + e(S[0] + (q[0] - S[0]) * k, S[1] + (q[1] - S[1]) * k), 0), q = [[1.8, .7], [-1.6, .8], [1.4, 1.5], [-.9, 1.6], [.4, 1.9]].sort((a, b) => nota(a) - nota(b))[0]; return { x: p.x + q[0], y: p.y + q[1] * K };
  };
  const fogonazo = (k, ms) => { const m = $('map'); if (!m || skip) return; const d = mk('flashw', '', m); anim(d, [{ opacity: k }, { opacity: 0 }], ms || 300).then(() => drop(d)); };
  const noche = () => { let d = null, a = 0; return (k, ms) => { if (!d) d = mk('noche', '', $('actors')); const de = a; a = k; anim(d, [{ opacity: de }, { opacity: k }], ms).then(() => { if (!a) drop(d); }); }; }; // oscurece el mapa, pero no lo que pasa encima
  const chapa = (p, j, h, mal, l) => { // un rótulo pequeño con el color del jugador j, dentro de lo que se ve; si pisa a otro de la lista l, sube o baja
    const a = at(p), d = mk('lab ch' + (mal ? ' mal' : ''), h, $('actors')); d.style.setProperty('--c', X.col(j).c); d.style.setProperty('--z', (1 / Math.max(.5, scr(p).u / X.unit())).toFixed(2)); const w = d.offsetWidth + 4, n = d.offsetHeight + 4, q = visto(), m = at({ x: q[0], y: q[1] }), M = at({ x: q[2], y: q[3] });
    if (p.x > q[0] && p.x < q[2] && p.y + .95 > q[1] && p.y < q[3]) { a[0] = Math.max(m[0] + w / 2, Math.min(M[0] - w / 2, a[0])); a[1] = Math.max(m[1] + n / 2, Math.min(M[1] - n / 2, a[1])); } // si la aldea no se ve, el rótulo tampoco
    const y = [0, -1, -2, 1, -3, 2, 3].map(k => a[1] + k * n).find(y => (y === a[1] || (y - n / 2 > m[1] && y + n / 2 < M[1])) && !l.some(e => Math.abs(e.P[0] - a[0]) < w && Math.abs(e.P[1] - y) < n)); d.P = [a[0], y === undefined ? a[1] : y]; d.style.left = a[0] + 'px'; d.style.top = d.P[1] + 'px'; return d; };
  const alto = k => Math.max(1, Math.min(2.2, Math.min(window.innerHeight, window.innerWidth * 1.4) * k / (X.unit() * X.zoom()) / .62)); // lo que hay que agrandar una figura para que ocupe esa parte de la pantalla, sea el mapa grande o pequeño
  const visto = () => { const m = box($('map')), q = scr({ x: 0, y: 0 }); return [(m.left - q.x) / q.u, (m.top - q.y) / q.u, (m.right - q.x) / q.u, (m.bottom - q.y) / q.u]; }; // el trozo de mapa que se ve
  const tierra = (v, y) => { let a = 0, b = 0; v.hexes.forEach((h, i) => { const p = hpos(v, i), d = Math.abs(y - p.y) / K; if (d < .95) { const w = .866 * Math.min(1, (1 - d) * 2); a = Math.min(a, p.x - w); b = Math.max(b, p.x + w); } }); return [a, b]; }; // de dónde a dónde hay suelo a esa altura del mapa

  const estorba = (v, O, solo) => { // dónde se puede pelear: 0 si el punto está libre; más si es un tejado, una fachada, el dragón o el agua. En casillas, desde O; solo: sin contar al dragón, que es con quien se pelea
    const T = v.hexes.map((h, i) => hpos(v, i)), C = Object.keys(v.B).map(q => vpos(v, +q)), D = hpos(v, v.dragon); return (x, y) => { const X = O.x + x, Y = O.y + y * K, t = Math.min.apply(null, T.map(p => Math.hypot(p.x - X, (p.y - Y) / K))); let n = t > .98 ? 1.2 : 0; C.forEach(p => { const a = Math.abs(p.x - X), b = Y - p.y; if (a < .6 && b > -.8 && b < .46) n += b < .14 ? 1 : .3; }); if (!solo && Math.abs(D.x - X) < .75 && Y - D.y > -1 && Y - D.y < .05) n += .9; return n; };
  };

  const fuera = (p, d) => { const n = Math.hypot(p.x, p.y / K) || 1; return { x: p.x + p.x / n * d, y: p.y + p.y / n * d }; }; // un punto llevado mar adentro
  const botes = (res, a, i, o) => { const l = []; Object.keys(res).forEach(r => { for (let n = 0; n < res[r]; n++) l.push(r); }); const st = Math.min(150, 1100 / Math.max(1, l.length)); return all(l.map((r, k) => fly('i_' + r, a, A(i), Object.assign({ ms: 950, delay: k * st, who: i }, o)))); }; // unos cuantos recursos que van a un jugador, uno detrás de otro
  const flotan = l => [[Math.min.apply(null, l.map(p => p.x)) - .8, Math.min.apply(null, l.map(p => p.y)) - 1.1, Math.max.apply(null, l.map(p => p.x)) + .8, Math.max.apply(null, l.map(p => p.y)) + 1.7]], grande = () => Math.min(1.9, alto(.11)); // el recuadro de unos barcos, con sitio para el cartel de abajo; y cuánto se agrandan al navegar, si el mapa se ve muy pequeño
  const tope1 = n => Math.max(1, Math.min(2.4, n));

  /* ---- escenas ---- */
  const SC = {
    async turn(f) {
      const m = $('map'); if (!m) return; const d = mk('rib', pic('i_sold' + X.colN(f.p)) + '<span>' + (X.isMe(f.p) ? 'Te toca' : 'Turno de ' + X.name(f.p)) + '</span>', m); d.style.setProperty('--c', X.col(f.p).c); snd('turn');
      anim(d, [{ transform: 'translate(-50%,-50%) translateX(-120%)', opacity: 0 }, { transform: 'translate(-50%,-50%)', opacity: 1, offset: .22 }, { transform: 'translate(-50%,-50%)', opacity: 1, offset: .78 }, { transform: 'translate(-50%,-50%) translateX(120%)', opacity: 0 }], 1500).then(() => drop(d)); await wait(900);
    },
    async dice(f) {
      const m = $('map'), t = f.d[0] + f.d[1], d = mk('dz', '<div class="dice">' + die(f.d[0], 1) + die(f.d[1], 1) + '</div>', m); snd('dice'); await wait(950); const s = mk('sum' + (t === 7 ? ' red' : ''), '<b>' + t + '</b>' + (t === 7 ? '<em>¡Despierta el dragón!</em>' : ''), d); if (t === 7) { shake(1.4); snd('dragon'); } await wait(t === 7 ? 1300 : 650); await wait(1500 / (X.fast && X.fast(f.p) ? 1 : Math.min(1, S()))); drop(s); // segundo y medio de más, para que dé tiempo a leer el resultado
      anim(d, [{ opacity: 1 }, { opacity: 0 }], 250).then(() => drop(d));
    },
    async gain(f, old, v, commit) {
      const g = G(v), jobs = [], ev = v.event ? EVENTS[v.event] : {}; let k = 0;
      f.hit.forEach(h => { X.glow(h); const r = TERR[v.hexes[h].t], p = hpos(v, h); g.hexes[h].v.forEach(x => { const b = v.B[x]; if (!b) return; const n = Math.min(4, b.lv * (ev.x2 === r ? 2 : 1)); for (let i = 0; i < n; i++) jobs.push([p, r, b.o, k++]); }); });
      if (!jobs.length) { const d = mk('note', 'Nadie cobra esta vez', $('map')); await wait(900); drop(d); return; }
      await wait(350); const st = Math.min(110, 900 / jobs.length); await all(jobs.map(j => fly('i_' + j[1], scr(j[0]), A(j[2]), { delay: j[3] * st, who: j[2] }))); commit();
    },
    async build(f, old, v, commit) {
      const E = f.e !== undefined ? G(v).edges[f.e] : null, a = E && vpos(v, E.a), b = E && vpos(v, E.b), p = E ? { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } : vpos(v, f.v), veloz = old.phase === 'setup', B = E ? null : v.B[f.v], c = X.colN(E ? f.p : B.o);
      if (f.k === 'barco') { const c = X.colN(f.p), P = vpos(v, f.v), q = amarre(v, f.v); let l = null; X.cam([{ x: (P.x + q.x) / 2, y: (P.y + q.y) / 2 }], 5, .95); await wait(330); const dice = () => { commit(); document.querySelectorAll('#pcs .born').forEach(e => e.classList.remove('born')); if (!skip) l = label({ x: q.x, y: q.y - .95 }, f.p, 'Barco', 1); }; if (!X.calm && await F.lista(['humo', 'flota' + c], 2500)) await F.mar.bota({ de: P, a: q, c, f: q.f, hecho: dice }); else { dice(); snd('splash'); } await wait(1050); drop(l); return; }
      const n = { camino: 'Camino', aldea: B && B.cap ? 'Capital' : 'Aldea', fortaleza: 'Fortaleza', tropa: 'Nueva tropa' }[f.k] || EDIF[f.k].n, rotulo = () => label({ x: p.x, y: p.y - (X.calm && E ? .4 : E ? 1.1 : B.lv === 2 ? .74 : .64) }, f.p, n, 1), t0 = performance.now(), k0 = S(); let hecho = 0; const quietas = () => { if (hecho) return; hecho = 1; commit(); document.querySelectorAll('#pcs .born').forEach(e => e.classList.remove('born')); }; // la pieza ya está en su sitio: el mapa no tiene que hacerla saltar otra vez
      if (f.k === 'tropa') { X.cam([p], X.big ? 8 : 7); await wait(500); await marchan([{ de: lado(v, p), a: junto(p), c }], commit); burst('gold', scr(p)); snd('build', 'tropa'); const l = rotulo(); await wait(1150); drop(l); return; }
      const R = E && camino(v, f.e), M = !E && f.k !== 'aldea' && f.k !== 'fortaleza', pie = M && casa(p, f.k); X.cam([M ? { x: p.x - .12, y: p.y + .1 } : p], veloz ? 7 : E ? 5.4 : 5, veloz ? 1 : .95);
      const listo = X.calm ? false : F.lista(['torre'].concat(E ? '=' + R.n : M ? f.k : ['=' + (f.k === 'aldea' ? 'aldea' : 'fort') + c, '=corona'].concat(f.k === 'aldea' ? [] : '=aldea' + c)), veloz ? 500 : 800); await wait(veloz ? 220 : 330); let t = 0, l = null;
      if (await listo) {
        l = rotulo(); if (E) { const g = G(v), ata = x => (v.B[x] && v.B[x].o === f.p ? 2 : 0) + g.verts[x].e.filter(e => e !== f.e && v.E[e] === f.p).length, al = ata(E.a) >= ata(E.b); t = F.adoquina({ a: al ? a : b, b: al ? b : a, veloz, pinta: x => R.pinta(x, F.dibujo('=' + R.n), [E.a, E.b].filter(x => !v.B[x]).map(x => vpos(v, x))), hecho: quietas }); }
        else if (M) t = F.monta(f.k, pie, { hecho: quietas });
        else { const vieja = f.k === 'fortaleza', o = vieja ? old.B[f.v] || B : B; t = F.brota(p, { n: vieja ? 'fort' : 'aldea', c, vieja, cap: B.cap, tr: vieja && o.tr, big: X.big, veloz, sale: !vieja && !veloz && B.tr, hecho: () => { quietas(); if (!vieja && !veloz && B.tr) tapaTropa(f.v, c); }, puesto: destapa }); if (t && vieja) { tapa(f.v, 'aldea' + c); if (B.cap) tapa(f.v, 'corona'); } }
      }
      if (t) { await wait(t * 1000); await wait(Math.max(200, Math.min(veloz ? 230 : E ? 420 : 620, 2390 - (performance.now() - t0) / k0))); quietas(); } else { quietas(); if (!l) l = rotulo(); if (!E) shake(f.k === 'fortaleza' ? 1.1 : .5); snd('build', f.k); await wait(veloz ? 500 : 1150); } drop(l);
    },
    async start(f, old, v, commit) { // lo que dan las casillas de una aldea recién fundada
      commit(); const l = G(v).verts[f.v].h.map(h => [h, TERR[v.hexes[h].t]]).filter(x => x[1]); l.forEach(x => X.glow(x[0])); await wait(250); await all(l.map((x, i) => fly('i_' + x[1], scr(hpos(v, x[0])), A(f.p), { delay: i * 130, who: f.p })));
    },
    async shot(f, old, v, commit) {
      const Q = vpos(v, f.from), B = vpos(v, f.v), c = X.colN(f.def), h = gunBar(f), dado = h.querySelector('s'), sd = h.querySelectorAll('.sd'), dice = t => { h.querySelector('p').textContent = t; }, muro = !f.hit && f.wall && f.die >= GUN_HIT, k = f.hit && f.broke && F.hay(f.broke) ? f.broke : null; vela(v, B); X.cam(X.calm ? bajo(Q, B) : [{ x: Q.x + SPOT.e.x, y: Q.y + .35 }], X.calm ? 6 : 3.4); if (X.isMe(f.p) || X.isMe(f.def)) buzz([60, 40, 200]);
      const hueco = () => { const g = G(v), o = g.verts[f.v], l = []; o.h.forEach(i => { const c = g.hexes[i], x = c.x - o.x, y = c.y - o.y; [-.6, .6].forEach(s => l.push({ x: x * .95 - y * s, y: y * .95 + x * s, z: 0 })); }); const nota = p => Math.min(.9, Math.min.apply(null, Object.keys(v.B).map(q => Math.hypot(g.verts[q].x - o.x - p.x, g.verts[q].y - o.y - p.y)))) + .12 * p.y; return l.sort((a, b) => nota(b) - nota(a))[0]; }; // si falla, cae en la casilla de al lado, donde no haya nada
      const C = X.calm ? null : F.canon({ de: { x: Q.x + SPOT.e.x, y: Q.y + SPOT.e.y + .1 }, B, tipo: k ? 'roto' : f.hit ? (f.kill ? 'tropa' : 'aldea') : muro ? 'muro' : 'falla', k, caen: f.kill, c, nv: v.B[f.v].lv, hueco: hueco(), lleno: f.full }), ok = C && await F.lista(C.usa), trozos = ok && F.lista(C.luego); let rueda = 0;
      const tira = () => { dado.innerHTML = die(1 + Math.floor(Math.random() * 6)); }, cae = () => { clearInterval(rueda); dado.innerHTML = die(f.die); };
      if (ok) { await wait(420); tapa(f.from, 'e_canon'); await C.mecha(); await trozos; wait(60).then(() => { if (!skip) X.cam(bajo(Q, B), 6, .8); }); tira(); rueda = setInterval(tira, 95); fogonazo(.28, 240); if (X.fase) X.fase('choque'); await C.vuela(() => { if (!skip) X.cam([{ x: B.x - (k ? .2 : 0), y: B.y + .45 }], k ? 3 : 3.9, .8); }); cae(); if (muro) tapa(f.v, 'e_muralla'); } // la cámara se acerca a ver el destrozo
      else { await wait(500); snd('boom'); tira(); rueda = setInterval(tira, 95); await wait(900); cae(); snd(f.hit ? 'impacto' : 'thud'); }
      if (X.fase) X.fase('golpe'); commit(); if (ok) C.golpe(); const fin = wait(k ? 2450 : 1500); sd[f.hit ? 1 : 0].classList.add('lose'); // los trozos tapan el edificio justo cuando desaparece del mapa
      if (f.hit) {
        const l = shotLine(f); dice(f.full ? '¡De lleno!' : '¡Impacto!'); await wait(750); if (l) { dice(l); await wait(f.rob ? 750 : 900); }
        if (f.rob) { dice(botin(f.p, f.def)); snd('coin'); await fly('i_saco', scr(B), A(f.p), { ms: 950, who: f.p }); await wait(350); } else if (!l) { dice('No quedaba nada que llevarse'); await wait(900); }
      } else dice(muro ? '¡La muralla aguanta!' : '¡Ha fallado!');
      await fin; if (ok) C.fuera(); nohud();
    },
    async card(f) { await fly('i_carta', mapMid(.8), A(f.p), { ms: 700, who: f.p }); },
    async move(f, old, v, commit) { const a = vpos(v, f.from), b = vpos(v, f.to), c = X.colN(f.p); X.cam([a, b], 8); await wait(350); if (!v.B[f.from].tr) tapa(f.from, 'sold' + X.colN(v.B[f.from].o)); await marchan([{ de: junto(a), a: junto(b), c }], commit); await wait(200); },
    async bank(f, old, v, commit) { const c = mapMid(.82), q = A(f.p); await all(Array.from({ length: f.n }, (_, i) => fly('i_' + f.give, q, c, { ms: 520, delay: i * 80 }))); await fly('i_' + f.get, c, A(f.p), { ms: 600, who: f.p }); commit(); },
    async burn(f) { const q = A(f.p); if (q) { snd('fuego'); emit('fire', () => ({ x: q.x + rnd(-60, 60), y: q.y + 10, u: 90 }), 650, { n: 4 }); await wait(750); } },
    async gift(f, old, v, commit) { const j = []; let k = 0; Object.keys(f.res).forEach(r => { for (let i = 0; i < f.res[r]; i++) j.push(fly('i_' + r, A(f.p), A(f.q), { ms: 1100, delay: k++ * 160, who: f.q })); }); const d = mk('note', (X.isMe(f.p) ? 'Le pasas ' : X.name(f.p) + (X.isMe(f.q) ? ' te pasa ' : ' le pasa ')) + k + (k === 1 ? ' recurso' : ' recursos') + (X.isMe(f.q) ? '' : ' a ' + X.name(f.q)), $('map')); await all(j); commit(); await wait(500); drop(d); },
    async deal(f, old, v, commit) { const j = []; let k = 0; [[f.give, f.p, f.q], [f.want, f.q, f.p]].forEach(z => Object.keys(z[0]).forEach(r => { for (let i = 0; i < z[0][r]; i++) j.push(fly('i_' + r, A(z[1]), A(z[2]), { ms: 1000, delay: k++ * 120, who: z[2] })); })); const d = mk('note big', icon('trato') + '¡Trato hecho!', $('map')); await all(j); commit(); await wait(400); drop(d); },
    async combat(f, old, v, commit) {
      if (f.hunt) return SC.hunt(f, old, v, commit);
      const B = vpos(v, f.v), mar = f.mar && old.B[f.from] ? amarre(old, f.from) : null, c = X.colN(v.B[f.from].o), d = X.colN(f.def), playa = mar && (q => (old.B[f.v] && old.B[f.v].sh ? fuera(q, .8) : q))(amarre(old, f.v)), Q = mar ? { x: playa.x + (B.x - playa.x) * .42, y: playa.y + (B.y - playa.y) * .42 } : vpos(v, f.from), h = marcador(f, f.def, f.d + f.dd, f.win ? '¡Gana el ataque!' : f.a + f.da === f.d + f.dd ? 'Empate: aguanta la defensa' : '¡Aguanta la defensa!'); vela(v, B); if (X.isMe(f.p) || X.isMe(f.def)) buzz([80, 40, 80]); let r = null, nao = null;
      if (mar && !X.calm) { const cerca = () => { if (!skip) X.cam([playa, B], 5.6, .8, flotan([playa, B])); }; if (await F.lista(['humo', 'flota' + c], 3000) && !skip) { const P = ruta(v, mar, playa); tapa(f.from, 'barco' + c); if (X.repite()) { cerca(); nao = await F.mar.viaja({ P: P.slice(-3), c, v: 2 }); } else { X.home(); await wait(250); if (old.B[f.from].tr === f.n) tapa(f.from, 'sold' + c); nao = await F.mar.viaja({ P, c, cerca, tam: grande() }); } if (nao) nao.vacia(); } cerca(); } else X.cam(bajo(Q, B), X.big ? 7 : 6.5);
      if (!X.calm && await F.lista(['tropa' + c, 'tropa' + d])) { await wait(180); if (old.B[f.from] && old.B[f.from].tr === f.n) tapa(f.from, 'sold' + c); r = await F.asalto({ de: Q, a: B, n: f.n, m: f.m || 0, c, d, nv: v.B[f.v].lv, gana: f.win, estorba: estorba(v, B), dado: h.dado, total: h.total, salen: () => { if (f.m) tapa(f.v, 'sold' + d); }, cerca: (p, k) => { if (!skip) encima(p, k === 2 ? 3.4 : 3.8, k === 2 ? .92 : 1); } }); await wait(r.falta); } else { await wait(500); h.dado(); await wait(900); h.total(); await wait(1000); }
      commit(); destapa(); if (nao) tapa(f.from, 'barco' + c); if (r) r.fuera(f.rob ? .35 : .05);
      if (f.rob) { const w = f.win ? f.p : f.def, l = f.win ? f.def : f.p; h.dice(botin(w, l)); snd('coin'); await fly('i_saco', scr(f.win ? B : Q), A(w), { ms: 1100, who: w }); await wait(300); } else await wait(350);
      if (nao) nao.fuera(); nohud();
    },
    async hunt(f, old, v, commit) {
      const D = hpos(v, f.hex), Q = vpos(v, f.from), c = X.colN(v.B[f.from].o), h = marcador(f, null, f.d, f.win ? '¡Dragón vencido! +1 punto' : 'El dragón aguanta'); const foco = (p, a, b) => [{ x: p.x, y: p.y - a }, { x: p.x, y: p.y + b }]; X.cam(foco(D, .8, 1.5).concat(Q), 4.8);
      if (!X.calm && await F.lista(['dragon', 'fuego', 'tropa' + c])) { await wait(120); const G_ = hpos(v, v.dragon); await F.caza({ de: Q, hex: D, n: f.n, c, gana: f.win, a: G_, estorba: estorba(v, { x: D.x, y: D.y + DRAG.y * K }, 1), dado: h.dado, total: h.total, hecho: commit, cerca: p => X.cam(foco(p, .4, 1.1), 4, .8), lejos: () => { snd('win'); burst('conf', scr(D)); X.cam([D, G_], 6, 1, F.cajas(D, G_).concat([[G_.x - 1, G_.y - 1, G_.x + 1, G_.y + 1.5]])); } }); }
      else { await wait(500); h.dado(); await wait(900); h.total(); await wait(900); if (f.win) { snd('win'); await dragonFly(f.hex, v.dragon, commit); } else commit(); await wait(300); } nohud();
      if (f.win && f.bot) { const n = RES.reduce((a, r) => a + (f.bot[r] || 0), 0), p = cofre(old), l = mk('note big', pic('i_cofre', 'i') + '¡' + n + ' recursos del tesoro!', $('map')); snd('premio', 3); burst('gold', scr(p), { n: 30 }); await botes(f.bot, scr(p), f.p); await wait(500); drop(l); }
    },
    async bet(f, old, v, commit) { // se anuncia quién va a por quién; el tablón de las apuestas lo pinta ui.js
      const B = f.v === null ? hpos(v, f.hex) : vpos(v, f.v), Q = vpos(v, f.from); X.cam(bajo(Q, B), 7); snd('apuesta'); commit(); await wait(550); const l = label({ x: B.x, y: B.y - 1.15 }, f.p, f.v === null ? 'va a por el dragón' : X.isMe(f.def) ? 'va a por ti' : 'va a por ' + X.name(f.def), !X.calm); if (X.isMe(f.def)) buzz([80, 40, 80]); await wait(1300); drop(l);
    },
    async cobro(f, old, v, commit) { // quién ha acertado y qué se lleva
      const m = $('map'); if (!m) return; const g = f.l.filter(q => q.ok), d = mk('note apu', '<b>' + (g.length ? 'Apuestas' : 'Nadie acierta la apuesta') + '</b><div>' + f.l.map(q => '<span class="' + (q.ok ? 'si' : 'no') + '" style="--c:' + X.col(q.i).c + '">' + X.name(q.i) + ' <em>' + (q.ok ? '+' + q.n : '−1') + '</em>' + icon(q.r) + '</span>').join('') + '</div>', m); snd(g.length ? 'coin' : 'bad'); const a = mid(d); await wait(500); await all(g.map((q, i) => botes({ [q.r]: q.n }, a, q.i, { delay: i * 120 }))); commit(); await wait(1100); drop(d);
    },
    async flota(f, old, v, commit) { snd(X.calm ? 'coin' : 'mar'); await all(f.l.map((q, i) => { const p = amarre(v, q.v); burst('gold', scr({ x: p.x, y: p.y - .3 }), { n: 6 }); return fly('i_' + q.r, scr({ x: p.x, y: p.y - .3 }), A(f.p), { ms: 900, delay: i * 140, who: f.p }); })); commit(); },
    async naval(f, old, v, commit) { // un barco va a por otro, se cañonean y el que saca menos se hunde
      const a = amarre(old, f.from), b = amarre(old, f.v), c = X.colN(f.p), d = X.colN(f.def), g = { p: f.p, a: f.ma, da: f.da, d: f.md, dd: f.dd, win: f.r > 0 }, h = marcador(g, f.def, f.md + f.dd, f.r > 0 ? '¡Barco hundido!' : f.r < 0 ? 'Pierde su barco quien atacaba' : 'Empate: ninguno se hunde'), total = () => { h.total(); if (!f.r) document.querySelectorAll('#hud .sd').forEach(e => e.classList.remove('win', 'lose')); }; if (X.isMe(f.p) || X.isMe(f.def)) buzz([60, 40, 200]);
      const s = a.x < b.x ? -1 : 1, P1 = { x: b.x + s * 1.75, y: b.y }, tierra_ = p => Math.min.apply(null, v.hexes.map((_, i) => { const q = hpos(v, i); return Math.hypot(q.x - p.x, (q.y - p.y) / K); })) < 1.25, otro = { x: b.x - s * 1.75, y: b.y }, fin = !tierra_(P1) ? P1 : !tierra_(otro) ? otro : fuera(b, 1.7), P = ruta(v, a, fin), corto = X.repite(), foco = () => { if (!skip) X.cam([fin, b], 5.2, .8, flotan([fin, b])); }, hecho = () => { commit(); };
      if (!X.calm && await F.lista(['humo', 'flota' + c, 'flota' + d, '=a_bala'], 3000)) { if (corto) foco(); else X.home(); await wait(250); tapa(f.from, 'barco' + c); tapa(f.v, 'barco' + d); await F.mar.pelea({ a, b, P: corto ? P.slice(-3) : P, c, d, r: f.r, fa: a.f, fb: b.f, dado: h.dado, total, hecho, cerca: foco, tam: corto ? 1 : grande() }); }
      else { X.cam([b], 6); await wait(500); h.dado(); snd('boom'); await wait(900); total(); await wait(900); } commit(); destapa();
      if (f.rob) { h.dice(botin(f.p, f.def)); snd('coin'); await fly('i_saco', scr(b), A(f.p), { ms: 1000, who: f.p }); await wait(300); } else await wait(400); nohud();
    },
    async loot(f, old, v, commit) {
      const B = vpos(v, f.v), o = old.B[f.v] || {}, c = X.colN(f.p), d = X.colN(f.d), e = f.k !== 'saquear' && o.e && F.hay(o.e) ? o.e : null, P = old.pend || {}, suyas = Object.keys(v.B).map(Number).filter(x => x !== f.v && v.B[x].o === f.p).sort((a, b) => dirOf(B, vpos(v, a)).l - dirOf(B, vpos(v, b)).l), sale = v.B[P.from] ? P.from : suyas[0], mano = s => (s.players[f.d].nHand || 0), n = Math.max(0, Math.min(2, mano(old) - mano(v)));
      const lleva = l => (l.length ? all(l.map((p, i) => fly('i_saco', scr({ x: B.x + p.x, y: B.y + p.y }), A(f.p), { ms: 1000, delay: i * 160, who: f.p }))) : vacio()).then(commit), vacio = async () => { const d = label({ x: B.x, y: B.y - 1 }, f.p, 'no encuentra nada', !X.calm); await wait(1100); drop(d); }, rotulo = () => { const l = label({ x: B.x, y: B.y - (X.calm ? .95 : 1.2) }, f.p, '¡Conquistada!', !X.calm); snd('win'); burst('conf', scr(B)); return l; };
      vela(v, B); X.cam([{ x: B.x - (e ? .12 : 0), y: B.y + .1 }], e ? 3.4 : 3.8, .9); const listo = X.calm ? null : F.lista([].concat(e || [], f.k === 'saquear' ? '=i_saco' : [])), ok = listo && await F.lista(['tropa' + c, 'tropa' + d]); // el edificio puede llegar mientras los soldados corren
      if (ok) { let l = null; const r = await F.botin({ k: f.k, de: sale === undefined ? { x: B.x + 2, y: B.y + 1 } : vpos(v, sale), a: B, n: f.k === 'conquistar' ? v.B[f.v].tr : P.n || 2, c, d, nv: o.lv || 1, sacos: n, lleva, listo, rompe: e ? () => F.rompe(e, casa(B, e)) : f.k === 'arrasar' ? () => {} : null, hecho: () => { if (X.fase) X.fase('golpe'); commit(); if (f.k === 'conquistar') { tapa(f.v, 'sold' + c); wait(200).then(() => { if (!skip) l = rotulo(); }); } } });
        if (f.k === 'conquistar') { await wait(e ? 2000 : 1250); r.entran(); await wait(420); drop(l); } else await wait(f.k === 'arrasar' ? 700 : 350); return; }
      if (f.k === 'saquear') { snd('coin'); await lleva(Array.from({ length: n }, () => ({ x: 0, y: 0 }))); }
      if (f.k === 'conquistar') { await wait(400); commit(); const l = rotulo(); await wait(1700); drop(l); }
      if (f.k === 'arrasar') { await wait(400); snd('derrumbe'); commit(); await wait(1200); }
    },
    async dragon(f, old, v, commit) {
      const from = f.from === undefined ? old.dragon : f.from, b = hpos(v, f.hex), roba = f.victim !== null && f.victim !== undefined; let saco = null;
      const robo = async () => { await wait(520); const l = label({ x: b.x, y: b.y - 1.45 }, f.p, X.isMe(f.victim) ? 'te roba' : (X.isMe(f.p) ? 'robas a ' : 'roba a ') + X.name(f.victim), 1); await fly('i_saco', A(f.victim), A(f.p), { ms: 1000, who: f.p }); await wait(250); drop(l); };
      await dragonFly(from, f.hex, () => { commit(); if (roba) saco = robo(); }, roba ? [[b.x - 1.5, b.y - 1.9, b.x + 1.5, b.y - 1.2]] : [], 1); await (saco || wait(250));
    },
    async event(f, old, v, commit) {
      X.home(); X.pop(X.popHTML(f)); snd('event'); const c = v, g = G(v), caps = Object.keys(v.B).map(Number).filter(x => v.B[x].cap), w = W(), M = mapBox(v), horda = f.k === 'horda', todo = !X.calm && F.lista(['humo'].concat(horda ? ['orco', '=i_saco'].concat(v.players.filter((_, i) => f.gains[i]).map(p => 'tropa' + p.color)) : { sequia: ['bichos'], corderos: ['bichos'], luna: ['=i_mana'], granero: ['=i_trigo'], feria: ['=e_mercado'], tregua: ['tropa2'], caravana: ['carreta'] }[f.k] || []), 2600); await wait(2700); X.pop('');
      if (horda) { // quien tiene tropas tumba al orco y cobra; a los demás les roba
        const L = [], premio = i => Object.keys(f.gains[i] || {})[0], B = v.players.map((q, i) => { const x = caps.filter(x => v.B[x].o === i)[0], y = x === undefined ? Object.keys(v.B).map(Number).filter(x => v.B[x].o === i)[0] : x, p = y !== undefined && vpos(v, y); return p && { x: p.x, y: p.y, i, c: q.color, gana: !!premio(i), roba: Math.max(0, (old.players[i].nHand || 0) - (q.nHand || 0)) }; }).filter(b => b); let faltan = B.length, hecho = 0; const cierra = () => { if (!hecho) { hecho = 1; commit(); } };
        const toca = b => { const p = { x: b.x, y: b.y - .95 }, r = premio(b.i); if (r || b.roba) L.push(chapa(p, b.i, r ? '+1' + pic('i_' + r) : '−' + b.roba + pic('i_saco'), !r, L)); if (r) fly('i_' + r, scr(b), A(b.i), { ms: 950, delay: 250, who: b.i }); if (!--faltan) cierra(); };
        if (await todo) { const q = visto(); await F.horda({ v: [Math.max(q[0], M[0]), Math.max(q[1], M[1]), Math.min(q[2], M[0] + M[2]), Math.min(q[3], M[1] + M[3])], tam: alto(.088), noche: noche(), tierra: y => tierra(v, y), casas: Object.keys(v.B).map(x => vpos(v, +x)), B, toca, lite: X.lite() }); } else { snd('horda'); await wait(500); B.forEach(toca); await wait(1500); } cierra(); await wait(700); L.forEach(drop); return; }
      if (f.k === 'piratas') { // van a por cada barco; el dado de cada uno sale encima
        const l = f.asalto || [], cerca = l.length < 3 && !X.calm, L = [], listo = !X.calm && await F.lista(['humo', '=a_bala'].concat(l.map(q => 'flota' + X.colN(q.o)).filter((q, i, z) => z.indexOf(q) === i)), 4000), toca = q => { if (skip) return; const p = amarre(old, q.v); L.push(chapa({ x: p.x * (cerca ? 1 : .82), y: p.y - .95 }, q.o, (q.sal ? pic('i_canon') : die(q.d)) + (q.h ? ' hundido' : ' a salvo'), q.h, L)); };
        const uno = q => { const p = amarre(old, q.v), c = X.colN(q.o); let e = null; return { a: p, c, f: p.f, h: q.h, sal: q.sal, en: fuera({ x: p.x + (p.x < 0 ? -.6 : .6), y: p.y }, 1.5), can: casa(vpos(v, q.v), 'canon'), tapa: () => { e = tapa(q.v, 'barco' + c); }, ya: () => { if (e && !q.h) { e.style.opacity = ''; tapados.delete(e); } }, toca: () => toca(q) }; };
        if (listo && cerca) for (const q of l) { if (skip) break; const z = uno(q); X.cam([z.a], 5, .9, flotan([z.a, { x: z.a.x + (z.a.x < 0 ? -.9 : .9), y: z.a.y }])); await wait(650); await F.mar.piratas({ cada: 0, tam: 1, l: [z], fin: z.ya }); } // si son pocos, se ven uno a uno y de cerca
        else if (listo) { const T_ = l.map(uno); await F.mar.piratas({ cada: Math.min(450, 2600 / l.length), tam: grande(), l: T_, fin: () => T_.forEach(z => z.ya()) }); } else { snd('horda'); l.forEach(toca); await wait(900); } commit(); destapa(); await wait(1000); L.forEach(drop); X.home(); return; }
      const ve = () => { const q = visto(); return [Math.max(q[0], M[0] - 1.5), Math.max(q[1], M[1] - 1), Math.min(q[2], M[0] + M[2] + 1.5), Math.min(q[3], M[1] + M[3] + 1)]; }, tam = Math.max(1, alto(.05) * .85), quieto = () => { commit(); document.querySelectorAll('#pcs .born').forEach(e => e.classList.remove('born')); }, regala = () => { const q = scr({ x: 0, y: 0 }), j = []; Object.keys(f.gains).forEach(i => Object.keys(f.gains[i]).forEach(r => { for (let n = 0; n < f.gains[i][r]; n++) j.push(fly('i_' + r, q, A(+i), { ms: 900, delay: j.length * 90, who: +i })); })); return all(j); };
      if (f.k === 'caravana') { const y = 1.05 * K; let r = null; if (await todo) { X.cam([{ x: 0, y: y - .4 }], 8, 1.2); await wait(450); await F.ev.caravana({ v: ve(), l: [], y, tam: Math.min(1.7, tam * 1.15), suelta: () => { r = regala().then(commit); } }); await r; X.home(); await wait(200); return; }
        if (X.calm) { await regala(); commit(); await wait(400); return; }
        const a = actor('a_carro', { x: -w[0] / 2 - 1.5, y: 1.2 }, 2.6, { base: .8 }); await a.to({ x: 0, y: .9 }, 1700, { ease: 'ease-out' }); await regala(); commit(); await a.to({ x: w[0] / 2 + 2, y: 1.2 }, 1500, { ease: 'ease-in' }); a.gone(); return; }
      if (f.k === 'tormenta') { const l = c.hexes.map((h, i) => i).filter(i => c.hexes[i].t === 'bosque'); quieto(); if (await todo && l.length) await F.tormenta({ O: { x: 0, y: 0 }, w: M[2], h: M[3], l: l.map(i => hpos(v, i)), noche: noche(), fogonazo }); else { snd('rayo'); await wait(1200); } return; }
      if (f.k === 'levas') { const l = caps.filter(x => !old.B[x] || old.B[x].tr < v.B[x].tr); if (l.length) await marchan(l.map((x, i) => ({ de: lado(v, vpos(v, x)), a: junto(vpos(v, x)), c: X.colN(v.B[x].o), en: i * .07 })), commit, .5, alto(.06)); else commit(); const L = []; if (l.length) snd('build', 'tropa'); l.forEach(x => { const p = vpos(v, x); L.push(chapa({ x: p.x, y: p.y - .95 }, v.B[x].o, '+1' + pic('i_sold' + X.colN(v.B[x].o)), 0, L)); burst('gold', scr(p)); }); await wait(l.length ? 1100 : 200); L.forEach(drop); return; }
      if (f.k === 'vuelo') { await dragonFly(f.from === undefined ? old.dragon : f.from, f.hex, commit, [], 1); await wait(300); return; }
      const casi = EVENTS[f.k].no || EVENTS[f.k].x2, ev = { eclipse: 'eclipse', luna: 'luna', corderos: 'corderos', granero: 'bienes', sequia: 'plaga' }[f.k];
      const cerca = P => { const q = visto(), a = Math.min((q[2] - q[0]) / 2, X.big && window.innerWidth > 900 ? 5.2 : 3.4), b = a * (q[3] - q[1]) / (q[2] - q[0]) * .8; let m = null, n = -1; P.forEach(p => { const t = P.reduce((t, r) => { const x = Math.abs(r.x - p.x) / a, y = Math.abs(r.y - p.y) / b; return t + (x < .9 && y < .9 ? 1.5 - x * .3 - y * .3 : 0); }, 0); if (t > n) { n = t; m = p; } }); if (m) X.cam([m], 8, 1.2); return wait(m ? 520 : 0); }; // se acerca a donde hay más
      if (ev && await todo) { await cerca(g.hexes.map((h, i) => i).filter(i => TERR[v.hexes[i].t] === casi).map(i => hpos(v, i))); const q = ve(), l = g.hexes.map((h, i) => i).filter(i => TERR[v.hexes[i].t] === casi), dentro = l.map(i => hpos(v, i)).filter(p => p.x > q[0] - .6 && p.x < q[2] + .6 && p.y > q[1] - .6 && p.y < q[3] + .6); await F.ev[ev]({ v: q, l: dentro, ficha: X.tele() ? 1 : .893, tam: ev === 'corderos' ? Math.min(2.1, Math.max(1.75, tam * 1.35)) : Math.min(1.5, tam), noche: noche(), hecho: () => { quieto(); if (EVENTS[f.k].x2) l.forEach(i => X.glow(i)); } }); X.home(); await wait(250); return; }
      if (['eclipse', 'luna', 'corderos', 'granero', 'sequia'].indexOf(f.k) >= 0) { commit(); if (f.k === 'corderos') snd('oveja'); if (f.k === 'luna' || f.k === 'eclipse') snd('magia'); const r = EVENTS[f.k].no || EVENTS[f.k].x2; g.hexes.forEach((h, i) => { if (TERR[v.hexes[i].t] === r) { if (EVENTS[f.k].x2) { X.glow(i); burst(f.k === 'luna' ? 'magic' : 'gold', scr(hpos(v, i)), { n: 9 }); } else burst('smoke', scr(hpos(v, i)), { n: 5 }); } }); await wait(900); return; }
      if (f.k === 'feria' || f.k === 'tregua') { if (f.k === 'feria') burst('conf', mapMid(.35), { u: 110 }); if (await todo) { const l = (f.k === 'feria' ? caps : Object.keys(v.B)).map(x => vpos(v, +x)); await cerca(l); commit(); await F.ev[f.k]({ v: ve(), l, tam: Math.min(1.5, tam) }); X.home(); await wait(250); return; } }
      await regala(); commit(); if (f.k === 'feria' || f.k === 'tregua') await wait(700);
    },
    async play(f, old, v, commit) {
      if (f.k === 'gigante') return SC.gigante(f, old, v, commit);
      X.pop(X.popHTML(f)); snd('papel'); await wait(1900); X.pop('');
      if (f.k === 'mercenarios') { const p = vpos(v, f.v), n = Math.max(1, v.B[f.v].tr - (old.B[f.v] ? old.B[f.v].tr : 0)), c = X.colN(v.B[f.v].o), q = lado(v, p), j = junto(p); X.cam([p], 5); await wait(350); await marchan(Array.from({ length: Math.min(2, n) }, (_, i) => ({ de: { x: q.x + i * .42, y: q.y - i * .16 }, a: { x: j.x + (n > 1 ? .26 * i - .13 : 0), y: j.y + .05 * i }, c, en: i * .12 })), commit, .5); burst('gold', scr(p)); snd('build', 'tropa'); const l = label({ x: p.x, y: p.y - .95 }, f.p, n > 1 ? '+2 tropas' : '+1 tropa', !X.calm); await wait(1000); drop(l); }
      else if (f.k === 'traicion') { const p = vpos(v, f.v), q = vpos(v, f.to), c = X.colN(f.p), d = X.colN(f.who); let l = null; const se = z => { l = label({ x: z.x, y: z.y - .85 }, f.p, '¡Cambia de bando!', !X.calm); }; const e = estorba(v, p), sale = [[.75, .75], [-.75, .8], [.95, .35], [-1, .4], [.3, 1.05], [-.4, 1.1]].sort((a, b) => e(a[0], a[1]) + e(a[0] * .6, a[1] * .7) - e(b[0], b[1]) - e(b[0] * .6, b[1] * .7))[0]; vela(v, p); X.cam([{ x: p.x, y: p.y + .2 }], 4, .9); await wait(450);
        if (!X.calm && await F.lista(['humo', 'tropa' + c, 'tropa' + d])) { if (v.B[f.v].tr < 1) tapaTropa(f.v, d); await F.mar.cambia({ m: { x: p.x + sale[0], y: p.y + sale[1] * K }, anda: () => { if (skip) return; drop(l); l = null; X.cam([p, q], 5.5, .95); }, de: junto(p), a: junto(q), c, d, tela: X.col(f.who).c, se, hecho: commit }); } else { commit(); snd('magia'); se(p); await wait(1000); } burst('gold', scr(q)); snd('build', 'tropa'); if (l) drop(l); l = label({ x: q.x, y: q.y + .1 - .95 }, f.p, '+1 tropa', !X.calm); await wait(900); drop(l); }
      else if (f.k === 'rayo') { const p = vpos(v, f.v), b = v.B[f.v], n = Math.max(1, (old.B[f.v] ? old.B[f.v].tr : 1) - b.tr), c = X.colN(b.o), dice = () => label({ x: p.x, y: p.y - (X.calm ? .95 : 1.15) }, b.o, (X.isMe(b.o) ? 'pierdes ' : 'pierde ') + n + (n > 1 ? ' tropas' : ' tropa'), !X.calm); let l = null; vela(v, p); X.cam([{ x: p.x + .15, y: p.y + .1 }], 4, .95); await wait(400);
        if (!X.calm && await F.lista(['humo', 'torre', 'tropa' + c])) { if (!b.tr) tapa(f.v, 'sold' + c); await F.fulmina({ p, n, c, queda: b.tr > 0, noche: noche(), fogonazo, hecho: () => { commit(); wait(500).then(() => { if (!skip) l = dice(); }); } }); } else { snd('rayo'); commit(); l = dice(); await wait(1500); } drop(l); }
      else if (f.k === 'incendio') { const q = old.E[f.e], R = q === undefined ? null : camino(old, f.e), E = G(v).edges[f.e], a = vpos(v, E.a), b = vpos(v, E.b), m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, dice = () => (q === undefined ? null : label({ x: m.x, y: m.y - .75 }, q, X.isMe(q) ? 'pierdes un camino' : 'pierde un camino', !X.calm)); let l = null; vela(v, m); X.cam([{ x: m.x, y: m.y + .1 }], 4, .95); await wait(400);
        if (R && !X.calm && await F.lista(['humo', '=' + R.n])) { // la antorcha viene de la aldea más cercana de quien juega la carta, y prende por ese lado
          const de = Object.keys(v.B).map(Number).filter(x => v.B[x].o === f.p).map(x => vpos(v, x)).sort((x, y) => dirOf(m, x).l - dirOf(m, y).l)[0] || { x: m.x - 2, y: m.y + 1 }, da = dirOf(a, de).l < dirOf(b, de).l, g = G(v), codos = [E.a, E.b].filter(x => !old.B[x] && !g.verts[x].e.some(e => v.E[e] === q)); // los codos que se queda sin camino también arden
          await F.incendio({ a: da ? a : b, b: da ? b : a, casa: (da ? [E.a, E.b] : [E.b, E.a]).map(x => !!old.B[x]), de, pinta: c => R.pinta(c, F.dibujo('=' + R.n), codos.map(x => vpos(v, x))), tapa: () => ['ra', 'rb', 'rc', 'rd'].map(k => k + R.clave).concat(codos.map(x => 'rj' + x + '_' + q)).forEach(k => { const e = document.querySelector('#pcs [data-k="' + k + '"]'); if (e) { e.style.opacity = 0; tapados.add(e); } }), hecho: () => { commit(); l = dice(); } });
        } else { snd('fuego'); await wait(500); commit(); l = dice(); await wait(1300); } drop(l); }
      else if (f.k === 'espia') { // el encapuchado va a la aldea de su víctima, coge el saco y vuelve
        const B = Object.keys(v.B).map(Number), de = B.filter(x => v.B[x].o === f.p), a = B.filter(x => v.B[x].o === f.who).map(x => [x, de.reduce((m, y) => { const l = dirOf(vpos(v, x), vpos(v, y)).l; return l < m[1] ? [y, l] : m; }, [-1, 1e9])]).sort((x, y) => x[1][1] - y[1][1])[0], n = Math.max(1, Math.min(2, (old.players[f.who].nHand || 0) - (v.players[f.who].nHand || 0)) || 2), lleva = q => all(Array.from({ length: n }, (_, i) => fly('i_saco', q, A(f.p), { ms: 1000, delay: i * 160, who: f.p }))).then(commit), c = X.colN(f.p);
        if (!a || a[1][0] < 0) { await lleva(A(f.who)); return; } const p = vpos(v, a[1][0]), q = vpos(v, a[0]), d = dirOf(q, p), m = Math.min(1.1, d.l / 2); vela(v, q); X.cam([{ x: q.x + d.x * m, y: q.y + d.y * m + .15 }], 4.6, .95); await wait(400);
        if (!X.calm && await F.lista(['humo', 'ladron' + c])) { let r = null, l = null; await F.ev.espia({ de: p, a: q, c, saca: () => { l = label({ x: q.x, y: q.y - .75 }, f.who, X.isMe(f.who) ? 'te roban' : 'le roban ' + n, 1); snd('coin'); }, vuelto: z => { r = lleva(scr(z)); } }); await r; drop(l); } else { snd('coin'); await lleva(scr(q)); } }
      else if (f.k === 'escudo') { const m = Object.keys(v.B).map(Number).filter(x => v.B[x].o === f.p).map(x => vpos(v, x)); X.cam(m, 7, 1, m.map(p => [p.x - .85, p.y - .85, p.x + .85, p.y + .85])); await wait(620); if (!X.calm && await F.lista(['humo'])) await F.ev.escudo({ v: visto(), l: m, hecho: commit }); else { commit(); m.forEach(p => burst('magic', scr(p))); snd('magia'); await wait(900); } }
      else if (f.k === 'cosecha') { // en la tele no se dice qué ha cogido: salen dos sacos. En la partida contra bots, lo de cada uno se ve en su mano
        const g = G(v), M0 = old.players[f.p].hand, M1 = v.players[f.p].hand, res = M0 && M1 ? RES.reduce((l, r) => l.concat(Array.from({ length: Math.max(0, M1[r] - M0[r]) }, () => r)), []).slice(0, 2) : [], mias = Object.keys(v.B).map(Number).filter(x => v.B[x].o === f.p), cerca = [].concat.apply([], mias.map(x => g.verts[x].h)).filter((h, i, l) => l.indexOf(h) === i && TERR[v.hexes[h].t]), pega = h => Math.min.apply(null, mias.map(x => dirOf(hpos(v, h), vpos(v, x)).l)), l = [];
        [0, 1].forEach(i => { const r = res[i], h = (r ? v.hexes.map((h, k) => k).filter(k => TERR[v.hexes[k].t] === r).sort((a, b) => pega(a) - pega(b)) : cerca).filter(h => l.indexOf(h) < 0)[0]; if (h !== undefined) l.push(h); }); const im = l.map((_, i) => (res[i] ? 'i_' + res[i] : 'i_saco')), P = l.map(h => hpos(v, h));
        if (P.length === 2 && !X.calm && await F.lista(['humo', 'torre'].concat(im.map(x => '=' + x)))) { X.cam(P, 5.5, .8, P.map(p => [p.x - .9, p.y - 1.3, p.x + .9, p.y + .9])); await wait(520); l.forEach(h => X.glow(h)); await F.ev.cosecha({ v: visto(), l: P, im, tam: 1.15, lleva: (i, q) => fly(im[i], scr(q), A(f.p), { ms: 850, who: f.p }) }); } else await all([0, 1].map(i => fly('i_saco', mapMid(.5), A(f.p), { delay: i * 160, who: f.p }))); commit(); }
      else commit();
    },
    async gigante(f, old, v, commit) { // sale junto al asentamiento del equipo más cercano, cruza el mapa y revienta la fortaleza. En la repetición solo se ve el final
      const corto = X.repite(), c = X.colN(f.p), d = X.colN(f.who), k = 'gigante' + c, e = f.broke && F.hay(f.broke) ? f.broke : null, todo = X.calm ? false : F.lista([k, '=fort' + d, 'torre', 'muralla', 'tropa' + d].concat(e || []), 6000); if (!corto) { X.pop(X.popHTML(f)); snd('papel'); if (todo) todo.then(() => F.contorno(k)); await wait(2300); X.pop(''); }
      const B = vpos(v, f.v), Q = f.from === undefined ? { x: B.x - 3, y: B.y } : vpos(v, f.from), libre = estorba(old, { x: 0, y: 0 }), nota = (x, y) => libre(x, y / K); let l = null, hecho = 0; const pierde = () => label({ x: B.x, y: B.y - (X.calm ? .95 : 1.25) }, f.who, X.isMe(f.who) ? 'pierdes una fortaleza' : 'pierde una fortaleza', !X.calm), cae = () => { if (hecho) return; hecho = 1; if (X.fase) X.fase('golpe'); commit(); if (!skip) l = pierde(); };
      if (X.isMe(f.p) || X.isMe(f.who)) buzz([80, 60, 80, 60, 300]);
      if (X.calm || !(await todo) || skip) { X.cam([B], 5); await wait(500); snd('derrumbe'); shake(2); cae(); burst('dust', scr(B)); await wait(1700); drop(l); F.suelta(k); return; }
      const s = B.x >= Q.x ? 1 : -1, sale = [[.98, .3], [.7, .95], [0, 1.15], [-.98, .3], [-.7, .95]].map((q, i) => ({ x: Q.x + s * q[0], y: Q.y + q[1] * K, n: i * .22 })).sort((a, b) => nota(a.x, a.y) + a.n - nota(b.x, b.y) - b.n)[0], golpea = [-s, s].map((q, i) => [.22, .42, .05].map((y, j) => ({ x: B.x + q * F.BRAZO, y: B.y + y * K, n: i * .7 + j * .1 }))).reduce((a, b) => a.concat(b)).sort((a, b) => nota(a.x, a.y) + a.n - nota(b.x, b.y) - b.n)[0], caja = p => [p.x - 1.1, p.y - 2.35, p.x + 1.1, p.y + .5], m = { x: (golpea.x + B.x) / 2, y: B.y - .35 };
      vela(old, B); if (corto) X.cam([m], 4.6, .9); else { X.cam([{ x: sale.x, y: sale.y - .7 }], 4.6, .9); await wait(450); }
      await F.gigante({ de: Q, a: B, P0: { x: sale.x, y: sale.y }, P1: { x: golpea.x, y: golpea.y }, c, d, m: f.m || 0, coste: nota, corto, anda: P => { if (!corto && !skip) X.cam([P[0], P[P.length - 1]], 6, .9, [caja(P[0]), caja(P[P.length - 1])]); }, llega: () => { if (!skip) X.cam([m], 4.9, .95, [caja(golpea), [B.x - 1, B.y - 1.2, B.x + 1, B.y + 1]]); },
        tapa: () => { tapa(f.v, 'fort' + d); if (f.m) tapaTropa(f.v, d); }, golpe: n => { fogonazo(n === 1 ? .2 : .42, n === 1 ? 180 : 380); if (n === 2) { cae(); if (e) F.rompe(e, casa(B, e), {}); } } });
      cae(); await wait(corto ? 100 : 350); drop(l); F.suelta(k);
    },
    async mission(f) { X.pop(X.popHTML(f)); snd('premio', 5); burst('conf', mapMid(.35), { u: 120 }); await wait(2300); X.pop(''); },
    async title(f) { X.pop(X.popHTML(f)); snd('premio', 4); burst('conf', mapMid(.35), { u: 120 }); await wait(2100); X.pop(''); },
    async win(f, old, v) {
      const caps = Object.keys(v.B).map(Number).filter(x => v.B[x].cap && ally(v, v.B[x].o, f.p)).sort((a, b) => (v.B[b].o === f.p) - (v.B[a].o === f.p)), C = caps.map(x => { const p = vpos(v, x); return { x: p.x, y: p.y, c: X.colN(v.B[x].o), nv: v.B[x].lv }; }); let n = null; X.victoria();
      if (X.calm || !C.length || !(await F.lista(['humo', 'dragon', '=i_coronaxl'].concat(C.map(p => 'tropa' + p.c)), 900))) { X.home(); X.pop(X.popHTML(f)); for (let i = 0; i < 6; i++) { const m = mapMid(rnd(.2, .5)); burst('conf', { x: m.x + rnd(-.3, .3) * window.innerWidth, y: m.y }, { u: 130 }); await wait(520); } X.pop(''); return; }
      const uno = C.length === 1, foco = C.map(p => ({ x: p.x, y: p.y + (uno ? .1 : 0) })), D = hpos(v, v.dragon), rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)).join(','), mira = k => { if (!skip) X.cam([{ x: C[k].x, y: C[k].y + .1 }], uno ? 3.6 : 4, 1); }; X.cine(true);
      const ys = foco.map(p => p.y), abre = () => X.cam(uno ? foco : foco.concat({ x: foco[0].x, y: Math.max.apply(null, ys) + .22 * (Math.max.apply(null, ys) - Math.min.apply(null, ys)) + .8 }), uno ? 6.2 : 6.5, uno ? 1 : .8); abre(); const m = box($('map')), q0 = X.cuadro(), s = Math.min(m.width / q0[2], m.height / q0[3]), V0 = [q0[0] + q0[2] / 2 - m.width / s / 2, q0[1] + q0[3] / 2 - m.height / s / 2, q0[0] + q0[2] / 2 + m.width / s / 2, q0[1] + q0[3] / 2 + m.height / s / 2]; // cómo se verá al abrirse, para que los fuegos llenen el cielo
      mira(0); await wait(650);
      try { await F.fiesta({ C, v: V0, tam: uno ? 1 : tope1(m.height * .075 / (s * .62)), colores: Array.from(new Set(caps.map(x => X.col(v.B[x].o).c))), luz: rgb(X.col(f.p).c), dragon: { x: D.x, y: D.y + DRAG.y * K }, noche: noche(), oscuro: ['tormenta', 'eclipse', 'luna'].indexOf(v.event) >= 0, mira, corona: k => tapa(caps[k], 'corona'), rotulo: () => { const m = $('map'); if (!m || skip) return; mk('gana', pic('i_coronaxl') + '<b>' + X.titulo(f) + '</b>', m); snd('win'); burst('conf', mapMid(.3), { u: 120 }); }, lejos: () => { if (!skip) abre(); } }); } finally { X.cine(false); }
    },
  };
  return {
    has: t => !!SC[t], preload: () => preload(['a_carro', 'a_espia', 'i_saco', 'i_carta', 'i_dragon'].concat([0, 1, 2, 3, 4, 5, 6, 7].map(i => 'i_sold' + i), ['madera', 'piedra', 'trigo', 'oveja', 'mana'].map(r => 'i_' + r))).then(() => { const v = X.mapa(); F.prepara(v && v.players ? v.players.map(p => p.color) : [], v && v.B ? Object.keys(v.B).map(k => v.B[k].e).concat(X.lite() ? [] : Object.keys(EDIF)).filter((e, i, l) => e && l.indexOf(e) === i) : []); }),
    async run(f, old, v, commit) { skip = false; corre = true; V = v; let done = false; const pelea = f.type === 'combat' || f.type === 'naval' || f.type === 'shot' || f.type === 'dragon' || (f.type === 'event' && (f.k === 'horda' || f.k === 'piratas')), claro = on => { const m = $('map'); if (m && (pelea || f.type === 'loot' || f.type === 'play' || f.type === 'build' || f.k === 'vuelo')) m.classList.toggle('claro', on); }; if (pelea) X.lucha(1); claro(true); // la niebla se aparta mientras hay acción
      const c = () => { if (!done) { done = true; commit(); } }; try { await SC[f.type](f, old, v, c); } catch (e) { if ($('world')) console.warn('escena', f.type, e); } finally { if (pelea) X.lucha(-1); claro(false); if (skip) F.corta(); destapa(); desvela(); Array.from(live).forEach(e => { if (!e.classList.contains('rib') && !e.classList.contains('tabla')) drop(e); }); nohud(); X.pop(''); X.dragon(true); skip = corre = false; } return done; }, // el polvo que quede en el aire se va solo
    respira: ms => { skip = false; return ms > 0 ? new Promise(r => { const o = { r: () => { clearTimeout(o.t); pend.delete(o); r(); } }; o.t = setTimeout(o.r, ms); pend.add(o); }) : Promise.resolve(); }, // una pausa que también se puede saltar
    skip() { skip = true; Array.from(pend).forEach(o => o.r()); P = []; },
    clear() { skip = true; F.corta(); Array.from(pend).forEach(o => o.r()); Array.from(live).forEach(drop); P = []; },
  };
}
