# TANON

Juego de mesa de estrategia medieval fantástica, de 2 a 8 jugadores. La tele enseña la isla y cada móvil es la mano secreta de su jugador.

## Jugar

1. Abre el juego en la tele (o en un ordenador conectado por HDMI) y pulsa **Abrir mesa en esta pantalla**.
2. Cada jugador escanea el QR con su móvil y pone su nombre.
3. El primero que entra elige la duración, el tamaño de la isla (19, 37 o 61 casillas) y, si queréis, equipos: dos equipos iguales (de 2 contra 2 a 4 contra 4), 3 parejas o 4 parejas. Después pulsa **Empezar**.

Todos necesitan internet, pero no hace falta que estén en la misma wifi. También se puede practicar en solitario contra bots.

## Qué hay aquí

- `index.html`: el juego completo en un solo archivo.
- `practica.html`: solo la versión contra bots.
- `src/`: el código. Las reglas están en `engine.js`, los bots en `bot.js` y las reglas ilustradas en `rules.js`. Las animaciones de la tele están en `show.js`, la música en `musica.js`, los efectos de sonido en `fx.js` y los premios del final en `premios.js`. Lo que se mueve sobre el mapa lo junta `anima.js` y cada cosa tiene su archivo: `dragon.js`, `fuego.js`, `ruina.js` (los derrumbes), `tropa.js` (soldados y orcos), `pelea.js` (combates y caza), `canon.js`, `botin.js` (saqueos y conquistas), `cartas.js` (rayo, incendio y horda), `obra.js` (lo que se construye, a trozos), `eventos.js` (los eventos de ronda, el espía, el escudo y la cosecha) `fiesta.js` (la celebración del final), `gigante.js` (el Gigante Palomo) y `mar.js` (los barcos, los piratas y la tropa que cambia de bando), con `mesa.js` (el lienzo y sus partículas) y `taller.js` (prepara los dibujos). `laminas.js` dice dónde está cada dibujo y lo escribe `art/laminas.py`.
- `assets/`: las imágenes del juego.
- `art/`: los programas que crean esas imágenes en 3D con Blender. `dragon.py` monta el dragón articulado postura a postura, `tropa.py` los soldados y los orcos, `roto.py` parte cada edificio en trozos sacados de su propio modelo, `humo.py` hace el polvo, `bichos.py` la oveja, la langosta, el espía y la carreta, `caras.py` las seis reacciones, `gigante.py` el Gigante Palomo, `barco.py` los barcos y el cofre, y `laminas.py` lo junta todo en `assets/h_*.webp`.
- `sonidos/`: las notas y los golpes con los que se toca la música y los efectos.
- `sonido/`: los programas que los preparan.
- `integrar/`: lo necesario para que el juego viva dentro de ControlLocal, con su guía.

- `pruebas/escenas/`: graba las escenas en vídeo con su sonido y las comprueba una por una.

## Durante la partida

- **Reacciones.** El botón de la cara, abajo a la izquierda del mapa en el móvil, manda una de las seis a la tele, también cuando no es tu turno. Una cada 4 segundos por jugador.
- **Tiempo por turno.** Se elige en la sala: sin límite (lo normal), 60, 90 o 120 segundos. Se ve en la tele y en todos los móviles, y no corre mientras la tele enseña una escena ni mientras se apuesta.
- **Al acabar.** La tele repite la jugada de la partida y el ganador lo celebra en su capital; después salen la clasificación y los premios. Los móviles esperan a la tele para no decir antes quién ha ganado. En la partida de práctica, un toque lo salta.

- **Gigante Palomo.** La carta más rara: sale 1 de cada 50 (`GIGANTE_CADA`, en `src/engine.js`). Destruye una fortaleza rival que no sea capital, esté donde esté, con sus tropas y su edificio especial, y deja el sitio libre. Sale del asentamiento de tu equipo más cercano. Ni el escudo ni la tregua lo paran.
- **Barcos.** Cuestan 2 de madera y 1 oveja, uno por asentamiento de la costa y 3 como mucho por jugador. Cada uno trae 1 recurso al empezar tu turno y puede llevar hasta 3 tropas a atacar cualquier asentamiento de la costa. Una vez por turno, un barco puede abordar a otro: un dado cada uno, +1 con cañón en el puerto, y el que saca menos se hunde. El evento de los piratas hunde los barcos que saquen 1 o 2.
- **Apuestas.** Cuando se ataca una fortaleza o una capital, o se sale a cazar al dragón, los que no pelean tienen 10 segundos (`APUESTA`, en `src/table.js`) para apostar 1 recurso desde el móvil. Si aciertan reciben 2, o 3 si gana quien tenía menos del 35 %.
- **Traición.** Una carta que pasa una tropa rival a tu asentamiento más cercano donde quepa.
- **Tesoro del dragón.** Crece 1 recurso por ronda y con todo lo que se descarta al salir un 7, hasta 10. Se lo lleva entero quien lo caza, además del punto y los 2 de maná.

## Cambiar algo

```
npm install
npm run build     # vuelve a crear index.html
npm run simular   # juega partidas entre bots para ver si sigue equilibrado
npm run reglas    # comprueba una por una las reglas: cañón, puertos, reparto, dónde se puede construir, y los pases y ataques entre compañeros
npm run equipos   # lo mismo que simular, pero por equipos
```

Para ver y comprobar las escenas hacen falta Chrome (o la variable `CHROME` con la ruta de otro navegador) y ffmpeg:

```
node pruebas/escenas/grabar.mjs fortaleza tele 6 /tmp/escenas    # graba una escena, en tele o movil
node pruebas/escenas/probar.mjs todas 8 tele,movil               # normal, saltada, lite, con menos movimiento y con bots rápidos
npm i --no-save peer@1 && node pruebas/escenas/moviles.mjs 6     # una mesa con la tele y seis móviles conectados
```

La tele y los móviles tienen que llevar la misma versión (`VER`, en `src/engine.js`).

Si cambias `index.html` a mano, se perderá al volver a crearlo: los cambios van en `src/`.

## De quién son los sonidos

La música está compuesta para el juego. Los instrumentos son grabaciones de Versilian Studios, de sus bibliotecas [VCSL](https://github.com/sgossner/VCSL) y [VSCO 2 Community Edition](https://github.com/sgossner/VSCO-2-CE), de dominio público (CC0).
