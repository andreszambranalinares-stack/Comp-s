# 12. Deuda y lo prometido

Estado: hecha (0.8.5). Sale de la [hoja de ruta](../hoja-de-ruta.md#12-deuda-y-lo-prometido). Cierra la pregunta de §17 de la especificación sobre quién edita.

## Objetivo

Que lo que promete la especificación exista de verdad: «Toda edición solo desde el PC» (§11) y los GIF animados (§6), y que el panel deje de llevar restos de la maqueta.

## Contexto

- El panel tenía un estado `S.demo` heredado de la maqueta con `soloPC` y `bloqueado`, que nadie cambiaba nunca.
- Los GIF se guardaban como un WebP quieto y el editor decía «En la maqueta los GIF se quedan quietos».

## Alcance

- **Toda edición solo desde el PC**: casilla en la ventana del PC, guardada en la tabla `ajustes` de la base de datos (migración 3). Activada, el servidor responde 403 a la tablet en `PUT /api/perfil`, `POST /api/imagenes`, `POST /api/importar` y `POST /api/apps/imagen`. La tablet lo sabe por `/api/estado` y por el mensaje `ajustes` del WebSocket; si estaba editando, sale de editar y vuelve a lo guardado. Las teclas se siguen usando.
- **GIF animados**: un GIF con más de un fotograma se guarda como WebP animado de 256 px (hasta 200 fotogramas) y su dirección lleva `?anim`. Con `&quieto` el servidor da el primer fotograma. En Ajustes › Aspecto, «Animar los GIF» (apagado por defecto) anima hasta 6 por página; el resto y las páginas vecinas del carrusel quedan quietas. Los GIF se ajustan al centro: el zoom del recorte no se aplica.
- **Restos de la maqueta**: fuera `S.demo`. El estado de conexión pasa a `S.conn`. «PC bloqueado» lo avisa el servidor al ejecutar (ya lo hacía), así que se quita la comprobación muerta del panel.
- **Especificación §17**: marcadas las decisiones ya tomadas.

## Criterios de aceptación

- Con «Toda edición solo desde el PC» activado, «Editar» en la tablet explica que está bloqueado y el servidor rechaza los cambios que lleguen de la tablet. Prueba: `ajustes.test.ts`.
- Un GIF se anima en la tecla, y el séptimo visible se queda quieto. Pruebas: `fase2.test.ts`.

## Riesgos y preguntas

- Un GIF muy largo pesa: por eso 256 px, calidad 80 y como mucho 200 fotogramas (si tiene más, se guarda quieto).

## Al terminar

Especificación, README y CHANGELOG al día.
