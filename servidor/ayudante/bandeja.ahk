; Compás en la bandeja del sistema (AutoHotkey v2).
; Arranca el servidor sin ventana, lo vuelve a abrir si se cae y ofrece un menú:
; abrir la ventana del PC, parar macros, pausar, arrancar con Windows y salir.
; Argumentos opcionales: los mismos que principal.ts (p. ej., --datos <carpeta>).
#Requires AutoHotkey v2.0
#SingleInstance Force
#NoTrayIcon
Persistent
OnError((e, *) => (TrayTip("Compás", "Error en el icono de la bandeja: " e.Message), 1))

RAIZ := RutaCompleta(A_ScriptDir "\..\..")
NODE := FileExist(RAIZ "\node\node.exe") ? RAIZ "\node\node.exe" : "node.exe"
DATOS := EnvGet("LOCALAPPDATA") "\Compás"
EXTRA := ""
for i, a in A_Args {
    EXTRA .= ' "' a '"'
    if (a = "--datos" && i < A_Args.Length)
        DATOS := RutaCompleta(A_Args[i + 1])
}
MARCHA := DATOS "\en-marcha.json"
ICONO := RAIZ "\recursos\compas.ico"
ACCESO := A_Startup "\Compás.lnk"
pausado := false
reinicios := []

A_IconHidden := false
if FileExist(ICONO)
    TraySetIcon ICONO
A_IconTip := "Compás"
m := A_TrayMenu
m.Delete()
m.Add("Abrir Compás", (*) => Abrir())
m.Default := "Abrir Compás"
m.Add()
m.Add("Parar todas las macros", (*) => Parar())
m.Add("Pausar Compás", (*) => Pausar())
m.Add()
m.Add("Arrancar con Windows", (*) => CambiarInicio())
if FileExist(ACCESO)
    m.Check("Arrancar con Windows")
m.Add()
m.Add("Salir", (*) => Salir())

Arrancar()
SetTimer Vigilar, 10000

; ---------- servidor ----------
Arrancar() {
    if PidServidor()
        return
    DirCreate DATOS
    ; La salida va a un registro (sin texto de macros: CA-14). cmd /c solo redirige; el pid real lo escribe Node.
    Run A_ComSpec ' /c ""' NODE '" "' RAIZ '\servidor\src\principal.ts"' EXTRA ' >> "' DATOS '\registro.log" 2>&1"', RAIZ, "Hide"
    Loop 60 {
        Sleep 250
        if PidServidor() {
            TrayTip "Compás", "En marcha. Toca el icono para abrir la ventana del PC.", "Mute"
            return
        }
    }
    TrayTip "Compás", "No se pudo arrancar. Mira " DATOS "\registro.log", "Iconx"
}

PidServidor() {
    if !FileExist(MARCHA)
        return 0
    try texto := FileRead(MARCHA, "UTF-8")
    catch
        return 0
    if !RegExMatch(texto, '"pid":(\d+)', &m)
        return 0
    return ProcessExist(Integer(m[1])) ? Integer(m[1]) : 0
}

PuertoPC() {
    try {
        if RegExMatch(FileRead(MARCHA, "UTF-8"), '"puertoPC":(\d+)', &m)
            return m[1]
    }
    return 8444
}

Vigilar() {
    global reinicios
    if PidServidor()
        return
    ; Se ha cerrado sin pasar por «Salir»: se vuelve a abrir, salvo que falle una y otra vez.
    ahora := A_TickCount
    reinicios.Push(ahora)
    while (reinicios.Length && ahora - reinicios[1] > 300000)
        reinicios.RemoveAt(1)
    if (reinicios.Length > 5) {
        TrayTip "Compás", "Se ha cerrado varias veces seguidas. Mira " DATOS "\registro.log", "Iconx"
        SetTimer Vigilar, 0
        return
    }
    Arrancar()
}

Pedir(ruta, cuerpo := "{}") {
    p := PuertoPC()
    r := ComObject("WinHttp.WinHttpRequest.5.1")
    r.Open("POST", "http://127.0.0.1:" p ruta, false)
    r.SetRequestHeader("Content-Type", "application/json")
    r.SetRequestHeader("X-Compas", "1")
    r.SetRequestHeader("Origin", "http://127.0.0.1:" p)
    r.Send(cuerpo)
    return r.Status
}

; ---------- menú ----------
Abrir() {
    if !PidServidor()
        Arrancar()
    Run "http://localhost:" PuertoPC()
}

Parar() {
    try {
        Pedir("/api/pc/parar")
        TrayTip "Compás", "Macros paradas. Se soltaron todas las teclas.", "Mute"
    } catch
        TrayTip "Compás", "Compás no responde.", "Iconx"
}

Pausar() {
    global pausado
    try {
        Pedir("/api/pc/pausa", '{"pausado":' (pausado ? "false" : "true") '}')
        pausado := !pausado
        A_TrayMenu.ToggleCheck("Pausar Compás")
        A_IconTip := pausado ? "Compás (en pausa)" : "Compás"
        TrayTip "Compás", pausado ? "En pausa: las teclas de la tablet no harán nada." : "Funcionando de nuevo.", "Mute"
    } catch
        TrayTip "Compás", "Compás no responde.", "Iconx"
}

CambiarInicio() {
    if FileExist(ACCESO) {
        FileDelete ACCESO
        A_TrayMenu.Uncheck("Arrancar con Windows")
    } else {
        FileCreateShortcut A_AhkPath, ACCESO, RAIZ, '"' A_ScriptFullPath '"', "Compás", FileExist(ICONO) ? ICONO : ""
        A_TrayMenu.Check("Arrancar con Windows")
    }
}

Salir() {
    SetTimer Vigilar, 0
    pid := PidServidor()
    if pid
        ProcessClose pid
    try FileDelete MARCHA
    ExitApp
}

RutaCompleta(ruta) {
    n := DllCall("GetFullPathNameW", "Str", ruta, "UInt", 0, "Ptr", 0, "Ptr", 0, "UInt")
    buf := Buffer(n * 2)
    DllCall("GetFullPathNameW", "Str", ruta, "UInt", n, "Ptr", buf, "Ptr", 0, "UInt")
    return RTrim(StrGet(buf), "\")
}
