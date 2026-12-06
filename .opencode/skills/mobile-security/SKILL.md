---
name: mobile-security
description: Mobile security for Android/iOS/Capacitor: storage, permissions, transport, and secure communication.
---

# Mobile Security

## Scope
Mobile app security for Ionic/Capacitor on Android and iOS.

## Guidelines
- Store sensitive data in secure platform storage; avoid plaintext local storage for secrets/tokens when possible.
- Use TLS, certificate validation, and secure API auth flows.
- Request minimal permissions; explain and gate sensitive capabilities.
- Protect against insecure deep links, WebView misconfig, and leaked logs.
- Consider device loss, session expiry, and secure logout/token revocation.
