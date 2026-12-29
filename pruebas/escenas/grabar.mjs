// Graba escenas en vídeo con su sonido, cuadro a cuadro.  node pruebas/escenas/grabar.mjs <escena[,escena]|todas> [tele|movil] [6|8] [salida]
import fs from 'fs'; import path from 'path'; import { spawnSync } from 'child_process'; import { abre, sirve } from './navegador.mjs'; import { partida, guarda, E } from './partida.mjs'; import { ESCENAS } from './escenas.mjs';
export const MODO = { tele: [1920, 1080, {}], movil: [392, 788, { escala: 2, movil: true }] };
export async function mesa(b, url, modo, g, o = {}) { // abre una mesa con esa partida, en la tele o en práctica, con el tiempo en la mano
  const [w, h, q] = MODO[modo], kind = modo === 'tele' ? 'tv' : 'solo', d = guarda(g, kind, g.nteam), P = await b.pagina(w, h, Object.assign({ reloj: 1 }, q, o, { antes: 'try{if(location.hostname){if(!sessionStorage.ya){sessionStorage.ya=1;const d=' + JSON.stringify(d) + ';d.v.at=Date.now();localStorage.setItem(d.k,JSON.stringify(d.v));localStorage.setItem("vb-tips","no");localStorage.setItem("vb-rap",' + (o.rapido ? '"1"' : '"0"') + ');' + (o.lite ? 'document.addEventListener("DOMContentLoaded",()=>document.documentElement.classList.add("lite"));' : '') + '}}}catch(e){};' + (o.antes || '') }));
  await P.va(url + 'index.html' + (modo === 'tele' ? '#tele&mesa=BCDF' : '#practicar')); if (modo !== 'tele') await P.js('document.querySelector(\'[data-a="soloold"]\').click();');
  if (modo === 'tele') await P.js('document.querySelector("#app").click();'); const vivos = 'VB.table().seats.forEach(x=>{x.on=true;x.bot=false});'; await P.js(vivos + 'await __v.sigue(' + (o.previo || 9000) + ',12);' + vivos); return P;
}
export async function graba(P, esc, out, o = {}) { // o.fps, o.ms (tope), o.cola: lo que se graba después de acabar
  const fps = o.fps || 30, dir = out + '.cuadros'; fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true }); if (esc.prep) await P.js(esc.prep); await P.js('await __v.sigue(' + (esc.previo || 600) + ',4)');
  const a = await P.js('return __v.t'); let n = 0, fin = -1; const cola = (o.cola === undefined ? esc.cola === undefined ? 700 : esc.cola : o.cola) * fps / 1000; const foto = async () => { await P.foto(path.join(dir, String(n).padStart(4, '0') + '.jpg')); n++; };
  const antes = (esc.entrada || 300) * fps / 1000; for (let i = 0; i < antes; i++) { await foto(); await P.js('await __v.paso(' + 1000 / fps + ')'); } await P.js(esc.haz); const t0 = await P.js('return __v.t'); let dur = 0;
  while (n < (o.ms || esc.ms || 14000) * fps / 1000) { await foto(); const q = await P.js('await __v.paso(' + 1000 / fps + ');return VB.queue()'); if (fin < 0 && !q && !(esc.sigue && await P.js(esc.sigue))) { fin = n; dur = (await P.js('return __v.t')) - t0; } if (fin >= 0 && n >= fin + cola) break; }
  const b = await P.js('return __v.t'), wav = Buffer.from(await P.js('return await __v.sonido(' + a + ',' + b + ')'), 'base64'); fs.writeFileSync(out + '.wav', wav); const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', fps, '-i', path.join(dir, '%04d.jpg'), '-i', out + '.wav', '-c:v', 'libx264', '-crf', '20', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k', '-shortest', '-movflags', '+faststart', out + '.mp4']); if (r.status) throw new Error(String(r.stderr)); return { cuadros: n, dura: Math.round(dur), errores: (await P.js('return __v.errores')).concat(P.fallos) };
}
if (process.argv[1] === new URL(import.meta.url).pathname) {
  const [, , cual, modo = 'tele', num = '6', sal = '/tmp/escenas'] = process.argv, L = cual === 'todas' ? Object.keys(ESCENAS) : cual.split(','), S = await sirve(), b = await abre(); fs.mkdirSync(sal, { recursive: true });
  for (const k of L) { const e = ESCENAS[k]; if (!e) { console.log('no hay', k); continue; } const g = e.partida ? e.partida(+num) : partida(+num, 5), esc = e.monta(g, modo), P = await mesa(b, S.url, modo, g, e.opt || {}), r = await graba(P, esc, path.join(sal, k + '-' + modo + num)); console.log(k, modo, num, JSON.stringify(r)); await P.cierra(); }
  await b.cierra(); S.cierra();
}
export { partida, E };
