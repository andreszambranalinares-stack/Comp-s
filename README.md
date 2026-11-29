# Compás

Panel táctil de macros para controlar un PC con Windows desde una tablet TCL Tab 11. La tablet muestra teclas; al tocar una, el PC ejecuta la secuencia de pasos que le hayas dado. Todo ocurre en la WiFi de casa, sin cuentas ni nube.

La especificación completa está en [docs/especificacion.md](docs/especificacion.md).

## Estado

| Fase | Entrega | Estado |
| --- | --- | --- |
| 0 | Maqueta táctil con estilo y editor | Lista para revisar en la tablet |
| 1 | Servidor, certificado y emparejamiento | Pendiente |
| 2 | Listas, teclas, imágenes y edición | Pendiente |
| 3 | Motor, pasos y seguridad de edición | Pendiente |
| 4 | Importación, instalador y copias | Pendiente |

## Maqueta (fase 0)

Es una sola página HTML, sin servidor. Nada se envía al PC: el motor de macros está simulado y los cambios se guardan solo en el navegador donde la abras.

Para abrirla en la tablet, copia `maqueta/index.html` a la tablet y ábrela con Chrome. Si cambias `maqueta/compas.html`, vuelve a generar `index.html`:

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
- Ajustes del panel: pantalla encendida, atenuar, vibración, sonido, última lista y PIN de edición.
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
docs/especificacion.md   Especificación del producto
maqueta/compas.html      Código de la maqueta
maqueta/index.html       Maqueta lista para abrir (generada)
maqueta/empaquetar.mjs   Genera index.html a partir de compas.html
recursos/                Logo en SVG y PNG, con versión adaptable para Android
```
