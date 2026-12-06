# Local LiveKit Setup — Configuración de LiveKit Server local

## Resumen

Esta guía documenta cómo poner en marcha el entorno de desarrollo local de Sirenis Radio con LiveKit Server autoalojado (sin LiveKit Cloud).

## Arquitectura local

```
┌─────────────┐     WS:7880     ┌──────────────────┐
│  Android    │◄───────────────►│  LiveKit Server  │
│  (WebView)  │     WSS         │  (Windows)       │
└─────────────┘                 │  puerto 7880     │
                                └────────┬─────────┘
                                         │ HTTP:8000
                                ┌────────▼─────────┐
                                │   Laravel API    │
                                │  (apps/api/)     │
                                │  puerto 8000     │
                                └────────┬─────────┘
                                         │ TCP:3306
                                ┌────────▼─────────┐
                                │   MariaDB        │
                                │  (XAMPP)         │
                                └──────────────────┘
```

## Requisitos previos

- Windows 10/11
- PHP 8.4 (en `C:\php84\php.exe`)
- Composer 2.11.3
- Node.js 26 y pnpm 12.26
- XAMPP con MariaDB 10.4.32 en `127.0.0.1:3306`
- Android SDK en `C:\Android\Sdk`

## Paso 1: Instalar LiveKit Server

Ejecutar el instalador de PowerShell:

```powershell
.\scripts\install-livekit-server.ps1
```

Esto descargará el binario oficial de LiveKit Server v1.13.11 para Windows x64, verificará su checksum SHA-256 y lo extraerá en `tools/livekit-server/`.

**No se modifica ninguna configuración global del sistema.**

## Paso 2: Configurar variables de entorno

Copiar `.env.example` a `.env` en `apps/api/` y configurar:

```env
LIVEKIT_URL=ws://127.0.0.1:7880
LIVEKIT_API_KEY=<api-key-generada>
LIVEKIT_API_SECRET=<secreto-de-32-bytes-o-mas>
LIVEKIT_POC_ENABLED=true
LIVEKIT_DEV_KEY=dev-key-1234567890-abcdef-ghij
```

**`devkey`/`secret` (modo `--dev`) no sirven para el backend**: `secret` no alcanza el mínimo
de 32 bytes que exige HS256 en `firebase/php-jwt` y el endpoint devuelve error al firmar.
Genere un par propio:

```powershell
.\tools\livekit-server\livekit-server.exe generate-keys
```

y guárdelo en `tools/livekit-server/livekit.dev.yaml` (ignorado por git) y en `apps/api/.env`
con los mismos valores. `scripts/start-livekit-server.ps1` usa ese archivo automáticamente
si existe. Nunca usar estas claves en producción.

## Paso 3: Iniciar el entorno completo

```powershell
.\scripts\start-sirenis-dev.ps1
```

El orquestador valida MariaDB con SQL real (`artisan db:show`), instala/inicia LiveKit Server y arranca Laravel API en segundo plano. No requiere permisos de administrador ni inicia procesos duplicados.

También se pueden ejecutar por separado:

```powershell
.\scripts\install-livekit-server.ps1
.\scripts\start-livekit-server.ps1
```

Verificar estado de LiveKit:

```powershell
.\scripts\check-livekit-server.ps1
```

## Paso 4: Verificar Laravel API

El orquestador inicia Laravel automáticamente con:

```powershell
C:\php84\php.exe artisan serve --host=0.0.0.0 --port=8000
```

Verificar: `http://127.0.0.1:8000/up` debe responder HTTP 200.

## Paso 5: Iniciar el frontend (opcional, para pruebas en navegador)

```powershell
cd apps\mobile
pnpm start --port 4200
```

## Paso 6: Compilar y sincronizar Android

```powershell
cd apps\mobile
pnpm exec ng build
pnpm exec cap sync android
```

Luego compilar el APK:

```powershell
cd android
.\gradlew.bat assembleDebug --no-daemon
```

## Paso 7: Conectar Android físico

1. Identificar la IP LAN del equipo servidor (ej. `192.168.1.50`).
2. En `LiveKitPocComponent`, configurar `apiBaseUrl` a `http://192.168.1.50:8000` y `liveKitUrl` a `ws://192.168.1.50:7880`.
3. Recompilar y sincronizar Android.
4. Instalar el APK en el dispositivo: `adb install apps/mobile/android/app/build/outputs/apk/debug/app-debug.apk`

**No usar `localhost` desde Android** — el WebView del dispositivo no puede acceder a `localhost` del equipo servidor.

## Puertos utilizados

| Puerto | Protocolo | Servicio | Alcance |
|--------|-----------|----------|---------|
| 7880 | TCP | LiveKit señalización | LAN local |
| 7881 | TCP | LiveKit WebRTC TCP | LAN local |
| 50000-60000 | UDP | LiveKit WebRTC media | LAN local |
| 8000 | TCP | Laravel API | LAN local |
| 3306 | TCP | MariaDB (XAMPP) | Local únicamente |

**No abrir estos puertos a Internet.** Limitar a redes privadas si se configura Windows Firewall.

## Detener servicios

```powershell
# Detiene solo Laravel API y LiveKit Server del proyecto.
# No detiene MariaDB ni XAMPP.
.\scripts\stop-sirenis-dev.ps1
```

## Logs

- LiveKit Server: `tools/livekit-server/livekit-server.out.log` y `tools/livekit-server/livekit-server.err.log`
- Laravel: `apps/api/storage/logs/dev-server/laravel.out.log` y `apps/api/storage/logs/dev-server/laravel.err.log`
- PID registrados: `tools/livekit-server/livekit-server.pid` y `apps/api/storage/logs/dev-server/laravel-api.pid`

## Solución de problemas

| Problema | Solución |
|----------|----------|
| Puerto 7880 en uso | Otro proceso lo ocupa. Verificar con `netstat -ano \| findstr 7880` |
| LiveKit no inicia | Verificar que `tools/livekit-server/livekit-server.exe` exista |
| Laravel no conecta a MariaDB | Verificar que XAMPP esté iniciado y `sirenis_app` tenga acceso |
| Android no conecta | Verificar que ambos dispositivos estén en la misma red Wi-Fi y usar la IP LAN, no localhost |
