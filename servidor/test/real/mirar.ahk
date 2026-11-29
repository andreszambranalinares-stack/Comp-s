; Utilidad SOLO para las pruebas reales: lee el estado de Windows para comprobar lo que hizo el ayudante.
; Uso: AutoHotkey64.exe /ErrorStdOut mirar.ahk <orden> [arg]
#Requires AutoHotkey v2.0
#NoTrayIcon
; Nunca mostrar cuadros de error: escribe el error y sale (un cuadro robaría el foco a las pruebas).
OnError((e, *) => (FileAppend("ERROR: " e.Message, "*", "UTF-8-RAW"), ExitApp(1)))
DetectHiddenWindows false
orden := A_Args.Length ? A_Args[1] : ""
arg := A_Args.Length > 1 ? A_Args[2] : ""
r := ""
switch orden {
    case "texto":       ; contenido del Bloc de notas con ese pid
        r := ControlGetText("Edit1", "ahk_class Notepad ahk_pid " arg)
    case "titulo":      ; ¿existe una ventana con ese título exacto?
        SetTitleMatchMode 3
        r := WinExist(arg) ? "1" : "0"
    case "minmax":      ; -1 minimizada, 0 normal, 1 maximizada
        r := WinGetMinMax("ahk_class Notepad ahk_pid " arg)
    case "activa":
        r := WinGetProcessName("A")
    case "raton":
        CoordMode "Mouse", "Screen"
        MouseGetPos &x, &y
        r := x "," y
}
FileAppend r, "*", "UTF-8-RAW"
