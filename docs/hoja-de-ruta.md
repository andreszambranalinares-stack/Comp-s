# Hoja de ruta: mejoras 08 a 15

Propuesta del 2026-11-29, después de la versión 0.6.0, a partir de una revisión del código, la documentación y el uso real, y **cerrada entera el 2026-12-01 con la versión 0.8.6**. Todas las mejoras tienen su ficha en `docs/tareas/` y están publicadas; lo que queda es la lista de [Para más adelante](#para-más-adelante), que aún no tiene fichas ni versiones asignadas. Las secciones 08 a 15 se conservan como registro de qué se pidió y por qué: describen el estado de antes de cada mejora, no el de hoy.

## Estado

Versión actual: **0.8.6**. Ninguna ficha pendiente.

| N.º | Mejora | Beneficio | Estado | Versión |
| --- | --- | --- | --- | --- |
| [08](#08-abrir-apps-y-elegir-navegador) | Abrir apps y elegir navegador | Abrir Claude, Spotify o cualquier app instalada, y cada web en el navegador que quieras | Hecha ([ficha](tareas/08-abrir-apps.md)) | 0.8.0 |
| [09](#09-acciones-de-windows-y-fallos-que-no-avisan) | Acciones de Windows y fallos que no avisan | Bloquear el PC de verdad, suspender o apagar, y que Compás avise cuando Windows ignora una tecla | Hecha ([ficha](tareas/09-acciones-de-windows.md)) | 0.8.0 |
| [10](#10-discord-silenciar-y-ensordecer-con-f13-a-f24) | Discord: silenciar y ensordecer con F13 a F24 | Silenciarte y ensordecerte en Discord desde la tablet, con Discord en segundo plano | Hecha ([ficha](tareas/10-discord-f13.md)) | 0.7.0 |
| [11](#11-atajos-dentro-de-una-app-y-galería-de-teclas) | Atajos dentro de una app y galería de teclas | Hacer acciones de una app concreta y crear teclas útiles en dos toques | Hecha ([ficha](tareas/11-galeria-y-atajo-en-app.md)) | 0.8.6 |
| [12](#12-deuda-y-lo-prometido) | Deuda y lo prometido | Que todo lo que dice la especificación exista de verdad | Hecha ([ficha](tareas/12-deuda.md)) | 0.8.5 |
| [13](#13-readme-y-presentación-del-proyecto) | README y presentación del proyecto | Un README de portafolio con capturas que se regeneran solas | Hecha (sin ficha propia) | Entre 0.7.1 y 0.8.0 |
| [14](#14-widgets-datos-en-vivo-en-las-teclas) | Widgets: datos en vivo en las teclas | Ver en la tablet la CPU, la gráfica, sus temperaturas y lo que suena o se ve en el PC | Hecha ([ficha](tareas/14-widgets.md)) | 0.8.4 |
| [15](#15-ajustes-más-completos) | Ajustes más completos | Unos Ajustes ordenados, con la versión y lo que falta configurar | Hecha ([ficha](tareas/15-ajustes.md)) | 0.8.2 y 0.8.3 |

El orden en que se hicieron: 10 (0.7.0), 13, 08 y 09 (0.8.0), 15 (0.8.2 y 0.8.3), 14 (0.8.4), 12 (0.8.5) y 11 (0.8.6). El detalle de cada versión está en el [CHANGELOG](../CHANGELOG.md).

**Versiones**: no se pasa a la 0.9 todavía. Cada tanda nueva de mejoras sube solo el último número: la siguiente será la 0.8.7. Ninguna mejora de esta hoja necesitó instalar programas nuevos: se hicieron con lo que ya traen Windows, AutoHotkey y Node.

**Siguiente paso**: elegir ideas de [Para más adelante](#para-más-adelante) (o nuevas) y convertirlas en fichas con la skill `hoja-de-ruta`, numeradas desde la 16.

Descartado por ahora:

- **Integración con OBS**: fuera del alcance actual
- **Silenciar el micrófono de Windows para Discord**: se usa el atajo propio de Discord, que no afecta a otras aplicaciones

## 08. Abrir apps y elegir navegador

Abrir cualquier app instalada, también las de la Microsoft Store, y cada web en el navegador elegido.

### Qué pasa hoy

Cuatro problemas, todos comprobados en el PC de pruebas:

- **Las apps de la Store no tienen `.exe` accesible**: Claude y Spotify están instaladas así. Windows las guarda en una carpeta protegida y las abre con un identificador como `SpotifyAB.SpotifyMusic_zpdnekdrzrea0!Spotify`. El paso «Abrir programa» solo acepta rutas, así que no puede con ellas.
- **«Abrir web» usa siempre el navegador predeterminado**: no hay forma de decir «esta, en Opera GX».
- **Los argumentos se pierden sin avisar**: pasa si lo que se abre no es un `.exe` (un acceso directo, un `.bat` o un documento).
- **En el PC aparece «Solo desde el PC»**: en la 0.5 instalada, la pestaña «De un programa» lo muestra siempre (ya está corregido en la 0.6). Además, si el panel se abre en el PC desde `https://…:8443`, Compás lo trata como una tablet. Para editarlo todo hay que entrar por la ventana del PC (`http://localhost:8444` › «Editar teclas»).

### Qué se hará

Tres cosas nuevas y dos arreglos:

1. **Paso nuevo «Abrir app»**: un buscador con todas las apps del menú Inicio, también las de la Store (229 en el PC de pruebas). Cada app se ve con su icono. Al elegirla, la tecla toma su nombre y su icono si aún no tenía. Se abre igual que desde el menú Inicio, así que vale para Claude, Spotify, Discord o Steam.
2. **«Abrir web» con navegador**: un selector con los navegadores que Windows tiene registrados. Hoy son Opera GX, Brave y Chrome; Edge solo aparece si sigue instalado. «Predeterminado» sigue siendo la opción por defecto. Si el navegador lo admite, se puede abrir en ventana nueva o en modo incógnito.
3. **Enlaces de apps, solo desde el PC**: direcciones como `spotify:`, `discord:`, `steam://` o `ms-settings:`, que abren una parte concreta de una app o de Ajustes. Solo se admiten esquemas de una lista cerrada.
4. **Arreglo de argumentos**: si un paso «Abrir programa» tiene argumentos y lo que se abre no es un `.exe`, el editor lo avisa en vez de perderlos.
5. **Arreglo del panel en el PC**: si el panel se abre en el propio PC por `:8443`, un aviso ofrece ir a la ventana del PC.

En el editor, «Añadir paso» › «Abrir app» muestra un buscador («spo» encuentra Spotify) con una rejilla de iconos. En «Abrir web» aparece «Abrir con: Predeterminado · Opera GX · Brave · Chrome».

### Decisión

¿La tablet puede crear pasos «Abrir app»? Propongo que sí, porque solo elige de la lista de apps instaladas y no escribe rutas. Las consolas (Símbolo del sistema, PowerShell y Terminal) se elegirían solo desde el PC.

### Criterios de aceptación

Se da por buena cuando:

- Una tecla abre Spotify y Claude sin escribir rutas
- Una web se abre en Opera GX aunque el predeterminado sea otro
- Buscar «spo» muestra Spotify el primero en menos de 100 ms
- La tablet no puede crear un paso que abra una consola ni un enlace de app

## 09. Acciones de Windows y fallos que no avisan

Bloquear, suspender o apagar el PC sin depender de teclas, y que Compás deje de decir «ok» cuando Windows ignora un atajo.

### Qué pasa hoy

Tres fallos, el segundo más grave que el primero:

- **Win+L no bloquea**: Windows se reserva Win+L (y Ctrl+Alt+Supr) y no hace caso a las pulsaciones simuladas. Una tecla con Win+L no hace nada.
- **Compás dice «ok» aunque no pase nada**: el registro tiene 54 macros y todas dicen «ok», también las de Win+L. Pasa lo mismo si la ventana activa es de administrador (algunos juegos, el Administrador de tareas): Windows no deja mandarle teclas y Compás no se entera.
- **«Atajos comunes» ofrece «Bloquear el PC · Win+L»**: es un atajo que no funciona.

### Qué se hará

Un paso nuevo y tres arreglos:

1. **Paso nuevo «Windows»**: acciones que usan las órdenes de Windows, no teclas.

   | Acción | Confirmación |
   | --- | --- |
   | Bloquear el PC | Ninguna |
   | Apagar la pantalla | Ninguna |
   | Mostrar el escritorio | Ninguna |
   | Suspender | Mantener 1 s |
   | Reiniciar | Mantener 1 s y cuenta atrás que se puede cancelar |
   | Apagar | Mantener 1 s y cuenta atrás que se puede cancelar |

2. **Win+L vuelve a funcionar**: si un atajo es exactamente Win+L, Compás bloquea el PC con la orden de Windows. Las teclas que ya usaban Win+L empiezan a funcionar sin cambios.
3. **Aviso de ventana de administrador**: antes de pulsar teclas, el ayudante mira si la ventana de delante es de administrador. Si lo es, el paso falla con este mensaje: «Windows no deja mandar teclas a una ventana de administrador. Cierra ese programa y ábrelo sin administrador».
4. **«Bloquear el PC» en «Atajos comunes»**: pasa a crear el paso «Windows › Bloquear».

### Criterios de aceptación

Se da por buena cuando:

- La tecla «Bloqueo» actual bloquea el PC
- Con el Administrador de tareas delante, un atajo falla con el aviso en vez de decir «ok»
- Apagar y reiniciar no se lanzan con un toque corto

### Riesgos

Dos cosas que vigilar:

- **Pruebas**: apagar y reiniciar se prueban a mano, con permiso y sin trabajo abierto. Las pruebas automáticas usan el ayudante falso.
- **Directivas de empresa**: pueden desactivar algunas acciones de Windows. Si Windows las rechaza, Compás lo avisa.

## 10. Discord: silenciar y ensordecer con F13 a F24

Dos teclas que silencian y ensordecen en Discord aunque Discord esté en segundo plano.

### Qué pasa hoy

El atajo de Discord para silenciarte (Ctrl+Mayús+M) solo funciona con Discord delante. Para que funcione en segundo plano hay que crear un atajo global en Discord, y hoy Compás no ayuda a hacerlo.

### Por qué F13 a F24

Las teclas F13 a F24 existen para Windows pero no en los teclados habituales, así que nunca chocan con nada, y Compás ya sabe pulsarlas. Esta mejora silencia y ensordece dentro de Discord desde la tablet, con independencia del micrófono que se use.

### Qué se hará

Una plantilla, un asistente y un retoque del editor:

1. **Plantilla «Discord»** en «Añadir tecla», con dos teclas listas:

   | Tecla | Atajo que envía | Tipo |
   | --- | --- | --- |
   | Silenciar en Discord | F13 | Interruptor: micrófono y micrófono tachado |
   | Ensordecer en Discord | F14 | Interruptor: auriculares y auriculares tachados |

2. **Asistente para enlazarlo en Discord**, paso a paso dentro del editor:
   1. Abre Discord › Ajustes de usuario › Atajos de teclado › Añadir un atajo.
   2. Elige «Activar o desactivar silencio» y pulsa «Grabar atajo».
   3. Toca **Enviar F13 ahora**: Compás pulsa F13 en el PC tras una cuenta atrás de 3 s y Discord la graba.
   4. Prueba la tecla.
3. **Estado del interruptor**: Compás recuerda si silenció. Si el silencio se cambia desde Discord o desde el ordenador, mantener pulsada la tecla corrige el estado (esto ya existe).
4. **Teclas libres en el editor de atajos**: F13 a F24 aparecen agrupadas como «Teclas libres para atajos globales».

### Criterios de aceptación

Se da por buena cuando:

- Con Discord minimizado, la tecla silencia y quita el silencio
- El asistente consigue que Discord grabe F13 sin teclado físico

### Riesgos

Dos cosas que vigilar:

- **Versiones de Discord**: si alguna no graba F13, el asistente propone Ctrl+Mayús+F13 y Ctrl+Mayús+F14.
- **Discord como administrador**: en ese caso no recibe las teclas. Lo avisa la mejora 09.

## 11. Atajos dentro de una app y galería de teclas

Hacer acciones de una app concreta sin tenerla delante, y crear teclas desde plantillas en vez de desde cero.

### Qué pasa hoy

Para hacer algo en una app concreta hay que encadenar a mano «Enfocar ventana», «Atajo» y volver a la ventana anterior. Además, cada tecla se crea desde cero.

### Qué se hará

Un paso nuevo y una galería:

1. **Paso nuevo «Atajo en una app»**: se elige la app (de la lista de la mejora 08) y el atajo. Compás pone la app delante, o la abre si no está abierta y la opción está marcada. Luego pulsa el atajo y vuelve a la ventana anterior.
2. **Galería «Añadir tecla desde plantilla»**: teclas listas para retocar, con nombre, icono de Lucide o logo, color y pasos. Se puede añadir una sola tecla o una página entera.

   | Grupo | Ejemplos |
   | --- | --- |
   | Apps | Abrir Spotify, Claude, Discord, Explorador o Steam |
   | Multimedia | Reproducir o pausar, siguiente, anterior, subir o bajar volumen |
   | Discord | Silenciar y ensordecer (mejora 10) |
   | Windows | Bloquear, mostrar escritorio, captura de pantalla (Win+Mayús+S), suspender |
   | Navegador | Nueva pestaña, cerrar pestaña, reabrir pestaña, abrir una web en Opera GX |
   | Productividad | Copiar, pegar, deshacer, cambiar de ventana |

### Criterios de aceptación

Se da por buena cuando:

- «Atajo en una app» manda Ctrl+T al navegador elegido aunque esté detrás, y luego vuelve a la ventana anterior
- Una página de plantillas se añade a una lista en menos de 5 toques

### Riesgos

Las apps de la Store hechas con UWP comparten proceso, y es difícil encontrar su ventana. Se prueba con Spotify, Discord, Claude y los navegadores.

## 12. Deuda y lo prometido

La especificación promete cosas que no existen o quedaron a medias. Esta mejora las cierra:

| Qué | Estado hoy | Qué se hará |
| --- | --- | --- |
| «Toda edición solo desde el PC» (especificación §11) | No existe | Ajuste en la ventana del PC. Activado, la tablet usa teclas pero no edita |
| GIF animados (especificación §6) | Se guardan quietos y el editor dice «En la maqueta los GIF se quedan quietos» | Animarlos si lo activas, con un máximo de 6 visibles |
| Restos de la maqueta en el panel | El panel nunca se entera de si el PC está bloqueado y quedan nombres como `S.demo` | Limpiar el código y recibir el estado real del PC |
| Fase 0 en el README | Dice «falta la tablet» | Ponerla al día |
| Especificación §17 «Pendiente de ti» | Hay decisiones ya tomadas sin marcar | Marcarlas o quitarlas |

### Criterios de aceptación

Se da por buena cuando:

- Con «Toda edición solo desde el PC» activado, «Editar» en la tablet explica que está bloqueado y el servidor rechaza los cambios que lleguen de la tablet
- Un GIF se anima en la tecla, y el séptimo visible se queda quieto

## 13. README y presentación del proyecto

Un README de GitHub que presente Compás como un proyecto cuidado, con capturas de ejemplo que se regeneran solas.

### Qué se hará

Cuatro piezas:

- **Estructura de proyecto serio**: logo, una frase que explique Compás, insignias (versión, licencia, plataforma), índice, características, capturas, instalación, uso, preguntas frecuentes y hoja de ruta.
- **Capturas de ejemplo, nunca de datos reales**: un perfil de demostración con teclas inventadas («Silenciar», «Música», «Captura») e iconos de Lucide. Playwright saca las capturas a tamaño de tablet: panel, modo edición, editor de tecla, selector de iconos y ventana del PC. Se regeneran en cada versión.
- **GIF corto**: deslizar entre páginas y pulsar una tecla.
- **Referencias de diseño**, que se descargan al hacer la ficha:
  - [Best-README-Template](https://github.com/othneildrew/Best-README-Template), para la estructura y las secciones
  - [awesome-readme](https://github.com/matiassingers/awesome-readme), con ejemplos de READMEs bien hechos

### Criterios de aceptación

Se da por buena cuando:

- El README se ve bien en GitHub, en tema claro y en oscuro
- Ninguna captura contiene datos reales tuyos
- `npm run capturas` regenera todas las imágenes

## 14. Widgets: datos en vivo en las teclas

Teclas que no solo pulsan: muestran el estado del PC y se actualizan solas.

### Qué se hará

Un tipo de tecla nuevo, «Widget», que se pone en cualquier hueco de la lista:

| Widget | Qué muestra | De dónde sale |
| --- | --- | --- |
| Hora | Hora y fecha | La tablet, sin pedir nada al PC |
| CPU y memoria | Uso en % con una barra o una gráfica corta | Node, con lo que trae Windows |
| Gráfica | Uso y temperatura de la GPU | `nvidia-smi` si la gráfica es NVIDIA |
| Temperatura de la CPU | Grados | Ver riesgos |
| Lo que suena o se ve | Portada, título y artista o serie, de Spotify, Netflix en Brave, YouTube… | Los controles multimedia de Windows (los mismos del volumen de la barra de tareas) |

- El reproductor **solo muestra**: no reproduce nada en la tablet. Puede llevar botones de pausa, anterior y siguiente, que ya existen como pasos.
- El PC manda los datos por el socket que ya está abierto, cada 2 s como mucho, y solo mientras alguna tecla visible los usa.
- Un widget puede ocupar una tecla o dos de ancho.

### Criterios de aceptación

Se da por buena cuando:

- Con Spotify sonando, el widget enseña portada, canción y artista, y cambia al pasar de canción en menos de 3 s
- Con Netflix en Brave, el widget enseña el título que se está viendo
- La CPU y la GPU se actualizan con la tablet en reposo sin que el uso de CPU de Compás pase del 1 %

### Riesgos

- Windows no da la temperatura de la CPU sin permisos de administrador ni programas como LibreHardwareMonitor. Se mira primero qué se puede leer sin permisos; si hace falta un programa nuevo, se decide en la ficha.
- Las webs deciden qué cuentan: algunas no envían portada ni título. Entonces se ve el nombre del navegador.

## 15. Ajustes más completos

Los Ajustes de la tablet crecieron a trozos. Esta mejora los ordena y añade lo que falta.

### Qué se hará

- Versión de Compás al pie de Ajustes (hecho en la 0.8.2) y aviso si el PC tiene otra versión distinta.
- Secciones claras: Pantalla, Al tocar, Edición, Conexión y Acerca de.
- **Conexión**: nombre del PC, dirección y si la conexión es buena.
- **Aspecto**: tamaño de las teclas y si se ven los nombres debajo.
- **Acerca de**: versión, enlace a la guía y licencia.

### Criterios de aceptación

Se da por buena cuando:

- Ningún texto se mete debajo de su interruptor, en vertical ni en horizontal (arreglado en la 0.8.2)
- Cada ajuste nuevo se guarda y se ve igual al volver a abrir el panel

## Para más adelante

Ideas que salieron en la revisión y aún no tienen ficha:

- Volumen por app, por ejemplo Spotify más bajo que Discord
- Cambiar de lista según la app que tengas delante
- Cambiar la salida de sonido entre altavoces y auriculares
