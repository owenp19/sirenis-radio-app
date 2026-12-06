# Sirenis Radio

Monorepo base para la aplicación móvil de radiocomunicación Push-to-Talk (PTT) de Grand Sirenis San Andrés Islas.

## Estado de la fase

**FASE 1 — Preparación de entorno y base técnica.** Completada sin funcionalidades de producto.

- Frontend Ionic 9/Angular 22/Capacitor 9 en `apps/mobile/` con pnpm.
- Backend Laravel 13/Sanctum en `apps/api/` con MariaDB `sirenis_radio`.
- Esquema inicial migrado; sin PTT, activación, administración ni pantallas definitivas.
- LiveKit Cloud/WebRTC/E2EE queda preparado como stack, sin integración funcional todavía.

## Estructura

- `apps/mobile/`: frontend Ionic/Angular/Capacitor y proyecto Android generado.
- `apps/api/`: backend Laravel/PHP, modelos y migraciones base.
- `assets/branding/`: recursos oficiales de marca de Sirenis Radio.
- `docs/`: documentación de arquitectura, frontend, backend, base de datos, seguridad, LiveKit, despliegue y memoria.
- `tests/`: pruebas E2E, integración y seguridad.
- `scripts/`: utilidades del proyecto.
- `.opencode/skills/`: skills locales del proyecto para OpenCode.

## Requisitos locales

- Node.js y pnpm; Android SDK para compilar Android.
- PHP 8.3+ para Laravel (en este equipo se usa `C:\php84\php.exe`).
- MariaDB de XAMPP con la base `sirenis_radio`.
- Para iOS: macOS con Xcode (no disponible en Windows).

## Reglas

- Consultar `AGENTS.md` y `docs/memory/STATE.md` antes de trabajar.
- No usar `root` desde Laravel ni almacenar secretos en el repositorio.
- No usar `localStorage`/Preferences para secretos.
- No ejecutar operaciones destructivas de base de datos.
