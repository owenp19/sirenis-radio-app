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

## FASE 2.0 — Design System Global
- [x] Activar skills base y de diseño (project-memory, token-optimizer, super-ahorro-tokens, ui-ux-pro-max, modern-web-guidance, design-system, angular-developer, ionic-capacitor, frontend-design).
- [x] Auditar estado real: MASTER.md genérico (Booking/Inter+Playfair/#0284C7), ariables.scss vacío, global.scss con dark.system.css, index.html en inglés/tema light+dark, sin tipografías/iconos de marca.
- [x] Reemplazar design-system/sirenis-radio/MASTER.md con identidad Sirenis Radio (PTT/workforce, tokens, tipografía, Remix Icon, accesibilidad, responsive, reglas de componentes).
- [x] Implementar tokens globales en pps/mobile/src/theme/variables.scss (marca #002877, neutros, estados semánticos, Oswald/Poppins, spacing/radius/shadow/motion, mapeo --ion-*).
- [x] Implementar pps/mobile/src/global.scss (fonts @fontsource, 
emixicon/fonts/remixicon.css, Ionic imports, base tipográfica, componentes Ionic, focus visible, touch targets, prefers-reduced-motion; dark.system.css eliminado).
- [x] Actualizar pps/mobile/src/index.html (lang=es, título Sirenis Radio, theme-color #002877, color-scheme light, meta description, status bar default).
- [x] Copiar branding oficial a pps/mobile/src/assets/branding/ (5 archivos; originales intactos en ssets/branding/).
- [x] Crear componente reutilizable pps/mobile/src/app/shared/ui/app-icon/ (Remix Icon, name/variant/size/extraClass/label/decorative).
- [x] Verificar que no hay usos de ion-icon/Ionicons en UI; no se desinstaló ionicons (sin cambios de dependencias).
- [x] Validar: pnpm lint OK; pnpm test:unit 13/13 OK; pnpm exec ng build OK (warning preexistente: budget SCSS de livekit-poc); pnpm audit --audit-level high sin vulnerabilidades.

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

## FASE 2.1 — Activación de trabajadores (backend)
- [x] Activar skills base + `laravel-api`, `senior-architect`, `mysql-expert`, `php-security`.
- [x] Reutilizar tablas existentes (`users`, `departments`, `activation_codes`, `devices`, `personal_access_tokens`, `audit_logs`); sin tablas duplicadas.
- [x] Crear `config/activation.php` (`ACTIVATION_CODE_TTL_HOURS` 1-720, `ACTIVATION_HASH_KEY` con fallback a `APP_KEY`) y documentar en `.env.example`.
- [x] Crear `ActivationCodeGenerator`: código aleatorio 12 caracteres (alfabeto sin ambigüedad, `random_int`), hash HMAC-SHA256, revocación del código pendiente anterior, transacción + `lockForUpdate`, colisión controlada.
- [x] Crear `DeviceActivator`: transacción con bloqueo de usuario y código, rechazo de código inexistente/expirado/usado, cuenta inactiva, rol no empleado y departamento inactivo; creación de `Device` + token Sanctum con `device_id`; marca de código usado.
- [x] Crear `DeviceRevoker`: revoca dispositivo y sus tokens, idempotente, auditoría.
- [x] Añadir migración `personal_access_tokens.device_id` (nullable, index) y aplicarla en local.
- [x] Crear `DeviceActivationRequest` (validación `activation_code`, `platform`, `device_name`) y Resources `UserResource`/`DeviceResource` sin datos sensibles.
- [x] Implementar `POST /api/v1/device-activation`, `GET /api/v1/me`, `DELETE /api/v1/devices/{device}`.
- [x] Añadir rate limiter `device_activation` (5/min y 20/h por IP) en `AppServiceProvider`.
- [x] Crear comando `sirenis:activation-code {employee_code?} {--ttl=}` restringido a `APP_ENV=local`; valida trabajador/departamento activos y audita la generación sin registrar el código.
- [x] Añadir anotaciones PHPDoc a `User`, `Department`, `Device`, `ActivationCode` para PHPStan nivel 5.
- [x] Pruebas nuevas: `DeviceActivationTest` (8), `MeEndpointTest` (4), `DeviceRevocationTest` (4), `ActivationCodeCommandTest` (4).
- [x] Verificar: PHPUnit 37/37 (122 aserciones), Pint OK, PHPStan 0 errores, `composer audit` sin advisories.
- [x] Actualizar memoria (`STATE`, `TASKS`, `DECISIONS`, `ERRORS`, `CHANGELOG`).
- [x] Integrar el flujo de activación en la app Ionic (FASE 2.2).
- [ ] Definir UI administrativa y política de expiración de tokens de dispositivo antes de producción.

## FASE 2.2 — Activación de dispositivo (frontend)
- [x] Activar skills base + `senior-ui-ux-designer`, `ui-ux-pro-max`, `ionic-capacitor`, `angular-developer`.
- [x] Crear `core/models/device-session.model.ts` con tipos de usuario, departamento, dispositivo y respuestas de la API.
- [x] Crear `AuthTokenStore` (token en memoria, separado de `DeviceAuthService` para evitar dependencia circular con `HttpClient`).
- [x] Crear `DeviceAuthService` (`initialize` single-flight, `activate`, `refresh`, `revokeCurrentDevice`, `clearSession`); token persistido solo en nativo, memoria en navegador; 401/403 limpia sesión; error de red conserva sesión.
- [x] Crear `AppPlatformService` como adaptador inyectable de Capacitor (`isNative`, `nativePlatform`).
- [x] Refactorizar `SecureStorageService` con `SECURE_STORAGE_DRIVER` (InjectionToken) y envoltorio plano del plugin para pruebas deterministas.
- [x] Crear `authTokenInterceptor` (Bearer solo para `environment.apiBaseUrl`/`/api/`) y registrar `provideHttpClient(withInterceptors(...))` en `main.ts`.
- [x] Crear `authGuard` (protege `/radio`) y `guestGuard` (redirige a `/radio` si ya hay sesión).
- [x] Actualizar `app.routes.ts`: `/activation`, `/radio`, `/dev/livekit-poc`; `/home` y raíz redirigen a `/activation`; wildcard a `/activation`.
- [x] Crear `ActivationPage` (logo oficial, título, descripción, campo único con formato `XXXX-XXXX-XXXX`, validación inline, estado de carga, error `role="alert"` accesible).
- [x] Crear `RadioPage` mínima (nombre, departamento, dispositivo autorizado, reintento sin conexión y desvinculación con confirmación).
- [x] Pruebas unitarias: `activation-code` (formato), `DeviceAuthService` (activa/limpia/revoca, nativo persiste y restaura), guardas, `ActivationPage` y `SecureStorageService`.
- [x] Validar: `pnpm lint` OK; `pnpm test:unit` 27/27 estable en ejecuciones repetidas; `pnpm exec ng build` OK (warnings de budget SCSS de activation/radio/livekit, sin errores).
- [x] Actualizar memoria (`STATE`, `TASKS`, `DECISIONS`, `ERRORS`, `CHANGELOG`).

## FASE 2.3 — Rediseño UI/UX (bienvenida + activación)
- [x] Activar skills base + `ui-ux-pro-max` y usar sus catálogos (`style`, `ux`, `landing`, `typography`, `color`, `stack angular`) para fundamentar composición, accesibilidad y feedback.
- [x] Crear `WelcomePage` (`/welcome`): logotipo oficial, título `SIRENIS RADIO`, frase `Comunicación que nos conecta`, composición SVG ligera de radiocomunicación y CTA `COMENZAR`.
- [x] Añadir `guestGuard` a `/welcome`; raíz, `/home` y wildcard redirigen a `/welcome`; con dispositivo autorizado se entra directo a `/radio`.
- [x] Rediseñar `ActivationPage` sin duplicar pantalla: cabecera de marca, jerarquía Oswald/Poppins, campo único, estados de carga/error/confirmación y microanimaciones.
- [x] Extraer primitivas de formulario/acción a `global.scss` (`.sr-field-label`, `.sr-input-control`, `.sr-input`, `.sr-form-error`, `.sr-submit`, `.sr-spinner`) para mantener el budget SCSS por componente.
- [x] Corregir `AppIconComponent`: acepta `name` base o con sufijo `-line`/`-fill` sin duplicar la variante; añadir `app-icon.component.spec.ts`.
- [x] Corregir texto visible con mojibake en `radio.page.html` (tildes, `¿`, `…`) sin cambiar su layout.
- [x] Actualizar `e2e/app.spec.ts` (bienvenida→activación) y añadir `e2e/ui-redesign.spec.ts` con capturas en `docs/qa/ui-redesign/`; Playwright con Google Chrome (`channel: 'chrome'`).
- [x] Verificar: `pnpm lint` OK; `pnpm test:unit` 32/32 OK; `pnpm exec ng build` OK (solo warnings de budget SCSS de welcome/radio/activation/livekit-poc); Playwright 3/3 OK.
- [x] Actualizar memoria (`STATE`, `TASKS`, `DECISIONS`, `ERRORS`, `CHANGELOG`).

## QA / Playwright (configuración)
- [x] Verificar `@playwright/test` (package ^1.64.1, CLI 1.65.2) y navegador Chromium en cach? Playwright; sin reinstalar/actualizar dependencias.
- [x] Configurar `playwright.config.ts` para Chromium (`Mobile Chromium`, Pixel 7), `baseURL` local Ionic (`PLAYWRIGHT_BASE_URL` o `http://localhost:4200`), `webServer` `pnpm start --port 4200`, trazas en primer reintento y capturas en fallo.
- [x] Mantener `e2e/livekit-poc.spec.ts`; reforzar `e2e/app.spec.ts` (bienvenida?activaci?n + errores de consola) y `e2e/ui-redesign.spec.ts` (m?vil 390x844 y escritorio 1440x900, capturas y sin overflow).
- [x] Verificar extensi?n VS Code `ms-playwright.playwright` instalada.
- [x] Ejecutar: `pnpm exec playwright test e2e/app.spec.ts e2e/ui-redesign.spec.ts --project="Mobile Chromium"` = 3/3 OK.

## FASE 2.4 — Rediseño 3D móvil/tableta + icono Android
- [x] Rediseñar `/welcome` con composición 3D: orbe de radiocomunicación con anillos en perspectiva, nodos flotantes (micrófono, equipo, señal), aura/iluminación y sombra de contacto; jerarquía Oswald/Poppins y CTA con relieve.
- [x] Rediseñar `/activation` con tarjeta en capas, cabecera navy con anillos de señal, pill de vinculación segura, campo con foco animado, botón 3D y confirmación con pulso.
- [x] Limitar la composición a móvil/tableta (vertical y horizontal), sin breakpoints dedicados de escritorio; corregir el layout horizontal de bienvenida en dos columnas con copy+CTA agrupados.
- [x] Extraer primitivas compartidas a `global.scss` (`.sr-stage*`, `.sr-orb*`, `.sr-submit--light`, `.sr-org`, `.sr-success-*`) y mantener cada componente bajo el límite de 4 kB.
- [x] Generar icono Android desde `assets/branding/SirenisRadio_Logo_App_Transparente_1024.png`: legacy square/round en mdpi–xxxhdpi, foreground adaptativo al 68 % (zona segura) y fondo degradado; actualizar `mipmap-anydpi-v26` y `values/ic_launcher_background.xml`.
- [x] Verificar: `pnpm lint` OK; `pnpm test:unit` 32/32; `pnpm exec ng build` OK (solo warnings de budget SCSS); `pnpm android:sync` OK; `gradlew assembleDebug` BUILD SUCCESSFUL; Playwright 5/5.
- [x] Verificar que el APK contiene los iconos nuevos (`res/mipmap-*`, `res/drawable/ic_launcher_background.xml`) y actualizar capturas en `docs/qa/ui-redesign/`.
- [x] Actualizar memoria (`STATE`, `TASKS`, `DECISIONS`, `ERRORS`, `CHANGELOG`).

## FASE 2.5 — Radio PTT real (pantalla principal)
- [x] Activar skills base + `livekit-ptt`, `ionic-capacitor`, `angular-developer`, `laravel-api`, `mysql-expert`.
- [x] Reutilizar `channels`, `channel_members` y `channel_transmission_leases`; sin tablas ni migraciones nuevas.
- [x] `ChannelDirectory`: canal del departamento automático (`dept-{code}`) con membresía implícita para empleados activos; las membresías explícitas tienen prioridad.
- [x] Endpoint autenticado `POST /api/v1/channels/{channel}/livekit-token`: identidad `user-{id}.device-{id}`, nombre y metadatos no sensibles derivados del servidor, dispositivo activo y pertenencia obligatorios.
- [x] Clave E2EE por canal derivada con HMAC-SHA256 desde `LIVEKIT_E2EE_SECRET`; vacío desactiva E2EE sin romper el audio.
- [x] `TransmissionLeaseManager` + `POST/DELETE /api/v1/channels/{channel}/transmission`: concesión de 20 s renovada cada 8 s, caducidad automática y 409 con el nombre del titular.
- [x] Rate limiters `livekit_token` y `channel_transmission`; respuesta de `/me` y activación incluye `channels`.
- [x] `LiveKitService` conectado al endpoint real, E2EE en memoria, mute/unmute, participantes, hablante activo, reconexión y limpieza de pista al perder la sala.
- [x] `DeviceAuthService` con señal `channels` y corrección de `initialization` tras activar (el guard de `/radio` ya no redirige a activación).
- [x] `RadioPage` rediseñada: identidad real, canal, estado LiveKit, botón PTT 3D (pointer/keyboard), transmisión con turno, hablante actual, participantes, selector de canal, ajustes y desvinculación.
- [x] Hablante activo detectado en cliente sobre el audio remoto descifrado (`AnalyserNode`) además de la señal del servidor, para funcionar con E2EE.
- [x] PTT corta audio en `pointerup`, `pointercancel`, `lostpointercapture`, `blur`, `pagehide` y pestaña oculta; se deshabilita sin conexión y libera el turno en segundo plano.
- [x] Reconexión automática (hasta 3 intentos) ante caída posterior a una conexión válida, con reintento manual visible.
- [x] Pruebas PHPUnit: `ChannelRadioTest` (10) para canal automático, token, E2EE, dispositivo revocado, conflicto/caducidad de turno y membresía; suite completa 47/47.
- [x] Pruebas Vitest de `RadioPage` (6): identidad/canal/participantes, hablante y corte al desconectar, turno PTT, `pointercancel`, conflicto 409 y hojas de canal/ajustes.
- [x] E2E `e2e/radio.spec.ts`: audio real cifrado entre dos contextos, PTT/cancelación, turno ocupado, error+reintento de conexión y diseño móvil/tableta sin desbordes.
- [x] Presupuesto SCSS: estilos de radio movidos a `global.scss`; componente por debajo del máximo de 4 kB.
- [ ] Validar el PTT bidireccional en dos dispositivos Android reales (requiere hardware; no ejecutable en este entorno Windows).
- [ ] Parametrizar `environment.prod.ts` y la URL de LiveKit antes de desplegar en Hostinger.
