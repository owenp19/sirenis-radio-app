---
name: laravel-api
description: Laravel API specialist: PHP, Sanctum, Eloquent, REST, validation, resources, and official Laravel practices.
---

# Laravel API

## Scope
Laravel REST APIs with Sanctum auth, Eloquent ORM, validation, and resources.

## Guidelines
- Follow official Laravel conventions (controllers thin, form requests/validation, policies/gates, resources).
- Use Sanctum for API authentication; protect routes and scopes appropriately.
- Use Eloquent relationships/eager loading to avoid N+1; paginate large lists.
- Return consistent JSON error/success structures and proper HTTP status codes.
- Keep config/env secrets out of code and memory files.
