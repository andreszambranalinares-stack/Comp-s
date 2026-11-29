# 09. Acciones de Windows y fallos que no avisan

Estado: pendiente. Un primer intento del 2026-11-29 se paró antes de terminar y se descartó. Sale de la [hoja de ruta](../hoja-de-ruta.md#09-acciones-de-windows-y-fallos-que-no-avisan), revisada por el agente `mejoras`. Decisión: [0009](../decisiones/0009-acciones-de-windows-y-ventanas-elevadas.md).

Para encargarla: «Implementa docs/tareas/09-acciones-de-windows.md». La ficha está pensada para hacerse sin preguntar.

## Objetivo

Bloquear, apagar la pantalla, suspender, reiniciar o apagar el PC desde una tecla, sin depender de atajos que Windows ignora. Y que Compás deje de decir «ok» cuando Windows tira las teclas porque la ventana de delante es de administrador.

## Contexto

- [§7 Macros](../especificacion.md#7-macros), [§11 Seguridad](../especificacion.md#11-seguridad) y [§12 Fallos](../especificacion.md#12-fallos-y-casos-límite).
- Decisión [0005](../decisiones/0005-ayudante-autohotkey.md): órdenes cerradas, argumentos en hexadecimal y esperas en Node. Su consecuencia «la macro no detecta las ventanas de administrador» queda sustituida por la 0009.
- Leer primero: `servidor/ayudante/compas.ahk`, `servidor/src/ayudante.ts`, `motor.ts`, `pasos.ts`, `perfil.ts` (`revisar`), `app.ts` (mensaje `press` y `/api/pc/elegir`) y, en `servidor/web/panel.js`, `PASOS`, `COMUNES`, `validar`, `formPaso` y `dialogoAnadirPaso`.

## Situación actual

Comprobado en el código y en este PC:

| Fallo | Dónde | Efecto |
| --- | --- | --- |
| Win+L no bloquea | `compas.ahk`, orden `pulsar` | Windows reserva Win+L y Ctrl+Alt+Supr: no hace caso a pulsaciones simuladas. La tecla «Bloqueo» dice «ok» y no hace nada |
| Teclas a una ventana de administrador | `motor.ts` | Windows (UIPI) descarta la entrada sin dar error. Solo `enfocar` avisa (`no-se-pudo-enfocar`) |
| «Atajos comunes» ofrece «Bloquear el PC · Win+L» | `panel.js`, `COMUNES` | Crea un atajo que no funciona |
| El cuadro «Abrir» bloquea el ayudante | `app.ts`, `/api/pc/elegir` y `compas.ahk`, orden `elegir` | Mientras está abierto (hasta 10 min) el ayudante no lee órdenes. Node las da por fallidas a los 5 s, pero AutoHotkey las ejecuta todas cuando se cierra el cuadro |

El último fallo es el más peligroso con esta ficha: un «Apagar» que Node dio por fallido podría apagar el PC minutos después. Por eso sus dos arreglos van primero.

## Diseño

### 1. Arreglos previos del ayudante

- **Órdenes con caducidad.** Cada línea pasa a ser `id <TAB> caduca <TAB> orden <TAB> args…`. `caduca` es la hora límite en milisegundos desde 1970 (`Date.now() + esperaMs`), en decimal. El ayudante la compara con la suya (`GetSystemTimeAsFileTime`, el mismo reloj del sistema) y, si ya pasó, responde `error caducada` sin ejecutar nada.
- **El cuadro «Abrir» en su propio proceso.** La orden `elegir` sale de `compas.ahk` y pasa a `servidor/ayudante/elegir.ahk`, un script de un solo uso que Node lanza con `execFile` (`AutoHotkey64.exe /ErrorStdOut /CP65001 elegir.ahk <tipo>`, tiempo máximo 10 min). `tipo` es `programa` o `script`, validado con Zod y otra vez en el script. Escribe la ruta elegida en la salida estándar. `OpcionesApp` recibe `elegir?: (tipo) => Promise<string>`, para poder usar uno falso en las pruebas.

### 2. Paso nuevo «Windows»

Tipo `system`, datos `{ action }`. Se edita desde la tablet y desde el PC: no hace nada que el teclado no pueda hacer ya.

| Acción (`action`) | Qué hace | Orden del ayudante | Confirmación de la tecla | Cuenta atrás |
| --- | --- | --- | --- | --- |
| Bloquear el PC (`lock`) | `DllCall("LockWorkStation")` | `bloquear` | No hace falta | No |
| Apagar la pantalla (`screenoff`) | `PostMessage` a `HWND_BROADCAST` con `WM_SYSCOMMAND`, `SC_MONITORPOWER` y 2 | `apagar-pantalla` | No hace falta | No |
| Suspender (`sleep`) | `PowrProf\SetSuspendState(0, 0, 0)` | `suspender` | Obligatoria | No |
| Reiniciar (`restart`) | `Shutdown 2` | `reiniciar` | Obligatoria | 10 s |
| Apagar (`shutdown`) | `Shutdown 9` (apagar y cortar corriente) | `apagar` | Obligatoria | 10 s |

Reglas:

- **Nunca se fuerza.** Ni `Shutdown` con el valor 4 ni `shutdown.exe /f`: si un programa tiene algo sin guardar, Windows lo pregunta como siempre.
- **Responder antes de actuar.** `suspender`, `reiniciar` y `apagar` escriben su `ok`, esperan 500 ms (para que Node avise a la tablet) y después llaman a Windows. No se usa `SetTimer`: el bucle principal está bloqueado en `ReadLine` y el temporizador no saltaría hasta la orden siguiente. `SetSuspendState` no vuelve hasta que el PC despierta; las órdenes que lleguen mientras tanto caducan solas.
- **Cuenta atrás en Node.** Para reiniciar y apagar, el motor espera 10 s con `esperar()`, así que **Parar** (desde la tablet o desde la bandeja) la cancela como cualquier espera. El estado `ejecutando` de ese paso lleva el campo nuevo `cuentaAtras` (milisegundos) y el panel muestra «Apagando el PC en 10 s» con **Parar**. `OpcionesMotor.cuentaAtrasMs` (10 000 por defecto) permite acortarla en las pruebas.
- **Confirmación obligatoria.** Suspender, reiniciar y apagar solo pueden estar en la pulsación larga o en una tecla con confirmación «Mantener 1 s» o «Preguntar». Lo comprueba `revisar` en `perfil.ts` al guardar (también desde el PC; la comprobación va antes del `if (esPC) return null`) y otra vez el mensaje `press` en `app.ts`, porque restaurar una copia no pasa por `revisar`. El editor, al añadir uno de estos pasos a una tecla sin confirmación, le pone «Mantener 1 s» (o «Preguntar» si es un interruptor o tiene pulsación larga) y lo dice en un aviso.
- **Probar** desde el editor sí los ejecuta, después de la cuenta de 3 s. Reiniciar y apagar tienen además su cuenta de 10 s.

### 3. Atajos que Windows se reserva

- Un paso «Atajo» que sea exactamente Win+L se ejecuta con la orden `bloquear`. La tecla «Bloqueo» actual empieza a funcionar sin tocarla.
- Ctrl+Alt+Supr no se puede simular. El motor lo rechaza con el código `atajo-reservado` y el editor lo marca en rojo: «Windows no deja simular Ctrl+Alt+Supr. Para bloquear el PC usa el paso «Windows»».
- En «Atajos comunes», «Bloquear el PC» convierte el paso en «Windows › Bloquear el PC» en vez de poner Win+L.

### 4. Ventana de administrador delante

- Antes de mandar entrada, las órdenes `pulsar`, `abajo`, `texto`, `clic` y `rueda` miran la ventana de delante. `arriba`, `soltar` y `mover` no miran: soltar teclas tiene que intentarse siempre.
- Cómo: `GetForegroundWindow`, su proceso con `WinGetPID`, `OpenProcess` con `PROCESS_QUERY_LIMITED_INFORMATION` (0x1000), `OpenProcessToken` con `TOKEN_QUERY` y `GetTokenInformation` con `TokenElevation` (20).
  - Elevado: error `ventana-elevada`.
  - Si no se puede abrir el proceso o su token, también `ventana-elevada`: en la práctica es un proceso de SYSTEM o de otra cuenta, y Windows tampoco deja mandarle teclas.
  - Sin ventana delante: se manda la entrada.
  - Si el propio ayudante es administrador (`A_IsAdmin`), no se mira.
- Comprobado en este PC el 2026-11-29: un proceso no elevado lee `TokenElevation` de procesos elevados del mismo usuario (`DiscordSystemHelper`, `LEDKeeper2` y `MSI.True Color` dan 1) y `OpenProcess` falla con «acceso denegado» en los servicios de SYSTEM.
- Mensaje (código `ventana-elevada` en `MSG` de `motor.ts`): «La ventana de delante está abierta como administrador y Windows no deja mandarle teclas. Pon otra ventana delante o abre ese programa sin administrador». La propuesta decía «Cierra ese programa y ábrelo sin administrador», pero el Administrador de tareas de una cuenta de administrador no se puede abrir de otra forma.
- Si la ficha 10 ya está hecha, mira su recorrido: si Discord recibe F13 con una ventana de administrador delante, F13 a F24 sin modificadores quedan fuera de la comprobación (van a atajos globales, no a la ventana de delante).

### Órdenes del ayudante

Lista cerrada después de esta ficha. Todas las órdenes llevan el campo `caduca`.

| Orden | Argumentos (hexadecimal) | Cambio |
| --- | --- | --- |
| `bloquear` | Ninguno | Nueva |
| `apagar-pantalla` | Ninguno | Nueva |
| `suspender` | Ninguno | Nueva. Responde antes de actuar |
| `reiniciar` | Ninguno | Nueva. Responde antes de actuar |
| `apagar` | Ninguno | Nueva. Responde antes de actuar |
| `pulsar`, `abajo`, `texto`, `clic`, `rueda` | Los de siempre | Pueden fallar con `ventana-elevada` |
| `elegir` | — | Sale de `compas.ahk` y pasa a `elegir.ahk` |

Códigos de error nuevos: `caducada`, `ventana-elevada`, `atajo-reservado` (lo pone Node) y `windows-rechazo` (`LockWorkStation`, `SetSuspendState` o `Shutdown` devolvieron error, por ejemplo por una directiva).

## Alcance

- `compas.ahk`: campo `caduca`, órdenes nuevas, comprobación de ventana elevada y sin `elegir`.
- `elegir.ahk` nuevo, y `ayudante.ts` (`caduca` en cada línea y función para lanzar `elegir.ahk`).
- `pasos.ts` (`DatosPaso.system`, `NOMBRE_PASO`), `protocolo.ts` y `perfil.ts` (tipo `system` en las listas de tipos y regla de confirmación en `revisar`).
- `motor.ts`: paso `system`, Win+L, Ctrl+Alt+Supr, cuenta atrás, `cuentaAtras` en `Estado` y mensajes nuevos.
- `app.ts`: regla de confirmación en `press` y `/api/pc/elegir` con la función nueva.
- `panel.js`: paso «Windows» en un grupo propio de «Añadir paso», resumen y validación, confirmación automática, aviso de cuenta atrás con **Parar**, «Atajos comunes» y Ctrl+Alt+Supr marcado.
- `test/ayudante-falso.ts`: nada obligatorio (las órdenes nuevas devuelven `''`).
- Especificación y decisión 0009.

Fuera del alcance:

- **Mostrar el escritorio**, que estaba en la propuesta: Win+D ya funciona como atajo (probado en `npm run prueba:real`) y está en «Atajos comunes». Un paso propio no añade nada.
- Cerrar la sesión, hibernar y despertar el PC desde la tablet: la tablet no puede encender un PC suspendido (no hay Wake-on-LAN).
- Una ventana de cuenta atrás en el propio PC: el ayudante no procesa ventanas mientras espera órdenes. Desde el PC se cancela con «Parar macros» de la bandeja.
- Que la pestaña vieja del panel se recargue sola al actualizar el servidor (`hello` con versión): va a la ficha 12.

## Criterios de aceptación

| Código | Se cumple cuando | Cómo se comprueba |
| --- | --- | --- |
| CA-34 | Un atajo Win+L manda la orden `bloquear` y ninguna pulsación | `fase3.test.ts` con `AyudanteFalso`: `acciones()` es `['bloquear', 'soltar']` |
| CA-35 | Cada acción del paso «Windows» manda su orden y nada más | Prueba con `AyudanteFalso`, una por acción |
| CA-36 | Con una ventana de administrador delante, un atajo falla con el aviso y se sueltan las teclas | `AyudanteFalso` con `fallos.set('pulsar', 'ventana-elevada')`: estado `fallo`, mensaje nuevo y orden `soltar`. Recorrido manual con el Administrador de tareas delante |
| CA-37 | Suspender, reiniciar o apagar no se guardan ni se ejecutan en una tecla sin confirmación | `PUT /api/perfil` devuelve 400 desde la tablet y desde el PC. Un `press` sobre un perfil restaurado sin confirmación se rechaza |
| CA-38 | Reiniciar y apagar esperan la cuenta atrás y **Parar** la cancela sin mandar nada | `cuentaAtrasMs: 300`: el primer `ejecutando` lleva `cuentaAtras`; con `cancel` a los 100 ms el estado es `parada` y no hay orden `apagar` |
| CA-39 | Una orden caducada no se ejecuta | `npm run prueba:real`, con una orden inofensiva (`ping`) ya caducada: responde `error caducada` |
| CA-40 | Con el cuadro «Abrir» abierto, las macros siguen funcionando | `elegir` falso que no termina nunca y un `press` a la vez: el `press` acaba en `ok` |
| CA-41 | Ctrl+Alt+Supr se marca en el editor y el motor lo rechaza | Playwright en el editor y prueba del motor (`atajo-reservado`) |

Recorrido manual en el PC, con permiso del usuario y sin trabajo abierto:

1. La tecla «Bloqueo» actual bloquea el PC.
2. «Apagar la pantalla» la apaga, y vuelve a encenderse al mover el ratón.
3. Con el Administrador de tareas delante, un atajo falla con el aviso. Apuntar si una tecla multimedia también falla o si llega.
4. «Reiniciar», **Parar** a los 5 s: no pasa nada. Repetir desde la bandeja («Parar macros»).
5. Suspender y despertar con el botón del PC: la tablet reconecta sola (CA-07).
6. Reiniciar y apagar de verdad, una vez cada uno.

## Riesgos y preguntas

- **Apagar la pantalla** está sin verificar en este monitor: algunos se encienden en el acto por un movimiento mínimo del ratón. Si pasa, se apunta en la especificación y se deja la acción.
- **Directivas**: `DisableLockWorkstation` o una directiva de energía pueden impedir alguna acción. En este PC no hay ninguna (comprobado en el registro). Si Windows la rechaza, el paso falla con `windows-rechazo`.
- **Suspender con la hibernación activada**: en este PC lo está. `SetSuspendState(0, 0, 0)` suspende (S3). El problema conocido de que hiberne es de `rundll32 powrprof.dll,SetSuspendState`, que pasa mal los argumentos: no se usa.
- **Después de reiniciar**, Compás arranca con la sesión. Si Windows pide contraseña, la tablet sigue en «Reconectando» hasta que alguien entra.
- **Pestaña vieja**: un panel abierto antes de actualizar no conoce el tipo `system` y puede fallar al dibujar o guardar esa tecla. Hay que recargar la tablet después de actualizar.
- **Falsos positivos**: un juego con antitrampas protegido podría no dejar abrir su token y dar `ventana-elevada` aunque acepte teclas. Sin verificar. Si pasa, se trata como «no se sabe» y se manda la entrada.

## Cambios en la especificación

- §7, tabla de pasos: fila nueva «Windows · Bloquear, apagar la pantalla, suspender, reiniciar o apagar · Tablet y PC». Debajo, un párrafo con tres reglas: suspender, reiniciar y apagar piden confirmación o pulsación larga; reiniciar y apagar esperan 10 s y **Parar** lo cancela; nunca se fuerza el cierre de programas.
- §7, debajo de la tabla: «Windows se reserva Win+L y Ctrl+Alt+Supr. Compás ejecuta Win+L como «Bloquear el PC». Ctrl+Alt+Supr no se puede simular».
- §12: la fila «Ventana abierta como administrador» pasa a decir: «El paso falla: «La ventana de delante está abierta como administrador y Windows no deja mandarle teclas…»». Fila nueva: «Windows rechaza bloquear, suspender o apagar · El paso falla con la causa».
- §14: CA-34 a CA-41.
- Decisión 0005: añadir al final «Actualizada por la [0009](0009-acciones-de-windows-y-ventanas-elevadas.md)».

## Al terminar

- [x] `npm run comprobar` sin errores.
- [x] Especificación y decisiones al día.
- [x] No se sube la versión de `package.json` ni se genera el paquete: el usuario lo hará cuando haya probado 08, 09 y 10.
- [ ] Commit en `main` con la identidad del usuario y el coautor de Claude.
- [ ] Qué tiene que probar el usuario: recargar el panel en la tablet, la tecla «Bloqueo», un atajo con el Administrador de tareas delante y reiniciar con **Parar** a mitad.
