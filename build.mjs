import { build } from 'esbuild'; import fs from 'fs'; import { createHash } from 'crypto';
const b64 = p => fs.readFileSync(p).toString('base64');
const F = [['Grenze Gotisch', 700, 'grenze-gotisch/files/grenze-gotisch-latin-700-normal'], ['Alegreya Sans', 500, 'alegreya-sans/files/alegreya-sans-latin-500-normal'], ['Alegreya Sans', 800, 'alegreya-sans/files/alegreya-sans-latin-800-normal']];
const fonts = F.map(f => `@font-face{font-family:"${f[0]}";font-weight:${f[1] === 500 ? '400 600' : f[1] === 800 ? '700 900' : f[1]};font-display:swap;src:url(data:font/woff2;base64,${b64('node_modules/@fontsource/' + f[2] + '.woff2')}) format("woff2")}`).join('\n');
const css = fs.readFileSync('src/styles.css', 'utf8');
const art = '{\n' + fs.readdirSync('assets').sort().map(f => JSON.stringify(f.replace('.webp', '')) + ':"' + b64('assets/' + f) + '"').join(',\n') + '\n}';
const son = '{\n' + fs.readdirSync('sonidos').filter(f => f.endsWith('.mp3')).sort().map(f => JSON.stringify(f.replace('.mp3', '')) + ':"' + b64('sonidos/' + f) + '"').join(',\n') + '\n}';
for (const demo of [true, false]) {
  const plugins = demo ? [{ name: 'nonet', setup(b) { b.onResolve({ filter: /^(peerjs|qrcode-generator)$/ }, a => ({ path: a.path, namespace: 'stub' })); b.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({ contents: 'export default function(){}' })); } }] : [];
  const r = await build({ entryPoints: ['src/ui.js'], bundle: true, write: false, format: 'iife', target: 'chrome63', charset: 'utf8', minifyWhitespace: true, plugins, legalComments: 'none' });
  const js = r.outputFiles[0].text.replace(/<\/script/g, '<\\/script');
  const meta = demo ? '<meta name="claude:search" content="TANON, un juego de mesa digital de estrategia medieval fantástica por turnos, para practicar contra bots. Se construyen aldeas y fortalezas en una isla de hexágonos, se comercia, se ataca y se cumplen misiones secretas. Parecido a los juegos de colonizar islas con recursos y dados. Aspecto de maqueta 3D en miniatura, con reglas ilustradas.">\n' : '';
  const S = [`window.VB_DEMO=${demo};`, `window.VB_ART=${art};`, `window.VB_NOTAS=${fs.readFileSync('sonidos/notas.json', 'utf8').trim()};window.VB_SND=${son};`, `\n${js}`], brokers = [...fs.readFileSync('src/relay.js', 'utf8').match(/BROKERS = .*/)[0].matchAll(/'(wss:\/\/[^']+)'/g)].map(m => { const u = new URL(m[1]); return 'wss://' + u.host; });
  const csp = demo ? '' : `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src ${S.map(x => `'sha256-${createHash('sha256').update(x).digest('base64')}'`).join(' ')}; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; connect-src https://0.peerjs.com wss://0.peerjs.com ${brokers.join(' ')}; base-uri 'none'; form-action 'none'">\n`;
  fs.writeFileSync(demo ? 'practica.html' : 'index.html', `<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"><title>TANON</title>
${csp}${meta}<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1"><meta name="theme-color" content="#2c1c14"><meta name="mobile-web-app-capable" content="yes">
<style>
${fonts}
${css}</style></head><body><div id="app"></div>
<script>${S[0]}</script>
<script>${S[1]}</script>
<script>${S[2]}</script>
<script>${S[3]}</script></body></html>
`);
}
console.log('Listo: index.html y practica.html');
