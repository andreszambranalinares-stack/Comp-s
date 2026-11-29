# 10. Discord: silenciar y ensordecer con F13 a F24

Estado: hecha (0.7.0); falta el recorrido manual con Discord (CA-45 y CA-46). Sale de la [hoja de ruta](../hoja-de-ruta.md#10-discord-silenciar-y-ensordecer-con-f13-a-f24), revisada por el agente `mejoras`. No cambia ninguna decisión.

Para encargarla: «Implementa docs/tareas/10-discord-f13.md». La ficha está pensada para hacerse sin preguntar.

## Objetivo

Dos teclas que te silencian y te ensordecen en Discord aunque Discord esté detrás o minimizado, y un asistente que enlaza el atajo en Discord sin teclado físico.

## Contexto

- [§7 Macros](../especificacion.md#7-macros) (pasos «Atajo» e interruptores) y [§6 Teclas](../especificacion.md#teclas).
- Leer primero, en `servidor/web/panel.js`: `TECLAS`, `formPaso` (caso `shortcut`), `teclaNueva`, `altNueva`, `probar` y `cuentaAtras`, y el editor de tecla (`editorHTML`).
- No hace falta tocar el servidor: `teclaAhk` en `pasos.ts` y `TECLA_VALIDA` en `compas.ahk` ya aceptan F13 a F24.

## Por qué así

- El atajo de Discord para silenciarte (Ctrl+Mayús+M) solo funciona con Discord delante. Los atajos que se crean en «Ajustes de usuario › Atajos de teclado» funcionan con Discord detrás.
- F13 a F24 existen para Windows pero no en el teclado físico, así que no chocan con nada.
- El asistente no necesita código nuevo en el servidor: «Probar» un paso «Atajo F13» ya hace la cuenta de 3 s y manda la tecla. Como se toca en la tablet, Discord sigue delante en el PC mientras graba.

## Diseño

### 1. Teclas libres en el selector

En el selector de tecla de «Atajo» y «Mantener o soltar», F13 a F24 van en un grupo aparte (`<optgroup label="Teclas libres para atajos globales">`). F1 a F12 se quedan con las demás.

### 2. Plantillas de Discord en una tecla nueva

En el editor de una tecla nueva y vacía (sin pasos ni nombre), una fila «Empezar con una plantilla» con dos botones. Rellenan el borrador del editor; no se guarda nada hasta tocar **Guardar**.

| Plantilla | Tipo | Estado 0 | Estado 1 | Macro de cada estado |
| --- | --- | --- | --- | --- |
| Silenciar en Discord | Interruptor | «Silenciar», `lucide:mic` | «Activar micro», `lucide:mic-off`, rojo | Atajo F13 |
| Ensordecer en Discord | Interruptor | «Ensordecer», `lucide:headphones` | «Activar sonido», `lucide:headphone-off`, rojo | Atajo F14 |

Los cuatro iconos existen en `lucide-static` 1.72.0 (comprobado). Las plantillas son datos en una constante `PLANTILLAS` de `panel.js`, con la misma forma que una tecla (`teclaNueva()` más campos). La ficha 11 la convertirá en la galería, así que no se hace ningún mecanismo aparte.

### 3. Asistente «Enlazar con Discord»

En el formulario de un paso «Atajo» cuya tecla es F13 a F24 sin modificadores, un botón **Enlazar con Discord…** abre un diálogo:

1. En el PC, abre Discord › Ajustes de usuario › Atajos de teclado › Añadir un atajo.
2. En «Acción», elige activar o desactivar el silencio (o el ensordecimiento) y pulsa «Grabar atajo».
3. Toca **Enviar F13 ahora**. Compás cuenta 3 s y pulsa F13 en el PC. No toques el ratón del PC: Discord tiene que seguir delante.
4. Comprueba que Discord muestra el atajo y pulsa «Dejar de grabar».
5. Prueba la tecla con Discord minimizado.

**Enviar F13 ahora** llama a `probar()` con un paso «Atajo» de esa tecla, sin modificadores. El texto de `cuentaAtras` admite un mensaje propio: «Discord tiene que estar grabando el atajo».

Si Discord no graba la tecla, el diálogo ofrece **Usar Ctrl+Mayús+F13**: cambia el paso a esos modificadores y vuelve al punto 3.

### 4. El estado del interruptor

No cambia nada: Compás recuerda el último estado enviado y mantener pulsada la tecla lo corrige (§7, interruptores). El editor de la plantilla lo recuerda en su nota.

## Alcance

- `panel.js`: grupo de teclas libres, `PLANTILLAS`, fila de plantillas en el editor, diálogo del asistente y mensaje propio en `cuentaAtras`.
- `panel.css`, si la fila o el diálogo lo necesitan.
- Prueba de navegador nueva (por ejemplo, en `fluidez.test.ts` o en un archivo `discord.test.ts`).
- Especificación §7.

Fuera del alcance:

- La galería de plantillas (ficha 11).
- Leer de Discord si estás silenciado: necesitaría su RPC, con una aplicación registrada en Discord y su permiso.
- Silenciar el micrófono de Windows: ya lo hace el paso «Volumen y micrófono», y lo descartaste para Discord.

## Criterios de aceptación

| Código | Se cumple cuando | Cómo se comprueba |
| --- | --- | --- |
| CA-42 | F13 a F24 salen en el grupo «Teclas libres para atajos globales» del selector | Playwright: el `optgroup` tiene 12 opciones, de F13 a F24 |
| CA-43 | La plantilla «Silenciar en Discord» deja en el editor un interruptor con F13 en los dos estados y los iconos de micrófono | Playwright: tras **Guardar**, el perfil que llega al servidor tiene la tecla esperada |
| CA-44 | **Enviar F13 ahora** pulsa F13 en el PC tras 3 s | Playwright con `AyudanteFalso`: a los 3 s, `acciones()` contiene `pulsar  F13` y antes no |
| CA-45 | Con Discord minimizado, la tecla te silencia y te quita el silencio | Recorrido manual en el PC |
| CA-46 | El asistente consigue que Discord grabe F13 sin teclado físico | Recorrido manual en el PC |

Recorrido manual:

1. Crear «Silenciar en Discord» desde la plantilla y guardarla.
2. Hacer el asistente en Discord. Apuntar si grabó F13 o hubo que usar Ctrl+Mayús+F13.
3. Minimizar Discord y tocar la tecla dos veces: silencia y quita el silencio.
4. Lo mismo con «Ensordecer en Discord».
5. Si la ficha 09 aún no está hecha: con el Administrador de tareas delante, tocar la tecla y apuntar si Discord se silencia. El resultado decide si F13 a F24 se libran de la comprobación de ventana de administrador de la 09.

## Riesgos y preguntas

- **Que Discord grabe una tecla simulada**: sin verificar en este PC. Mandar F13 desde AutoHotkey para los atajos de Discord es habitual, pero Discord podría ignorar teclas marcadas como simuladas. Para eso está el plan B de Ctrl+Mayús+F13; si tampoco funciona, la ficha se queda en las plantillas y se apunta en la especificación.
- **Ensordecer también silencia**: en Discord, ensordecerte te silencia y, al quitarlo, vuelve el estado anterior. La tecla de silenciar puede quedar con el icono equivocado; se corrige manteniéndola pulsada.
- **Discord abierto como administrador** no recibe las teclas. Con la ficha 09, Compás lo avisa.
- **Nombres en Discord**: los textos de sus menús cambian entre versiones e idiomas. El asistente los describe sin citarlos al pie de la letra.

## Cambios en la especificación

- §7, debajo de la tabla de pasos: «F13 a F24 no existen en el teclado físico. Sirven para atajos globales de otros programas, por ejemplo silenciarte en Discord con Discord detrás. El editor las agrupa como «Teclas libres para atajos globales»».
- §14: CA-42 a CA-46.

## Al terminar

- [x] `npm run comprobar` sin errores.
- [x] Especificación al día.
- [x] Versión 0.7.0 y paquete, junto con los arreglos de la revisión de errores (lo pidió el usuario al publicar).
- [x] Commit en `main` con la identidad del usuario y el coautor de Claude.
- [ ] Qué tiene que probar el usuario: recargar el panel, crear las dos teclas desde la plantilla, hacer el asistente en Discord y usarlas con Discord minimizado.
