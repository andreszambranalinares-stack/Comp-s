# 0003. El panel real nace de la maqueta, sin Svelte

Fecha: 2026-11-29. Estado: aceptada.

## Contexto

La especificación proponía Svelte y Vite para la interfaz. La maqueta de la fase 0, ya aprobada, está escrita en HTML, CSS y JavaScript sin dependencias y cubre casi todo el panel: rejilla, carpetas, edición, editor de tecla, pasos, recorte de imágenes y ajustes.

## Decisión

El panel real (`servidor/web/panel.html`, `panel.css` y `panel.js`) parte del código de la maqueta, con estos cambios:

- Las listas se leen y guardan en el PC; en el navegador solo quedan los ajustes de esa tablet.
- La conexión es la real (WSS) y se reconecta con esperas de 1 a 15 s.
- Las imágenes se recortan a 512 px y se suben al PC, que las normaliza con sharp.
- Desaparecen las listas de ejemplo, la pantalla de emparejar simulada y los controles «Solo en la maqueta».
- El motor sigue simulado hasta la fase 3, y el panel lo avisa la primera vez que se toca una tecla.

La maqueta (`maqueta/`) se queda como estaba, como registro de lo aprobado.

## Consecuencias

- Lo que se aprobó en el móvil es exactamente lo que se ve en la tablet.
- No hay paso de compilación: el servidor sirve los archivos tal cual.
- `panel.js` es un archivo grande. Si crece mucho en la fase 3, se dividirá en módulos ES nativos, que no necesitan compilar.
