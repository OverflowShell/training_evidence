# Diagnostica por qué Docker no responde en Windows.
# Uso:  .\verificar-docker.ps1   (desde la raíz del proyecto)
Write-Host "=== 1) Comando docker ==="
$docker = Get-Command docker -ErrorAction SilentlyContinue
if (-not $docker) {
    Write-Host "FALTA: el comando 'docker' no existe. Instala Docker Desktop:"
    Write-Host "https://docs.docker.com/desktop/setup/install/windows-install/"
    return
}
Write-Host "OK: docker está en $($docker.Source)"

Write-Host "`n=== 2) Docker Desktop abierto ==="
$proceso = Get-Process "Docker Desktop" -ErrorAction SilentlyContinue
if ($proceso) {
    Write-Host "OK: Docker Desktop está abierto."
} else {
    Write-Host "FALTA: Docker Desktop no está abierto."
    Write-Host "Abre Docker Desktop desde el menú Inicio, espera a que el motor"
    Write-Host "diga 'Engine running' y vuelve a correr: docker compose up -d db"
}

Write-Host "`n=== 3) Motor (daemon) ==="
docker version 2>$null | Select-String "Server:" -Context 0,1
if ($LASTEXITCODE -ne 0) {
    Write-Host "El motor no responde todavía. Si Docker Desktop está abierto,"
    Write-Host "espera 30-60 segundos y prueba: docker ps"
    Write-Host "Si sigue fallando: cierra Docker Desktop, corre 'wsl --shutdown'"
    Write-Host "y vuelve a abrirlo. Revisa también 'wsl --status'."
} else {
    Write-Host "OK: el motor responde. Ya puedes correr: docker compose up -d db"
}

Write-Host "`n=== 4) Contexto y WSL ==="
docker context ls 2>$null
wsl --status 2>$null

Write-Host "`n=== 5) Virtualización (BIOS/UEFI) ==="
$cpu = Get-CimInstance Win32_Processor | Select-Object -First 1
$pc = Get-CimInstance Win32_ComputerSystem
Write-Host "Virtualización en firmware: $($cpu.VirtualizationFirmwareEnabled)"
Write-Host "Hipervisor presente: $($pc.HypervisorPresent)"
if (-not $cpu.VirtualizationFirmwareEnabled) {
    Write-Host "FALTA: activa la virtualización en la BIOS/UEFI"
    Write-Host "(Intel VT-x / Intel Virtualization Technology, o AMD SVM Mode)."
    Write-Host "Sin eso, WSL2 no puede crear su máquina virtual y Docker"
    Write-Host "falla con ERROR_NO_SYSTEM_RESOURCES al abrir."
}
Write-Host "También puedes verlo en Administrador de tareas > Rendimiento > CPU:"
Write-Host "debe decir 'Virtualización: Habilitado'."
