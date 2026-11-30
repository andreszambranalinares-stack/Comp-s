# 14. Widgets: datos en vivo en las teclas

Estado: hecha (0.8.4), por el orquestador: los programadores DeepSeek no arrancaron (límite gratuito de OpenCode agotado). Sale de la [hoja de ruta](../hoja-de-ruta.md#14-widgets-datos-en-vivo-en-las-teclas). Añade un campo a las teclas (`widget`) y dos mensajes al protocolo.

Para encargarla: cada programador recibe una parte (W1, W2 o W3). La ficha está pensada para hacerse sin preguntar.

## Objetivo

Una tecla puede mostrar datos del PC que se actualizan solos: hora, uso de CPU, memoria, gráfica (uso y temperatura) y lo que suena o se ve (Spotify, Netflix o YouTube en el navegador…), con portada, título y artista. La tecla sigue pudiendo tener su macro: por ejemplo, el widget de música pausa al tocarlo.

## Contexto

- Compás: una tablet Android (Brave) controla un PC con Windows 10 por la WiFi. Servidor Node 24 en TypeScript **sin compilar** (Node lo ejecuta tal cual: nada de `enum`, `namespace` ni parámetros de constructor con `private`). Panel en HTML, CSS y JS sin compilar.
- Lee entero [CLAUDE.md](../../CLAUDE.md): reglas que no se rompen, idioma (todo en español) y comandos.
- El contrato común está en [`servidor/src/sensores-tipos.ts`](../../servidor/src/sensores-tipos.ts). **Nadie lo cambia**; si crees que hace falta, dilo en tu resumen final.
- PC del usuario: Intel i5-10500, NVIDIA GeForce RTX 3060 Ti (`nvidia-smi` en el PATH), Windows 10 22H2, PowerShell 5.1.
- Comprobado en este PC: `nvidia-smi --query-gpu=name,utilization.gpu,temperature.gpu,memory.used,memory.total --format=csv,noheader,nounits` devuelve `NVIDIA GeForce RTX 3060 Ti, 0, 43, 1086, 8192`. La temperatura de la CPU **no** se puede leer sin administrador (WMI da «acceso denegado»): queda fuera.
- La música sale de los controles multimedia de Windows (`Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager`), los mismos que el volumen de la barra de tareas. Desde PowerShell 5.1 funciona así (probado):

  ```powershell
  Add-Type -AssemblyName System.Runtime.WindowsRuntime
  $asTask = ([System.WindowsRuntimeSystemExtensions].GetMethods() | ? { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' })[0]
  function Esperar($op, [Type]$t) { $task = $asTask.MakeGenericMethod($t).Invoke($null, @($op)); $task.Wait(-1) | Out-Null; $task.Result }
  [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager,Windows.Media.Control,ContentType=WindowsRuntime] | Out-Null
  $m = Esperar ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager]::RequestAsync()) ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager])
  $s = $m.GetCurrentSession()   # $null si no suena nada
  $p = Esperar ($s.TryGetMediaPropertiesAsync()) ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionMediaProperties])
  # $p.Title, $p.Artist, $p.Thumbnail (IRandomAccessStreamReference), $s.SourceAppUserModelId, $s.GetPlaybackInfo().PlaybackStatus
  ```

## Diseño

### Datos de la tecla

Campo opcional nuevo en la tecla: `widget: { tipo: TipoWidget } | null`. Solo en teclas de tipo `macro`. Si existe, la tecla pinta el widget en lugar del icono, y el nombre (si lo hay) queda como rótulo pequeño. Las macros de la tecla funcionan igual que siempre.

### Protocolo (WebSocket ya existente, ya autenticado)

Tablet → PC, nuevo en `MensajeTablet` (`servidor/src/protocolo.ts`):

```json
{ "type": "widgets", "tipos": ["cpu", "musica"] }
```

- `tipos`: los `TipoSensor` que la tablet tiene **visibles ahora mismo** (sin repetidos, 0 a 4). Validado con Zod: `z.array(z.enum(TIPOS_SENSOR)).max(4)`. Lista vacía = no mira nada.
- La tablet lo manda al recibir el `snapshot`, cada vez que cambia el conjunto visible (otra página, otra lista, editar, carpeta), con `[]` al ocultarse la pestaña y de nuevo al volver.

PC → tablet, nuevo en `MensajePC`:

```json
{ "type": "sensores", "datos": { "cpu": { "uso": 37 }, "musica": { "app": "Spotify", "titulo": "…", "artista": "…", "estado": "sonando" } } }
```

- `datos` es un `Lecturas` con **solo** los tipos que pidió ese socket.
- Se envía nada más suscribirse (sin esperar al siguiente ciclo) y después cada `INTERVALO_SENSORES_MS`.

### Reparto en el servidor

- Suscripción **por socket**, no por dispositivo: una tablet puede tener dos pestañas.
- Un solo temporizador para todos. Arranca con la primera suscripción no vacía; se para, y llama a `fuente.parar()`, cuando ninguna queda. Al cerrar un socket se borra su suscripción.
- En cada ciclo se llama una vez a `fuente.leer(unión de tipos)` y se reparte a cada socket lo suyo. Si una lectura sigue en curso al llegar el siguiente ciclo, se salta ese ciclo (nunca dos lecturas a la vez).
- `OpcionesApp.sensores?: FuenteSensores`. Si falta, los widgets del PC responden con `null` en cada tipo pedido (no rompe nada). `principal.ts` pasa la real, compartida por las dos apps (tablet y PC), como el motor.
- Nada de esto se registra en el log: los títulos de lo que ves son privados (como CA-14).

### Lectura en el PC (`SensoresWindows`)

- **CPU**: con `os.cpus()`, diferencia de tiempos entre dos lecturas (la primera vez, 0). Entero 0-100.
- **RAM**: `os.totalmem()` y `os.freemem()`.
- **GPU**: un `nvidia-smi` vivo con la consulta de arriba y `-lms 2000` (repite solo; más barato que lanzarlo cada ciclo), `windowsHide` y sin shell. Si muere o no existe, se reintenta cada 60 s como mucho.
- **Música**: **un proceso PowerShell vivo** (`servidor/ayudante/musica.ps1`), no uno por ciclo: lanzar PowerShell cada 2 s gasta demasiada CPU. El script consulta cada 1 s y **escribe una línea JSON en stdout solo cuando algo cambia** (título, artista, app, estado). La portada va en esa línea solo cuando cambia el título; se reduce para que quepa en 60 KB (si no cabe, `null`). Nodo lee las líneas con `readline` y guarda la última; `leer()` la devuelve al momento. Si el proceso muere, se relanza en el siguiente `leer()` con espera mínima de 10 s. `parar()` lo mata.
- El script no recibe argumentos ni texto de nadie (regla de CLAUDE.md). Se lanza con la misma ruta de `powershell.exe` y las mismas opciones que `servidor/src/apps.ts` (`-NoProfile -NonInteractive -ExecutionPolicy Bypass -File`), con `spawn` y `windowsHide: true`.
- Nombre de la app: de `SourceAppUserModelId` a algo legible (`Spotify.exe` o `SpotifyAB.SpotifyMusic_…!Spotify` → «Spotify»; `brave.exe`/`Brave` → «Brave»; `chrome` → «Chrome»; `msedge` → «Edge»; `opera` → «Opera»; si no, la parte antes de `!` o `.exe`).

### Panel

- **Editor de tecla** (`editorHTML`): bloque nuevo «Datos en vivo», solo con tipo Macro. Segmentos: Ninguno, Hora, CPU, Memoria, Gráfica, Música. Al elegir Música en una tecla sin pasos en «Al tocar», se le añade el paso Multimedia «Reproducir o pausar», con un aviso corto que lo diga. La vista previa enseña datos de ejemplo.
- **Pintado** (`cara`): según `k.widget.tipo`:

  | Tipo | Grande | Pequeño |
  | --- | --- | --- |
  | Hora | `18:42` | `lun 30 nov` |
  | CPU | `37 %` y una barra | `CPU` |
  | Memoria | `52 %` y una barra | `8,2 de 16 GB` |
  | Gráfica | `43 °C` | `GPU 12 %` |
  | Música | Portada de fondo (como una imagen de tecla, con banda) | Título (2 líneas) y artista o app |

  Sin dato todavía: `—`. Gráfica `null`: «Sin gráfica NVIDIA». Música `null`: «Nada sonando». Pausa: icono de pausa pequeño.
- **Actualizar sin repintar todo**: al llegar `sensores`, se guarda en un estado del panel y se reescribe solo el interior de las teclas widget visibles (`[data-widget]`). Nada de llamar a `render()` cada 2 s: rompería el arrastre y las animaciones. La hora se refresca con un temporizador local alineado al minuto.
- Los números con formato español: coma decimal y espacio antes de `%` y `°C`.
- Accesible: `aria-label` de la tecla con el dato («CPU, 37 %»), sin anunciar cada cambio.

## Reparto entre programadores

Cada uno toca **solo** sus archivos. Trabajan a la vez en el mismo repositorio.

| Parte | Archivos que puede tocar |
| --- | --- |
| W1 Lectura | `servidor/src/sensores.ts` (nuevo), `servidor/ayudante/musica.ps1` (nuevo) |
| W2 Protocolo y reparto | `servidor/src/protocolo.ts`, `servidor/src/perfil.ts`, `servidor/src/app.ts`, `servidor/src/principal.ts`, `servidor/src/widgets.ts` (nuevo, el reparto) |
| Pruebas (las de W1 y W2 juntas) | `servidor/test/widgets.test.ts` (nuevo, con la fuente falsa dentro) |
| W3 Panel | `servidor/web/panel.js`, `servidor/web/panel.css`, `docs/especificacion.md` |

W1 exporta `class SensoresWindows implements FuenteSensores` con `constructor()` sin argumentos, y además, para poder probarlas sin Windows, estas funciones puras: `parsearNvidiaSmi(texto: string): LecturaGpu`, `usoCpu(antes: os.CpuInfo[], despues: os.CpuInfo[]): number`, `nombreApp(aumid: string): string` y `parsearLineaMusica(linea: string): LecturaMusica | undefined` (`undefined` si la línea no es válida).

W2 importa `SensoresWindows` de `./sensores.ts` en `principal.ts` aunque W1 aún no haya terminado: el orquestador junta las partes.

## Fuera del alcance

- Temperatura de la CPU (necesita administrador o un programa aparte).
- Controlar la reproducción desde el widget más allá de la macro de la tecla.
- Widgets de dos teclas de ancho, gráficas históricas y galería de plantillas (ficha 11).
- Tocar `maqueta/`, `dist/` o `datos-dev/`.

## Criterios de aceptación

| Código | Se cumple cuando | Cómo se comprueba |
| --- | --- | --- |
| CA-51 | Una tecla con `widget` se guarda y se lee; un `tipo` desconocido se rechaza | Prueba automática (W2) |
| CA-52 | Tras `{type:'widgets', tipos:['cpu']}` llega `sensores` con `cpu` y sin otras claves, antes de 500 ms | Prueba automática con fuente falsa (W2) |
| CA-53 | Con dos sockets suscritos a tipos distintos, `leer` se llama una vez por ciclo con la unión, y cada socket recibe solo lo suyo | Prueba automática (W2) |
| CA-54 | Al cerrar el último socket suscrito o mandar `[]`, se para el temporizador y se llama a `parar()` | Prueba automática (W2) |
| CA-55 | `parsearNvidiaSmi`, `usoCpu`, `nombreApp` y `parsearLineaMusica` dan lo esperado, también con entradas rotas | Prueba automática (W1) |
| CA-56 | Con Spotify sonando, el widget enseña portada, título y artista, y cambia al pasar de canción en menos de 3 s | El usuario, en la tablet |
| CA-57 | Con los widgets visibles, Compás no pasa del 1 % de CPU en el administrador de tareas | El usuario, en el PC |
| CA-58 | Con un widget en pantalla, arrastrar teclas y pasar de página sigue igual de fluido | Chromium a tamaño de tablet (orquestador) |

## Riesgos y preguntas

- Netflix y otras webs deciden qué publican: puede llegar el título sin artista ni portada. Se ve el título y el nombre del navegador.
- Si el PowerShell de música queda colgado, el widget no debe congelar nada: `leer()` siempre devuelve al momento con la última línea conocida.
- La portada viaja por el socket: limitarla a 60 KB y mandarla solo al cambiar de canción.

## Al terminar

- [x] `npm run comprobar` sin errores.
- [x] Especificación al día: campo `widget` en §6 Teclas y los dos mensajes nuevos en el protocolo.
- [x] Commit en `main` con la identidad del usuario y el coautor de Claude.
- [ ] Qué tiene que probar el usuario: poner Spotify y Netflix con widgets de música, y mirar CPU y gráfica mientras juega o compila.
