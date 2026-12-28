// Premios del final: a cada uno se le busca lo que ha hecho más que nadie.
import { longest, points } from './engine.js';
const un = (n, a, b) => n + ' ' + (n === 1 ? a : b), dec = n => n.toFixed(1).replace('.', ',');
const S = (p, k) => (p.st && p.st[k]) || 0;
// k, icono, título, valor que se compara, mínimo para darlo y qué se cuenta. menos: gana el valor más bajo. solo: el título exige ser el primero
const LISTA = [
  { k: 'mano', ic: 'a_espia', n: 'Mano larga', v: p => S(p, 'robo'), min: 3, d: (x, p) => 'Quitó ' + un(x, 'recurso', 'recursos') + ' a los demás.' },
  { k: 'canon', solo: 1, ic: 'i_canon', n: 'Rey del cañón', v: p => S(p, 'diana'), min: 2, d: (x, p) => 'Acertó ' + x + ' de ' + un(S(p, 'tiro'), 'cañonazo', 'cañonazos') + '.' },
  { k: 'terror', solo: 1, ic: 'i_cuartel', n: 'El terror de la isla', v: p => S(p, 'baja'), min: 4, d: x => 'Acabó con ' + un(x, 'tropa', 'tropas') + '.' },
  { k: 'muro', ic: 'i_muralla', n: 'Muro de piedra', v: p => S(p, 'defG'), min: 2, d: x => 'Aguantó ' + un(x, 'asalto', 'asaltos') + '.' },
  { k: 'gafe', solo: 1, ic: 'dado1', n: 'El más gafe', menos: 1, v: p => (S(p, 'dn') >= 4 ? S(p, 'ds') / S(p, 'dn') : null), max: 3.1, d: x => 'Sacó un ' + dec(x) + ' de media en sus dados de batalla.' },
  { k: 'potra', solo: 1, ic: 'dado6', n: 'Vaya potra', v: p => (S(p, 'dn') >= 4 ? S(p, 'ds') / S(p, 'dn') : 0), min: 4, d: x => 'Sacó un ' + dec(x) + ' de media en sus dados de batalla.' },
  { k: 'quemado', ic: 'i_dragon', n: 'Chamuscado', v: p => S(p, 'quema'), min: 4, d: x => 'El 7 le hizo tirar ' + un(x, 'recurso', 'recursos') + '.' },
  { k: 'tratante', ic: 'i_mercado', n: 'Tratante', v: p => S(p, 'cambio'), min: 4, d: x => 'Hizo ' + un(x, 'cambio', 'cambios') + '.' },
  { k: 'obrero', ic: 'i_aldea', n: 'Manos a la obra', v: p => S(p, 'obra'), min: 5, d: x => 'Levantó ' + un(x, 'construcción', 'construcciones') + '.' },
  { k: 'granero', ic: 'i_trigo', n: 'Buenas tierras', v: p => S(p, 'prod'), min: 12, d: x => 'Sacó ' + un(x, 'recurso', 'recursos') + ' de sus casillas.' },
  { k: 'mago', ic: 'i_carta', n: 'Baraja mágica', v: p => p.played || 0, min: 3, d: x => 'Jugó ' + un(x, 'carta', 'cartas') + '.' },
  { k: 'pobre', ic: 'i_saco', n: 'Bolsillo roto', v: p => S(p, 'perd'), min: 4, d: x => 'Le quitaron ' + un(x, 'recurso', 'recursos') + '.' },
  { k: 'camino', ic: 'i_camino', n: 'Culo inquieto', v: (p, s, i) => longest(s, i), min: 5, d: x => 'Hizo un camino de ' + x + ' tramos.' },
  { k: 'dragon', ic: 'dado4', n: 'Despierta dragones', v: p => S(p, 'siete'), min: 3, d: x => 'Sacó ' + un(x, 'siete', 'sietes') + '.' },
  { k: 'paz', ic: 'i_oveja', n: 'Más manso que un cordero', v: p => (S(p, 'atq') + S(p, 'tiro') ? 0 : 1), min: 1, d: () => 'No atacó a nadie en toda la partida.' },
  { k: 'socio', ic: 'i_trato', n: 'Buen compañero', v: p => S(p, 'dado'), min: 3, d: x => 'Pasó ' + un(x, 'recurso', 'recursos') + ' a su equipo.' },
];
// Devuelve [{ k, ic, n, d, p }]: uno por jugador, de lo que más destaca, y si sobran huecos alguno más
export function awards(s, max) {
  const N = s.players.length, tope = max || Math.max(4, N), c = [], casi = [];
  LISTA.forEach((L, o) => {
    const v = s.players.map((p, i) => L.v(p, s, i)), ok = v.map((x, i) => (x === null ? -1 : i)).filter(i => i >= 0); if (!ok.length) return;
    const by = ok.slice().sort((a, b) => (L.menos ? v[a] - v[b] : v[b] - v[a])), x = v[by[0]], y = by.length > 1 ? v[by[1]] : 0, da = (i, m) => ({ k: L.k, ic: L.ic, n: L.n, d: L.d(v[i], s.players[i]), p: i, o, m });
    if ((L.menos ? x <= L.max : x >= L.min) && (by.length < 2 || x !== y)) c.push(da(by[0], L.menos ? (y - x) / y : (x - y) / x)); // cuánto le saca al segundo
    if (!L.solo && !L.menos) by.forEach(i => { if (v[i] >= L.min) casi.push(da(i, v[i] / x)); });
  });
  const mejor = (a, b) => b.m - a.m || a.o - b.o, out = [], de = {}, ya = {}, pon = a => { de[a.p] = (de[a.p] || 0) + 1; ya[a.k] = 1; out.push(a); };
  c.sort(mejor).forEach(a => { if (!de[a.p]) pon(a); });
  casi.sort(mejor).forEach(a => { if (!de[a.p] && !ya[a.k]) pon(a); }); // a quien no es el primero en nada, lo que mejor se le haya dado
  s.players.forEach((p, i) => { if (!de[i]) { const t = points(s, i, true).total; pon({ k: 'duro' + i, ic: 'i_tropa', n: 'Duro de pelar', p: i, d: 'Llegó hasta el final con ' + un(t, 'punto', 'puntos') + '.' }); } }); // nadie se va de vacío
  for (let v = 1; v < 3 && out.length < tope; v++) c.forEach(a => { if (out.length < tope && !ya[a.k] && de[a.p] <= v) pon(a); });
  return out.map(a => ({ k: a.k, ic: a.ic, n: a.n, d: a.d, p: a.p }));
}
