# Puente Arpa ↔ Taber Screens

Arpa (la compu de Ricardo, conectada a la consola de audio) y Taber Screens (la compu de la iglesia) se hablan por la red Wi‑Fi, con HTTP normal. No hace falta instalar nada.

- **Dirección de Taber**: la que sale en la ventana negra de Taber Screens, por ejemplo `http://192.168.1.50:7777`.
- **Cliente listo**: `servidor/arpa-puente.js`. Se copia a Stageline y se usa en el navegador, en Electron o en Node 18+.
- La consola de Taber tiene que estar abierta (`http://localhost:7777` en la compu de la iglesia). Ella recibe las órdenes y las pasa a las pantallas, así el equipo de multimedia ve todo lo que pasa.
- En la consola, en la sección Pantallas, sale «✓ Arpa conectada». También hay una casilla «Hacer caso a lo que mande Arpa» para apagar el puente si hace falta.

## 1. Conectarse

`GET /api/events?role=arpa` (SSE). Mientras esté abierto, Arpa sale como conectada. Llegan estos eventos:

| Evento | Qué trae |
|---|---|
| `state` | Lo que está en pantalla (`show`: texto, media, anuncios, descanso, negro o fondo; `text`; `level`; `media`…). |
| `media` | La lista de archivos que tiene Taber: `[{id, url, name, type, size, from}]`. |
| `sync` | El reloj del video (ver punto 4). |
| `clients` | `{screens, arpa, consola}`: cuántos aparatos hay conectados. |
| `pedir-setlist` | En Taber tocaron «Traer de Arpa»: Arpa contesta mandando el setlist con la orden `setlist` (en el cliente: `taber.alPedirSetlist(fn)`). |

## 2. Órdenes: `POST /api/arpa`

Se manda un JSON (o una lista de ellos). La respuesta es `{"ok":true}`, o `409` si la consola no está abierta.

| Orden | Qué hace |
|---|---|
| `{"cmd":"song","id":"carpeta/","section":"Coro"}` | Abre la canción (por el `id` de Arpa, o por `title`) y pasa en vivo esa sección. `section` es el nombre o el número (desde 0). `n`: 2 = el segundo «Coro». `page`: la pantalla dentro de la sección. `level`: la intensidad (1‑6). Sin `section` solo abre la canción sin pasarla. |
| `{"cmd":"song","id":"carpeta/","line":"Día y noche gloria yo te daré"}` | Pasa la pantalla que tiene esa línea (busca primero desde la sección). |
| `{"cmd":"song","id":"carpeta/","pos":73.4}` | Pasa la pantalla que toca en ese segundo de la canción (usa los tiempos de la letra de Arpa) y sigue sola desde ahí. |
| `{"cmd":"next"}` / `{"cmd":"prev"}` | Pantalla siguiente o anterior. |
| `{"cmd":"card","i":3}` | Una pantalla exacta de lo que esté abierto. |
| `{"cmd":"text","lines":["línea 1","línea 2"],"level":4}` | Letra suelta, para una canción que no está en Taber. |
| `{"cmd":"level","v":5}` | Intensidad, del 1 al 6. |
| `{"cmd":"show","v":"descanso"}` | descanso, negro, fondo, texto, anuncios o media. |
| `{"cmd":"bible","ref":"Juan 3:16-18"}` | Busca el pasaje y pasa el primer versículo. |
| `{"cmd":"songs","setlist":{…}}` | Manda el `setlist.json` entero: Taber agrega o actualiza las canciones y, si son 40 o menos, las pone como **Setlist de hoy**. |
| `{"cmd":"setlist","setlist":{…}}` | Lo mismo, pero siempre lo toma como **Setlist de hoy** (lo que el equipo ve y descarga en `/letras`). El orden sale de un arreglo `order` (o `orden`, `setlist`, `list`, `items`) con las claves de `songs` (o objetos con `rel`/`id`/`name`); si no viene, del orden de las claves de `songs`. **Esto es lo que falta del lado de Arpa:** mandarlo cuando se arma o cambia el setlist del día. |
| `{"cmd":"media","id":"m3","play":true}` | Pasa una imagen o un video a pantalla completa. `pos`: el segundo donde empieza. |
| `{"cmd":"play"}` / `{"cmd":"pause"}` | Play o pausa del video que está en pantalla. |

**Letra a tiempo sin hacer nada más:** las canciones que vienen de Arpa guardan el segundo de cada línea (`lt`). Con solo avisar la sección (`section`), Taber pasa sola las pantallas de esa sección a su tiempo, como en Arpa (0,35 s antes de que se cante). Si Arpa repite la misma orden de sección, no se reinicia. Se detiene si alguien toca otra pantalla o si Arpa manda `next`, `prev` o `card`. El campo `t` no se usa para esto: el servidor lo ocupa para la hora de la orden.

### Video secuencia por canción

En `songs` y `setlist`, una canción puede traer `videoSecuencia: true, video: "<nombre del archivo>", videoId: "<id en /api/media>"`. Arpa sube el video **antes** de mandar el setlist. Taber lo guarda con la canción (si una canción llega sin el campo `videoSecuencia`, se queda lo que ya tenía; con `videoSecuencia: false` se quita) y muestra «🎬 Lleva video secuencia» en la consola, el setlist de hoy y `/letras` (`/api/hoy` trae también `videoSecuencia`, `video`, `videoId` y `videoFalta`).

- Al tocar la canción, Arpa manda `{"cmd":"media","id":videoId,"play":true,"pos":…,"at":…}` en vez de la letra: las pantallas pasan el video a pantalla completa, sin sonido y sin letra, al segundo `pos`. Otro `media` con otra `pos` hace brincar el video; si repite el mismo punto, no se toca.
- `{"cmd":"pause"}` y luego `{"cmd":"show","v":"fondo"}` detienen el video y vuelven al fondo.
- Si el archivo de `videoId` ya no está, la consola dice «Falta el video de <canción>: dale "Traer de Arpa"…».
- `DELETE /api/media/<id>` contesta `409` (`{ok:false,error,songs}`) si alguna canción lo usa como video secuencia.

## 3. Archivos

- **Mandar a Taber**: `POST /api/media?from=arpa&name=video.mp4`, con el archivo como cuerpo y su `Content-Type`. Responde `{id, url, name, kind}`. Se guarda en la carpeta `multimedia` junto al programa, así no se pierde al cerrar.
- **Nunca se lista un archivo a medias** (servidor v11): se escribe con nombre temporal y solo entra a `/api/media` cuando llegó completo (se compara con `Content-Length`). Si el Wi‑Fi corta, o pasan 30 s sin que llegue nada, se descarta.
- **Reanudar un video grande**: agrega `&size=<bytes totales>`. Si se corta, lo que llegó se guarda; `GET /api/media/subida?name=video.mp4&size=<bytes>` contesta `{have}` (bytes que ya tiene; `busy: true` si el intento anterior aún se está cerrando) o `{id, done:true}` si ya está entero. Se sigue con `POST /api/media?from=arpa&name=…&size=…&offset=<have>` y el resto del archivo como cuerpo. Un `offset` que no cuadra contesta `409 {have}`; dos subidas del mismo archivo a la vez, `409 {busy:true}`. Lo que quedó a medias se borra solo a los 2 días.
- El servidor manda cada 15 s un evento `ping` por `/api/events`: `arpa-puente.js` se reconecta si en 40 s no llega nada.
- **Ver los que hay**: `GET /api/media`.
- **Bajar uno**: `GET /media/m3` (acepta `Range`, así el video empieza a reproducir antes de bajarse entero).
- **Borrar**: `DELETE /api/media/m3`.

Lo que se sube desde la consola de Taber (pestaña Videos) también aparece aquí, así Arpa puede bajarlo para poner el audio.

## 4. Video con el audio en Arpa

Las pantallas ponen el video **sin sonido**. Arpa reproduce el **mismo archivo** y se oye por la consola de audio. Los dos siguen el mismo reloj:

`sync = {id, playing, pos, at}`: el video `id` iba en el segundo `pos` en el instante `at` (hora del servidor de Taber, en milisegundos). Si `playing` es verdadero, va avanzando.

- Cada aparato pide la hora con `GET /api/time` (el cliente lo hace 5 veces y se queda con la más rápida) para saber cuánto se desfasa su reloj.
- Cada 250 ms calcula dónde debería ir el video. Si se pasa por más de 0,4 s, salta. Si es menos, acelera o frena un poco (±5 %) hasta alcanzarlo.
- Quien da play o pausa (la consola de Taber o Arpa con `POST /api/sync`) manda un `sync` nuevo, y el servidor lo reparte a todos.

En las pruebas quedaron a menos de 10 ms de diferencia después de unos segundos.

Con `arpa-puente.js`:

```js
const taber = TaberPuente('http://192.168.1.50:7777').conectar();
const audio = document.createElement('video');      // o <audio>; sale por la tarjeta de sonido de Arpa
taber.seguirVideo(audio);                          // baja el archivo solo y lo sigue
taber.subir(archivo, archivo.name).then(m => taber.video(m.id, {play: true}));
```

En la consola de Taber, en la pestaña Videos, se elige de dónde sale el sonido: «De Arpa» (normal), «De esta computadora» o «Sin sonido».

## 5. Setlist de hoy para el equipo (`/letras`)

- `GET /letras` (desde cualquier celular en el Wi‑Fi): página con las alabanzas del setlist de hoy, en orden. Se abre cada letra, se descarga una por una (.txt), todas juntas o se guarda en PDF. Se actualiza sola cada 30 s.
- `GET /api/hoy`: `{at, src, songs:[{title, artist, lyrics}]}`. `src` es `arpa` o `manual`.
- El setlist llega con la orden `setlist` (o `songs`), cuando en Taber tocan «Traer de Arpa» (el servidor manda `pedir-setlist` a Arpa con `POST /api/pedir-setlist`; si Arpa no está conectada, se elige el `setlist.json` a mano), o se elige a mano en la consola (Canciones → Setlist de hoy → Cambiar). Se guarda en `biblioteca.json` (`hoy: {at, src, ids}`).
