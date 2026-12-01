# 20. El tiempo

Estado: pendiente (0.8.12). Sale de la [hoja de ruta](../hoja-de-ruta.md#20-el-tiempo). Antes de empezar, aceptar la decisión [0010](../decisiones/0010-consulta-del-tiempo.md).

## Objetivo

Un widget que enseña la temperatura y un dibujo del cielo (sol, nubes, lluvia, nieve, tormenta, niebla) de la ciudad elegida.

## Contexto

- Decisión [0010](../decisiones/0010-consulta-del-tiempo.md): cómo y cuándo sale el PC a internet.
- Decisión [0007](../decisiones/0007-iconos-con-mascara.md): iconos con máscara, incluidos en el proyecto.
- Ficha [14](14-widgets.md): lecturas por el socket solo mientras un widget visible las pide. Ficha [15](15-ajustes.md): Ajustes.

## Alcance

- Tipo de widget nuevo `tiempo`. 1×1: temperatura e icono. 2×1: además máxima y mínima. 2×2: además las próximas 6 horas.
- Ajustes › Tiempo: buscar la ciudad por nombre (una consulta de geocodificación), elegir una de la lista y guardar nombre, latitud y longitud redondeadas a 2 decimales. Grados en °C.
- El PC consulta cada 15 minutos, solo con algún widget de tiempo a la vista, con tiempo de espera de 5 s. Guarda el último dato y su hora.
- Códigos del tiempo (WMO) traducidos a un conjunto cerrado de iconos de día y de noche.
- Respuesta validada con Zod; si no cuadra, se descarta.

Fuera del alcance:

- Avisos de lluvia, mapas o varias ciudades a la vez.

## Criterios de aceptación

| Código | Se cumple cuando | Cómo se comprueba |
| --- | --- | --- |
| CA-73 | Sin widgets de tiempo visibles, el servidor no hace ninguna petición a internet | Prueba de servidor con `fetch` sustituido |
| CA-74 | Sin red, el widget enseña el último dato con su hora y no hay errores | Prueba de servidor y de navegador |
| CA-75 | Una respuesta con forma inesperada se descarta sin romper nada | Prueba de servidor |
| CA-76 | Con una ciudad elegida, el widget enseña temperatura e icono en menos de 5 s | Recorrido manual |

## Riesgos y preguntas

- Primera salida a internet: pasa por la skill `seguridad`.
- El servicio puede cambiar o caer: el widget lo dice y no reintenta en bucle.

## Al terminar

- [ ] `npm run comprobar` sin errores.
- [ ] Skill `seguridad`.
- [ ] Especificación (§11 Seguridad) y README al día, con la nota de que el tiempo sale de Open-Meteo.
- [ ] Commit en `main` con la identidad del usuario y el coautor de Claude.
- [ ] Recorrido manual en la tablet.
