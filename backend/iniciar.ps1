# Inicia el backend sin depender de que 'uvicorn' esté en el PATH.
# Uso:  .\iniciar.ps1   (desde la carpeta backend)
$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot

if (-not (Test-Path ".venv\Scripts\python.exe")) {
    Write-Host "Creando entorno virtual .venv ..."
    if (Get-Command py -ErrorAction SilentlyContinue) {
        py -m venv .venv
    } else {
        python -m venv .venv
    }
}

Write-Host "Instalando dependencias ..."
& .\.venv\Scripts\python.exe -m pip install --upgrade pip
& .\.venv\Scripts\python.exe -m pip install -r requirements.txt

# Si PostgreSQL está levantado (docker compose up -d db), la API lo usa.
# Si no, arranca en modo JSON de la fase 1.
$pg = Test-NetConnection -ComputerName localhost -Port 5432 -WarningAction SilentlyContinue
if ($pg.TcpTestSucceeded) {
    if (-not $env:DATABASE_URL) {
        $env:DATABASE_URL = "postgresql+psycopg://evidencia:cambia-esta-clave@localhost:5432/evidencia"
    }
    Write-Host "PostgreSQL detectado: la API usará la base de datos."
} else {
    Write-Host "PostgreSQL no responde: la API usará el JSON (modo fase 1)."
}

Write-Host "Levantando la API en http://localhost:8000 ..."
& .\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
