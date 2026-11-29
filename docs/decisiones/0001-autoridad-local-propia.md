# 0001. Autoridad local propia en lugar de mkcert

Fecha: 2026-11-29. Estado: aceptada.

## Contexto

La especificación pedía mkcert para el certificado local. mkcert es un ejecutable aparte que además instala su autoridad en el almacén de Windows.

## Decisión

Compás genera su propia autoridad con node-forge la primera vez que arranca y firma con ella el certificado del servidor. La clave de la autoridad se queda en `%LOCALAPPDATA%\Compás\certificados` y nunca se sirve.

- La autoridad dura 10 años; el certificado del servidor, 2.
- Si cambia la IP del PC o faltan 30 días para que caduque, se firma otro certificado del servidor con la misma autoridad. La tablet no tiene que instalar nada de nuevo.
- La autoridad no se instala en Windows: la ventana del PC no la necesita (ver [0002](0002-ventana-del-pc-en-bucle-local.md)).

## Consecuencias

- Un ejecutable menos en el instalador y ningún cambio en el almacén de certificados de Windows.
- Se pierde la renovación que hace mkcert, pero Compás ya la hace sola.
- La tablet puede descargar el certificado de la autoridad desde el propio panel o recibirlo por USB. En ambos casos se compara la huella SHA-256 con la que muestra el PC.
