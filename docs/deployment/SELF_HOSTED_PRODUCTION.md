# Self-Hosted Production — LiveKit Server en equipo propio del hotel

## Resumen

Hostinger compartido continuará alojando Laravel y MySQL. El servidor de audio (LiveKit Server) se despliega en un equipo propio del hotel, no en el hosting compartido.

**No intentar instalar LiveKit Server en el hosting compartido de Hostinger.**

## Requisitos del equipo

| Componente | Requisito mínimo | Recomendado |
|------------|-----------------|-------------|
| Sistema operativo | Linux (Ubuntu 22.04 LTS o superior) | Ubuntu 24.04 LTS |
| CPU | 2 vCPUs | 4+ vCPUs |
| RAM | 4 GB | 8 GB+ |
| Almacenamiento | 50 GB SSD | 100 GB SSD |
| Red | 100 Mbps | 1 Gbps simétrico |

## Puertos de LiveKit Server

| Puerto | Protocolo | Uso | Notas |
|--------|-----------|-----|-------|
| 7880 | TCP | API y WebSocket (señalización) | Requerido |
| 7881 | TCP | WebRTC TCP fallback | Requerido |
| 50000-60000 | UDP | Tráfico WebRTC media (RTP) | Requerido |
| 3478 | UDP | TURN/UDP (opcional) | Cuando se habilite TURN |
| 5349 | TCP | TURN/TLS (opcional) | Cuando se configure TURN TLS |

**No abrir estos puertos automáticamente.** Configurar el firewall del equipo y del router según las necesidades reales.

## Consideraciones de red

- **IP pública:** El equipo necesita una IP pública estática o un servicio de DNS dinámico.
- **Dominio:** Se recomienda un dominio propio con registros A apuntando a la IP pública.
- **DNS:** Configurar registros A para `livekit.sirenisradio.example.com` (ejemplo).
- **Certificados TLS:** Usar Let's Encrypt o certificados propios para WSS (WebSocket Secure).
- **NAT:** Configurar NAT 1:1 o reenvío de puertos en el router del hotel.
- **TURN:** Para redes móviles externas (4G/5G), se recomienda configurar un servidor TURN (ej. coturn) ya que el WebRTC UDP puede estar bloqueado por operadores móviles.

## Instalación en Linux

1. Descargar el binario oficial de Linux desde https://github.com/livekit/livekit/releases
2. Verificar checksum SHA-256 antes de ejecutar
3. Crear usuario dedicado para LiveKit (no root)
4. Configurar archivo de configuración YAML con credenciales seguras
5. Configurar systemd para inicio automático
6. Configurar firewall (ufw/iptables) permitiendo solo los puertos necesarios

## Seguridad de credenciales

- `LIVEKIT_API_KEY` y `LIVEKIT_API_SECRET` deben ser valores fuertes y únicos.
- Nunca almacenar en el repositorio Git.
- Almacenar en variables de entorno del servidor o en un gestor de secretos.
- Rotar periódicamente.

## Laravel en Hostinger

La API de Laravel sigue en Hostinger compartido. Las variables de entorno en Hostinger deben apuntar a la IP pública del servidor LiveKit:

```env
LIVEKIT_URL=wss://livekit.sirenisradio.example.com
LIVEKIT_API_KEY=<clave_fuerte>
LIVEKIT_API_SECRET=<secreto_fuerte>
```

## Monitoreo

- Verificar que `livekit-server` esté ejecutándose (systemd).
- Revisar logs periódicamente.
- Monitorear uso de CPU y RAM (WebRTC es intensivo en CPU).
- Configurar rotación de logs.

## Copias de seguridad

- Copiar el archivo de configuración de LiveKit Server.
- No hay base de datos en LiveKit Server (es stateless para el signaling).

## Limitaciones conocidas

- No se puede validar audio bidireccional sin dos dispositivos reales en la misma red.
- E2EE no está validado para producción hasta probar distribución y rotación de claves.
- No se ha probado en redes móviles externas (requiere TURN configurado).
