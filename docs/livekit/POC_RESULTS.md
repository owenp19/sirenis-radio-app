# POC Results — LiveKit WebRTC en Android WebView

## Resumen

Se implementó una prueba de concepto (PoC) de LiveKit PTT sobre WebView de Android mediante Capacitor 9. La comunicación WebRTC real entre dos participantes (conexión, publicación de micrófono, recepción de audio, PTT, desconexión/reconexión y E2EE) se validó en Chromium con dispositivos de medios simulados. Queda pendiente la validación física en WebView de Android, que este entorno Windows no permite.

## Archivos implementados

### Backend (`apps/api/`)
| Archivo | Descripción |
|---|---|
| `app/Services/LiveKit/LiveKitTokenIssuer.php` | Genera JWT HS256 para participantes de LiveKit con claims de video (roomJoin, canPublish, canSubscribe, etc.) |
| `app/Http/Controllers/Dev/LiveKitTokenController.php` | Endpoint POC `POST /api/dev/livekit/token` protegido por clave de desarrollo y rate limiting |
| `config/livekit.php` | Configuración de LiveKit (URL, API key, API secret, POC enabled, dev key) |
| `tests/Unit/Services/LiveKit/LiveKitTokenIssuerTest.php` | 15 pruebas de unidad para el issuers de tokens |

### Frontend (`apps/mobile/`)
| Archivo | Descripción |
|---|---|
| `src/app/core/services/livekit.service.ts` | Servicio Angular para conectar, publicar audio, suscribirse remoto, E2EE |
| `src/app/core/services/secure-storage.service.ts` | Servicio de almacenamiento seguro nativo (Android Keystore/iOS Keychain) |
| `src/app/dev/livekit-poc/livekit-poc.component.*` | Componente de diagnóstico PTT con interfaz de estado |

## Estado de las pruebas

| Prueba | Estado | Nota |
|---|---|---|
| Backend PHPUnit (LiveKit) | ✅ 15/15 pasando | Tokens firmados, issuer correcto, expiración, permisos |
| Backend PHPUnit (total) | ✅ 17/17 pasando | Incluye pruebas preexistentes |
| Frontend Vitest (SecureStorage) | ✅ 10/10 pasando | Guardar, leer, eliminar, limpiar, rechazo web |
| Frontend Vitest (total) | ✅ 13/13 pasando | Incluye pruebas preexistentes |
| Angular build | ✅ Exitoso | Sin errores de compilación |
| ESLint | ✅ Pasa | Sin errores ni advertencias |
| Prettier | ✅ Pasa | Formato correcto |
| pnpm audit | ✅ Limpio | Sin vulnerabilidades |
| APK Android debug | ✅ Compilado | 4.88 MB, `assembleDebug` exitoso |
| Token aceptado por LiveKit | ✅ Verificado | `GET /rtc/validate` responde 200 con el JWT de Laravel y 401 con un token inválido |
| Dos participantes en la misma sala | ✅ Verificado | Playwright/Chromium, identidades `e2e-device-a` y `e2e-device-b` |
| Audio real entre participantes | ✅ Verificado | RMS > 0.01 en el receptor mientras se pulsa PTT; < 0.01 al soltar |
| PTT pulsar/mantener | ✅ Verificado | Micrófono activo solo durante la pulsación; `pointercancel` corta la transmisión |
| Desconexión / reconexión | ✅ Verificado | El participante remoto desaparece y reaparece en la sala |
| E2EE misma clave | ✅ Verificado | Audio descifrado y reproducido (RMS > 0.01), sin errores de cifrado |
| E2EE clave distinta | ✅ Verificado | Sin audio descifrable y error `Decryption failed` en el receptor |

### Validación en Chromium (2026-12-06)

Suite `apps/mobile/e2e/livekit-poc.spec.ts` ejecutada contra LiveKit Server 1.13.11 local y Laravel en `127.0.0.1:8000`, con micrófono simulado de Chromium (`--use-fake-device-for-media-stream`).

Errores reales corregidos durante la validación:

| Problema | Causa | Corrección |
|---|---|---|
| Publicación rechazada (`insufficient permissions`) | La pista se creaba desde un `MediaStreamTrack` crudo y LiveKit la marcaba con origen `unknown`, no autorizado por el token | `createLocalAudioTrack()` + `publishTrack(..., { source: Track.Source.Microphone })` |
| El botón "Desconectar" estaba deshabilitado con la sesión activa | `[disabled]="connected()"` invertido | `[disabled]="!connected() || connecting()"` |
| PTT se comportaba como interruptor | `onPointerUp()` vacío y `toggleMicrophone()` | Pulsar activa el micrófono; soltar, `pointercancel` o `lostpointercapture` lo silencian |
| La lista de participantes siempre mostraba 0 | No había suscripción a eventos de participantes | Emisor `participantsChanged$` en el servicio y actualización de la señal |
| E2EE no se activaba | Con `RoomOptions.e2ee` el manager se inicializa, pero el cifrado requiere habilitación explícita | `await room.setE2EEEnabled(true)` tras conectar |

## Limitaciones (pendiente de hardware)

- **WebRTC en WebView no validado**: la prueba real se hizo en Chromium de escritorio emulando un Pixel 7; falta repetirla en WebView de Android (`adb`/emulador).
- **Audio en segundo plano no probado**: No se implementó plugin nativo Android; se asume que el WebView puede manejar el audio mientras la app está visible.
- **Equipo físico**: la suite E2E usa micrófono simulado; no sustituye una prueba con dos teléfonos reales.

## Instrucciones para probar en dispositivo real

1. Conectar dispositivo Android o iniciar emulador.
2. Ejecutar `pnpm exec cap sync android` en `apps/mobile/`.
3. Ejecutar `.\gradlew.bat assembleDebug` en `apps/mobile/android/`.
4. Instalar el APK: `adb install apps/mobile/android/app/build/outputs/apk/debug/app-debug.apk`.
5. Configurar el backend Laravel con credenciales LiveKit reales y `LIVEKIT_POC_ENABLED=true`.
6. Abrir la app y navegar a `/dev/livekit-poc`.
7. Conectar dos dispositivos con identidades `test-device-a` y `test-device-b` a la misma sala.
8. Verificar audio bidireccional con el botón PTT.
