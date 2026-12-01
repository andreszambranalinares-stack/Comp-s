# 05. Editor de teclas en el PC

Estado: hecha, falta instalar la 0.5.0 y probarla.

## Objetivo

Crear y editar listas, teclas y macros desde el navegador del PC, más cómodo que la tablet, y que los cambios aparezcan al momento en la tablet. En el PC también se crean los pasos que abren programas y ejecutan scripts.

## Alcance

- La ventana del PC (`http://localhost:8444`) tiene el botón **Editar teclas**, que abre el mismo panel de la tablet (`/panel.html`).
- El panel en el PC no necesita emparejar: basta con que la petición venga del propio equipo. Usa WebSocket sin cifrar porque no sale del PC ([decisión 0002](../decisiones/0002-ventana-del-pc-en-bucle-local.md)).
- Pasos **Abrir programa, archivo o carpeta** y **Ejecutar script** (PowerShell o AutoHotkey), con **Examinar…**, que abre el cuadro «Abrir» de Windows por encima de todo.
- Ejecución sin shell: los programas reciben sus argumentos separados como en Windows; documentos, accesos directos y carpetas se abren con `explorer.exe`; los scripts se esperan y **Parar** los corta.
- Puerto fijo: Compás siempre intenta el 8443. Si está ocupado usa otro solo durante esa sesión y avisa; ya no se guarda (antes una instalación cambió la dirección de la tablet). El instalador cierra primero el icono de la bandeja y espera a que el puerto quede libre.

## Criterios de aceptación

| Código | Se cumple cuando | Cómo se comprueba |
| --- | --- | --- |
| CA-10 | La tablet no puede crear ni cambiar rutas ni scripts, aunque sí ejecutar los que creó el PC | `fase5.test.ts` |
| — | Una tecla creada en el navegador del PC llega a la tablet | Recorrido en Chromium en `fase5.test.ts` |

## Recorrido manual

- [ ] Instalar `dist\Compás\Instalar Compás.cmd` (0.5.0). La tablet vuelve al 8443 y sigue emparejada.
- [ ] En la ventana del PC, **Editar teclas**, crear una tecla con **Abrir programa** y **Examinar…**, y tocarla en la tablet.
