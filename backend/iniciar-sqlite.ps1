# Fase 2 sin Docker ni PostgreSQL: usa SQLite como puente local.
# Crea las tablas, guarda los estudios y levanta la API.
# Uso:  .\iniciar-sqlite.ps1   (desde la carpeta backend)
$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot

if (-not (Test-Path ".venv\Scripts\python.exe")) {
    Write-Host "Creando entorno virtual .venv ..."
    if (Get-Command py -ErrorAction SilentlyContinue) { py -m venv .venv } else { python -m venv .venv }
}

& .\.venv\Scripts\python.exe -m pip install -r requirements.txt

$env:DATABASE_URL = "sqlite:///" + ($PSScriptRoot -replace '\\', '/') + "/evidencia.db"
Write-Host "Creando tablas (Alembic) ..."
& .\.venv\Scripts\python.exe -m alembic upgrade head

Write-Host "Guardando estudios en SQLite ..."
Push-Location ..\worker
& ..\backend\.venv\Scripts\python.exe guardar_db.py
Pop-Location

Write-Host "Levantando la API en http://localhost:8000 ..."
& .\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
