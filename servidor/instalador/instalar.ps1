# Instala o actualiza Compás para este usuario de Windows. No necesita permisos de administrador.
# Programa: %LOCALAPPDATA%\Programs\Compás   Datos: %LOCALAPPDATA%\Compás
# Antes de actualizar hace una copia de los datos; si algo falla, deja la versión anterior como estaba.
# Para pruebas: -Raiz <carpeta> instala ahí en vez de %LOCALAPPDATA%, -SinAccesos no crea accesos directos
# ni arranca nada, y -Si responde que sí a las preguntas.
param([string]$Raiz = $env:LOCALAPPDATA, [switch]$SinAccesos, [switch]$Si)
$ErrorActionPreference = 'Stop'
$origen  = $PSScriptRoot
$destino = Join-Path $Raiz 'Programs\Compás'
$datos   = Join-Path $Raiz 'Compás'
$anterior = "$destino.anterior"
$version = (Get-Content (Join-Path $origen 'version.txt') -Raw).Trim()

function Escribir($texto) { Write-Host "  $texto" }
# Ejecuta el Node instalado sin que sus mensajes de error corten el script; devuelve el código de salida.
function Ejecutar-Node($carpeta, $argumentos) {
    $antes = $ErrorActionPreference; $ErrorActionPreference = 'Continue'
    & (Join-Path $carpeta 'node\node.exe') @argumentos *> $null
    $codigo = $LASTEXITCODE
    $ErrorActionPreference = $antes
    return $codigo
}
function Parar-Compas {
    # El icono de la bandeja y el servidor de una instalación anterior (solo los de esa carpeta).
    # Primero los iconos de la bandeja (si no, vuelven a abrir Node) y después Node.
    foreach ($nombre in 'AutoHotkey64.exe', 'node.exe') {
        Get-CimInstance Win32_Process -Filter "Name='$nombre'" |
            Where-Object { $_.CommandLine -and $_.CommandLine.Contains($destino) } |
            ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
    }
    $marcha = Join-Path $datos 'en-marcha.json'
    if (Test-Path $marcha) {
        try { $m = Get-Content $marcha -Raw | ConvertFrom-Json; Stop-Process -Id $m.pid -Force -ErrorAction SilentlyContinue } catch {}
        Remove-Item $marcha -Force -ErrorAction SilentlyContinue
    }
    # Una versión de desarrollo abierta ocuparía el mismo puerto.
    $od = Join-Path $origen 'origen-datos.txt'
    if ((Test-Path $od) -and -not $SinAccesos) {
        $dev = (Get-Content $od -Raw).Trim()
        $md = Join-Path $dev 'en-marcha.json'
        if (Test-Path $md) {
            $repo = Split-Path $dev -Parent
            Get-CimInstance Win32_Process -Filter "Name='AutoHotkey64.exe'" |
                Where-Object { $_.CommandLine -and $_.CommandLine.Contains($repo) -and $_.CommandLine.Contains('bandeja.ahk') } |
                ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
            try { $m = Get-Content $md -Raw | ConvertFrom-Json; Stop-Process -Id $m.pid -Force -ErrorAction SilentlyContinue } catch {}
            Remove-Item $md -Force -ErrorAction SilentlyContinue
        }
    }
    # Esperar a que el puerto de la tablet quede libre: si no, la versión nueva arrancaría en otro.
    for ($i = 0; $i -lt 40; $i++) {
        if (-not (Get-NetTCPConnection -State Listen -LocalPort 8443, 8444 -ErrorAction SilentlyContinue)) { break }
        Start-Sleep -Milliseconds 250
    }
}
function Acceso($ruta, $destinoAcceso, $argumentos, $icono, $descripcion) {
    $sh = New-Object -ComObject WScript.Shell
    $a = $sh.CreateShortcut($ruta)
    $a.TargetPath = $destinoAcceso
    $a.Arguments = $argumentos
    $a.WorkingDirectory = $destino
    $a.IconLocation = $icono
    $a.Description = $descripcion
    $a.Save()
}

Write-Host ""
Write-Host "  Compás $version" -ForegroundColor Cyan
Write-Host ""

$actualizar = Test-Path (Join-Path $destino 'servidor')
if (-not $SinAccesos) { Parar-Compas }
if ($actualizar) {
    Escribir 'Cerrando la versión instalada…'
    Parar-Compas
    if (Test-Path (Join-Path $datos 'compas.db')) {
        Escribir 'Copia de seguridad de tus listas antes de actualizar…'
        if ((Ejecutar-Node $destino @((Join-Path $destino 'servidor\src\principal.ts'), '--datos', $datos, '--solo-copia', 'antes-de-actualizar')) -ne 0) {
            throw 'No se pudo hacer la copia de seguridad. No se ha cambiado nada.'
        }
    }
}

try {
    if ($actualizar) {
        if (Test-Path $anterior) { Remove-Item $anterior -Recurse -Force }
        Rename-Item $destino $anterior
    }
    Escribir 'Copiando archivos…'
    New-Item -ItemType Directory -Force $destino | Out-Null
    $excluir = @('instalar.ps1', 'Instalar Compás.cmd', 'origen-datos.txt')
    Get-ChildItem $origen -Force | Where-Object { $excluir -notcontains $_.Name } |
        ForEach-Object { Copy-Item $_.FullName -Destination $destino -Recurse -Force }
    # Comprobación rápida de que la versión nueva arranca.
    if ((Ejecutar-Node $destino @('-e', "require('node:sqlite'); require('$($destino.Replace('\','/'))/node_modules/sharp')")) -ne 0) {
        throw 'La versión nueva no arranca en este PC.'
    }
} catch {
    Write-Host "  Error: $($_.Exception.Message)" -ForegroundColor Red
    if ($actualizar -and (Test-Path $anterior)) {
        Escribir 'Volviendo a la versión anterior…'
        if (Test-Path $destino) { Remove-Item $destino -Recurse -Force }
        Rename-Item $anterior $destino
    }
    exit 1
}
if (Test-Path $anterior) { Remove-Item $anterior -Recurse -Force }

# Primera instalación: ofrecer traer las listas y el emparejamiento de la versión de desarrollo.
$origenDatos = Join-Path $origen 'origen-datos.txt'
if (-not (Test-Path (Join-Path $datos 'compas.db')) -and (Test-Path $origenDatos)) {
    $dev = (Get-Content $origenDatos -Raw).Trim()
    if ($dev -and (Test-Path (Join-Path $dev 'compas.db'))) {
        $r = if ($Si) { 's' } else { Read-Host '  ¿Traer las listas, teclas y el emparejamiento de la tablet de la versión de desarrollo? (S/n)' }
        if ($r -eq '' -or $r -match '^[sS]') {
            New-Item -ItemType Directory -Force $datos | Out-Null
            Get-ChildItem $dev -Force | Where-Object { @('en-marcha.json', 'registro.log') -notcontains $_.Name } |
                ForEach-Object { Copy-Item $_.FullName -Destination $datos -Recurse -Force }
            Escribir 'Datos copiados. La tablet seguirá emparejada.'
        }
    }
}

if ($SinAccesos) { Write-Host "  Instalado en $destino (modo prueba: sin accesos ni arranque)." -ForegroundColor Green; exit 0 }
Escribir 'Creando accesos directos…'
$ahk = Join-Path $destino 'herramientas\autohotkey\AutoHotkey64.exe'
$bandeja = '"' + (Join-Path $destino 'servidor\ayudante\bandeja.ahk') + '" --datos "' + $datos + '"'
$icono = Join-Path $destino 'recursos\compas.ico'
$menu = Join-Path ([Environment]::GetFolderPath('Programs')) 'Compás'
New-Item -ItemType Directory -Force $menu | Out-Null
Acceso (Join-Path $menu 'Compás.lnk') $ahk $bandeja $icono 'Panel de macros para la tablet'
Acceso (Join-Path $menu 'Desinstalar Compás.lnk') 'powershell.exe' ('-NoProfile -ExecutionPolicy Bypass -File "' + (Join-Path $destino 'desinstalar.ps1') + '"') $icono 'Quitar Compás de este PC'
# Arranque con Windows (se puede quitar desde el menú del icono).
Acceso (Join-Path ([Environment]::GetFolderPath('Startup')) 'Compás.lnk') $ahk $bandeja $icono 'Compás'

Escribir 'Arrancando Compás…'
Start-Process $ahk -ArgumentList $bandeja -WorkingDirectory $destino

Write-Host ""
Write-Host "  Compás $version instalado." -ForegroundColor Green
Escribir 'Lo tienes en la bandeja del sistema (junto al reloj) y arrancará solo con Windows.'
Escribir 'Si Windows pregunta si Node.js puede usar la red, permite solo «Redes privadas».'
Write-Host ""
