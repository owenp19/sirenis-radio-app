# Android Native — Evaluación de plugin nativo para LiveKit en Android

## Decisión

**No se implementó plugin nativo de Capacitor para LiveKit en Android.**

## Razón

La arquitectura actual utiliza `livekit-client@2.26.2` ejecutándose en el WebView de Capacitor. Para un PoC de fase temprana, esto es suficiente para validar la conectividad WebRTC y el flujo de PTT.

Un plugin nativo usando `livekit/client-sdk-android` solo sería necesario si:
1. El audio en WebView se interrumpe al bloquear la pantalla (segundo plano).
2. Se requiere control nativo del micrófono con permisos de Android.
3. Se necesita mejor rendimiento o menor latencia.

## Requisitos si se implementa en el futuro

Si se decide implementar el plugin nativo, se deben considerar:

### Permisos de Android (`AndroidManifest.xml`)
```xml
<uses-permission android:name="android.permission.RECORD_AUDIO" />
<uses-permission android:name="android.permission.INTERNET" />
<uses-permission android:name="android.permission.FOREGROUND_SERVICE" />
<uses-permission android:name="android.permission.FOREGROUND_SERVICE_MICROPHONE" />
<uses-permission android:name="android.permission.FOREGROUND_SERVICE_MEDIA_PLAYBACK" />
```

### Servicio en primer plano
- `android:foregroundServiceType="microphone|mediaPlayback"`
- Notificación persistente mientras el radio esté activo
- Iniciar servicio cuando el usuario inicia la conexión
- Detener servicio cuando el usuario se desconecta

### SDK nativo
- `livekit/client-sdk-android` (oficial, no de terceros)
- Versión estable compatible con Capacitor 9

## Estado actual

El WebView con `livekit-client` maneja:
- Conexión a salas de LiveKit
- Publicación de audio del micrófono
- Suscripción a pistas remotas
- Reproducción de audio
- Desconexión y reconexión

Esto es suficiente para el PoC. La decisión de implementar plugin nativo se revisará cuando se disponga de un dispositivo real para pruebas.
