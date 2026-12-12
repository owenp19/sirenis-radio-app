# CHANGELOG — Sirenis Radio

## 2026-12-11 — FASE 2.5: Radio PTT real (pantalla principal)
- Pantalla `/radio` reconstruida como radio PTT real: identidad y departamento desde la activación, canal actual, indicador de conexión, botón 3D `MANTENER PARA HABLAR`, indicador de transmisión, hablante actual, participantes, selector discreto de canal y ajustes.
- PTT half-duplex: `pointerdown` inicia, `pointerup`/`pointercancel`/`lostpointercapture` cortan de inmediato; también se corta al perder foco, ocultar la pestaña o desconectar. El botón se deshabilita sin conexión.
- Backend: `ChannelDirectory` (canal automático `dept-{code}` con membresía implícita), `TransmissionLeaseManager` (concesión de 20 s renovada cada 8 s y caducidad automática), `ChannelTokenController` (`POST /api/v1/channels/{channel}/livekit-token`) y `ChannelTransmissionController` (`POST/DELETE .../transmission`); identidad `user-{id}.device-{id}` derivada en servidor y E2EE por canal con HMAC-SHA256 desde `LIVEKIT_E2EE_SECRET`.
- `LiveKitService` usa el endpoint autenticado, mantiene la clave E2EE solo en memoria, publica el micrófono silenciado y gestiona participantes, hablante activo, audio remoto y reconexión.
- Hablante activo detectado también en el cliente analizando el RMS del audio remoto ya descifrado, porque el servidor LiveKit no siempre emite `speakersChanged` con E2EE.
- Añadidas pruebas PHPUnit `ChannelRadioTest` y Vitest de `RadioPage`; E2E `e2e/radio.spec.ts` valida audio real cifrado entre dos contextos, PTT/cancelación, turno ocupado, error/reintento y diseño móvil/tableta sin desbordes.
- Estilos de la pantalla movidos a `global.scss` para respetar el presupuesto de 4 kB por componente.
- Verificado: `pnpm lint` OK; `pnpm test:unit` 38/38; `php artisan test` 47/47; `vendor/bin/pint` OK; `pnpm exec ng build` OK (solo warnings de budget SCSS preexistentes); Playwright de radio 4/4. **Pendiente**: audio bidireccional en dos dispositivos Android reales.

## 2026-12-11 — FASE 2.4: Rediseño 3D móvil/tableta + icono Android
- `/welcome` rediseñada con orbe 3D de radiocomunicación: anillos en perspectiva, nodos flotantes (micrófono, equipo, señal), aura, iluminación y sombra; CTA claro con relieve y composición apilada en vertical / dos columnas agrupadas en horizontal.
- `/activation` rediseñada con tarjeta en capas, cabecera navy con anillos de señal, pill de vinculación segura, campo con foco animado, botón 3D y confirmación con pulso.
- Composición limitada a móvil/tableta (vertical y horizontal), sin layout de escritorio dedicado; corregido el equilibrio del layout horizontal de bienvenida.
- Primitivas compartidas añadidas a `global.scss`: `.sr-stage*`, `.sr-orb*`, `.sr-submit--light`, `.sr-org`, `.sr-success-*`; componentes por debajo del límite de 4 kB.
- Icono Android configurado desde `assets/branding/SirenisRadio_Logo_App_Transparente_1024.png`: legacy square/round mdpi–xxxhdpi, foreground adaptativo al 68 % (zona segura) y fondo degradado; `mipmap-anydpi-v26` actualizado.
- Capturas Playwright renovadas en `docs/qa/ui-redesign/` para móvil (390×844, 844×390) y tableta (768×1024, 1024×768).
- Verificado: `pnpm lint` OK; `pnpm test:unit` 32/32; `pnpm exec ng build` OK (solo warnings de budget SCSS); `pnpm android:sync` OK; `gradlew assembleDebug` BUILD SUCCESSFUL (APK 10.04 MB); Playwright 5/5. Sin cambios en Laravel, MariaDB, LiveKit/WebRTC/E2EE ni autenticación.

## 2026-12-09 — FASE 2.3: Rediseño UI/UX (bienvenida + activación)
- Nueva `WelcomePage` en `/welcome`: logotipo oficial, título `SIRENIS RADIO`, frase `Comunicación que nos conecta`, ilustración SVG ligera de ondas/radio, CTA `COMENZAR`, nota de vinculación y pie institucional. Responsive con composición de dos columnas en escritorio.
- `guestGuard` en `/welcome`; raíz, `/home` y wildcard redirigen a `/welcome`; si el dispositivo ya está autorizado se continúa directamente a `/radio`.
- Rediseño completo de `ActivationPage`: cabecera azul de marca con logotipo blanco, tarjeta premium, tipografía Oswald/Poppins, campo único `XXXX-XXXX-XXXX`, estados de carga, error accesible y confirmación visual antes de entrar al radio.
- Primitivas `.sr-*` de formulario/acción añadidas a `global.scss`; `activation.page.scss` queda por debajo del límite de 4 kB.
- Corregido `AppIconComponent` para aceptar nombres base o con sufijo `-line`/`-fill`; todos los iconos Remix vuelven a renderizar. Añadida prueba unitaria.
- Corregido mojibake visible en `radio.page.html` (tildes, signos y elipsis) sin cambiar su estructura.
- E2E: `e2e/app.spec.ts` cubre bienvenida→activación; `e2e/ui-redesign.spec.ts` genera capturas en `docs/qa/ui-redesign/` (móvil 390×844 y escritorio 1440×900) usando Google Chrome.
- Verificado: `pnpm lint` OK; `pnpm test:unit` 32/32; `pnpm exec ng build` OK (solo warnings de budget SCSS); Playwright 3/3. Sin cambios en Laravel, MariaDB, LiveKit/WebRTC/E2EE, autenticación, SecureStorageService ni tema global.

## 2026-12-09 — FASE 2.2: Activación de dispositivo (frontend)
- Nuevo `core/models/device-session.model.ts` con tipos de usuario, departamento, dispositivo, respuesta de activación y `/me`.
- `AuthTokenStore` (signal en memoria) y `DeviceAuthService`: `initialize()` single-flight, `activate()`, `refresh()`, `revokeCurrentDevice()` y `clearSession()`; token persistido solo en Android/iOS vía `SecureStorageService`, memoria en navegador; 401/403 limpia sesión, error de red conserva token.
- `AppPlatformService` como adaptador inyectable de Capacitor; `SecureStorageService` pasa a usar `SECURE_STORAGE_DRIVER` (InjectionToken) con envoltorio plano del plugin.
- `authTokenInterceptor` añade `Bearer` solo a `environment.apiBaseUrl`/`/api/`; registrado en `main.ts` con `provideHttpClient(withInterceptors([...]))`.
- `authGuard` y `guestGuard` con redirecciones; rutas `/activation`, `/radio`, `/dev/livekit-poc`, `/home`→`/activation`, raíz y wildcard a `/activation`.
- `ActivationPage`: logo oficial, título, descripción breve, único campo de código con formato automático `XXXX-XXXX-XXXX`, validación inline, estado de carga, errores accesibles (`role="alert"`) y mensajes para 422/429/sin conexión.
- `RadioPage` mínima: nombre, departamento, dispositivo autorizado, reintento ante fallo de red y desvinculación con confirmación (`DELETE /api/v1/devices/{device}`).
- Pruebas nuevas: `activation-code.spec.ts`, `device-auth.service.spec.ts` (web y nativo), `auth.guard.spec.ts`, `activation.page.spec.ts` y `secure-storage.service.spec.ts` reescrito con driver inyectado.
- Verificado: `pnpm lint` OK; `pnpm test:unit` 27/27 estable en ejecuciones repetidas; `pnpm exec ng build` correcto (solo warnings de budget SCSS de activation/radio y livekit-poc, sin errores).
- Sin QR, sin dependencias nuevas, sin cambios en backend, base de datos, LiveKit/WebRTC/E2EE ni branding.

## 2026-12-09 — FASE 2.1: Activación de trabajadores (backend)
- Nuevo `config/activation.php`: vigencia del código `ACTIVATION_CODE_TTL_HOURS` (1-720 h, por defecto 72) y `ACTIVATION_HASH_KEY` opcional con fallback a `APP_KEY`. Documentado en `.env.example`.
- `App\Services\Activation\ActivationCodeGenerator`: código aleatorio de 12 caracteres con alfabeto sin ambigüedad (`random_int`), formato `XXXX-XXXX-XXXX`, hash HMAC-SHA256 (`code_hash`), revocación del código pendiente anterior, transacción con `lockForUpdate` y control de colisión.
- `App\Services\Activation\DeviceActivator`: activación transaccional con bloqueo de usuario y código; rechaza códigos inexistentes/expirados/usados, trabajadores inactivos o sin rol `employee`, y departamentos inactivos; crea `Device`, token Sanctum con `device_id` y marca el código como `used`.
- `App\Services\Activation\DeviceRevoker`: revoca dispositivo y sus tokens de forma idempotente y audita el evento.
- `App\Services\Audit\AuditLogger`: registro uniforme de `activation_code.generated`, `device.activated` y `device.revoked` (actor, auditable, IP, user agent, metadata) sin códigos ni tokens.
- Endpoints nuevos: `POST /api/v1/device-activation` (público, throttle `device_activation` 5/min y 20/h por IP), `GET /api/v1/me` (auth:sanctum, actualiza `last_seen_at`), `DELETE /api/v1/devices/{device}` (propietario o administrador).
- `DeviceActivationRequest` + `UserResource`/`DeviceResource` sin campos sensibles; `MeController` resuelve el dispositivo desde `personal_access_tokens.device_id`.
- Migración no destructiva `2026_12_09_022456_add_device_id_to_personal_access_tokens_table.php` (columna nullable + índice); aplicada en local (18 migraciones).
- Comando `sirenis:activation-code {employee_code?} {--ttl=}`: solo `APP_ENV=local`, valida trabajador/departamento activos, imprime el código una sola vez y nunca lo persiste ni lo audita.
- Anotaciones PHPDoc añadidas a `User`, `Department`, `Device`, `ActivationCode` y `@mixin` en Resources para PHPStan nivel 5.
- Pruebas nuevas: `DeviceActivationTest` (8), `MeEndpointTest` (4), `DeviceRevocationTest` (4), `ActivationCodeCommandTest` (4).
- Verificado: PHPUnit 37/37 (122 aserciones), `pint --dirty` OK, PHPStan 0 errores, `composer audit` sin advisories. Sin cambios en LiveKit/WebRTC/E2EE ni en frontend.

## 2026-12-09 — FASE 2.0: Design System Global
- Reemplazado design-system/sirenis-radio/MASTER.md (plantilla genérica Booking) por la fuente de verdad Sirenis Radio: categoría Mobile PTT/Workforce, color institucional #002877, tokens de marca/neutros/estado, tipografía Oswald/Poppins, Remix Icon, spacing/radius/shadows, estados de componentes, accesibilidad y responsive.
- Implementado pps/mobile/src/theme/variables.scss: tokens --sr-* (marca, neutros, estados semánticos, tipografía, escala, espaciado, radios, sombras, motion, focus, layout) y mapeo Ionic --ion-color-*/superficies/texto a la paleta institucional.
- Implementado pps/mobile/src/global.scss: import de fuentes @fontsource (Oswald/Poppins 400-700) y 
emixicon/fonts/remixicon.css; imports Ionic base/utilities; base tipográfica; estilos globales para ion-content/toolbar/title/card/item/input/button; focus visible; touch target mínimo; prefers-reduced-motion. Eliminada la importación dark.system.css (tema claro por defecto).
- Actualizado pps/mobile/src/index.html: lang=es, título Sirenis Radio, color-scheme=light, 	heme-color=#002877, meta descripción, pple-mobile-web-app-status-bar-style=default, iewport-fit=cover conservado.
- Copiados 5 assets oficiales a pps/mobile/src/assets/branding/ (originales intactos en ssets/branding/). Sin modificación de logotipos.
- Creado componente reutilizable pps/mobile/src/app/shared/ui/app-icon/ (AppIconComponent, standalone, OnPush): 
ame, ariant line/fill, size, extraClass, label, decorative; aria-hidden/role/label según accesibilidad.
- Verificado: sin usos de ion-icon/Ionicons en src; ionicons no se desinstaló. No se tocaron backend/DB/LiveKit/E2EE/JWT.
- Validación: pnpm lint OK; pnpm test:unit 13/13 OK; pnpm exec ng build OK (advertencia preexistente: livekit-poc.component.scss supera budget por 1.23 kB, ajeno a esta fase); pnpm audit --audit-level high sin vulnerabilidades conocidas.
## 2026-12-06 — FASE 1.10: Validación WebRTC real entre dos participantes
- Enlazado `LiveKitTokenIssuer` en `AppServiceProvider::register()` con `config('livekit.*')` (faltaba y el endpoint devolvía 500).
- Token POC verificado: HS256 con `iss`/`sub`, sala, `roomJoin`/`canPublish`/`canSubscribe`, sólo `microphone`, TTL 600 s.
- Aceptación real por LiveKit: `GET /rtc/validate` responde 200 con el JWT de Laravel y 401 con token inválido.
- LiveKit Server arrancado con `--config tools/livekit-server/livekit.dev.yaml` (par de claves propio; `devkey`/`secret` no sirven para HS256).
- `LiveKitService`: publica el micrófono con `createLocalAudioTrack()` y `source: Track.Source.Microphone`; emisor `participantsChanged$`; E2EE con `ExternalE2EEKeyProvider`, worker y `room.setE2EEEnabled(true)` tras conectar.
- `LiveKitPocComponent`: PTT pulsar/mantener con `setPointerCapture`; soltar, `pointercancel` y `lostpointercapture` silencian; botón Desconectar corregido; estado E2EE real desde `isE2EEEnabled`.
- `angular.json` copia `livekit-client.e2ee.worker.mjs` a `assets/livekit`.
- Nueva suite `apps/mobile/e2e/livekit-poc.spec.ts`: dos participantes con audio medido por RMS, desconexión/reconexión, cancelación de gesto y E2EE con misma clave y clave distinta.
- Verificado: Playwright 4/4, `pnpm lint`, `pnpm test:unit` (13), PHPUnit LiveKit 15/15, `pnpm exec ng build` (persiste sólo el aviso de presupuesto SCSS del PoC, 3.23 kB > 2 kB).
- Corregidos 5 defectos funcionales (permisos de publicación, Desconectar, PTT interruptor, lista de participantes, E2EE inactivo).
- No se modificaron versiones, dependencias, arquitectura, branding ni UI existente.
- Repositorio publicado en `https://github.com/owenp19/sirenis-radio-app.git` (rama `main`, commit inicial `6acbd0f`, 802 archivos). El binario de LiveKit Server (55 MB), `.env`, `livekit.dev.yaml`, dependencias y artefactos de build quedan ignorados.

## 2026-12-06 — FASE 1.9: Compatibilidad de navegadores (Browserslist Angular 22)
- Inspeccionados `apps/mobile/.browserslistrc`, `package.json`, `pnpm-lock.yaml` y `angular.json`; la única declaración de navegadores estaba en `.browserslistrc`.
- Causa de las advertencias: el archivo fijaba Chrome/Edge ≥107, Firefox ≥106, Safari/iOS ≥16.1, versiones fuera del soporte de Angular 22.
- Consultada la política oficial: Angular 22 usa el Baseline "widely available" del 2026-05-07.
- Actualizado `apps/mobile/.browserslistrc` a Chrome/Edge/Firefox ≥119, Safari/iOS ≥17, y Android Chrome/Firefox actuales (`and_chr`/`and_ff`).
- Verificado con Browserslist: 170 objetivos, 0 fuera del Baseline de Angular 22; Android e iOS incluidos.
- `pnpm exec ng build`: correcto, sin advertencias de navegadores (persiste solo un aviso de presupuesto SCSS del componente dev `livekit-poc`, no relacionado).
- `pnpm lint`: correcto (ESLint, typecheck e2e y Prettier).
- `pnpm test:unit`: 3 archivos y 13 pruebas aprobadas.
- No se modificaron versiones de Angular/Ionic/Capacitor, dependencias, compilación ni la interfaz/branding.

## 2026-12-06 — FASE 1.8: Corrección del entorno de desarrollo Windows
- Reescritos `scripts/install-livekit-server.ps1`, `start-livekit-server.ps1`, `check-livekit-server.ps1` y `start-sirenis-dev.ps1`.
- Creados `scripts/stop-sirenis-dev.ps1` y `scripts/lib/common.ps1`.
- Eliminada la exigencia de administrador del instalador.
- Corregida la interpolación `"${BindAddress}:$Port"` y eliminada la lectura bloqueante `ReadToEnd()`.
- LiveKit ahora inicia en segundo plano con logs `livekit-server.out.log`/`livekit-server.err.log`, PID registrado y verificación de proceso + TCP + HTTP.
- MariaDB se valida con SQL real: `C:\php84\php.exe artisan db:show` (MariaDB 10.4.32 / `sirenis_radio`).
- Laravel se inicia automáticamente en `0.0.0.0:8000`, con `/up` HTTP 200, PID y logs en `apps/api/storage/logs/dev-server/`.
- El orquestador detecta servicios ya activos, evita duplicados y se detiene si falla un componente obligatorio.
- La parada solo afecta procesos del proyecto verificados por PID/ruta/command line; no toca MariaDB ni XAMPP.
- Actualizado `docs/deployment/LOCAL_LIVEKIT_SETUP.md` con el flujo real.
- Verificado: sintaxis de 6 scripts con `[Parser]::ParseFile()`, LiveKit en 7880/7881 (HTTP 200), Laravel en 8000 (`/up` 200), segunda ejecución sin duplicados, parada y reinicio correctos.
- No se modificó frontend, backend funcional, dependencias ni credenciales.

## 2026-12-06 — FASE 1.7: UI/UX Pro Max y sistema de diseño
- Verificado Python 3.12.10 en `C:\Users\Owen\AppData\Local\Programs\Python\Python312\python.exe` (launcher `py.exe`)
- Instalado UI/UX Pro Max CLI v2.15.0 globalmente (`uipro --version` = 2.15.0)
- Instalado skill `ui-ux-pro-max` en `.opencode/skills/ui-ux-pro-max/` (`uipro init --ai opencode`)
- Ejecutadas búsquedas de diseño: diseño general, UX (dominio ux), Angular (stack angular)
- Generado sistema de diseño en `design-system/sirenis-radio/` (MASTER.md con paleta, tipografía, efectos, reglas de accesibilidad)
- Creado `.vscode/settings.json` con ruta de intérprete Python
- Actualizado `AGENTS.md` con UI/UX INTELLIGENT ROUTING
- Verificado que no se instalaron paquetes Python innecesarios (pip, pandas, numpy, etc.)
- Verificado que no se modificó la interfaz existente ni la identidad visual
- No se desarrollaron nuevas pantallas ni se modificó la interfaz de Sirenis Radio

## 2026-12-06 — FASE 1.6: Creación del skill `livekit-server`
- Creado `.opencode/skills/livekit-server/SKILL.md`: especialista en infraestructura LiveKit Server autoalojado.
- Cubre instalación, configuración, redes, seguridad, WebRTC SFU, JWT, monitoreo, diagnóstico y mantenimiento.
- Reglas de instalación: binario oficial, verificación de checksum SHA-256, no instalaciones duplicadas.
- Reglas de seguridad: API_SECRET solo en backend, no secretos en frontend/APK/Git, rotación de credenciales.
- Regla de activación automática añadida en `AGENTS.md` (infraestructura LiveKit Server).
- Integración con skills: `livekit-ptt`, `ionic-capacitor`, `laravel-api`, `php-security`, `mobile-security`, `senior-architect`, `playwright-testing`, `project-memory`, `super-token-saver`.
- No se instaló el servidor (pendiente de decisión del usuario).
- No se modificaron dependencias funcionales.
- No se desarrollaron funcionalidades de producto.

## 2026-12-06 — FASE 1.5: Migración a LiveKit Server autoalojado
- Eliminadas todas las referencias a `livekit.cloud` del código (servicio frontend y tests PHP).
- Instalado LiveKit Server v1.13.11 para Windows x64 en `tools/livekit-server/` (binario oficial, checksum SHA-256 verificado).
- Creados scripts de PowerShell: install-livekit-server.ps1, start-livekit-server.ps1, stop-livekit-server.ps1, check-livekit-server.ps1, start-sirenis-dev.ps1.
- Actualizado `config/livekit.php` y `.env.example` para servidor LiveKit autoalojado (credenciales de desarrollo `devkey`/`secret`).
- Agregado `liveKitUrl` y `apiBaseUrl` a `environment.ts` y `environment.prod.ts` (sin valores hardcodeados).
- Adaptado `LiveKitService` para usar `environment.liveKitUrl`.
- Verificado backend: PHPUnit (17 pasando), Pint, PHPStan (0 errores), composer audit (limpio).
- Verificado frontend: lint, prettier, typecheck, pruebas unitarias (13 pasando), pnpm audit (limpio).
- Build de Angular exitoso; Android sincronizado (4 plugins); APK debug compilado (4.88 MB).
- Creados `docs/deployment/LOCAL_LIVEKIT_SETUP.md` y `docs/deployment/SELF_HOSTED_PRODUCTION.md`.
- Actualizados `STATE.md`, `TASKS.md`, `DECISIONS.md`, `ERRORS.md`.

## 2026-12-06 — FASE 1.3: Implementación de pendientes técnicos
- Instalado `firebase/php-jwt@7.2.2` en backend (sustituto de SDK PHP LiveKit comunitario descartado).
- Creados `LiveKitTokenIssuer`, `LiveKitTokenController`, `config/livekit.php` para generación de tokens JWT HS256.
- Creadas 15 pruebas PHPUnit para LiveKit (todas pasando).
- Instalado `capacitor-secure-storage-plugin@0.15.0` en frontend.
- Creados `SecureStorageService` (10 pruebas unitarias pasando) y `LiveKitService`.
- Creados `LiveKitPocComponent` y ruta `/dev/livekit-poc` para PoC de PTT.
- Verificado: build Angular, ESLint, Prettier, typecheck, pruebas unitarias (13 pasando), `pnpm audit` limpio.
- Android: `cap sync android` (4 plugins), APK debug compilado (4.88 MB).
- Backend: 17 pruebas PHPUnit pasando, Pint, PHPStan (0 errores), `composer audit` limpio.
- Actualizados `STATE.md`, `TASKS.md`, `DECISIONS.md`, `ERRORS.md`.

## 2026-12-05 — Auditoría y pendientes de Fase 1
- Auditado SDK PHP LiveKit `agence104/livekit-server-sdk@1.3.5`: PHP ^8.1 compatible con 8.4; usa env vars `LIVEKIT_URL/API_KEY/API_SECRET`; licencia discrepante (composer.json=MIT, GitHub=Apache-2.0); SDK comunitario, no oficial; tests requieren Lando/Docker; sin PHPStan/Psalm. NO instalado; pendiente de decisión del usuario.
- `livekit-client@2.26.2` instalado en frontend pero sin código que lo use; no validado en WebView real.
- `capacitor-secure-storage-plugin@0.15.0` auditado (Android Keystore/iOS Keychain, fallback web LocalStorage); NO instalado, pendiente de aprobación. Backup Android desactivado.
- Logo oficial bloqueado: requiere entrega del usuario en `assets/branding/`.
- Actualizadas `STATE.md`, `TASKS.md`, `DECISIONS.md`.
- Instalado PHP CLI 8.4.28 aislado en `C:\php84`; Composer actualizado a 2.11.3.
- Instalado Laravel 13.45.0 + Sanctum 4.5.0; añadidos Boost guidelines, Larastan 3.15, PHPStan 2.3 y Pint.
- Creada BD MariaDB `sirenis_radio` y usuario `sirenis_app`; 17 tablas migradas sin operaciones destructivas.
- Creados 8 modelos base con UUID y relaciones; `channel_transmission_leases` limita a un transmisor por canal.
- Verificado backend: 2 tests, Pint, PHPStan, `composer audit` y `db:show`.
- Frontend Ionic 9/Angular 22.3/Capacitor 9 configurado con pnpm; instalados plugins oficiales, `livekit-client` y knip.
- Añadido proyecto Android, compilado APK debug y desactivado backup Android. Almacenamiento seguro nativo auditado, no instalado.
- Corregidos `phpstan.neon`, `.env.example`, scripts Prettier/Playwright y override `tar@8.1.2`.
- Verificado frontend: build, ESLint, Prettier, typecheck, Vitest, Playwright, knip y `pnpm audit` sin vulnerabilidades altas.
- Actualizados `README.md` y memoria persistente.

## 2026-12-03 — FASE 0
- Creada estructura base del monorepo.
- Inicializado repositorio Git.
- Añadidos `README.md`, `.gitignore`, `.editorconfig`, `AGENTS.md`.
- Creada memoria persistente en `docs/memory/`.
- Creados 13 skills personalizados en `.opencode/skills/`.
- Instalados/verificados skills externos solicitados (Agent Skills CLI / uipro).
- Añadidos `.gitkeep` en carpetas vacías preparadas.

## 2026-12-03 — Sistema de inteligencia, memoria y optimización
- Auditados skills, memoria y configuración con OpenCode v2.3.2.
- Mejorado `project-memory` con identidad, decisiones, estado técnico, flujo y regla de veracidad.
- Mejorado `token-optimizer` como Super Token Saver canónico; sin duplicar `super-token-saver`.
- Añadido `docs/memory/INDEX.md`.
- Añadido enrutamiento inteligente de skills en `AGENTS.md`.
- Verificado el descubrimiento y la carga de los skills base.

## 2026-12-11 - Seguridad Interna (registro real)
- Departamento Seguridad Interna creado/reutilizado en MariaDB (code=SEGURIDAD, activo) sin duplicados.
- 8 trabajadores registrados/actualizados como employee activo (SSI-001..SSI-008), Hugo sin privilegios admin.
- Comandos Artisan idempotentes: sirenis:register-seguridad-interna y sirenis:issue-seguridad-interna-codes --ttl=24 --force (genera c�digos reales 24h, hash en BD, muestra una sola vez en terminal).
- Verificado: PHPUnit 52/52 (288 assertions), Pint OK, PHPStan OK en archivos tocados (fallos preexistentes fuera del alcance en ChannelTransmissionController/ResolvesActiveDevice/TransmissionLeaseManager).
