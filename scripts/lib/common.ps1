<#
.SYNOPSIS
    Utilidades compartidas para los scripts de desarrollo de Sirenis Radio.
.DESCRIPTION
    Funciones de verificacion de procesos, puertos, HTTP, PID y logs.
    Compatible con Windows PowerShell 5.1 y PowerShell 7.
    No requiere privilegios administrativos.
#>

$script:SirenisRepoRoot = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)

function Get-SirenisRepoRoot {
    return $script:SirenisRepoRoot
}

function Resolve-SirenisPath {
    param([string]$Path)

    if ([string]::IsNullOrWhiteSpace($Path)) {
        return $null
    }

    if ([System.IO.Path]::IsPathRooted($Path)) {
        return [System.IO.Path]::GetFullPath($Path)
    }

    return [System.IO.Path]::GetFullPath((Join-Path $script:SirenisRepoRoot $Path))
}

function Get-NormalizedFullPath {
    param([string]$Path)

    if ([string]::IsNullOrWhiteSpace($Path)) {
        return $null
    }

    try {
        return [System.IO.Path]::GetFullPath($Path)
    } catch {
        return $Path
    }
}

function Test-SameFilePath {
    param(
        [string]$PathA,
        [string]$PathB
    )

    $a = Get-NormalizedFullPath $PathA
    $b = Get-NormalizedFullPath $PathB

    if (-not $a -or -not $b) {
        return $false
    }

    return [string]::Equals($a, $b, [System.StringComparison]::OrdinalIgnoreCase)
}

function Test-TcpPort {
    param(
        [int]$Port,
        [string]$ComputerName = '127.0.0.1',
        [int]$TimeoutMilliseconds = 1000
    )

    $client = New-Object System.Net.Sockets.TcpClient

    try {
        $async = $client.BeginConnect($ComputerName, $Port, $null, $null)
        if (-not $async.AsyncWaitHandle.WaitOne($TimeoutMilliseconds, $false)) {
            return $false
        }

        $client.EndConnect($async)
        return $true
    } catch {
        return $false
    } finally {
        $client.Close()
    }
}

function Wait-TcpPort {
    param(
        [int]$Port,
        [string]$ComputerName = '127.0.0.1',
        [int]$TimeoutSeconds = 30
    )

    $deadline = (Get-Date).AddSeconds($TimeoutSeconds)

    while ((Get-Date) -lt $deadline) {
        if (Test-TcpPort -Port $Port -ComputerName $ComputerName) {
            return $true
        }
        Start-Sleep -Milliseconds 500
    }

    return $false
}

function Get-HttpStatusCode {
    param(
        [string]$Url,
        [int]$TimeoutSeconds = 5
    )

    try {
        $response = Invoke-WebRequest -Uri $Url -Method Get -UseBasicParsing -TimeoutSec $TimeoutSeconds -ErrorAction Stop
        return [int]$response.StatusCode
    } catch {
        $response = $_.Exception.Response
        if ($null -ne $response) {
            try {
                return [int]$response.StatusCode
            } catch {
                return 0
            }
        }
        return 0
    }
}

function Wait-HttpStatus {
    param(
        [string]$Url,
        [int[]]$ExpectedStatus = @(200),
        [int]$TimeoutSeconds = 30
    )

    $deadline = (Get-Date).AddSeconds($TimeoutSeconds)

    while ((Get-Date) -lt $deadline) {
        $status = Get-HttpStatusCode -Url $Url -TimeoutSeconds 3
        if ($ExpectedStatus -contains $status) {
            return $true
        }
        Start-Sleep -Milliseconds 500
    }

    return $false
}

function Get-SafeProcessPath {
    param($Process)

    if ($null -eq $Process) {
        return $null
    }

    try {
        return $Process.Path
    } catch {
        return $null
    }
}

function Get-ProcessCommandLine {
    param([int]$ProcessId)

    try {
        $info = Get-CimInstance Win32_Process -Filter "ProcessId = $ProcessId" -ErrorAction Stop
        if ($null -ne $info) {
            return $info.CommandLine
        }
        return $null
    } catch {
        return $null
    }
}

function Read-PidFile {
    param([string]$Path)

    if (-not (Test-Path -LiteralPath $Path)) {
        return $null
    }

    try {
        $raw = Get-Content -LiteralPath $Path -Raw -ErrorAction Stop
        if ([string]::IsNullOrWhiteSpace($raw)) {
            return $null
        }
        return ($raw | ConvertFrom-Json)
    } catch {
        return $null
    }
}

function Write-PidFile {
    param(
        [string]$Path,
        $Data
    )

    try {
        $parent = Split-Path -Parent $Path
        if (-not (Test-Path -LiteralPath $parent)) {
            New-Item -ItemType Directory -Path $parent -Force | Out-Null
        }

        ($Data | ConvertTo-Json -Depth 4) | Set-Content -LiteralPath $Path -Encoding ASCII
        return $true
    } catch {
        return $false
    }
}

function Remove-PidFile {
    param([string]$Path)

    if (Test-Path -LiteralPath $Path) {
        Remove-Item -LiteralPath $Path -Force -ErrorAction SilentlyContinue
    }
}

function Get-LogTail {
    param(
        [string]$Path,
        [int]$Lines = 15
    )

    if ([string]::IsNullOrWhiteSpace($Path) -or -not (Test-Path -LiteralPath $Path)) {
        return ''
    }

    try {
        return ((Get-Content -LiteralPath $Path -Tail $Lines -ErrorAction Stop) -join [Environment]::NewLine)
    } catch {
        return ''
    }
}

function Write-Step {
    param([string]$Message)
    Write-Host $Message -ForegroundColor Cyan
}

function Write-Info {
    param([string]$Message)
    Write-Host $Message -ForegroundColor Gray
}

function Write-Ok {
    param([string]$Message)
    Write-Host $Message -ForegroundColor Green
}

function Write-Warn {
    param([string]$Message)
    Write-Host $Message -ForegroundColor Yellow
}

function Write-Fail {
    param([string]$Message)
    Write-Host $Message -ForegroundColor Red
}
