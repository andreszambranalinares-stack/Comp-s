# 0005. Ayudante de AutoHotkey con órdenes cerradas

Fecha: 2026-11-29. Estado: aceptada.

## Contexto

La especificación pide AutoHotkey v2 para la entrada en Windows y prohíbe construir código juntando texto del usuario. Además, **Parar** tiene que responder en menos de 500 ms (CA-06) y un toque tiene que empezar en menos de 150 ms (CA-05).

## Decisión

- AutoHotkey v2 portátil y oficial se descarga con `npm run preparar` en `herramientas/autohotkey/`, comprobando su SHA-256 con el que publica GitHub. No se instala nada en Windows.
- Un único script, `servidor/ayudante/compas.ahk`, vive mientras Compás está abierto. Lee una orden por línea: un id, un nombre de orden de una lista cerrada (`pulsar`, `texto`, `clic`, `volumen`…) y los argumentos en hexadecimal UTF-8. Ningún argumento se interpreta como código.
- Teclas y programas se comprueban dos veces: Zod en Node y una lista permitida en el script.
- Las esperas (tiempo, ventana y pausas al escribir) las hace Node, no AutoHotkey: así **Parar** corta en el acto. Esperar una ventana pregunta cada 100 ms.
- El volumen y el micrófono usan la API de audio de Windows sobre el dispositivo predeterminado, y devuelven el estado real para los interruptores.
- Abrir una web usa `explorer.exe` con la dirección como argumento, sin shell.
- Al terminar, fallar o parar, el ayudante suelta modificadores, botones del ratón y las teclas mantenidas.

## Consecuencias

- Respuesta de 0,2 ms por orden con el ayudante ya abierto; el primer arranque tarda unos 160 ms.
- Windows no deja enviar teclas a ventanas abiertas como administrador si Compás no lo es. Desde la [0009](0009-acciones-de-windows-y-ventanas-elevadas.md), el paso falla con un aviso.
- Abrir programas y ejecutar scripts no se ejecutan todavía: llegan cuando el PC tenga editor propio (fase 4).

Actualizada por la [0009](0009-acciones-de-windows-y-ventanas-elevadas.md).
