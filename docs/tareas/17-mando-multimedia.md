# 17. Mando multimedia

Estado: pendiente (0.8.9). Sale de la [hoja de ruta](../hoja-de-ruta.md#17-mando-multimedia). Necesita la ficha [16](16-teclas-de-varios-tamanos.md).

## Objetivo

El widget de música en 2×1 o 2×2 se convierte en un mando: portada grande, título, artista, progreso y botones de anterior, pausa y siguiente dentro del mismo widget.

## Contexto

- Ficha [14](14-widgets.md): cómo se leen los datos de música (controles multimedia de Windows) y cómo llegan por el socket.
- `servidor/src/sensores.ts` y `sensores-tipos.ts` (datos de `musica`), `servidor/web/panel.js` (`interiorWidget`, `esWidget`).
- `servidor/src/pasos.ts`: el paso `media` (`playpause`, `prev`, `next`, `stop`) ya existe.

## Alcance

- Modelo «Mando» del widget `musica`, disponible desde 2×1. En 1×1 todo sigue igual.
- Tres zonas táctiles de 48 px como mínimo; cada una lanza el paso `media` correspondiente por el camino normal de `press` (mismas comprobaciones que una tecla).
- Posición y duración, si Windows las da (`GetTimelineProperties`). La barra avanza en la tablet entre lecturas y se corrige con cada lectura.
- Icono de pausa o reproducir según el estado real.

Fuera del alcance:

- Elegir qué app controlar si suenan varias.
- Reproducir audio en la tablet.

## Criterios de aceptación

| Código | Se cumple cuando | Cómo se comprueba |
| --- | --- | --- |
| CA-64 | Tocar cada zona del mando ejecuta `media` con la acción correcta | Prueba de navegador con `AyudanteFalso` |
| CA-65 | Sin posición en los datos, no se dibuja la barra y no hay errores | Prueba de navegador con datos de ejemplo |
| CA-66 | Con Spotify, «siguiente» cambia de canción y el widget enseña la nueva en menos de 3 s | Recorrido manual en el PC y la tablet |

## Riesgos y preguntas

- Algunas webs no dan posición ni portada: el mando se queda con lo que haya.
- Un toque en el mando no debe confundirse con el deslizamiento entre páginas (CA-16).

## Al terminar

- [ ] `npm run comprobar` sin errores.
- [ ] Especificación y README al día.
- [ ] Commit en `main` con la identidad del usuario y el coautor de Claude.
- [ ] Recorrido manual con Spotify y con YouTube en Brave.
