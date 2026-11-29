# 0004. Todas las listas se guardan como un perfil con una sola revisión

Fecha: 2026-11-29. Estado: aceptada.

## Contexto

La especificación pide que una edición no pise otra hecha desde otro dispositivo. El modelo de la maqueta guarda todas las listas en un único árbol (listas › páginas › teclas › carpetas).

## Decisión

El PC guarda el árbol entero como un documento JSON en SQLite, con un número de revisión.

- `PUT /api/perfil` envía la revisión conocida y el árbol completo. Si la revisión ya no es la actual, responde 409 con la versión del PC y no guarda nada.
- Tras cada cambio, el PC avisa a todas las tablets por WebSocket (`changed`). Cada una se actualiza si la revisión es mayor que la suya.
- Las imágenes van aparte (`POST /api/imagenes`) y el árbol solo guarda su dirección. El id es el SHA-256 del archivo, así que una misma imagen no se duplica.
- El servidor valida el árbol con Zod y revisa la rejilla (3 × 2 a 8 × 4), las carpetas (3 niveles) y que la tablet no cree ni cambie pasos de programas o scripts.

## Consecuencias

- Es simple y no puede dejar el árbol a medias.
- Dos ediciones simultáneas en listas distintas también dan conflicto. Con una o dos tablets en casa no molesta; si molestara, se pasaría a revisión por lista.
- Las imágenes que ya no usa ninguna tecla no se borran todavía, porque deshacer puede volver a necesitarlas. Se limpiarán con las copias de la fase 4.
