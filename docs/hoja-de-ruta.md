# Hoja de ruta: mejoras 08 a 13

Propuesta del 2026-11-29, después de la versión 0.6.0. Sale de lo que pediste y de una revisión del código, la documentación, tu perfil real y el registro del Compás instalado. Cada mejora se convertirá en su ficha (`docs/tareas/NN-nombre.md`, con la [plantilla](tareas/plantilla.md)) cuando la apruebes: aquí está qué se hará y por qué, y los detalles técnicos finos irán en la ficha.

## Resumen

Seis mejoras, ordenadas por lo que más falta hace hoy:

| N.º | Mejora | Qué ganas | Esfuerzo |
| --- | --- | --- | --- |
| [08](#08-abrir-apps-y-elegir-navegador) | Abrir apps y elegir navegador | Abrir Claude, Spotify o cualquier app instalada, y cada web en el navegador que quieras | Medio |
| [09](#09-acciones-de-windows-y-fallos-que-no-avisan) | Acciones de Windows y fallos que no avisan | Bloquear el PC de verdad, suspender o apagar, y que Compás avise cuando Windows ignora una tecla | Medio |
| [10](#10-discord-silenciar-y-ensordecer-con-f13-a-f24) | Discord: silenciar y ensordecer con F13 a F24 | Silenciarte y ensordecerte en Discord desde la tablet, con Discord en segundo plano | Pequeño |
| [11](#11-atajos-dentro-de-una-app-y-galería-de-teclas) | Atajos dentro de una app y galería de teclas | Hacer acciones de una app concreta y crear teclas útiles en dos toques | Medio |
| [12](#12-deuda-y-lo-prometido) | Deuda y lo prometido | Que todo lo que dice la especificación exista de verdad | Medio |
| [13](#13-readme-y-presentación-del-proyecto) | README y presentación del proyecto (hecha) | Un README de GitHub cuidado, con capturas de ejemplo | Pequeño |

Orden recomendado: 08, 09, 10, 11, 12 y 13. Las tres primeras arreglan cosas que hoy no funcionan, y la 11 se apoya en ellas. Ninguna necesita instalar programas nuevos: se hacen con lo que ya traen Windows, AutoHotkey y Node.

Descartado por ahora:

- **OBS**: no lo usas
- **Silenciar el micrófono de Windows para Discord**: prefieres el atajo de Discord

## 08. Abrir apps y elegir navegador

Abrir cualquier app instalada, también las de la Microsoft Store, y cada web en el navegador que elijas.

### Qué pasa hoy

Cuatro problemas, todos comprobados en este PC:

- **Las apps de la Store no tienen `.exe` accesible**: Claude y Spotify están instaladas así. Windows las guarda en una carpeta protegida y las abre con un identificador como `SpotifyAB.SpotifyMusic_zpdnekdrzrea0!Spotify`. El paso «Abrir programa» solo acepta rutas, así que no puede con ellas.
- **«Abrir web» usa siempre el navegador predeterminado**: no hay forma de decir «esta, en Opera GX».
- **Los argumentos se pierden sin avisar**: pasa si lo que se abre no es un `.exe` (un acceso directo, un `.bat` o un documento).
- **En el PC aparece «Solo desde el PC»**: en la 0.5 instalada, la pestaña «De un programa» lo muestra siempre (ya está corregido en la 0.6). Además, si abres el panel en el PC desde `https://…:8443`, Compás te trata como una tablet. Para editarlo todo hay que entrar por la ventana del PC (`http://localhost:8444` › «Editar teclas»).

### Qué se hará

Tres cosas nuevas y dos arreglos:

1. **Paso nuevo «Abrir app»**: un buscador con todas las apps del menú Inicio, también las de la Store (229 en este PC). Cada app se ve con su icono. Al elegirla, la tecla toma su nombre y su icono si aún no tenía. Se abre igual que desde el menú Inicio, así que vale para Claude, Spotify, Discord o Steam.
2. **«Abrir web» con navegador**: un selector con los navegadores que Windows tiene registrados. Hoy son Opera GX, Brave y Chrome; Edge solo aparece si sigue instalado. «Predeterminado» sigue siendo la opción por defecto. Si el navegador lo admite, se puede abrir en ventana nueva o en modo incógnito.
3. **Enlaces de apps, solo desde el PC**: direcciones como `spotify:`, `discord:`, `steam://` o `ms-settings:`, que abren una parte concreta de una app o de Ajustes. Solo se admiten esquemas de una lista cerrada.
4. **Arreglo de argumentos**: si un paso «Abrir programa» tiene argumentos y lo que se abre no es un `.exe`, el editor lo avisa en vez de perderlos.
5. **Arreglo del panel en el PC**: si abres el panel en el propio PC por `:8443`, un aviso te ofrece ir a la ventana del PC.

En el editor, «Añadir paso» › «Abrir app» muestra un buscador («spo» encuentra Spotify) con una rejilla de iconos. En «Abrir web» aparece «Abrir con: Predeterminado · Opera GX · Brave · Chrome».

### Decisión que necesito de ti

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

- **Win+L no bloquea**: Windows se reserva Win+L (y Ctrl+Alt+Supr) y no hace caso a las pulsaciones simuladas. Tu tecla «Bloqueo» no hace nada.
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

2. **Win+L vuelve a funcionar**: si un atajo es exactamente Win+L, Compás bloquea el PC con la orden de Windows. Tu tecla actual empieza a funcionar sin tocarla.
3. **Aviso de ventana de administrador**: antes de pulsar teclas, el ayudante mira si la ventana de delante es de administrador. Si lo es, el paso falla con este mensaje: «Windows no deja mandar teclas a una ventana de administrador. Cierra ese programa y ábrelo sin administrador».
4. **«Bloquear el PC» en «Atajos comunes»**: pasa a crear el paso «Windows › Bloquear».

### Criterios de aceptación

Se da por buena cuando:

- La tecla «Bloqueo» actual bloquea el PC
- Con el Administrador de tareas delante, un atajo falla con el aviso en vez de decir «ok»
- Apagar y reiniciar no se lanzan con un toque corto

### Riesgos

Dos cosas que vigilar:

- **Pruebas**: apagar y reiniciar se prueban a mano y con tu permiso. Las pruebas automáticas usan el ayudante falso.
- **Directivas de empresa**: pueden desactivar algunas acciones de Windows. Si Windows las rechaza, Compás lo avisa.

## 10. Discord: silenciar y ensordecer con F13 a F24

Dos teclas que te silencian y te ensordecen en Discord aunque Discord esté en segundo plano.

### Qué pasa hoy

El atajo de Discord para silenciarte (Ctrl+Mayús+M) solo funciona con Discord delante. Para que funcione en segundo plano hay que crear un atajo global en Discord, y hoy Compás no ayuda a hacerlo.

### Por qué F13 a F24

Las teclas F13 a F24 existen para Windows pero no en tu teclado físico, así que nunca chocan con nada, y Compás ya sabe pulsarlas. Tu HyperX QuadCast 2 tiene su propio botón de silencio; esta mejora sirve para silenciarte y ensordecerte dentro de Discord desde la tablet.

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
3. **Estado del interruptor**: Compás recuerda si te silenció. Si te silencias desde Discord o desde el ordenador, mantener pulsada la tecla corrige el estado (esto ya existe).
4. **Teclas libres en el editor de atajos**: F13 a F24 aparecen agrupadas como «Teclas libres para atajos globales».

### Criterios de aceptación

Se da por buena cuando:

- Con Discord minimizado, la tecla te silencia y te quita el silencio
- El asistente consigue que Discord grabe F13 sin teclado físico

### Riesgos

Dos cosas que vigilar:

- **Versiones de Discord**: si alguna no graba F13, el asistente propone Ctrl+Mayús+F13 y Ctrl+Mayús+F14.
- **Discord como administrador**: en ese caso no recibe las teclas. Lo avisa la mejora 09.

## 11. Atajos dentro de una app y galería de teclas

Hacer acciones de una app concreta sin tenerla delante, y crear teclas desde plantillas en vez de desde cero.

### Qué pasa hoy

Para hacer algo en una app concreta hay que encadenar a mano «Enfocar ventana», «Atajo» y volver a donde estabas. Además, cada tecla se crea desde cero.

### Qué se hará

Un paso nuevo y una galería:

1. **Paso nuevo «Atajo en una app»**: eliges la app (de la lista de la mejora 08) y el atajo. Compás pone la app delante, o la abre si no está abierta y lo has marcado. Luego pulsa el atajo y vuelve a la ventana donde estabas.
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

Las apps de la Store hechas con UWP comparten proceso, y es difícil encontrar su ventana. Se prueba con las que usas: Spotify, Discord, Claude y los navegadores.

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
- **Capturas de ejemplo, nunca de tus datos**: un perfil de demostración con teclas inventadas («Silenciar», «Música», «Captura») e iconos de Lucide. Playwright saca las capturas a tamaño de tablet: panel, modo edición, editor de tecla, selector de iconos y ventana del PC. Se regeneran en cada versión.
- **GIF corto**: deslizar entre páginas y pulsar una tecla.
- **Referencias de diseño**, que se descargan al hacer la ficha:
  - [Best-README-Template](https://github.com/othneildrew/Best-README-Template), para la estructura y las secciones
  - [awesome-readme](https://github.com/matiassingers/awesome-readme), con ejemplos de READMEs bien hechos

### Criterios de aceptación

Se da por buena cuando:

- El README se ve bien en GitHub, en tema claro y en oscuro
- Ninguna captura contiene datos reales tuyos
- `npm run capturas` regenera todas las imágenes

## Para más adelante

Ideas que salieron en la revisión y aún no tienen ficha:

- Volumen por app, por ejemplo Spotify más bajo que Discord
- Cambiar de lista según la app que tengas delante
- Teclas con datos en vivo: hora, uso de CPU o canción que suena
- Cambiar la salida de sonido entre altavoces y auriculares
