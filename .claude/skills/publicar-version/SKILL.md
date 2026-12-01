---
name: publicar-version
description: Cierra una versión de Compás — sube el parche (0.8.x), escribe el CHANGELOG, pone al día README y hoja de ruta, hace el commit en main con la identidad del usuario, la etiqueta, el zip público y la release en GitHub. Úsala cuando una ficha o tanda de arreglos está verificada y el usuario dice «súbela», «publica» o «cierra la versión».
---

# Publicar una versión

## Antes de empezar

- La skill `verificar` dio «Listo» (o el usuario lo ha probado). Si no, para.
- Versión nueva = parche siguiente (0.8.4 → 0.8.5). Nunca 0.9 sin que el usuario lo diga.

## Pasos

1. **Versión** en `package.json` (y `package-lock.json` con `npm version <x.y.z> --no-git-tag-version`).
2. **CHANGELOG.md**: entrada `## [x.y.z] - AAAA-MM-DD` arriba, con «Añadido», «Cambiado», «Arreglado» según toque. Escrito para quien usa Compás, no para quien programa.
3. **Ficha y hoja de ruta**: casillas de «Al terminar» marcadas; en `docs/hoja-de-ruta.md`, la ficha como «Hecha» con su versión en la tabla «Estado», y la versión actual al día.
4. **README**: aplica la skill `readme` (como mínimo la fila nueva en «Versiones» y la hoja de ruta).
5. `npm run comprobar` sin errores.
6. **Commit** en `main`, con la identidad git global del usuario (nunca autor «Claude»):
   - Mensaje: `Versión x.y.z: <qué trae> (NN)` y al final la línea de coautor de Claude.
   - `git tag vx.y.z`.
7. **Push** de `main` y la etiqueta: pedir confirmación al usuario antes.
8. **Paquete público**: `npm run paquete -- --publico` (sin `origen-datos.txt`).
9. **Release**: no hay `gh`. Con permiso del usuario, token de `git credential fill` y la API de GitHub: crear la release de la etiqueta con las notas de su entrada del CHANGELOG y subir el zip como asset. Nunca imprimir el token.

## Entrega

Versión, enlace a la release, y la lista corta de qué probar en la tablet.
