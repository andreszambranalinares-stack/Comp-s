# 15. Ajustes más completos

Estado: hecha (0.8.3), con dos programadores DeepSeek por OpenCode y revisión del orquestador. Sale de la [hoja de ruta](../hoja-de-ruta.md#15-ajustes-más-completos). No cambia ninguna decisión.

Para encargarla: «Implementa docs/tareas/15-ajustes.md». La ficha está pensada para hacerse sin preguntar.

## Objetivo

Los Ajustes de la tablet quedan ordenados en secciones claras, con dos cosas nuevas: ver a qué PC estás conectado y en qué estado, y poder ocultar los nombres de las teclas que tienen icono.

## Contexto

- Compás es un panel de macros: una tablet Android (Brave) controla un PC con Windows por la WiFi. Lee [CLAUDE.md](../../CLAUDE.md) entero antes de empezar: reglas, idioma (todo en español) y comandos.
- [§6 Listas, páginas, carpetas y teclas](../especificacion.md#6-listas-páginas-carpetas-y-teclas) tiene la tabla «Ajustes del panel» (hay que añadir el ajuste nuevo ahí).
- En `servidor/web/panel.js`:
  - `ajustesHTML()` pinta la pantalla de Ajustes, con los ayudantes `sw` (interruptor), `fila` y `segm`.
  - Los ajustes de la tablet viven en `S.settings` (valores de fábrica en la línea con `settings:{ awake:true, …}`) y se guardan en `localStorage` con `guardar()`. No van al servidor.
  - Busca cómo se maneja `data-act="ajuste"` para cambiar un interruptor: el ajuste nuevo debe usar el mismo camino.
  - `S.demo.conn` vale `'ok'`, `'retry'` u `'off'`; la cabecera ya lo pinta como «Conectado», «Reconectando…» o «Sin conexión».
  - `servidor.version` y `servidor.pc` se rellenan desde `/api/estado` en la función que hace `fetch('/api/estado')`.
- En `servidor/src/app.ts` hay dos rutas `/api/estado`: la pública de la tablet (cerca de la línea 208) y la de la ventana del PC (`rutasPC`).
- Estilos de Ajustes en `servidor/web/panel.css`: `.fila-ajuste`, `.fa-txt`, `.version-compas`.

## Alcance

Parte A, servidor (`servidor/src/app.ts` y una prueba nueva `servidor/test/ajustes.test.ts`):

- `/api/estado` devuelve `nombrePC` (el nombre del equipo, `os.hostname()`) **solo si la tablet está emparejada**. Sin emparejar no se da (CA-04). La ruta de la ventana del PC también lo devuelve.
- Prueba con `node:test` y `app.inject`, siguiendo el estilo de las pruebas que ya hay en `servidor/test/fase1.test.ts`: sin emparejar no aparece `nombrePC`; emparejada, sí.

Parte B, panel (`servidor/web/panel.js` y `servidor/web/panel.css`):

- Leer `e.nombrePC` en el `fetch('/api/estado')` y guardarlo en `servidor.nombrePC`.
- Secciones de Ajustes, en este orden: **Pantalla**, **Aspecto** (nueva), **Al tocar**, **Edición**, **Conexión** (sustituye a «Esta tablet»; en el PC sigue «Este PC»), **Acerca de** (nueva).
- **Aspecto**: interruptor «Mostrar los nombres de las teclas» (`S.settings.nombres`, por defecto `true`). Apagado, las teclas **con icono o imagen** ocultan su nombre; las que no tienen icono lo siguen mostrando para no quedar en blanco. Se hace con una clase en `<html>` o en el contenedor de la rejilla, y CSS; no repintando cada tecla a mano. Los ajustes guardados antes sin `nombres` deben tomar `true`.
- **Conexión** (solo en la tablet): una fila con el estado (Conectado, Reconectando o Sin conexión, el mismo texto que la cabecera) y el PC: `servidor.nombrePC` y `location.host`. Debajo, la fila que ya existe con el nombre de la tablet y el botón **Olvidar**. El estado se actualiza solo si cambia mientras Ajustes está abierto (revisa qué repinta la pantalla de Ajustes).
- **Acerca de**: versión (`Compás 0.8.x`, sustituye al `<p class="version-compas">` del pie) y «Licencia MIT». Sin enlaces externos.
- Añadir «Mostrar los nombres de las teclas | Activado» a la tabla de ajustes de la especificación.

Fuera del alcance:

- Tamaño de las teclas: lo decide cada lista con sus columnas y filas, no la tablet.
- Avisar de versiones distintas entre tablet y PC: el panel lo sirve el propio PC, así que siempre coinciden.
- Tocar `maqueta/`, `dist/` o `datos-dev/`.

## Criterios de aceptación

| Código | Se cumple cuando | Cómo se comprueba |
| --- | --- | --- |
| CA-47 | `/api/estado` da `nombrePC` solo con la tablet emparejada | Prueba automática |
| CA-48 | Con «Mostrar los nombres» apagado, una tecla con icono no enseña el nombre y una sin icono sí; al recargar sigue apagado | Chromium a tamaño de tablet |
| CA-49 | Ajustes enseña las secciones en el orden de la ficha, y Conexión cambia a «Sin conexión» si se corta el servidor con Ajustes abierto | Chromium a tamaño de tablet |
| CA-50 | Ningún texto queda debajo de su interruptor en 600 × 960 ni en 1333 × 800 | Chromium a tamaño de tablet |

## Riesgos y preguntas

- La pantalla de Ajustes se repinta entera con `innerHTML`: conserva el desplazamiento como ya hace el código.
- Las teclas pintan el nombre en `.tecla .lbl` (también con las variantes `.banda` y `.arriba`). Comprueba cómo se sabe si una tecla tiene icono o imagen antes de escribir el CSS.

## Al terminar

- [ ] `npm run comprobar` sin errores.
- [ ] Especificación al día.
- [ ] Commit en `main` con la identidad del usuario y el coautor de Claude (lo hace el orquestador).
- [ ] Qué tiene que probar el usuario en la tablet: apagar «Mostrar los nombres», mirar Conexión y Acerca de.
