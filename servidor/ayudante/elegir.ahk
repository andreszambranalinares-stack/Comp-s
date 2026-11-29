; Cuadro «Abrir» de Windows para la ventana del PC (AutoHotkey v2). Script de un solo uso:
;   AutoHotkey64.exe /ErrorStdOut /CP65001 elegir.ahk <programa|script>
; Escribe la ruta elegida en la salida estándar ('' si se cancela). Va en su propio proceso para que,
; mientras el cuadro está abierto, el ayudante siga atendiendo las macros.
#Requires AutoHotkey v2.0
#SingleInstance Off
#NoTrayIcon
OnError((e, *) => ExitApp(3))

tipo := A_Args.Length ? A_Args[1] : ""
if (tipo != "programa" && tipo != "script")
    ExitApp 2
filtro := tipo = "script" ? "Scripts (*.ps1; *.ahk)" : "Programas y archivos (*.*)"
g := Gui("+AlwaysOnTop +ToolWindow -Caption")
g.Show("x-100 y-100 w1 h1 NoActivate")
g.Opt("+OwnDialogs")
ruta := FileSelect(3, , "Compás: elige " (tipo = "script" ? "el script" : "el programa o archivo"), filtro)
g.Destroy()
FileAppend(ruta, "*", "UTF-8-RAW")
ExitApp 0
