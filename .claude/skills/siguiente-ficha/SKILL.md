---
name: siguiente-ficha
description: Avanza un escalón de la hoja de ruta de Compás — toma la siguiente ficha pendiente (o la que diga el usuario) y la lleva de principio a fin: plan, implementación por pasos pequeños, verificación y cierre de versión. Úsala cuando el usuario diga «la siguiente», «sigue con la hoja de ruta» o «haz la ficha NN».
---

# Siguiente ficha

Orquesta las demás skills para una sola versión 0.8.x. Una ficha por vez.

## 1. Elegir

- Si el usuario nombró una, esa. Si no, la primera ficha sin hacer en la tabla «Estado» de `docs/hoja-de-ruta.md`. Si todas están hechas, no se elige nada: se aplica `hoja-de-ruta` para proponer la siguiente tanda.
- Si la ficha no existe o no tiene criterios de aceptación comprobables: aplica `hoja-de-ruta` para crearla y pide aprobación. No se inventa el alcance.

## 2. Planear

- Lee la ficha, las secciones de la especificación y decisiones que cita y solo los archivos que toca.
- Plan corto al usuario: pasos, cada uno con su archivo y cómo se comprueba. Las preguntas de «Riesgos y preguntas» se resuelven aquí, antes de escribir código.

## 3. Implementar por pasos

Cada paso: cambio → su prueba en `servidor/test/` → `npm run tipos` y la prueba afectada. Luego el siguiente.

- Interfaz en `servidor/web/panel.*` o `pc.*` (nunca `maqueta/`). Protocolo con Zod. Rutas con `soloTablet`/`soloPC`. Acciones de Windows como orden nueva de la lista cerrada de `compas.ahk`, argumentos en hexadecimal.
- Lo mínimo que cumple la ficha. Lo que se vea fuera de alcance va a una nota para la hoja de ruta.
- Si el usuario pidió programadores externos, se reparten archivos sin solaparse (ver memoria OpenCode) y se revisa su trabajo con `npm run comprobar` completo.

## 4. Cerrar

1. Si toca red, rutas, pasos o el ayudante: skill `seguridad` sobre el diff.
2. Skill `verificar`. Si sale «Con fallos», skill `errores` y otra vez `verificar`.
3. Especificación y decisión al día si cambió el comportamiento.
4. Enseñar al usuario qué probar en la tablet. Con su visto bueno, skill `publicar-version`.
