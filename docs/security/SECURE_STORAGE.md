# Secure Storage — Almacenamiento seguro nativo

## Implementación

Se instaló y configuró `capacitor-secure-storage-plugin@0.15.0` para almacenamiento seguro en dispositivos móviles.

### Plugin
- **Nombre**: `capacitor-secure-storage-plugin`
- **Versión**: 0.15.0
- **Licencia**: MIT
- **Compatibilidad**: Capacitor 9 ✅
- **Almacenamiento**: Android Keystore + iOS Keychain
- **Fallback web**: LocalStorage (base64) — **NO usar para secretos**

### Servicio (`src/app/core/services/secure-storage.service.ts`)

El servicio expone cuatro métodos:

| Método | Descripción |
|---|---|
| `set(key, value)` | Almacena valor cifrado nativamente |
| `get(key)` | Recupera valor cifrado nativamente |
| `remove(key)` | Elimina valor almacenado |
| `clear()` | Limpia todo el almacenamiento seguro |
| `isPlatformNative()` | Indica si está en plataforma nativa |

### Reglas críticas implementadas

1. **Detección de plataforma**: Usa `Capacitor.isNativePlatform()` para distinguir web de nativo.
2. **Solo plataformas nativas**: Las operaciones sensibles (set, get, remove, clear) lanzan error en navegador web.
3. **Sin LocalStorage**: Nunca se usa LocalStorage como alternativa para secretos.
4. **Sin Preferences para tokens**: El plugin de almacenamiento seguro no usa Preferences de Capacitor.
5. **Sin imprimir secretos**: Los errores no incluyen los valores almacenados.
6. **Gestión de errores**: Los errores de Keychain/Keystore se capturan y relanzan con mensaje descriptivo.
7. **Sin API_SECRET de LiveKit**: El dispositivo nunca almacena el API_SECRET de LiveKit (solo se usa en el servidor).

### Endurecimiento Android

- `android:allowBackup="false"` en `AndroidManifest.xml` para evitar copias de seguridad que puedan exponer valores cifrados.

### Pruebas unitarias

| Prueba | Estado |
|---|---|
| Guardar valor correctamente | ✅ Pasando |
| Leer valor correctamente | ✅ Pasando |
| Devolver null si no existe | ✅ Pasando |
| Eliminar valor correctamente | ✅ Pasando |
| Limpiar todo el almacenamiento | ✅ Pasando |
| Lanzar error en web (set) | ✅ Pasando |
| Lanzar error en web (get) | ✅ Pasando |
| Lanzar error en web (remove) | ✅ Pasando |
| Lanzar error en web (clear) | ✅ Pasando |
| Propagar errores de almacenamiento nativo | ✅ Pasando |

## Limitaciones

- **Web fallback**: La implementación web del plugin guarda en LocalStorage con base64. No debe usarse para almacenar secretos en versiones web de la aplicación.
- **Backup Android**: Desactivado mediante `allowBackup=false` para evitar restauraciones que puedan exponer valores cifrados.
- **iOS pendiente**: No se pudo validar en dispositivo iOS (requiere macOS/Xcode).

## Qué almacenar

- Credenciales de dispositivo (tokens de activación, identificadores).
- Tokens de acceso que necesiten persistencia entre sesiones.

## Qué NO almacenar

- `LIVEKIT_API_SECRET` (solo en servidor).
- Cualquier secreto que deba permanecer exclusivamente en el backend.
- Datos en la versión web de la aplicación (usar solo en nativo).
