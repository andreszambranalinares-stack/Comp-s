# 0006. Instalador con PowerShell y bandeja con AutoHotkey

Fecha: 2026-11-29. Estado: aceptada.

## Contexto

La especificación pide un instalador para Windows con el servidor, Node y el ayudante incluidos; un icono en la bandeja (abrir, emparejar, parar macros, pausar y salir); arranque con la sesión; copia antes de actualizar y vuelta atrás si falla.

## Decisión

- **Bandeja:** `servidor/ayudante/bandeja.ahk`, con el mismo AutoHotkey que ya va incluido. Arranca Node sin ventana, lo vuelve a abrir si se cae (como mucho 5 veces en 5 minutos) y habla con la ventana del PC por `127.0.0.1` con las mismas cabeceras que el navegador. No hace falta compilar nada.
- **Paquete:** `npm run paquete` crea `dist/Compás/` y un `.zip` con Node portátil oficial (SHA-256 comprobado), las dependencias de producción, AutoHotkey y los scripts.
- **Instalador:** `Instalar Compás.cmd` → `instalar.ps1`. Instala para el usuario actual, sin administrador: programa en `%LOCALAPPDATA%\Programs\Compás`, datos en `%LOCALAPPDATA%\Compás`, accesos en el menú Inicio y en Inicio de Windows. Antes de actualizar hace una copia (`--solo-copia antes-de-actualizar`), guarda la versión anterior y vuelve a ella si la nueva no arranca.
- **Desinstalar:** desde el menú Inicio. Pregunta si conservar los datos y explica cómo quitar el certificado de la tablet.

## Consecuencias

- Sin herramientas extra (Inno Setup, compilador de AutoHotkey) y todo legible.
- No es un `.exe` firmado: Windows SmartScreen no interviene con un `.cmd`, pero tampoco hay entrada en «Aplicaciones instaladas». Si hiciera falta, se puede pasar a Inno Setup más adelante.
- La app de Claude para Windows redirige lo que sus procesos escriben en AppData. Por eso el instalador se prueba con `-Raiz <carpeta> -SinAccesos -Si`, y la instalación real la hace el usuario con doble clic.
