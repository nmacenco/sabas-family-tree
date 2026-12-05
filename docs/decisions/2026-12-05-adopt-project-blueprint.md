# Adoptar el blueprint de proyecto base

- **Date:** 2026-12-05
- **Status:** accepted

## Context

El proyecto arranca desde cero y necesita convenciones de ingeniería, documentación y
un contrato operativo para humanos y agentes IA desde el primer día.

## Decision

Adoptamos el blueprint `proyecto-base` (copiado en `docs/blueprint/`): stack Next.js +
Supabase + Drizzle + Zod + next-intl + Vitest, el árbol `docs/` con sus reglas de doc-sync
y `AGENTS.md` como contrato operativo con `CLAUDE.md` como puntero fino.

Valores de los placeholders: proyecto `arbol-genealogico-sabas`, idioma de docs
español, locale por defecto `es`, gestor `npm` (reemplazado ese mismo día por `pnpm`, ver
`2026-12-05-package-manager-pnpm.md`).

## Alternatives considered

- **Empezar sin blueprint:** descartado; obliga a improvisar convenciones y docs.

## Consequences

- Cualquier cambio sigue el protocolo de `AGENTS.md` (mensajes start/close, done gates).
- El scaffold se hará siguiendo `docs/blueprint/01-project-setup.md`, traducido a `npm`.
