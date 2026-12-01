# Historial de versiones

Todos los cambios que se notan al usar Compás, de la versión más nueva a la más antigua. Cada versión tiene su página en [Releases](https://github.com/andreszambranalinares-stack/Compas/releases), con el código de ese momento y, desde la 0.7.1, el instalable.

El formato sigue [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y las versiones, [versionado semántico](https://semver.org/lang/es/).

## [0.8.7] - 2026-12-01

### Arreglado

- En la tablet ya no se puede ampliar el panel con dos dedos, que descolocaba la rejilla. Desplazar y arrastrar con un dedo funciona igual.

## [0.8.6] - 2026-12-01

### Añadido

- Galería de plantillas: teclas listas para retocar en Apps (Spotify, Claude, Discord, Steam, Explorador), Multimedia, Discord, Windows, Navegador y Productividad. Una tecla nueva puede empezar desde una, y el **+** de las páginas añade una página entera de un grupo en 4 toques.
- Paso «Atajo en una app»: pone delante la ventana de un programa (o abre la app si no está abierta), pulsa el atajo y vuelve a la ventana anterior. Por ejemplo, Ctrl+T en Opera GX aunque esté detrás.

## [0.8.5] - 2026-12-01

### Añadido

- «Toda edición solo desde el PC», en la ventana del PC. Activado, la tablet sigue usando las teclas, pero no puede cambiar listas, teclas ni imágenes: el PC rechaza esos cambios. Si la tablet estaba editando, sale de editar.
- GIF animados en las teclas. Se activan en Ajustes › Aspecto › «Animar los GIF», con un máximo de 6 animados por página; el resto se queda quieto para no gastar batería.

### Cambiado

- Limpieza de restos de la maqueta en el panel.
- Especificación al día: decisiones pendientes marcadas como tomadas.

## [0.8.4] - 2026-11-30

### Añadido

- Datos en vivo en las teclas: hora, uso de la CPU, memoria, gráfica NVIDIA (temperatura y uso) y lo que suena o se ve en el PC (Spotify, Netflix, YouTube…), con portada, título y artista. Se elige en «Datos en vivo» al editar una tecla macro.
- Una tecla de música sin pasos se queda con «Reproducir o pausar» al tocarla.

## [0.8.3] - 2026-11-30

### Añadido

- Ajustes ordenados en Pantalla, Aspecto, Al tocar, Edición, Conexión y Acerca de.
- «Mostrar los nombres de las teclas»: apagado, las teclas con icono o imagen se quedan solo con el icono.
- Conexión enseña el estado y a qué PC está conectada la tablet (nombre y dirección).

### Corregido

- Los interruptores de Ajustes ya no se montan sobre el texto: heredaban el desplazamiento del carrusel de páginas.
- La versión que enseña Compás sale de `package.json`; la 0.8.2 seguía diciendo 0.8.1.

## [0.8.2] - 2026-11-30

### Añadido

- La versión de Compás se ve al pie de Ajustes.

### Corregido

- En Ajustes, el texto de cada opción ya no se mete debajo de su interruptor ni de su botón con la tablet en vertical.

## [0.8.1] - 2026-11-30

### Cambiado

- Ventana del PC rehecha para pantalla ancha: dos columnas y las teclas pendientes arriba, agrupadas por lista. Se aprueba una lista entera con un botón, o varias teclas marcadas a la vez. Las que abren programas o scripts se señalan en amarillo y piden confirmación.

## [0.8.0] - 2026-11-30

### Añadido

- Paso «Abrir app»: cualquier app del menú Inicio, también las de la Microsoft Store, elegida de una rejilla con iconos y buscador. La tecla toma su nombre y su icono a 256 px. La tablet solo puede elegir apps de la lista del PC.
- «Abrir web» con navegador: el predeterminado u otro registrado en Windows, en ventana normal, nueva o privada.
- Paso «Windows»: bloquear, apagar la pantalla, suspender, reiniciar y apagar. Suspender, reiniciar y apagar piden confirmación o pulsación larga; reiniciar y apagar esperan 10 s y **Parar** lo cancela. Nunca se fuerza el cierre de programas.
- Aviso en el editor si un programa lleva argumentos pero no es un `.exe`, y aviso al editar desde el panel abierto en el propio PC.

### Cambiado

- Un atajo Win+L bloquea el PC de verdad, y «Atajos comunes › Bloquear el PC» crea el paso «Windows».

### Corregido

- Con una ventana de administrador delante, las teclas fallan con un aviso en vez de decir «ok» sin hacer nada.
- Ctrl+Alt+Supr, que Windows no deja simular, se marca en el editor.
- Mientras el cuadro «Abrir» del PC está abierto, las macros siguen funcionando, y una orden que Windows recibe tarde ya no se ejecuta.

## [0.7.1] - 2026-11-29

### Añadido

- «Pintar todas las teclas» en los ajustes de la lista: pone el mismo fondo a todas las teclas, también dentro de las carpetas y en el segundo estado de los interruptores. Se puede deshacer.

## [0.7.0] - 2026-11-29

### Añadido

- Plantillas «Silenciar en Discord» y «Ensordecer en Discord» con las teclas F13 a F24, que funcionan aunque Discord esté en segundo plano.
- Asistente «Enlazar con Discord…» que graba el atajo en Discord desde la tablet, sin teclado físico.
- Latido entre la tablet y el PC: si la conexión se cae, el panel lo nota en 5 s y «Reintentar ahora» reconecta de verdad.

### Corregido

- La tablet ya no puede probar ni copiar programas de teclas importadas que aún no se han aprobado en el PC.
- Ruta del script visible en «Pendientes de aprobar», reglas de rejilla al importar, nombres escapados en «¿Ejecutar…?» y copias de seguridad hechas en el mismo segundo.

## [0.6.0] - 2026-11-29

### Añadido

- Más de 2.300 iconos de Lucide y más de 3.400 logos de marcas de Simple Icons, con buscador en español e inglés y lista de recientes.
- Botón «Usar el color de la marca» al elegir un logo.
- Desde el PC, el icono de cualquier `.exe` como imagen de la tecla.
- Carrusel que sigue al dedo al deslizar entre páginas, y arrastre de teclas entre páginas en modo edición.

### Cambiado

- Los iconos se pintan con el color del texto de la tecla, así siempre contrastan con el fondo. Los iconos de la 0.5 se convierten solos.

## [0.5.0] - 2026-11-29

### Añadido

- Editor de teclas en el PC: la ventana del PC abre el mismo panel, sin emparejar y con permiso para «Abrir programa» y «Ejecutar script» (PowerShell o AutoHotkey).
- «Examinar…» abre el cuadro de Windows para elegir el programa o el script.

### Cambiado

- El puerto 8443 es fijo, para que la dirección de la tablet no cambie.

## [0.4.0] - 2026-11-29

### Añadido

- Exportar e importar listas en `.zip` con sus imágenes. Lo importado no se ejecuta hasta aprobarlo en el PC.
- Copias de seguridad: una diaria (se guardan 7), manual y antes de restaurar o actualizar.
- Icono en la bandeja del sistema y arranque con Windows. Si Compás se cae, se vuelve a abrir.
- Instalador sin permisos de administrador, con Node y AutoHotkey incluidos. Si la versión nueva no arranca, vuelve a la anterior.

## [0.3.0] - 2026-11-29

### Añadido

- Motor de macros en el PC con AutoHotkey v2: atajos, texto, ratón, multimedia, volumen y micrófono, webs, esperas y repeticiones.
- Cola de hasta 5 macros y botón «Parar», que suelta las teclas que quedaran pulsadas.

### Corregido

- Los atajos con Win (por ejemplo Win + D) se pulsan juntos.
- El ratón va a la pantalla correcta con varios monitores.

## [0.2.0] - 2026-11-29

### Añadido

- Panel real de la tablet: listas, páginas, carpetas de hasta 3 niveles, interruptores y editor de teclas.
- Todo se guarda en el PC (SQLite) y los cambios llegan al momento a todas las tablets.
- Imágenes propias con recorte, convertidas a 512 px en el PC.

## [0.1.0] - 2026-11-29

### Añadido

- Servidor HTTPS en la red local con certificado propio, válido en Chrome y Brave.
- Emparejamiento con código de 6 cifras (caduca en 2 min, 5 intentos) y revocación desde el PC.
- Maqueta táctil de la fase 0 y especificación completa.

[0.8.6]: https://github.com/andreszambranalinares-stack/Compas/releases/tag/v0.8.6
[0.8.5]: https://github.com/andreszambranalinares-stack/Compas/releases/tag/v0.8.5
[0.8.4]: https://github.com/andreszambranalinares-stack/Compas/releases/tag/v0.8.4
[0.8.3]: https://github.com/andreszambranalinares-stack/Compas/releases/tag/v0.8.3
[0.8.2]: https://github.com/andreszambranalinares-stack/Compas/releases/tag/v0.8.2
[0.8.1]: https://github.com/andreszambranalinares-stack/Compas/releases/tag/v0.8.1
[0.8.0]: https://github.com/andreszambranalinares-stack/Compas/releases/tag/v0.8.0
[0.7.1]: https://github.com/andreszambranalinares-stack/Compas/releases/tag/v0.7.1
[0.7.0]: https://github.com/andreszambranalinares-stack/Compas/releases/tag/v0.7.0
[0.6.0]: https://github.com/andreszambranalinares-stack/Compas/releases/tag/v0.6.0
[0.5.0]: https://github.com/andreszambranalinares-stack/Compas/releases/tag/v0.5.0
[0.4.0]: https://github.com/andreszambranalinares-stack/Compas/releases/tag/v0.4.0
[0.3.0]: https://github.com/andreszambranalinares-stack/Compas/releases/tag/v0.3.0
[0.2.0]: https://github.com/andreszambranalinares-stack/Compas/releases/tag/v0.2.0
[0.1.0]: https://github.com/andreszambranalinares-stack/Compas/releases/tag/v0.1.0
