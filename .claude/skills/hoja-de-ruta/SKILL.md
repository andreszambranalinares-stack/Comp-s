---
name: hoja-de-ruta
description: Lee el estado real de Compás (código, fichas, hoja de ruta, CHANGELOG) y propone o actualiza una hoja de ruta de N actualizaciones escalonadas, cada una una versión 0.8.x con su ficha. Úsala cuando el usuario pida «qué mejorar», «propón N mejoras», «siguiente tanda», revisar la hoja de ruta o convertir una mejora aprobada en ficha. Argumento opcional: el número de actualizaciones (por defecto 5).
---

# Hoja de ruta de Compás

Propone mejoras con fundamento y las ordena en versiones pequeñas. No toca código.

## 1. Saber dónde estamos (lecturas acotadas)

- Versión: `grep '"version"' package.json` y las dos primeras entradas de `CHANGELOG.md`.
- Hoja actual: `grep -n '^## \|^### \|^|' docs/hoja-de-ruta.md` y solo las secciones de las fichas pendientes.
- Fichas: `ls docs/tareas` y, de cada pendiente, sus casillas `- [ ]`. Una ficha está hecha si su versión está en el CHANGELOG.
- Decisiones: `ls docs/decisiones` (leer solo las que toque la propuesta).
- Código: solo lo que cada idea toque (`grep` antes que leer entero).
- Si el usuario trae ideas, esas primero. Si no, busca: lo prometido en la especificación que no existe, `TODO`/`FIXME`, fallos sin cerrar, fricción de uso (pasos de más en la tablet) y huecos de pruebas.

## 2. Evaluar cada idea

Para cada una, en pocas líneas:

| Campo | Contenido |
| --- | --- |
| Qué gana el usuario | Una frase, en lenguaje de uso diario |
| Riesgos | Seguridad (CA-04, `soloTablet`/`soloPC`, `Origin` + `X-Compas`, Zod, lista cerrada del ayudante), choque con especificación o decisiones, rendimiento en Brave Android |
| Esfuerzo | Pequeño / Medio / Grande, y archivos que toca |
| Veredicto | Sí / Sí, pero… / Más adelante / No |

Lo que dependa de Brave o Windows y no se pueda comprobar: «sin verificar».

## 3. Escalonar

- N actualizaciones (las que pida el usuario), cada una **una versión de parche** (0.8.5, 0.8.6…). Nunca 0.9 sin que el usuario lo diga.
- Cada versión cabe en una sesión: si una idea es Grande, se parte en dos versiones que funcionen por separado.
- Orden: primero lo roto, luego lo que más se usa, luego lo bonito. Las dependencias mandan sobre el valor.
- Las fichas siguen la numeración libre siguiente (`ls docs/tareas`).

## 4. Entregar

1. Al usuario, una tabla corta: versión | ficha | mejora | qué ganas | esfuerzo. Y las preguntas que bloquean.
2. **Solo con su aprobación**:
   - Actualizar `docs/hoja-de-ruta.md`: tabla «Estado» (estado y versión de cada ficha), sección por ficha (Qué pasa hoy, Qué se hará, Criterios de aceptación, Riesgos) y marcar «(hecha)» las cerradas.
   - Crear cada ficha desde `docs/tareas/plantilla.md` con criterios de aceptación comprobables (código CA-xx, cómo se comprueba).
   - Si cambia la especificación, borrador de decisión en `docs/decisiones/NNNN-*.md`.
3. `npm run doc` sin errores. Sin commit: lo hace `publicar-version` o el usuario.
