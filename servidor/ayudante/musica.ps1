# Lo que suena o se ve en el PC (Spotify, Netflix, YouTube...), desde los controles multimedia de Windows.
# Uso: musica.ps1   (sin argumentos; lo lanza Compas y vive mientras alguna tablet mira un widget de musica)
# Consulta cada segundo y escribe una linea JSON en la salida estandar SOLO cuando algo cambia:
#   {"nada":true}
#   {"app":"<AppUserModelId>","titulo":"...","artista":"...","estado":"sonando"|"pausa","portada":"data:image/jpeg;base64,..."|null}
# "portada" solo va cuando cambia la cancion (titulo o app); si no, se omite.
# Termina solo cuando muere el proceso que lo lanzo.
# Solo caracteres ASCII en este archivo: Windows PowerShell 5.1 lee como ANSI un .ps1 sin BOM.
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

Add-Type -AssemblyName System.Runtime.WindowsRuntime
Add-Type -AssemblyName System.Drawing
$asTask = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {
  $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1'
})[0]
function Esperar($op, [Type]$t) {
  $task = $asTask.MakeGenericMethod($t).Invoke($null, @($op))
  if (-not $task.Wait(3000)) { throw 'tiempo' }
  $task.Result
}
[Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager, Windows.Media.Control, ContentType = WindowsRuntime] | Out-Null
[Windows.Storage.Streams.IRandomAccessStreamWithContentType, Windows.Storage.Streams, ContentType = WindowsRuntime] | Out-Null
$tipoProps = [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionMediaProperties]
$tipoFlujo = [Windows.Storage.Streams.IRandomAccessStreamWithContentType]
$gestor = Esperar ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager]::RequestAsync()) ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager])

$padre = (Get-CimInstance Win32_Process -Filter "ProcessId=$PID").ParentProcessId
$MAX_PORTADA = 60 * 1024

# Portada reducida a 160 px en JPEG. $null si no hay o no cabe.
function Portada($ref) {
  if ($null -eq $ref) { return $null }
  try {
    $flujo = Esperar ($ref.OpenReadAsync()) $tipoFlujo
    $net = [System.IO.WindowsRuntimeStreamExtensions]::AsStreamForRead($flujo)
    $img = [System.Drawing.Image]::FromStream($net)
    $lado = 160
    $esc = [Math]::Min($lado / $img.Width, $lado / $img.Height)
    $w = [Math]::Max(1, [int]($img.Width * $esc)); $h = [Math]::Max(1, [int]($img.Height * $esc))
    $bmp = New-Object System.Drawing.Bitmap $w, $h
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $g.DrawImage($img, 0, 0, $w, $h)
    $g.Dispose(); $img.Dispose(); $net.Dispose()
    $cod = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq 'image/jpeg' }
    $par = New-Object System.Drawing.Imaging.EncoderParameters 1
    $par.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter ([System.Drawing.Imaging.Encoder]::Quality), ([long]80)
    $ms = New-Object System.IO.MemoryStream
    $bmp.Save($ms, $cod, $par); $bmp.Dispose()
    $texto = 'data:image/jpeg;base64,' + [Convert]::ToBase64String($ms.ToArray())
    if ($texto.Length -gt $MAX_PORTADA) { return $null }
    return $texto
  } catch { return $null }
}

function Corto([string]$t) { if ($null -eq $t) { return '' }; $t = $t.Trim(); if ($t.Length -gt 120) { $t.Substring(0, 120) } else { $t } }

function Escribir([string]$linea) { [Console]::Out.WriteLine($linea); [Console]::Out.Flush() }

$ultima = ''      # ultima linea escrita, sin portada
$cancion = ''     # app|titulo de la ultima portada enviada
$reintentos = 0   # la portada suele llegar un poco despues que el titulo
while ($true) {
  if (-not (Get-Process -Id $padre -ErrorAction SilentlyContinue)) { exit 0 }
  try {
    $s = $gestor.GetCurrentSession()
    $estado = $null
    if ($null -ne $s) {
      $pb = [int]$s.GetPlaybackInfo().PlaybackStatus
      if ($pb -eq 4) { $estado = 'sonando' } elseif ($pb -eq 5) { $estado = 'pausa' }
    }
    if ($null -eq $estado) {
      $cancion = ''; $reintentos = 0
      if ($ultima -ne 'nada') { Escribir '{"nada":true}'; $ultima = 'nada' }
    } else {
      $p = Esperar ($s.TryGetMediaPropertiesAsync()) $tipoProps
      $o = [ordered]@{ app = [string]$s.SourceAppUserModelId; titulo = (Corto $p.Title); artista = (Corto $p.Artist); estado = $estado }
      $base = $o | ConvertTo-Json -Compress
      $clave = $o.app + '|' + $o.titulo
      if ($clave -ne $cancion) { $cancion = $clave; $reintentos = 3 }
      if ($reintentos -gt 0) {
        $reintentos--
        $o.portada = Portada $p.Thumbnail
        if ($null -ne $o.portada) { $reintentos = 0 }
        if ($null -ne $o.portada -or $base -ne $ultima) { Escribir ($o | ConvertTo-Json -Compress); $ultima = $base }
      } elseif ($base -ne $ultima) { Escribir $base; $ultima = $base }
    }
  } catch { }
  Start-Sleep -Milliseconds 1000
}
