# Meter TANON en otra app

Con esto, una app web (por ejemplo, ControlLocal) tiene su propio apartado de TANON. Se entra con el nombre de la cuenta ya puesto, sin códigos ni QR, y al salir se vuelve a la app.

| Archivo | Qué es |
| --- | --- |
| `apartado.html` | El apartado entero, con sus estilos y su JavaScript. Se pega dentro de una página de la app. |
| `portada.webp`, `logo.webp`, `icono.webp` | Imágenes para el apartado, la tarjeta del Inicio y los menús. |

El juego no se copia a la app: se abre a pantalla completa desde `https://guerreros23.github.io/TANON/`. Así la app siempre tiene la última versión. Los móviles y la tele necesitan internet.

## Pasos

1. **Página.** Crea una página «TANON» como las demás de la app, con el mismo inicio de sesión, y pega dentro `apartado.html`.
2. **Nombre.** En `data-nombre` va el nombre de quien ha entrado. Escápalo para HTML con la función que ya use la app, porque puede llevar comillas u otros símbolos. Si se deja vacío, el juego lo pregunta.
3. **Código de la mesa.** En `data-mesa` van 4 letras de la A a la Z, sin Ñ y siempre las mismas. Es lo que une la tele con los móviles. Guárdalo en la configuración de la app y no lo subas a un sitio público.
4. **Accesos.** Añade la entrada en el menú y, si la app tiene Inicio con tarjetas, una tarjeta.
5. **Seguridad de la app.** Repasa la lista de abajo.

Los colores salen de las variables de ControlLocal (`--superficie`, `--degradado-acento`, `--ambar`…). Si alguna no existe, se usa el color que lleva al lado, así que el apartado se ve bien aunque falten.

### Tarjeta para el Inicio

Usa la clase de tarjeta que ya tenga la app y pon esto dentro. Lo importante es la portada de fondo y el logotipo encima:

```html
<a href="RUTA-DEL-APARTADO" aria-label="Jugar a TANON" style="position:relative; display:block; overflow:hidden; min-height:132px; border-radius:22px;">
  <img src="https://guerreros23.github.io/TANON/integrar/portada.webp" alt="" style="position:absolute; top:0; left:0; width:100%; height:100%; object-fit:cover; object-position:50% 30%;">
  <span style="position:absolute; top:0; right:0; bottom:0; left:0; background:linear-gradient(rgba(18,15,26,0) 35%, rgba(18,15,26,.88));"></span>
  <img src="https://guerreros23.github.io/TANON/integrar/logo.webp" alt="" style="position:absolute; left:10px; bottom:9px; width:56%; max-width:170px; height:auto;">
</a>
```

## Lista de seguridad de la app

Solo hace falta tocar lo que la app ya use:

- **`Content-Security-Policy`**: permitir `https://guerreros23.github.io` en `frame-src` y en `img-src`. Si la app no deja JavaScript o estilos dentro del HTML, pásalos a sus archivos.
- **`Permissions-Policy`**: no bloquear `autoplay`, `fullscreen` ni `screen-wake-lock` para ese mismo origen.
- **`Cross-Origin-Embedder-Policy`**: con `require-corp` el juego no se abre. Quítala en esta página.
- **Service worker**: que no toque las peticiones a otros dominios, y sube la versión de su caché para que se vea la página nueva.
- **Páginas que se cargan con JavaScript**: si la app mete las páginas con `innerHTML`, los `<script>` de dentro no se ejecutan. Pasa el JavaScript de `apartado.html` al general de la app. Funciona igual, porque busca el apartado al pulsar.

## La tele

La tele no necesita entrar en la app. Guarda este enlace en sus favoritos, con el código de la mesa:

```
https://guerreros23.github.io/TANON/#tele&mesa=ABCD
```

Al abrirlo, la mesa queda lista. Si había una partida a medias, sigue sola cuando hace menos de 15 minutos; si hace más, pregunta. Quien no tenga la app puede entrar con el QR que sale en la tele.

Si alguien abre la mesa en otra pantalla a mitad de partida, el juego avisa y la partida sigue donde estaba.

## Enlaces directos

| Enlace | Qué abre |
| --- | --- |
| `#jugar&mesa=ABCD&nombre=Ana` | Entra en la mesa. Si aún no está abierta, espera y entra sola. |
| `#tele&mesa=ABCD` | Abre la mesa en esa pantalla. |
| `#practicar` | Partida contra bots. |
| `#reglas` | Cómo se juega. |
| `#menu` | La portada del juego. |

`nombre` va codificado (`encodeURIComponent`). `id` es opcional: un texto al azar de 12 a 50 letras o números que identifica a ese móvil, para que recupere su sitio si se corta. `apartado.html` ya lo hace.

Todo va detrás de `#`, así que el nombre no llega al servidor de la web. Los nombres y las jugadas van directos entre la tele y los móviles; si la red no lo permite, pasan cifrados por un servidor público.

Al salir, el juego avisa a la página que lo contiene con `postMessage({ tanon: 'salir' })`.

## Comprobarlo

1. Con la sesión iniciada, el apartado se ve bien en el móvil y en una pantalla grande.
2. «Entrar a la mesa» sin mesa abierta dice que todavía no hay ninguna.
3. Al abrir la mesa en otra pantalla, ese móvil entra solo y con su nombre.
4. El botón Atrás y «Salir» devuelven al apartado, y se puede volver a entrar en la partida.
5. El resto de la app sigue igual.

## Quitarlo

Borra la página, la entrada del menú y la tarjeta. El juego no guarda nada en el servidor de la app.
