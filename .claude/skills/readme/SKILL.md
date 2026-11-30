---
name: readme
description: Pone al día README.md (y lo que cuelga de él) con el estado real de Compás — versión, tabla de versiones, funcionalidades, hoja de ruta, comandos, capturas y enlaces. Úsala al cerrar cada versión, cuando pidan «actualiza el README» o antes de enseñar el repositorio como portafolio.
---

# README de Compás

El README es la portada del portafolio: tiene que decir la verdad y estar al día. Fuentes de verdad: `package.json`, `CHANGELOG.md`, `docs/hoja-de-ruta.md`, `docs/especificacion.md` y los scripts.

## Comprobaciones (cada una con su orden)

| Sección | Qué comprobar | Cómo |
| --- | --- | --- |
| Versiones | Hay una fila por cada versión del CHANGELOG, de la más nueva a la más antigua, con enlace a su release | `grep -n '^## \[' CHANGELOG.md` frente a la tabla «Versiones» |
| Enlaces | Apuntan al repositorio actual (`…/Compas`, no `…/Comp-s`) | `grep -n "Comp-s" README.md CHANGELOG.md` |
| Funcionalidades | Cada función del CHANGELOG (Añadido) aparece en «En la tablet» o «En el PC»; nada que ya no exista | Comparar con las entradas desde la última revisión |
| Hoja de ruta | Las casillas coinciden con `docs/hoja-de-ruta.md` (hechas marcadas, pendientes sin marcar) | Leer la tabla resumen de la hoja |
| Comandos | Los de «Desarrollo» existen en `package.json` | `node -p "Object.keys(require('./package.json').scripts)"` |
| Índice | Cada entrada lleva a un encabezado que existe | `grep -n '^## ' README.md` |
| Capturas | Las imágenes enlazadas existen; si la interfaz cambió mucho, proponer `npm run capturas` (necesita ffmpeg) | `grep -o 'docs/capturas/[^)]*' README.md` y `ls` |
| Seguridad | Lo que promete coincide con las reglas de `CLAUDE.md` | Lectura rápida |

## Reglas de estilo

- Español, frases cortas, sin relleno ni superlativos.
- La primera línea de cada función dice qué gana el usuario, no cómo está hecho.
- No inventes funciones: si no está en el CHANGELOG o en el código, no va.
- Mismo cuidado en `CLAUDE.md` (tabla de agentes y skills) y `dist/` no se toca.

## Entrega

1. Edita solo lo desfasado (cambios mínimos, sin reescribir secciones que están bien).
2. `npm run doc` sin errores.
3. Resumen al usuario: qué secciones cambiaron y por qué, en una lista. Sin commit (lo hace `publicar-version`).
