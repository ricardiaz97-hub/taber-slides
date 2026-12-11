# Handoff · Taber Slides + Taber Screens

Estado al 10 de diciembre de 2026. Para seguir trabajando (por ejemplo en Claude Code) sin perder el contexto.

## Qué es

Una sola app, `index.html`, con tres modos en la barra de arriba:

- **Anuncios**: el editor de diapositivas de siempre, que se arman desde WhatsApp.
- **Redes**: historias, posts y portadas en canvas (`src/parts/redes.js`).
- **Pantallas** (Taber Screens; a la izquierda, botones verticales «¿Qué vas a proyectar?»: Canciones, Biblia, Diapositivas (la prédica), Anuncios y Medios, en `LIBTABS`): la parte de Multimedia y Prédica de Arpa, para usar las pantallas sin la computadora de alabanza. Tiene letras por secciones con intensidad del 1 al 6, Biblia, prédica, anuncios, fondos animados, descanso, negro y salida para OBS.

Al abrir sale un menú de inicio (Anuncios · Redes · Conectar a pantallas). «Conectar a pantallas» abre la guía directo en «¿por IP o por cable?».

**Selector «Diseño» en la barra**: Vidrio estelar, Resplandor, Permanecemos o Firmes en Jesús. Es una sola elección para todo: `P.theme` en Anuncios, `RD.setStyle` en Redes y `S.theme` en la salida a pantallas. La sincroniza `window.TS_syncTheme(t, from)` en `screens.js`.

**Interfaz «50 años» (dic 2026)**: Ricardo pidió que toda la app (Inicio, Anuncios, Redes y Pantallas) se viera clara y sencilla, como un editor tipo Canva (fondo claro, tarjetas blancas, esquinas redondeadas, letra normal sin mayúsculas forzadas), pero con los colores del 50 aniversario: azul marino `#000A3A`, azul eléctrico `#001FFF`, blanco y Montserrat. Está en `src/parts/claro.css` (se carga al final de la UI) y se activa con `body.u50`, que pone screens.js en el editor; la salida al proyector no lo lleva. Solo cambia la interfaz: las diapositivas siguen con el lenguaje que se elija. No volver a usar los colores de Canva (morado, degradado turquesa); la forma sí. Si se quiere volver a la interfaz oscura, basta con quitar `u50`.

**Modo oscuro 50 años**: botón «Oscuro / Claro» en la barra de arriba (visible en todas las secciones). Invierte blanco y azul: fondo azul marino, paneles `#0A1757`, letra blanca y barra en azul eléctrico. Es la clase `body.u50d` (bloque al final de `claro.css`, casi todo por variables `--n-*`); el botón está en `build()` de screens.js y se recuerda en `localStorage` `taber-ui-oscuro`.

**Estudio de Anuncios y Redes (dic 2026)**: se trabaja como en un editor gráfico tipo Canva, pero con la apariencia de siempre de Taber (oscuro, naranja, esquinas cortadas, letras de la app). Ricardo pidió copiar la forma de trabajar, **no el look**: no volver a poner colores, degradados ni tipografía de Canva. Estilos en `src/parts/estudio.css`, activos con `body.cv` (Pantallas no lo usa). Barra de íconos a la izquierda (`.cv-rail`) que abre un panel al lado; lienzo al centro sobre una mesa oscura con puntos y barra de herramientas encima (`.cv-tb`); tira de páginas abajo (`.cv-pages`). En Anuncios la tira son miniaturas reales de cada diapositiva (`miniThumb` en app.js) y los íconos son Editar, Ajustes, WhatsApp y Revisar (con globito de pendientes). En Redes los paneles son Diseño, Texto, Fotos, Elementos, Estilo y Tamaño (en Carrusel: Diseño, Slides, Texto, Fotos, Estilo y Tamaño), `pane` y `drawRail`/`drawStrip` en redes.js; la tira muestra las fotos o los slides del carrusel. **Fotos seleccionables en la vista previa**: al tocar una foto (diseños con varias fotos en Una imagen y cualquier hueco del carrusel) sale un recuadro con cuadritos y una barra con «Cambiar foto» (elige entre tus fotos o sube una nueva), «Editar slide» y ✕; al pasar el mouse se marca la foto. Arrastrar encuadra la foto de ese cuadro. En Una imagen la foto de cada hueco se guarda en `p.sp[j]` (`slotPhoto`); en el carrusel en `sl.ph[j]`. Doble clic en un slide del carrusel lo abre solo. Código en redes.js: `selectHole`, `holeRect`, `placeSel`, `openPick`.

**Plantillas nuevas (dic 2026)**, adaptadas de plantillas de Canva que Ricardo eligió; ninguna trae colores propios: todo sale del lenguaje elegido (TH en Redes, variables CSS en Anuncios), así que cambian solas entre Vidrio, Resplandor, Permanecemos y Firmes. En Permanecemos se respetan sus reglas (`TH.strict`: nada girado, esquinas rectas, manchas como rectángulos).
- Carruseles (`CARS` en redes.js): Un domingo (fotos pegadas que cruzan al slide siguiente), Lo que aprendimos (panel de color con orilla de ola, puntos numerados, flechas a mano), Conoce el lugar (fotos en manchas, foto con notas, botones de flecha), Pasos (nota con cinta, pasos sobre foto, destellos) y Álbum (persona recortada, tira de fotos, polaroid, hoja de cuaderno, papel rasgado). Tipos de slide nuevos en `STYPES` (`tapa`, `dia`, `marco`, `numero`, `leccion`, `paso`, `pregunta`, `mancha`, `anotada`, `manchas3`, `nota`, `tira`, `polaroid`, `cuaderno`, `recorte`), dibujados en `frontNew`; lo que cruza la orilla va en `overNew` (pasada sin recorte por slide) y las formas nuevas (`flechas`, `manchas`, `destello`, `papel`) en `shapeNew`, encima de las fotos. Textos por plantilla en `CARS[k].txt`, etiquetas del panel en `NEWT`. Una foto que cruza al slide de al lado también se toca desde ese slide (`carHit` revisa los vecinos primero).
- Anuncios (`TYPES` en app.js, estilos en `src/parts/theme-plantillas.css`, que build.py mete justo después de Vidrio): Orden del culto, Puntos clave en tarjetas, Tema del mensaje, Portada con foto al lado, Galería de fotos (hasta 6), Tres tarjetas con foto y Título y dos fotos. Las fotos llevan `data-ph` (el campo) y en la vista previa (`#pv.edit`) se tocan: cuadro con asas y barra «Cambiar foto» (subir, intercambiar con otra foto de la misma diapositiva o tomar de la carpeta), «Quitar» y ✕ (`phInit`, `phSelect`, `phPick` en app.js). También funciona en Anuncio con foto, Cuenta regresiva, Redes y Foto completa. Los huecos vacíos (`.pl-empty`, «+ Foto») solo se ven al editar; en la pantalla de la iglesia no salen.

**Mover elementos como en Canva (dic 2026)**: en Redes (Una imagen y dentro de un slide del carrusel) cada texto, el logo, el símbolo, la firma y el sello son capas: se tocan en la vista previa, se arrastran (se pegan al centro con una línea guía), se agrandan o achican con la esquina, la rueda, A−/A+ o el teclado (flechas, Supr para quitar) y se pueden quitar o volver a su lugar. Lo que es fondo (luces, franjas, papel, fotos) no se mueve. Funciona sin tocar cada diseño: `mvIt`/`grp` en redes.js envuelven los creadores de texto (`linesIt`, `titleIt`, `bigTitle`, `lineIt`, `T`, `symbol`, `logoTop`…) y miden lo que dibujan (`recOn`); `stack`/`stackDown` envuelven cualquier bloque. Ajustes por foto en `p.mv[diseño][capa]` y por slide en `sl.mv[capa]` = `{dx, dy, k, hide}`; `LAYERS` guarda dónde quedó cada capa para tocarla (`layerAt`, `bindLayers`, `mvSec`).

**Categorías y Navidad (dic 2026)**: el panel Diseño de Redes tiene chips de categorías (`PCATS`: Navidad y fin de año, Básicos, Póster, Campaña, Tendencia; `cat` en cada diseño) y los carruseles también (`CCATS`). Diseños nuevos de temporada, sacados de tendencias de 2026 (luz cálida, riso, collage hecho a mano): **Luz de velas** (`velas`, bokeh cálido), **Estrella riso** (`riso`, foto en una tinta con trama y estrella de dos tintas), **Año nuevo** (`anonuevo`, el año gigante con confeti; campo `anio`) y **Postal navideña** (`postal`, polaroid, sello con la fecha y estrellas). Carrusel **Agenda navideña** (`CARS.navidad`). En Anuncios, tipo **Cultos de Navidad y fin de año** (`TYPES.navidad`: día en grande, culto y hora, con destellos).

## Cómo se usa en la iglesia

- La computadora de la iglesia tiene **Windows viejo** (7 u 8). El proyector está lejos, así que **siempre se conecta por IP** (Wi‑Fi). La opción por cable existe pero allá no se usa.
- Abren `ABRIR TABER SCREENS.bat`. El .bat escoge `TaberScreens.exe` (64 bits) o `para-windows-32-bits/node.exe` (32 bits). Se abre Taber en `http://localhost:7777`.
- Las pantallas abren `http://IP:7777`: desde otro aparato, `/` redirige a `/pantalla`. OBS usa `http://localhost:7777/obs`.
- Todo se hace desde el programa, también los anuncios. La página de Vercel queda como plan B y para probar cambios.
- **Se actualiza solo**: al abrir y cada hora, el servidor descarga `https://taber-slides.vercel.app/` y la guarda como `index.html` junto al .exe (la anterior queda en `index-anterior.html`). **Publicar en `main` basta para que llegue a la iglesia.** **Servidor v5**: también revisa al volver a abrir el `.bat` con Taber ya abierto (le pide `/api/update` al que está corriendo) y cada vez que se abre la consola; si bajó una versión nueva, la consola ofrece «Recargar ahora» (`checkNewVersion` en screens.js).
- **El programa también se actualiza solo** (desde la versión 3 del servidor, dic 2026): al abrir, antes de arrancar, descarga `https://taber-slides.vercel.app/servidor/taber-screens.js` y lo guarda como `programa-actualizado.js` junto al .exe; si compila y su `TABER_SERVER_V` no es menor que el de adentro, arranca con ese. Sin internet usa el último descargado. Si la versión descargada truena al arrancar o en los primeros 3 minutos, se anota su huella en `programa-fallo.txt` y el programa se vuelve a abrir solo con la versión incluida (las pantallas se reconectan solas). Cada hora también la baja, pero se usa al volver a abrir (no cambia a mitad del culto). `/api/info` dice qué versión corre (`server.v`, `server.running`: `actualizado` o `incluido`). **Al cambiar `servidor/taber-screens.js`, sube `TABER_SERVER_V`.** El .exe solo hay que reemplazarlo una última vez en cada compu que todavía tenga el de antes (la consola lo avisa con un recuadro «Falta un paso, y es la última vez»).

## Archivos

| Archivo | Qué hace |
|---|---|
| `src/parts/app.js` | Editor de anuncios. Expone `window.TS_API`: `deck()` (con miniaturas), `theme()`, `setTheme()`, `onChange` y otras funciones. |
| `src/parts/screens.js` | Consola de Pantallas, conexión (`Link`), Biblia, canciones, prédica, guía, menú de inicio y selector de diseño. |
| `src/parts/screens-out.js` | Motor de salida (proyector, OBS y vista previa) y fondos animados en canvas con paleta por diseño (`PAL`). |
| `src/parts/screens.css` | Estilos de la consola y de la salida, incluidos los de cada lenguaje (`.ts-out[data-theme=…]`). |
| `src/parts/redes.js` | Redes. Tamaños editables en `S.k` (`sized()`). Formatos: Historia, Post 4:5, 1:1 y 16:9. 22 diseños (`PRESETS`/`ORDER`): los 9 de siempre, 7 de póster (Conferencia, Degradado, Invitación, Collage, Papel rasgado, Letras gigantes, Fotos escalonadas) y 4 de campaña sacados de los posts de Permanecemos: Invitados (póster de cine con 2 fotos recortadas; foto 1 adelante a la izquierda, foto 2 atrás; las personas van detrás del título, por eso `render` no las vuelve a pintar encima, y usa `c.cuts`), Programa (foto arriba y agenda en cuadrícula; campo `agenda`: `Día | Actividad | Hora` por renglón), Aniversario (número gigante + versículo; campos `num`, `numsub`) y Símbolo gigante (fondo Verde Haz con la P enorme). Diseños de tendencia (dic 2026): **Bento** (cuadrícula de bloques: foto, título sobre papel, fecha en el color del lenguaje con el número grande (`dayParts`), símbolo, hora/lugar y versículo; `bentoLay`) y **Boleto** (pase de entrada con talón perforado, sello con `sub`, tabla FECHA/HORA/LUGAR, código de barras y la foto desenfocada de fondo; se dibuja en una capa aparte para cortar las muescas; `boletoLay`). Campos nuevos: `orador2`, `rol1`, `rol2`, `firma` (texto junto al símbolo). Todos toman colores y letras del lenguaje (`STY`: `accF`, `glow`, `grad`, `paper`, `ink`, `paperAcc`) y se acomodan con `c.u`/`c.uh` a cualquier formato. `slots` = diseños con varias fotos; `noPhoto` = se descarga sin foto. En el título, `/` parte renglones y `*asteriscos*` marcan el acento. Modo **Carrusel** (`S.mode='carrusel'`, datos en `S.car`): se dibuja una sola tira de N slides (`renderCar`) con una forma que la cruza (cinta, anillos o letras gigantes) y se corta en N PNG. Plantillas en `CARS`, tipos de slide en `STYPES` (portada, foto con contorno, frase, collage, mosaico, versículo, puntos clave, cierre); «Puntos clave» es una lista numerada sobre una tarjeta (título en `sl.frase`, un punto por renglón en `sl.nombre`, hasta 5) y lo usa la plantilla «Mensaje en puntos» (`CARS.claves`); los valores iniciales de cada tipo salen de `fillSl`; las fotos se reparten en orden, pero cada hueco puede elegir foto (`sl.ph[j]`) y encuadre/zoom propio (`sl.cr[j]`) y posición/tamaño libre del cuadro (`sl.box[j]`: dx, dy, k). Tocar un slide abre el editor de ese slide solo (`carFocus`, `slideSec`): sus textos, fotos, recortada u original (`sl.cut`, `sl.mk`) y descargar solo ese. Frases sobre la foto con la persona resaltada (`fraseBg:'foto'`). Recorte de personas (`cutFor`/`personAt`, usa `RS.personMask`): en Una imagen sirve en todos los diseños con foto (`g.cut`: `resaltar` o `delante`, `g.cutLine`) y en el carrusel (`S.car.cut`). Ajustar y mezclar máscara (`mk`: grow, feather, mix, mode) con `API.maskControls` de app.js, igual en Anuncios (Resplandor), Una imagen y Carrusel; `RS.adjustMask` en resplandor.js. |
| Firmes en Jesús | Identidad de los 50 años de Taber (1977-2027), todavía no se usa en público. Sale del *Manual de Identidad Corporativa TABER* y del ZIP «Firmes en Jesús - Recursos Digitales 2027»: azul marino `#000A3A`, azul eléctrico `#001FFF` (los del logo), blanco, Azul Taber `#1866B0` y Gris `#DDDDDD`; Montserrat (`@fontsource/montserrat`) con títulos en ExtraBold y el acento en Light. Redes: `STY.firmes` (`fj:true`, `flat:true` = nada girado, `serifK`), el símbolo es el logo de los 50 años (`FJI`/`fjDraw`, PNG en `src/parts/fj-*.png` que `build.py` incrusta), franja de cruces «+» (`fjBars`) y el papel es una tarjeta con la esquina grande redondeada del manual. Anuncios: `theme-firmes.css`. Pantallas: `PAL.firmes` y reglas en `screens.css`. |
| `src/build.py` | Arma `index.html`. La función `tz()` hace editable cada `font-size` de los temas: `--tz` para texto, `--tzs` para texto de 30px o menos. |
| `servidor/taber-screens.js` | Servidor Node **sin dependencias, compatible con Node 12**. Sirve la app, usa SSE para las pantallas, guarda `biblioteca.json`, sirve las Biblias y `canciones-arpa.json`, y hace la actualización automática. |
| `paquete/` | `ABRIR TABER SCREENS.bat` e `INSTRUCCIONES.txt` del ZIP. |

Construir: `npm install` y luego `FONTS_DIR=node_modules/@fontsource python3 src/build.py && cp src/dist/index.html index.html`.

## Datos y dónde viven

- **Canciones y prédica**: con el programa se guardan en `biblioteca.json` junto al .exe, con `biblioteca-respaldo.json` como copia. También quedan en localStorage. **No subirlos al repo** (están en `.gitignore`).
- **Canciones de Arpa**: `canciones-arpa.json`, sacado del `setlist.json` de Arpa (85 con letra, secciones e intensidades). Se importan solas por `arpa` id. Dentro de la app también se pueden traer con el botón «Traer de Arpa».
- **Biblias**: `biblia/nvi.json` y `biblia/rv60.json`, copiadas de `Stageline/utilities/biblia` (formato `{name, short, books:[{n, c:[[versos]]}]}`). Se cargan en IndexedDB.
- **Las Biblias y las letras tienen derechos de autor y el repo es público**: van solo en el ZIP, nunca en git. Ojo: en el historial del repo quedó un `biblioteca.json` viejo (commit 9cfcf03 y anteriores). Si importa, hay que limpiar el historial.
- **Anuncios**: en localStorage del origen donde se abren. `localhost:7777` y `vercel.app` no comparten datos.

## Armar el ZIP para la iglesia

Está en el README, en «Armar el paquete para la iglesia». Lo clave:

- `npx pkg@5.8.1 . -t node12-win-x64 --no-bytecode --public-packages "*" --public -o TaberScreens.exe`. **Sin `--no-bytecode` el programa se cierra al abrir.**
- Para 32 bits: `npm pack node-win-x86@12.22.12` y sacar `bin/node.exe`.
- El ZIP pesa unos 25 MB. El conector de Google Drive desde el chat solo sube hasta 10 MB, así que se entrega por el chat. En Drive ya existe la carpeta «Taber Screens» con el documento de instrucciones.
- No hace falta rehacer el ZIP por cambios de la app (llegan solos). Solo si cambia el servidor.

## Hecho hasta hoy

- Consola de Pantallas, guía, conexión por IP (SSE) y por cable (`postMessage`/`BroadcastChannel`), OBS.
- Biblias y canciones de Arpa; añadir canciones guardadas en el programa.
- Versión para Windows 7/8, 64 y 32 bits.
- Tamaño de texto editable en Anuncios (general y por diapositiva), Redes y Pantallas.
- Descanso, Negro y Solo fondo funcionan como interruptores («← Volver a la letra / anuncios»).
- Lenguaje de diseño único y siempre visible, aplicado también a Biblia, letras, prédica, descanso y fondos.
- Anuncios automáticos en Pantallas, con miniaturas y actualización sola. Se quitaron «Descargar HTML» y «Presentar».
- Actualización automática.

## Pendiente (pedido por Ricardo)

1. ~~Logo más grande en el descanso~~: hecho (logo protagonista, brillo según el diseño, control «Tamaño del logo»).
2. ~~Pestaña para imágenes y video~~: hecho, pestaña **Videos** en Pantallas. El video sale sin sonido en las pantallas, precargado, y con controles (Reproducir, Pausa, Desde el inicio) en «En vivo». El sonido se elige: de Arpa, de esta compu o sin sonido.
3. **Puente Arpa ↔ Taber Screens**: el lado de Taber ya está hecho y probado (dic 2026). Ver `servidor/PUENTE-ARPA.md`. Arpa manda órdenes (`POST /api/arpa`: canción y sección, siguiente, intensidad, descanso, Biblia, video…), sube y baja archivos (`/api/media`, que se guardan en la carpeta `multimedia`) y sigue el reloj del video (`sync`, `/api/time`) para poner el audio en sincronía. **Falta el lado de Arpa**: copiar `servidor/arpa-puente.js` a Stageline y conectarlo a sus botones y a su reproductor. En el código, `Link.onArpa`, `showMedia` y `followAudio` en screens.js, y `CLOCK`/`follow` en screens-out.js. **Hay que rehacer `TaberScreens.exe` y el ZIP una última vez** (el de antes no tiene ni el puente ni la actualización del programa); desde ahí los cambios del servidor llegan solos. **A la vista (dic 2026)**: en Pantallas, la barra de arriba tiene el botón «Arpa conectada / Arpa sin conectar / Arpa en pausa» (punto verde, gris o amarillo) que lleva a la sección **Arpa**, justo debajo de «En vivo»: estado, dirección para Arpa, última orden que llegó, «Hacer caso a lo que mande Arpa», sonido de los videos, «Traer canciones de Arpa» y «¿Cómo conectar Arpa?» (`drawArpa`, `goArpa`, `arpaHelp`, `arpaDesc` en screens.js).
4. **Más legibilidad y facilidad de uso** en general.
5. Opcional: aviso más claro de anuncios vencidos (ya se muestra cuántos no salen y por qué).

## Cosas que hay que cuidar

- Ricardo quiere que la guía **lleve de la mano paso a paso**. No quitar pasos por «simplificar», salvo el que él pidió quitar: la pregunta de anuncios o pantallas al entrar a «Conectar a pantallas».
- El equipo de multimedia tiene poco tiempo antes del culto. Todo tiene que ser obvio y no fallar.
- La computadora de la iglesia es lenta: hay «Modo ligero» y los fondos se dibujan en un canvas chico.
- Probar con Playwright: el servidor en local, la consola en `/` y la pantalla en `/pantalla`. Las pruebas que se usaron cubrían letras, Biblia, prédica, anuncios, OBS, temas, interruptores, guardar canciones y la actualización.

## LUTs por estilo
- Cada estilo escoge su LUT (Permanecemos = el «activo» con Cine Verde; Vidrio, Resplandor y Firmes tienen el suyo e intensidad). Firmes usa «Kodak Color» al 80 % si está cargado y nunca se escogió otro.
- Los LUTs viven en el navegador (localStorage `taber-luts`) y en el programa: `GET/POST /api/luts` guarda los `.cube` en la carpeta `luts/` junto al programa (servidor v4). La app los baja sola al abrir y sube los que cargues, así todas las compus que usan ese programa quedan iguales.
- No se suben al repo: son de pago.
- Efectos del Destello (bloom, estela, prisma, aberración, grano) también en Vidrio, Resplandor y Firmes: «Efectos de luz en las fotos», apagados de entrada, guardados por estilo (`taber-luts`.fx).
