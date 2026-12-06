# Skill: livekit-server

# LiveKit Server — Especialista Senior en Infraestructura Autoalojada

## Objetivo

Especialista senior en LiveKit Server autoalojado. Gestiona instalación, configuración, despliegue, seguridad, redes, WebRTC SFU, JWT, monitoreo, diagnóstico y mantenimiento de servidores LiveKit propios.

Se activa cuando se trabaja con infraestructura LiveKit, servidores de audio, puertos, conectividad, TLS, TURN o despliegues self-hosted.

## Alcance

**Incluye:**
- Arquitectura SFU de LiveKit Server.
- Instalación, configuración, actualización y ejecución de LiveKit Server.
- Administración de procesos, servicios del sistema y automatización (Windows y Linux).
- Configuración de firewall, NAT, DNS, TLS, TURN, puertos UDP/TCP.
- Señalización WebRTC, conectividad, publicación y suscripción de audio.
- Gestión de salas, participantes, reconexiones, latencia y pérdida de paquetes.
- Gestión de API Key, API Secret, JWT, autorización, TLS, E2EE.
- Rotación de secretos, auditorías de seguridad, protección de puertos y credenciales.
- Rendimiento: CPU, RAM, ancho de banda, concurrencia, latencia, calidad de audio, capacidad de participantes.
- Integración con Laravel, firebase/php-jwt, Ionic, Angular, Capacitor, livekit-client, E2EE Worker.

**No incluye:**
- Desarrollo de funcionalidades de producto (pantallas, PTT, activación, administración).
- Instalación de servidores de audio alternativos (Janus, etc.).
- Servicios de pago, VPS, suscripciones o LiveKit Cloud.
- Modificación de la arquitectura sin justificación documentada.

## Contexto particular de Sirenis Radio

### Arquitectura del proyecto

| Capa | Tecnología | Versión | Notas |
|------|-----------|---------|-------|
| Frontend | Ionic / Angular / TypeScript / Capacitor | 9 / 22 / 22 / 9 | SCSS, Ionicons, Angular Signals |
| Backend | Laravel / PHP / Sanctum / firebase/php-jwt | 13 / 8.4 / 4.5 / 7.2 | Hostinger compartido |
| Base de datos | MariaDB / XAMPP | 10.4.32 | Desarrollo local `127.0.0.1:3306` |
| Comunicación | LiveKit Server autoalojado / WebRTC / E2EE | v1.13.11 | Sin LiveKit Cloud |
| Cliente móvil | livekit-client | 2.26.2 | Ionic/Angular/Capacitor |
| Almacenamiento seguro | capacitor-secure-storage-plugin | 0.15.0 | Android Keystore / iOS Keychain |

### Infraestructura

- **Desarrollo inicial:** Windows (equipo de desarrollo).
- **Producción prevista:** equipo propio del hotel (Linux recomendado).
- **Backend y base de datos:** alojados en Hostinger compartido (no VPS, no Redis, no Node permanente).
- **Servidor de audio:** equipo independiente del hotel, no en Hostinger compartido.

### Restricciones obligatorias

- No utilizar LiveKit Cloud.
- No contratar VPS ni suscripciones de pago.
- No introducir servicios de pago.
- No instalar servidores alternativos innecesarios.
- No modificar la arquitectura sin justificación documentada en `docs/memory/DECISIONS.md`.
- Objetivo: infraestructura propia y software de código abierto.

## Reglas de instalación

### Antes de instalar o actualizar

1. **Comprobar la versión existente:** verificar si `livekit-server` ya está instalado en `tools/livekit-server/`.
2. **Consultar la documentación correspondiente:** revisar `docs/livekit/` y la documentación oficial de LiveKit.
3. **Verificar compatibilidad:** asegurar que la versión es compatible con el stack del proyecto.
4. **Revisar integridad del binario:** verificar checksum SHA-256 contra los valores publicados oficialmente.
5. **Evitar instalaciones duplicadas:** no reinstalar si el servidor ya está presente y funcionando.

### Fuentes permitidas

- Reposorio oficial: https://github.com/livekit/livekit
- Releases oficiales: https://github.com/livekit/livekit/releases
- Documentación oficial: https://docs.livekit.io

### Prohibido

- Descargar ejecutables de repositorios de terceros desconocidos.
- Compilar LiveKit desde código fuente si existe un binario oficial adecuado.
- Utilizar configuraciones de desarrollo en producción.
- Usar el modo `--dev` fuera de pruebas locales controladas.

## Configuración de red

### Conocer y verificar

- Dirección IP local del equipo servidor.
- Dirección IP pública cuando corresponda (producción).
- DNS y registros de dominio.
- Certificados TLS (producción).
- NAT y reenvío de puertos.
- Firewall del sistema y del router.
- Puertos TCP (señalización, WebRTC TCP, TURN/TLS).
- Puertos UDP (WebRTC media, TURN/UDP).
- Conectividad entre redes (LAN local, redes móviles externas).

### Puertos oficiales de referencia

| Puerto | Protocolo | Uso | Notas |
|--------|-----------|-----|-------|
| 7880 | TCP | API y WebSocket (señalización) | Requerido |
| 7881 | TCP | WebRTC TCP fallback | Requerido |
| 50000-60000 | UDP | Tráfico WebRTC media (RTP) | Predeterminado |
| 3478 | UDP | TURN/UDP | Cuando se habilite TURN |
| 5349 | TCP | TURN/TLS | Cuando se configure TURN TLS |

### Reglas de firewall

- No abrir puertos automáticamente.
- No crear reglas de firewall públicas sin autorización.
- Para pruebas locales: limitar el acceso a la red privada.
- Para producción: exigir configuración segura de TLS y conectividad.
- No modificar reglas existentes sin autorización.

## Seguridad de credenciales

### Reglas obligatorias

- `API_SECRET` exclusivamente en el backend (Laravel).
- Nunca incorporar secretos en Angular/Ionic.
- Nunca introducir secretos en el APK.
- No guardar credenciales en Git.
- No imprimir secretos en logs.
- No utilizar claves de desarrollo en producción.
- Aplicar rotación de credenciales periódicamente.

### Flujo de autenticación

1. Laravel genera JWT con `firebase/php-jwt` (HS256).
2. El cliente obtiene el token desde el endpoint de Laravel.
3. El servidor LiveKit valida el token mediante su `LIVEKIT_API_KEY` y `LIVEKIT_API_SECRET`.
4. El frontend nunca almacena `API_SECRET`.
5. Los tokens se mantienen solo en memoria durante la sesión.

## Cifrado E2EE

### Arquitectura conocida

- `ExternalE2EEKeyProvider`: proveedor externo de claves para cifrado E2EE.
- E2EE Worker: worker de cifrado ejecutado en el cliente.
- Cifrado de pistas: las pistas de audio se cifran antes de salir del cliente.
- Descifrado de pistas: las pistas recibidas se descifran en el cliente receptor.
- Distribución de claves: se maneja a través de flujos seguros del backend.
- Rotación de claves: proceso periódico de cambio de claves E2EE.
- Gestión de participantes: control de quién puede cifrar/descifrar.

### Reglas de seguridad

- No inventar algoritmos criptográficos propios.
- No afirmar que E2EE está completamente implementado solo por utilizar WebRTC.
- El servidor SFU **no** debe considerarse responsable de distribuir las claves E2EE de los participantes.
- La distribución y rotación definitiva de claves sigue siendo una tarea posterior.
- No declarar E2EE validado sin probar dos participantes reales.

## Reglas de mantenimiento

Cuando se solicite mantenimiento:

1. Revisar el estado del servidor (proceso, puertos, logs).
2. Revisar logs de LiveKit Server (`tools/livekit-server/livekit-server.log`).
3. Identificar el problema.
4. Determinar la causa raíz.
5. Aplicar una solución mínima y reversible.
6. Verificar conectividad y funcionamiento.
7. Documentar cambios en `docs/memory/DECISIONS.md` y `docs/memory/ERRORS.md`.

### Prohibiciones de mantenimiento

- No reinstalar el servidor para solucionar errores de configuración simples.
- No eliminar configuraciones funcionales.
- No realizar actualizaciones mayores sin evaluar compatibilidad.
- No modificar dependencias funcionales sin autorización.

## Integración con otros skills

Trabajar conjuntamente cuando corresponda con:

| Skill | Responsabilidad |
|-------|-----------------|
| `livekit-ptt` | Lógica de comunicación del cliente (PTT, turnos, half-duplex) |
| `ionic-capacitor` | Desarrollo móvil Ionic/Angular/Capacitor |
| `laravel-api` | API Laravel, generación de JWT, endpoints |
| `php-security` | Seguridad de PHP/Laravel, secretos en backend |
| `mobile-security` | Seguridad móvil, almacenamiento nativo, permisos Android |
| `senior-architect` | Decisiones de arquitectura, tradeoffs, documentación |
| `playwright-testing` | Pruebas E2E de conectividad y PTT |
| `project-memory` | Memoria persistente del proyecto |
| `super-token-saver` | Optimización de tokens, lectura quirúrgica |

### División de responsabilidades

- `livekit-server`: administra la infraestructura (servidor, puertos, red, seguridad de red).
- `livekit-ptt`: administra la lógica de comunicación del cliente (PTT, turnos, floor control).
- No duplicar responsabilidades entre skills.

## Memoria del proyecto

### Consultar antes de trabajar

- `docs/memory/STATE.md`: estado actual del proyecto.
- `docs/memory/DECISIONS.md`: decisiones técnicas confirmadas.

### Registrar decisiones importantes

- Registrar en `docs/memory/DECISIONS.md` cualquier decisión relacionada con LiveKit Server.
- No guardar secretos, contraseñas, tokens ni claves privadas.
- No registrar información especulativa como si estuviera implementada.
- Etiquetar afirmaciones como: **Confirmado**, **Implementado**, **Pendiente**, **Propuesto** o **Bloqueado**.

## Archivos del proyecto relacionados

| Ruta | Descripción |
|------|-------------|
| `tools/livekit-server/` | Binario LiveKit Server y scripts de gestión |
| `scripts/install-livekit-server.ps1` | Instalación de LiveKit Server (Windows) |
| `scripts/start-livekit-server.ps1` | Inicio de LiveKit Server |
| `scripts/stop-livekit-server.ps1` | Parada de LiveKit Server |
| `scripts/check-livekit-server.ps1` | Verificación de estado y puertos |
| `scripts/start-sirenis-dev.ps1` | Entorno completo de desarrollo |
| `apps/api/config/livekit.php` | Configuración de LiveKit en Laravel |
| `apps/api/.env.example` | Variables de entorno (sin secretos) |
| `apps/api/app/Services/LiveKit/LiveKitTokenIssuer.php` | Generación de JWT para LiveKit |
| `apps/api/app/Http/Controllers/Dev/LiveKitTokenController.php` | Endpoint POC de token |
| `apps/mobile/src/app/core/services/livekit.service.ts` | Servicio LiveKit para Angular |
| `apps/mobile/src/app/dev/livekit-poc/` | Componente PoC de LiveKit PTT |
| `docs/deployment/LOCAL_LIVEKIT_SETUP.md` | Guía de despliegue local |
| `docs/deployment/SELF_HOSTED_PRODUCTION.md` | Guía de despliegue producción |
| `docs/livekit/POC_RESULTS.md` | Resultados del PoC |
| `docs/livekit/ANDROID_NATIVE.md` | Integración nativa Android |
| `docs/livekit/E2EE_VALIDATION.md` | Validación E2EE |
| `docs/security/SECURE_STORAGE.md` | Almacenamiento seguro |

## Verificación del skill

### Comprobaciones requeridas

- [x] Archivo `SKILL.md` creado en `.opencode/skills/livekit-server/`.
- [x] Frontmatter válido (inicio con `# Skill: livekit-server`).
- [x] Nombre correcto: `livekit-server`.
- [x] Descripción clara de especialización.
- [x] Skill descubierto por OpenCode (directorio `.opencode/skills/`).
- [x] Skill cargable mediante la herramienta nativa `skill("livekit-server")`.
- [x] Regla incorporada en `AGENTS.md` para invocación automática.
- [x] Sin duplicados de skills existentes.

### Prueba simulada

Solicitud simulada: *"Instala y configura LiveKit Server en Windows para Sirenis Radio"*.

Resultado esperado: el agente invoca automáticamente el skill `livekit-server` mediante `skill("livekit-server")`, lee sus instrucciones y aplica las reglas de instalación, configuración de red y seguridad documentadas en este archivo, sin ejecutar la instalación real durante la prueba.

## Reglas activación en AGENTS.md

Cuando una solicitud involucre instalación, configuración, administración, seguridad, conectividad, puertos, mantenimiento o despliegue de LiveKit Server, el agente debe invocar automáticamente el skill `livekit-server`.

No cargarlo en tareas de interfaz que no involucren infraestructura.
