<#
.SYNOPSIS
    Inicia LiveKit Server en modo de desarrollo para Sirenis Radio.
.DESCRIPTION
    Inicia livekit-server.exe en segundo plano con el modo --dev.
    Verifica que el ejecutable exista, que no haya otra instancia, que el puerto
    este libre, y espera a que el servidor escuche antes de informar exito.
.NOTES
    No requiere privilegios administrativos.
    No abre puertos en el firewall.
    Registra el PID para que stop-livekit-server.ps1 detenga solo esta instancia.
#>

param(
    [string]$InstallDir = '',
    [string]$BindAddress = '0.0.0.0',
    [int]$Port = 7880,
    [string]$LogFile = ''
)

$ErrorActionPreference = 'Stop'

. (Join-Path $PSScriptRoot 'lib/common.ps1')

if ([string]::IsNullOrWhiteSpace($InstallDir)) {
    $InstallDir = Join-Path (Get-SirenisRepoRoot) 'tools/livekit-server'
} else {
    $InstallDir = Resolve-SirenisPath $InstallDir
}

if ([string]::IsNullOrWhiteSpace($LogFile)) {
    $LogFile = Join-Path $InstallDir 'livekit-server.out.log'
} else {
    $LogFile = Resolve-SirenisPath $LogFile
}

$exePath = Join-Path $InstallDir 'livekit-server.exe'
$errorLog = Join-Path $InstallDir 'livekit-server.err.log'
$pidFile = Join-Path $InstallDir 'livekit-server.pid'

Write-Step '=== Iniciando LiveKit Server ==='

# 1. Comprobar que el ejecutable existe
if (-not (Test-Path -LiteralPath $exePath)) {
    Write-Fail 'LiveKit Server no esta instalado. Ejecute primero scripts/install-livekit-server.ps1'
    exit 1
}

# 2. Comprobar instancia registrada previamente
$record = Read-PidFile $pidFile
if ($null -ne $record -and $null -ne $record.pid) {
    $registered = Get-Process -Id ([int]$record.pid) -ErrorAction SilentlyContinue
    if ($null -ne $registered -and (Test-SameFilePath (Get-SafeProcessPath $registered) $exePath)) {
        if (Test-TcpPort -Port $Port) {
            Write-Ok "LiveKit Server ya esta en ejecucion (PID: $($registered.Id))."
            exit 0
        }

        Write-Warn "Existe un proceso registrado (PID: $($registered.Id)) pero el puerto $Port no responde. Se esperara unos segundos..."
        if (Wait-TcpPort -Port $Port -TimeoutSeconds 5) {
            Write-Ok "LiveKit Server ya esta en ejecucion (PID: $($registered.Id))."
            exit 0
        }

        Write-Fail 'La instancia registrada no esta escuchando. Detengala con scripts/stop-livekit-server.ps1 y revise los logs.'
        exit 1
    }
}

# 3. Comprobar cualquier otra instancia de LiveKit
$liveKitProcesses = @(Get-Process -Name 'livekit-server' -ErrorAction SilentlyContinue)
$ownProcesses = @($liveKitProcesses | Where-Object { Test-SameFilePath (Get-SafeProcessPath $_) $exePath })
$foreignProcesses = @($liveKitProcesses | Where-Object { -not (Test-SameFilePath (Get-SafeProcessPath $_) $exePath) })

if ($ownProcesses.Count -gt 0) {
    if (Wait-TcpPort -Port $Port -TimeoutSeconds 5) {
        Write-Ok "LiveKit Server ya esta en ejecucion (PID: $($ownProcesses[0].Id))."
        exit 0
    }

    Write-Fail "Hay una instancia de LiveKit de este proyecto (PID: $($ownProcesses[0].Id)) que no responde en el puerto $Port. Use scripts/stop-livekit-server.ps1."
    exit 1
}

if ($foreignProcesses.Count -gt 0) {
    $foreign = $foreignProcesses[0]
    $foreignPath = Get-SafeProcessPath $foreign
    Write-Fail "Ya hay otra instancia de livekit-server en ejecucion (PID: $($foreign.Id), ruta: $foreignPath). No se inicia una segunda instancia."
    exit 1
}

# 4. Comprobar que el puerto este disponible
if (Test-TcpPort -Port $Port) {
    Write-Fail "El puerto $Port ya esta en uso por otro proceso. LiveKit Server no puede iniciarse."
    exit 1
}

# 5. Iniciar el servidor en segundo plano
New-Item -ItemType Directory -Path $InstallDir -Force | Out-Null
if (Test-Path -LiteralPath $LogFile) {
    Remove-Item -LiteralPath $LogFile -Force -ErrorAction SilentlyContinue
}
if (Test-Path -LiteralPath $errorLog) {
    Remove-Item -LiteralPath $errorLog -Force -ErrorAction SilentlyContinue
}

Write-Info "Iniciando LiveKit Server en ${BindAddress}:$Port (modo desarrollo)..."

$arguments = @('--dev', '--bind', $BindAddress, '--port', [string]$Port)

# Claves de API locales (archivo ignorado por git). Sin ellas, --dev usa devkey/secret
# y el secreto no cumple el minimo de 32 bytes exigido por HS256 en el backend.
$configFile = Join-Path $InstallDir 'livekit.dev.yaml'
if (Test-Path -LiteralPath $configFile) {
    $arguments += @('--config', $configFile)
    Write-Info "Usando configuracion local: $configFile"
}

try {
    $process = Start-Process -FilePath $exePath `
        -ArgumentList $arguments `
        -WorkingDirectory $InstallDir `
        -RedirectStandardOutput $LogFile `
        -RedirectStandardError $errorLog `
        -WindowStyle Hidden `
        -PassThru `
        -ErrorAction Stop
} catch {
    Write-Fail "No se pudo crear el proceso de LiveKit Server: $($_.Exception.Message)"
    exit 1
}

if ($null -eq $process) {
    Write-Fail 'Start-Process no devolvio un proceso valido para LiveKit Server.'
    exit 1
}

# 6. Esperar a que el servidor este escuchando
Write-Info "Proceso creado (PID: $($process.Id)). Esperando el puerto $Port..."
$listening = Wait-TcpPort -Port $Port -TimeoutSeconds 20

$process.Refresh()
if ($process.HasExited) {
    $outTail = Get-LogTail -Path $LogFile -Lines 20
    $errTail = Get-LogTail -Path $errorLog -Lines 20
    Write-Fail "LiveKit Server termino inesperadamente (codigo de salida: $($process.ExitCode))."
    if ($outTail) { Write-Info "--- $LogFile ---"; Write-Host $outTail }
    if ($errTail) { Write-Info "--- $errorLog ---"; Write-Host $errTail }
    exit 1
}

if (-not $listening) {
    try { $process.Kill(); $process.WaitForExit(5000) } catch { }
    Write-Fail "LiveKit Server no comenzo a escuchar en el puerto $Port dentro del tiempo esperado."
    $errTail = Get-LogTail -Path $errorLog -Lines 20
    if ($errTail) { Write-Info "--- $errorLog ---"; Write-Host $errTail }
    exit 1
}

# 7. Comprobar el proceso y el puerto TCP
$liveProcess = Get-Process -Id $process.Id -ErrorAction SilentlyContinue
if ($null -eq $liveProcess -or -not (Test-SameFilePath (Get-SafeProcessPath $liveProcess) $exePath)) {
    Write-Fail 'El proceso de LiveKit Server ya no esta activo o no corresponde al ejecutable esperado.'
    exit 1
}

if (-not (Test-TcpPort -Port $Port)) {
    Write-Fail "El puerto TCP $Port no responde aunque el proceso este activo."
    exit 1
}

# 8. Comprobar respuesta HTTP (cualquier codigo HTTP confirma que el listener responde)
$signalUrl = 'http://127.0.0.1:' + $Port + '/'
$httpStatus = Get-HttpStatusCode -Url $signalUrl -TimeoutSeconds 5
if ($httpStatus -le 0) {
    try { $process.Kill(); $process.WaitForExit(5000) } catch { }
    Write-Fail "LiveKit Server escucha en TCP pero no respondio por HTTP en $signalUrl."
    $errTail = Get-LogTail -Path $errorLog -Lines 20
    if ($errTail) { Write-Info "--- $errorLog ---"; Write-Host $errTail }
    exit 1
}

# 9. Registrar PID de esta instancia
$saved = Write-PidFile -Path $pidFile -Data ([ordered]@{
    pid = $process.Id
    executable = $exePath
    bindAddress = $BindAddress
    port = $Port
    startedAt = (Get-Date).ToString('o')
})

if (-not $saved) {
    Write-Warn "LiveKit Server esta activo, pero no se pudo escribir el PID en $pidFile."
}

Write-Ok 'LiveKit Server INICIADO correctamente.'
Write-Ok "  PID: $($process.Id)"
Write-Ok "  Senalizacion: ${BindAddress}:$Port (HTTP $httpStatus / WebSocket ws://127.0.0.1:$Port)"
Write-Info "  Logs: $LogFile"
Write-Info "         $errorLog"
exit 0
