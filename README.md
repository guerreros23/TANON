# TANON

Juego de mesa de estrategia medieval fantástica, de 2 a 6 jugadores. La tele enseña la isla y cada móvil es la mano secreta de su jugador.

## Jugar

1. Abre la web del juego en la tele (o en un ordenador conectado por HDMI) y pulsa **Abrir mesa en esta pantalla**.
2. Cada jugador escanea el QR con su móvil y pone su nombre.
3. El primero que entra elige la duración y el tamaño de la isla (19, 37 o 61 casillas) y pulsa **Empezar**.

Todos necesitan internet, pero no hace falta que estén en la misma wifi. También se puede practicar en solitario contra bots.

## Qué hay aquí

- `index.html`: el juego completo en un solo archivo. Es lo que publica GitHub Pages.
- `practica.html`: solo la versión contra bots.
- `src/`: el código. Las reglas están en `engine.js`, los bots en `bot.js` y las reglas ilustradas en `rules.js`. Las animaciones de la tele están en `show.js`.
- `assets/`: las imágenes del juego.
- `art/`: los programas que crean esas imágenes en 3D con Blender.
- `integrar/`: un apartado listo para meter el juego dentro de otra app web, con su guía.

## Cambiar algo

```
npm install
npm run build     # vuelve a crear index.html
npm run simular   # juega partidas entre bots para ver si sigue equilibrado
```

Si cambias `index.html` a mano, se perderá al volver a crearlo: los cambios van en `src/`.
