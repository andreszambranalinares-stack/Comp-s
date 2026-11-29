# 03. Motor, pasos y seguridad de edición

Estado: hecha, falta probar en la tablet.

## Objetivo

Tocar una tecla en la tablet ejecuta su macro en el PC de verdad, con cola, **Parar** y avisos claros cuando algo falla.

## Contexto

- [§7 Macros](../especificacion.md#7-macros), [§11 Seguridad](../especificacion.md#11-seguridad) y [§12 Fallos](../especificacion.md#12-fallos-y-casos-límite).
- Decisión [0005](../decisiones/0005-ayudante-autohotkey.md).

## Alcance

- Ayudante de AutoHotkey y motor en Node (`servidor/src/motor.ts`, `pasos.ts`, `ayudante.ts`).
- Mensajes `press`, `probar`, `cancel` y `run.status` por WebSocket.
- Pasos: atajo, mantener y soltar, escribir texto (instantáneo, rápido o humano), ratón, multimedia, volumen y micrófono, abrir web, esperar tiempo, esperar ventana, enfocar o cerrar ventana y repetir.
- Interruptores de micrófono y volumen con el estado real de Windows.
- El panel refleja la cola, el progreso, los fallos y **Parar**.

Fuera del alcance: abrir programas y scripts (fase 4, con editor en el PC), detectar ventanas de administrador.

## Criterios de aceptación

| Código | Se cumple cuando | Cómo se comprueba |
| --- | --- | --- |
| CA-05 | El 95 % de los toques inicia la acción en menos de 150 ms | 100 toques por WSS en `fase3.test.ts` |
| CA-06 | **Parar** detiene en menos de 500 ms y suelta las teclas | `fase3.test.ts`, también con texto largo y esperando ventana |
| CA-10 | La tablet no puede crear ni cambiar rutas ni scripts | `fase2.test.ts` y `fase3.test.ts` |
| CA-14 | El registro no contiene el texto de las macros | `fase3.test.ts` |

Además se probó en el PC con teclas reales: escribir en un Bloc de notas y un atajo.

## Pendiente de probar en la tablet

- [ ] Una tecla con un atajo (por ejemplo, `Win + D` para el escritorio).
- [ ] Escribir un texto con tildes y «ñ» en un documento.
- [ ] Subir y bajar el volumen, y un interruptor de micrófono que muestre el estado real.
- [ ] Una macro con espera larga y tocar **Parar**.
- [ ] **Probar** desde el editor con la cuenta atrás de 3 s.
