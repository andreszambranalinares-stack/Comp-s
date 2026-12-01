# Compás

Panel táctil de macros para controlar un PC con Windows desde una tablet TCL Tab 11.

La tablet muestra teclas. Al tocar una, el PC ejecuta la secuencia de acciones que le hayas dado. Todo ocurre dentro de la WiFi de casa, sin cuentas ni nube.

## Índice

1. [Cómo leer este documento](#1-cómo-leer-este-documento)
2. [Principios](#2-principios)
3. [Recorridos de uso](#3-recorridos-de-uso)
4. [Diseño visual](#4-diseño-visual)
5. [Pantallas](#5-pantallas)
6. [Listas, páginas, carpetas y teclas](#6-listas-páginas-carpetas-y-teclas)
7. [Macros](#7-macros)
8. [Usabilidad y accesibilidad](#8-usabilidad-y-accesibilidad)
9. [Arquitectura](#9-arquitectura)
10. [Datos y protocolo](#10-datos-y-protocolo)
11. [Seguridad](#11-seguridad)
12. [Fallos y casos límite](#12-fallos-y-casos-límite)
13. [Instalación y mantenimiento](#13-instalación-y-mantenimiento)
14. [Calidad y pruebas](#14-calidad-y-pruebas)
15. [Plan de construcción](#15-plan-de-construcción)
16. [Herramientas y referencias](#16-herramientas-y-referencias)
17. [Decisiones abiertas](#17-decisiones-abiertas)

## 1. Cómo leer este documento

| Término | Significado |
| --- | --- |
| Tecla | Botón de la rejilla |
| Página | Una rejilla de teclas |
| Lista | Conjunto de páginas para una actividad |
| Carpeta | Tecla que abre otra rejilla dentro de la lista |
| Macro | Secuencia de pasos asociada a una tecla |
| Paso | Una acción suelta, como pulsar un atajo o esperar |
| PC | El ordenador que ejecuta las acciones |
| Panel | La interfaz que se ve en la tablet |

Cada requisito comprobable lleva un código (`CA-01`) y se verifica en la [sección 14](#14-calidad-y-pruebas).

## 2. Principios

1. **Vacío de fábrica.** No hay teclas, listas con contenido ni macros de ejemplo.
2. **Nada se edita en archivos.** Todo se hace desde la interfaz.
3. **Respuesta inmediata.** Cada toque se ve antes de que el PC conteste.
4. **Nada silencioso.** Si algo falla, se dice qué ha pasado y cómo arreglarlo.
5. **Nada irreversible sin salida.** Borrar se puede deshacer.
6. **Local.** Funciona sin internet y no envía datos a nadie.

Fuera del alcance: Ubuntu, uso desde fuera de casa, tienda de plugins, varios PC a la vez y aplicación nativa de Android.

## 3. Recorridos de uso

### Primera vez

1. Se instala Compás en el PC.
2. El PC muestra un asistente con la dirección, el certificado y un código.
3. Se pasa el certificado público a la tablet (por cable USB o descargándolo desde el panel), se comprueba que su huella coincide con la del PC y se instala. Después se abre la dirección en Brave y se escribe el código.
4. Se añade Compás a la pantalla de inicio.
5. Aparece una lista vacía con una sola invitación: **Crear la primera tecla**.

### Crear una tecla

1. Tocar **Editar** y después un hueco.
2. Elegir imagen, nombre y color.
3. Añadir pasos a la macro.
4. Tocar **Probar**.
5. Tocar **Guardar**.

### Uso diario

Al encender el PC, Compás arranca sola. La tablet reconecta sin pedir nada y abre la última lista usada.

## 4. Diseño visual

Estilo elegido: **negro, teclas a color, protagonismo para las imágenes propias**. Se inspira en la lógica de un Stream Deck físico sin copiar su marca ni sus recursos.

### Colores de interfaz

| Token | Valor | Uso |
| --- | --- | --- |
| `--fondo` | `#000000` | Fondo del panel |
| `--superficie` | `#141414` | Hueco vacío y barra lateral |
| `--elevado` | `#262626` | Tecla sin color, menús y diálogos |
| `--borde` | `#6B6B6B` | Contornos y campos |
| `--texto` | `#FFFFFF` | Texto principal |
| `--texto-suave` | `#A3A3A3` | Texto secundario |
| `--foco` | `#60A5FA` | Selección y foco |
| `--ok` | `#4ADE80` | Conectado |
| `--aviso` | `#FBBF24` | Reconectando |
| `--error` | `#F87171` | Mensajes y bordes de error |

### Colores de tecla

Todos admiten texto e iconos blancos.

| Nombre | Valor |
| --- | --- |
| Grafito | `#262626` |
| Azul | `#1D4ED8` |
| Rojo | `#B91C1C` |
| Verde | `#166534` |
| Violeta | `#6D28D9` |
| Naranja | `#9A3412` |
| Rosa | `#9D174D` |

Se permite un color personalizado. El texto cambia solo a negro o blanco según cuál contraste más.

### Tipografía

| Uso | Fuente | Tamaño |
| --- | --- | --- |
| Nombre de tecla | Barlow Semi Condensed 600 | 16 px, máximo 2 líneas |
| Título de lista | Barlow Semi Condensed 600 | 24 px |
| Editor y avisos | Atkinson Hyperlegible 400 y 700 | 16 px |
| Texto secundario | Atkinson Hyperlegible 400 | 14 px |

Las fuentes van incluidas en la aplicación.

### Medidas y formas

| Elemento | Especificación |
| --- | --- |
| Tecla | Cuadrada, radio 14 px, mínimo 96 px |
| Separación | 12 px entre teclas, 16 px al borde |
| Pestaña de lista | 48 px de alto, radio 8 px |
| Botones y campos | 48 px de alto, radio 8 px |
| Diálogos | Radio 16 px, ancho máximo 640 px |
| Icono | 40 % del lado de la tecla |
| Imagen propia | Ocupa toda la tecla |
| Nombre sobre imagen | Banda negra al 70 % en la parte inferior |

Sin degradados, brillos ni sombras decorativas.

### Movimiento

| Momento | Efecto |
| --- | --- |
| Pulsar | Escala a 0,94 en 60 ms |
| Soltar | Vuelve en 120 ms |
| Ejecutando | Barra de progreso inferior |
| Correcto | Borde `--ok` durante 400 ms |
| Deslizar entre páginas | La rejilla sigue al dedo 1:1. Al soltar, pasa de página con más de un 25 % del ancho o más de 0,5 px/ms, y termina en 220 ms |
| Cambiar de página con los puntos o el teclado | El mismo deslizamiento de 220 ms |
| Arrastrar en modo edición | Mantener 300 ms una tecla la levanta. Junto al borde de la rejilla 600 ms, pasa a la página vecina |

En modo edición, mover el dedo en horizontal antes de que la tecla se levante desliza de página. Con `prefers-reduced-motion` solo cambian colores y bordes: la rejilla no sigue al dedo y el cambio de página es instantáneo al soltar.

### Logo

Cuadrado negro con cuatro teclas en 2 x 2: azul, grafito, grafito y rojo. La roja aparece un 6 % más pequeña, como pulsada. Se entrega en SVG y en PNG de 192 y 512 px, con versión adaptable para Android.

## 5. Pantallas

### Panel

```text
+---------------+------------------------------------------+
| Compás        | Nombre de lista     (estado)  [Parar][E] |
|               |                                          |
| [Lista 1]     |  [   ] [   ] [   ] [   ] [   ]           |
| [Lista 2]     |  [   ] [   ] [   ] [   ] [   ]           |
|               |  [   ] [   ] [   ] [   ] [   ]           |
| + Nueva lista |                 o . .                    |
| Ajustes       |                                          |
+---------------+------------------------------------------+
```

`Parar` solo aparece mientras hay una macro en marcha. `E` es **Editar**.

### Inventario

| Pantalla | Contenido |
| --- | --- |
| Emparejar | Código y estado de la conexión |
| Panel | Listas, rejilla, páginas y estado |
| Editor de tecla | Vista previa, apariencia y pasos |
| Selector de imagen | Subir, logos, iconos e icono de programa |
| Gestión de listas | Crear, ordenar, duplicar, importar y exportar |
| Ajustes del panel | Pantalla, vibración, sonido y bloqueo de edición |
| Ajustes del PC | Dispositivos, aprobaciones, copias, registro y arranque |

### Estados que toda pantalla contempla

| Estado | Qué se ve |
| --- | --- |
| Cargando | Rejilla en gris, sin saltos de tamaño |
| Vacío | Una acción clara para empezar |
| Sin conexión | Teclas atenuadas y «Sin conexión con el PC. Reintentando» |
| Error | Causa, solución y botón para reintentar |
| Sin permiso | «Esto solo se puede editar desde el PC» |

### Orientación

Horizontal como principal: barra lateral de 200 px, plegable. En vertical las listas pasan arriba y la rejilla se reorganiza sin cambiar el orden de las teclas.

## 6. Listas, páginas, carpetas y teclas

### Listas

- Crear, renombrar, duplicar, reordenar y borrar.
- Color propio e imagen opcional.
- Rejilla de 3 x 2 a 8 x 4. Por defecto, 5 x 3.
- Si una rejilla no cabe con teclas de 96 px, no se ofrece.
- Al reducir la rejilla, las teclas sobrantes pasan a páginas nuevas. Nunca se borran.
- «Pintar todas las teclas», en los ajustes de la lista: un color (negro, los de la paleta u otro) se pone de fondo en todas las teclas de la lista al guardar, también dentro de las carpetas y en el segundo estado de los interruptores. Se puede deshacer.
- Importar y exportar en `.zip`, con imágenes.

### Páginas y carpetas

- Páginas ilimitadas, con deslizamiento e indicador.
- Carpetas de hasta 3 niveles, con tecla **Volver** fija.

### Teclas

| Propiedad | Opciones |
| --- | --- |
| Tipo | Macro, interruptor, carpeta o ir a lista |
| Nombre | Opcional, hasta 32 caracteres |
| Texto | Arriba, abajo o oculto |
| Fondo | Color o imagen |
| Pulsación larga | Segunda macro opcional (600 ms) |
| Confirmación | Mantener pulsado 1 s o diálogo |
| Datos en vivo | Solo macros: ninguno, hora, CPU, memoria, gráfica o música. La tecla enseña el dato en lugar del icono y se actualiza sola; al tocarla hace sus pasos. Campo `widget: { tipo }` ([ficha 14](tareas/14-widgets.md)) |

### Edición

- Arrastrar para mover o intercambiar.
- Soltar sobre una pestaña para llevar a otra lista.
- Menú: copiar, pegar, duplicar y borrar.
- Deshacer y rehacer los últimos 50 cambios de la sesión.
- Guardado explícito en el editor de tecla. Al salir con cambios, pregunta.

### Imágenes

- Formatos: PNG, JPG, WebP, SVG y GIF, hasta 5 MB.
- Recorte cuadrado con zoom, y ajuste «rellenar» o «contener».
- El PC las convierte a 512 px. Los SVG se rasterizan.
- Los GIF se animan solo si lo activas; máximo 6 animados visibles.
- Iconos de Lucide (unos 2400) con buscador en español e inglés y los 24 últimos usados.
- Logos de Simple Icons (unos 3400), con un botón para poner a la tecla el color de la marca. Cada logo pertenece a su marca.
- Desde el PC, el icono de un programa (`.exe`, acceso directo o documento) a 256 px, guardado como imagen de la tecla.
- Desde la tablet y desde el PC, el icono de una app del menú Inicio, a 256 px, al elegirla en «Abrir app».
- Los iconos y logos se pintan con el color del texto de la tecla, así que siempre contrastan con el fondo.
- La tecla guarda `lucide:<nombre>` o `marca:<slug>`. Los nombres de la 0.5 se siguen leyendo y pasan al nuevo al guardar.

## 7. Macros

### Pasos disponibles

| Paso | Datos | Se edita desde |
| --- | --- | --- |
| Atajo | Combinación grabada o elegida en lista | Tablet y PC |
| Mantener y soltar tecla | Tecla | Tablet y PC |
| Escribir texto | Texto y velocidad | Tablet y PC |
| Ratón | Clic, rueda o posición | Tablet y PC |
| Multimedia | Reproducir, pausa, anterior y siguiente | Tablet y PC |
| Volumen y micrófono | Subir, bajar, fijar o silenciar | Tablet y PC |
| Abrir app | App del menú Inicio, también de la Store, elegida de la lista del PC. Sin argumentos | Tablet y PC |
| Abrir web | Dirección `http` o `https`, y navegador: el predeterminado o uno de los que Windows tiene registrados. Ventana nueva o privada si el navegador lo admite | Tablet y PC |
| Esperar tiempo | De 10 ms a 10 min | Tablet y PC |
| Esperar ventana | Programa (`.exe`) y tiempo máximo | Tablet y PC |
| Enfocar o cerrar ventana | Programa | Tablet y PC |
| Atajo en una app | Programa de la ventana, atajo y, si no está abierta, qué app del menú Inicio abrir. Pone la ventana delante, pulsa y vuelve a la de antes | Tablet y PC |
| Abrir programa, archivo o carpeta | Ruta (con «Examinar…») y argumentos | Solo PC (editor en el navegador del PC) |
| Ejecutar script | Archivo `.ps1` (PowerShell) o `.ahk` (AutoHotkey); la macro espera a que termine | Solo PC (editor en el navegador del PC) |
| Windows | Bloquear, apagar la pantalla, suspender, reiniciar o apagar | Tablet y PC |

Suspender, reiniciar y apagar solo van en la pulsación larga o en una tecla con confirmación («Mantener 1 s» o «Preguntar»). Reiniciar y apagar esperan 10 s y **Parar** lo cancela. Nunca se fuerza el cierre de programas: si uno tiene algo sin guardar, Windows lo pregunta.

Windows se reserva Win+L y Ctrl+Alt+Supr. Compás ejecuta Win+L como «Bloquear el PC». Ctrl+Alt+Supr no se puede simular.

La tablet no puede capturar atajos que Android se queda para sí. Por eso también se pueden componer marcando `Ctrl`, `Alt`, `Mayús`, `Win` y una tecla.

F13 a F24 no existen en el teclado físico. Sirven para atajos globales de otros programas, por ejemplo silenciarte en Discord con Discord detrás. El editor las agrupa como «Teclas libres para atajos globales». Una tecla nueva y vacía puede empezar con las plantillas «Silenciar en Discord» (interruptor con F13) y «Ensordecer en Discord» (F14). Un paso «Atajo» con F13 a F24 ofrece **Enlazar con Discord…**: un asistente que pulsa la tecla en el PC tras la cuenta de 3 s mientras Discord graba el atajo, con Ctrl+Mayús delante como plan B.

**Galería de plantillas** (0.8.6): una tecla nueva puede empezar desde una plantilla, agrupadas en Apps, Multimedia, Discord, Windows, Navegador y Productividad. En modo edición, el **+** de las páginas ofrece «Página vacía» o «Página desde plantilla…», que añade una página con todas las teclas de un grupo (4 toques: Editar, +, Página desde plantilla, grupo). Las plantillas de apps se buscan en el menú Inicio del PC; si la app no está instalada, esa tecla no se añade y se avisa.

### Control de flujo

- Repetir un bloque un número fijo de veces (máximo 100).
- Si falla un paso: detener (por defecto) o continuar.
- Desactivar un paso sin borrarlo.
- Probar un paso o la macro entera.

Antes de probar, una cuenta de 3 segundos permite poner delante la ventana de destino.

### Reglas de ejecución

```mermaid
stateDiagram-v2
    [*] --> Lista
    Lista --> EnCola: toque
    EnCola --> Ejecutando
    Ejecutando --> Correcta
    Ejecutando --> Fallida
    Ejecutando --> Cancelada: Parar
    Correcta --> Lista
    Fallida --> Lista
    Cancelada --> Lista
```

- Solo una macro envía teclado o ratón a la vez. Las demás esperan, hasta 5 en cola.
- Tocar la tecla en ejecución ofrece **Parar**.
- Al terminar, fallar o parar, se sueltan todas las teclas y botones mantenidos.
- Si se corta la conexión, la macro en curso termina; las pendientes se descartan.
- Un toque nunca se reenvía solo tras reconectar.

### Interruptores

Dos estados, cada uno con imagen y macro. Para micrófono y volumen, el estado se lee de Windows. En el resto es el último estado enviado y se puede corregir con pulsación larga. En ese caso no se asigna otra macro a la pulsación larga.

## 8. Usabilidad y accesibilidad

- Objetivos táctiles de 48 px como mínimo.
- El color nunca es la única señal: hay icono o texto.
- Texto con contraste mínimo 4,5:1.
- Nombres accesibles en todas las teclas, aunque el texto esté oculto.
- Uso completo con teclado en el editor del PC.
- El panel respeta el tamaño de fuente del sistema.
- Modo edición visible: marco `--foco` y botón **Terminar**.
- Bloqueo de edición opcional con PIN.

Ajustes del panel:

| Ajuste | Por defecto |
| --- | --- |
| Mantener pantalla encendida | Activado |
| Atenuar tras inactividad | 5 min |
| Vibración al tocar | Activada, si la tablet la admite |
| Sonido al tocar | Desactivado |
| Abrir última lista | Activado |
| Mostrar los nombres de las teclas | Activado |

Al atenuar, el primer toque solo despierta el panel.

## 9. Arquitectura

```mermaid
flowchart LR
    T[Panel en la tablet] <-->|HTTPS y WSS| S[Servidor en el PC]
    S --> D[(SQLite e imágenes)]
    S --> M[Motor de macros]
    M --> A[Ayudante AutoHotkey]
    A --> W[Windows]
```

| Parte | Elección | Motivo |
| --- | --- | --- |
| Servidor | Node.js LTS, TypeScript, Fastify | Un solo lenguaje con la interfaz |
| Interfaz | HTML, CSS y JavaScript sin compilar, como PWA ([decisión 0003](decisiones/0003-panel-desde-la-maqueta.md)) | Ligera, sin instalar APK y sin paso de compilación |
| Tiempo real | `ws` | Simple y suficiente |
| Validación | Zod | Mismo esquema en los dos lados |
| Datos | SQLite | Un archivo, fácil de copiar |
| Entrada | AutoHotkey v2 | Maduro en Windows |
| Imágenes | sharp | Redimensionado y conversión |

El ayudante recibe órdenes estructuradas. Nunca se construye código juntando texto del usuario.

El servidor corre en la sesión del usuario, no como servicio de Windows: un servicio no puede manejar el escritorio.

## 10. Datos y protocolo

### Modelo

```mermaid
erDiagram
    LISTA ||--o{ PAGINA : tiene
    PAGINA ||--o{ TECLA : contiene
    TECLA ||--o{ MACRO : dispara
    MACRO ||--o{ PASO : ordena
    TECLA }o--o| IMAGEN : usa
```

### Ejemplo de tecla

```json
{
  "id": "k_7f3a",
  "type": "macro",
  "label": "",
  "position": { "row": 0, "col": 0 },
  "color": "#262626",
  "imageId": null,
  "revision": 1,
  "macros": {
    "tap": { "onError": "stop", "steps": [] },
    "longPress": null
  }
}
```

### Mensajes en tiempo real

| Mensaje | Sentido | Datos |
| --- | --- | --- |
| `hello` | Tablet a PC | Token y versión |
| `snapshot` | PC a tablet | Listas y revisión |
| `press` | Tablet a PC | ID de tecla, gesto y número de petición |
| `cancel` | Tablet a PC | ID de ejecución o todas |
| `run.status` | PC a tablet | Estado, paso y error |
| `changed` | PC a todos | Elemento y revisión |
| `widgets` | Tablet a PC | Datos en vivo que esa pestaña ve ahora (`cpu`, `ram`, `gpu`, `musica`; 0 a 4). Lista vacía: ninguno |
| `sensores` | PC a tablet | Solo lo pedido, nada más suscribirse y cada 2 s. La portada solo cuando cambia la canción |
| `ping` y `pong` | Tablet a PC y vuelta | Latido cada 20 s y al volver a la pantalla. Sin `pong` en 5 s, la tablet reconecta |

- El PC ignora números de petición repetidos.
- Cada edición envía la revisión conocida del perfil (todas las listas). Si ha cambiado, se avisa, se carga la versión del PC y no se sobrescribe nada ([decisión 0004](decisiones/0004-perfil-con-una-revision.md)).
- Los cambios de contenido van por HTTPS con el mismo token.
- Los datos en vivo no se guardan ni se registran. La hora la pone la tablet; CPU y memoria salen de Node, la gráfica de `nvidia-smi` y la música de los controles multimedia de Windows (un PowerShell que vive mientras alguien mira un widget de música).

## 11. Seguridad

Compás puede escribir y abrir programas en el PC. Se trata como una herramienta con ese poder.

| Riesgo | Medida |
| --- | --- |
| Otro equipo de la WiFi | Emparejamiento y token en cada petición |
| Adivinar el código | Caduca en 2 min; 5 intentos |
| Tablet perdida | Revocar desde el PC |
| Espiar la red | HTTPS y WSS |
| Web maliciosa abierta en el PC | Comprobar `Origin` y `Host`; sin CORS abierto |
| Perfil importado | Macros desactivadas hasta revisarlas |
| Abrir programas desde la tablet | Las rutas y los argumentos solo se editan en el PC. La tablet solo elige apps y navegadores de las listas del PC, que los comprueba al guardar y al ejecutar |
| Texto sensible | No se registra. No guardes contraseñas en macros |

Un atajo como `Win+R` seguido de texto puede abrir programas. Por eso **un dispositivo emparejado equivale a tener acceso al teclado**. Se puede activar «Toda edición solo desde el PC» en la ventana del PC, recomendado si compartes la tablet: la tablet sigue usando teclas, pero el servidor rechaza sus cambios de listas, teclas, imágenes e importaciones.

Además: autoridad local propia, creada por Compás (la clave no sale del PC; ver [decisión 0001](decisiones/0001-autoridad-local-propia.md)); ventana del PC solo en `127.0.0.1` ([decisión 0002](decisiones/0002-ventana-del-pc-en-bucle-local.md)); token de cada tablet en una galleta `HttpOnly` y guardado como hash; puerto abierto solo en red privada, sin redirección en el router y sin ejecutar como administrador.

## 12. Fallos y casos límite

| Situación | Comportamiento o mensaje |
| --- | --- |
| PC apagado o suspendido | Reintentos de 1 a 15 s |
| PC bloqueado | No se envía entrada: «Desbloquea el PC» |
| Ventana abierta como administrador | El paso falla: «La ventana de delante está abierta como administrador y Windows no deja mandarle teclas…» |
| Windows rechaza bloquear, suspender o apagar | El paso falla con la causa |
| Juego con antitrampas | Puede ignorar o penalizar entrada simulada; revisa sus normas |
| Programa movido o borrado | «No encuentro el programa. Elige la ruta en el PC» |
| IP del PC cambiada | Reserva la IP en el router. Al arrancar se firma otro certificado con la misma autoridad; la tablet no reinstala nada |
| Puerto ocupado | El PC propone otro |
| Certificado caducado | Aviso previo de 30 días y renovación guiada |
| Teclado con otra distribución | El texto se envía como caracteres, no como posiciones |
| Dos ediciones a la vez | Aviso de conflicto |
| Disco lleno o base dañada | No se pisa nada; ofrece restaurar copia |
| La tablet no mantiene la pantalla | Aviso con el ajuste de Android a cambiar |

## 13. Instalación y mantenimiento

### Equipos de destino

| Equipo | Versión | Consecuencias |
| --- | --- | --- |
| PC | Windows 10 Pro 22H2 (compilación 19045.6466) | El instalador y las pruebas manuales se hacen en Windows 10. Windows 11 también se admite |
| Tablet | TCL Tab 11 con TCL UI 9.0 | Se prueba el panel a 11 pulgadas, en horizontal y en vertical |
| Navegador | Brave para Android | Se instala como PWA con «Añadir a la pantalla de inicio». Brave se basa en Chromium, así que admite mantener la pantalla encendida, vibración y WebSocket. Los escudos de Brave no deben bloquear nada del propio panel: todo se sirve desde el PC, sin recursos de terceros |

Windows 10 dejó de recibir actualizaciones gratuitas en octubre de 2025. Compás no depende de nada exclusivo de Windows 11, así que seguirá funcionando si cambias de versión.

### Instalación

- Instalador para Windows 10 y 11 con el servidor, Node y el ayudante incluidos, para el usuario actual y sin administrador ([decisión 0006](decisiones/0006-instalador-y-bandeja.md)).
- Icono en la bandeja: abrir, emparejar, parar macros, pausar y salir.
- Arranque con la sesión, desactivable.
- Datos en `%LOCALAPPDATA%\Compás`.
- Copia diaria automática; se conservan 7.
- Copia antes de cada actualización y vuelta atrás si falla.
- Actualizaciones manuales.
- Desinstalar pregunta si conservar los datos y explica cómo quitar el certificado.

Si la tablet va a estar siempre enchufada, conviene activar la protección de batería si el modelo la ofrece.

## 14. Calidad y pruebas

### Criterios de aceptación

| Código | Se cumple cuando |
| --- | --- |
| CA-01 | Una instalación nueva no tiene teclas ni macros |
| CA-02 | Se crea una tecla con imagen y macro sin tocar archivos |
| CA-03 | Tras reiniciar, todo sigue igual |
| CA-04 | Sin emparejar no se lee ni se ejecuta nada |
| CA-05 | El 95 % de los toques inicia la acción en menos de 150 ms |
| CA-06 | **Parar** detiene en menos de 500 ms y suelta las teclas |
| CA-07 | Reconecta en menos de 20 s tras recuperar la red |
| CA-08 | 8 horas de uso sin bloqueos ni reinicios manuales |
| CA-09 | Exportar, borrar e importar recupera la lista y sus imágenes |
| CA-10 | La tablet no puede crear ni cambiar rutas, argumentos ni scripts, ni abrir apps que no estén en el menú Inicio del PC |
| CA-11 | Una macro importada no corre sin aprobación en el PC |
| CA-12 | Ninguna rejilla ofrecida tiene teclas de menos de 96 px |
| CA-13 | Borrar una tecla se puede deshacer |
| CA-14 | El registro no contiene el texto de las macros |
| CA-15 | Al deslizar, la rejilla se mueve lo mismo que el dedo (±2 px) |
| CA-16 | En modo edición, deslizar rápido sobre una tecla cambia de página y no la mueve |
| CA-17 | Mantener 300 ms arrastra la tecla; 600 ms en el borde la lleva a la página vecina |
| CA-18 | Un gesto rápido y corto pasa de página; uno lento de la misma distancia, no |
| CA-19 | Deslizar mantiene 55 fps o más con la CPU 4 veces más lenta |
| CA-20 | Con «reducir movimiento» no hay animaciones y todo funciona igual |
| CA-21 | Buscar «micro» o «mic» muestra el micrófono entre los 6 primeros en menos de 100 ms |
| CA-22 | Un icono contrasta con cualquier color de tecla, también personalizado |
| CA-23 | Las teclas con iconos de la 0.5 se ven con su equivalente y siguen guardándose |
| CA-24 | El icono de un `.exe` se guarda a 512 px y no se ve pixelado |
| CA-25 | Los iconos funcionan sin internet |
| CA-26 | El servidor rechaza nombres de icono que no existen o con caracteres raros |
| CA-27 | La lista de apps incluye las de la Store y llega a la tablet sin rutas de `.exe` |
| CA-28 | Un paso «Abrir app» manda `abrir-app` con su id y nada más |
| CA-29 | La tablet no puede guardar ni ejecutar una app que no esté en la lista |
| CA-30 | Buscar «spo» muestra Spotify la primera, en menos de 100 ms, con 230 apps |
| CA-31 | Una web se abre en el navegador elegido, con sus opciones y la dirección normalizada |
| CA-32 | Una clave de navegador inventada se rechaza al guardar, y una que desaparece hace fallar el paso con aviso |
| CA-33 | Argumentos con un archivo que no es `.exe` se marcan antes de guardar |
| CA-34 | Un atajo Win+L manda la orden `bloquear` y ninguna pulsación |
| CA-35 | Cada acción del paso «Windows» manda su orden y nada más |
| CA-36 | Con una ventana de administrador delante, un atajo falla con el aviso y se sueltan las teclas |
| CA-37 | Suspender, reiniciar o apagar no se guardan ni se ejecutan en una tecla sin confirmación |
| CA-38 | Reiniciar y apagar esperan la cuenta atrás y **Parar** la cancela sin mandar nada |
| CA-39 | Una orden caducada no se ejecuta |
| CA-40 | Con el cuadro «Abrir» abierto, las macros siguen funcionando |
| CA-41 | Ctrl+Alt+Supr se marca en el editor y el motor lo rechaza |
| CA-42 | F13 a F24 salen en el grupo «Teclas libres para atajos globales» del selector |
| CA-43 | La plantilla «Silenciar en Discord» deja un interruptor con F13 en los dos estados y los iconos de micrófono |
| CA-44 | **Enviar F13 ahora** pulsa F13 en el PC tras 3 s |
| CA-45 | Con Discord minimizado, la tecla silencia y quita el silencio |
| CA-46 | El asistente consigue que Discord grabe F13 sin teclado físico |
| CA-48 | Con «Toda edición solo desde el PC», la tablet no puede editar y el servidor rechaza sus cambios |
| CA-49 | Con «Animar los GIF», se animan 6 teclas con GIF y la séptima visible se queda quieta |
| CA-50 | Una página de plantillas se añade a una lista en menos de 5 toques |
| CA-51 | «Atajo en una app» manda el atajo a la ventana del programa aunque esté detrás |
| CA-52 | Sin ventana abierta, «Atajo en una app» abre la app elegida, espera su ventana y pulsa |

### Pruebas

| Nivel | Cubre |
| --- | --- |
| Unitarias | Motor, cola, cancelación y validación |
| Integración | API, emparejamiento, base de datos y migraciones |
| Navegador | Recorridos con Playwright |
| Manual en la tablet | Tacto, legibilidad, pantalla encendida e instalación |
| Manual en el PC | Entrada real, volumen, micrófono y suspensión |

## 15. Plan de construcción

| Fase | Entrega | Criterios |
| --- | --- | --- |
| 0 | Maqueta táctil con estilo y editor | Aprobación en la tablet |
| 1 | Servidor, certificado y emparejamiento | CA-04 |
| 2 | Listas, teclas, imágenes y edición | CA-01, 02, 03, 12, 13 |
| 3 | Motor, pasos y seguridad de edición | CA-05, 06, 10, 14 |
| 4 | Importación, instalador y copias | CA-07, 08, 09, 11 |

Posibles ampliaciones: cambio de lista según la aplicación activa, teclas con uso de CPU y GPU, control de OBS y deslizadores de volumen por aplicación.

## 16. Herramientas y referencias

| Recurso | Para qué |
| --- | --- |
| [anthropics/skills](https://github.com/anthropics/skills) | `frontend-design`, `webapp-testing` y `doc-coauthoring` |
| [superpowers](https://github.com/obra/superpowers) | Planificación y pruebas |
| [markdownlint-cli2](https://github.com/DavidAnson/markdownlint-cli2) | Revisar la documentación |
| [Simple Icons](https://github.com/simple-icons/simple-icons) | Logos (`simple-icons` 16.37.0, CC0) |
| [Lucide](https://github.com/lucide-icons/lucide) | Iconos (`lucide-static` 1.72.0, ISC) |
| [SortableJS](https://github.com/SortableJS/Sortable) | Arrastrar teclas |
| [Fontsource](https://github.com/fontsource/fontsource) | Fuentes locales |
| [AutoHotkey](https://github.com/AutoHotkey/AutoHotkey) | Entrada en Windows |
| [node-forge](https://github.com/digitalbazaar/forge) | Autoridad y certificado local (sustituye a mkcert) |
| [sharp](https://github.com/lovell/sharp) | Imágenes |
| [ws](https://github.com/websockets/ws) | Tiempo real |
| [Zod](https://github.com/colinhacks/zod) | Validación |
| [Macro Deck](https://github.com/Macro-Deck-App) | Referencia funcional |
| [OpenDeck](https://github.com/nekename/OpenDeck) | Referencia funcional |

Antes de incorporar cualquiera se revisan su licencia, su mantenimiento y su código de instalación. Los logos de marcas pertenecen a sus dueños.

## 17. Decisiones abiertas

- [x] Versión y navegador de la tablet: TCL UI 9.0 con Brave.
- [x] Salida de `winver` en el PC: Windows 10 Pro 22H2, compilación 19045.6466.
- [x] Aprobar la maqueta en la tablet: superada por el panel real, que se usa a diario en la tablet desde la 0.7.
- [x] Quién edita: la tablet edita todo salvo programas y scripts. Si se activa «Toda edición solo desde el PC» en la ventana del PC (0.8.5), la tablet solo usa teclas y el servidor rechaza sus cambios.
- [x] Dónde irá el código: repositorio `Compas` en GitHub (antes `Comp-s`), rama `main`.
