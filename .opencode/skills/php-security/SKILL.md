---
name: php-security
description: PHP and Laravel security guidance based on OWASP and secure coding practices.
---

# PHP Security

## Scope
Secure PHP/Laravel development.

## Guidelines
- Validate and sanitize input; use parameterized queries/Eloquent bindings.
- Apply authZ checks server-side (policies/gates), not only UI.
- Protect against XSS, CSRF (where applicable), SQLi, mass assignment, SSRF, file upload abuse.
- Use secure password hashing, secrets management, and least privilege.
- Follow OWASP ASVS/Top 10 and official Laravel security guidance.
- Never expose stack traces/secrets in production responses.
