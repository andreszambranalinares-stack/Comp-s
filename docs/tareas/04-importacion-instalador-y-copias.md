# 04. Importación, instalador y copias

Estado: hecha, falta instalar en el PC con doble clic y probar en la tablet.

## Objetivo

Compás se instala como un programa normal, arranca con Windows, guarda copias de seguridad solo y permite pasar listas entre equipos sin riesgo.

## Contexto

- [§6 Listas](../especificacion.md#6-listas-páginas-carpetas-y-teclas), [§11 Seguridad](../especificacion.md#11-seguridad) y [§13 Instalación y mantenimiento](../especificacion.md#13-instalación-y-mantenimiento).
- Decisión [0006](../decisiones/0006-instalador-y-bandeja.md).

## Alcance

- Exportar una lista a `.zip` con sus imágenes e importarla con ids nuevos. Las imágenes se vuelven a normalizar; hay límites contra archivos enormes.
- Las teclas importadas quedan **pendientes**: no se ejecutan hasta aprobarlas en la ventana del PC, que muestra lo que hace cada paso. La tablet no puede quitar esa marca.
- Copias: una diaria (se guardan 7), manuales, antes de restaurar y antes de actualizar. Restaurar recupera listas e imágenes y avisa a las tablets.
- Icono en la bandeja: abrir, parar macros, pausar, arrancar con Windows y salir. Vuelve a abrir Compás si se cierra.
- Paquete e instalador para el usuario de Windows, con vuelta atrás.

Fuera del alcance: editar «Abrir programa» y «Ejecutar script» desde el PC, GIF animados e icono del `.exe`.

## Criterios de aceptación

| Código | Se cumple cuando | Cómo se comprueba |
| --- | --- | --- |
| CA-07 | Reconecta en menos de 20 s tras recuperar la red | `fase4.test.ts`: corte de 25 s y vuelta en el navegador |
| CA-08 | 8 horas de uso sin bloqueos ni reinicios manuales | `npm run prueba:larga -- 480`. Hecho con 3 min: 1929 macros, 56 reconexiones, 0 fallos, memoria +0,3 MB, p95 6 ms |
| CA-09 | Exportar, borrar e importar recupera la lista y sus imágenes | `fase4.test.ts` y recorrido en Chromium |
| CA-11 | Una macro importada no corre sin aprobación en el PC | `fase4.test.ts` |

Instalador probado en una carpeta aparte: primera instalación con datos de desarrollo, actualización con copia previa, actualización rota con vuelta atrás y desinstalación.

## Pendiente de ti

- [ ] Doble clic en `dist\Compás\Instalar Compás.cmd` y aceptar traer los datos de desarrollo.
- [ ] Permitir Node.js en «Redes privadas» si Windows lo pregunta.
- [ ] Comprobar que la tablet sigue conectada sin volver a emparejar.
- [ ] Exportar una lista desde la tablet, importarla y aprobarla en la ventana del PC.
- [ ] Reiniciar el PC y ver que Compás arranca solo.
- [ ] Dejar `npm run prueba:larga -- 480` una noche, si quieres comprobar CA-08 entero.
