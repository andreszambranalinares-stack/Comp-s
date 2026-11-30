---
name: verificar
description: Comprueba de verdad que un cambio en Compás funciona antes de decir «listo» — npm run comprobar más un recorrido en Chromium real a tamaño de tablet, con consola y red. Úsala después de cualquier cambio de interfaz, protocolo o pasos, y siempre antes de pedir al usuario que pruebe en la tablet o de publicar una versión.
---

# Verificar un cambio

El usuario no quiere oír «ya está» y descubrir en la tablet que no funciona. Solo se dice que funciona lo que se ha visto funcionar.

## Pasos

1. **Qué comprobar.** `git status` y `git diff --stat`; de la ficha (`docs/tareas/NN-*.md`) saca los criterios de aceptación. Esa es la lista.
2. **Automático.** `npm run comprobar 2>&1 | tail -40`. Si falla, para aquí y enseña la salida.
3. **Navegador real.** Servidor de prueba con `AyudanteFalso` y datos temporales (como `servidor/test/captura.mjs`) o `npm run inicio` (una sola instancia, datos en `datos-dev`). Con Playwright (Chromium, `ignoreHTTPSErrors: true`, `hasTouch: true`) o las herramientas `chrome-devtools`:
   - Tablet horizontal 1333×800; también vertical 800×1333 si cambia el diseño.
   - Recorre el flujo como el usuario: tocar, mantener, arrastrar, editar, guardar, **recargar y ver que persiste**.
   - Consola sin errores; red sin peticiones fallidas; sin emparejar, nada responde (CA-04).
   - Capturas de los pasos clave en el directorio temporal de la sesión, nunca en el repositorio.
4. **Reglas visuales.** Teclas de 96 px como mínimo, objetivos táctiles de 48 px, tokens de color de la especificación §4, mensajes de error con causa y solución.
5. **Cerrar** el servidor y el navegador que hayas abierto.

## Entrega

1. Veredicto: «Listo para probar en la tablet», «Con fallos» o «No se pudo comprobar».
2. Tabla: comportamiento | ✅/❌/⚠️ | evidencia.
3. Fallos con pasos para reproducirlos (para la skill `errores`).
4. Lista corta para el usuario: solo lo que no se puede ver aquí (Brave Android real, teclas que llegan a Windows, instalador con rutas reales).

## Límites

- `npm run prueba:real` solo con permiso explícito en el chat.
- En la tablet la dirección es `https://192.168.1.131:8443`, nunca `localhost`. No leer AppData: API en `http://127.0.0.1:8444`.
