# Compás: guía para agentes

Panel táctil de macros: una tablet Android (Brave) controla un PC con Windows 10 por la WiFi de casa. La fuente de verdad es [docs/especificacion.md](docs/especificacion.md). Si el código y la especificación no coinciden, se corrige uno de los dos en el mismo cambio.

## Cómo se trabaja aquí

- Todo va a `main`. Los commits usan la identidad git del usuario y terminan con el coautor de Claude. No se crean ramas `claude/...`.
- Idioma: español en interfaz, código, comentarios, commits y documentación. Los nombres de mensajes del protocolo (`hello`, `snapshot`, `press`) siguen en inglés porque así están en la especificación.
- Cada tarea parte de una ficha en [docs/tareas](docs/tareas/). Usa la [plantilla](docs/tareas/plantilla.md).
- Las decisiones que cambian la especificación se anotan en [docs/decisiones](docs/decisiones/).
- Antes de dar algo por terminado: `npm run comprobar` (tipos, pruebas y documentación).

## Estructura

```text
servidor/src/        Servidor Node (TypeScript sin compilar: Node lo ejecuta directamente)
servidor/web/        Panel (panel.*), emparejar (index.html) y ventana del PC (pc.*). HTML, CSS y JS sin compilar
servidor/test/       Pruebas con node:test
maqueta/             Maqueta de la fase 0 (HTML autónomo)
recursos/            Logo
docs/                Especificación, tareas y decisiones
```

## Comandos

| Comando | Para qué |
| --- | --- |
| `npm run preparar` | Descarga AutoHotkey v2 portátil en `herramientas/` (una vez) |
| `npm run inicio` | Arranca Compás. Ventana del PC en `http://localhost:8444` |
| `npm run paquete` | Crea `dist/Compás/` y el `.zip` instalable (Node y AutoHotkey incluidos). Con `-- --publico`, el de Releases: sin la ruta a `datos-dev` |
| `npm run prueba:larga -- <min>` | Prueba de aguante (CA-08). 480 minutos son las 8 horas de la especificación |
| `npm run prueba` | Pruebas, incluidas las de navegador con Playwright (`npx playwright install chromium` la primera vez) |
| `npm run tipos` | Comprobación de tipos |
| `npm run doc` | Revisa los Markdown con markdownlint |
| `npm run comprobar` | Las tres cosas anteriores |
| `npm run capturas` | Regenera las capturas y el GIF del README con un perfil de ejemplo (necesita ffmpeg) |
| `node maqueta/empaquetar.mjs` | Regenera `maqueta/index.html` tras tocar `compas.html` |

`COMPAS_DATOS=<carpeta>` cambia la carpeta de datos (por defecto `%LOCALAPPDATA%\Compás`).

## Agentes

En [.claude/agents](.claude/agents/) hay cuatro agentes del proyecto:

| Agente | Para qué |
| --- | --- |
| `mejoras` | Analiza ideas y propuestas contra la especificación y el código: a favor, en contra, esfuerzo y veredicto. Puede redactar fichas. No toca código |
| `implementador` | Implementa una ficha de `docs/tareas/` por pasos pequeños, con pruebas y la especificación al día |
| `bugs` | Encuentra la causa raíz de un fallo, lo corrige con el cambio mínimo, añade la prueba y pasa `npm run comprobar` |
| `probador` | Verifica un cambio en un Chromium real a tamaño de tablet antes de darlo por bueno o pedir al usuario que pruebe |

Flujo habitual: `mejoras` (ficha) → `implementador` → `probador`; o `bugs` → `probador`.

## Reglas que no se rompen

- Sin emparejar no se lee ni se ejecuta nada (CA-04). Toda ruta nueva que dé datos o actúe usa `soloTablet` o `soloPC`.
- La ventana del PC solo escucha en `127.0.0.1`. La tablet nunca llega a rutas `/api/pc/*`. El panel también se sirve ahí (`/panel.html`) con permiso para programas y scripts (`servidor.pc` en el cliente, `esPC` en el servidor).
- Las peticiones que cambian algo exigen `Origin` igual al `Host` y la cabecera `X-Compas: 1`.
- Todo lo que entra por red se valida con Zod (`protocolo.ts` y `perfil.ts`).
- El panel nació de la maqueta: los cambios de interfaz se hacen en `servidor/web/panel.*`, no en `maqueta/`.
- Nunca se construye código (AutoHotkey, PowerShell) juntando texto del usuario. Al ayudante solo le llegan órdenes de su lista cerrada, con los argumentos en hexadecimal.
- Las pruebas usan `AyudanteFalso`: no pulsan teclas en el escritorio. Al ayudante real solo se le mandan órdenes inofensivas.
- El instalador no se prueba desde aquí con rutas reales: la app de Claude redirige AppData. Usa `instalar.ps1 -Raiz <carpeta> -SinAccesos -Si`.
- `npm run prueba:real` sí pulsa teclas de verdad. No se lanza mientras el usuario está usando el PC: una ventana suya (p. ej., Visual Studio) puede quitar el foco y recibir las teclas.
- No se registran tokens, códigos ni texto de macros (CA-14).
- Nada de recursos de terceros en tiempo de ejecución: fuentes e iconos van incluidos.

## Estilo

- Tokens de color y medidas de la especificación, §4. Teclas de 96 px como mínimo y objetivos táctiles de 48 px.
- Mensajes de error con causa y solución, en frases cortas.
- Pruebas con nombres que describen el comportamiento, en español.
