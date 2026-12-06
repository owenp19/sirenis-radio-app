<#
.SYNOPSIS
    Inicia el entorno de desarrollo completo de Sirenis Radio.
.DESCRIPTION
    Verifica e inicia los servicios necesarios para el desarrollo local:
    1. MariaDB de XAMPP (reutiliza la instancia existente; valida SQL real con Laravel).
    2. LiveKit Server (tools/livekit-server/).
    3. API de Laravel (apps/api/).
.NOTES
    No requiere privilegios administrativos.
    No inicia servicios duplicados.
    No detiene XAMPP ni MariaDB.
    No abre puertos en el firewall.
    Detiene el procedimiento si falla un componente obligatorio.
#>

param(
    [switch]$SkipLiveKit,
    [switch]$SkipLaravel
)

$ErrorActionPreference = 'Continue'

. (Join-Path $PSScriptRoot 'lib/common.ps1')

$repoRoot = Get-SirenisRepoRoot
$phpExe = 'C:\php84\php.exe'
$apiDir = Join-Path $repoRoot 'apps/api'
$devLogDir = Join-Path $apiDir 'storage/logs/dev-server'
$laravelPidFile = Join-Path $devLogDir 'laravel-api.pid'
$laravelOutLog = Join-Path $devLogDir 'laravel.out.log'
$laravelErrLog = Join-Path $devLogDir 'laravel.err.log'
$liveKitExe = Join-Path $repoRoot 'tools/livekit-server/livekit-server.exe'
$liveKitPort = 7880
$laravelPort = 8000
$laravelHealthUrl = 'http://127.0.0.1:' + $laravelPort + '/up'

$mariadbOk = $false
$mariadbStatus = 'ERROR'
$livekitOk = $false
$livekitStatus = 'ERROR'
$laravelOk = $false
$laravelStatus = 'ERROR'

function Show-Summary {
    Write-Host ''
    Write-Step '=== Resumen ==='

    if ($mariadbOk) {
        Write-Ok "MariaDB: $mariadbStatus"
    } else {
        Write-Fail "MariaDB: $mariadbStatus"
    }

    if ($livekitOk) {
        if ($livekitStatus -eq 'OMITIDO') {
            Write-Warn "LiveKit: $livekitStatus"
        } else {
            Write-Ok "LiveKit: $livekitStatus"
        }
    } else {
        Write-Fail "LiveKit: $livekitStatus"
    }

    if ($laravelOk) {
        if ($laravelStatus -eq 'OMITIDO') {
            Write-Warn "Laravel API: $laravelStatus"
        } else {
            Write-Ok "Laravel API: $laravelStatus"
        }
    } else {
        Write-Fail "Laravel API: $laravelStatus"
    }

    Write-Host ''
    Write-Info "Logs Laravel: $laravelOutLog"
    Write-Info "              $laravelErrLog"
    Write-Info 'Detener servicios del proyecto: .\scripts\stop-sirenis-dev.ps1'
}

Write-Step '=== Sirenis Radio - Entorno de Desarrollo ==='
Write-Info "Fecha: $(Get-Date)"
Write-Host ''

# ---------------------------------------------------------------------------
# 1. MariaDB de XAMPP
# ---------------------------------------------------------------------------
Write-Step '[1/3] MariaDB (XAMPP)'

$mysqlPort = 3306
$mysqlListening = Test-TcpPort -Port $mysqlPort -TimeoutMilliseconds 1500

if (-not $mysqlListening) {
    $mysqlService = Get-Service -Name 'mysql' -ErrorAction SilentlyContinue
    $serviceStartFailed = $false

    if ($null -ne $mysqlService -and $mysqlService.Status -ne 'Running') {
        Write-Info 'MariaDB esta detenido. Intentando iniciar el servicio XAMPP "mysql"...'
        try {
            Start-Service -Name 'mysql' -ErrorAction Stop
            Write-Info 'Servicio "mysql" iniciado. Esperando el puerto 3306...'
        } catch {
            $serviceStartFailed = $true
            Write-Warn "No se pudo iniciar el servicio sin elevacion: $($_.Exception.Message)"
            Write-Warn 'Inicie MySQL/MariaDB desde el Panel de Control de XAMPP y vuelva a ejecutar este script.'
        }
    } elseif ($null -eq $mysqlService) {
        $serviceStartFailed = $true
        Write-Warn 'No existe el servicio "mysql". Inicie MariaDB desde el Panel de Control de XAMPP.'
    }

    if ($serviceStartFailed) {
        $mysqlListening = Wait-TcpPort -Port $mysqlPort -TimeoutSeconds 5
    } else {
        $mysqlListening = Wait-TcpPort -Port $mysqlPort -TimeoutSeconds 30
    }
}

if (-not $mysqlListening) {
    Write-Fail 'MariaDB no escucha en 127.0.0.1:3306. No se intenta iniciar una segunda instancia.'
    Show-Summary
    exit 1
}

if (-not (Test-Path -LiteralPath $phpExe)) {
    Write-Fail "No se encontro PHP 8.4 en $phpExe"
    Show-Summary
    exit 1
}

if (-not (Test-Path -LiteralPath $apiDir)) {
    Write-Fail "No se encontro el directorio de Laravel: $apiDir"
    Show-Summary
    exit 1
}

Write-Info 'MariaDB responde por TCP. Validando conexion SQL real con Laravel...'

Push-Location $apiDir
try {
    $dbOutputLines = & $phpExe artisan db:show --no-interaction 2>&1
    $dbExitCode = $LASTEXITCODE
} catch {
    $dbOutputLines = @($_.Exception.Message)
    $dbExitCode = 1
} finally {
    Pop-Location
}

$dbOutput = ($dbOutputLines | Out-String)

if ($dbExitCode -ne 0) {
    Write-Fail "Laravel no pudo consultar MariaDB (codigo $dbExitCode)."
    Write-Host $dbOutput
    Show-Summary
    exit 1
}

if ($dbOutput -notmatch 'MariaDB' -or $dbOutput -notmatch 'sirenis_radio') {
    Write-Fail 'La conexion SQL respondio, pero no se confirmo el motor MariaDB o la base de datos sirenis_radio.'
    Write-Host $dbOutput
    Show-Summary
    exit 1
}

$mariadbOk = $true
$mariadbStatus = 'CONECTADO (SQL validado: MariaDB / sirenis_radio)'
Write-Ok "MariaDB: $mariadbStatus"
Write-Host ''

# ---------------------------------------------------------------------------
# 2. LiveKit Server
# ---------------------------------------------------------------------------
if ($SkipLiveKit) {
    $livekitOk = $true
    $livekitStatus = 'OMITIDO'
    Write-Warn '[2/3] Saltando LiveKit Server (por solicitud del usuario).'
    Write-Host ''
} else {
    Write-Step '[2/3] LiveKit Server'

    $installScript = Join-Path $PSScriptRoot 'install-livekit-server.ps1'
    $startScript = Join-Path $PSScriptRoot 'start-livekit-server.ps1'

    $installExit = 1
    if (Test-Path -LiteralPath $installScript) {
        try {
            & $installScript
            $installExit = $LASTEXITCODE
        } catch {
            $installExit = 1
            Write-Fail "Error ejecutando el instalador: $($_.Exception.Message)"
        }
    } else {
        Write-Fail "No se encontro $installScript"
    }

    if ($installExit -ne 0) {
        Write-Fail "Instalacion de LiveKit fallida (codigo $installExit)."
        Show-Summary
        exit 1
    }

    $startExit = 1
    if (Test-Path -LiteralPath $startScript) {
        try {
            & $startScript
            $startExit = $LASTEXITCODE
        } catch {
            $startExit = 1
            Write-Fail "Error ejecutando el inicio de LiveKit: $($_.Exception.Message)"
        }
    } else {
        Write-Fail "No se encontro $startScript"
    }

    if ($startExit -ne 0) {
        Write-Fail "Inicio de LiveKit fallido (codigo $startExit)."
        Show-Summary
        exit 1
    }

    # Verificacion independiente del orquestador
    $liveKitProcesses = @(Get-Process -Name 'livekit-server' -ErrorAction SilentlyContinue)
    $ownLiveKit = @($liveKitProcesses | Where-Object { Test-SameFilePath (Get-SafeProcessPath $_) $liveKitExe })
    $liveKitHttp = 0

    if (Test-TcpPort -Port $liveKitPort) {
        $liveKitHttp = Get-HttpStatusCode -Url ('http://127.0.0.1:' + $liveKitPort + '/') -TimeoutSeconds 5
    }

    if ($ownLiveKit.Count -gt 0 -and (Test-TcpPort -Port $liveKitPort) -and $liveKitHttp -gt 0) {
        $livekitOk = $true
        $livekitStatus = "INICIADO (PID $($ownLiveKit[0].Id), puerto $liveKitPort, HTTP $liveKitHttp)"
        Write-Ok "LiveKit: $livekitStatus"
    } else {
        $livekitStatus = 'ERROR (proceso, puerto o HTTP no confirmados)'
        Write-Fail "LiveKit: $livekitStatus"
        Show-Summary
        exit 1
    }

    Write-Host ''
}

# ---------------------------------------------------------------------------
# 3. Laravel API
# ---------------------------------------------------------------------------
if ($SkipLaravel) {
    $laravelOk = $true
    $laravelStatus = 'OMITIDO'
    Write-Warn '[3/3] Saltando Laravel API (por solicitud del usuario).'
    Write-Host ''
} else {
    Write-Step '[3/3] Laravel API'

    if (-not (Test-Path -LiteralPath $phpExe)) {
        Write-Fail "No se encontro PHP 8.4 en $phpExe"
        Show-Summary
        exit 1
    }

    if (-not (Test-Path -LiteralPath $apiDir)) {
        Write-Fail "No se encontro el directorio de Laravel: $apiDir"
        Show-Summary
        exit 1
    }

    $laravelPortOpen = Test-TcpPort -Port $laravelPort
    $registeredLaravel = $null
    $pidRecord = Read-PidFile $laravelPidFile

    if ($null -ne $pidRecord -and $null -ne $pidRecord.pid) {
        $candidate = Get-Process -Id ([int]$pidRecord.pid) -ErrorAction SilentlyContinue
        if ($null -ne $candidate) {
            $commandLine = Get-ProcessCommandLine -ProcessId $candidate.Id
            $isPhp = Test-SameFilePath (Get-SafeProcessPath $candidate) $phpExe
            $isServe = $null -ne $commandLine -and $commandLine -match 'artisan\s+serve'

            if ($isPhp -and $isServe) {
                $registeredLaravel = $candidate
            }
        }
    }

    if ($null -ne $registeredLaravel) {
        if (Wait-HttpStatus -Url $laravelHealthUrl -ExpectedStatus @(200) -TimeoutSeconds 10) {
            $laravelOk = $true
            $laravelStatus = "YA EN EJECUCION (PID $($registeredLaravel.Id))"
            Write-Ok "Laravel API: $laravelStatus"
        } else {
            Write-Fail "El proceso registrado (PID $($registeredLaravel.Id)) no responde en $laravelHealthUrl"
            $errTail = Get-LogTail -Path $laravelErrLog -Lines 20
            if ($errTail) { Write-Host $errTail }
            $laravelStatus = 'ERROR (proceso registrado sin respuesta)'
            Show-Summary
            exit 1
        }
    } elseif ($laravelPortOpen) {
        if (Wait-HttpStatus -Url $laravelHealthUrl -ExpectedStatus @(200) -TimeoutSeconds 10) {
            $laravelOk = $true
            $laravelStatus = "YA EN EJECUCION (no registrado por este script)"
            Write-Ok "Laravel API: $laravelStatus"
        } else {
            Write-Fail "El puerto $laravelPort esta ocupado por otro servicio y $laravelHealthUrl no responde."
            $laravelStatus = 'ERROR (puerto ocupado por otro proceso)'
            Show-Summary
            exit 1
        }
    } else {
        if (-not (Test-Path -LiteralPath $devLogDir)) {
            New-Item -ItemType Directory -Path $devLogDir -Force | Out-Null
        }

        if (Test-Path -LiteralPath $laravelOutLog) {
            Remove-Item -LiteralPath $laravelOutLog -Force -ErrorAction SilentlyContinue
        }
        if (Test-Path -LiteralPath $laravelErrLog) {
            Remove-Item -LiteralPath $laravelErrLog -Force -ErrorAction SilentlyContinue
        }

        Write-Info "Iniciando Laravel API en 0.0.0.0:$laravelPort ..."

        try {
            $laravelProcess = Start-Process -FilePath $phpExe `
                -ArgumentList @('artisan', 'serve', '--host=0.0.0.0', '--port=8000') `
                -WorkingDirectory $apiDir `
                -RedirectStandardOutput $laravelOutLog `
                -RedirectStandardError $laravelErrLog `
                -WindowStyle Hidden `
                -PassThru `
                -ErrorAction Stop
        } catch {
            Write-Fail "No se pudo crear el proceso de Laravel: $($_.Exception.Message)"
            $laravelStatus = 'ERROR (no se pudo crear el proceso)'
            Show-Summary
            exit 1
        }

        $started = Wait-HttpStatus -Url $laravelHealthUrl -ExpectedStatus @(200) -TimeoutSeconds 40
        $laravelProcess.Refresh()

        if ($laravelProcess.HasExited) {
            Write-Fail "Laravel termino inesperadamente (codigo $($laravelProcess.ExitCode))."
            $outTail = Get-LogTail -Path $laravelOutLog -Lines 20
            $errTail = Get-LogTail -Path $laravelErrLog -Lines 20
            if ($outTail) { Write-Info "--- $laravelOutLog ---"; Write-Host $outTail }
            if ($errTail) { Write-Info "--- $laravelErrLog ---"; Write-Host $errTail }
            $laravelStatus = 'ERROR (proceso terminado)'
            Show-Summary
            exit 1
        }

        if (-not $started) {
            try { $laravelProcess.Kill(); $laravelProcess.WaitForExit(5000) } catch { }
            Write-Fail "Laravel no respondio con HTTP 200 en $laravelHealthUrl dentro del tiempo esperado."
            $errTail = Get-LogTail -Path $laravelErrLog -Lines 20
            if ($errTail) { Write-Info "--- $laravelErrLog ---"; Write-Host $errTail }
            $laravelStatus = 'ERROR (sin respuesta HTTP)'
            Show-Summary
            exit 1
        }

        if (-not (Test-TcpPort -Port $laravelPort)) {
            try { $laravelProcess.Kill(); $laravelProcess.WaitForExit(5000) } catch { }
            Write-Fail "Laravel no escucha en el puerto TCP $laravelPort."
            $laravelStatus = 'ERROR (puerto no escucha)'
            Show-Summary
            exit 1
        }

        $saved = Write-PidFile -Path $laravelPidFile -Data ([ordered]@{
            pid = $laravelProcess.Id
            executable = $phpExe
            workingDirectory = $apiDir
            port = $laravelPort
            startedAt = (Get-Date).ToString('o')
        })

        if (-not $saved) {
            Write-Warn "Laravel esta activo, pero no se pudo escribir el PID en $laravelPidFile"
        }

        $laravelOk = $true
        $laravelStatus = "INICIADO (PID $($laravelProcess.Id), puerto $laravelPort, HTTP 200)"
        Write-Ok "Laravel API: $laravelStatus"
    }

    Write-Host ''
}

Show-Summary

if (-not $mariadbOk -or -not $livekitOk -or -not $laravelOk) {
    exit 1
}

exit 0
