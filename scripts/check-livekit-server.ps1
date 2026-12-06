<#
.SYNOPSIS
    Comprueba el estado real de LiveKit Server y sus puertos.
.DESCRIPTION
    Verifica instalacion, version, proceso registrado, ruta del ejecutable,
    puerto TCP de senalizacion y respuesta HTTP. Solo lectura.
.NOTES
    No modifica configuracion ni archivos.
    No requiere privilegios administrativos.
#>

param(
    [string]$InstallDir = '',
    [int]$SignalPort = 7880,
    [int]$WebRTCTCPPort = 7881,
    [int]$WebRTCUDPPortStart = 50000,
    [int]$WebRTCUDPPortEnd = 60000
)

$ErrorActionPreference = 'Continue'

. (Join-Path $PSScriptRoot 'lib/common.ps1')

if ([string]::IsNullOrWhiteSpace($InstallDir)) {
    $InstallDir = Join-Path (Get-SirenisRepoRoot) 'tools/livekit-server'
} else {
    $InstallDir = Resolve-SirenisPath $InstallDir
}

$exePath = Join-Path $InstallDir 'livekit-server.exe'
$pidFile = Join-Path $InstallDir 'livekit-server.pid'
$outLog = Join-Path $InstallDir 'livekit-server.out.log'
$errLog = Join-Path $InstallDir 'livekit-server.err.log'

Write-Step '=== Estado de LiveKit Server ==='

# Instalacion
$installed = Test-Path -LiteralPath $exePath
$versionOutput = ''

if ($installed) {
    Write-Ok "Instalado: SI ($exePath)"
    try {
        $versionOutput = ((& $exePath --version 2>&1) | Out-String).Trim()
        Write-Ok "Version: $versionOutput"
    } catch {
        Write-Warn "Version: no se pudo obtener ($($_.Exception.Message))"
    }
} else {
    Write-Fail 'Instalado: NO'
    Write-Warn 'Ejecute scripts/install-livekit-server.ps1 para instalar.'
}

Write-Host ''

# Proceso
$ownProcesses = @()
$foreignProcesses = @()
$registered = $null
$record = Read-PidFile $pidFile

if ($installed) {
    if ($null -ne $record -and $null -ne $record.pid) {
        $candidate = Get-Process -Id ([int]$record.pid) -ErrorAction SilentlyContinue
        if ($null -ne $candidate -and (Test-SameFilePath (Get-SafeProcessPath $candidate) $exePath)) {
            $registered = $candidate
        }
    }

    $allLiveKit = @(Get-Process -Name 'livekit-server' -ErrorAction SilentlyContinue)
    $ownProcesses = @($allLiveKit | Where-Object { Test-SameFilePath (Get-SafeProcessPath $_) $exePath })
    $foreignProcesses = @($allLiveKit | Where-Object { -not (Test-SameFilePath (Get-SafeProcessPath $_) $exePath) })
}

if ($registered) {
    Write-Ok "Proceso registrado: SI (PID: $($registered.Id), inicio: $($registered.StartTime))"
} elseif ($ownProcesses.Count -gt 0) {
    Write-Warn "Proceso del proyecto detectado sin PID registrado: PID: $($ownProcesses[0].Id)"
} else {
    Write-Warn 'Proceso registrado: NO'
}

if ($foreignProcesses.Count -gt 0) {
    foreach ($foreign in $foreignProcesses) {
        Write-Warn "Otra instancia de livekit-server (otro proyecto): PID: $($foreign.Id), ruta: $(Get-SafeProcessPath $foreign)"
    }
}

Write-Host ''

# Puertos
Write-Step 'Verificacion de puertos:'
$signalListening = Test-TcpPort -Port $SignalPort
$webrtcListening = Test-TcpPort -Port $WebRTCTCPPort

if ($signalListening) {
    Write-Ok "  Puerto $SignalPort (senalizacion TCP): ESCUCHANDO"
} else {
    Write-Warn "  Puerto $SignalPort (senalizacion TCP): LIBRE"
}

if ($webrtcListening) {
    Write-Ok "  Puerto $WebRTCTCPPort (WebRTC TCP): ESCUCHANDO"
} else {
    Write-Warn "  Puerto $WebRTCTCPPort (WebRTC TCP): LIBRE"
}

# HTTP
$httpStatus = 0
if ($signalListening) {
    $httpStatus = Get-HttpStatusCode -Url ('http://127.0.0.1:' + $SignalPort + '/') -TimeoutSeconds 5
}

if ($httpStatus -gt 0) {
    Write-Ok "  HTTP http://127.0.0.1:$SignalPort/: RESPONDE (codigo $httpStatus)"
} else {
    Write-Warn "  HTTP http://127.0.0.1:$SignalPort/: NO RESPONDE"
}

Write-Host ''

# Estado real
if (-not $installed) {
    Write-Fail 'ESTADO: NO INSTALADO'
} elseif ($ownProcesses.Count -gt 0 -and $signalListening -and $httpStatus -gt 0) {
    Write-Ok 'ESTADO: FUNCIONANDO'
} elseif ($ownProcesses.Count -gt 0 -or $signalListening) {
    Write-Warn 'ESTADO: INCOMPLETO (proceso o puerto presente, servicio no confirmado)'
} else {
    Write-Warn 'ESTADO: DETENIDO'
}

Write-Host ''
Write-Info "Rango WebRTC UDP: $WebRTCUDPPortStart - $WebRTCUDPPortEnd (no se abren puertos automaticamente)"
Write-Info "PID: $pidFile"
Write-Info "Logs: $outLog"
Write-Info "      $errLog"

if (-not $installed) {
    exit 1
}

exit 0
