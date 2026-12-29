# TANON dentro de ControlLocal

El juego vive entero en la app: se copia a una carpeta suya y se abre desde un apartado. No necesita estar publicado en ningún otro sitio. Se entra con el nombre de la cuenta ya puesto, sin códigos, y al salir se vuelve a la app.

| Archivo | Qué es |
| --- | --- |
| `instalar.sh` | Copia el juego (`juego.html`) y sus imágenes a la carpeta que se le diga. |
| `apartado.html` | El apartado, con sus estilos y su JavaScript. Se pega dentro de una página de la app. |
| `portada.webp`, `logo.webp`, `icono.webp` | Imágenes para el apartado, la tarjeta del Inicio y el menú. |

## Pasos

1. **Código.** Deja este repositorio en la Raspberry, fuera de la carpeta pública de la web. Es el código del juego: sirve de copia y para cambiarlo más adelante.
2. **Juego.** Cópialo a los archivos estáticos de la app, de forma que se abra en `/tanon/juego.html`:

   ```
   sh integrar/instalar.sh /ruta/de/la/app/archivos-estaticos/tanon
   ```

   Si en la app esa dirección es otra (por ejemplo `/static/tanon/`), cámbiala en `data-juego` y en las dos imágenes de `apartado.html`.
3. **Página.** Crea una página «TANON» como las demás de la app, con el mismo inicio de sesión, y pega dentro `apartado.html`.
4. **Nombre.** En `data-nombre` va el nombre de quien ha entrado. Escápalo para HTML con la función que ya use la app, porque puede llevar comillas u otros símbolos. Si se deja vacío, el juego lo pregunta.
5. **Cuenta y ranking.** En `data-cuenta` va el identificador interno de quien ha entrado (su número o su usuario, no el correo), también escapado. En `data-ranking`, la dirección de la app que guarda las partidas; está explicada en «Ranking».
6. **Código de la mesa.** En `data-mesa` van 4 letras de la A a la Z, sin Ñ y siempre las mismas. Es lo que une la tele con los móviles. Guárdalo en la configuración de la app.
7. **Accesos.** Añade la entrada en el menú con `icono.webp` y una tarjeta en el Inicio.
8. **Tele y seguridad.** Repasa «La tele» y «Cómo se sirve el juego».

Los colores salen de las variables de ControlLocal (`--superficie`, `--degradado-acento`, `--ambar`…). Si alguna no existe, se usa el color que lleva al lado.

### Tarjeta para el Inicio

Usa la clase de tarjeta que ya tenga la app y pon esto dentro:

```html
<a href="RUTA-DEL-APARTADO" aria-label="Jugar a TANON" style="position:relative; display:block; overflow:hidden; min-height:132px; border-radius:22px;">
  <img src="/tanon/portada.webp" alt="" style="position:absolute; top:0; left:0; width:100%; height:100%; object-fit:cover; object-position:50% 30%;">
  <span style="position:absolute; top:0; right:0; bottom:0; left:0; background:linear-gradient(rgba(18,15,26,0) 35%, rgba(18,15,26,.88));"></span>
  <img src="/tanon/logo.webp" alt="" style="position:absolute; left:10px; bottom:9px; width:56%; max-width:170px; height:auto;">
</a>
```

## La tele

En la tele se abre la app, se entra en el apartado y se pulsa «Abrir la mesa en esta pantalla». En una pantalla grande es el botón principal.

La tele enseña un QR para quien no tenga cuenta en la app. Lleva la dirección con la que la tele ha abierto el juego. Si la tele abre la app con una dirección que un móvil no puede usar, por ejemplo `http://localhost`, pon en `data-publica` la dirección completa que sí vale, como `https://mi-app.example/tanon/juego.html`. Con `localhost` y `data-publica` vacío, la tele no enseña el QR y dice «Entra desde la app».

Si se cierra la mesa a media partida, al volver a abrirla sigue sola cuando han pasado menos de 15 minutos; si han pasado más, pregunta. Si alguien abre la mesa en otra pantalla, el juego avisa y la partida sigue donde estaba.

**Sonido.** La música y los efectos salen por la tele. Arrancan solos porque la mesa se abre pulsando un botón de la app; si el navegador no los deja, el juego pide pulsar OK en el mando. Se cambian abajo a la derecha en la tele, o desde el menú del móvil de quien manda la mesa.

## Ranking

Cuando acaba una partida, la pantalla que tiene la mesa le cuenta a la página del apartado cómo ha quedado, y esa página lo guarda en la app. La app solo tiene que guardar una lista de partidas y devolverla: las victorias, las rachas y el campeón los calcula `apartado.html`. Cuentan las partidas en las que han jugado al menos dos personas; los bots no salen.

Hace falta una dirección nueva en la app, por ejemplo `/api/tanon/partidas`, solo para quien haya iniciado sesión:

| Petición | Qué hace | Qué devuelve |
| --- | --- | --- |
| `GET` | Nada | `{"partidas": [ … ]}`, de la más antigua a la más nueva |
| `POST` con una partida en JSON | La guarda, salvo que ya haya una con el mismo `id` | Lo mismo que `GET`, con la partida ya dentro |

Una partida es así:

```json
{ "id": "k3f9a2mb8x1", "rondas": 14, "meta": 15, "casillas": 37, "equipos": 0,
  "jugadores": [
    { "nombre": "Ana", "cuenta": "7", "bot": false, "puntos": 15, "gana": true, "equipo": "" },
    { "nombre": "Luis", "cuenta": "12", "bot": false, "puntos": 11, "gana": false, "equipo": "" } ] }
```

`cuenta` llega vacía si alguien ha entrado con el QR sin cuenta; entonces cuenta su nombre. Al guardar:

- Quédate solo con esos campos y añade la fecha en el servidor.
- Rechaza con un 400 lo que no encaje: más de 8 KB, `id` que no sea de 8 a 40 letras o números, menos de 2 o más de 8 jugadores, nombres de más de 24 letras, cuentas de más de 60, o puntos que no sean un número entero de 0 a 200.
- Guárdalo donde la app guarde sus datos (su base de datos, o un archivo JSON fuera de la carpeta pública). Si es un archivo, escribe en uno temporal y renómbralo, para no dejarlo a medias.
- Si la app pide un testigo CSRF en sus `POST`, añádelo a las cabeceras en la función `pide()` de `apartado.html`.
- Para empezar de cero, basta con vaciar esa lista. Haz una copia antes.

Si la app no contesta, la partida espera en esa pantalla y se manda la próxima vez. Si `data-ranking` se deja vacío, el ranking funciona igual, pero se guarda solo en el navegador de la tele.

## Cómo se sirve el juego

- **Sin iniciar sesión.** `juego.html` y las tres imágenes se sirven como el resto de archivos estáticos. No llevan ningún dato de la app. Si se protegen con el inicio de sesión, el QR solo vale para quien tenga cuenta.
- **`Content-Security-Policy`.** El juego lleva la suya dentro: solo ejecuta su propio código y no puede hacer peticiones a la app; el ranking lo guarda la página del apartado. Si la app manda esa cabecera, que no la mande en `juego.html`, porque se aplicarían las dos. En la página del apartado, si no se permiten estilos o JavaScript dentro del HTML, pásalos a sus archivos.
- **`X-Frame-Options`.** En `juego.html` tiene que ser `SAMEORIGIN` o no estar. Con `DENY` no se abre.
- **`Permissions-Policy`.** Que no bloquee `autoplay`, `fullscreen` ni `screen-wake-lock` para la propia app.
- **Service worker.** Que no guarde `juego.html`, o sube la versión de su caché en cada actualización.
- **Páginas que se cargan con JavaScript.** Si la app mete las páginas con `innerHTML`, los `<script>` de dentro no se ejecutan. Pasa el JavaScript de `apartado.html` al general de la app. Funciona igual, porque busca el apartado al pulsar.
- **http o https.** Funciona con los dos. Con http, el navegador no deja mantener la pantalla encendida, así que los móviles y la tele pueden apagarla a media partida. Con https no pasa.

El juego usa internet para poner en contacto la tele con los móviles (`0.peerjs.com`). Si la red no permite la conexión directa, las jugadas pasan cifradas por un servidor público.

## Enlaces directos

`apartado.html` ya los usa. Van detrás de `juego.html`:

| Enlace | Qué abre |
| --- | --- |
| `#jugar&mesa=ABCD&nombre=Ana` | Entra en la mesa. Si aún no está abierta, espera y entra sola. |
| `#tele&mesa=ABCD` | Abre la mesa en esa pantalla. Con `&web=` se cambia la dirección del QR. |
| `#practicar` | Partida contra bots. |
| `#reglas` | Cómo se juega. |

`nombre` y `web` van codificados (`encodeURIComponent`). `id` es opcional: un texto al azar de 12 a 50 letras o números que identifica a ese móvil, para que recupere su sitio si se corta. `cuenta` también es opcional: el identificador de quien juega, para el ranking.

El juego y la página que lo contiene se hablan con `postMessage`: al salir, el juego manda `{ tanon: 'salir' }`; al acabar una partida, `{ tanon: 'fin', partida }`; y la página le manda la tabla con `{ tanon: 'ranking', filas }`.

## Actualizar el juego

1. Cambia lo que haga falta en `src/` y ejecuta `npm install` y `npm run build`. Eso vuelve a crear `index.html`.
2. Repite `instalar.sh`.
3. Suma uno al número de `?v=` de `data-juego`, para que los móviles no se queden con la versión anterior.
4. Si `apartado.html` ha cambiado, pégalo otra vez en la página conservando los datos que ya tenía puestos (`data-mesa`, `data-nombre`…).

## Comprobarlo

1. Con la sesión iniciada, el apartado se ve bien en el móvil y en una pantalla grande.
2. «Entrar a la mesa» sin mesa abierta dice que todavía no hay ninguna.
3. Al abrir la mesa en otra pantalla, ese móvil entra solo y con su nombre.
4. El botón Atrás y «Salir» devuelven al apartado, y se puede volver a entrar en la partida.
5. El QR de la tele lleva a una dirección que abre un móvil.
6. Sin sesión, la dirección del ranking no contesta. Con sesión, un `POST` de prueba aparece en el apartado; bórralo después.
7. En la tele se oye la música de la sala.
8. El resto de la app sigue igual.

## Quitarlo

Borra la página, la entrada del menú, la tarjeta y la carpeta `tanon` de los archivos estáticos. En el servidor solo quedan las partidas del ranking y su dirección: quítalas también.
