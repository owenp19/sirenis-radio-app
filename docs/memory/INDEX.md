# INDEX — Sirenis Radio

## Memoria
- `docs/memory/STATE.md` — estado actual compacto.
- `docs/memory/DECISIONS.md` — decisiones confirmadas.
- `docs/memory/TASKS.md` — tareas pendientes, completadas y bloqueadas.
- `docs/memory/ERRORS.md` — errores relevantes y resoluciones.
- `docs/memory/CHANGELOG.md` — cambios importantes.
- `docs/memory/INDEX.md` — este índice.

## Documentación del proyecto
- `docs/architecture/` — arquitectura (pendiente de contenido).
- `docs/frontend/` — Ionic/Angular/Capacitor (pendiente).
- `docs/backend/` — Laravel/PHP (pendiente).
- `docs/database/` — MySQL/MariaDB (pendiente).
- `docs/security/` — SECURE_STORAGE.md (almacenamiento seguro nativo).
- `docs/livekit/` — POC_RESULTS.md, ANDROID_NATIVE.md, E2EE_VALIDATION.md (LiveKit/WebRTC/PTT).
- `docs/deployment/` — LOCAL_LIVEKIT_SETUP.md (desarrollo local), SELF_HOSTED_PRODUCTION.md (equipo propio del hotel).
- `design-system/sirenis-radio/MASTER.md` — fuente de verdad visual Sirenis Radio (FASE 2.0: tokens, tipografía, Remix Icon, componentes, accesibilidad, responsive).
- `README.md` — descripción general y estado de fase.
- `AGENTS.md` — reglas del proyecto y enrutamiento inteligente de skills.

## Código y pruebas
- `apps/mobile/` — Ionic/Angular/Capacitor con SecureStorageService, LiveKitService, LiveKitPocComponent; APK debug compilado.
- `apps/api/` — Laravel/Sanctum con LiveKitTokenIssuer, LiveKitTokenController (endpoint POC); 17 pruebas PHPUnit pasando.
- `tests/e2e/`, `tests/integration/`, `tests/security/` — preparados; pruebas del starter en `apps/mobile/e2e/` y `apps/api/tests/`.
- `scripts/` — utilidades pendientes.
- `assets/branding/` — 3 archivos de logo disponibles (logotipo principal, favicon, logo app 1024px).

## Skills
- `.opencode/skills/` — skills locales del proyecto (incluye `project-memory`, `token-optimizer`, `ui-ux-pro-max`, `livekit-server` y otros).
- `.agents/skills/` — skills de compatibilidad; contiene skills externos y un duplicado de `ui-ux-pro-max`.
- `skills-lock.json` — registro de skills externos instalados.

## Configuración OpenCode
- `~/.config/opencode/opencode.jsonc` — configuración global (instrucciones, skills globales, plugin).
- `.opencode/skills/` — descubrimiento automático de skills del proyecto.
- Documentación oficial de referencia: OpenCode v2.3.2 (skills, config, permissions).
