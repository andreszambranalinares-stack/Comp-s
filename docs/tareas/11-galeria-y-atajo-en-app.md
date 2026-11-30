# 11. Atajos dentro de una app y galería de teclas

Estado: hecha (0.8.6). Sale de la [hoja de ruta](../hoja-de-ruta.md#11-atajos-dentro-de-una-app-y-galería-de-teclas). No cambia ninguna decisión.

## Objetivo

Crear teclas útiles en pocos toques desde plantillas, y hacer acciones de una app concreta sin tenerla delante.

## Contexto

- Antes solo había dos plantillas (Discord) en el editor de una tecla nueva.
- Para mandar un atajo a una app había que encadenar «Enfocar ventana», «Atajo» y volver a mano.

## Alcance

### Galería

- Plantillas en `panel.js` (`PLANTILLAS`), por grupos de 6 como mucho, para que cada grupo quepa en una página de la rejilla más pequeña (3 × 2): Apps, Multimedia, Discord, Windows, Navegador y Productividad.
- Una tecla nueva enseña las plantillas agrupadas en «Empezar con una plantilla».
- En modo edición, el **+** de las páginas abre «Página vacía» o «Página desde plantilla…». Esta añade una página con todas las teclas del grupo. Dentro de una carpeta respeta el hueco de «Volver».
- Las plantillas de apps buscan la app por nombre en la lista del menú Inicio del PC. Si no está, esa tecla no se añade y se avisa.

### Paso «Atajo en una app» (`appkey`)

- Datos: `program` (el `.exe` de la ventana, como en «Enfocar ventana»), `mods`, `key` y `open` (id de una app del menú Inicio, o vacío).
- Motor: si no hay ventana del programa y `open` tiene una app, la abre y espera su ventana hasta 15 s (más 0,8 s para que acepte teclas). Si no hay ventana ni app, falla con «No hay ninguna ventana de … abierta».
- Ayudante: orden nueva `atajo-en` de la lista cerrada de `compas.ahk`. Guarda la ventana de delante, enfoca la del programa, comprueba que no sea de administrador, pulsa el atajo y vuelve a la ventana de antes. Los argumentos llegan en hexadecimal y se validan con `Exe()` y `Tecla()`, como el resto.
- Editor: programa con atajos para los navegadores y apps habituales, modificadores, tecla y «Si no está abierta, abrir».

## Criterios de aceptación

- «Atajo en una app» manda Ctrl+T al navegador elegido aunque esté detrás, y luego vuelve a la ventana anterior (CA-51, CA-52 en `apps.test.ts`; la vuelta la hace el ayudante real).
- Una página de plantillas se añade a una lista en menos de 5 toques (CA-50 en `fase2.test.ts`: 4 toques).

## Riesgos y preguntas

- Las apps de la Store hechas con UWP comparten proceso (`ApplicationFrameHost.exe`): su ventana no se encuentra por su `.exe`. Spotify, Discord, Claude y los navegadores sí tienen el suyo.
- Probar en el PC real: Ctrl+T a Opera GX con otra ventana delante, y que vuelve a ella.

## Al terminar

Especificación (§7 y CA-50 a CA-52), README, CHANGELOG y hoja de ruta al día.
