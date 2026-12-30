// Lo que se mueve sobre el mapa con dibujos de Blender. Aquí se junta todo: taller.js prepara los dibujos, mesa.js es el lienzo con sus partículas
// y cada cosa va en su sitio: dragon.js, fuego.js, ruina.js (edificios que se parten), obra.js (lo que se construye), fiesta.js (el final), eventos.js (los eventos de la ronda y las cartas tranquilas), tropa.js (soldados y orcos), pelea.js (combates y caza), canon.js, botin.js (conquistar, saquear y arrasar) y cartas.js (rayo, incendio, horda y tropas que marchan), gigante.js (el Gigante Palomo) y mar.js (los barcos, los piratas y la tropa que cambia de bando).
import { H, PIE } from './map.js';
import { LAM } from './laminas.js';
import { L, pide, cabe, repasa, repasaDragon, suelta, conPrisa, silueta, mascara } from './taller.js';
import { hazMesas } from './mesa.js';
import { hazRuinas } from './ruina.js';
import { hazObra } from './obra.js';
import { hazEventos } from './eventos.js';
import { hazFiesta } from './fiesta.js';
import { hazFuego } from './fuego.js';
import { hazDragon } from './dragon.js';
import { hazTropa } from './tropa.js';
import { hazPelea } from './pelea.js';
import { hazCanon } from './canon.js';
import { hazBotin } from './botin.js';
import { hazCartas } from './cartas.js';
import { hazGigante } from './gigante.js';
import { hazMar } from './mar.js';

export function makeAnima(X, T) { // T: film, wait, pon, quita, at, snd, shake, para(), posado(), bultos()
  const K = Object.assign({ X, T }, hazMesas(X, T)); K.fuego = hazFuego(K); K.dragon = hazDragon(K); K.ruina = hazRuinas(K); K.tropa = hazTropa(K); K.pelea = hazPelea(K); K.canon = hazCanon(K); K.botin = hazBotin(K); K.cartas = hazCartas(K); K.obra = hazObra(K); K.fiesta = hazFiesta(K); K.ev = hazEventos(K); K.gig = hazGigante(K); K.mar = hazMar(K); const { viaje, talla, vuela } = K.dragon;
  return {
    prepara: async (cols, edifs) => { if (X.calm) return; await pide('humo'); await pide('dragon'); await pide('fuego'); await pide('torre'); if (L.dragon) await repasaDragon(); await K.dragon.descansa(); silueta('aldea0'); silueta('fort0'); ['aldea0', 'fort0', 'corona', 'dragon', 'sold0'].concat(Object.keys(PIE).map(k => 'e_' + k)).forEach(mascara); for (const c of cols) await pide('tropa' + c); await pide('=corona'); await pide('=i_coronaxl'); for (const c of cols) await pide('=aldea' + c); for (const e of edifs) if (LAM[e] && cabe(e, X.lite())) await pide(e); }, // cols: los colores que juegan; edifs: los edificios que hay en el mapa, que alguno se romperá
    lista: async (l, max) => { if (l.some(k => !L[k])) { conPrisa(1); await Promise.race([Promise.all(l.concat('humo').map(pide)), T.wait(max || 1500)]); conPrisa(-1); } return l.every(k => !!L[k]); }, // si no llegan a tiempo, la escena va sin ellas
    cajas: (A, B) => { if (X.calm) return null; const ida = viaje(A, B); return [0, .07, .15, .25, .35, .5, .7, 1].map(q => { const p = ida.en(q), e = talla(p.z), y = p.y - p.z * H * e; return [p.x - 1.1 * e, y - 1.25 * e, p.x + 1.1 * e, y + .75 * e]; }); }, // por dónde pasará el dragón, para que la cámara le deje sitio
    hay: k => K.ruina.sabe(k) && !!LAM[k], mesa: K.mesa, rompe: K.ruina.rompe, vuela, quema: K.fuego.quema, corta: K.corta, caza: K.pelea.caza, asalto: K.pelea.asalto, canon: K.canon.canon, botin: K.botin.botin, fulmina: K.cartas.fulmina, tormenta: K.cartas.tormenta, incendio: K.cartas.incendio, horda: K.cartas.horda, marcha: K.cartas.marcha, fiesta: K.fiesta.fiesta, ev: K.ev, gigante: K.gig.gigante, mar: K.mar, BRAZO: K.gig.BRAZO, contorno: k => (L[k] ? repasa(L[k]) : 0), suelta, monta: K.obra.monta, brota: K.obra.brota, adoquina: K.obra.adoquina, dibujo: k => L[k],
  };
}
