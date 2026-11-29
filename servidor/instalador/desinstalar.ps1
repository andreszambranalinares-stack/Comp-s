# Quita Compás de este PC. Pregunta si conservar tus listas, teclas e imágenes.
# Para pruebas: -Raiz <carpeta>, -SinAccesos (no toca accesos directos) y -BorrarDatos (no pregunta).
param([string]$Raiz = $env:LOCALAPPDATA, [switch]$SinAccesos, [switch]$BorrarDatos)
$ErrorActionPreference = 'Stop'
$destino = Join-Path $Raiz 'Programs\Compás'
$datos   = Join-Path $Raiz 'Compás'

Write-Host ""
Write-Host "  Desinstalar Compás" -ForegroundColor Cyan
Write-Host ""

Get-CimInstance Win32_Process -Filter "Name='AutoHotkey64.exe' or Name='node.exe'" |
    Where-Object { $_.CommandLine -and $_.CommandLine.Contains($destino) } |
    ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
Start-Sleep -Milliseconds 800

if (-not $SinAccesos) {
    Remove-Item (Join-Path ([Environment]::GetFolderPath('Startup')) 'Compás.lnk') -Force -ErrorAction SilentlyContinue
    Remove-Item (Join-Path ([Environment]::GetFolderPath('Programs')) 'Compás') -Recurse -Force -ErrorAction SilentlyContinue
}

$r = if ($BorrarDatos) { 'n' } elseif ($SinAccesos) { 's' } else { Read-Host '  ¿Conservar tus listas, teclas, imágenes y copias de seguridad? (S/n)' }
if ($r -match '^[nN]') {
    Remove-Item $datos -Recurse -Force -ErrorAction SilentlyContinue
    Write-Host '  Datos borrados.'
} else {
    Write-Host "  Tus datos siguen en $datos. Si vuelves a instalar Compás, aparecerán igual."
}

# El propio script está dentro de la carpeta: se borra después de salir.
Start-Process cmd.exe -ArgumentList "/c timeout /t 2 >nul & rmdir /s /q `"$destino`"" -WindowStyle Hidden

Write-Host ""
Write-Host '  Compás desinstalado.' -ForegroundColor Green
Write-Host '  En la tablet puedes quitar el certificado en Ajustes › Seguridad › Credenciales de confianza › Usuario › «Compás autoridad local».'
Write-Host ""
if (-not $SinAccesos) { Read-Host '  Pulsa Intro para cerrar' }
