# SIRENIS RADIO - INICIO COMPLETO

$ErrorActionPreference = "Stop"

$Root = Split-Path $PSScriptRoot -Parent

Set-Location $Root

Write-Host ""
Write-Host "=====================================" -ForegroundColor Cyan
Write-Host "       SIRENIS RADIO" -ForegroundColor Cyan
Write-Host "      INICIO AUTOMATICO" -ForegroundColor Cyan
Write-Host "=====================================" -ForegroundColor Cyan

# 1. Iniciar backend
Write-Host "`n[1/2] Iniciando servicios..." -ForegroundColor Yellow

& "$Root\scripts\start-sirenis-dev.ps1"

# 2. Iniciar frontend
Write-Host "`n[2/2] Iniciando Ionic + Angular..." -ForegroundColor Yellow

Set-Location "$Root\apps\mobile"

Write-Host "`nAplicacion: http://localhost:8100" -ForegroundColor Green
Write-Host "Presiona Ctrl+C para detener Ionic." -ForegroundColor Gray

pnpm exec ionic serve --host=127.0.0.1 --port=8100
