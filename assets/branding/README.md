# Branding — Sirenis Radio

## Archivos disponibles

| Archivo | Tamaño | Uso sugerido |
|---|---|---|
| `Logotipo Sirenis Radio San Andrés.png` | 342 KB | Logotipo principal de la organización |
| `SirenisRadio_Favicon_Transparente_1024.png` | 393 KB | Favicon web e icono de aplicación |
| `SirenisRadio_Logo_App_Transparente_1024.png` | 572 KB | Logo para pantalla de carga (splash screen) |

## Reglas de marca

- **No rediseñar el logotipo ni cambiar la identidad visual.**
- Usar los archivos originales proporcionados por el usuario.
- Para icono de aplicación: usar `SirenisRadio_Favicon_Transparente_1024.png` (1024×1024, transparente).
- Para splash screen: usar `SirenisRadio_Logo_App_Transparente_1024.png` (1024×1024, transparente).

## Referencias en capacitor.config.ts

El archivo `apps/mobile/capacitor.config.ts` ya incluye configuración de SplashScreen y StatusBar con los colores de marca (`#0b1f3a`).

Para actualizar icono y splash screen en Android:
1. Colocar los archivos PNG en los directorios correspondientes de recursos Android (`mipmap` para icono, `drawable` para splash).
2. O usar el plugin `@capacitor/assets` para automatizar la generación.

**Nota**: La compilación iOS no está disponible en este entorno (Windows). Los assets para iOS deberán prepararse en macOS con Xcode.
