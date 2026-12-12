# AGENTS.md — Sirenis Radio

## Antes de trabajar
- Activar con la herramienta nativa `skill` los skills base: `project-memory` y `token-optimizer`.
- Consultar `docs/memory/STATE.md`; usar `docs/memory/INDEX.md` para localizar documentación y leer solo lo relacionado con la tarea.
- Leer solo los archivos de código necesarios; no explorar todo el repositorio sin justificación.
- No asumir que un skill está cargado: cargarlo realmente antes de aplicar sus instrucciones.

## Reglas del proyecto
- Respetar el stack definido: Ionic/Angular/TS/Capacitor frontend; PHP/Laravel/Sanctum/Eloquent/MySQL-MariaDB backend; LiveKit Cloud/WebRTC/E2EE; Playwright; hosting compartido Hostinger.
- No instalar dependencias de aplicaciones ni modificar el stack sin autorización.
- No eliminar código sin comprobar referencias.
- No inventar resultados de pruebas ni instalaciones exitosas sin verificación.
- Mantener código legible, eficiente y mantenible; evitar abstracciones innecesarias y comentarios redundantes.

## Seguridad y datos
- No almacenar contraseñas, tokens, claves ni secretos en el repositorio o memoria.
- Respetar branding oficial en `assets/branding/`; no rediseñar logotipo ni cambiar identidad.

## INTELLIGENT SKILL ROUTING

### Skills base obligatorios
Al iniciar cualquier tarea del proyecto, cargar una sola vez y en este orden:

1. `project-memory` — consultar el estado real en `docs/memory/`.
2. `token-optimizer` — aplicar Super Token Saver: lectura quirúrgica, reutilización y cambios mínimos. Es el skill canónico de ahorro; no crear un `super-token-saver` duplicado. Si el skill global `super-ahorro-tokens` ya está cargado, no repitas sus reglas; aplica solo las específicas del proyecto.

No cargar skills en cada paso ni repetir la carga durante la misma tarea.

### Selección automática por especialidad
| Ámbito | Skills adicionales |
|---|---|
| Diseño e interfaz | `senior-ui-ux-designer`, `frontend-design`, `ui-ux-pro-max`, `web-design-guidelines` |
| Angular e Ionic | `ionic-capacitor`, `angular-developer`, `modern-web-guidance` |
| Backend y API | `laravel-api`, `senior-architect` |
| Base de datos | `mysql-expert`, `laravel-api` |
| Seguridad | `php-security`, `mobile-security`, `security-best-practices` |
| Comunicación / PTT | `livekit-ptt`, `mobile-security`, `php-security` cuando corresponda |
| Infraestructura LiveKit Server | `livekit-server` |
| Pruebas | `playwright-testing` + `angular-developer` o `laravel-api` según el componente |
| Limpieza de código | `code-cleanup` + `senior-architect`, `ionic-capacitor` o `laravel-api` según corresponda |
| Despliegue | `shared-hosting`, `laravel-api` |
| Arquitectura | `senior-architect`, `project-memory`, `token-optimizer` |

### Reglas de activación
- Evaluar la intención de la solicitud antes de comenzar.
- Cargar solo los skills que aporten valor real; no cargar todos los disponibles.
- Combinar especialidades cuando la tarea afecte varios dominios.
- No cargar dos veces el mismo ID ni activar skills irrelevantes.
- Si un ID existe en `.opencode/skills` y en `.agents/skills`, prevalece la versión de `.opencode/skills`.
- Priorizar el skill especializado frente a instrucciones genéricas.
- Si no existe un skill adecuado, trabajar con las reglas generales y documentar la carencia.
- No afirmar que se usó un skill si no se cargó mediante la herramienta `skill` con su ID exacto.
- Si hay conflicto de instrucciones, priorizar: seguridad/AGENTS.md > reglas globales > skill del proyecto > skill global.

### Ejemplos
| Solicitud | Skills a activar |
|---|---|
| Rediseñar la pantalla principal | base + `senior-ui-ux-designer`, `ionic-capacitor` |
| Implementar Push-to-Talk | base + `livekit-ptt`, `ionic-capacitor`, `mobile-security` |
| Modificar una migración o la base de datos | base + `mysql-expert`, `laravel-api` |
| Crear activación de empleados | base + `laravel-api`, `mysql-expert`, `php-security`, `mobile-security` |
| Corregir un error de Laravel | base + `laravel-api`, `senior-architect` si hay decisión de diseño |
| Auditar seguridad | base + `php-security`, `mobile-security`, `security-best-practices` |
| Limpiar código | base + `code-cleanup`, `senior-architect` |
| Desplegar en Hostinger | base + `shared-hosting`, `laravel-api` |

## UI/UX INTELLIGENT ROUTING

Cuando el usuario solicite:

- Dise?ar pantallas.
- Mejorar interfaces.
- Crear componentes visuales.
- Revisar experiencia de usuario.
- Mejorar navegaci?n.
- Dise?ar dashboards.
- Crear sistemas de dise?o.
- Mejorar accesibilidad.
- Optimizar interfaces m?viles.
- Mejorar animaciones e interacciones.

OpenCode debe activar primero con la herramienta nativa `skill`:

- `project-memory`
- `token-optimizer` (Super Token Saver del proyecto; ID can?nico)
- `ui-ux-pro-max`

Tambi?n debe activar, cuando corresponda:

- `ionic-capacitor`
- `senior-architect`
- `angular-developer` (si hay implementaci?n Angular/Ionic)

Reglas:

- Ejecutar `skill("<id>")` y aplicar las instrucciones cargadas; no limitarse a mencionar el skill.
- No cargar todos los skills en tareas que no involucren dise?o.
- No copiar todo el contenido del skill a AGENTS.md.
- Respetar identidad Sirenis Radio: `#002877`, Oswald/Poppins, Remix Icon, Ionic 9 + Angular 22, mobile-first.

## Despu?s de cambios importantes
- Actualizar la memoria afectada: `STATE`, `TASKS`, `DECISIONS`, `ERRORS` y `CHANGELOG` solo cuando corresponda; sin duplicados.
- Registrar archivos modificados y verificaci?n realizada.
- No registrar operaciones menores ni secretos.
