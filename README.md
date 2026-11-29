# Compás

Panel táctil de macros para controlar un PC con Windows desde una tablet TCL Tab 11. La tablet muestra teclas; al tocar una, el PC ejecuta la secuencia de pasos que le hayas dado. Todo ocurre en la WiFi de casa, sin cuentas ni nube.

La especificación completa está en [docs/especificacion.md](docs/especificacion.md).

## Estado

| Fase | Entrega | Estado |
| --- | --- | --- |
| 0 | Maqueta táctil con estilo y editor | Aprobada en el móvil, falta la tablet |
| 1 | Servidor, certificado y emparejamiento | Hecha, emparejada en la tablet |
| 2 | Listas, teclas, imágenes y edición | Hecha y probada en la tablet |
| 3 | Motor, pasos y seguridad de edición | Hecha y probada con Windows real |
| 4 | Importación, instalador y copias | Hecha e instalada |
| 5 | Editor de teclas en el PC, programas y scripts | Hecha e instalada |
| 6 | Fluidez al deslizar y arrastrar | Hecha, falta instalar la 0.7.1 y probarla en la tablet |
| 7 | Iconos de Lucide, logos de marcas e icono de programa | Hecha, falta instalar la 0.7.1 y probarla en la tablet |
| 10 | Discord: silenciar y ensordecer con F13 a F24 | Hecha, falta instalar la 0.7.1 y probarla con Discord |

## Instalar Compás

```sh
npm install
npm run preparar
npm run paquete
```

Después, doble clic en `dist\Compás\Instalar Compás.cmd`. Compás queda en la bandeja del sistema y arranca con Windows. Detalles en [dist/Compás/LEEME.txt](servidor/instalador/LEEME.txt).

## Arrancar Compás en desarrollo

Necesitas Node 22.13 o posterior.

```sh
npm install
npm run preparar
npm run inicio
```

`npm run preparar` descarga AutoHotkey v2 portátil (oficial, comprobado con su SHA-256) en `herramientas/`. Sin él, la tablet funciona pero las macros no se ejecutan.

La consola muestra la ventana del PC (`http://localhost:8444`), la dirección para la tablet y la ruta del certificado. La primera vez Windows pregunta si Node puede usar la red: permite solo **Redes privadas**.

En la tablet:

1. Instala el certificado `datos-dev/certificados/compas-autoridad.crt` (Ajustes › Seguridad › Más ajustes de seguridad › Instalar desde el almacenamiento › Certificado de CA).
2. Abre en Brave la dirección que muestra el PC, por ejemplo `https://192.168.1.131:8443`.
3. En el PC toca **Mostrar código** y escríbelo en la tablet.
4. En Brave: menú › **Añadir a la pantalla de inicio**.

Las fichas de cada tarea están en [docs/tareas](docs/tareas/) y las decisiones en [docs/decisiones](docs/decisiones/). Las instrucciones para agentes están en [CLAUDE.md](CLAUDE.md).

## Maqueta (fase 0)

Es una sola página HTML, sin servidor. Nada se envía al PC: el motor de macros está simulado y los cambios se guardan solo en el navegador donde la abras.

Para abrirla en la tablet, copia `maqueta/index.html` a la tablet y ábrela con Brave. Si cambias `maqueta/compas.html`, vuelve a generar `index.html`:

```sh
node maqueta/empaquetar.mjs
```

### Qué incluye

- Panel con barra lateral de listas (plegable), rejilla, páginas con deslizamiento y estado de conexión.
- Estados de pantalla: cargando, vacío, sin conexión, error y sin permiso.
- Vertical y horizontal, con la rejilla reordenada sin cambiar el orden de las teclas.
- Modo edición: marco azul, arrastrar para mover o intercambiar, soltar sobre otra lista o página, copiar, pegar, duplicar, borrar y deshacer o rehacer (50 cambios).
- Listas: crear, ajustar color y rejilla (solo se ofrecen las que caben con teclas de 96 px), duplicar, reordenar y borrar. Al reducir la rejilla, las teclas sobrantes pasan a páginas nuevas.
- Carpetas hasta 3 niveles con tecla **Volver** fija.
- Editor de tecla: tipo (macro, interruptor, carpeta, ir a lista), nombre, posición del texto, color con contraste automático, iconos e imagen propia con recorte, zoom y ajuste.
- Pasos: atajo (con grabación desde teclado y lista de atajos comunes), mantener o soltar tecla, escribir texto, ratón, multimedia, volumen y micrófono, abrir web, esperar tiempo o ventana, enfocar o cerrar ventana y repetir. Validación con mensajes concretos.
- Abrir programas y ejecutar scripts aparecen bloqueados: «Esto solo se puede editar desde el PC».
- Probar con cuenta atrás de 3 s, pulsación larga, confirmación (mantener 1 s o preguntar), interruptores de dos estados, cola de hasta 5 macros y botón **Parar**.
- Ajustes del panel: pantalla completa, pantalla encendida, atenuar, vibración, sonido, última lista y PIN de edición.
- Pensada para Brave en la tablet: deslizar hacia abajo no recarga la página y mantener pulsado no abre el menú del navegador.
- Pantalla de emparejamiento con caducidad de 2 min y 5 intentos (código de la maqueta: `482913`).
- En **Ajustes › Solo en la maqueta** puedes simular sin conexión, reconexión, PC bloqueado, fallo de un paso, «toda edición solo desde el PC», cargar listas de ejemplo o volver al estado de fábrica.

### Diferencias con la versión final

- Las fuentes se cargan de Google Fonts; la versión final las incluye con Fontsource.
- Los iconos son una muestra dibujada a mano. La final usa Lucide completo, Simple Icons y el icono del `.exe`.
- Las imágenes se guardan a 256 px en el navegador. La final las convierte a 512 px en el PC.
- No hay importar ni exportar `.zip`, imagen de lista, GIF animados ni conflictos de edición entre dispositivos.

### Qué revisar en la tablet

- [ ] Las teclas se leen bien a un brazo de distancia y el tamaño de 5 × 3 te parece cómodo.
- [ ] El toque se nota al instante (escala y vibración).
- [ ] Crear una tecla de principio a fin se entiende sin ayuda.
- [ ] Arrastrar teclas funciona con el dedo sin mover nada por accidente.
- [ ] Deslizar entre páginas no se confunde con tocar una tecla.
- [ ] La pantalla se mantiene encendida, o el aviso explica qué ajuste de Android cambiar.
- [ ] Los colores y el contraste te convencen, también con imágenes propias.

## Estructura

```text
CLAUDE.md                Guía para agentes: reglas, comandos y estructura
docs/especificacion.md   Especificación del producto
docs/tareas/             Una ficha por tarea, con plantilla
docs/decisiones/         Decisiones que cambian la especificación
servidor/src/            Servidor (Node y TypeScript)
servidor/web/            Panel de la tablet y ventana del PC
servidor/test/           Pruebas
maqueta/compas.html      Código de la maqueta
maqueta/index.html       Maqueta lista para abrir (generada)
maqueta/empaquetar.mjs   Genera index.html a partir de compas.html
recursos/                Logo en SVG y PNG, con versión adaptable para Android
```
