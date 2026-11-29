# Saca el icono de un programa (o de cualquier archivo) como PNG con transparencia.
# Uso: icono-programa.ps1 -Ruta <archivo> -Salida <png>
#      icono-programa.ps1 -App <id del menú Inicio> -Salida <png>
# La ruta o el id llegan como argumento: nunca se construye código con ellos.
# Escribe en la salida estándar «256» si consiguió el icono grande o «32» si solo el pequeño.
param(
  [string]$Ruta = '',
  [string]$App = '',
  [Parameter(Mandatory = $true)][string]$Salida
)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
# Fragmento fijo de C# (icono-shell.cs): pide a Windows la imagen a 256 px (IShellItemImageFactory).
Add-Type -TypeDefinition ([IO.File]::ReadAllText((Join-Path $PSScriptRoot 'icono-shell.cs'))) -ReferencedAssemblies System.Drawing

if ($App) {
  # App del menú Inicio, también de la Store: se abre como shell:AppsFolder\<id>.
  if ($App.Length -gt 300 -or $App -match '[\x00-\x1f,"]') { [Console]::Error.WriteLine('app-no-valida'); exit 2 }
  $bmp = [IconoCompas]::Obtener('shell:AppsFolder\' + $App, 256)
  try { $bmp.Save($Salida, [System.Drawing.Imaging.ImageFormat]::Png) } finally { $bmp.Dispose() }
  Write-Output 256
  exit 0
}
if (-not (Test-Path -LiteralPath $Ruta -PathType Leaf)) { [Console]::Error.WriteLine('no-existe'); exit 2 }

$lado = 256
try {
  $bmp = [IconoCompas]::Obtener((Resolve-Path -LiteralPath $Ruta).ProviderPath, 256)
} catch {
  # Plan B: el icono asociado de 32 px. Se verá algo borroso en una tecla grande.
  $ico = [System.Drawing.Icon]::ExtractAssociatedIcon($Ruta)
  if (-not $ico) { [Console]::Error.WriteLine('sin-icono'); exit 3 }
  $bmp = $ico.ToBitmap()
  $lado = 32
}
try { $bmp.Save($Salida, [System.Drawing.Imaging.ImageFormat]::Png) } finally { $bmp.Dispose() }
Write-Output $lado
