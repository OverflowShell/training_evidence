# Actualiza la colección con los estudios nuevos de PubMed.
# Uso:  .\actualizar.ps1            (últimos 7 días)
#       .\actualizar.ps1 -Dias 30   (ventana más amplia)
param([int]$Dias = 7)
$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot

$python = ".\backend\.venv\Scripts\python.exe"
if (-not (Test-Path $python)) {
    Write-Host "Falta el entorno virtual. Corre primero: cd backend; .\iniciar.ps1"
    return
}

Write-Host "1) Buscando estudios nuevos de los últimos $Dias días en PubMed..."
Push-Location worker
& ..\$python ingesta.py --dias $Dias --max 25
Pop-Location

Write-Host "2) Guardando en la base de datos..."
$pg = Test-NetConnection -ComputerName localhost -Port 5432 -WarningAction SilentlyContinue
if ($pg.TcpTestSucceeded) {
    $env:DATABASE_URL = "postgresql+psycopg://evidencia:cambia-esta-clave@localhost:5432/evidencia"
}
Push-Location worker
& ..\$python guardar_db.py --podar
Pop-Location

Write-Host "3) Generando resúmenes de los estudios nuevos (extracción)..."
Push-Location worker
& ..\$python resumir.py --modo extraccion
Pop-Location

Write-Host "4) Copiando datos al frontend..."
Copy-Item worker\data\estudios.json frontend\src\data\estudios.json -Force

Write-Host ""
Write-Host "Listo. Si el frontend está corriendo con 'npm run dev', se recarga solo."
Write-Host "Para producción, reconstruye con: cd frontend; npm run build"
