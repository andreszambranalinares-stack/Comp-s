# 02. Listas, teclas, imágenes y edición

Estado: hecha y probada en la tablet (2026-11-29). La fluidez al deslizar queda en [pendiente-fluidez](pendiente-fluidez.md).

## Objetivo

Desde la tablet se crean listas, páginas, carpetas y teclas con imagen y macro, y todo queda guardado en el PC.

## Contexto

- [§5 Pantallas](../especificacion.md#5-pantallas), [§6 Listas, páginas, carpetas y teclas](../especificacion.md#6-listas-páginas-carpetas-y-teclas) y [§10 Datos y protocolo](../especificacion.md#10-datos-y-protocolo).
- Decisiones [0003](../decisiones/0003-panel-desde-la-maqueta.md) y [0004](../decisiones/0004-perfil-con-una-revision.md).

## Alcance

- Panel real en `/panel.html`, a partir de la maqueta aprobada.
- Perfil en SQLite con revisión, conflictos y aviso en tiempo real a todas las tablets.
- Imágenes a 512 px en WebP, guardadas en la base de datos.
- Validación en el PC de rejilla, carpetas, identificadores y pasos solo del PC.
- Recorridos en Chromium real con Playwright.

Fuera del alcance: ejecutar macros (fase 3), importar y exportar `.zip`, GIF animados, icono del `.exe`, Lucide y Simple Icons completos (fase 4).

## Criterios de aceptación

| Código | Se cumple cuando | Cómo se comprueba |
| --- | --- | --- |
| CA-01 | Una instalación nueva no tiene teclas ni macros | `servidor/test/fase2.test.ts` |
| CA-02 | Se crea una tecla con imagen y macro sin tocar archivos | Recorrido en Chromium |
| CA-03 | Tras reiniciar, todo sigue igual | Recorrido en Chromium con reinicio del servidor |
| CA-10 | La tablet no puede crear ni cambiar rutas ni scripts | `servidor/test/fase2.test.ts` (adelantado de la fase 3) |
| CA-12 | Ninguna rejilla ofrecida tiene teclas de menos de 96 px | El panel solo ofrece las que caben; el PC rechaza las de fuera de 3 × 2 a 8 × 4 |
| CA-13 | Borrar una tecla se puede deshacer | Recorrido en Chromium |

## Pendiente de probar en la tablet

- [ ] Crear una tecla con una foto de la galería, recortarla y guardarla.
- [ ] Cerrar Brave, volver a abrir y ver la tecla igual.
- [ ] Arrastrar teclas en modo edición y deslizar entre páginas.
- [ ] Crear una carpeta y una segunda lista.
- [ ] Apagar la WiFi, hacer un cambio, encenderla: el cambio llega al PC.
