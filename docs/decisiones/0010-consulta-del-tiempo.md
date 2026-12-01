# 0010. Consulta del tiempo por internet

Fecha: 2026-12-01. Estado: borrador, se acepta al empezar la ficha [20](../tareas/20-el-tiempo.md).

## Contexto

Hasta ahora Compás no sale de la red de casa: la tablet habla con el PC y nada más. El widget del tiempo necesita datos de fuera. La especificación pide no usar recursos de terceros en tiempo de ejecución en la interfaz y no guardar datos personales de más.

## Decisión

- **Servicio**: Open-Meteo (`api.open-meteo.com` y `geocoding-api.open-meteo.com`). No pide clave ni cuenta y su uso no comercial es gratuito.
- **Quién consulta**: solo el servidor del PC. La tablet nunca habla con internet; recibe el dato por el socket como los otros widgets. Los iconos van incluidos.
- **Qué se manda**: latitud y longitud redondeadas a 2 decimales (unos 1 km) y los campos pedidos. Nada más: sin identificadores, sin nombre del PC.
- **Cuándo**: cada 15 minutos y solo mientras alguna tablet tenga un widget de tiempo a la vista. La geocodificación, una vez al elegir la ciudad.
- **Qué se acepta**: solo HTTPS a esos dos dominios, fijados en el código. Respuesta validada con Zod; si no cuadra o tarda más de 5 s, se descarta y se queda el último dato.
- **Sin widget de tiempo, cero peticiones.**

## Consecuencias

- Compás deja de ser solo de red local cuando se usa el widget del tiempo. README y especificación (§11) lo dicen.
- Si Open-Meteo cambia su API, el widget muestra el último dato y avisa; no afecta a nada más.
- La ciudad elegida se guarda en los ajustes del PC, no en el perfil exportable.
