# 21. Plantillas de widgets y temporizador

Estado: pendiente (0.8.13). Sale de la [hoja de ruta](../hoja-de-ruta.md#21-plantillas-de-widgets-y-temporizador). Necesita las fichas 16 a 20.

## Objetivo

Poner widgets listos desde la galería en dos toques, y tener un temporizador en la tablet.

## Contexto

- Ficha [11](11-galeria-y-atajo-en-app.md): la galería de plantillas y el **+** de las páginas.
- Fichas [16](16-teclas-de-varios-tamanos.md) a [20](20-el-tiempo.md): tamaños, mando, volumen, modelos y tiempo.

## Alcance

- Grupo «Widgets» en la galería: Tiempo 2×2, Mando 2×2, PC 2×1 (CPU y gráfica), Volumen 1×2, Micrófono 1×1, Reloj 2×1 y Temporizador 1×1.
- Al elegir una, se coloca en el primer hueco donde cabe; si no cabe en la página, se dice.
- Widget nuevo `temporizador`: cuenta atrás (toque para empezar, mantener para elegir minutos) o cronómetro. Cuenta con la hora de inicio, no con intervalos, para no desviarse con la pantalla apagada. Aviso visual y vibración al acabar, si la tablet la permite.

Fuera del alcance:

- Que el temporizador lance una macro al acabar.

## Criterios de aceptación

| Código | Se cumple cuando | Cómo se comprueba |
| --- | --- | --- |
| CA-77 | Cada plantilla del grupo Widgets se coloca en dos toques en una página vacía | Prueba de navegador |
| CA-78 | En una página llena, la plantilla no se coloca y se explica por qué | Prueba de navegador |
| CA-79 | Un temporizador de 1 min marca 0 a los 60 ± 1 s aunque la pestaña se oculte y vuelva | Prueba de navegador con reloj simulado |

## Riesgos y preguntas

- Ninguno nuevo.

## Al terminar

- [ ] `npm run comprobar` sin errores.
- [ ] `npm run capturas` con una página de widgets para el README.
- [ ] Commit en `main` con la identidad del usuario y el coautor de Claude.
- [ ] Recorrido manual en la tablet.
