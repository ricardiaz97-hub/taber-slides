# Instrucciones para Claude

Antes de trabajar en este repositorio, lee `HANDOFF.md`: estado de Taber Slides y Taber Screens, cómo se usa en la iglesia, cómo construir, qué datos no se suben y qué está pendiente.

- Construir: `npm install` y luego `FONTS_DIR=node_modules/@fontsource python3 src/build.py && cp src/dist/index.html index.html`.
- El servidor (`servidor/taber-screens.js`) tiene que seguir funcionando en Node 12 (Windows 7 de la iglesia): nada de `?.`, `??` ni dependencias. Se actualiza solo en la iglesia desde `main`: cada vez que lo cambies, sube `TABER_SERVER_V` y no rompas `boot()`.
- Nunca subir Biblias, `canciones-arpa.json`, `biblioteca.json` ni LUTs (`luts/`, `.cube`: son de pago): el repo es público.
- Publicar en `main` actualiza la página y, solo, el programa de la iglesia.
- Ricardo quiere todo directo en `main`, siempre: nada de ramas aparte ni preguntar antes de publicar. Si algo sale mal, se corrige después.
