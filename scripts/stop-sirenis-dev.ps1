<#
.SYNOPSIS
    Detiene los servicios de desarrollo iniciados por Sirenis Radio.
.DESCRIPTION
    Detiene unicamente la API de Laravel y LiveKit Server registrados por los
    scripts de inicio del proyecto. Verifica rutas y lineas de comando antes de
    finalizar procesos.
.NOTES
    No detiene MariaDB ni XAMPP.
    No termina procesos PHP de otros proyectos.
    No requiere privilegios administrativos.
#>

param()

$ErrorActionPreference = 'Continue'

. (Join-Path $PSScriptRoot 'lib/common.ps1')

$repoRoot = Get-SirenisRepoRoot
$phpExe = 'C:\php84\php.exe'
$apiDir = Join-Path $repoRoot 'apps/api'
$devLogDir = Join-Path $apiDir 'storage/logs/dev-server'
$laravelPidFile = Join-Path $devLogDir 'laravel-api.pid'

$laravelStatus = 'NO ESTABA EN EJECUCION'
$laravelFailed = $false
$livekitStatus = 'NO ESTABA EN EJECUCION'
$livekitFailed = $false

function Stop-RegisteredProcess {
    param(
        [int]$ProcessId,
        [string]$Description
    )

    try {
        $proc = Get-Process -Id $ProcessId -ErrorAction Stop
        Write-Info "Deteniendo $Description (PID $ProcessId)..."
        $proc.Kill()
        $proc.WaitForExit(5000) | Out-Null
    } catch {
        Write-Warn "No se pudo detener $Description (PID $ProcessId): $($_.Exception.Message)"
        return $false
    }

    if (Get-Process -Id $ProcessId -ErrorAction SilentlyContinue) {
        Write-Fail "$Description (PID $ProcessId) sigue activo."
        return $false
    }

    Write-Ok "$Description detenido (PID $ProcessId)."
    return $true
}

Write-Step '=== Sirenis Radio - Deteniendo servicios de desarrollo ==='
Write-Host ''

# ---------------------------------------------------------------------------
# 1. Laravel API
# ---------------------------------------------------------------------------
Write-Step '[1/2] Laravel API'

$stoppedLaravel = $false
$laravelTarget = $null
$pidRecord = Read-PidFile $laravelPidFile

if ($null -ne $pidRecord -and $null -ne $pidRecord.pid) {
    $candidate = Get-Process -Id ([int]$pidRecord.pid) -ErrorAction SilentlyContinue
    if ($null -ne $candidate) {
        $candidatePath = Get-SafeProcessPath $candidate
        $commandLine = Get-ProcessCommandLine -ProcessId $candidate.Id
        $isPhp = Test-SameFilePath $candidatePath $phpExe
        $isServe = $null -ne $commandLine -and $commandLine -match 'artisan\s+serve'

        if ($isPhp -and $isServe) {
            $laravelTarget = $candidate
        } else {
            Write-Warn "El PID registrado ($($candidate.Id)) no corresponde a 'artisan serve' de este proyecto. No se detiene."
        }
    }
}

if ($null -ne $laravelTarget) {
    # Detener primero los procesos hijos del servidor PHP embebido
    $children = @(Get-CimInstance Win32_Process -Filter "ParentProcessId = $($laravelTarget.Id)" -ErrorAction SilentlyContinue)
    foreach ($child in $children) {
        $childCommand = $child.CommandLine
        if ($null -eq $childCommand) {
            continue
        }

        $isProjectServer = ($childCommand -match [regex]::Escape($apiDir)) -and ($childCommand -match 'server\.php')
        if (-not $isProjectServer) {
            continue
        }

        if (-not (Stop-RegisteredProcess -ProcessId ([int]$child.ProcessId) -Description 'Servidor HTTP PHP hijo')) {
            $laravelFailed = $true
        } else {
            $stoppedLaravel = $true
        }
    }

    if (-not (Stop-RegisteredProcess -ProcessId $laravelTarget.Id -Description 'Laravel artisan serve')) {
        $laravelFailed = $true
    } else {
        $stoppedLaravel = $true
    }
}

# Respaldo: hijos huerfanos del servidor embebido del proyecto (sin PID padre)
$orphanServers = @(Get-CimInstance Win32_Process -Filter "Name = 'php.exe'" -ErrorAction SilentlyContinue | Where-Object {
    $null -ne $_.CommandLine -and
    $_.CommandLine -match [regex]::Escape($apiDir) -and
    $_.CommandLine -match 'server\.php' -and
    $_.CommandLine -match '0\.0\.0\.0:8000'
})

foreach ($orphan in $orphanServers) {
    $stillRunning = Get-Process -Id ([int]$orphan.ProcessId) -ErrorAction SilentlyContinue
    if ($null -eq $stillRunning) {
        continue
    }

    if (-not (Test-SameFilePath (Get-SafeProcessPath $stillRunning) $phpExe)) {
        continue
    }

    if (-not (Stop-RegisteredProcess -ProcessId ([int]$orphan.ProcessId) -Description 'Servidor HTTP PHP huerfano')) {
        $laravelFailed = $true
    } else {
        $stoppedLaravel = $true
    }
}

Remove-PidFile $laravelPidFile

if ($laravelFailed) {
    $laravelStatus = 'ERROR'
} elseif ($stoppedLaravel) {
    $laravelStatus = 'DETENIDO'
} else {
    $laravelStatus = 'NO ESTABA EN EJECUCION'
}

Write-Host ''

# ---------------------------------------------------------------------------
# 2. LiveKit Server
# ---------------------------------------------------------------------------
Write-Step '[2/2] LiveKit Server'

$liveKitStopScript = Join-Path $PSScriptRoot 'stop-livekit-server.ps1'
$liveKitExePath = Join-Path $repoRoot 'tools/livekit-server/livekit-server.exe'
$hadLiveKit = @((Get-Process -Name 'livekit-server' -ErrorAction SilentlyContinue) | Where-Object {
    Test-SameFilePath (Get-SafeProcessPath $_) $liveKitExePath
}).Count -gt 0

if (Test-Path -LiteralPath $liveKitStopScript) {
    try {
        & $liveKitStopScript
        if ($LASTEXITCODE -ne 0) {
            $livekitFailed = $true
        }
    } catch {
        Write-Fail "Error ejecutando el script de parada de LiveKit: $($_.Exception.Message)"
        $livekitFailed = $true
    }
} else {
    Write-Fail "No se encontro $liveKitStopScript"
    $livekitFailed = $true
}

$ownLiveKit = @((Get-Process -Name 'livekit-server' -ErrorAction SilentlyContinue) | Where-Object {
    Test-SameFilePath (Get-SafeProcessPath $_) $liveKitExePath
})

if ($livekitFailed) {
    $livekitStatus = 'ERROR'
} elseif ($ownLiveKit.Count -gt 0) {
    $livekitStatus = 'ERROR (proceso aun activo)'
    $livekitFailed = $true
} elseif ($hadLiveKit) {
    $livekitStatus = 'DETENIDO'
} else {
    $livekitStatus = 'NO ESTABA EN EJECUCION'
}

Write-Host ''
Write-Step '=== Resumen ==='

if ($laravelFailed) {
    Write-Fail "Laravel API: $laravelStatus"
} else {
    Write-Ok "Laravel API: $laravelStatus"
}

if ($livekitFailed) {
    Write-Fail "LiveKit: $livekitStatus"
} else {
    Write-Ok "LiveKit: $livekitStatus"
}

Write-Info 'MariaDB: NO SE MODIFICA (gestionada por XAMPP)'
Write-Host ''

if ($laravelFailed -or $livekitFailed) {
    exit 1
}

exit 0
