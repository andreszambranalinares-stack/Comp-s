# 01. Servidor, certificado y emparejamiento

Estado: hecha.

## Objetivo

La tablet se empareja con el PC una sola vez, con un código de 6 cifras, y a partir de ahí se conecta sola por HTTPS y WSS. Sin emparejar no ve ni hace nada.

## Contexto

- [§3 Primera vez](../especificacion.md#primera-vez), [§9 Arquitectura](../especificacion.md#9-arquitectura), [§10 Protocolo](../especificacion.md#10-datos-y-protocolo) y [§11 Seguridad](../especificacion.md#11-seguridad).
- Decisiones [0001](../decisiones/0001-autoridad-local-propia.md) y [0002](../decisiones/0002-ventana-del-pc-en-bucle-local.md).

## Alcance

- Servidor Fastify con dos apps: panel HTTPS en la red local y ventana del PC en `127.0.0.1`.
- Autoridad local y certificado del servidor, que se renueva solo si cambia la IP o va a caducar.
- Código de emparejamiento: 2 minutos, 5 intentos, un solo uso.
- Token por tablet en galleta `HttpOnly`, `Secure` y `SameSite=Strict`, guardado como hash en SQLite.
- Revocar desde el PC cierra la conexión de esa tablet al momento.
- Comprobación de `Host`, `Origin` y cabecera `X-Compas`.
- Panel mínimo: emparejar, estado de conexión con reintentos de 1 a 15 s y pantalla encendida.
- Puerto 8443 o el siguiente libre, recordado en `ajustes.json`.

Fuera del alcance: listas y teclas (fase 2), motor de macros (fase 3), icono en la bandeja e instalador (fase 4).

## Criterios de aceptación

| Código | Se cumple cuando | Cómo se comprueba |
| --- | --- | --- |
| CA-04 | Sin emparejar no se lee ni se ejecuta nada | `servidor/test/fase1.test.ts` |

## Lecciones

- Chrome y Brave rechazan un `PrintableString` con tildes (`ERR_SSL_SERVER_CERT_BAD_FORMAT`) aunque Node y OpenSSL lo acepten. Los nombres del certificado van como `UTF8String` y hay una prueba que lo vigila.
- La app de Claude para Windows redirige lo que se escribe en `AppData`. Por eso `npm run inicio` guarda en `datos-dev/`.
- En la tablet no sirve `localhost`: hay que usar la IP del PC.

## Pendiente de probar en la tablet

- [x] Instalar el certificado y abrir la dirección en Brave sin avisos (2026-11-29).
- [x] Emparejar con el código del PC (2026-11-29).
- [ ] Añadir a la pantalla de inicio y abrirla a pantalla completa.
- [ ] Apagar y encender la WiFi: vuelve a «Conectado» en menos de 20 s.
- [ ] La pantalla no se apaga mientras Compás está abierto.
