# 0007. Iconos de Lucide y Simple Icons servidos por el PC y pintados con máscara

Fecha: 2026-11-29. Estado: aceptada.

## Contexto

La ficha 07 pide buscar entre todos los iconos de Lucide, poner logos de marcas y sacar el icono de un programa, todo sin internet. Hasta la 0.5 las teclas usaban 64 iconos dibujados a mano dentro de `panel.js`.

## Decisión

- **Paquetes:** `lucide-static` 1.72.0 (ISC) y `simple-icons` 16.37.0 (CC0), con versión exacta. Ninguno ejecuta scripts al instalarse. El paquete de instalación solo conserva sus SVG y sus datos.
- **Nombres:** la tecla guarda `lucide:<nombre>` o `marca:<slug>`. Los nombres antiguos se siguen aceptando y se traducen con `servidor/web/iconos-legado.json`. Al guardar una tecla desde el editor, se queda el nombre nuevo.
- **Validación:** el servidor solo acepta iconos que existen en los paquetes incluidos (`existeIcono` en `servidor/src/iconos.ts`).
- **Rutas:** `/iconos/v<lucide>-<simple-icons>/{lucide,marcas}/<nombre>.svg` y `/indice.json`, públicas como las fuentes y en caché para siempre: la versión va en la ruta.
- **Pintado:** `mask-image` con `background: currentColor`. El icono toma el color del texto de la tecla, así que el contraste automático sigue valiendo también con los logos.
- **Icono de un programa:** `servidor/ayudante/icono-programa.ps1`, con `IShellItemImageFactory` a 256 px y, si falla, el icono asociado de 32 px. Se guarda como imagen de la tecla (512 px, WebP).

## Consecuencias

- El panel no crea 2400 nodos de golpe: la rejilla del selector se pinta por tandas de 120.
- La búsqueda en español depende de `servidor/web/iconos-es.json`. Se amplía con lo que el usuario eche en falta.
- Los logos son marcas registradas. Compás solo los muestra en las teclas del usuario y lo avisa en el selector.
