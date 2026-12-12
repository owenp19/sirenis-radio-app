# STATE — Sirenis Radio

## Estado actual
- **Fase**: FASE 2.5 — Radio PTT real (pantalla principal). **Completada** con una validación pendiente en hardware físico.
- **Fecha**: 2026-12-11.
- **Resumen**: Pantalla principal `/radio` reconstruida como radio PTT real: identidad y canal derivados de la activación, conexión autenticada a LiveKit Server autoalojado con E2EE por canal, turno de voz half-duplex autorizado por el servidor (concesión en BD de 20 s renovada cada 8 s), botón 3D `MANTENER PARA HABLAR` con captura de puntero y teclado, corte inmediato del micrófono al soltar/cancelar/perder foco, hablante activo, participantes, selector de canal, ajustes y desvinculación. Verificado con PHPUnit 47/47, Vitest 38/38, lint, build Angular y Playwright.
- **Pendiente crítico**: validar audio bidireccional del PTT en dos dispositivos Android reales (requiere hardware; no ejecutable en este entorno).
- **Fase previa**: FASE 2.4 — Rediseño 3D móvil/tableta e icono Android. Completada.
- **Fase previa**: FASE 2.3 — Rediseño UI/UX (bienvenida + activación). Completada.
- **Fase previa**: FASE 2.2 — Activación de dispositivo (frontend). Completada.
- **Fase previa**: FASE 2.1 — Activación de trabajadores (backend). Completada (PHPUnit 37/37, Pint, PHPStan 0).
- **Fase previa**: FASE 2.0 — Design System Global. Completada (tokens `#002877`, Oswald/Poppins, Remix Icon, `app-icon`).

## Identidad
- **Nombre**: Sirenis Radio.
- **Organización**: Grand Sirenis San Andrés Islas.
- **Objetivo**: radiocomunicación digital Push-to-Talk (PTT).
- **Stack**: Ionic 9/Angular 22/TypeScript/Capacitor 9 (pnpm); PHP 8.4/Laravel 13/Sanctum/Eloquent; MySQL/MariaDB (XAMPP); LiveKit Server autoalojado/WebRTC/E2EE; Playwright; Hostinger compartido.

## Estructura
- `apps/mobile/`: Ionic/Angular + Capacitor 9, `livekit-client`, `capacitor-secure-storage-plugin`, Android añadido/sincronizado. Flujo de activación (`/activation`, `/radio`), `DeviceAuthService`, `AuthTokenStore`, `authTokenInterceptor`, `authGuard`/`guestGuard` y `AppPlatformService` implementados; `SecureStorageService` con driver inyectable. `RadioPage` es la pantalla PTT real (identidad/canal, botón 3D, turno de voz, hablante, participantes, hojas de canal/ajustes) y `LiveKitService` gestiona token autenticado, E2EE en memoria, micrófono silenciado, participantes, reconexión y audio remoto. LiveKitPocComponent se conserva en `/dev/livekit-poc`. E2E: `e2e/app.spec.ts` (bienvenida→activación), `e2e/ui-redesign.spec.ts` (capturas móvil/tableta) y `e2e/radio.spec.ts` (audio real cifrado entre dos contextos, PTT, turno ocupado, error/reintento y diseño). APK debug compilado con icono Android oficial.
- APK debug verificado (icono incluido): `apps/mobile/android/app/build/outputs/apk/debug/app-debug.apk`.
- `apps/api/`: Laravel 13 + Sanctum + Boost guidelines + Larastan/Pint/PHPUnit. Activación de trabajadores (códigos hasheados, dispositivos, tokens Sanctum con `device_id`, auditoría), LiveKitTokenIssuer, `ChannelDirectory`, `TransmissionLeaseManager`, `ChannelTokenController`, `ChannelTransmissionController`, config/livekit.php (`e2ee_secret`) y config/activation.php. 47 pruebas PHPUnit pasando.
- `tools/livekit-server/`: LiveKit Server v1.13.11 para Windows x64 (binario oficial verificado con checksum SHA-256).
- `scripts/`: install-livekit-server.ps1, start-livekit-server.ps1, stop-livekit-server.ps1, check-livekit-server.ps1, start-sirenis-dev.ps1, stop-sirenis-dev.ps1, lib/common.ps1.
- `docs/memory/`: memoria actualizada.
- `docs/deployment/`: LOCAL_LIVEKIT_SETUP.md, SELF_HOSTED_PRODUCTION.md.
- `docs/livekit/`: POC_RESULTS.md, ANDROID_NATIVE.md, E2EE_VALIDATION.md.
- `docs/security/`: SECURE_STORAGE.md.
- `docs/qa/ui-redesign/`: capturas Playwright de bienvenida y activación (móvil 390×844 y 844×390; tableta 768×1024 y 1024×768).
- `assets/branding/`: 3 archivos de logo disponibles (logotipo principal, favicon, logo app 1024px). El icono Android se genera desde `SirenisRadio_Logo_App_Transparente_1024.png` sin alterar el original.

## Base de datos (Confirmado)
- MariaDB 10.4.32 en `127.0.0.1:3306`, BD `sirenis_radio`, usuario `sirenis_app` (no root). 18 migraciones aplicadas (8 entidades + tablas Laravel/Sanctum + `personal_access_tokens.device_id`).
- UUID en entidades de aplicación; `channel_transmission_leases.channel_id` UNIQUE (un transmisor por canal). `activation_codes.code_hash` UNIQUE (un código vigente por hash); los códigos usados/revocados conservan historial.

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
- Python 3.12.10 verificado (2026-12-09): `py -3` OK; intérprete real `C:\Users\Owen\AppData\Local\Programs\Python\Python312\python.exe`. El alias `python` de WindowsApps es stub de Microsoft Store (no bloqueante; usar `py -3` o la ruta real). Sin paquetes extra (solo `pip==25.0.1`).
- UI/UX Pro Max v2.15.0 operativo en `.opencode/skills/ui-ux-pro-max/` (SKILL.md + `scripts/search.py` + 17 catálogos CSV/JSON). `search.py` probado con `--domain style` (mobile), `--domain ux` (accesibilidad) y `--stack angular` (retry con término específico) sin errores de importación/rutas/permisos.
- VS Code: `.vscode/settings.json` apunta al intérprete real; extensiones `ms-python.python` y `ms-python.vscode-pylance` instaladas.
- Design system Sirenis: `design-system/sirenis-radio/MASTER.md` (fuente de verdad: #002877, Oswald/Poppins, Remix Icon, Ionic 9 + Angular 22, mobile-first).
- Browserslist (Angular 22): `apps/mobile/.browserslistrc` alineado al Baseline oficial 2026-05-07 (Chrome/Edge/Firefox ≥119, Safari/iOS ≥17, Android Chrome/Firefox actuales). 170 navegadores objetivo, 0 fuera de soporte.

## Pendientes/Bloqueos
- **Bloqueado**: firma/compilación iOS (requiere macOS/Xcode).
- **Pendiente**: validar WebRTC de `livekit-client` en WebView real (requiere dispositivo físico/emulador; no ejecutable en este entorno Windows sin hardware). La comunicación WebRTC entre dos participantes ya está validada en Chromium con micrófono simulado.
- **Completado**: logo oficial en `assets/branding/`; identidad no rediseñada. Icono Android legacy/round/adaptive generado desde `SirenisRadio_Logo_App_Transparente_1024.png` y verificado dentro del APK.
- **Completado**: almacenamiento seguro nativo `capacitor-secure-storage-plugin@0.15.0` instalado. Backup Android desactivado (`allowBackup=false`).
- **Completado**: LiveKit Server v1.13.11 instalado en `tools/livekit-server/` (binario oficial, checksum verificado).
- **Completado**: Laravel configurado para servidor LiveKit autoalojado (config/livekit.php, .env.example).
- **Completado**: Angular/Ionic con URL de LiveKit configurable desde environment.ts/environment.prod.ts.
- **Riesgo**: ruta del repo contiene carácter no ASCII (`Sueños`); AGP requiere `android.overridePathCheck=true` en `apps/mobile/android/gradle.properties`.
- **Completado**: `apps/api/.env` configurado con `LIVEKIT_*` locales y par de claves generado con `livekit-server generate-keys`; el servidor usa `tools/livekit-server/livekit.dev.yaml` (ignorado por git). `devkey`/`secret` no sirven porque HS256 exige ≥32 bytes.
- **Pendiente de producción**: `environment.prod.ts` aún apunta a `127.0.0.1`; deberá parametrizarse antes de desplegar (no se modificó el frontend).
- **Completado**: activación de trabajadores backend (FASE 2.1): código único por trabajador, hash HMAC-SHA256, expiración configurable, uso único con bloqueo transaccional, bloqueo de cuentas/departamentos inactivos, token Sanctum ligado a `device_id`, revocación de dispositivo, auditoría y rate limiting.
- **Completado**: integrar el flujo de activación en la app Ionic (FASE 2.2): `/activation` consume `POST /api/v1/device-activation`, guarda el token en SecureStorage nativo (memoria en navegador) y verifica `GET /api/v1/me`; `/radio` muestra trabajador/departamento y permite desvincular el dispositivo.
- **Pendiente (siguiente subfase)**: UI administrativa para generar/entregar códigos y gestionar dispositivos; el comando `sirenis:activation-code` solo existe en `APP_ENV=local` por diseño.
- **Pendiente**: definir política de expiración/renovación de tokens Sanctum de dispositivo (hoy sin `expires_at`) antes de producción.
- **Pendiente**: validar el flujo completo en WebView Android/iOS real (requiere dispositivo físico/emulador).
- **Pendiente crítico (FASE 2.5)**: probar el PTT bidireccional en dos dispositivos Android reales contra LiveKit Server (dos usuarios/canales del mismo canal, E2EE y turno). Sin hardware no se declara cerrado.
- **Completado (FASE 2.5)**: radio PTT real con endpoint autenticado, E2EE por canal derivado en servidor, turno de voz en BD y pantalla `/radio` rediseñada; suite PHPUnit 47/47, Vitest 38/38, lint, build y Playwright.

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
