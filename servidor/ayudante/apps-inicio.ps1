# Apps del menu Inicio (tambien las de la Microsoft Store) y navegadores registrados en Windows.
# Uso: apps-inicio.ps1   (sin argumentos)
# Escribe en la salida estandar un JSON: { apps: [{ id, nombre }], navegadores: [{ clave, nombre, exe }] }.
# Solo caracteres ASCII en este archivo: Windows PowerShell 5.1 lee como ANSI un .ps1 sin BOM.
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

$apps = @(Get-StartApps | Where-Object { $_.AppID -and $_.Name } | ForEach-Object { [ordered]@{ id = [string]$_.AppID; nombre = [string]$_.Name } })

# Navegadores: HKCU primero, luego HKLM y su parte de 32 bits. Se queda el primero de cada clave.
$navegadores = [ordered]@{}
foreach ($raiz in 'HKCU:\SOFTWARE\Clients\StartMenuInternet', 'HKLM:\SOFTWARE\Clients\StartMenuInternet', 'HKLM:\SOFTWARE\WOW6432Node\Clients\StartMenuInternet') {
  if (-not (Test-Path -LiteralPath $raiz)) { continue }
  foreach ($k in Get-ChildItem -LiteralPath $raiz) {
    $clave = $k.PSChildName
    if ($navegadores.Contains($clave)) { continue }
    $orden = Join-Path $k.PSPath 'shell\open\command'
    if (-not (Test-Path -LiteralPath $orden)) { continue }
    $linea = [string](Get-Item -LiteralPath $orden).GetValue('')
    # La ruta del .exe, sin los argumentos: entre comillas o hasta el primer «.exe».
    if ($linea -match '^\s*"([^"]+)"') { $exe = $Matches[1] }
    elseif ($linea -match '^\s*(.+?\.exe)') { $exe = $Matches[1] }
    else { continue }
    $exe = [Environment]::ExpandEnvironmentVariables($exe)
    if (-not (Test-Path -LiteralPath $exe -PathType Leaf)) { continue }
    $nombre = [string]$k.GetValue('')
    if (-not $nombre) { $nombre = $clave }
    $navegadores[$clave] = [ordered]@{ clave = $clave; nombre = $nombre; exe = $exe }
  }
}

[ordered]@{ apps = $apps; navegadores = @($navegadores.Values) } | ConvertTo-Json -Depth 4 -Compress
