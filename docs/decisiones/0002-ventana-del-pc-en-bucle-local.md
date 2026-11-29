# 0002. La ventana del PC escucha solo en 127.0.0.1 y por HTTP

Fecha: 2026-11-29. Estado: aceptada.

## Contexto

El PC necesita una ventana para mostrar el código, revocar tablets y, más adelante, editar rutas y scripts. Si fuera la misma app HTTPS que usa la tablet, el navegador del PC tendría que confiar en la autoridad local, y cualquier fallo en la comprobación de «es el PC» expondría funciones que la tablet no debe tener.

## Decisión

Hay dos apps Fastify en el mismo proceso:

| App | Escucha en | Protocolo | Rutas |
| --- | --- | --- | --- |
| Panel | `0.0.0.0:8443` | HTTPS y WSS | Panel, emparejar, tiempo real |
| PC | `127.0.0.1:8444` | HTTP | `/` y `/api/pc/*` |

Las dos comprueban `Host` (contra DNS rebinding) y, en peticiones que cambian algo, `Origin` y la cabecera `X-Compas: 1` (contra webs maliciosas abiertas en el PC). La app del PC, además, rechaza cualquier dirección que no sea de bucle.

## Consecuencias

- La tablet no puede llegar a `/api/pc/*`: esas rutas ni existen en su app.
- HTTP sin cifrar es aceptable porque el tráfico no sale del PC.
- En la fase 4, el icono de la bandeja abrirá esta ventana.
