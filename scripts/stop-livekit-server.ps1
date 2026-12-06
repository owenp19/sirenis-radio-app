<#
.SYNOPSIS
    Detiene LiveKit Server iniciado por los scripts de Sirenis Radio.
.DESCRIPTION
    Usa el PID registrado por start-livekit-server.ps1 y verifica que el proceso
    corresponda al ejecutable del proyecto. No detiene instancias de otros proyectos.
.NOTES
    No elimina archivos de instalacion ni configuracion.
    No requiere privilegios administrativos.
#>

param(
    [string]$InstallDir = '',
    [string]$ProcessName = 'livekit-server'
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

Write-Step '=== Deteniendo LiveKit Server ==='

if (-not (Test-Path -LiteralPath $exePath)) {
    Write-Warn "No se encontro el ejecutable esperado: $exePath"
}

$targets = @()
$record = Read-PidFile $pidFile

# Prioridad: PID registrado por el script de inicio
if ($null -ne $record -and $null -ne $record.pid) {
    $registered = Get-Process -Id ([int]$record.pid) -ErrorAction SilentlyContinue
    if ($null -ne $registered) {
        if (Test-SameFilePath (Get-SafeProcessPath $registered) $exePath) {
            $targets += $registered
        } else {
            Write-Warn "El PID registrado ($($registered.Id)) no corresponde al ejecutable de Sirenis Radio. No se detiene."
            Remove-PidFile $pidFile
        }
    } else {
        Remove-PidFile $pidFile
    }
}

# Respaldo: procesos con el mismo nombre Y la misma ruta de ejecutable del proyecto
if ($targets.Count -eq 0) {
    $sameName = @(Get-Process -Name $ProcessName -ErrorAction SilentlyContinue)
    $targets = @($sameName | Where-Object { Test-SameFilePath (Get-SafeProcessPath $_) $exePath })

    if ($targets.Count -gt 0) {
        Write-Warn 'No habia PID registrado; se verifico la ruta del ejecutable antes de detener.'
    }
}

if ($targets.Count -eq 0) {
    Write-Ok 'LiveKit Server no esta ejecutandose (o pertenece a otro proyecto).'
    Remove-PidFile $pidFile
    exit 0
}

$failed = $false

foreach ($proc in $targets) {
    Write-Info "Deteniendo proceso PID: $($proc.Id) ..."
    try {
        $proc.Kill()
        $proc.WaitForExit(5000) | Out-Null
    } catch {
        Write-Warn "No se pudo detener el proceso PID $($proc.Id): $($_.Exception.Message)"
    }

    if (Get-Process -Id $proc.Id -ErrorAction SilentlyContinue) {
        Write-Fail "El proceso PID $($proc.Id) sigue activo."
        $failed = $true
    } else {
        Write-Ok "Proceso PID $($proc.Id) detenido."
    }
}

if ($failed) {
    exit 1
}

Remove-PidFile $pidFile
Write-Ok 'LiveKit Server detenido.'
exit 0
