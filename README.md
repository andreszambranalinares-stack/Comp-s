<!-- markdownlint-disable MD041 -->
<div align="center">

<img src="recursos/logo.svg" alt="Logo de Compás" width="96">

# Compás

**Convierte una tablet Android en un panel de macros para un PC con Windows.**
Cada tecla de la tablet ejecuta en el PC lo que se le haya configurado: un atajo, abrir un programa, silenciar el micrófono en Discord o cambiar de canción. Todo por la red local, sin cuentas ni nube.

[![Versión](https://img.shields.io/badge/versión-0.8.7-1D4ED8)](CHANGELOG.md)
[![Licencia MIT](https://img.shields.io/badge/licencia-MIT-262626)](LICENSE)
[![Windows 10 y 11](https://img.shields.io/badge/PC-Windows%2010%20%7C%2011-0078D4)](#instalar)
[![Node 22.13+](https://img.shields.io/badge/Node-22.13%2B-5FA04E?logo=nodedotjs&logoColor=white)](https://nodejs.org)
[![Pruebas](https://img.shields.io/badge/pruebas-86%20pasan-15803D)](#pruebas)

<img src="docs/capturas/demo.gif" alt="Demostración: se tocan teclas, se abre una carpeta, se desliza entre páginas y se cambia de lista" width="800">

</div>

## Índice

- [Qué es](#qué-es)
- [Capturas](#capturas)
- [Funcionalidades](#funcionalidades)
- [Cómo funciona](#cómo-funciona)
- [Instalar](#instalar)
- [Desarrollo](#desarrollo)
- [Versiones](#versiones)
- [Hoja de ruta](#hoja-de-ruta)
- [Licencia y créditos](#licencia-y-créditos)

## Qué es

Compás es una alternativa de código abierto a un Stream Deck: convierte una tablet Android en un panel de teclas grandes para controlar el PC sin buscar atajos en el teclado. Se desarrolla y prueba con una TCL Tab 11.

- **Sin hardware extra**: usa cualquier tablet Android y el navegador (Brave o Chrome).
- **Privado**: la tablet habla solo con el PC, dentro de la red local. No hay servidores externos, cuentas ni telemetría.
- **Seguro por diseño**: conexión cifrada con un certificado propio, emparejamiento con código y nada se ejecuta sin estar emparejado.
- **Hecho para el dedo**: teclas de 96 px como mínimo, carrusel que sigue al dedo y vibración al tocar.

## Capturas

<table>
  <tr>
    <td width="50%"><img src="docs/capturas/panel.png" alt="Panel con la lista Streaming: OBS, Directo, Grabar, Escenas, Twitch, Silenciar, Ensordecer, Discord, Captura, Clip, Spotify y control de música y volumen"><br><sub><b>Panel.</b> Cada lista tiene sus páginas de teclas.</sub></td>
    <td width="50%"><img src="docs/capturas/edicion.png" alt="Modo edición con marco azul y menú en cada tecla"><br><sub><b>Modo edición.</b> Arrastrar, copiar, deshacer y rehacer.</sub></td>
  </tr>
  <tr>
    <td><img src="docs/capturas/editor-tecla.png" alt="Editor de una tecla interruptor con dos estados y un paso de atajo F13"><br><sub><b>Editor de tecla.</b> Interruptor de dos estados para silenciarte en Discord.</sub></td>
    <td><img src="docs/capturas/editor-logos.png" alt="Selector de logos de marcas con buscador"><br><sub><b>Iconos y logos.</b> Más de 5.800, con buscador en español.</sub></td>
  </tr>
  <tr>
    <td><img src="docs/capturas/lista-trabajo.png" alt="Lista Trabajo con copiar, pegar, deshacer, escritorio, bloquear PC, firma, correo, GitHub, terminal, explorador, Spotify, Docs en privado y apagar PC"><br><sub><b>Varias listas.</b> Una para streaming, otra para trabajar…</sub></td>
    <td><img src="docs/capturas/carpeta.png" alt="Carpeta Escenas abierta con la tecla Volver"><br><sub><b>Carpetas.</b> Hasta 3 niveles, con tecla Volver fija.</sub></td>
  </tr>
  <tr>
    <td><img src="docs/capturas/editor-apps.png" alt="Paso Abrir app con una rejilla de apps del menú Inicio: Spotify, Discord, Steam, Claude, Chrome y otras, con sus iconos"><br><sub><b>Abrir app.</b> Cualquier app del menú Inicio, también de la Store, con su icono.</sub></td>
    <td><img src="docs/capturas/editor-windows.png" alt="Paso Windows con la acción Apagar, la nota de la cuenta atrás de 10 s y la confirmación Mantener 1 s"><br><sub><b>Acciones de Windows.</b> Bloquear, suspender o apagar, con confirmación y cuenta atrás.</sub></td>
  </tr>
  <tr>
    <td><img src="docs/capturas/ventana-pc.png" alt="Ventana de Compás en el PC con el código de emparejamiento, tablets emparejadas, copias de seguridad y la casilla Toda edición solo desde el PC"><br><sub><b>Ventana del PC.</b> Emparejar, revocar tablets, copias de seguridad y «Toda edición solo desde el PC».</sub></td>
    <td><img src="docs/capturas/ajustes.png" alt="Ajustes del panel"><br><sub><b>Ajustes.</b> Pantalla completa, pantalla encendida, vibración y PIN de edición.</sub></td>
  </tr>
  <tr>
    <td><img src="docs/capturas/galeria.png" alt="Diálogo Página desde plantilla con los grupos Apps, Multimedia, Discord, Windows, Navegador y Productividad"><br><sub><b>Galería de plantillas.</b> Una página entera de teclas listas en 4 toques.</sub></td>
    <td><img src="docs/capturas/editor-atajo-app.png" alt="Paso Atajo en una app con opera.exe elegido, Ctrl más T y la opción de abrir la app si no está abierta"><br><sub><b>Atajo en una app.</b> Ctrl+T a Opera GX aunque esté detrás, y vuelve a donde estabas.</sub></td>
  </tr>
</table>

<details>
<summary>Panel en vertical</summary>
<br>
<img src="docs/capturas/panel-vertical.png" alt="Panel en vertical con la rejilla girada" width="400">
</details>

Las capturas salen de un perfil de ejemplo y se regeneran con `npm run capturas`.

## Funcionalidades

### En la tablet

- **Listas, páginas y carpetas**: rejilla de 3 × 2 a 8 × 4, deslizar entre páginas y carpetas de hasta 3 niveles.
- **Cuatro tipos de tecla**: macro, interruptor de dos estados, carpeta e ir a otra lista.
- **16 tipos de paso**: atajo, atajo en una app (la pone delante, pulsa y vuelve), mantener o soltar tecla, escribir texto, ratón, multimedia, volumen y micrófono, abrir app, abrir web, esperar un tiempo o una ventana, enfocar o cerrar ventana, repetir, acciones de Windows, abrir programa y ejecutar script.
- **Abrir apps**: cualquier app del menú Inicio, también las de la Microsoft Store (Spotify, Claude…), elegida de una rejilla con iconos y buscador. La tecla toma su nombre y su icono.
- **Cada web en su navegador**: el predeterminado u otro instalado (Brave, Chrome, Opera GX…), en ventana nueva o en privado.
- **Acciones de Windows**: bloquear, apagar la pantalla, suspender, reiniciar y apagar. Las delicadas piden confirmación, y reiniciar y apagar esperan 10 s con **Parar** a mano. Win+L funciona como «Bloquear el PC».
- **Nada silencioso**: si la ventana de delante está abierta como administrador y Windows tira las teclas, la tecla avisa en vez de decir «ok».
- **Pulsación larga** con su propia macro y **confirmación** (mantener 1 s o preguntar) para teclas delicadas como «Apagar PC».
- **Cola de hasta 5 macros** y botón **Parar**, que suelta las teclas que se hayan quedado pulsadas.
- **Aspecto**: color con contraste automático, más de 2.300 iconos de Lucide, más de 3.400 logos de marcas e imágenes propias con recorte. Los GIF se animan si lo activas (hasta 6 por página).
- **Edición cómoda**: arrastrar teclas entre páginas y listas, copiar y pegar, deshacer y rehacer (50 cambios) y «Pintar todas las teclas» de un color.
- **Datos en vivo**: teclas que enseñan la hora, el uso de la CPU y la memoria, la temperatura y el uso de la gráfica NVIDIA, o lo que suena o se ve en el PC con su portada.
- **Ajustes ordenados** en Pantalla, Aspecto, Al tocar, Edición, Conexión y Acerca de, con la opción de dejar las teclas solo con su icono.
- **Galería de plantillas**: teclas listas para retocar (apps, multimedia, Windows, navegador, productividad y Discord), una a una o una página entera en 4 toques.
- **Discord**: plantillas para silenciarte y ensordecerte con F13 y F14, que funcionan con Discord en segundo plano.

### En el PC

- **Icono en la bandeja** y arranque con Windows. Si Compás se cae, se vuelve a abrir.
- **Editor en el PC**: el mismo panel, con permiso para abrir programas y ejecutar scripts. El icono del `.exe` se puede usar en la tecla.
- **Importar y exportar** listas en `.zip`. Lo importado no se ejecuta hasta aprobarlo en el PC.
- **Copias de seguridad** diarias (se guardan 7) y restauración con un clic.
- **Instalador sin administrador**, con Node y AutoHotkey incluidos. Si una actualización no arranca, vuelve a la versión anterior.

## Cómo funciona

```mermaid
flowchart LR
    T["Tablet<br/>Brave · panel web"] -- "HTTPS + WebSocket<br/>WiFi de casa" --> S["Servidor Compás<br/>Node · Fastify"]
    P["Ventana del PC<br/>solo 127.0.0.1"] --> S
    S --> D[("SQLite<br/>perfil e imágenes")]
    S -- "órdenes cerradas" --> A["Ayudante<br/>AutoHotkey v2"]
    A --> W["Windows<br/>teclas, ratón, volumen, programas"]
```

1. **Servidor**: Node 22 y TypeScript sin compilar (Node lo ejecuta directamente), con Fastify. Sirve el panel por HTTPS en la red local y la ventana del PC solo en `127.0.0.1`.
2. **Panel**: HTML, CSS y JavaScript sin frameworks ni compilación. Recibe los cambios en tiempo real por WebSocket y funciona como app instalada en la pantalla de inicio.
3. **Motor de macros**: el servidor ejecuta los pasos uno a uno y le manda a un ayudante de AutoHotkey v2 órdenes de una lista cerrada, con los argumentos en hexadecimal. Nunca se construye código juntando texto del usuario.
4. **Datos**: un perfil en SQLite con número de revisión, para detectar conflictos si se edita desde dos sitios a la vez. Las imágenes se convierten a WebP de 512 px con sharp.

### Seguridad

- **Certificado propio**: Compás crea su propia autoridad local y la tablet confía en ella una sola vez. Así la conexión va cifrada sin depender de Internet.
- **Emparejamiento**: un código de 6 cifras que caduca en 2 minutos y admite 5 intentos. Cada tablet recibe un token en una cookie `HttpOnly`, que el PC guarda solo como hash y puede revocar al momento.
- **Programas y scripts solo desde el PC**: la tablet puede usarlos, pero no crearlos ni cambiarlos.
- **Toda edición solo desde el PC**: un ajuste de la ventana del PC deja la tablet solo para usar teclas, útil si la compartes.
- **Validación con Zod** de todo lo que entra por la red, y cabeceras `Origin` y `X-Compas` en cada petición que cambia algo.
- **Registro sin datos sensibles**: no se guardan tokens, códigos ni el texto de las macros.

Las decisiones de diseño están explicadas en [docs/decisiones](docs/decisiones/) y la especificación completa, en [docs/especificacion.md](docs/especificacion.md).

## Instalar

Descarga `Compas-x.y.z-windows-x64.zip` de la [última versión](https://github.com/andreszambranalinares-stack/Compas/releases/latest), descomprímelo y haz doble clic en `Instalar Compás.cmd`. No necesita permisos de administrador.

Para conectar la tablet:

1. En el PC, abre Compás desde la bandeja. La ventana muestra la dirección para la tablet y el certificado.
2. En la tablet, instala el certificado: Ajustes › Seguridad › Más ajustes de seguridad › Instalar desde el almacenamiento › Certificado de CA.
3. Abre en Brave la dirección que muestra el PC, por ejemplo `https://192.168.1.131:8443`.
4. En el PC, toca **Mostrar código** y escríbelo en la tablet.
5. En Brave: menú › **Añadir a la pantalla de inicio**.

La primera vez, Windows pregunta si Node puede usar la red: permite solo **Redes privadas**.

## Desarrollo

Requiere Node 22.13 o posterior.

```sh
npm install
npm run preparar   # descarga AutoHotkey v2 portátil, comprobado con su SHA-256
npm run inicio     # arranca Compás con los datos en datos-dev/
```

| Comando | Para qué |
| --- | --- |
| `npm run inicio` | Arranca Compás. Ventana del PC en `http://localhost:8444` |
| `npm run comprobar` | Tipos, pruebas y revisión de la documentación |
| `npm run paquete` | Crea el instalable en `dist/` (`-- --publico` para el de Releases) |
| `npm run capturas` | Regenera las capturas y el GIF del README (necesita ffmpeg) |

### Pruebas

86 pruebas automáticas con `node:test`, incluidas pruebas de navegador con Playwright que recorren el panel en Chromium a tamaño de tablet. Cada criterio de aceptación de la especificación (CA-01, CA-02…) tiene su prueba. Además:

- `npm run prueba:real` pulsa teclas de verdad en un Bloc de notas y comprueba el resultado.
- `npm run prueba:larga -- 480` deja Compás 8 horas pulsando teclas para detectar fugas de memoria.

### Estructura

```text
servidor/src/        Servidor: rutas, emparejamiento, motor, datos y certificados
servidor/web/        Panel de la tablet y ventana del PC
servidor/test/       Pruebas
servidor/scripts/    Instalable, AutoHotkey, icono y capturas
servidor/instalador/ Instalador, bandeja y ayudante de AutoHotkey
maqueta/             Maqueta de la fase 0 (ver docs/maqueta.md)
docs/                Especificación, tareas, decisiones y hoja de ruta
recursos/            Logo
```

El proyecto se trabaja por fichas: cada tarea tiene la suya en [docs/tareas](docs/tareas/), con sus criterios de aceptación. Las instrucciones para agentes de IA están en [CLAUDE.md](CLAUDE.md).

## Versiones

| Versión | Qué trajo |
| --- | --- |
| [0.8.7](https://github.com/andreszambranalinares-stack/Compas/releases/tag/v0.8.7) | El panel de la tablet ya no se amplía con dos dedos |
| [0.8.6](https://github.com/andreszambranalinares-stack/Compas/releases/tag/v0.8.6) | Galería de plantillas y paso «Atajo en una app» |
| [0.8.5](https://github.com/andreszambranalinares-stack/Compas/releases/tag/v0.8.5) | «Toda edición solo desde el PC» y GIF animados |
| [0.8.4](https://github.com/andreszambranalinares-stack/Compas/releases/tag/v0.8.4) | Datos en vivo en las teclas: hora, CPU, memoria, gráfica y lo que suena en el PC |
| [0.8.3](https://github.com/andreszambranalinares-stack/Compas/releases/tag/v0.8.3) | Ajustes ordenados por secciones, teclas solo con icono y estado de la conexión |
| [0.8.2](https://github.com/andreszambranalinares-stack/Compas/releases/tag/v0.8.2) | Versión de Compás al pie de Ajustes |
| [0.8.1](https://github.com/andreszambranalinares-stack/Compas/releases/tag/v0.8.1) | Ventana del PC en dos columnas y aprobar pendientes por lista o en lote |
| [0.8.0](https://github.com/andreszambranalinares-stack/Compas/releases/tag/v0.8.0) | Abrir apps del menú Inicio, elegir navegador y acciones de Windows |
| [0.7.1](https://github.com/andreszambranalinares-stack/Compas/releases/tag/v0.7.1) | Pintar todas las teclas de una lista de un color |
| [0.7.0](https://github.com/andreszambranalinares-stack/Compas/releases/tag/v0.7.0) | Discord con F13 a F24 y latido de conexión |
| [0.6.0](https://github.com/andreszambranalinares-stack/Compas/releases/tag/v0.6.0) | Iconos de Lucide, logos de marcas y carrusel que sigue al dedo |
| [0.5.0](https://github.com/andreszambranalinares-stack/Compas/releases/tag/v0.5.0) | Editor en el PC con programas y scripts |
| [0.4.0](https://github.com/andreszambranalinares-stack/Compas/releases/tag/v0.4.0) | Instalador, bandeja, importar y exportar y copias de seguridad |
| [0.3.0](https://github.com/andreszambranalinares-stack/Compas/releases/tag/v0.3.0) | Motor de macros con AutoHotkey |
| [0.2.0](https://github.com/andreszambranalinares-stack/Compas/releases/tag/v0.2.0) | Panel real con listas, carpetas y editor |
| [0.1.0](https://github.com/andreszambranalinares-stack/Compas/releases/tag/v0.1.0) | Servidor, certificado y emparejamiento |

El detalle de cada versión está en el [historial de versiones](CHANGELOG.md).

## Hoja de ruta

En curso, la tanda de **widgets** (fichas 16 a 21, versiones 0.8.8 a 0.8.13):

- [ ] **Teclas de varios tamaños**: 1×1, 2×1, 1×2 y 2×2 ([ficha 16](docs/tareas/16-teclas-de-varios-tamanos.md))
- [ ] **Mando multimedia** con portada, progreso y botones ([ficha 17](docs/tareas/17-mando-multimedia.md))
- [ ] **Volumen y micrófono** con deslizador ([ficha 18](docs/tareas/18-volumen-y-micro.md))
- [ ] **Modelos de widget**: número, barra, gráfica o reloj de agujas ([ficha 19](docs/tareas/19-modelos-de-widget.md))
- [ ] **El tiempo**: temperatura y estado del cielo ([ficha 20](docs/tareas/20-el-tiempo.md))
- [ ] **Plantillas de widgets** y temporizador ([ficha 21](docs/tareas/21-plantillas-de-widgets.md))

La hoja de ruta 08 a 15 está terminada desde la 0.8.6. Lo hecho:

- [x] **Discord**: silenciar y ensordecer con F13 a F24, aunque Discord esté detrás ([ficha 10](docs/tareas/10-discord-f13.md))
- [x] **README de portafolio** con capturas que se regeneran solas (mejora 13)
- [x] **Abrir apps** de la Microsoft Store (Spotify, Claude…) y elegir navegador para cada web ([ficha 08](docs/tareas/08-abrir-apps.md))
- [x] **Acciones de Windows**: bloquear, suspender o apagar, y avisar cuando Windows ignora una tecla ([ficha 09](docs/tareas/09-acciones-de-windows.md))
- [x] **Datos en vivo** en las teclas: hora, CPU, gráfica y canción ([ficha 14](docs/tareas/14-widgets.md))
- [x] **Ajustes más completos** ([ficha 15](docs/tareas/15-ajustes.md))
- [x] **Deuda**: «Toda edición solo desde el PC» y GIF animados ([ficha 12](docs/tareas/12-deuda.md))
- [x] **Galería de plantillas** y **atajo en una app** ([ficha 11](docs/tareas/11-galeria-y-atajo-en-app.md))

Ideas para más adelante, aún sin ficha:

- [ ] Volumen por app
- [ ] Cambiar de lista según la app que tengas delante
- [ ] Cambiar la salida de sonido entre altavoces y auriculares

La lista completa y el porqué de cada mejora están en la [hoja de ruta](docs/hoja-de-ruta.md).

## Licencia y créditos

Compás se publica con [licencia MIT](LICENSE).

Usa estos proyectos, cada uno con su licencia:

- [AutoHotkey v2](https://www.autohotkey.com) (GPL-2.0), que se incluye sin cambios en el instalable junto a su licencia
- [Node.js](https://nodejs.org) (MIT), [Fastify](https://fastify.dev) (MIT), [Zod](https://zod.dev) (MIT), [sharp](https://sharp.pixelplumbing.com) (Apache-2.0) y [node-forge](https://github.com/digitalbazaar/forge) (BSD-3-Clause o GPL-2.0)
- [Lucide](https://lucide.dev) (ISC) y [Simple Icons](https://simpleicons.org) (CC0). Los logos son marcas de sus dueños
- Fuentes [Atkinson Hyperlegible](https://www.brailleinstitute.org/freefont/) y [Barlow Semi Condensed](https://github.com/jpt/barlow) (OFL-1.1)
