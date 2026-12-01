# 16. Teclas de varios tamaños

Estado: pendiente (0.8.8). Sale de la [hoja de ruta](../hoja-de-ruta.md#16-teclas-de-varios-tamaños). Base de las fichas 17 a 21.

## Objetivo

Una tecla o un widget puede ocupar 1×1, 2×1, 1×2 o 2×2 huecos de la rejilla, para que la portada, el tiempo o un deslizador se vean grandes.

## Contexto

- [§6 Listas, páginas, carpetas y teclas](../especificacion.md#6-listas-páginas-carpetas-y-teclas) y [§10 Datos y protocolo](../especificacion.md#10-datos-y-protocolo).
- `servidor/src/perfil.ts`: `REJILLA` (3–8 columnas, 2–4 filas), `posicion` `"f-c"` y el esquema `Tecla`.
- `servidor/web/panel.js`: pintado de la página (celdas, `.hoja`), arrastre en modo edición (CA-16, CA-17) y editor de tecla. `servidor/web/pc.js`: editor del PC.
- Ficha [14](14-widgets.md): los widgets que ganan tamaño. Decisión [0004](../decisiones/0004-perfil-con-una-revision.md): el perfil se guarda con una revisión.

## Alcance

- Campo opcional `tam: '1x1' | '2x1' | '1x2' | '2x2'` en `Tecla` (ancho × alto). Sin él, 1×1. Perfiles de la 0.8.6 válidos sin cambios.
- Validación en el servidor (Zod + comprobación de la página entera): ninguna tecla se sale de la rejilla ni pisa a otra. Vale para guardar, importar y para teclas dentro de carpetas.
- Pintado con CSS grid (`grid-column` y `grid-row` con `span`); los huecos tapados no se dibujan.
- Editor (tablet y PC): selector de tamaño con dibujo de cada forma; los que no caben, desactivados con el motivo.
- Arrastre: una tecla grande solo se suelta donde cabe entera; el hueco de destino se resalta entero.
- Reducir columnas o filas: si alguna tecla grande deja de caber, aviso con la opción de dejarla en 1×1.

Fuera del alcance:

- Tamaños mayores de 2×2 o formas irregulares.
- Modelos nuevos de widget (fichas 17 a 19).

## Criterios de aceptación

| Código | Se cumple cuando | Cómo se comprueba |
| --- | --- | --- |
| CA-59 | Una tecla 2×2 mide lo mismo que cuatro teclas y su hueco entre ellas | Prueba de navegador: `boundingBox` frente a 4 celdas 1×1 |
| CA-60 | Un perfil de la 0.8.6 se carga y se guarda sin cambios | Prueba con un perfil fijo de la 0.8.6 |
| CA-61 | El servidor rechaza con 400 una página con teclas pisándose o salidas de la rejilla, por `PUT /api/perfil` y por importación | Prueba de servidor |
| CA-62 | Arrastrar una tecla 2×1 a un hueco donde no cabe la devuelve a su sitio; a uno donde cabe, la mueve | Prueba de navegador con toques por CDP, como CA-17 |
| CA-63 | Reducir columnas con una tecla grande que deja de caber avisa antes de cambiar nada | Prueba de navegador |

## Riesgos y preguntas

- Rendimiento del arrastre con teclas grandes en Brave Android: sin verificar hasta probarlo en la tablet.
- Si la página tiene teclas en carpetas, la comprobación de solapes se hace en cada nivel.

## Al terminar

- [ ] `npm run comprobar` sin errores.
- [ ] Especificación (§6 y §10) y README al día.
- [ ] Commit en `main` con la identidad del usuario y el coautor de Claude.
- [ ] Recorrido manual en la tablet: poner una tecla 2×2, moverla y reducir columnas.
