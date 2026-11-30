; Ayudante de Compás para Windows (AutoHotkey v2).
; Lee órdenes por la entrada estándar, una por línea:   id <TAB> caduca <TAB> orden <TAB> arg1 <TAB> arg2 ...
; «caduca» es la hora límite en ms desde 1970: una orden que llega tarde (Node ya la dio por fallida) no se ejecuta.
; Cada argumento llega en hexadecimal (UTF-8), así ningún texto del usuario se interpreta como código.
; Responde una línea por orden:   id <TAB> ok [<TAB> valor]   o   id <TAB> error <TAB> código
#Requires AutoHotkey v2.0
#SingleInstance Off
#NoTrayIcon
; Un error sin capturar nunca abre un cuadro en el escritorio: el ayudante se cierra y Node lo reabre.
OnError((e, *) => (FileAppend("0`terror`tinterno`n", "*", "UTF-8-RAW"), ExitApp(3)))
#Warn All, Off
SendMode "Input"
SetKeyDelay -1
SetMouseDelay -1
CoordMode "Mouse", "Screen"
SetTitleMatchMode 2

; Nombres de tecla que se aceptan. Node ya los traduce desde la tablet; aquí se vuelven a comprobar.
TECLA_VALIDA := "^(Ctrl|Alt|Shift|LWin|[a-z0-9]|F([1-9]|1[0-9]|2[0-4])|Enter|Escape|Tab|Space|Backspace|Delete|Insert|Home|End|PgUp|PgDn|Up|Down|Left|Right|PrintScreen|Pause|Media_Play_Pause|Media_Prev|Media_Next|Media_Stop)$"
EXE_VALIDO := "i)^[\w.()-]{1,100}\.exe$"

entrada := FileOpen("*", "r", "UTF-8")
if !entrada
    ExitApp 2

Loop {
    linea := entrada.ReadLine()
    if (linea = "" && entrada.AtEOF)
        ExitApp 0
    linea := Trim(linea, "`r`n")
    if (linea = "")
        continue
    partes := StrSplit(linea, "`t")
    id := partes[1]
    if (partes.Length < 3 || !IsInteger(partes[2])) {
        Responder(id "`terror`tformato")
        continue
    }
    if (Ahora() > Integer(partes[2])) {
        Responder(id "`terror`tcaducada")
        continue
    }
    args := []
    Loop partes.Length - 3
        args.Push(DesdeHex(partes[A_Index + 3]))
    diferido := ""
    try {
        valor := Ejecutar(partes[3], args)
        Responder(id "`tok" (valor != "" ? "`t" valor : ""))
    } catch Error as e {
        Responder(id "`terror`t" StrReplace(StrReplace(e.Message, "`t", " "), "`n", " "))
        diferido := ""
    }
    ; Suspender, reiniciar y apagar responden antes de actuar, para que Node avise a la tablet.
    ; No se usa SetTimer: el bucle está bloqueado en ReadLine y no saltaría hasta la orden siguiente.
    if diferido {
        Sleep 500
        try diferido()
    }
}

; Milisegundos desde 1970 con el reloj del sistema, el mismo que usa Date.now() en Node.
Ahora() {
    ft := 0
    DllCall("GetSystemTimeAsFileTime", "Int64*", &ft)
    return ft // 10000 - 11644473600000
}

; ¿La ventana de delante es de un proceso elevado? Windows (UIPI) tira sin avisar la entrada que se le manda.
; Si no se puede abrir su proceso o su token, es de SYSTEM o de otra cuenta: tampoco acepta teclas.
VentanaElevada() {
    if A_IsAdmin
        return false
    hwnd := DllCall("GetForegroundWindow", "Ptr")
    if !hwnd
        return false
    pid := 0
    DllCall("GetWindowThreadProcessId", "Ptr", hwnd, "UInt*", &pid)
    if !pid
        return false
    hp := DllCall("OpenProcess", "UInt", 0x1000, "Int", 0, "UInt", pid, "Ptr")   ; PROCESS_QUERY_LIMITED_INFORMATION
    if !hp
        return true
    tok := 0
    try {
        if !DllCall("advapi32\OpenProcessToken", "Ptr", hp, "UInt", 8, "Ptr*", &tok)   ; TOKEN_QUERY
            return true
        elev := 0, largo := 0
        if !DllCall("advapi32\GetTokenInformation", "Ptr", tok, "Int", 20, "UInt*", &elev, "UInt", 4, "UInt*", &largo)   ; TokenElevation
            return true
        return elev != 0
    } finally {
        if tok
            DllCall("CloseHandle", "Ptr", tok)
        DllCall("CloseHandle", "Ptr", hp)
    }
}

; Todo en un solo Send: si se manda «Win abajo» en otro Send, AutoHotkey lo suelta antes de la D.
; {Blind} respeta las teclas que haya dejado pulsadas un paso «Mantener».
EnviarAtajo(listaMods, principal) {
    mods := listaMods = "" ? [] : StrSplit(listaMods, ",")
    s := "{Blind}"
    for m in mods
        s .= "{" Tecla(m) " down}"
    s .= "{" Tecla(principal) "}"
    Loop mods.Length
        s .= "{" mods[mods.Length - A_Index + 1] " up}"
    Send s
}

ComprobarDelante() {
    if VentanaElevada()
        throw Error("ventana-elevada")
}

Responder(texto) {
    FileAppend(texto "`n", "*", "UTF-8-RAW")
}

DesdeHex(h) {
    if (h = "")
        return ""
    n := StrLen(h) // 2
    buf := Buffer(n + 1, 0)   ; con un cero al final: StrGet se detiene ahí y no lee memoria de más
    Loop n
        NumPut("UChar", Integer("0x" SubStr(h, 2 * A_Index - 1, 2)), buf, A_Index - 1)
    return StrGet(buf, "UTF-8")
}

Tecla(nombre) {
    if !RegExMatch(nombre, TECLA_VALIDA)
        throw Error("tecla-no-valida")
    return nombre
}

Exe(nombre) {
    if !RegExMatch(nombre, EXE_VALIDO)
        throw Error("programa-no-valido")
    return "ahk_exe " nombre
}

Entero(v, min, max) {
    if !IsInteger(v)
        throw Error("numero-no-valido")
    v := Integer(v)
    if (v < min || v > max)
        throw Error("numero-fuera-de-rango")
    return v
}

Ejecutar(orden, a) {
    switch orden {
        case "ping":
            return "pong"
        case "bloqueado":
            ; Con el PC bloqueado está abierta la pantalla de inicio de sesión.
            return ProcessExist("LogonUI.exe") ? "1" : "0"
        case "pulsar":
            ; F13 a F24 sin modificadores van a atajos globales (Discord), no a la ventana de delante.
            if !(a[1] = "" && RegExMatch(a[2], "^F(1[3-9]|2[0-4])$"))
                ComprobarDelante()
            EnviarAtajo(a[1], a[2])
        case "atajo-en":
            ; Ficha 11: pone delante la ventana del programa, pulsa el atajo y vuelve a la que estaba delante.
            t := Exe(a[1])
            if !WinExist(t)
                throw Error("sin-ventana")
            antes := WinExist("A")
            WinActivate t
            if !WinWaitActive(t, , 2)
                throw Error("no-se-pudo-enfocar")
            ComprobarDelante()
            EnviarAtajo(a[2], a[3])
            Sleep 60
            if (antes && WinExist("ahk_id " antes))
                try WinActivate "ahk_id " antes
        case "abajo":
            ComprobarDelante()
            Send "{Blind}{" Tecla(a[1]) " down}"
        case "arriba":
            Send "{Blind}{" Tecla(a[1]) " up}"
        case "texto":
            ComprobarDelante()
            SendText a[1]
        case "clic":
            ComprobarDelante()
            switch a[1] {
                case "left": Click
                case "right": Click "Right"
                case "middle": Click "Middle"
                case "double": Click 2
                default: throw Error("boton-no-valido")
            }
        case "rueda":
            ComprobarDelante()
            n := Entero(a[2], 1, 50)
            Click((a[1] = "up" ? "WheelUp " : "WheelDown ") n)
        case "mover":
            ; SetCursorPos usa coordenadas de pantalla tal cual. MouseMove con SendInput las normaliza
            ; respecto a la pantalla principal y, con varias pantallas, el ratón acababa en otra.
            ; Con varias pantallas las coordenadas pueden ser negativas.
            if !DllCall("SetCursorPos", "Int", Entero(a[1], -100000, 100000), "Int", Entero(a[2], -100000, 100000))
                throw Error("raton-no-se-movio")
        case "existe":
            ; Node pregunta cada 100 ms en vez de bloquear aquí: así «Parar» responde al momento.
            return WinExist(Exe(a[1])) ? "1" : "0"
        case "enfocar":
            t := Exe(a[1])
            if !WinExist(t)
                throw Error("sin-ventana")
            WinActivate t
            if !WinWaitActive(t, , 2)
                throw Error("no-se-pudo-enfocar")
        case "cerrar":
            t := Exe(a[1])
            if !WinExist(t)
                throw Error("sin-ventana")
            WinClose t
        case "volumen":
            return Volumen(a[1], a[2], a[3])
        case "abrir-app":
            ; App del menú Inicio (también de la Store), igual que al pulsarla en Inicio. Sin parámetros.
            ; No se usa Run: separa programa y argumentos cuando hay espacios.
            if !RegExMatch(a[1], '^[^\x00-\x1f,"]{1,300}$')
                throw Error("app-no-valida")
            if DllCall("shell32\ShellExecuteW", "Ptr", 0, "Str", "open", "Str", "shell:AppsFolder\" a[1], "Ptr", 0, "Ptr", 0, "Int", 1, "Ptr") <= 32
                throw Error("no-arranca")
        case "bloquear":
            if !DllCall("LockWorkStation")
                throw Error("windows-rechazo")
        case "apagar-pantalla":
            ; WM_SYSCOMMAND con SC_MONITORPOWER y 2 (apagar) a todas las ventanas.
            if !DllCall("PostMessage", "Ptr", 0xFFFF, "UInt", 0x0112, "Ptr", 0xF170, "Ptr", 2)
                throw Error("windows-rechazo")
        case "suspender":
            global diferido := () => DllCall("PowrProf\SetSuspendState", "Int", 0, "Int", 0, "Int", 0)
        case "reiniciar":
            ; Nunca se fuerza: si un programa tiene algo sin guardar, Windows lo pregunta.
            global diferido := () => Shutdown(2)
        case "apagar":
            global diferido := () => Shutdown(9)   ; apagar y cortar la corriente
        case "soltar":
            ; Suelta todo lo que pueda haber quedado pulsado: modificadores, botones y teclas mantenidas.
            for k in ["LButton", "RButton", "MButton", "LCtrl", "RCtrl", "LAlt", "RAlt", "LShift", "RShift", "LWin", "RWin"]
                if GetKeyState(k)
                    Send "{" k " up}"
            for k in a
                if (k != "")
                    Send "{" Tecla(k) " up}"
        default:
            throw Error("orden-desconocida")
    }
    return ""
}

; Volumen y micrófono con la API de audio de Windows (IAudioEndpointVolume) del dispositivo predeterminado.
; flujo: "vol" (altavoces) o "mic". Devuelve "nivel,silenciado" para que la tablet conozca el estado real.
Volumen(flujo, accion, valor) {
    static CLSID_ENUM := "{BCDE0395-E52F-467C-8E3D-C4579291692E}"
    static IID_ENUM := "{A95664D2-9614-4F35-A746-DE8DB63617E6}"
    enum := ComObject(CLSID_ENUM, IID_ENUM)
    dispositivo := 0, ep := 0
    try {
        ComCall(4, enum, "Int", flujo = "mic" ? 1 : 0, "Int", 0, "Ptr*", &dispositivo)   ; GetDefaultAudioEndpoint
    } catch
        throw Error("sin-dispositivo")
    iid := Buffer(16)
    DllCall("ole32\CLSIDFromString", "Str", "{5CDF2C82-841E-4546-9722-0CF74078229A}", "Ptr", iid)
    try {
        ComCall(3, dispositivo, "Ptr", iid, "UInt", 23, "Ptr", 0, "Ptr*", &ep)            ; IMMDevice::Activate
        nivel := 0.0, mudo := 0
        ComCall(9, ep, "Float*", &nivel)                                                     ; GetMasterVolumeLevelScalar
        ComCall(15, ep, "Int*", &mudo)                                                       ; GetMute
        switch accion {
            case "up", "down", "set":
                v := Entero(valor, 0, 100) / 100
                nuevo := accion = "set" ? v : accion = "up" ? Min(1, nivel + v) : Max(0, nivel - v)
                ComCall(7, ep, "Float", nuevo, "Ptr", 0)                                    ; SetMasterVolumeLevelScalar
                nivel := nuevo
            case "mute", "unmute", "toggle":
                mudo := accion = "mute" ? 1 : accion = "unmute" ? 0 : !mudo
                ComCall(14, ep, "Int", mudo, "Ptr", 0)                                      ; SetMute
            case "get":
            default:
                throw Error("accion-no-valida")
        }
        return Round(nivel * 100) "," (mudo ? 1 : 0)
    } finally {
        if ep
            ObjRelease(ep)
        if dispositivo
            ObjRelease(dispositivo)
    }
}
