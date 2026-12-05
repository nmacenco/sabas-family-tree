# Security and permissions

> Estado: draft · Última actualización: 2026-12-05

## Authentication boundary

Documenta `getSession()`, `Session` y el uso de `withAuth(handler)` en mutaciones y
route handlers protegidos.

## Authorization

Describe roles, ownership, reglas de acceso y respuestas 401/403.

## Data exposure

- No enviar secretos ni tokens al cliente.
- No usar secretos en variables `NEXT_PUBLIC_*`.
- Validar input con Zod en route handlers y server actions.
- No filtrar stack traces al cliente.

## Threats and mitigations

Registra los riesgos relevantes y enlaza ADRs cuando exista un trade-off real.
