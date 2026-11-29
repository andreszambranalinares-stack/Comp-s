# 07. Iconos, logos e icono de programa

Estado: hecha (0.6.0), falta probarla en la tablet. Propuesta del 2026-11-29. Decisión: [0007](../decisiones/0007-iconos-con-mascara.md).

Para encargarla: «Implementa docs/tareas/07-iconos.md». La ficha está pensada para hacerse sin preguntar; lo que falte por decidir está en «Riesgos y preguntas».

## Objetivo

Que cualquier tecla pueda tener un buen icono en segundos: buscar entre todos los de Lucide, poner el logo de una marca (Spotify, Discord, OBS…) o sacar el icono de un programa del PC. Todo funciona sin internet.

## Situación actual

En el editor de tecla (`servidor/web/panel.js`, función `editorHTML`, pestañas de `ui.editor.img`):

| Pestaña | Hoy |
| --- | --- |
| Iconos | 64 iconos dibujados a mano (`const ICON`, lista `ICONOS_TECLA`), sin buscador |
| Subir imagen | Funciona: recorte a 512 px y el PC la guarda en WebP |
| Logos | Solo un aviso: «llegarán con el servidor del PC» |
| De un programa | Solo un aviso: «solo desde el PC» |

La tecla guarda el icono en `icon` (nombre de `ICON`) y la imagen en `image` (`/api/imagenes/<sha256>`). El servidor valida `icon` como texto de hasta 40 caracteres (`servidor/src/perfil.ts`).

## Diseño

### Fuentes

| Fuente | Paquete npm | Licencia | Uso |
| --- | --- | --- | --- |
| Lucide | `lucide-static` (o `lucide`, según cuál traiga SVG y etiquetas) | ISC | Iconos generales, unos 1600 |
| Simple Icons | `simple-icons` | CC0 (los logos son marcas de sus dueños) | Logos de marcas, unos 3300, con su color oficial |

Antes de instalar: revisar licencia, mantenimiento y qué archivos trae cada paquete (CLAUDE.md, §16 de la especificación). Fijar versiones exactas.

### Nombres en la tecla

- `icon` pasa a admitir `lucide:<nombre>` y `marca:<slug>` (expresión regular en Zod: `^(lucide|marca):[a-z0-9_-]{1,60}$`; algunos slugs de Simple Icons llevan `_`), y los 64 nombres antiguos por compatibilidad.
- Una tabla `servidor/web/iconos-legado.json` traduce los nombres antiguos a Lucide (`mic` → `lucide:mic`, `voldown` → `lucide:volume-1`…). Al abrir una tecla antigua en el editor se ve el equivalente; al guardarla se queda el nombre nuevo.
- `const ICON` se queda solo para los iconos de la propia interfaz (no de las teclas).

### Servir los iconos

- `GET /iconos/lucide/<nombre>.svg` y `GET /iconos/marcas/<slug>.svg`: archivos estáticos desde `node_modules`, con el nombre validado y `Cache-Control: max-age=31536000, immutable` (la ruta lleva la versión del paquete: `/iconos/v<versión>/…`). Son públicos, como las fuentes: no tienen datos del usuario.
- `GET /iconos/indice.json`: nombre, título, etiquetas y, en marcas, color. Se genera al arrancar y se guarda en memoria, comprimido.
- Las dos apps (tablet y PC) los sirven.

### Pintar el icono en la tecla

- `<span class="ico" style="--icono:url(/iconos/v…/lucide/mic.svg)">`, con `mask-image: var(--icono)` y `background: currentColor`. El icono toma el color del texto de la tecla (`--kt`), así que el contraste automático sigue funcionando.
- 40 % del lado de la tecla, como ahora.
- `ICON_NOMBRE` se sustituye por el título del índice, para el nombre accesible.

### Selector en el editor

- **Iconos:** buscador arriba, recientes (los 24 últimos, en `localStorage`) y rejilla.
  - Busca en el nombre, las etiquetas en inglés de Lucide y un diccionario español propio (`servidor/web/iconos-es.json`, unas 200 entradas: micrófono → mic, volumen → volume, captura → camera, scissors…).
  - Sin tildes ni mayúsculas.
  - La rejilla usa `content-visibility: auto` y pinta por tandas de 120 al desplazarse, para no crear 1600 nodos de golpe.
- **Logos:** igual, con Simple Icons. Cada logo muestra su color y hay un botón **Usar el color de la marca**, que pone ese color de fondo a la tecla (el texto se ajusta solo). Nota fija: «Cada logo pertenece a su marca».
- **De un programa** (solo en el PC):
  - **Examinar…** (reutiliza `POST /api/pc/elegir`).
  - `POST /api/pc/icono-programa { ruta }` saca el icono a 256 px.
  - El servidor lo pasa por `procesarBuffer` (512 px WebP) y lo guarda como imagen de la tecla.
  - En la tablet la pestaña sigue explicando que es solo del PC.

### Sacar el icono de un `.exe`

- Script `servidor/ayudante/icono-programa.ps1 -Ruta <exe> -Salida <png>`. La ruta va como argumento (sin construir código con ella).
- Usa `IShellItemImageFactory::GetImage` a 256 px (por medio de `Add-Type` con un fragmento de C# fijo en el propio script).
- Si falla, `[System.Drawing.Icon]::ExtractAssociatedIcon`, que da 32 px; el editor avisa de que puede verse borroso.
- Tiempo máximo: 10 s. La salida va a una carpeta temporal y se borra después.

## Alcance

- Dependencias `lucide-static` (o equivalente) y `simple-icons`, también en `npm run paquete`. En el paquete, solo la carpeta de SVG y el índice de cada uno, para no inflarlo.
- `servidor/src/iconos.ts` (índice y rutas), cambios en `app.ts` y `perfil.ts`.
- `servidor/web/panel.js` y `panel.css`: selector, búsqueda, pintado con máscara, tabla de legado y recientes.
- `servidor/ayudante/icono-programa.ps1` y la ruta `/api/pc/icono-programa`.
- Exportar e importar siguen igual: el `.zip` guarda nombres de icono, no archivos.

Fuera del alcance: GIF animados, iconos que cambian con el estado (eso irá con «teclas con datos en vivo») y descargar iconos de internet.

## Criterios de aceptación

| Código | Se cumple cuando | Cómo se comprueba |
| --- | --- | --- |
| CA-21 | Buscar «micro» o «mic» muestra el micrófono entre los 6 primeros, en menos de 100 ms | Playwright, midiendo desde que se escribe |
| CA-22 | Un icono se ve con contraste correcto sobre cualquier color de tecla, también personalizado | Playwright: el color calculado del icono es `--kt` |
| CA-23 | Las teclas con iconos antiguos se ven igual (equivalente de Lucide) y siguen guardándose | Prueba con un perfil de la versión 0.5 |
| CA-24 | El icono de un `.exe` se guarda a 512 px y no se ve pixelado en una tecla de 96 px | Prueba real con `C:\Windows\notepad.exe` (en `npm run prueba:real`) |
| CA-25 | Todo funciona sin internet | Playwright con `offline: true` |
| CA-26 | El servidor rechaza nombres de icono que no existen o con caracteres raros | Prueba de API |

## Riesgos y preguntas

- **Tamaño:** `simple-icons` completo ocupa decenas de MB. Si el paquete crece demasiado, se copian solo los SVG y el JSON de datos.
- **Logos y marcas:** se pueden usar los SVG (CC0), pero son marcas registradas. Compás solo los muestra en las teclas del usuario y lo dice en la interfaz.
- **Diccionario español:** lo útil es cubrir bien lo que la gente busca para un Stream Deck (audio, vídeo, ventanas, juegos, redes sociales, oficina). Se puede ampliar después con lo que el usuario eche en falta.
- **Icono de programa en Windows 10:** `IShellItemImageFactory` da 256 px si el `.exe` los trae; muchos programas antiguos solo tienen 32 o 48. En ese caso, avisar.

## Al terminar

- [x] `npm run comprobar` sin errores. `npm run prueba:real` no se lanzó (pulsa teclas reales); CA-24 se prueba con el notepad.exe real en `iconos.test.ts`.
- [x] Especificación §6 «Imágenes» al día y §16 con las versiones fijadas.
- [x] Commit en `main` con la identidad del usuario y el coautor de Claude.
- [ ] Probar en la tablet: buscar un icono, poner el logo de Spotify con su color y, desde el PC, el icono de un programa.
