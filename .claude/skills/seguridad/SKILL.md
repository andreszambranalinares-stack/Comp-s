---
name: seguridad
description: Audita la seguridad de Compás contra sus reglas propias (emparejamiento, rutas soloTablet/soloPC, Origin y X-Compas, Zod, lista cerrada del ayudante, registros sin secretos) y contra OWASP y las dependencias. Úsala antes de cada versión que toque red, rutas, pasos o el ayudante, antes de hacer público el repositorio, o cuando pidan revisar seguridad.
---

# Seguridad de Compás

Compás ejecuta acciones en un PC desde la red de casa: un fallo aquí es grave. Audita, no arregla sin permiso.

## Alcance

Por defecto, lo cambiado desde la última versión: `git diff v$(node -p "require('./package.json').version")..HEAD --stat` (o el diff sin commit). Con «todo», el repositorio entero.

## Lista de comprobación

| # | Regla | Cómo se comprueba |
| --- | --- | --- |
| S1 | Sin emparejar no se lee ni ejecuta nada (CA-04) | Cada ruta de `servidor/src/app.ts` que dé datos o actúe pasa por `soloTablet` o `soloPC`. `grep -n "app\.\(get\|post\|put\|delete\|patch\)\|ws" servidor/src/app.ts` y revisar una a una |
| S2 | La tablet no llega a `/api/pc/*`; la ventana del PC solo en `127.0.0.1` | Rutas `/api/pc` con `soloPC`; `listen` del puerto 8444 en `127.0.0.1` |
| S3 | Lo que cambia algo exige `Origin` = `Host` y `X-Compas: 1` | Middleware aplicado a todos los métodos que no son GET |
| S4 | Todo lo que entra se valida con Zod | Mensajes WebSocket y cuerpos HTTP pasan por `protocolo.ts`/`perfil.ts`; sin `JSON.parse` directo hacia la lógica |
| S5 | Nunca se construye AutoHotkey ni PowerShell con texto del usuario | En `ayudante.ts` y `compas.ahk`: solo órdenes de la lista cerrada, argumentos en hexadecimal; buscar `Run`, `exec`, `spawn`, `shell: true` |
| S6 | Pasos peligrosos (programas, scripts, consolas, enlaces de app) solo desde el PC | Validación en el servidor, no solo en la interfaz |
| S7 | Sin secretos en registros (CA-14) | `grep -rn "console\.\|registro" servidor/src` cerca de token, código o texto de macro |
| S8 | Sin recursos de terceros en tiempo de ejecución | `grep -rn "https\?://" servidor/web` fuera de comentarios |
| S9 | Rutas de archivo e imágenes | Sin `..` ni rutas absolutas desde la red; tipos y tamaños de imagen limitados |
| S10 | XSS en el panel | Texto del usuario con `textContent`, no `innerHTML` |
| S11 | Dependencias | `npm audit --omit=dev`; cada aviso con su veredicto (afecta / no afecta y por qué) |
| S12 | Repositorio público | Sin rutas personales, tokens, certificados ni `datos-dev` en lo versionado: `git ls-files \| grep -i "crt\|key\|pem\|datos"` y `git grep -n "C:\\\\Users"` |

## Entrega

Tabla: regla | ✅/❌/⚠️ | evidencia (archivo:línea o salida) | riesgo real en una frase | arreglo propuesto. Al final, los ❌ por gravedad. Los arreglos los hace la skill `errores` (o el agente `bugs`) con prueba que demuestre que la regla se cumple. Lo que no se pueda comprobar aquí (Brave, cortafuegos de Windows), «sin verificar».
