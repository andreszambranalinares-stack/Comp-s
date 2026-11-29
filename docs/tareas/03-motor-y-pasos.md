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

Además hay pruebas con Windows de verdad (`npm run prueba:real`): escriben en un Bloc de notas propio y comprueban el resultado leyendo Windows. Hay que lanzarlas sin tocar el teclado ni el ratón (unos 20 s).

## Fallos encontrados al probar con Windows de verdad (2026-11-29)

- **Win + D solo pulsaba la D.** AutoHotkey suelta los modificadores entre dos `Send`, y Win y la D iban en órdenes distintas. Ahora cada atajo es un único `Send` con `{Blind}`.
- **Las letras salían siempre en mayúscula.** `{D}` añade Mayús en AutoHotkey; ahora se envían en minúscula.
- **El texto podía llevar basura al final.** El búfer decodificado no terminaba en cero; ahora sí.
- **El ratón acababa en otra pantalla con varios monitores.** `MouseMove` con SendInput normaliza respecto a la pantalla principal; ahora se usa `SetCursorPos` y se admiten coordenadas negativas.
- Las pruebas reales no usan Ctrl + A: en el Bloc de notas en español es «Abrir» (seleccionar todo es Ctrl + E). Ojo con esto al crear macros: los atajos de los programas dependen del idioma.

- **Un error inesperado abría un cuadro de AutoHotkey en el escritorio.** Ahora el ayudante se cierra en silencio y Node lo vuelve a abrir.

Resultado de `npm run prueba:real` el 2026-11-29: 14 de 14 (texto con tildes y símbolos, velocidades, atajos de 2 y 3 teclas, Win + R, Win + D, mantener y soltar, volumen, micrófono, ratón, ventanas y Parar).

## Pendiente de probar en la tablet

- [ ] Una tecla con un atajo (por ejemplo, `Win + D` para el escritorio).
- [ ] Escribir un texto con tildes y «ñ» en un documento.
- [ ] Subir y bajar el volumen, y un interruptor de micrófono que muestre el estado real.
- [ ] Una macro con espera larga y tocar **Parar**.
- [ ] **Probar** desde el editor con la cuenta atrás de 3 s.
