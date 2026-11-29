# Guarda a 64 px el icono de cada app del menu Inicio que falte en la carpeta, como <sha1 del id>.png.
# Uso: apps-iconos.ps1 -Carpeta <dir>
# Recorre Get-StartApps por su cuenta: no recibe identificadores de Node.
# Solo caracteres ASCII en este archivo: Windows PowerShell 5.1 lee como ANSI un .ps1 sin BOM.
param([Parameter(Mandatory = $true)][string]$Carpeta)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
Add-Type -TypeDefinition ([IO.File]::ReadAllText((Join-Path $PSScriptRoot 'icono-shell.cs'))) -ReferencedAssemblies System.Drawing

if (-not (Test-Path -LiteralPath $Carpeta)) { New-Item -ItemType Directory -Path $Carpeta | Out-Null }
$sha1 = [System.Security.Cryptography.SHA1]::Create()
$hechos = 0
foreach ($a in Get-StartApps) {
  if (-not $a.AppID) { continue }
  $h = -join ($sha1.ComputeHash([System.Text.Encoding]::UTF8.GetBytes([string]$a.AppID)) | ForEach-Object { $_.ToString('x2') })
  $png = Join-Path $Carpeta ($h + '.png')
  if (Test-Path -LiteralPath $png) { continue }
  try {
    $bmp = [IconoCompas]::Obtener('shell:AppsFolder\' + $a.AppID, 64)
    try {
      # Windows puede devolverlo mas grande: se reduce a 64 px.
      $peq = New-Object System.Drawing.Bitmap 64, 64
      $g = [System.Drawing.Graphics]::FromImage($peq)
      $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
      $g.DrawImage($bmp, 0, 0, 64, 64)
      $g.Dispose()
      $tmp = $png + '.tmp'
      $peq.Save($tmp, [System.Drawing.Imaging.ImageFormat]::Png)
      $peq.Dispose()
      Move-Item -LiteralPath $tmp -Destination $png -Force
      $hechos++
    } finally { $bmp.Dispose() }
  } catch { }
}
Write-Output $hechos
