# STATE — Sirenis Radio

## Estado actual
- **Fase**: FASE 1.10 — Validación WebRTC real entre dos participantes (LiveKit autoalojado). **Completada en Chromium**; pendiente WebView Android.
- **Fecha**: 2026-12-06.
- **Resumen**: Token POC emitido por Laravel y aceptado por LiveKit (`/rtc/validate` 200); dos participantes conectados a la misma sala con PTT real, audio bidireccional verificado por RMS, desconexión/reconexión y E2EE real (misma clave descifra; clave distinta falla con `Decryption failed`). Se corrigieron 5 defectos funcionales detectados por la prueba.
- **Fase previa**: FASE 1.9 — Compatibilidad de navegadores (Browserslist Angular 22).

## Identidad
- **Nombre**: Sirenis Radio.
- **Organización**: Grand Sirenis San Andrés Islas.
- **Objetivo**: radiocomunicación digital Push-to-Talk (PTT).
- **Stack**: Ionic 9/Angular 22/TypeScript/Capacitor 9 (pnpm); PHP 8.4/Laravel 13/Sanctum/Eloquent; MySQL/MariaDB (XAMPP); LiveKit Server autoalojado/WebRTC/E2EE; Playwright; Hostinger compartido.

## Estructura
- `apps/mobile/`: Ionic/Angular + Capacitor 9, `livekit-client`, `capacitor-secure-storage-plugin`, Android añadido/sincronizado. SecureStorageService, LiveKitService (PTT real, E2EE con worker) y LiveKitPocComponent implementados. Suite E2E `e2e/livekit-poc.spec.ts` con dos participantes y audio simulado. APK debug compilado (4.88 MB).
- `apps/api/`: Laravel 13 + Sanctum + Boost guidelines + Larastan/Pint/PHPUnit. LiveKitTokenIssuer, LiveKitTokenController, config/livekit.php implementados para servidor LiveKit autoalojado. 17 pruebas PHPUnit pasando.
- `tools/livekit-server/`: LiveKit Server v1.13.11 para Windows x64 (binario oficial verificado con checksum SHA-256).
- `scripts/`: install-livekit-server.ps1, start-livekit-server.ps1, stop-livekit-server.ps1, check-livekit-server.ps1, start-sirenis-dev.ps1, stop-sirenis-dev.ps1, lib/common.ps1.
- `docs/memory/`: memoria actualizada.
- `docs/deployment/`: LOCAL_LIVEKIT_SETUP.md, SELF_HOSTED_PRODUCTION.md.
- `docs/livekit/`: POC_RESULTS.md, ANDROID_NATIVE.md, E2EE_VALIDATION.md.
- `docs/security/`: SECURE_STORAGE.md.
- `assets/branding/`: 3 archivos de logo disponibles (logotipo principal, favicon, logo app 1024px).

## Base de datos (Confirmado)
- MariaDB 10.4.32 en `127.0.0.1:3306`, BD `sirenis_radio`, usuario `sirenis_app` (no root). 17 migraciones aplicadas (8 entidades + tablas Laravel/Sanctum).
- UUID en entidades de aplicación; `channel_transmission_leases.channel_id` UNIQUE (un transmisor por canal).

## Entorno de desarrollo local (Confirmado)
- Orquestador: `scripts/start-sirenis-dev.ps1` valida MariaDB con `artisan db:show`, inicia LiveKit y Laravel sin duplicados; se detiene ante fallo obligatorio.
- Parada: `scripts/stop-sirenis-dev.ps1` detiene solo Laravel/LiveKit del proyecto mediante PID + verificación de ruta/command line. No toca MariaDB ni XAMPP.
- MariaDB: servicio Windows `mysql` (XAMPP) en `127.0.0.1:3306`; validación SQL real contra `sirenis_radio` (MariaDB 10.4.32, 17 tablas).
- LiveKit: `tools/livekit-server/` v1.13.11; PID `livekit-server.pid`; logs `livekit-server.out.log` y `livekit-server.err.log`.
- Laravel: `C:\php84\php.exe artisan serve --host=0.0.0.0 --port=8000`; PID `apps/api/storage/logs/dev-server/laravel-api.pid`; logs `laravel.out.log`/`laravel.err.log`.
- Verificado: puertos 7880 y 8000 escuchando, `/up` HTTP 200, LiveKit HTTP 200, sin procesos duplicados, scripts con sintaxis válida en PowerShell 5.1.

## Entorno verificado
- OpenCode v2.3.2; Node 26.14.0; pnpm 12.26.0; npm 11.19.1; Git 2.56.1; Java 21.0.12.1; Android SDK en `C:\Android\Sdk` (platform/build-tools 36 y 37); Windows.
- PHP CLI aislado: `C:\php84\php.exe` (8.4.28). XAMPP PHP 8.2.12 intacto. Composer 2.11.3.
- firebase/php-jwt v7.2.2 instalado en backend.
- Python 3.12.10 en `C:\Users\Owen\AppData\Local\Programs\Python\Python312\python.exe` (launcher `py.exe`).
- UI/UX Pro Max CLI v2.15.0 instalado globalmente (`uipro --version` = 2.15.0).
- UI/UX Pro Max skill instalado en `.opencode/skills/ui-ux-pro-max/`.
- Sistema de diseño generado en `design-system/sirenis-radio/` (MASTER.md, páginas vacías).
- `.vscode/settings.json` creado con ruta de intérprete Python.
- Browserslist (Angular 22): `apps/mobile/.browserslistrc` alineado al Baseline oficial 2026-05-07 (Chrome/Edge/Firefox ≥119, Safari/iOS ≥17, Android Chrome/Firefox actuales). 170 navegadores objetivo, 0 fuera de soporte.

## Pendientes/Bloqueos
- **Bloqueado**: firma/compilación iOS (requiere macOS/Xcode).
- **Pendiente**: validar WebRTC de `livekit-client` en WebView real (requiere dispositivo físico/emulador; no ejecutable en este entorno Windows sin hardware). La comunicación WebRTC entre dos participantes ya está validada en Chromium con micrófono simulado.
- **Bloqueado**: logo oficial en `assets/branding/` (requiere entrega por el usuario; no rediseñar identidad).
- **Completado**: almacenamiento seguro nativo `capacitor-secure-storage-plugin@0.15.0` instalado. Backup Android desactivado (`allowBackup=false`).
- **Completado**: LiveKit Server v1.13.11 instalado en `tools/livekit-server/` (binario oficial, checksum verificado).
- **Completado**: Laravel configurado para servidor LiveKit autoalojado (config/livekit.php, .env.example).
- **Completado**: Angular/Ionic con URL de LiveKit configurable desde environment.ts/environment.prod.ts.
- **Riesgo**: ruta del repo contiene carácter no ASCII (`Sueños`); AGP requiere `android.overridePathCheck=true` en `apps/mobile/android/gradle.properties`.
- **Completado**: `apps/api/.env` configurado con `LIVEKIT_*` locales y par de claves generado con `livekit-server generate-keys`; el servidor usa `tools/livekit-server/livekit.dev.yaml` (ignorado por git). `devkey`/`secret` no sirven porque HS256 exige ≥32 bytes.
- **Pendiente de producción**: `environment.prod.ts` aún apunta a `127.0.0.1`; deberá parametrizarse antes de desplegar (no se modificó el frontend).

## Criterios de finalización Fase 1.5
- [x] Configuración Cloud retirada (sin referencias a livekit.cloud en el código).
- [x] Dependencias innecesarias identificadas (ninguna eliminada indebidamente).
- [x] Limpieza selectiva ejecutada (referencias a Cloud reemplazadas por servidor local).
- [x] LiveKit Server oficial instalado (v1.13.11 Windows x64, checksum verificado).
- [x] Servidor local funcionando (scripts de inicio/parada/verificación creados).
- [x] Laravel conectado al servidor propio (config/livekit.php, .env.example actualizados).
- [x] JWT aceptado por LiveKit (firebase/php-jwt HS256, sin cambios en claims).
- [x] Angular conectado al servidor propio (environment.ts/environment.prod.ts con liveKitUrl).
- [x] Android compilado (APK debug 4.88 MB).
- [x] Configuración E2EE conservada (ExternalE2EEKeyProvider, sin cambios).
- [x] Pruebas automatizadas aprobadas (17 PHPUnit + 13 Vitest).
- [x] Auditorías de seguridad ejecutadas (composer audit + pnpm audit limpios).
- [x] Documentación actualizada (LOCAL_LIVEKIT_SETUP.md, SELF_HOSTED_PRODUCTION.md).
- [x] Memoria persistente actualizada.
