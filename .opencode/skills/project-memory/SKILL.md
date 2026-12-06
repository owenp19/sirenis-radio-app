---
name: project-memory
description: Memoria persistente de Sirenis Radio. Usar al iniciar cualquier tarea para consultar estado, decisiones y tareas en docs/memory, y al terminar para registrar cambios verificados.
---

# Project Memory — Sirenis Radio

## Objetivo
Mantener la memoria real del proyecto en archivos del repositorio, de modo que el agente conserve contexto entre sesiones sin depender del historial de conversación.

## Activación obligatoria
- Al iniciar cualquier tarea que afecte al proyecto: consultar `docs/memory/STATE.md` antes de explorar código.
- Al terminar una tarea con cambios relevantes: actualizar únicamente la memoria afectada.
- No leer todos los archivos de memoria en cada solicitud; usar `INDEX.md` para localizar documentación.

## Identidad del proyecto
- **Nombre**: Sirenis Radio.
- **Organización**: Grand Sirenis San Andrés Islas.
- **Objetivo**: radiocomunicación digital Push-to-Talk (PTT).
- **Frontend**: Ionic, Angular, TypeScript, Capacitor.
- **Backend**: PHP, Laravel, Sanctum, Eloquent.
- **Base de datos**: MySQL/MariaDB.
- **Comunicación**: LiveKit Cloud, WebRTC, cifrado E2EE.
- **Hosting**: Hostinger compartido.
- **Pruebas**: Playwright para E2E.

## Decisiones funcionales confirmadas
- Aplicación extremadamente sencilla.
- Dos roles: `administrator` y `employee`.
- Un único administrador general.
- Los empleados no usan login tradicional.
- Activación mediante código de departamento y código individual.
- Activación inicial con vinculación segura del dispositivo.
- Acceso posterior sin introducir de nuevo los códigos.
- Comunicación por canales.
- Botón Push-to-Talk con transmisión half-duplex.
- Cifrado E2EE.
- Sin grabaciones de audio.

## Estado técnico
- **Fase actual**: FASE 0 completada (preparación de entorno y sistema de skills). Sin desarrollo de la aplicación.
- `apps/mobile/` y `apps/api/`: preparados con `.gitkeep`, sin inicializar Angular ni Laravel.
- Sin dependencias de producto instaladas.
- **Entorno verificado**: OpenCode v2.3.2; Node v26.14.0; npm 11.19.1; PHP 8.2.12; Composer 2.8.8; Git 2.56.1; Windows.
- **Skills base del proyecto**: `project-memory` y `token-optimizer` (Super Token Saver).
- **Branding**: logo oficial pendiente en `assets/branding/`; no rediseñar la identidad.

## Archivos de memoria
| Archivo | Contenido | Uso |
|---|---|---|
| `docs/memory/STATE.md` | Resumen compacto del estado actual | Leer primero en cada tarea; actualizar si cambia el estado |
| `docs/memory/INDEX.md` | Índice de documentación y archivos relevantes | Leer para localizar documentación; actualizar al crear docs |
| `docs/memory/DECISIONS.md` | Decisiones técnicas y funcionales confirmadas | Leer las relacionadas; registrar decisiones nuevas |
| `docs/memory/TASKS.md` | Tareas pendientes, completadas y bloqueadas | Actualizar al iniciar/cerrar trabajo |
| `docs/memory/ERRORS.md` | Errores importantes, causas y soluciones verificadas | Registrar solo errores relevantes y su resolución |
| `docs/memory/CHANGELOG.md` | Registro resumido de cambios importantes | Añadir entrada breve solo si el cambio es relevante |

## Flujo al iniciar
1. Leer `docs/memory/STATE.md`.
2. Consultar `docs/memory/INDEX.md` si se necesita localizar documentación.
3. Leer únicamente los documentos relacionados con la tarea.
4. Revisar el código real cuando la decisión dependa de él.
5. Si la memoria contradice al código, prevalece el código; corregir la memoria.

## Flujo al terminar
1. Actualizar solo la sección afectada.
2. Actualizar `STATE.md` si cambió el estado.
3. Actualizar `TASKS.md`.
4. Registrar decisiones nuevas en `DECISIONS.md`.
5. Registrar errores importantes en `ERRORS.md`.
6. Añadir entrada breve en `CHANGELOG.md` solo si el cambio es relevante.
7. Informar archivos modificados y verificación realizada.

## Regla de veracidad
Etiquetar cada afirmación según corresponda: **Confirmado**, **Implementado**, **Pendiente**, **Propuesto** o **Bloqueado**. Nunca marcar una funcionalidad como terminada si no está implementada y verificada.

## Prohibiciones
- No almacenar contraseñas, tokens, API secrets, claves privadas ni credenciales.
- No guardar conversaciones completas, logs extensos ni código completo.
- No duplicar información ya documentada.
- No registrar cada operación menor.
- No inventar pruebas, instalaciones ni resultados.
