---
name: livekit-ptt
description: LiveKit Cloud/WebRTC PTT specialist: half-duplex channels, turns, permissions, E2EE, key distribution; no custom crypto.
---

# LiveKit PTT

## Scope
Push-to-Talk over LiveKit Cloud/WebRTC.

## Guidelines
- Model PTT as half-duplex: clear floor/turn control, single active speaker per channel rule as required.
- Enforce channel permissions server-side; clients request/receive turns through authorized API/signaling.
- Use LiveKit E2EE capabilities; **never implement custom cryptography**.
- Plan key distribution/rotation through trusted backend flows; no secrets in client code.
- Handle reconnects, network loss, mute/unmute, and audio focus gracefully.
- Account for shared hosting constraints: no self-hosted LiveKit, no permanent Node server.
