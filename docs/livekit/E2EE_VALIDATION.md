# E2EE Validation — Validación de cifrado de extremo a extremo

## Implementación

Se utilizó el sistema de cifrado integrado de LiveKit (`ExternalE2EEKeyProvider`) sin implementar criptografía propia.

### Código en `LiveKitService.connect()`

```typescript
if (this.e2eeKey) {
  const keyProvider = new ExternalE2EEKeyProvider();
  await keyProvider.setKey(this.e2eeKey);
  this.e2eeWorker = new Worker(new URL('assets/livekit/livekit-client.e2ee.worker.mjs', document.baseURI), {
    type: 'module',
  });
  roomOptions.e2ee = { keyProvider, worker: this.e2eeWorker };
}

// ... tras room.connect(...)
if (this.e2eeKey) {
  await room.setE2EEEnabled(true);
}
```

Con `RoomOptions.e2ee` el manager y el worker se inicializan, pero el cifrado de medios
sólo se activa llamando a `room.setE2EEEnabled(true)` después de conectar.

### Worker

El worker oficial se copia desde la dependencia en tiempo de build (`angular.json`):

```json
{
  "glob": "livekit-client.e2ee.worker.mjs",
  "input": "node_modules/livekit-client/dist",
  "output": "assets/livekit"
}
```

Se sirve como `assets/livekit/livekit-client.e2ee.worker.mjs` y se termina en `disconnect()`
junto con la sala.

### Distribución temporal de claves (PoC)

- La clave se introduce manualmente en ambos participantes (clave compartida).
- **No se transmite la clave a LiveKit** (solo se usa localmente para cifrar/descifrar).
- **No se envía la clave al endpoint Laravel** (el backend solo firma tokens de acceso, no conoce la clave E2EE).
- **No se guarda en LocalStorage**; se mantiene únicamente en memoria durante la sesión.
- La clave se borra al desconectarse (`this.e2eeKey = null`).

## Validación real (Chromium, 2026-12-06)

Ejecutada con Playwright sobre dos contextos de navegador independientes y micrófono simulado,
contra LiveKit Server 1.13.11 local. La señal `E2EE` de la PoC sólo muestra "Activo" cuando
`room.localParticipant.isE2EEEnabled` es verdadero.

| Caso de prueba | Estado | Evidencia |
|---|---|---|
| Dos participantes con la misma clave pueden comunicarse | ✅ Validado | RMS del audio remoto > 0.01 al pulsar PTT, sin errores de cifrado |
| Participante con clave diferente no puede descifrar | ✅ Validado | RMS ≈ 0 y error `InvalidKey: Decryption failed: OperationError` en el receptor |
| La conexión no declara E2EE si la inicialización falla | ✅ Validado | El estado se lee de `isE2EEEnabled`, no del hecho de tener una clave |
| La UI informa el estado real de E2EE | ✅ Validado | Badge "E2EE: Activo/Inactivo" enlazado al estado de la sala |

## Limitaciones para producción

- **Distribución de claves no resuelta**: El PoC usa clave compartida manual. Para producción se necesita un flujo seguro de distribución y rotación de claves a través del backend.
- **No declarado como seguro para producción**: Hasta validar distribución y rotación de claves, el sistema E2EE no debe considerarse listo para producción.
- **No se implementó criptografía propia**: Se usa exclusivamente la implementación de LiveKit.
- **Validado en Chromium, pendiente en WebView Android**: La compatibilidad de insertable streams debe confirmarse en el WebView del dispositivo objetivo.
