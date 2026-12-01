# 19. Modelos de widget

Estado: pendiente (0.8.11). Sale de la [hoja de ruta](../hoja-de-ruta.md#19-modelos-de-widget).

## Objetivo

Elegir cómo se ve cada widget: número, barra o gráfica del último minuto para CPU, memoria y gráfica; reloj digital, de agujas o con la fecha grande.

## Contexto

- `servidor/src/perfil.ts`: `widget: { tipo }` (esquema estricto).
- `servidor/web/panel.js`: `interiorWidget`, `datoWidget` y la reescritura de `[data-widget]` sin `render()`.
- CA-19: deslizar a 55 fps o más con la CPU 4 veces más lenta.

## Alcance

- Campo opcional `widget.modelo`, con valores cerrados por tipo. Sin él, el aspecto de la 0.8.6.
- Gráfica del último minuto: 30 lecturas guardadas en la tablet por tipo, dibujadas con SVG solo en los widgets visibles.
- Reloj de agujas dibujado en la tablet, sin pedir nada al PC.
- Vista previa de cada modelo en el editor, con datos de ejemplo.

Fuera del alcance:

- Historial guardado en el PC o más largo de un minuto.

## Criterios de aceptación

| Código | Se cumple cuando | Cómo se comprueba |
| --- | --- | --- |
| CA-70 | Un modelo que no existe para ese tipo se rechaza con 400 | Prueba de servidor |
| CA-71 | Cambiar el modelo en el editor cambia el widget sin recargar | Prueba de navegador |
| CA-72 | Con 6 widgets con gráfica, deslizar entre páginas mantiene 55 fps o más | Prueba de navegador como CA-19 |

## Riesgos y preguntas

- Dibujar cada 2 s en Brave Android: si baja de 55 fps, se reduce a una lectura cada 4 s para las gráficas.

## Al terminar

- [ ] `npm run comprobar` sin errores.
- [ ] Especificación y README al día.
- [ ] Commit en `main` con la identidad del usuario y el coautor de Claude.
- [ ] Recorrido manual en la tablet.
