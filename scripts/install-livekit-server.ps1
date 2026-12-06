<#
.SYNOPSIS
    Instala LiveKit Server para Sirenis Radio (desarrollo local).
.DESCRIPTION
    Verifica si LiveKit Server ya esta instalado en tools/livekit-server/.
    Si no esta instalado, descarga el binario oficial de GitHub y verifica su checksum SHA-256.
.NOTES
    No requiere privilegios administrativos.
    No modifica configuraciones globales del sistema.
    No descarga de nuevo si el ejecutable existente es valido.
#>

param(
    [string]$Version = '1.13.11',
    [string]$InstallDir = '',
    [string]$Url = 'https://github.com/livekit/livekit/releases/download/v1.13.11/livekit_1.13.11_windows_amd64.zip',
    [string]$ExpectedChecksum = '5d071ea43339f0140d24a66f0b2ff8a7bf6c4d0dceb19b30abca835670213667'
)

$ErrorActionPreference = 'Stop'

. (Join-Path $PSScriptRoot 'lib/common.ps1')

if ([string]::IsNullOrWhiteSpace($InstallDir)) {
    $InstallDir = Join-Path (Get-SirenisRepoRoot) 'tools/livekit-server'
} else {
    $InstallDir = Resolve-SirenisPath $InstallDir
}

$exePath = Join-Path $InstallDir 'livekit-server.exe'

Write-Step "=== Instalador de LiveKit Server v$Version ==="

# Reutilizar instalacion existente
if (Test-Path -LiteralPath $exePath) {
    try {
        $versionOutput = ((& $exePath --version 2>&1) | Out-String).Trim()
    } catch {
        Write-Fail "El ejecutable existe pero no se pudo ejecutar: $($_.Exception.Message)"
        exit 1
    }

    if ($LASTEXITCODE -ne 0 -or [string]::IsNullOrWhiteSpace($versionOutput)) {
        Write-Fail "El ejecutable existe pero no respondio a --version (codigo $LASTEXITCODE)."
        exit 1
    }

    Write-Ok "LiveKit Server ya esta instalado en: $exePath"
    Write-Ok "Version detectada: $versionOutput"

    if ($versionOutput -notmatch [regex]::Escape($Version)) {
        Write-Warn "La version detectada no coincide con la version esperada ($Version). No se reinstala automaticamente."
    }

    exit 0
}

# Crear directorio de destino dentro del proyecto
if (-not (Test-Path -LiteralPath $InstallDir)) {
    New-Item -ItemType Directory -Path $InstallDir -Force | Out-Null
}

$zipPath = Join-Path $InstallDir "livekit_${Version}_windows_amd64.zip"

Write-Info "Descargando LiveKit Server v$Version..."
try {
    [System.Net.ServicePointManager]::SecurityProtocol = [System.Net.SecurityProtocolType]::Tls12
    Invoke-WebRequest -Uri $Url -OutFile $zipPath -UserAgent 'Mozilla/5.0' -TimeoutSec 120 -UseBasicParsing
} catch {
    Write-Fail "Error descargando LiveKit Server: $($_.Exception.Message)"
    exit 1
}

# Verificar checksum
Write-Info 'Verificando integridad (SHA-256)...'
try {
    $actualHash = (Get-FileHash -LiteralPath $zipPath -Algorithm SHA256 -ErrorAction Stop).Hash.ToLower()
} catch {
    Write-Fail "No se pudo calcular el checksum del archivo descargado: $($_.Exception.Message)"
    exit 1
}

if ($actualHash -ne $ExpectedChecksum.ToLower()) {
    Write-Fail "Checksum no coincide. Esperado: $ExpectedChecksum - Obtenido: $actualHash"
    Remove-Item -LiteralPath $zipPath -Force -ErrorAction SilentlyContinue
    exit 1
}
Write-Ok 'Checksum verificado correctamente.'

# Extraer
Write-Info 'Extrayendo binario...'
try {
    Expand-Archive -LiteralPath $zipPath -DestinationPath $InstallDir -Force -ErrorAction Stop
} catch {
    Write-Fail "No se pudo extraer el binario: $($_.Exception.Message)"
    Remove-Item -LiteralPath $zipPath -Force -ErrorAction SilentlyContinue
    exit 1
}

Remove-Item -LiteralPath $zipPath -Force -ErrorAction SilentlyContinue

# Verificar ejecutable
if (-not (Test-Path -LiteralPath $exePath)) {
    Write-Fail 'El ejecutable livekit-server.exe no se encontro tras la extraccion.'
    exit 1
}

try {
    $versionOutput = ((& $exePath --version 2>&1) | Out-String).Trim()
} catch {
    Write-Fail "El ejecutable se extrajo pero no se pudo ejecutar: $($_.Exception.Message)"
    exit 1
}

if ($LASTEXITCODE -ne 0 -or [string]::IsNullOrWhiteSpace($versionOutput)) {
    Write-Fail "El ejecutable extraido no respondio correctamente a --version (codigo $LASTEXITCODE)."
    exit 1
}

Write-Ok "Instalacion completada. Version: $versionOutput"
Write-Ok "Ejecutable: $exePath"
exit 0
