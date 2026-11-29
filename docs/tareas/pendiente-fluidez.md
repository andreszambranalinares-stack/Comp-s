# Pendiente: fluidez del panel

Estado: por hacer. Lo pidió el usuario el 2026-11-29, tras probar la fase 2 en la tablet.

## Qué se nota

- Deslizar de izquierda a derecha entre páginas se siente tosco, sobre todo en modo edición.
- El marco azul del modo edición está bien, se queda.

## Ideas para cuando se haga

- Que la página siga al dedo mientras se desliza (transform en tiempo real) en vez de cambiar al soltar, con inercia y un umbral de velocidad.
- En modo edición, distinguir pronto entre deslizar la página y arrastrar una tecla (umbral de dirección y tiempo), para que no se bloqueen entre sí.
- Animar solo `transform` y `opacity`, con `will-change` durante el gesto, y evitar volver a pintar toda la rejilla (`render()`) en cada movimiento.
- Medir en la tablet con el panel de rendimiento de Chrome remoto: objetivo de 60 fps al deslizar.
- Respetar `prefers-reduced-motion`.
