# TASKS — Sirenis Radio

## FASE 0
- [x] Crear estructura de carpetas.
- [x] Inicializar Git.
- [x] Verificar Node.js/npx.
- [x] Crear `.gitignore`, `.editorconfig`, `README.md`, `AGENTS.md`.
- [x] Crear memoria persistente en `docs/memory/`.
- [x] Crear skills personalizados en `.opencode/skills/`.
- [x] Instalar skills externos solicitados (verificar resultados).
- [x] Verificación final y reporte.

## Sistema de inteligencia, memoria y optimización
- [x] Auditar estructura, AGENTS.md, `.opencode/skills/` y `.agents/skills/`.
- [x] Verificar versión de OpenCode y documentación oficial.
- [x] Mejorar `project-memory/SKILL.md`.
- [x] Mejorar `token-optimizer/SKILL.md` como Super Token Saver.
- [x] Crear `docs/memory/INDEX.md`.
- [x] Añadir enrutamiento inteligente en `AGENTS.md`.
- [x] Verificar descubrimiento y carga de los skills base.
- [x] Actualizar memoria (`STATE`, `DECISIONS`, `TASKS`, `ERRORS`, `CHANGELOG`).

## FASE 1 — Entorno y base técnica
- [x] Verificar XAMPP/MariaDB, Android SDK, Git y herramientas.
- [x] Instalar PHP CLI aislado 8.4 en `C:\php84` y habilitar extensiones.
- [x] Actualizar Composer y resolver avisos de seguridad.
- [x] Instalar Laravel 13, Sanctum, Boost guidelines, Larastan/PHPStan y Pint.
- [x] Crear BD `sirenis_radio`, usuario `sirenis_app` y conexión por `127.0.0.1`.
- [x] Crear y aplicar migraciones/modelos base (UUID, 17 tablas, sin operaciones destructivas).
- [x] Verificar backend: PHPUnit, Pint, PHPStan, `composer validate`, `composer audit`, `db:show`.
- [x] Crear starter Ionic/Angular y limpiar instalación npm parcial.
- [x] Configurar pnpm y metadatos del proyecto; instalar Capacitor 9, plugins oficiales, `livekit-client` y knip.
- [x] Crear `capacitor.config.ts`; configurar `ANDROID_HOME`/PATH; instalar platform/build-tools 37.
- [x] Compilar web, añadir/sincronizar Android y generar APK debug.
- [x] Auditar `capacitor-secure-storage-plugin@0.15.0`; desactivar backup Android. Instalación pendiente de aprobación.
- [x] Corregir `phpstan.neon`, actualizar `.env.example` y forzar `tar@8.1.2` por seguridad.
- [x] Verificar frontend: build, ESLint, Prettier, typecheck E2E, Vitest, Playwright, knip y `pnpm audit`.
- [x] Actualizar `README.md` y memoria persistente.

## FASE 1.3 — Implementación de pendientes técnicos
- [x] Instalar `firebase/php-jwt@^7.2` en backend (sustituto de SDK PHP LiveKit comunitario).
- [x] Crear `app/Services/LiveKit/LiveKitTokenIssuer.php` con generación de JWT HS256.
- [x] Crear endpoint POC `POST /api/dev/livekit/token` con rate limiting y clave de desarrollo.
- [x] Crear pruebas PHPUnit para LiveKitTokenIssuer (15 pruebas, todas pasando).
- [x] Instalar `capacitor-secure-storage-plugin@0.15.0` en frontend.
- [x] Crear `SecureStorageService` con reglas críticas (sin web, sin LocalStorage, sin Preferences para tokens).
- [x] Crear pruebas unitarias de SecureStorageService (10 pruebas, todas pasando).
- [x] Crear `LiveKitService` con conexión, publicación de audio, suscripción remota, E2EE.
- [x] Crear `LiveKitPocComponent` con interfaz de diagnóstico PTT.
- [x] Agregar ruta `/dev/livekit-poc` en app.routes.ts.
- [x] Verificar build de Angular, ESLint, Prettier, typecheck, pruebas unitarias (13 pasando).
- [x] Verificar `pnpm audit --audit-level high` sin vulnerabilidades.
- [x] Sincronizar Android con `cap sync android` (4 plugins).
- [x] Compilar APK debug (4.88 MB).
- [x] Verificar backend: PHPUnit (17 pasando), Pint, PHPStan (0 errores), `composer audit` limpio.

## FASE 1.5 — Migración a LiveKit Server autoalojado
- [x] Auditar referencias a LiveKit Cloud en el código (3 referencias encontradas y reemplazadas).
- [x] Eliminar URLs `*.livekit.cloud` de servicio frontend y tests PHP (sin afectar funcionalidad).
- [x] Instalar LiveKit Server v1.13.11 para Windows x64 en `tools/livekit-server/` (checksum SHA-256 verificado).
- [x] Crear scripts de PowerShell: install, start, stop, check.
- [x] Crear script `start-sirenis-dev.ps1` para entorno completo.
- [x] Actualizar `config/livekit.php` (comentarios de servidor autoalojado).
- [x] Actualizar `.env.example` (credenciales de desarrollo LiveKit Server, ejemplo de URL local).
- [x] Agregar `liveKitUrl` y `apiBaseUrl` a `environment.ts` y `environment.prod.ts`.
- [x] Adaptar `LiveKitService` para usar `environment.liveKitUrl` (sin valores hardcodeados).
- [x] Actualizar tests PHP para usar URL local de ejemplo (`ws://127.0.0.1:7880`).
- [x] Verificar backend: PHPUnit (17 pasando), Pint, PHPStan (0 errores), composer audit (limpio).
- [x] Verificar frontend: lint (pasa), prettier (pasa), typecheck (pasa), pruebas unitarias (13 pasando), pnpm audit (limpio).
- [x] Build de Angular exitoso.
- [x] Sincronizar Android con `cap sync android` (4 plugins).
- [x] Compilar APK debug (4.88 MB).
- [x] Crear `docs/deployment/LOCAL_LIVEKIT_SETUP.md`.
- [x] Crear `docs/deployment/SELF_HOSTED_PRODUCTION.md`.
- [x] Actualizar memoria persistente (`STATE`, `DECISIONS`, `TASKS`, `ERRORS`, `CHANGELOG`).

## Pendientes externos / bloqueados
- [ ] Proporcionar logotipo oficial en `assets/branding/` (bloqueado - requiere entrega por el usuario).
- [ ] Añadir/compilar iOS en macOS con Xcode (bloqueado en Windows).
- [ ] Validar WebRTC/LiveKit en WebView Android/iOS real (requiere dispositivo físico/emulador).
- [ ] Revisar con autorización skills extra/duplicados de `.agents/skills/`.

## FASE 1.6 — UI/UX Pro Max y sistema de diseño
- [x] Verificar Python 3.12.10 en `C:\Users\Owen\AppData\Local\Programs\Python\Python312\python.exe`
- [x] Verificar UI/UX Pro Max CLI v2.15.0 (`uipro --version` = 2.15.0)
- [x] Instalar skill `ui-ux-pro-max` en `.opencode/skills/ui-ux-pro-max/` (`uipro init --ai opencode`)
- [x] Ejecutar búsqueda de diseño: "hotel staff push to talk mobile radio communication app" --design-system
- [x] Ejecutar búsqueda UX: "mobile touch targets accessibility responsive interaction" --domain ux
- [x] Ejecutar búsqueda Angular: "mobile responsive components accessibility performance" --stack angular
- [x] Generar sistema de diseño en `design-system/sirenis-radio/` (MASTER.md, páginas)
- [x] Crear `.vscode/settings.json` con ruta de intérprete Python
- [x] Actualizar `AGENTS.md` con UI/UX INTELLIGENT ROUTING
- [x] Verificar que no se instalaron paquetes Python innecesarios (pip, pandas, numpy, etc.)
- [x] Verificar que no se modificó la interfaz existente ni la identidad visual

## FASE 1.8 — Corrección del entorno de desarrollo Windows
- [x] Auditar scripts de LiveKit, orquestador, `.env`, `config/livekit.php` y environments.
- [x] Eliminar `#requires -RunAsAdministrator` del instalador; instalación sin elevación.
- [x] Corregir interpolación `"$BindAddress:$Port"` a `"${BindAddress}:$Port"`.
- [x] Corregir inicio de LiveKit: `Start-Process` con logs separados, espera de puerto, verificación de proceso, TCP y HTTP.
- [x] Evitar lectura bloqueante `ReadToEnd()` que impedía dejar el proceso en segundo plano.
- [x] Validar MariaDB con SQL real usando `C:\php84\php.exe artisan db:show` (motor MariaDB y BD `sirenis_radio`).
- [x] Iniciar Laravel automáticamente con `artisan serve --host=0.0.0.0 --port=8000` en segundo plano.
- [x] Registrar PID y logs en `apps/api/storage/logs/dev-server/`.
- [x] Hacer el orquestador idempotente y con parada ante fallo obligatorio.
- [x] Crear `scripts/stop-sirenis-dev.ps1` con verificación de PID/ruta/command line.
- [x] Endurecer `stop-livekit-server.ps1` para no detener instancias de otros proyectos.
- [x] Crear `scripts/lib/common.ps1` (puertos, HTTP, PID, logs, rutas).
- [x] Validar sintaxis de todos los scripts con `[Parser]::ParseFile()` en PowerShell 5.1.
- [x] Verificar `check-livekit-server.ps1` → FUNCIONANDO (7880/7881, HTTP 200).
- [x] Verificar `start-sirenis-dev.ps1` → MariaDB CONECTADO, LiveKit INICIADO, Laravel INICIADO.
- [x] Verificar idempotencia (segunda ejecución sin duplicados) y `stop-sirenis-dev.ps1` (detiene solo Laravel/LiveKit).
- [x] Confirmar que MariaDB/XAMPP permanece intacto tras la parada.
- [x] Actualizar `docs/deployment/LOCAL_LIVEKIT_SETUP.md` con el nuevo flujo.
- [x] Configurar `LIVEKIT_*` en `apps/api/.env` y par de claves local en `tools/livekit-server/livekit.dev.yaml` (ignorado por git); `devkey`/`secret` no sirven para HS256.
- [ ] Parametrizar `environment.prod.ts` antes de producción (permanece con `127.0.0.1`).

## FASE 1.10 — Validación WebRTC real entre dos participantes
- [x] Enlazar `LiveKitTokenIssuer` en `AppServiceProvider` (faltaba el binding; causaba error 500).
- [x] Emitir token POC desde Laravel y verificar claims (HS256, iss, sub, roomJoin, canPublish, canSubscribe, microphone, exp).
- [x] Verificar aceptación real del token: `GET /rtc/validate` 200 con JWT válido y 401 con token inválido.
- [x] Corregir inicio de LiveKit con claves válidas (`--config tools/livekit-server/livekit.dev.yaml`).
- [x] Publicar micrófono con origen `microphone` (`createLocalAudioTrack` + `publishTrack`).
- [x] Implementar PTT real: pulsar activa, soltar/`pointercancel`/`lostpointercapture` silencian.
- [x] Corregir botón "Desconectar" (estaba deshabilitado con la sesión activa).
- [x] Actualizar lista de participantes remotos con eventos de LiveKit.
- [x] Inicializar E2EE real: key provider + worker + `room.setE2EEEnabled(true)`.
- [x] Servir el worker E2EE desde `angular.json` (`assets/livekit/livekit-client.e2ee.worker.mjs`).
- [x] E2E Playwright: dos participantes, audio medido por RMS, desconexión/reconexión, cancelación de gesto.
- [x] E2E E2EE: misma clave descifra; clave distinta produce `Decryption failed` y silencio.
- [x] `pnpm lint` (ESLint, typecheck e2e, Prettier) y `pnpm test:unit` (13) en verde; PHPUnit LiveKit 15/15.
- [x] `pnpm exec ng build` correcto y worker copiado a `www/assets/livekit/`.
- [ ] Repetir la validación en WebView de Android con dispositivo/emulador real.
