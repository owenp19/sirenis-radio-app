param(
    [switch]$IncludeLiveKitBinary,
    [switch]$IncludeApk
)

$ErrorActionPreference = "Stop"

# ==========================================
# SIRENIS RADIO - EXPORTADOR ZIP
# ==========================================

$ProjectRoot = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$ProjectName = Split-Path $ProjectRoot -Leaf

$Timestamp = Get-Date -Format "yyyyMMdd_HHmmss"

$ZipPath = Join-Path `
    (Split-Path $ProjectRoot -Parent) `
    "Sirenis-Radio_$Timestamp.zip"

Write-Host ""
Write-Host "==========================================" -ForegroundColor Cyan
Write-Host "       SIRENIS RADIO - EXPORTADOR ZIP"
Write-Host "==========================================" -ForegroundColor Cyan

Write-Host "Proyecto: $ProjectRoot"

# ==========================================
# VALIDAR ESTRUCTURA
# ==========================================

if (!(Test-Path "$ProjectRoot\apps\mobile") -or
    !(Test-Path "$ProjectRoot\apps\api") -or
    !(Test-Path "$ProjectRoot\scripts")) {

    throw "La estructura del proyecto no es válida."
}

# ==========================================
# DIRECTORIOS EXCLUIDOS
# ==========================================

$ExcludedDirectories = @(
    "node_modules",
    "vendor",
    ".git",
    ".angular",
    ".turbo",
    ".cache",
    "coverage",
    "playwright-report",
    "test-results",
    "__pycache__",
    ".pytest_cache",
    ".venv",
    "venv",
    ".gradle",
    "build",
    "dist",
    "out",
    "target",
    "bin",
    "obj",
    "dev-certs",
    "logs",
    "tmp",
    "temp"
)

# Directorios de datos temporales o privados
$ExcludedPaths = @(
    "apps/api/storage/framework/cache",
    "apps/api/storage/framework/sessions",
    "apps/api/storage/framework/views",
    "apps/api/storage/logs",
    "apps/api/storage/app/private",
    "apps/api/storage/app/public",
    "apps/api/bootstrap/cache"
)

# ==========================================
# FUNCION PARA RECORRER EL PROYECTO
# ==========================================

function Get-ProjectFiles {

    param([string]$Directory)

    $Items = Get-ChildItem -LiteralPath $Directory -Force

    foreach ($Item in $Items) {

        if ($Item.PSIsContainer) {

            if ($Item.Attributes -band [IO.FileAttributes]::ReparsePoint) {
                continue
            }

            if ($ExcludedDirectories -contains $Item.Name) {
                continue
            }

            $RelativeDirectory = $Item.FullName.Substring(
                $ProjectRoot.Length
            ).TrimStart([char[]]@('\','/'))

            $RelativeDirectory = $RelativeDirectory.Replace('\','/')

            $SkipDirectory = $false

            foreach ($ExcludedPath in $ExcludedPaths) {

                if (
                    $RelativeDirectory -eq $ExcludedPath -or
                    $RelativeDirectory.StartsWith(
                        "$ExcludedPath/",
                        [StringComparison]::OrdinalIgnoreCase
                    )
                ) {
                    $SkipDirectory = $true
                    break
                }
            }

            if (!$SkipDirectory) {
                Get-ProjectFiles -Directory $Item.FullName
            }

        } else {

            $Item
        }
    }
}

# ==========================================
# FILTRAR ARCHIVOS SENSIBLES
# ==========================================

$AllFiles = @(Get-ProjectFiles -Directory $ProjectRoot)

$FilesToExport = @()

foreach ($File in $AllFiles) {

    $Name = $File.Name
    $Extension = $File.Extension.ToLowerInvariant()

    $RelativePath = $File.FullName.Substring(
        $ProjectRoot.Length
    ).TrimStart([char[]]@('\','/')).Replace('\','/')

    # Excluir archivos .env privados.
    # Conservar archivos .env.example.

    if (
        $Name -match '^\.env($|\.)' -and
        $Name -notmatch '\.example$'
    ) {
        continue
    }

    # Archivos de autenticación y secretos.

    if ($Name -match '^(composer-auth|auth|credentials|secrets)\.json$') {
        continue
    }

    # Configuración LiveKit de desarrollo con secretos.

    if ($Name -match '^livekit\.(dev|local)\.ya?ml$') {
        continue
    }

    # Certificados y claves privadas.

    if ($Extension -in @(
        ".pem",
        ".key",
        ".p12",
        ".pfx",
        ".jks",
        ".keystore",
        ".crt",
        ".mobileprovision"
    )) {
        continue
    }

    # Archivos temporales y registros.

    if ($Extension -in @(
        ".log",
        ".tmp",
        ".cache",
        ".bak",
        ".old",
        ".zip"
    )) {
        continue
    }

    # Evitar exportar bases de datos y respaldos.
    if (
        $RelativePath -match '(^|/)(backups?|dumps?)/' -and
        $Extension -in @(".sql", ".dump", ".bak")
    ) {
        continue
    }

    # APK opcional.

    if ($Extension -eq ".apk") {
        continue
    }

    # Binario LiveKit opcional.

    if (
        $RelativePath -eq "tools/livekit-server/livekit-server.exe" -and
        !$IncludeLiveKitBinary
    ) {
        continue
    }

    $FilesToExport += $File
}

# ==========================================
# CREAR ZIP
# ==========================================

Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem

$Archive = [System.IO.Compression.ZipFile]::Open(
    $ZipPath,
    [System.IO.Compression.ZipArchiveMode]::Create
)

$Count = 0

try {

    foreach ($File in $FilesToExport) {

        $RelativePath = $File.FullName.Substring(
            $ProjectRoot.Length
        ).TrimStart([char[]]@('\','/'))

        $EntryName = "$ProjectName/$RelativePath".Replace('\','/')

        [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile(
            $Archive,
            $File.FullName,
            $EntryName,
            [System.IO.Compression.CompressionLevel]::Optimal
        ) | Out-Null

        $Count++
    }

    # ======================================
    # INCLUIR LIVEKIT SI SE SOLICITA
    # ======================================

    if ($IncludeLiveKitBinary) {

        $LiveKitPath = "$ProjectRoot\tools\livekit-server\livekit-server.exe"

        if (Test-Path $LiveKitPath) {

            [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile(
                $Archive,
                $LiveKitPath,
                "$ProjectName/tools/livekit-server/livekit-server.exe",
                [System.IO.Compression.CompressionLevel]::Optimal
            ) | Out-Null

            $Count++
        }
    }

    # ======================================
    # INCLUIR APK SI SE SOLICITA
    # ======================================

    if ($IncludeApk) {

        $ApkDirectory = "$ProjectRoot\apps\mobile\android\app\build\outputs\apk"

        if (Test-Path $ApkDirectory) {

            $Apks = Get-ChildItem $ApkDirectory -Filter "*.apk" -File -Recurse

            foreach ($Apk in $Apks) {

                $ApkName = "$ProjectName/exported-apk/$($Apk.Name)"

                [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile(
                    $Archive,
                    $Apk.FullName,
                    $ApkName,
                    [System.IO.Compression.CompressionLevel]::Optimal
                ) | Out-Null

                $Count++
            }
        }
    }

}
finally {

    $Archive.Dispose()
}

# ==========================================
# RESULTADO
# ==========================================

$ZipInfo = Get-Item $ZipPath

Write-Host ""
Write-Host "==========================================" -ForegroundColor Green
Write-Host "       EXPORTACION COMPLETADA"
Write-Host "==========================================" -ForegroundColor Green

Write-Host "Proyecto: $ProjectName"
Write-Host "Archivos exportados: $Count"
Write-Host "Tamaño: $([math]::Round($ZipInfo.Length / 1MB, 2)) MB"

Write-Host ""
Write-Host "Archivo generado:" -ForegroundColor Cyan
Write-Host $ZipPath -ForegroundColor Yellow

Write-Host ""
Write-Host "Los archivos sensibles fueron excluidos." -ForegroundColor Green
Write-Host "=========================================="

# Abrir carpeta de destino.

Start-Process explorer.exe -ArgumentList (Split-Path $ZipPath -Parent)
