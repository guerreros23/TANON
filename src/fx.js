// Sonido: instrumentos y golpes grabados (carpeta sonidos/), efectos y vibración. La música está en musica.js
export const snd = { on: true, mus: true }; // efectos y música, por separado
try { snd.on = localStorage.getItem('vb-son') !== '0'; snd.mus = localStorage.getItem('vb-mus') !== '0'; } catch (e) {}
const MU = {}, M = () => window.VB_NOTAS || {}; // muestras ya descomprimidas
const FX = ['taco1', 'taco2', 'taco3', 'taco4', 'crotalo', 'yunque', 'yunque2', 'sordo', 'marco', 'marco2', 'sonaja2', 'papel', 'campana', 'bombo', 'canon', 'rugido', 'espada1', 'espada2', 'espada3', 'caja', 'mecha', 'fuego', 'trueno', 'magia', 'brillo', 'oveja1', 'oveja2', 'redoble', 'timbal', 'aplauso', 'plato', 'sube', 'arpa60', 'arpa64', 'arpa68', 'arpa72', 'arpa76', 'clarin70', 'clarin74', 'clarin77', 'clarin81', 'trompa50', 'trompa57', 'laud50', 'laud55', 'laud59'];

/* ---------- mezcla ---------- */
// Vale para sonar en directo y para grabarlo a un archivo en las pruebas
export function monta(ac, lite) {
  const g = v => { const n = ac.createGain(); n.gain.value = v; return n; }, A = { ac, mas: g(.95), fx: g(1), mus: g(.62) }, c = ac.createDynamicsCompressor();
  c.threshold.value = -13; c.knee.value = 10; c.ratio.value = 5; c.attack.value = .004; c.release.value = .24; A.mas.connect(c); c.connect(ac.destination); A.fx.connect(A.mas); A.mus.connect(A.mas);
  if (!lite) { // sala de piedra: ruido que se apaga en segundo y medio
    const n = Math.round(ac.sampleRate * 1.7), b = ac.createBuffer(2, n, ac.sampleRate); for (let k = 0; k < 2; k++) { const x = b.getChannelData(k); let z = 0; for (let i = 0; i < n; i++) { const t = i / ac.sampleRate, w = (Math.random() * 2 - 1) * Math.exp(-t * 4.3) * Math.min(1, t / .012); z += (w - z) * (.62 - .42 * t / 1.7); x[i] = z; } }
    const r = ac.createConvolver(), s1 = g(.26), s2 = g(.13); r.buffer = b; A.mus.connect(s1); A.fx.connect(s2); s1.connect(r); s2.connect(r); r.connect(A.mas); A.rev = r;
  }
  return A;
}
export function trae(ac, l) { // descomprime lo que falte
  return Promise.all(l.map(k => (MU[k] ? MU[k].p : (MU[k] = { p: new Promise(ok => {
    const d = (window.VB_SND || {})[k]; if (!d) { console.warn('falta el sonido', k); return ok(); } const s = atob(d), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
    const bien = b => { const x = b.getChannelData(0), n = Math.min(x.length, b.sampleRate * .2); let m = 0, i = 0; for (let j = 0; j < x.length; j += 3) m = Math.max(m, Math.abs(x[j])); while (i < n && Math.abs(x[i]) < m * .012) i++; MU[k].b = b; MU[k].o = Math.max(0, i / b.sampleRate - .002); ok(); }; // el mp3 mete un silencio delante
    try { const q = ac.decodeAudioData(u.buffer, bien, () => ok()); if (q && q.catch) q.catch(() => {}); } catch (e) { ok(); }
  }) }).p)));
}
// Un golpe. o: v volumen, r velocidad, d lo que dura, a entrada suave, f salida suave, p lado (-1 a 1)
export function toca(A, bus, k, t, o) {
  const m = MU[k]; if (!m || !m.b) return; const ac = A.ac, s = ac.createBufferSource(), g = ac.createGain(), v = o.v === undefined ? 1 : o.v, r = o.r || 1; s.buffer = m.b; s.playbackRate.value = r;
  if (o.a) { g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + o.a); } else g.gain.setValueAtTime(v, t);
  const fin = (m.b.duration - m.o) / r; let x = 0; if (o.d && o.d < fin) { const f = o.f || .12; g.gain.setValueAtTime(v, t + Math.max(o.d, o.a || 0)); g.gain.exponentialRampToValueAtTime(.0008, t + o.d + f); x = t + o.d + f + .02; }
  s.connect(g); let out = g; if (o.p && ac.createStereoPanner) { out = ac.createStereoPanner(); out.pan.value = o.p; g.connect(out); } out.connect(bus); s.start(t, m.o); if (x) s.stop(x);
}
// Una nota de un instrumento: coge la grabación más cercana y la afina
const INS = {}; const tabla = i => INS[i] || (INS[i] = Object.keys(M()).filter(k => k.replace(/\d+$/, '') === i).map(k => ({ k, m: M()[k] })).sort((a, b) => a.m - b.m));
export const muestras = i => tabla(i).map(x => x.k);
export function nota(A, bus, i, m, t, o) { const l = tabla(i); let q = l[0]; l.forEach(x => { if (Math.abs(x.m - m) < Math.abs(q.m - m)) q = x; }); if (q) toca(A, bus, q.k, t, Object.assign({}, o, { r: Math.pow(2, (m - q.m) / 12) })); }

/* ---------- en directo ---------- */
let V = null, listo = false; const avisa = []; export const alSonar = f => { avisa.push(f); if (sonando()) f(); };
export const ligera = () => { if (V && V.rev) { V.rev.disconnect(); V.rev = null; } }; // sin eco, para teles justas de potencia
export const sonando = () => !!V && V.ac.state === 'running', mesa = () => V;
export function wake() { // el navegador solo deja sonar después de un toque (o si la app da permiso)
  try {
    if (!V) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return; V = monta(new C(), document.documentElement.classList.contains('lite')); V.ac.onstatechange = () => { if (sonando()) avisa.forEach(f => f()); }; }
    if (V.ac.state !== 'running' && !document.hidden) { const p = V.ac.resume(); if (p && p.catch) p.catch(() => {}); }
    if (!listo) { listo = true; trae(V.ac, FX); }
  } catch (e) {}
}
document.addEventListener('visibilitychange', () => { if (!V) return; try { if (document.hidden) V.ac.suspend(); else V.ac.resume(); } catch (e) {} });
['keydown', 'pointerdown', 'touchend'].forEach(k => window.addEventListener(k, () => { if (V && V.ac.state !== 'running') wake(); }, { passive: true }));

const az = (a, b) => a + Math.random() * (b - a), uno = l => l[Math.floor(Math.random() * l.length)];
function soplo(A, t, d, v, f1, f2, q) { // aire: viento, bala que pasa
  const ac = A.ac, n = Math.round(ac.sampleRate * d), b = ac.createBuffer(1, n, ac.sampleRate), x = b.getChannelData(0); for (let i = 0; i < n; i++) x[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * i / n); const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; f.type = 'bandpass'; f.Q.value = q || 5; f.frequency.setValueAtTime(f1, t); f.frequency.exponentialRampToValueAtTime(f2, t + d); g.gain.value = v; s.connect(f); f.connect(g); g.connect(A.fx); s.start(t);
}
// g: golpe; n: nota. x: un detalle más (qué se construye, qué premio va)
const S = {
  dice: (g, n) => { [0, .07, .12, .2, .27, .38, .5, .57].forEach((t, i) => g(uno(['taco1', 'taco2', 'taco3', 'taco4']), t + az(0, .02), { v: .75 - i * .06, r: az(.72, 1.15), p: az(-.4, .4) })); },
  tap: g => g('taco3', 0, { v: .22, r: 1.5 }),
  turn: (g, n) => { [[62, 0], [69, .11], [74, .22]].forEach(x => n('arpa', x[0], x[1], { v: .8 })); },
  coin: g => { g('crotalo', 0, { v: .2, r: az(1.6, 1.8), d: .12 }); g('crotalo', .07, { v: .16, r: az(2, 2.3), d: .16 }); },
  r_madera: g => { g('taco2', 0, { v: .5, r: az(.5, .6) }); g('taco1', .06, { v: .35, r: az(.6, .7) }); }, r_piedra: g => { g('taco4', 0, { v: .5, r: az(.7, .8) }); g('sordo', 0, { v: .25, r: 1.6, d: .1 }); }, r_trigo: g => g('papel', 0, { v: .28, r: az(.8, 1) }), r_oveja: g => (Math.random() < .3 ? g(uno(['oveja1', 'oveja2']), 0, { v: .2, r: az(.95, 1.15) }) : g('papel', 0, { v: .2, r: .6 })), r_mana: g => g('crotalo', 0, { v: .16, r: az(2.4, 2.9), d: .3 }),
  build: (g, n, x) => {
    if (x === 'camino') return [0, .13, .27].forEach((t, i) => { g(uno(['taco2', 'taco4']), t, { v: .7, r: az(.55, .75) }); g('sordo', t, { v: .3, r: az(1.3, 1.6), d: .12 }); });
    if (x === 'tropa') return [0, .15].forEach(t => { g('sordo', t, { v: .5, r: 1.1 }); g('sonaja2', t, { v: .25, r: .8 }); });
    if (x === 'canon') { g('yunque2', 0, { v: .4, r: .8 }); g('yunque2', .2, { v: .4, r: .85 }); return g('bombo', .42, { v: .7 }); }
    [0, .19].forEach((t, i) => { g('yunque', t, { v: .34, r: 1.25 + i * .06 }); g('taco1', t, { v: .5, r: .7 }); });
    if (x === 'fortaleza') { g('yunque', .38, { v: .36, r: 1.4 }); g('marco2', .56, { v: .8 }); n('trompa', 50, .56, { v: .5, d: .5 }); n('trompa', 57, .56, { v: .5, d: .5 }); }
    if (x === 'templo' || x === 'torre') g('magia', .3, { v: .35 });
  },
  encaja: (g, n, x) => { const m = x[0], r = .85 + x[1] * .5; if (m === 1) { g('crotalo', 0, { v: .22, r: 1.8 + x[1] }); return g('brillo', 0, { v: .12, r: 1.4, d: .2 }); } if (m === 2) { g('yunque2', 0, { v: .2, r: r * 1.1, d: .3 }); return g('sordo', 0, { v: .35, r }); } if (m === 3) { g('papel', 0, { v: .4, r: .6 }); return g('taco2', .02, { v: .35, r: .6 }); } if (m === 4) { g('taco2', 0, { v: .6, r: r * .75 }); return g('taco1', .02, { v: .3, r: r * .6 }); } if (m === 5) return g('taco3', 0, { v: .3, r: 1.2 }); g('taco4', 0, { v: .62, r: r * .72 }); g('sordo', 0, { v: .5, r: r * .9 }); }, // un trozo que cae en su sitio; suena más agudo cuanto más arriba va
  brota: (g, n, x) => { const k = x || .5; g('bombo', 0, { v: .5 + .3 * k, r: .62 + .12 * k }); g('trueno', 0, { v: .22, r: .8, d: .22, f: .2 }); [0, .05, .11].forEach((t, i) => g(uno(['taco2', 'taco4', 'sordo']), t + az(0, .02), { v: .4 - i * .08, r: az(.45, .7), p: az(-.3, .3) })); },
  adoquin: (g, n, x) => { g(uno(['taco2', 'taco4']), 0, { v: .6, r: .62 + (x || 0) * .28 }); g('sordo', 0, { v: .28, r: 1.35, d: .1 }); }, corona: g => { g('yunque', 0, { v: .22, r: 1.9 }); g('crotalo', .02, { v: .25, r: 1.7 }); },
  remate: (g, n, x) => { if (x === 'camino') { g('crotalo', 0, { v: .16, r: 2 }); return g('marco', 0, { v: .4 }); } g('marco2', 0, { v: .7, r: x === 'fort' ? .8 : 1 }); g('yunque', 0, { v: .3, r: 1.3 }); if (x === 'canon') g('bombo', .02, { v: .6 }); if (x === 'cuartel') [0, .13].forEach(t => g('sonaja2', t, { v: .3, r: .8 })); g(x === 'templo' || x === 'torre' ? 'magia' : 'brillo', .04, { v: .32, r: 1.1 }); if (x === 'fort') { n('trompa', 50, .05, { v: .5, d: .5 }); n('trompa', 57, .05, { v: .5, d: .5 }); n('clarin', 74, .2, { v: .32, d: .4 }); } },
  eclipse: (g, n, x, A, t) => { n('trompa', 38, 0, { v: .5, a: .3, d: 1.6 }); n('trompa', 45, .1, { v: .32, a: .4, d: 1.5 }); g('brillo', .9, { v: .4, r: .55 }); soplo(A, t, 1.6, .35, 500, 120, 1.2); }, apaga: (g, n, x, A, t) => { g('crotalo', 0, { v: .12, r: 1.1, d: .2 }); soplo(A, t, .3, .3, 900, 200, 2); },
  plaga: (g, n, x, A, t) => { [0, .28, .56, .84, 1.12, 1.4].forEach((d, i) => soplo(A, t + d, .55, .55 - Math.abs(i - 2.5) * .08, 210 + i * 14, 235 + i * 9, 14)); for (let i = 0; i < 26; i++) g('papel', i * .065 + az(0, .03), { v: az(.07, .16), r: az(1.8, 2.7), d: .05, p: az(-.6, .6) }); }, bote: g => { g('sordo', 0, { v: .25, r: az(1.3, 1.6), d: .1 }); g('papel', 0, { v: .12, r: .8 }); },
  luna: (g, n) => { [62, 69, 74, 81].forEach((m, i) => n('arpa', m, i * .16, { v: .55 })); g('magia', .35, { v: .4, r: .8 }); }, bienes: (g, n) => { [62, 66, 69, 74].forEach((m, i) => n('laud', m, i * .1, { v: .5 })); g('sonaja2', .1, { v: .3 }); g('sonaja2', .4, { v: .3 }); },
  feria: (g, n) => { [[62, 0], [66, .16], [69, .32], [74, .48], [69, .64], [74, .8]].forEach(q => n('laud', q[0], q[1], { v: .6, d: .3 })); [0, .32, .64, .96].forEach(t => { g('marco', t, { v: .5 }); g('sonaja2', t + .16, { v: .35 }); }); g('aplauso', .3, { v: .35 }); }, tregua: (g, n) => { g('campana', 0, { v: .45, r: 1.2 }); [62, 69, 74].forEach((m, i) => n('arpa', m, .15 + i * .14, { v: .5 })); },
  carro: g => { for (let i = 0; i < 8; i++) { g('sordo', i * .15, { v: .3, r: i % 2 ? 1.25 : 1.1 }); g(uno(['taco2', 'taco4']), i * .15 + .03, { v: .2, r: az(.5, .7) }); if (i % 3 === 0) g('crotalo', i * .15, { v: .06, r: 1.7, d: .1 }); } }, puf: (g, n, x, A, t) => { soplo(A, t, .3, .6, 900, 240, 1); g('sordo', 0, { v: .3, r: .8 }); }, paso: g => g('papel', 0, { v: .14, r: az(.55, .7), d: .08 }), chis: (g, n, x, A, t) => soplo(A, t, .28, .16, 4200, 3600, 3),
  escudo: (g, n, x, A, t) => { soplo(A, t, .7, .4, 240, 1500, 2.5); g('brillo', .1, { v: .35, r: .8 }); }, cierra: g => { g('campana', 0, { v: .3, r: 1.7, d: .5 }); g('brillo', 0, { v: .4, r: 1.2 }); g('marco2', 0, { v: .4 }); },
  tic: (g, n, x) => { g('taco3', 0, { v: x ? .75 : .5, r: x ? 1.25 : 1 }); g('taco1', .02, { v: .3, r: x ? .95 : .75 }); if (x) g('yunque', 0, { v: .16, r: 1.9, d: .12 }); }, fuera: g => { g('campana', 0, { v: .5, r: .8 }); g('marco2', 0, { v: .5 }); },
  reac: (g, n, x, A, t) => { // el sonido corto de cada reacción
    if (x === 'risa') return [0, .13, .26, .39].forEach((d, i) => g(i % 2 ? 'oveja2' : 'oveja1', d, { v: .34, r: 1.95 - i * .12, d: .09, f: .05 })); if (x === 'aplauso') return g('aplauso', 0, { v: .6, d: .9, f: .4 }); if (x === 'enfado') { g('rugido', 0, { v: .6, r: 1.7, d: .4, f: .2 }); return g('sordo', 0, { v: .5, r: .8 }); }
    if (x === 'susto') { [0, .05, .1].forEach((d, i) => n('arpa', 76 + i * 5, d, { v: .55, d: .2 })); return soplo(A, t, .3, .5, 600, 2600, 2); } if (x === 'brindis') { g('crotalo', 0, { v: .4, r: 1.45, d: .5 }); g('taco4', 0, { v: .4, r: 1.1 }); g('crotalo', .14, { v: .2, r: 1.9, d: .4 }); return; }
    [[62, 0], [61, .17], [60, .34], [59, .51]].forEach((q, i) => n('trompa', q[0], q[1], { v: .42, d: i === 3 ? .5 : .13 })); },
  cohete: (g, n, x, A, t) => soplo(A, t, .5, .28, 700, 2300, 7), traca: (g, n, x) => { g('canon', 0, { v: .34, r: az(1.25, 1.6), p: az(-.5, .5) }); g('bombo', 0, { v: .3, r: .8 }); for (let i = 0; i < 6; i++) g('crotalo', .22 + i * .07 + az(0, .05), { v: .07, r: az(2.2, 3.2), d: .06, p: az(-.6, .6) }); },
  jugada: (g, n) => { g('sube', 0, { v: .6 }); g('marco2', .02, { v: .5, r: .7 }); n('trompa', 50, .05, { v: .4, d: .6 }); n('trompa', 57, .05, { v: .4, d: .6 }); },
  espada: g => { g(uno(['espada1', 'espada2', 'espada3']), 0, { v: az(.42, .6), r: az(.92, 1.12), p: az(-.35, .35) }); }, choque: g => { g('bombo', 0, { v: .8, r: .8 }); g('marco2', 0, { v: .5, r: .8 }); [0, .04, .1].forEach((t, i) => g('espada' + (i + 1), t, { v: .5 - i * .1, r: az(.85, 1.05), p: az(-.4, .4) })); g('taco4', .02, { v: .5, r: .6 }); },
  tajo: (g, n, x, A, t) => { soplo(A, t, .28, .5, 1800, 500, 2.5); g('yunque', .02, { v: .42, r: .8 }); g('espada2', .01, { v: .7, r: .72 }); g('canon', .02, { v: .5, r: .9 }); g('bombo', .02, { v: .9, r: .6 }); }, cuerpo: g => { g('sordo', 0, { v: .45, r: az(.7, .85) }); g('taco2', .03, { v: .3, r: az(.5, .65) }); g('espada3', .05, { v: .12, r: 1.4, d: .12 }); },
  zarpa: (g, n, x, A, t) => { soplo(A, t, .22, .7, 900, 260, 1.6); g('rugido', 0, { v: .45, r: 1.25, d: .3, f: .2 }); g('taco4', .05, { v: .6, r: .6 }); g('espada1', .06, { v: .4, r: .8 }); }, gime: g => { g('rugido', 0, { v: .95, r: .62 }); g('rugido', .05, { v: .4, r: 1.5, d: .35, f: .25 }); },
  pisada: g => { g('bombo', 0, { v: .75, r: .58 }); g('sordo', .01, { v: .5, r: .55 }); g('trueno', 0, { v: .16, r: .7, d: .25, f: .2 }); [.05, .12].forEach(t => g(uno(['taco2', 'taco4']), t + az(0, .03), { v: .16, r: az(.45, .7), p: az(-.3, .3) })); },
  gigante: (g, n, x, A, t) => { g('rugido', 0, { v: 1, r: .74 }); g('rugido', .03, { v: .5, r: .56 }); n('trompa', 38, 0, { v: .4, d: .7 }); g('bombo', 0, { v: .5, r: .6 }); soplo(A, t, .8, .3, 180, 420, 1.2); },
  mazazo: (g, n, x, A, t) => { soplo(A, t, .26, .85, 900, 180, 1.3); },
  marcha: g => { for (let i = 0; i < 7; i++) { g('sordo', i * .17, { v: .42, r: i % 2 ? 1.05 : .95 }); g('sonaja2', i * .17 + .01, { v: .15, r: .75 }); } },
  combat: g => { [0, .16, .33, .5, .66].forEach((t, i) => g(uno(['espada1', 'espada2', 'espada3']), t + az(0, .02), { v: i % 2 ? .35 : .55, r: az(.92, 1.1), p: az(-.4, .4) })); },
  win: (g, n) => { [[69, 0, .12], [69, .16, .12], [74, .32, .8]].forEach(x => { n('clarin', x[0], x[1], { v: .5, d: x[2] }); n('clarin', x[0] - 5, x[1], { v: .34, d: x[2] }); }); g('timbal', .32, { v: .7 }); g('crotalo', .32, { v: .3 }); },
  bad: (g, n) => { n('laud', 53, 0, { v: .5, d: .25 }); n('laud', 47, .12, { v: .5, d: .35 }); },
  dragon: g => { g('rugido', 0, { v: .95, r: az(.94, 1.04) }); g('bombo', 0, { v: .5, r: .7 }); },
  bufa: g => g('rugido', 0, { v: .5, r: 1.3, d: .34, f: .2 }), ala: (g, n, x, A, t) => { soplo(A, t, .3, .55, 430, 150, 1.1); g('papel', 0, { v: .16, r: .42 }); },
  despega: (g, n, x, A, t) => { g('bombo', 0, { v: .6, r: .62 }); soplo(A, t, .5, .8, 700, 160, .9); }, aterriza: g => { g('bombo', 0, { v: 1, r: .55 }); g('canon', 0, { v: .5, r: .68 }); g('marco2', .02, { v: .6, r: .6 }); [.1, .17, .25, .36, .5].forEach((t, i) => g(uno(['taco2', 'taco4', 'sordo']), t + az(0, .03), { v: .34 - i * .05, r: az(.45, .75), p: az(-.4, .4) })); },
  agrieta: g => { [0, .05, .09, .15, .19, .24].forEach((t, i) => g(uno(['taco2', 'taco4']), t + az(0, .015), { v: .3 + i * .05, r: az(.8, 1.5), d: .06, f: .05, p: az(-.3, .3) })); g('yunque2', .02, { v: .1, r: .5 }); },
  cristal: g => { g('crotalo', 0, { v: .5, r: 1.9 }); g('crotalo', .05, { v: .36, r: 2.7 }); g('brillo', 0, { v: .5, r: 1.25 }); g('magia', 0, { v: .4, r: 1.3 }); }, cascote: g => g(uno(['taco2', 'taco4', 'sordo']), 0, { v: az(.3, .5), r: az(.5, .8), p: az(-.3, .3) }),
  cruje: (g, n, x, A, t) => { [0, .13, .24, .33, .41, .48, .54, .59, .63].forEach((d, i) => g(uno(['taco2', 'taco4']), d, { v: .2 + i * .04, r: az(.38, .5) + i * .03, p: az(-.25, .25) })); soplo(A, t + .2, .48, .45, 160, 520, 1.4); },
  derrumbe: g => { g('canon', 0, { v: .8, r: .6 }); g('bombo', .01, { v: .9, r: .58 }); g('trueno', 0, { v: .45, r: .75, d: .7, f: .5 }); for (let i = 0; i < 13; i++) g(uno(['taco1', 'taco2', 'taco4', 'sordo', 'marco']), .05 + i * .07 + az(0, .04), { v: az(.3, .6) * (1 - i * .05), r: az(.42, .8), p: az(-.45, .45) }); },
  splash: (g, n, x, A, t) => { soplo(A, t, .16, .6, 500, 1500, .9); soplo(A, t + .1, .5, .5, 1300, 320, .8); g('sordo', 0, { v: .5, r: .6 }); }, mar: (g, n, x, A, t) => { soplo(A, t, .9, .32, 260, 620, .8); soplo(A, t + .7, 1, .28, 620, 240, .8); g(uno(['taco2', 'taco4']), .2, { v: .15, r: .4 }); }, apuesta: (g, n) => { [0, .09, .17].forEach((d, i) => g('crotalo', d, { v: .24, r: 1.5 + i * .22, d: .14 })); n('laud', 62, 0, { v: .5, d: .25 }); n('laud', 69, .14, { v: .55, d: .35 }); },
  event: g => { g('campana', 0, { v: .6 }); g('marco2', 0, { v: .5, r: .8 }); },
  fuse: g => g('mecha', 0, { v: .5 }), boom: g => g('canon', 0, { v: 1 }), impacto: g => { g('canon', 0, { v: .95, r: 1.28 }); g('yunque2', .02, { v: .12, r: .6 }); }, whistle: (g, n, x, A, t) => soplo(A, t, .95, .5, 2400, 700, 9), thud: g => { g('bombo', 0, { v: .9, r: .75 }); g('marco', .02, { v: .5, r: .8 }); },
  aspira: (g, n, x, A, t) => soplo(A, t, .4, .7, 260, 1500, 1.1), aliento: (g, n, x, A, t) => { g('rugido', 0, { v: .85, r: .78 }); g('fuego', 0, { v: 1, r: .85 }); g('fuego', .16, { v: .8, r: 1.25 }); g('canon', 0, { v: .3, r: .55 }); soplo(A, t, 1, 1, 620, 170, .6); },
  desplome: (g, n, x, A, t) => { soplo(A, t, .55, .8, 520, 140, .8); g('papel', 0, { v: .5, r: .42 }); g('papel', .1, { v: .4, r: .6 }); [0, .08, .17, .3, .44].forEach(d => g(uno(['taco1', 'taco2', 'taco4']), d + az(0, .03), { v: az(.3, .5), r: az(.5, .9), p: az(-.4, .4) })); g('sordo', .5, { v: .5, r: .8 }); },
  chatarra: g => { g('yunque2', 0, { v: .22, r: az(1.3, 1.8), d: .16 }); g(uno(['espada1', 'espada2']), 0, { v: .16, r: az(1.2, 1.5), d: .14 }); }, gong: g => { g('campana', 0, { v: .5, r: .55, d: 1.1, f: .5 }); g('yunque', 0, { v: .3, r: .5 }); g('bombo', 0, { v: .5, r: .7 }); },
  rayo: g => g('trueno', 0, { v: .95, r: az(.95, 1.1) }), fuego: g => g('fuego', 0, { v: .7 }), magia: g => g('brillo', 0, { v: .45 }), papel: g => g('papel', 0, { v: .45 }), oveja: g => { g('oveja1', 0, { v: .5, p: -.3 }); g('oveja2', .5, { v: .45, p: .35 }); g('oveja1', 1.15, { v: .4, r: 1.15 }); },
  horda: (g, n) => { n('trompa', 45, 0, { v: .7, d: 1.1 }); n('trompa', 52, 0, { v: .5, d: 1.1 }); for (let i = 0; i < 12; i++) g('bombo', .3 + i * .2, { v: i % 3 ? .35 : .6, r: .9 }); }, redoble: g => g('redoble', 0, { v: .5 }), aplauso: g => g('aplauso', 0, { v: .5 }),
  premio: (g, n, x) => { const e = [62, 64, 65, 67, 69, 72][(x || 0) % 6]; [0, 7, 12].forEach((d, i) => n('arpa', e + d, i * .06, { v: .75 })); n('clarin', e + 12, .16, { v: .3, d: .35 }); g('timbal', .16, { v: .35 }); g('crotalo', .16, { v: .22 }); },
};
let ult = {}, lento = 1; export const suena = (A, k, x, t) => { const L = lento, q = L > 1 ? Math.pow(L, -.45) : 1; S[k]((s, d, o) => toca(A, A.fx, s, t + d * L, q === 1 ? o || {} : Object.assign({}, o, { r: ((o && o.r) || 1) * q })), (i, m, d, o) => nota(A, A.fx, i, m, t + d * L, o || {}), x, A, t); };
export const camaraLenta = n => { lento = n || 1; }; // en las repeticiones los golpes suenan más graves y más separados
export function play(k, x) { if (!snd.on || !sonando() || !S[k]) return; const n = Date.now(); if (n - (ult[k] || 0) < 45) return; ult[k] = n; try { suena(V, k, x, V.ac.currentTime + .005); } catch (e) {} }
export function buzz(p) { try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) {} }
let lock = null; export async function awake() { try { if (navigator.wakeLock && !lock) { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => { lock = null; }); } } catch (e) {} }
document.addEventListener('visibilitychange', () => { if (!document.hidden && window.VB_AWAKE) awake(); });
