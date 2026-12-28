# TANON

Juego de mesa de estrategia medieval fantástica, de 2 a 6 jugadores. La tele enseña la isla y cada móvil es la mano secreta de su jugador.

## Jugar

1. Abre el juego en la tele (o en un ordenador conectado por HDMI) y pulsa **Abrir mesa en esta pantalla**.
2. Cada jugador escanea el QR con su móvil y pone su nombre.
3. El primero que entra elige la duración, el tamaño de la isla (19, 37 o 61 casillas) y, si queréis, equipos: 2 contra 2, 3 contra 3 o 3 parejas. Después pulsa **Empezar**.

Todos necesitan internet, pero no hace falta que estén en la misma wifi. También se puede practicar en solitario contra bots.

## Qué hay aquí

- `index.html`: el juego completo en un solo archivo.
- `practica.html`: solo la versión contra bots.
- `src/`: el código. Las reglas están en `engine.js`, los bots en `bot.js` y las reglas ilustradas en `rules.js`. Las animaciones de la tele están en `show.js`, la música en `musica.js`, los efectos de sonido en `fx.js` y los premios del final en `premios.js`. El vuelo del dragón y los derrumbes los mueve `anima.js`; `laminas.js` dice dónde está cada dibujo y lo escribe `art/laminas.py`.
- `assets/`: las imágenes del juego.
- `art/`: los programas que crean esas imágenes en 3D con Blender. `dragon.py` monta el dragón articulado postura a postura, `roto.py` parte un edificio en trozos sacados de su propio modelo, `humo.py` hace el polvo y `laminas.py` lo junta todo en `assets/h_*.webp`.
- `sonidos/`: las notas y los golpes con los que se toca la música y los efectos.
- `sonido/`: los programas que los preparan.
- `integrar/`: lo necesario para que el juego viva dentro de ControlLocal, con su guía.

## Cambiar algo

```
npm install
npm run build     # vuelve a crear index.html
npm run simular   # juega partidas entre bots para ver si sigue equilibrado
npm run reglas    # comprueba una por una las reglas: cañón, puertos, reparto, dónde se puede construir, y los pases y ataques entre compañeros
npm run equipos   # lo mismo que simular, pero por equipos
```

Si cambias `index.html` a mano, se perderá al volver a crearlo: los cambios van en `src/`.

## De quién son los sonidos

La música está compuesta para el juego. Los instrumentos son grabaciones de Versilian Studios, de sus bibliotecas [VCSL](https://github.com/sgossner/VCSL) y [VSCO 2 Community Edition](https://github.com/sgossner/VSCO-2-CE), de dominio público (CC0).
