# 0009. Acciones de Windows sin teclas y aviso de ventanas de administrador

Fecha: 2026-11-29. Estado: aceptada, implementada el 2026-11-30 (ficha [09](../tareas/09-acciones-de-windows.md)). Actualiza la [0005](0005-ayudante-autohotkey.md).

## Contexto

Windows no hace caso a Win+L ni a Ctrl+Alt+Supr simulados, y descarta sin error las teclas que se mandan a una ventana abierta como administrador. Compás decía «ok» en los dos casos, contra el principio «Nada silencioso». Además, el cuadro «Abrir» bloqueaba el ayudante, y las órdenes que Node ya había dado por fallidas se ejecutaban después.

## Decisión

- **Acciones de Windows** con su función de sistema, no con teclas: `LockWorkStation`, `SC_MONITORPOWER`, `SetSuspendState` y `Shutdown` sin forzar.
- **Suspender, reiniciar y apagar** solo en la pulsación larga o en teclas con confirmación, comprobado por el servidor al guardar y al ejecutar. Reiniciar y apagar esperan 10 s en Node y **Parar** lo cancela.
- **Win+L** se ejecuta como «Bloquear el PC». Ctrl+Alt+Supr se rechaza con aviso.
- **Ventana de administrador**: antes de mandar entrada, el ayudante lee `TokenElevation` del proceso de la ventana de delante. Si está elevado o no se puede leer, el paso falla con aviso. Soltar teclas nunca se comprueba.
- **Órdenes con caducidad**: cada orden lleva la hora límite y el ayudante descarta las vencidas.
- **El cuadro «Abrir»** se abre en un proceso de AutoHotkey aparte, de un solo uso.

## Consecuencias

- La frase de la 0005 «De momento la macro no lo detecta y no hace nada en esa ventana» deja de valer.
- Una tecla que apaga el PC no se puede lanzar con un toque corto, ni siquiera tras restaurar una copia.
- El formato de línea del ayudante cambia (campo `caduca`). Las pruebas reales lo cubren con una orden inofensiva.
- Si un programa protegido no deja leer su token, Compás podría avisar sin motivo. Se revisará si pasa.
- La comprobación también se aplica a F13-F24 y a las teclas multimedia. Si el recorrido de la ficha 10 demuestra que F13 llega a Discord con una ventana de administrador delante, se libran cambiando una línea de `compas.ahk` (`SIN_MIRAR_ELEVADA`).
- Suspender, reiniciar y apagar responden «ok» antes de llamar a Windows. Si Windows los rechaza después, ya no se puede avisar.
