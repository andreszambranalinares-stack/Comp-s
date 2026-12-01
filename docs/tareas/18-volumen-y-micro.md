# 18. Volumen y micrófono

Estado: pendiente (0.8.10). Sale de la [hoja de ruta](../hoja-de-ruta.md#18-volumen-y-micrófono). Necesita la ficha [16](16-teclas-de-varios-tamanos.md).

## Objetivo

Ver en la tablet el volumen real del PC y del micrófono, cambiarlo con un deslizador y silenciarlo con un toque.

## Contexto

- `servidor/src/pasos.ts`: paso `volume` (`vol`/`mic`; `up`, `down`, `set`, `mute`, `unmute`, `toggle`).
- `servidor/ayudante/compas.ahk` (lista cerrada de órdenes, argumentos en hexadecimal) y decisión [0005](../decisiones/0005-ayudante-autohotkey.md).
- Ficha [14](14-widgets.md): envío de lecturas por el socket solo mientras un widget visible las pide.

## Alcance

- Tipo de widget nuevo `volumen`, con destino `vol` o `mic`.
- Lectura en el ayudante: orden nueva sin argumentos que devuelve nivel y silencio de altavoces y micrófono (`SoundGetVolume`, `SoundGetMute`). Se pide cada 2 s como los otros sensores.
- Formas: 1×2 deslizador vertical, 2×1 horizontal, 1×1 número con toque para silenciar.
- Al arrastrar, como mucho un `set` cada 100 ms y siempre el último valor al soltar. Mientras el dedo está encima, las lecturas no mueven el deslizador.

Fuera del alcance:

- Volumen por app y cambiar la salida de sonido (siguen en «Para más adelante»).

## Criterios de aceptación

| Código | Se cumple cuando | Cómo se comprueba |
| --- | --- | --- |
| CA-67 | Arrastrar de 0 a 100 en 1 s manda 11 órdenes como mucho y la última es la del final | Prueba de navegador con `AyudanteFalso` |
| CA-68 | La orden de lectura no admite argumentos y solo existe en la lista cerrada | Prueba del ayudante y revisión con la skill `seguridad` |
| CA-69 | Cambiar el volumen con el teclado del PC mueve el deslizador en menos de 3 s | Recorrido manual |

## Riesgos y preguntas

- Sin micrófono conectado, `SoundGetVolume` falla: el widget dice «Sin micrófono».

## Al terminar

- [ ] `npm run comprobar` sin errores.
- [ ] Skill `seguridad` sobre el ayudante.
- [ ] Especificación y README al día.
- [ ] Commit en `main` con la identidad del usuario y el coautor de Claude.
- [ ] Recorrido manual en la tablet.
