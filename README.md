# Taber Slides

Creador de diapositivas HTML para que los miembros de la iglesia armen sus anuncios y presentaciones sin tocar código.
Primer estilo: **Vidrio estelar** (el de Arca).

## Cómo se usa

1. Abre `index.html` (o la dirección donde lo publiques).
2. Elige una diapositiva a la izquierda, o crea una con **+ Nueva diapositiva**.
3. Cambia los textos y las fotos en el panel de la derecha. La vista previa se actualiza sola.
4. **Pegar de WhatsApp**: pega el mensaje de anuncios y la app crea las diapositivas sola (adivina el tipo y la fecha de cada anuncio; puedes cambiarlo antes de crearlas). Con "Reemplazar", las diapositivas de la semana anterior pasan al archivo.
   - **Fotos (opcional)**: en esa misma ventana puedes elegir una carpeta (en la computadora) o varias fotos. La app las reduce, pone una al azar en cada diapositiva que admite foto y, si una no va, el botón **Otra foto al azar** del panel la cambia. La carpeta no se guarda: solo viven en memoria mientras la app está abierta, y en el HTML descargado quedan únicamente las fotos que se usaron.
- **Horario de cultos**: en **+ Nueva diapositiva** hay una plantilla con el horario fijo de la semana ya lleno. Marca la casilla el último sábado del mes para cambiar Jóvenes en victoria por Mujeres de Fe y agregar el 5K / Pan y chocolate.
5. **Anuncios que ya pasaron**: cada diapositiva puede tener "Mostrar hasta". Al pasar la fecha se marca "Ya pasó", se omite al presentar y en el HTML descargado, y aparece un aviso arriba. **Revisar anuncios** permite archivar, cambiar la fecha, restaurar o eliminar. Cada diapositiva también tiene su ✕ para eliminarla.
6. **▶ Presentar** muestra la presentación dentro de la app (flechas o toque para avanzar, Esc para cerrar).
7. **Descargar HTML** guarda un solo archivo que funciona sin internet. No trae botones ni pantalla completa: solo las diapositivas con sus animaciones encadenadas. Cambian con las flechas, o solas si activas "Que avancen solas" en Ajustes.

## Taber Screens (pantallas sin la computadora de alabanza)

Es la parte de Multimedia y Prédica de Arpa dentro de Taber Slides. Al abrir la app sale una guía que pregunta si vienes a crear anuncios o a usar las pantallas, y cómo las vas a conectar.

En la barra de arriba, **Anuncios / Pantallas** cambia entre el editor y la consola.

- **Canciones**: la letra con las secciones entre corchetes (`[Verso 1]`, `[Coro]`, `[Puente]`). Una línea vacía separa pantallas. Cada sección tiene su intensidad (1 Suave … 6 Clímax) y el fondo la sigue solo; clic en la etiqueta de la sección para cambiarla.
- **Biblia**: carga una versión (Zefania u OSIS en XML, JSON, texto con un versículo por línea, o .bib si no está cifrado). Se guarda en la computadora. Busca con citas como `Juan 3:16-18` o `Sal 23`.
- **Prédica**: título, puntos, versículos, texto e imágenes.
- **Anuncios**: manda a las pantallas las diapositivas vigentes del editor.
- **Fondos animados**: Resplandor, Estrellas, Rayos de luz, Brasas, Tormenta y cruz, Liso, o una imagen o video tuyo. **Modo ligero** para computadoras lentas.
- **Descanso** (D) en vez de cortar a negro, **Negro** (B), **Solo fondo** (C). Flechas o Espacio para pasar; teclas 1 a 6 para la intensidad.

### Conectar por cable
Proyector por HDMI → Windows + P → Extender → botón **Abrir pantalla** → doble clic en esa ventana para pantalla completa. Funciona desde la página publicada en Vercel.

### Conectar por IP (Wi-Fi) u OBS
1. En la computadora de la iglesia abre **ABRIR TABER SCREENS** (escoge solo el programa de 64 o de 32 bits). Se abre Taber en `http://localhost:7777`.
2. La guía muestra la dirección para las pantallas, por ejemplo `http://192.168.1.20:7777` (desde otro aparato abre la pantalla sola; `/pantalla` también sirve, y `/consola` para controlar desde otro aparato). Ponla en el navegador de cada pantalla. Tienen que estar en la misma red Wi-Fi.
3. OBS: Fuente de navegador con `http://localhost:7777/obs` (letras abajo con fondo transparente).
4. La primera vez Windows pregunta por el Firewall: Permitir en redes privadas.

Si `index.html` está en la misma carpeta que el .exe, el programa usa ese (así se actualiza sin rehacer el .exe).

### Armar el paquete para la iglesia (Windows 7, 8, 10 y 11)

La computadora de la iglesia tiene Windows viejo: el programa usa Node 12, que sí corre en Windows 7.

1. `FONTS_DIR=node_modules/@fontsource python3 src/build.py && cp src/dist/index.html index.html`
2. Programa de 64 bits: en una carpeta con `servidor/taber-screens.js`, `index.html` y un `package.json` con `"pkg":{"assets":["index.html"]}`, correr
   `npx pkg@5.8.1 . -t node12-win-x64 --no-bytecode --public-packages "*" --public -o TaberScreens.exe`
   (sin `--no-bytecode` el programa se cierra al abrir).
3. 32 bits: `npm pack node-win-x86@12.22.12` y sacar `package/bin/node.exe` a `para-windows-32-bits/`, junto con una copia de `servidor/taber-screens.js`.
4. La carpeta `Taber Screens` lleva: `ABRIR TABER SCREENS.bat` e `INSTRUCCIONES.txt` (están en `paquete/`), `TaberScreens.exe`, `para-windows-32-bits/`, `index.html`, `biblia/` (nvi.json y rv60.json de Arpa: `Stageline/utilities/biblia`) y `canciones-arpa.json` (se saca del `setlist.json` de Arpa).
5. Las Biblias y las canciones **no se suben al repositorio** (es público y tienen derechos de autor); van solo en el ZIP, que se guarda en la carpeta «Taber Screens» de Google Drive.
6. Las canciones que añada el equipo se guardan en `biblioteca.json` junto al programa (con `biblioteca-respaldo.json`). Al actualizar el programa en la iglesia, no borrar esos dos archivos.

### Se actualiza solo
Al abrir y cada hora, el programa descarga `https://taber-slides.vercel.app/` y, si cambió, la guarda como `index.html` junto al programa (la anterior queda en `index-anterior.html`). Basta con publicar en `main`. Sin internet sigue con la que tiene. `NO_UPDATE=1` lo apaga y `TABER_UPDATE_URL` cambia la dirección. El programa también se actualiza solo: al abrir descarga `servidor/taber-screens.js` de la página, lo guarda como `programa-actualizado.js` y arranca con él (si falla, vuelve solo a la versión incluida en el .exe). Al cambiar el servidor, sube `TABER_SERVER_V`. `TABER_NO_SELF_UPDATE=1` lo apaga.

### Para que otra computadora mande órdenes (por ejemplo Arpa)
`POST http://IP:7777/api/state` con JSON. Con `"partial":true` solo cambia lo que mandes, por ejemplo:
`{"partial":true,"show":"texto","level":5,"textRev":12,"text":{"kind":"letra","lines":["Primera línea","Segunda línea"]}}`
Otros valores de `show`: `descanso`, `negro`, `fondo`, `anuncios`. `bg`: `{"id":"rayos"}`. Las pantallas reciben por `GET /api/events` (Server-Sent Events).

### Archivos
- `src/parts/screens-out.js`: motor de salida (proyector, OBS, vista previa) y fondos animados.
- `src/parts/screens.js`: consola, Biblia, prédica, conexión y guía.
- `src/parts/screens.css`: estilos de la consola y de la salida.
- `servidor/taber-screens.js`: el servidor para IP. Para rehacer el paquete, ver «Armar el paquete para la iglesia».

## Publicarlo (GitHub y Vercel)

Es una página estática: no necesita servidor ni instalar nada.

1. Crea un repositorio en GitHub y sube esta carpeta tal cual.
2. En vercel.com elige **Add New → Project**, importa el repositorio y pulsa **Deploy**. Framework: *Other*. No hay comando de build ni carpeta de salida especial.
3. Alternativa sin Vercel: en GitHub, **Settings → Pages → Deploy from a branch → main / (root)**.

## Cambiar el código

Todo el código está en `src/`:

- `src/parts/theme-vidrio.css`: el estilo Vidrio estelar de las diapositivas.
- `src/parts/ui.css`: el diseño del editor.
- `src/parts/app.js`: el editor, las plantillas de diapositivas (`TYPES`) y el motor de presentación (`createRuntime`).
- `src/parts/body.html`: la estructura del editor.

Para regenerar `index.html` después de editar:

```
npm install
FONTS_DIR=node_modules/@fontsource python3 src/build.py
```

El resultado queda en `src/dist/index.html`; cópialo a la raíz.

## Agregar otro lenguaje de diseño

1. Copia `src/parts/theme-vidrio.css` a un archivo nuevo, por ejemplo `theme-sobrio.css`, y cambia colores, tipografías y formas. Mantén los mismos nombres de clase (`.slide`, `.glass`, `.t-mega`…): las plantillas dependen de ellos.
2. En `build.py`, lee el CSS nuevo además del actual.
3. En `app.js`, agrega la opción al selector de **Ajustes → Lenguaje de diseño** y pon la clase del estilo en `deckHTML` para activarlo.

## Agregar un tipo de diapositiva

En `app.js`, dentro de `TYPES`, agrega un objeto con `name`, `desc`, `def()` (valores iniciales), `fields` (los campos que se editan) y `render(d)` (el HTML de la diapositiva). El editor arma el formulario solo a partir de `fields`.

## Menú de inicio y Redes (dic 2026)

Al abrir la app aparece un menú con tres opciones: **Anuncios**, **Redes** y **Conectar a pantallas**. El botón «Inicio» de arriba vuelve a ese menú.

- **Redes**: arma historias (1080×1920), posts (1080×1350) y portadas 16:9 (1920×1080) con la marca Permanecemos. Todas las fotos se retocan con el color **Cine Verde** y el **Destello** (bloom, estela, prisma, aberración y grano). El texto y el logo quedan dentro de la zona segura de las historias. Las fotos solo viven en memoria.
- **Diseños en Redes**: Clásico, Título arriba, Versículo, Solo frase, Testimonio, Evento, Centrado, Foto limpia y Marco. Cada foto guarda su propio diseño y decide qué gráficos lleva (franjas arriba/abajo/sin, símbolo, logo, referencia, sombra). La frase y el nombre del testimonio también van por foto; *asteriscos* resaltan en amarillo.
- **Lenguaje de diseño Permanecemos**: en Ajustes, junto a Vidrio estelar y Resplandor.
- **LUT**: el archivo «Colorify Cinematic Standard LUT.cube» no va en este repositorio (es público y el LUT es un recurso comercial). Cada computadora lo carga una vez con «Cargar LUT (.cube)» y queda guardado en el navegador. Sin LUT se aplica solo el toque verde.
