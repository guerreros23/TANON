// El espectáculo: cámara, soldados que marchan, dragón que vuela, edificios que caen y recursos que viajan a cada jugador.
import { G, RES, TERR, EVENTS, EDIF, GUN_HIT, GUN_WALL } from './engine.js';
import { art, pic, icon, die, vpos, hpos, world, preload, SPOT, DRAG, K, H } from './map.js';
import { makeAnima } from './anima.js';
import { play as snd, buzz } from './fx.js';
import { shotLine } from './rules.js';
const $ = id => document.getElementById(id);
const rnd = (a, b) => a + Math.random() * (b - a);

export function makeShow(X) { // X: unit, speed, cam, anchor, name, col, pop, card, glow
  let skip = false; const pend = new Set(), live = new Set();
  const S = () => X.speed();
  const wait = ms => (skip ? Promise.resolve() : new Promise(r => { const o = { r: () => { clearTimeout(o.t); pend.delete(o); r(); } }; o.t = setTimeout(o.r, ms * S()); pend.add(o); }));
  const anim = (el, kf, ms, o) => new Promise(r => {
    o = o || {}; if (skip || !el.animate) return r(); let a; try { a = el.animate(kf, { duration: Math.max(1, ms * S()), delay: (o.delay || 0) * S(), easing: o.ease || 'ease-in-out', iterations: o.n || 1, fill: o.keep === false ? 'none' : 'both', composite: 'replace' }); } catch (e) { return r(); }
    const p = { r: () => { pend.delete(p); try { a.finish(); } catch (e) {} r(); } }; a.onfinish = () => { pend.delete(p); r(); }; pend.add(p);
  });
  const film = (ms, fn) => new Promise(r => { // llama a fn(ms pasados) en cada cuadro
    if (skip) { fn(ms); return r(); } const k = S(); let t0 = 0, id = 0; const o = { r: () => { cancelAnimationFrame(id); clearTimeout(o.t); pend.delete(o); r(); } }, paso = now => { if (!t0) t0 = now; const t = Math.min(ms, (now - t0) / k); fn(t); if (t >= ms) o.r(); else id = requestAnimationFrame(paso); };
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
      async to(q, ms, k) { k = k || {}; const A = T(pos), B = T(q), jobs = [anim(d, [{ transform: A }, { transform: B }], ms, { ease: k.ease || 'linear', delay: k.delay })]; pos = q; const h = k.arc || 0, st = Math.max(1, Math.round(ms / 270));
        if (h) { const kf = []; for (let i = 0; i <= 12; i++) kf.push({ transform: 'translateY(' + (-Math.sin(Math.PI * i / 12) * h * u).toFixed(1) + 'px) scale(' + (1 + .35 * Math.sin(Math.PI * i / 12)).toFixed(3) + ')' + fl }); jobs.push(anim(im, kf, ms, { ease: 'linear', delay: k.delay })); }
        else if (k.hop !== false) jobs.push(anim(im, [{ transform: 'translateY(0) rotate(-5deg)' + fl }, { transform: 'translateY(-13%) rotate(0deg)' + fl }, { transform: 'translateY(0) rotate(5deg)' + fl }, { transform: 'translateY(-13%) rotate(0deg)' + fl }, { transform: 'translateY(0) rotate(-5deg)' + fl }], ms / st, { n: st, ease: 'ease-out', delay: k.delay, keep: false }));
        await all(jobs); d.style.transform = B; },
      hit: dir => anim(im, [{ transform: 'translate(0,0)' + fl }, { transform: 'translate(' + (dir.x * 26) + '%,' + (dir.y * 26 - 8) + '%) rotate(' + (dir.x * 16) + 'deg)' + fl }, { transform: 'translate(0,0)' + fl }], 320, { keep: false }),
      die: async dir => { await anim(im, [{ transform: 'translate(0,0) rotate(0)' + fl, opacity: 1 }, { transform: 'translate(' + (dir.x * 90) + '%,-70%) rotate(' + (dir.x >= 0 ? 200 : -200) + 'deg)' + fl, opacity: 1, offset: .55 }, { transform: 'translate(' + (dir.x * 140) + '%,20%) rotate(' + (dir.x >= 0 ? 330 : -330) + 'deg) scale(.7)' + fl, opacity: 0 }], 700, { ease: 'ease-out' }); drop(d); },
      cheer: () => anim(im, [{ transform: 'translateY(0)' + fl }, { transform: 'translateY(-28%)' + fl }, { transform: 'translateY(0)' + fl }], 300, { n: 3, ease: 'ease-out', keep: false }),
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
    spark: { n: 16, c: ['#fff6c8', '#ffd257', '#ffffff'], sp: 3.2, g: 3, life: 420, s: .035, t: 'line' }, fire: { n: 5, c: ['#ff9a1a', '#ffce3a', '#ff5a12'], sp: .4, g: -1.9, life: 620, s: .15, t: 'glow' },
    magic: { n: 22, c: ['#b89bff', '#7fd8ff', '#ffffff'], sp: 1.6, g: -.5, life: 900, s: .05, t: 'glow' }, conf: { n: 70, c: ['#ffcb5c', '#e5383b', '#3f7cf4', '#27d6c5', '#ff76bd', '#f7f0df'], sp: 4.2, g: 4.4, life: 1900, s: .09, t: 'rect' }, gold: { n: 14, c: ['#ffe9a0', '#ffcb5c'], sp: 1.7, g: 2.4, life: 650, s: .05, t: 'glow' },
    boom: { n: 26, c: ['#fff3b0', '#ffc93a', '#ff8a1a', '#ff5212'], sp: 3, g: -.4, life: 640, s: .27, t: 'glow' }, chunk: { n: 14, c: ['#8a6a48', '#6b4d33', '#b7a58c', '#4d443c'], sp: 3.6, g: 7, life: 900, s: .11, t: 'rect' }, trail: { n: 1, c: ['#8b837b', '#a49c94'], sp: .1, g: -.25, life: 620, s: .1, t: 'puff' },
  };
  function tick(t) {
    raf = 0; const dt = Math.min(50, t - (lastT || t)) / 1000; lastT = t; cv = $('fxc'); if (!cv) { P = []; return; } cx = cv.getContext('2d'); const w = window.innerWidth, h = window.innerHeight; if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } cx.clearRect(0, 0, w, h);
    P = P.filter(q => (q.l -= dt * 1000) > 0);
    P.forEach(q => {
      const a = q.l / q.life; if (q.t === 'bolt') { cx.globalAlpha = Math.min(1, a * 2); cx.globalCompositeOperation = 'lighter'; [[q.s * 3, 'rgba(120,170,255,.5)'], [q.s, '#fff']].forEach(z => { cx.lineWidth = z[0]; cx.strokeStyle = z[1]; cx.beginPath(); q.pts.forEach((b, i) => cx[i ? 'lineTo' : 'moveTo'](b[0], b[1])); cx.stroke(); }); return; }
      q.vy += q.g * dt; q.vx *= 1 - q.f * dt; q.vy *= 1 - q.f * dt; q.x += q.vx * dt; q.y += q.vy * dt; cx.fillStyle = cx.strokeStyle = q.c;
      if (q.t === 'puff') { cx.globalCompositeOperation = 'source-over'; cx.globalAlpha = a * .55; cx.beginPath(); cx.arc(q.x, q.y, q.s * (1.9 - a), 0, 7); cx.fill(); }
      else if (q.t === 'glow') { cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = a * .75; cx.beginPath(); cx.arc(q.x, q.y, q.s * (.35 + a), 0, 7); cx.fill(); }
      else if (q.t === 'line') { cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = a; cx.lineWidth = q.s; cx.beginPath(); cx.moveTo(q.x, q.y); cx.lineTo(q.x - q.vx * .045, q.y - q.vy * .045); cx.stroke(); }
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
  function bolt(p) { const q = scr(p), pts = [[q.x + q.u * 1.4, q.y - q.u * 7]]; for (let i = 1; i < 9; i++) pts.push([q.x + q.u * 1.4 * (1 - i / 9) + rnd(-.45, .45) * q.u, q.y - q.u * 7 * (1 - i / 9)]); pts.push([q.x, q.y]); if (!skip) { P.push({ t: 'bolt', pts, s: Math.max(2, q.u * .05), l: 330, life: 330 }); go(); } const m = $('map'); if (m) { const f = mk('flashw', '', m); anim(f, [{ opacity: .85 }, { opacity: 0 }], 380).then(() => drop(f)); } burst('spark', q, { n: 26 }); }
  let temblor = { k: 0, t: 0, id: 0 }; const shake = k => { // temblor que se va apagando; uno flojo no corta a otro más fuerte
    k = k || 1; const now = Date.now(); if (skip || X.calm || !$('actors') || (now < temblor.t && k < temblor.k * .7)) return;
    const ms = 260 + 170 * k, z = k * .0085 * Math.min(window.innerWidth, window.innerHeight) / X.zoom(), n = 11, g = rnd(0, 6), l = ['actors', 'board', 'ter'].map($).filter(e => e), id = temblor.id + 1; temblor = { k, t: now + ms * S() * .5, id };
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
  const side = (i, n, right) => '<div class="sd ' + (right ? 'r' : '') + '" style="--c:' + (i === null ? '#c3202f' : X.col(i).c) + '">' + (i === null ? pic('i_dragon') : pic('i_sold' + X.colN(i))) + '<div><small>' + (i === null ? 'Dragón' : X.name(i)) + '</small><span><u>' + n + '</u>' + (i === null ? '' : ' + <s></s>') + '</span></div><b></b></div>';
  function vsBar(i, a, j, d) { const h = $('hud'); h.innerHTML = '<div class="lt">' + side(i, a) + '<em>' + icon('espadas') + '</em>' + side(j, d, 1) + '<p></p></div>'; return h.firstChild; }
  function gunBar(f) { // quién dispara, el dado y a quién
    const h = $('hud'), who = (i, t, right) => '<div class="sd ' + (right ? 'r' : '') + '" style="--c:' + X.col(i).c + '">' + pic('i_sold' + X.colN(i)) + '<div><small>' + X.name(i) + '</small><span>' + t + '</span></div></div>', need = GUN_HIT + (f.wall ? GUN_WALL : 0);
    h.innerHTML = '<div class="lt gun">' + who(f.p, 'Cañón') + '<em><s></s></em>' + who(f.def, f.wall ? 'Muralla' : f.m + (f.m === 1 ? ' tropa' : ' tropas'), 1) + '<p>Acierta con un ' + need + ' o más</p></div>'; return h.firstChild;
  }
  const bajo = (a, b) => [a, b, { x: (a.x + b.x) / 2, y: Math.max(a.y, b.y) + 1.5 }]; // encuadre que deja sitio al cartel de abajo
  const nohud = () => { const h = $('hud'); if (h) h.innerHTML = ''; };

  const dirOf = (a, b) => { const x = b.x - a.x, y = b.y - a.y, l = Math.hypot(x, y) || 1; return { x: x / l, y: y / l, l }; };
  const form = (c, d, n, back) => Array.from({ length: n }, (_, i) => { const row = Math.floor(i / 3), k = i % 3 - (Math.min(3, n - row * 3) - 1) / 2; return { x: c.x - d.x * (back + row * .38) - d.y * k * .44, y: c.y - d.y * (back + row * .38) + d.x * k * .44 }; });

  async function march(f, B, m, enemy) { // devuelve los soldados colocados frente al objetivo
    const c = X.colN(V.B[f.from].o), Q = vpos(V, f.from), d = dirOf(Q, B), n = Math.min(6, f.n || 1), goal = form(B, d, n, enemy === 'dragon' ? 1.15 : .8), ini = form(Q, d, n, .05);
    const at_ = ini.map((p, i) => actor('i_sold' + c, p, .72, { flip: d.x < -.15 })), df = m ? form({ x: B.x - d.x * .2, y: B.y - d.y * .2 }, { x: -d.x, y: -d.y }, Math.min(5, m), -.12).map(p => actor('i_sold' + X.colN(f.def), p, .72, { flip: d.x > .15 })) : [];
    snd('marcha'); const ms = 700 + d.l * 330; await all(at_.map((a, i) => a.to(goal[i], ms, { delay: i * 70 }))); return { at: at_, df, d };
  }
  const F = makeAnima(X, { film, wait, at, snd, shake, para: () => skip, pon: e => { live.add(e); $('actors').appendChild(e); }, quita: drop });
  async function dragonFly(from, to, toca, mas) { // toca: lo que pasa al pisar la casilla nueva; mas: otros recuadros que se tienen que ver
    const pie = h => { const p = hpos(V, h); return { x: p.x, y: p.y + DRAG.y * K }; }, a = pie(from), b = pie(to), L = F.cajas(a, b); X.cam([hpos(V, from), hpos(V, to)], 6, 1, L && L.concat(mas || [])); await wait(280); if (!X.calm && await F.lista(['dragon'])) { X.dragon(false); return F.vuela(a, b, { toca, suelta: () => X.dragon(true) }); }
    const ve = (p, de, hasta, ms) => { const k = actor('dragon', p, 2.7 * DRAG.s, { base: .5 + .45 * H / 2.7, cls: 'fijo' }); return anim(k.el, [{ opacity: de }, { opacity: hasta }], ms).then(() => k.gone()); }; // sin movimiento: se desvanece en un sitio y aparece en el otro
    X.dragon(false); await ve(a, 1, 0, 400); if (toca) toca(); snd('dragon'); await ve(b, 0, 1, 500); X.dragon(true);
  }
  const casa = p => ({ x: p.x + SPOT.e.x, y: p.y + SPOT.e.y + .05 }); // el pie del edificio especial de una esquina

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
      const E = f.e !== undefined ? G(v).edges[f.e] : null, a = E && vpos(v, E.a), b = E && vpos(v, E.b), p = E ? { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } : vpos(v, f.v), setup = old.phase === 'setup';
      const n = { camino: 'Camino', aldea: v.B[f.v] && v.B[f.v].cap ? 'Capital' : 'Aldea', fortaleza: 'Fortaleza', tropa: 'Nueva tropa' }[f.k] || EDIF[f.k].n; X.cam([p], X.big ? 8 : 7); await wait(setup ? 250 : 500);
      if (f.k === 'tropa') { const s = actor('i_sold' + X.colN(f.p), { x: p.x - 1.5, y: p.y + .5 }, .72); await s.to({ x: p.x + SPOT.s.x, y: p.y + SPOT.s.y }, 750); commit(); s.gone(); burst('gold', scr(p)); snd('build', 'tropa'); } else { commit(); await wait(E ? 160 : 300); burst('dust', scr(p), { n: E ? 10 : 22 }); if (!E) shake(f.k === 'fortaleza' ? 1.1 : .5); snd('build', f.k); if (f.k === 'templo' || f.k === 'torre') burst('magic', scr({ x: p.x + SPOT.e.x, y: p.y })); if (f.k === 'canon') burst('gold', scr({ x: p.x + SPOT.e.x, y: p.y + SPOT.e.y })); if (f.k === 'fortaleza') burst('gold', scr(p), { n: 20 }); }
      const l = label({ x: p.x, y: p.y - (f.k === 'fortaleza' ? 1.05 : E ? .5 : .8) }, f.p, n); await wait(setup ? 600 : 1150); drop(l);
    },
    async start(f, old, v, commit) { // lo que dan las casillas de una aldea recién fundada
      commit(); const l = G(v).verts[f.v].h.map(h => [h, TERR[v.hexes[h].t]]).filter(x => x[1]); l.forEach(x => X.glow(x[0])); await wait(250); await all(l.map((x, i) => fly('i_' + x[1], scr(hpos(v, x[0])), A(f.p), { delay: i * 130, who: f.p })));
    },
    async shot(f, old, v, commit) {
      const Q = vpos(v, f.from), B = vpos(v, f.v), g = { x: Q.x + SPOT.e.x, y: Q.y + SPOT.e.y }, d = dirOf(g, B), inv = { x: -d.x, y: -d.y }; X.cam(bajo(Q, B), 6); const h = gunBar(f), dado = h.querySelector('s'), txt = h.querySelector('p');
      if (X.isMe(f.p) || X.isMe(f.def)) buzz([60, 40, 200]); const O = casa(B), lado = d.x < 0 ? -1 : 1, roto = f.hit && f.broke && F.hay(f.broke) && !X.calm ? F.lista([f.broke]) : null; await wait(480);
      // El cañón se gira hacia el blanco: hay siete rumbos dibujados y su espejo
      const an = Math.atan2(-(B.y - g.y) / .819, B.x - g.x) * 180 / Math.PI, flip = Math.abs(an) > 90, a2 = flip ? (an > 0 ? 180 - an : -180 - an) : an, C = actor('a_can' + Math.max(0, Math.min(6, Math.round((a2 + 90) / 30))), { x: g.x, y: g.y + .1 }, 1.7, { flip, base: .72, cls: 'fijo' }), fl = flip ? ' scaleX(-1)' : '';
      const pol = { x: g.x + d.x * .5, y: g.y + d.y * .42 - .32 }, mecha = { x: g.x - d.x * .16, y: g.y - .42 };
      snd('fuse'); anim(C.im, [{ transform: 'scale(.4)' + fl }, { transform: 'scale(1.12)' + fl }, { transform: 'scale(1)' + fl }], 380); emit('spark', () => scr(mecha), 700, { n: 3, pow: .45 }); await wait(750);
      snd('boom'); shake(1.5); const m = $('map'); if (m) { const w = mk('flashw', '', m); anim(w, [{ opacity: .55 }, { opacity: 0 }], 260).then(() => drop(w)); }
      const boca = scr(pol), ga = Math.atan2(d.y, d.x) - (Math.abs(d.x) > .2 ? Math.sign(d.x) * .35 : 0); burst('boom', boca, { n: 22, dir: ga, pow: 1.9 }); burst('spark', boca, { n: 16, dir: ga, pow: 1.4 }); burst('smoke', boca, { n: 14, pow: 2.4 });
      anim(C.im, [{ transform: 'translate(0,0)' + fl }, { transform: 'translate(' + (inv.x * 17) + '%,' + (inv.y * 13) + '%) rotate(' + (d.x > 0 ? -7 : 7) + 'deg)' + fl, offset: .16 }, { transform: 'translate(0,0)' + fl }], 620, { ease: 'ease-out' });
      // La bala vuela mientras rueda el dado
      const side = Math.random() < .5 ? 1 : -1, T = roto ? { x: O.x - lado * .06, y: O.y - .1 * H } : f.hit ? { x: B.x, y: B.y + .05 } : { x: B.x - d.y * .95 * side + d.x * .3, y: B.y + d.x * .8 * side + .25 }, ms = Math.min(1150, 480 + d.l * 105), arc = Math.min(3.4, .9 + d.l * .36), bala = actor('a_bala', pol, .42, { base: .5, cls: 'bala' }), t0 = Date.now(), dur = ms * S();
      dado.innerHTML = die(1 + Math.floor(Math.random() * 6)); const rueda = setInterval(() => { dado.innerHTML = die(1 + Math.floor(Math.random() * 6)); }, 95); snd('whistle');
      const alto = Math.abs(T.y - pol.y), hm = { x: (pol.x + T.x) / 2, y: (pol.y + T.y) / 2 }, humo = F.mesa(hm, Math.abs(T.x - pol.x) + 2, alto + arc + 2, { y: (alto / 2 + arc + 1) / (alto + arc + 2), res: 80 }), estela = setInterval(() => { const t = (Date.now() - t0) / dur; if (t < 1) humo.polvo({ x: pol.x + (T.x - pol.x) * t - hm.x, y: (pol.y + (T.y - pol.y) * t - Math.sin(Math.PI * t) * arc - hm.y) / K, r0: .09, r1: rnd(.16, .26), v: rnd(.4, .65), a: .55, m: 'humo' }); }, 30);
      if (f.hit) wait(ms - 380).then(() => { if (!skip) X.cam([{ x: B.x - .2, y: B.y + .5 }], roto ? 3 : 4.2, roto ? .74 : 1); }); // la cámara se acerca a ver el destrozo
      await bala.to(T, ms, { arc, ease: 'linear' }); clearInterval(rueda); clearInterval(estela); bala.gone(); dado.innerHTML = die(f.die); const q = scr(T);
      if (f.hit) {
        const E = roto && (await roto) ? F.rompe(f.broke, O, { golpe: { x: -lado * .06, y: .05, z: .14 }, g: lado > 0 ? Math.PI : 0 }) : null; commit(); const fin = wait(E ? 2500 : 1700); // los trozos tapan el edificio justo cuando desaparece del mapa
        snd('impacto'); shake(f.full ? 2.4 : 1.7); if (!E) { burst('boom', q, { n: f.full ? 40 : 26, pow: 1.3 }); burst('spark', q, { n: 24 }); burst('chunk', q, { n: f.full ? 22 : 12 }); burst('smoke', q, { n: 16, pow: 2 }); emit('smoke', () => scr({ x: B.x + rnd(-.25, .25), y: B.y - .25 }), 1300, { n: 1 }); emit('fire', () => scr({ x: B.x + rnd(-.3, .3), y: B.y }), 900, { n: 3 }); }
        txt.textContent = f.full ? '¡De lleno!' : '¡Impacto!'; h.querySelectorAll('.sd')[1].classList.add('lose');
        const caen = Array.from({ length: f.kill }, (_, i) => actor('i_sold' + X.colN(f.def), { x: B.x + SPOT.s.x - i * .4, y: B.y + SPOT.s.y }, .8)); if (f.broke && !E) caen.push(actor('e_' + f.broke, { x: B.x + SPOT.e.x, y: B.y + SPOT.e.y }, 1, { base: .6 }));
        all(caen.map((a, i) => a.die({ x: i % 2 ? -d.x || .6 : d.x || .6, y: d.y }))); await wait(700);
        const l = shotLine(f); if (l) { txt.textContent = l; await wait(1150); }
        if (f.rob) { txt.textContent = X.name(f.p) + (X.isMe(f.p) ? ' le quitas' : ' le quita') + ' 1 recurso a ' + X.name(f.def); snd('coin'); await fly('i_saco', scr(B), A(f.p), { ms: 950, who: f.p }); await wait(400); } else if (!l) { txt.textContent = 'No quedaba nada que llevarse'; await wait(900); } await fin;
      } else {
        snd('thud'); shake(.7); burst('dust', q, { n: 24, pow: 1.4 }); burst('chunk', q, { n: 9, pow: .8 }); txt.textContent = f.wall && f.die >= GUN_HIT ? '¡La muralla aguanta!' : '¡Ha fallado!'; h.querySelectorAll('.sd')[0].classList.add('lose'); commit(); await wait(1500);
      }
      C.gone(); nohud();
    },
    async card(f) { await fly('i_carta', mapMid(.8), A(f.p), { ms: 700, who: f.p }); },
    async move(f, old, v, commit) { const a = vpos(v, f.from), b = vpos(v, f.to), d = dirOf(a, b); X.cam([a, b], 8); await wait(350); const s = actor('i_sold' + X.colN(f.p), a, .72, { flip: d.x < -.1 }); await s.to(b, 450 + d.l * 190); commit(); s.gone(); },
    async bank(f, old, v, commit) { const c = mapMid(.82), q = A(f.p); await all(Array.from({ length: f.n }, (_, i) => fly('i_' + f.give, q, c, { ms: 520, delay: i * 80 }))); await fly('i_' + f.get, c, A(f.p), { ms: 600, who: f.p }); commit(); },
    async burn(f) { const q = A(f.p); if (q) { snd('fuego'); emit('fire', () => ({ x: q.x + rnd(-60, 60), y: q.y + 10, u: 90 }), 650, { n: 4 }); await wait(750); } },
    async gift(f, old, v, commit) { const j = []; let k = 0; Object.keys(f.res).forEach(r => { for (let i = 0; i < f.res[r]; i++) j.push(fly('i_' + r, A(f.p), A(f.q), { ms: 1100, delay: k++ * 160, who: f.q })); }); const d = mk('note', (X.isMe(f.p) ? 'Le pasas ' : X.name(f.p) + (X.isMe(f.q) ? ' te pasa ' : ' le pasa ')) + k + (k === 1 ? ' recurso' : ' recursos') + (X.isMe(f.q) ? '' : ' a ' + X.name(f.q)), $('map')); await all(j); commit(); await wait(500); drop(d); },
    async deal(f, old, v, commit) { const j = []; let k = 0; [[f.give, f.p, f.q], [f.want, f.q, f.p]].forEach(z => Object.keys(z[0]).forEach(r => { for (let i = 0; i < z[0][r]; i++) j.push(fly('i_' + r, A(z[1]), A(z[2]), { ms: 1000, delay: k++ * 120, who: z[2] })); })); const d = mk('note big', icon('trato') + '¡Trato hecho!', $('map')); await all(j); commit(); await wait(400); drop(d); },
    async combat(f, old, v, commit) {
      if (f.hunt) return SC.hunt(f, old, v, commit);
      const B = vpos(v, f.v), Q = vpos(v, f.from); X.cam(bajo(Q, B), X.big ? 7 : 6.5); const h = vsBar(f.p, f.a, f.def, f.d); if (X.isMe(f.p) || X.isMe(f.def)) buzz([80, 40, 80]); await wait(550);
      const m = await march(f, B, f.m || 0), dice = h.querySelectorAll('s'), tot = h.querySelectorAll('.sd > b'), d = m.d, clash = { x: B.x - d.x * .5, y: B.y - d.y * .5 }, inv = { x: -d.x, y: -d.y };
      dice[0].innerHTML = die(f.da, 1); dice[1].innerHTML = die(f.dd, 1); snd('combat');
      for (let i = 0; i < 3; i++) { burst('spark', scr(clash), { n: 18 }); shake(.6); all(m.at.map(a => a.hit(d)).concat(m.df.map(a => a.hit(inv)))); await wait(330); }
      tot[0].textContent = f.a + f.da; tot[1].textContent = f.d + f.dd; const S2 = h.querySelectorAll('.sd'); S2[f.win ? 1 : 0].classList.add('lose'); S2[f.win ? 0 : 1].classList.add('win'); h.querySelector('p').textContent = f.win ? '¡Gana el ataque!' : f.a + f.da === f.d + f.dd ? 'Empate: aguanta la defensa' : '¡Aguanta la defensa!'; await wait(250);
      if (f.win) { const j = m.df.map(a => a.die(d)); if (f.m && m.at.length > 1) j.push(m.at.pop().die(inv)); emit('fire', () => scr({ x: B.x + rnd(-.3, .3), y: B.y - .1 }), 1300, { n: 4 }); emit('smoke', () => scr({ x: B.x, y: B.y - .4 }), 1500, { n: 1 }); shake(1.2); snd('fuego'); await all(j); await all(m.at.map(a => a.cheer())); await wait(350); }
      else { const l = Math.ceil(m.at.length / 2), dead = m.at.splice(0, l); if (f.m > 1 && m.df.length > 1) dead.push(null); await all(dead.map(a => (a ? a.die(inv) : m.df.pop().die(d)))); all(m.df.map(a => a.cheer())); burst('gold', scr(B), { n: 22 }); await all(m.at.map(a => a.to(Q, 600 + d.l * 200))); await wait(300); }
      m.at.concat(m.df).forEach(a => a.gone()); commit();
      if (f.rob) { const w = f.win ? f.p : f.def, l = f.win ? f.def : f.p; h.querySelector('p').textContent = X.name(w) + ' le quita 1 recurso a ' + X.name(l); snd('coin'); await fly('i_saco', scr(f.win ? B : Q), A(w), { ms: 1100, who: w }); await wait(350); }
      nohud();
    },
    async hunt(f, old, v, commit) {
      const D = hpos(v, f.hex), Q = vpos(v, f.from); X.cam([Q, D], 6.5); const h = vsBar(f.p, f.a, null, f.d); await wait(500); const m = await march(f, { x: D.x, y: D.y + .15 }, 0, 'dragon'), inv = { x: -m.d.x, y: -m.d.y }, an = Math.atan2(inv.y, inv.x);
      snd('dragon'); emit('fire', () => scr({ x: D.x, y: D.y - .45 }), 1000, { n: 7, dir: an, pow: 9 }); shake(1); h.querySelector('s').innerHTML = die(f.da, 1); await wait(500); snd('combat'); for (let i = 0; i < 2; i++) { all(m.at.map(a => a.hit(m.d))); burst('spark', scr({ x: D.x - m.d.x * .5, y: D.y - m.d.y * .5 })); await wait(330); }
      h.querySelectorAll('.sd > b')[0].textContent = f.a + f.da; h.querySelectorAll('.sd > b')[1].textContent = f.d; h.querySelectorAll('.sd')[f.win ? 1 : 0].classList.add('lose'); h.querySelector('p').textContent = f.win ? '¡Dragón vencido! +1 punto' : 'El dragón aguanta'; await wait(350);
      if (f.win) { burst('conf', scr(D)); snd('win'); all(m.at.map(a => a.cheer())); await dragonFly(f.hex, v.dragon, commit); } else { await all(m.at.splice(0, Math.ceil(m.at.length / 2)).map(a => a.die(inv))); await all(m.at.map(a => a.to(Q, 800))); commit(); } await wait(300); m.at.forEach(a => a.gone()); nohud();
    },
    async loot(f, old, v, commit) {
      const B = vpos(v, f.v), q = scr(B), que = f.k === 'arrasar' && !X.calm && old.B[f.v] && old.B[f.v].e, cae = que && F.hay(que); X.cam([cae ? { x: B.x - .2, y: B.y + .25 } : B], cae ? 3 : 7, cae ? .8 : 1);
      if (f.k === 'saquear') { snd('coin'); burst('gold', q); await all([0, 1].map(i => fly('i_saco', scr(B), A(f.p), { ms: 1100, delay: i * 180, who: f.p }))); commit(); }
      if (f.k === 'conquistar') { const m = $('map'), w = mk('flashw', '', m); anim(w, [{ opacity: .7 }, { opacity: 0 }], 500).then(() => drop(w)); commit(); snd('win'); burst('conf', scr(B)); shake(.8); const l = label({ x: B.x, y: B.y - .95 }, f.p, '¡Conquistada!'); await wait(1700); drop(l); }
      if (f.k === 'arrasar') { const E = { x: B.x + SPOT.e.x, y: B.y + SPOT.e.y }; if (cae && await F.lista([que])) { await wait(600); F.rompe(que, casa(B)); commit(); await wait(2500); return; } // los trozos tapan el edificio justo cuando desaparece del mapa
        emit('fire', () => scr(E), 900, { n: 5 }); snd('fuego'); await wait(700); commit(); snd('thud'); shake(1); burst('smoke', scr(E), { n: 16 }); await wait(800); }
    },
    async dragon(f, old, v, commit) {
      const from = f.from === undefined ? old.dragon : f.from, b = hpos(v, f.hex), roba = f.victim !== null && f.victim !== undefined; let saco = null;
      const robo = async () => { await wait(450); const l = label({ x: b.x, y: b.y - 1.2 }, f.p, X.isMe(f.victim) ? 'te roba' : (X.isMe(f.p) ? 'robas a ' : 'roba a ') + X.name(f.victim), 1); await fly('i_saco', A(f.victim), A(f.p), { ms: 1000, who: f.p }); await wait(250); drop(l); };
      await dragonFly(from, f.hex, () => { commit(); if (roba) saco = robo(); }, roba ? [[b.x - 1.5, b.y - 1.9, b.x + 1.5, b.y - 1.2]] : []); await (saco || wait(250));
    },
    async event(f, old, v, commit) {
      X.home(); X.pop(X.popHTML(f)); snd('event'); await wait(2700); X.pop(''); const c = v, g = G(v), caps = Object.keys(v.B).map(Number).filter(x => v.B[x].cap), w = W();
      if (f.k === 'horda') { snd('horda'); const y = [-1.4, -.2, 1.1, -2.2, 2]; const o = Array.from({ length: 10 }, (_, i) => actor('a_orco', { x: -w[0] / 2 - 1 - (i % 4) * .9, y: y[i % 5] + (i > 4 ? .5 : 0) }, 1.05)); await all(o.map((a, i) => a.to({ x: w[0] / 2 + 1.5, y: a.p.y + rnd(-.4, .4) }, 2600, { delay: i * 70 }))); o.forEach(a => a.gone()); }
      if (f.k === 'caravana') { const a = actor('a_carro', { x: -w[0] / 2 - 1.5, y: 1.2 }, 2.6, { base: .8 }); await a.to({ x: 0, y: .9 }, 1700, { ease: 'ease-out' }); const q = scr({ x: 0, y: 0 }); Object.keys(f.gains).forEach(i => { const r = Object.keys(f.gains[i])[0]; if (r) fly('i_' + r, q, A(+i), { ms: 900, delay: i * 90, who: +i }); }); await wait(1300); commit(); await a.to({ x: w[0] / 2 + 2, y: 1.2 }, 1500, { ease: 'ease-in' }); a.gone(); return; }
      if (f.k === 'tormenta') { const l = c.hexes.map((h, i) => i).filter(i => c.hexes[i].t === 'bosque'); commit(); for (let i = 0; i < 4; i++) { bolt(hpos(v, l[Math.floor(Math.random() * l.length)])); if (i % 2 === 0) snd('rayo'); await wait(380); } return; }
      if (f.k === 'levas') { await all(caps.map((x, i) => { const p = vpos(v, x), s = actor('i_sold' + X.colN(v.B[x].o), { x: p.x + .3, y: p.y - 4 }, .8, { base: .86 }); return s.to({ x: p.x + SPOT.s.x, y: p.y + SPOT.s.y }, 750, { hop: false, ease: 'cubic-bezier(.5,0,.9,.6)', delay: i * 130 }).then(() => { burst('dust', scr(p)); s.gone(); snd('build', 'tropa'); }); })); commit(); return; }
      if (f.k === 'vuelo') { await dragonFly(f.from === undefined ? old.dragon : f.from, f.hex, commit); await wait(300); return; }
      if (['eclipse', 'luna', 'corderos', 'granero', 'sequia'].indexOf(f.k) >= 0) { commit(); if (f.k === 'corderos') snd('oveja'); if (f.k === 'luna' || f.k === 'eclipse') snd('magia'); const r = EVENTS[f.k].no || EVENTS[f.k].x2; g.hexes.forEach((h, i) => { if (TERR[v.hexes[i].t] === r) { if (EVENTS[f.k].x2) { X.glow(i); burst(f.k === 'luna' ? 'magic' : 'gold', scr(hpos(v, i)), { n: 9 }); } else burst('smoke', scr(hpos(v, i)), { n: 5 }); } }); await wait(900); return; }
      if (f.k === 'feria') burst('conf', mapMid(.35), { u: 110 });
      const q = mapMid(.5), j = []; Object.keys(f.gains).forEach(i => Object.keys(f.gains[i]).forEach(r => { for (let n = 0; n < f.gains[i][r]; n++) j.push(fly('i_' + r, q, A(+i), { delay: j.length * 90, who: +i })); })); await all(j); commit();
    },
    async play(f, old, v, commit) {
      X.pop(X.popHTML(f)); snd('papel'); await wait(1900); X.pop('');
      if (f.k === 'mercenarios') { const p = vpos(v, f.v); X.cam([p], 7); await wait(400); snd('marcha'); const s = [-.35, .35].map((o, i) => actor('i_sold' + X.colN(f.p), { x: p.x - 1.8 - i * .4, y: p.y + o + .3 }, .75)); await all(s.map((a, i) => a.to({ x: p.x + .15 + i * .3, y: p.y + .3 }, 900, { delay: i * 120 }))); commit(); s.forEach(a => a.gone()); burst('gold', scr(p)); await wait(400); }
      else if (f.k === 'rayo') { const p = vpos(v, f.v); X.cam([p], 7); await wait(550); const o = old.B[f.v], n = o ? o.tr - v.B[f.v].tr : 1, s = Array.from({ length: Math.max(1, n) }, (_, i) => actor('i_sold' + X.colN(v.B[f.v].o), { x: p.x + .1 + i * .4, y: p.y + .3 }, .72)); bolt(p); shake(1.6); snd('rayo'); await wait(160); bolt(p); commit(); await all(s.map((a, i) => a.die({ x: i ? 1 : -1, y: 0 }))); await wait(300); }
      else if (f.k === 'incendio') { const E = G(v).edges[f.e], a = vpos(v, E.a), b = vpos(v, E.b); X.cam([a, b], 7); await wait(500); snd('fuego'); emit('fire', () => { const t = Math.random(); return scr({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }); }, 1300, { n: 5 }); await wait(1000); commit(); burst('smoke', scr({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }), { n: 12 }); await wait(600); }
      else if (f.k === 'espia') { const c = Object.keys(v.B).map(Number), a = c.filter(x => v.B[x].o === f.p)[0], b = c.filter(x => v.B[x].o === f.who)[0]; if (a !== undefined && b !== undefined) { const p = vpos(v, a), q = vpos(v, b), d = dirOf(p, q); X.cam([p, q], 7); await wait(400); const s = actor('a_espia', p, .85, { flip: d.x < 0 }); await s.to(q, 600 + d.l * 170); burst('smoke', scr(q), { n: 10 }); s.gone(); } await all([0, 1].map(i => fly('i_saco', A(f.who), A(f.p), { ms: 1000, delay: i * 160, who: f.p }))); commit(); }
      else if (f.k === 'escudo') { commit(); const m = Object.keys(v.B).map(Number).filter(x => v.B[x].o === f.p); X.cam(m.map(x => vpos(v, x)), 8); await wait(450); m.forEach(x => burst('magic', scr(vpos(v, x)))); snd('magia'); await wait(900); }
      else if (f.k === 'cosecha') { await all([0, 1].map(i => fly('i_saco', mapMid(.5), A(f.p), { delay: i * 160, who: f.p }))); commit(); }
      else commit();
    },
    async mission(f) { X.pop(X.popHTML(f)); snd('premio', 5); burst('conf', mapMid(.35), { u: 120 }); await wait(2300); X.pop(''); },
    async title(f) { X.pop(X.popHTML(f)); snd('premio', 4); burst('conf', mapMid(.35), { u: 120 }); await wait(2100); X.pop(''); },
    async win(f) { X.home(); X.pop(X.popHTML(f)); X.victoria(); for (let i = 0; i < 6; i++) { const m = mapMid(rnd(.2, .5)); burst('conf', { x: m.x + rnd(-.3, .3) * window.innerWidth, y: m.y }, { u: 130 }); await wait(520); } X.pop(''); },
  };
  return {
    has: t => !!SC[t], preload: () => preload(['a_orco', 'a_carro', 'a_espia', 'i_saco', 'i_carta', 'i_dragon', 'a_bala'].concat([0, 1, 2, 3, 4, 5, 6].map(i => 'a_can' + i), [0, 1, 2, 3, 4, 5, 6, 7].map(i => 'i_sold' + i), ['madera', 'piedra', 'trigo', 'oveja', 'mana'].map(r => 'i_' + r))).then(F.prepara),
    async run(f, old, v, commit) { skip = false; V = v; let done = false; const pelea = f.type === 'combat' || f.type === 'shot' || f.type === 'dragon' || (f.type === 'event' && f.k === 'horda'), claro = on => { const m = $('map'); if (m && (pelea || f.type === 'loot' || f.type === 'play' || f.k === 'vuelo')) m.classList.toggle('claro', on); }; if (pelea) X.lucha(1); claro(true); // la niebla se aparta mientras hay acción
      const c = () => { if (!done) { done = true; commit(); } }; try { await SC[f.type](f, old, v, c); } catch (e) { if ($('world')) console.warn('escena', f.type, e); } finally { if (pelea) X.lucha(-1); claro(false); if (skip) F.corta(); Array.from(live).forEach(e => { if (!e.classList.contains('rib') && !e.classList.contains('tabla')) drop(e); }); nohud(); X.pop(''); X.dragon(true); skip = false; } return done; }, // el polvo que quede en el aire se va solo
    skip() { skip = true; Array.from(pend).forEach(o => o.r()); P = []; },
    clear() { skip = true; F.corta(); Array.from(pend).forEach(o => o.r()); Array.from(live).forEach(drop); P = []; },
  };
}
