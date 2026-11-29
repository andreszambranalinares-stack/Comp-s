# 0008. Abrir apps del menú Inicio y elegir navegador

Fecha: 2026-11-29. Estado: aceptada, implementada el 2026-11-30 (ficha [08](../tareas/08-abrir-apps.md)). El 2026-11-29 el usuario confirmó que la tablet puede crear pasos «Abrir app» con cualquier app de la lista, consolas incluidas.

## Contexto

Las apps de la Microsoft Store (Claude, Spotify) no tienen un `.exe` que se pueda abrir con «Abrir programa». Además, «Abrir web» siempre usa el navegador predeterminado. La especificación dice que las rutas de programas solo se editan en el PC (CA-10) y que nunca se construye código con texto del usuario.

## Decisión

- **Abrir app.** Paso nuevo con el identificador de la app tal como lo da Windows (`Get-StartApps`, el mismo que `shell:AppsFolder`). El ayudante lo abre con `ShellExecuteW` y `shell:AppsFolder\<id>`, sin parámetros. El identificador llega en hexadecimal y no forma parte de ningún código.
- **Lista cerrada.** El PC lee la lista del menú Inicio con un script fijo, sin argumentos. Un paso «Abrir app» solo se guarda y solo se ejecuta si su identificador está en esa lista. Nunca lleva argumentos.
- **Desde la tablet** (recomendado, pendiente de confirmar): se puede crear, eligiendo de la lista. No se apartan las consolas, porque la tablet ya puede abrirlas con Win+R y texto, y una lista negra no cubre todas (Python, Node, Git Bash…).
- **Navegadores.** Los que Windows tiene en `SOFTWARE\Clients\StartMenuInternet` (usuario y equipo). El paso guarda la clave del registro, nunca una ruta; el PC resuelve el `.exe` al ejecutar. La dirección va normalizada con `new URL().href` como último argumento, sin shell. Las opciones «ventana nueva» y «privada» salen de una tabla fija por ejecutable.
- **Enlaces de apps** (`spotify:`, `steam://`, `ms-settings:`): no entran ahora; se estudian en la ficha 11.

## Consecuencias

- CA-10 se amplía: la tablet no puede crear rutas, argumentos ni scripts, ni abrir apps que no estén en el menú Inicio.
- Una app desinstalada o con un identificador nuevo hace fallar su paso con aviso; hay que volver a elegirla.
- Cualquier acceso directo que se ponga en el menú Inicio pasa a poder abrirse desde la tablet. Ponerlo ahí exige acceso al PC.
- La lista tarda unos 2 s en leerse y los iconos unos 11 s la primera vez; después van en caché en la carpeta de datos.
