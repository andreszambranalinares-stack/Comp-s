---
name: errores
description: Caza y corrige errores en Compás. Dos modos — «arreglar» (el usuario dice que algo no funciona: causa raíz, arreglo mínimo, prueba de regresión) y «revisar» (barrido de una zona o de todo el código para listar fallos por gravedad sin tocar nada). Úsala ante cualquier «no funciona», un error en consola, una prueba rota o cuando pidan revisar errores.
---

# Errores en Compás

## Camino de una pulsación (para localizar)

panel (`servidor/web/panel.js`) → protocolo y validación (`servidor/src/protocolo.ts`, `perfil.ts`, `pasos.ts`) → motor (`motor.ts`) → ayudante (`ayudante.ts` → `servidor/ayudante/compas.ahk`). Widgets y datos en vivo: buscar con `grep -rn widget servidor/src`.

## Modo arreglar

1. **Reproducir.** Con una prueba en `servidor/test/` (usa `AyudanteFalso`) o en Chromium real a tamaño de tablet. Si no se reproduce, dilo y pide al usuario los pasos exactos o el registro del Compás instalado (API `http://127.0.0.1:8444`, nunca AppData).
2. **Causa raíz** en una o dos frases, con archivo y línea. Si depende de Windows, AutoHotkey o Brave, cita la documentación.
3. **Arreglo mínimo.** Si choca con la especificación o una decisión, corrige el documento en el mismo cambio o pregunta si cambia lo que ve el usuario.
4. **Prueba de regresión** que falle sin el arreglo y pase con él. Si está dentro de `compas.ahk` y no se puede probar con el falso, explica cómo lo comprueba el usuario.
5. **Primos:** `grep` del mismo patrón en otros sitios.
6. `npm run comprobar` sin errores; si toca la interfaz, sigue con la skill `verificar`.

## Modo revisar

1. Acota la zona (la que diga el usuario o, si es «todo», por orden: `protocolo.ts`, `motor.ts`, `ayudante.ts`, `compas.ahk`, `app.ts`, `panel.js`).
2. Busca: promesas sin `catch`, errores tragados que acaban en «ok», carreras al reconectar, temporizadores sin limpiar, estados que no sobreviven a recargar, validaciones que faltan, diferencias entre lo que dice la especificación y lo que hace el código.
3. Pasa `npm run comprobar` y anota lo que falle.
4. No toques nada. Entrega la lista.

## Entrega

- Arreglar: **Fallo** · **Causa** (archivo:línea) · **Arreglo** · **Prueba** y resultado de `comprobar` · **Qué probar en la tablet** · **Otros fallos vistos**.
- Revisar: tabla gravedad (Alta/Media/Baja) | archivo:línea | qué pasa | cómo se reproduce | arreglo propuesto. Las Altas se ofrecen como versión 0.8.x de arreglos a la skill `hoja-de-ruta`.

## Límites

- `npm run prueba:real` solo con permiso explícito en el chat (pulsa teclas de verdad).
- Al ayudante real solo órdenes inofensivas (`ping`, `bloqueado`, `existe`).
- Una sola instancia: `npm run inicio` (datos en `datos-dev`).
- Sin commit: lo hace `publicar-version`.
