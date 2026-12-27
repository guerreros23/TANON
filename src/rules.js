// Reglas ilustradas, consejos de la primera partida y diapositivas de la tele.
import { RES, COST, EDIF, CARDS, EVENTS, MISSIONS, MISSION_PTS, TRUCE_ROUNDS, REACH, HAND_LIMIT, DRAGON_HP, winChance } from './engine.js';
import { icon, pic, die } from './map.js';
const cost = k => '<span class="cost">' + RES.filter(r => COST[k][r]).map(r => '<span>' + COST[k][r] + icon(r) + '</span>').join('') + '</span>';
const st = (n, t, d) => '<li><b>' + n + '</b><span><strong>' + t + '</strong> ' + d + '</span></li>';
const line = (ic, t, d, r) => '<div class="it">' + icon(ic) + '<span><b>' + t + '</b><small>' + d + '</small></span>' + (r || '<span></span>') + '</div>';
const pct = d => Math.round(winChance(d + 10, 10) * 100);
export const CHAP = [['meta', 'Objetivo'], ['turno', 'Tu turno'], ['cons', 'Construir'], ['ataq', 'Atacar'], ['drag', 'Dragón'], ['cart', 'Cartas'], ['even', 'Eventos'], ['misi', 'Misiones']];
export function rules(k, target) {
  switch (k) {
    case 'meta': return pic('e_levas', 'ban') + '<h3>Gana quien llegue antes a ' + (target || 10) + ' puntos</h3><p>Tienes que llegar durante tu propio turno.</p>' +
      line('aldea', 'Aldea', 'Cada una que tengas.', '<em>1</em>') + line('fortaleza', 'Fortaleza', 'Una aldea mejorada.', '<em>2</em>') + line('templo', 'Gran templo', 'Solo puedes tener uno.', '<em>1</em>') + line('rollo', 'Misión secreta', 'Empiezas con dos.', '<em>' + MISSION_PTS + '</em>') +
      line('dragon', 'Vencer al dragón', 'Cada vez que lo logres.', '<em>1</em>') + line('espadas', 'Señor de la guerra', 'Quien más combates gane, desde 4.', '<em>2</em>') + line('camino', 'Gran calzada', 'El camino seguido más largo, desde 5 tramos.', '<em>2</em>') + line('carta', 'Reliquia', 'Una carta que vale puntos en secreto.', '<em>1</em>');
    case 'turno': return pic('e_granero', 'ban') + '<h3>Qué haces en tu turno</h3><ol class="steps">' + st(1, 'Tira los dados.', 'Todas las casillas con ese número dan recursos a quien tenga un asentamiento en sus esquinas: 1 por aldea y 2 por fortaleza. Cobráis todos, no solo quien tira.') + st(2, 'Haz lo que quieras,', 'en el orden que quieras: construir, cambiar recursos, mover tropas, atacar una vez y jugar una carta.') + st(3, 'Termina el turno.', 'Pasa al siguiente jugador.') + '</ol>' +
      '<div class="res5">' + RES.map((r, i) => '<div>' + icon(r) + '<small>' + ['Bosque', 'Cantera', 'Campos', 'Mina', 'Círculo'][i] + '</small></div>').join('') + '</div><h3>Qué números salen más</h3><p>El 6 y el 8, en rojo, son los que más salen. Cuantos más puntitos tenga la ficha, más probable es.</p><h3>Cambiar recursos</h3><p>Con los demás jugadores, lo que acordéis. Con la banca, 4 iguales por 1. Un mercado lo baja a 3, y dos mercados a 2.</p><h3>Cómo se empieza</h3><p>Cada uno coloca dos aldeas con su camino. La primera es tu <strong>capital</strong>. La segunda te da los recursos de sus casillas.</p>';
    case 'cons': return '<h3>Lo básico</h3>' + line('camino', 'Camino', 'Sale de otro camino o asentamiento tuyo.', cost('camino')) + line('aldea', 'Aldea', 'Al final de un camino tuyo y a 2 tramos o más de cualquier otra. Trae 1 tropa.', cost('aldea')) + line('fortaleza', 'Fortaleza', 'Mejora una aldea tuya. Produce el doble.', cost('fortaleza')) + line('tropa', 'Tropa', 'Caben 3 en una aldea y 5 en una fortaleza.', cost('tropa')) + line('carta', 'Carta', 'Robas una al azar.', cost('carta')) +
      '<h3>Edificios especiales</h3><p>Uno por asentamiento. No dan recursos: dan ventajas.</p>' + Object.keys(EDIF).map(e => line(e, EDIF[e].n, EDIF[e].d, cost(e))).join('');
    case 'ataq': return pic('c_mercenarios', 'ban') + '<h3>Cuándo puedes atacar</h3><ul class="dots"><li>Desde la <strong>ronda ' + (TRUCE_ROUNDS + 1) + '</strong>. Antes hay paz.</li><li><strong>Una vez por turno</strong>, contando la caza del dragón.</li><li>A un asentamiento a <strong>' + REACH + ' tramos o menos</strong> del tuyo. Se cuentan los bordes de las casillas, haya camino o no.</li><li>Con al menos <strong>1 tropa</strong> en el sitio desde el que atacas.</li><li>No si el rival tiene un escudo arcano o hay tregua sagrada.</li></ul>' +
      '<h3>Cómo se resuelve</h3><div class="duel"><div><b>Quien ataca</b><p>Tropas que mandas<br>+1 si sale de un cuartel<br>+ un dado</p></div><div><b>Quien defiende</b><p>Tropas que hay dentro<br>+2 si tiene muralla<br>+1 si es fortaleza<br>+ un dado</p></div></div><p><strong>Gana el número más alto. Si hay empate, gana quien defiende.</strong></p>' +
      '<div class="ej"><h4>Ejemplo</h4><div class="cb"><div>' + pic('i_sold0', 'sol') + '<small>Mandas 3 tropas</small>' + die(4) + '<b>7</b></div><strong>contra</strong><div>' + pic('i_sold1', 'sol flip') + '<small>1 tropa y muralla</small>' + die(1) + '<b>4</b></div></div><p>Ganas por 3, así que puedes quedarte la aldea.</p></div>' +
      '<h3>Si ganas</h3><p>Las tropas que defendían desaparecen. Si había alguna, tú pierdes 1. Después eliges:</p>' + line('trato', 'Saquear', 'Robas 2 recursos al azar, o 3 si es una fortaleza.') + line('aldea', 'Conquistar', 'La aldea pasa a ser tuya. Hace falta ganar por 3 o más y que te quede al menos 1 tropa.') + line('muralla', 'Arrasar', 'Destruyes su edificio especial.') +
      '<h3>Si pierdes</h3><p>Pierdes la mitad de las tropas que mandaste, redondeando hacia arriba. Si quien defiende tenía 2 o más, pierde 1.</p><h3>Lo que no se puede conquistar</h3><p>Las <strong>capitales</strong> y las <strong>fortalezas</strong>. Se pueden saquear, pero nadie se queda fuera de la partida.</p>' +
      '<h3>Tus opciones de ganar</h3><div class="odds">' + [-2, -1, 0, 1, 2, 3].map(d => '<div><i style="height:' + pct(d) + '%"></i><b>' + pct(d) + ' %</b><small>' + (d === 0 ? 'Igual' : (d > 0 ? '+' : '−') + Math.abs(d)) + '</small></div>').join('') + '</div><p class="dim">Diferencia entre tu fuerza y la suya, sin contar los dados. El juego te enseña el porcentaje antes de atacar.</p>';
    case 'drag': return pic('e_vuelo', 'ban') + '<h3>Cuando sale un 7</h3><ol class="steps">' + st(1, 'Tributo.', 'Quien tenga más de ' + HAND_LIMIT + ' recursos descarta la mitad.') + st(2, 'El dragón se mueve.', 'Quien tiró lo manda a otra casilla, que deja de producir mientras siga ahí.') + st(3, 'Robo.', 'Quien tiró roba 1 recurso a un rival que toque esa casilla.') + '</ol><h3>Cazar al dragón</h3><p>Si está en una casilla que toca un asentamiento tuyo con tropas, puedes atacarlo desde el menú Tropas. Suma las tropas que mandas, +1 si hay cuartel, y un dado. Con <strong>' + DRAGON_HP + ' o más</strong> ganas 1 punto y 2 de maná, pierdes 1 tropa y el dragón vuelve a su guarida. Si no llegas, pierdes la mitad de las tropas.</p><p>Cuenta como tu ataque del turno.</p>';
    case 'cart': return '<h3>Cómo se usan</h3><p>Robar una cuesta ' + cost('carta') + '</p><p>La juegas a partir de tu <strong>siguiente turno</strong>, y solo <strong>una por turno</strong>.</p><div class="deck">' + Object.keys(CARDS).map(c => cardHTML(c)).join('') + '</div>';
    case 'even': return '<h3>Un evento por ronda</h3><p>Desde la ronda 2. Afecta a todos y dura hasta que vuelve a empezar la ronda.</p>' + Object.keys(EVENTS).map(e => '<div class="evr">' + pic('e_' + e) + '<span><b>' + EVENTS[e].n + '</b><small>' + EVENTS[e].d + '</small></span></div>').join('');
    case 'misi': return pic('c_reliquia', 'ban') + '<h3>Dos misiones secretas</h3><p>Solo las ves tú, tocando tus puntos arriba. En cuanto cumples una, se enseña a todos y suma ' + MISSION_PTS + ' puntos. No se pierde aunque luego dejes de cumplirla.</p>' + Object.keys(MISSIONS).map(m => line('rollo', MISSIONS[m].n, MISSIONS[m].d)).join('');
  }
  return '';
}
export const cardHTML = (k, foot, cls) => '<div class="card ' + (cls || '') + '">' + pic('c_' + k) + '<h4>' + CARDS[k].n + '</h4><p>' + CARDS[k].d + '</p>' + (foot || '') + '</div>';
// Lo que va contando la tele mientras entra la gente
export const SLIDES = [
  ['e_levas', 'Gana quien llegue antes a la meta', 'Las aldeas valen 1 punto, las fortalezas 2 y cada misión secreta ' + MISSION_PTS + '.'],
  ['e_granero', 'Los dados reparten', 'Si sale el número de una casilla que tocas, cobras. El 6 y el 8 son los que más salen.'],
  ['e_feria', 'Hablad y negociad', 'En tu turno puedes ofrecer tratos a todos. Con la banca es más caro.'],
  ['c_mercenarios', 'Atacar desde la ronda ' + (TRUCE_ROUNDS + 1), 'Tus tropas y un dado contra las suyas y un dado. En empate gana quien defiende.'],
  ['c_rayo', 'Tu capital es intocable', 'Las capitales y las fortalezas se saquean, pero no se conquistan.'],
  ['e_vuelo', 'Con un 7 despierta el dragón', 'Bloquea una casilla y roba. Si pasa cerca de tus tropas, puedes cazarlo.'],
  ['e_horda', 'Cada ronda, un evento', 'Tormentas, ferias, orcos… Ten siempre un par de tropas por si acaso.'],
];
// Consejos que salen una sola vez, justo cuando hacen falta
export const TIPS = [
  ['ini', c => c.v.phase === 'setup' && c.mine && c.v.sub === 'aldea' && !c.has, 'Busca una esquina que toque números rojos (6 y 8) y recursos distintos. Esta será tu capital: nadie podrá quitártela.'],
  ['ini2', c => c.v.phase === 'setup' && c.mine && c.v.sub === 'aldea' && c.has, 'La segunda aldea te da ahora los recursos de sus casillas. Elige lo que te falte.'],
  ['tira', c => c.v.phase === 'roll' && c.mine, 'Empieza tu turno tirando los dados. Todos cobran de las casillas que salgan.'],
  ['main', c => c.v.phase === 'main' && c.mine, 'Ahora construye, cambia o recluta. El número amarillo te dice cuántas cosas puedes construir ya.'],
  ['misi', c => c.v.phase === 'main' && c.mine && c.v.round >= 2, 'Toca tus puntos, arriba, para ver tus dos misiones secretas. Valen ' + MISSION_PTS + ' puntos cada una.'],
  ['ataq', c => c.v.phase === 'main' && c.mine && c.v.round > TRUCE_ROUNDS, 'Se acabó la paz: ya podéis atacar. Deja tropas en casa, porque los demás también pueden.', 'ataq'],
  ['drag', c => c.v.phase === 'dragon' && c.mine, 'Manda el dragón a una casilla de un rival. Dejará de producir y le robas 1 recurso.', 'drag'],
];
