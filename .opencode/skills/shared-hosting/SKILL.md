---
name: shared-hosting
description: Laravel deployment on shared hosting (Hostinger) without VPS, Redis, permanent Node, or self-hosted LiveKit.
---

# Shared Hosting

## Scope
Deploy Laravel backend on shared hosting.

## Constraints
- No VPS, no Redis, no permanent Node.js process, no self-hosted LiveKit.

## Guidelines
- Use shared-hosting compatible drivers: file/database/cache/session/queue as appropriate.
- Optimize for limited cron, memory, and process control; document cron setup.
- Build assets locally/CI; deploy compiled artifacts only.
- Secure `.env`, storage permissions, public/index.php layout, and HTTPS.
- Plan LiveKit Cloud integration via API tokens from backend; no persistent workers required.
