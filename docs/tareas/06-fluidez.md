# 06. Fluidez del panel

Estado: hecha (0.6.0), falta probarla en la tablet. Lo pidió el usuario el 2026-11-29, tras probar la fase 2 en la tablet.

Para encargarla: «Implementa docs/tareas/06-fluidez.md». La ficha está pensada para hacerse sin preguntar; lo que falte por decidir está en «Riesgos y preguntas».

## Objetivo

Que deslizar entre páginas y mover teclas se sienta como una app nativa: la rejilla sigue al dedo, un gesto rápido basta para pasar de página, y en modo edición deslizar y arrastrar no se confunden.

## Qué notó el usuario

- Deslizar de izquierda a derecha entre páginas se siente tosco, sobre todo en modo edición.
- El marco azul del modo edición está bien y se queda.

## Diagnóstico (código actual)

Todo está en `servidor/web/panel.js`, en las secciones «arrastrar en modo edición» y «gestos», y en `servidor/web/panel.css`.

| Problema | Dónde | Efecto |
| --- | --- | --- |
| En modo edición, mover 10 px sobre una tecla empieza a arrastrarla | Manejador `pointermove`: `if (ui.editando && g.t?.dataset.k) iniciarArrastre(g)` | No se puede deslizar de página si el dedo empieza encima de una tecla, que es casi siempre |
| La rejilla se mueve a la mitad de velocidad que el dedo | `r.style.transform = translateX(${dx * .5}px)` | El contenido «se escurre»: no parece que lo estés arrastrando |
| Solo se decide por distancia (60 px) | `pointerup`: `if (dx < -60) …` | Un gesto rápido y corto no pasa de página; uno lento y largo sí |
| Al soltar se redibuja todo el panel y la página nueva entra desde 48 px | `irAPagina()` → `render()` y las animaciones `entra-der`/`entra-izq` | Salto visual: la rejilla vuelve a su sitio y la nueva aparece de golpe |
| Cada `pointermove` escribe en el DOM | `pointermove` y `moverArrastre()` | En tablets de 90-120 Hz llegan más eventos que fotogramas |
| `moverArrastre()` hace `elementFromPoint` en cada movimiento | Arrastre en edición | Coste de cálculo en cada evento |

## Diseño

### 1. Carrusel de páginas que sigue al dedo

- Dentro de `#ventana` hay una pista (`.pista`) con tres rejillas: anterior, actual y siguiente. Las que no existen se quedan vacías.
- Durante el gesto, `transform: translate3d(dx, 0, 0)` 1:1 con el dedo. En los extremos sin página vecina, resistencia: `dx * 0.35`.
- Al soltar se decide por distancia **o** velocidad:
  - más de un 25 % del ancho, o
  - velocidad de más de 0,5 px/ms, con las muestras de los últimos 100 ms.
- La animación final usa `transition: transform 220ms cubic-bezier(.2,.8,.2,1)` hasta −100 %, 0 o +100 %. En `transitionend` se actualiza `ui.nav.page` y se rehace solo la pista, sin `render()` completo.
- Los puntos de página se actualizan al cruzar la mitad, no al final.
- Con `prefers-reduced-motion`: sin seguir al dedo ni animar; el cambio es instantáneo al soltar (igual que hoy).

### 2. Deslizar o arrastrar en modo edición

| Gesto sobre una tecla en modo edición | Resultado |
| --- | --- |
| Movimiento horizontal de más de 12 px **antes** de 300 ms | Deslizar página |
| Mantener 300 ms sin moverse más de 8 px | Empieza el arrastre (vibración y la tecla «se levanta») |
| Movimiento vertical antes de 300 ms | Nada (ni arrastre ni página) |
| Toque corto | Abrir el editor (como hoy) |

- Al arrastrar una tecla hasta el borde izquierdo o derecho de la rejilla y mantenerla 600 ms, se pasa de página con el carrusel (para mover teclas entre páginas sin soltarlas).
- Hoy el arrastre empieza a los 450 ms; pasa a 300 ms para que no se haga lento.

### 3. Rendimiento del gesto

- `pointermove` solo guarda la posición; un único `requestAnimationFrame` aplica el `transform`.
- `will-change: transform` solo mientras dura el gesto; se quita al terminar.
- El fantasma del arrastre usa `translate3d`. `elementFromPoint` se hace como mucho una vez por fotograma.
- `setPointerCapture` en `#ventana` al empezar el gesto, para no perder eventos si el dedo sale de la rejilla.
- `touch-action: pan-y` sigue en `.ventana`; en modo edición, `.tecla` mantiene `touch-action: none`.

### 4. Detalles

- La tecla pulsada mantiene `scale(.94)` en 60 ms (especificación §4) y se suelta en 120 ms; si el gesto se convierte en deslizar, se suelta al momento.
- Mientras se desliza no se lanza ninguna macro ni pulsación larga: ya se cancela con `limpiarTimers`, y debe seguir así.

## Alcance

- `servidor/web/panel.js`: gestos, nueva función para pintar solo la pista (`pintarPista()`) y cambios en `irAPagina()`.
- `servidor/web/panel.css`: `.pista`, estados del gesto y animación final.
- Pruebas nuevas en `servidor/test/fluidez.test.ts`.

Fuera del alcance: animar el cambio de lista o las carpetas (se puede hacer después con el mismo carrusel) y el editor de tecla.

## Criterios de aceptación

| Código | Se cumple cuando | Cómo se comprueba |
| --- | --- | --- |
| CA-15 | Durante el gesto, la rejilla se desplaza lo mismo que el dedo (±2 px) | Playwright con toques simulados por CDP (`Input.dispatchTouchEvent`); se mide el `transform` |
| CA-16 | En modo edición, un deslizamiento rápido empezando sobre una tecla cambia de página y no mueve la tecla | Playwright: el perfil no cambia y la página sí |
| CA-17 | Mantener 300 ms y mover arrastra la tecla; soltar en el borde 600 ms la lleva a la página vecina | Playwright |
| CA-18 | Un gesto rápido y corto (80 px en 120 ms) pasa de página; uno lento de 80 px no | Playwright |
| CA-19 | Deslizar mantiene 55 fps o más con la CPU 4 veces más lenta | CDP `Emulation.setCPUThrottlingRate: 4` y trazas de fotogramas; además, revisión en la tablet con `brave://inspect` |
| CA-20 | Con «reducir movimiento», no hay animaciones y todo funciona igual | Playwright con `reducedMotion: 'reduce'` |

## Riesgos y preguntas

- **Teclas con imagen:** tres rejillas a la vez son más imágenes en memoria. Si la tablet sufre, las páginas vecinas se pintan sin imágenes hasta que empieza el gesto.
- **Gestos del sistema:** Android puede quedarse los deslizamientos desde el borde de la pantalla (volver atrás). La pista deja 16 px de margen y en pantalla completa suele no haber problema; hay que probarlo en la tablet.
- **300 ms para arrastrar:** si al usuario le parece poco o mucho, es una constante (`ESPERA_ARRASTRE`).

## Al terminar

- [x] `npm run comprobar` sin errores.
- [x] Especificación §4 «Movimiento» al día (deslizar sigue al dedo; arrastre a los 300 ms).
- [x] Commit en `main` con la identidad del usuario y el coautor de Claude.
- [ ] Probar en la tablet: deslizar en uso normal y en edición, arrastrar una tecla a otra página y un deslizamiento rápido.
