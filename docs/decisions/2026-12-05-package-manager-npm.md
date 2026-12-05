# Usar npm como gestor de paquetes canónico

- **Date:** 2026-12-05
- **Status:** superseded by [package-manager-pnpm](2026-12-05-package-manager-pnpm.md)

## Context

El blueprint usa `bun` como referencia, pero permite cualquier gestor siempre que sea
uno solo. En el entorno de desarrollo actual está instalado Node.js 24 con `npm`; `bun`
no está instalado.

## Decision

Usamos `npm` como único gestor. Se commitea solo `package-lock.json` y los scripts se
invocan con `npm run <script>`.

## Alternatives considered

- **bun:** canónico del blueprint y más rápido, pero requiere instalación adicional.
- **pnpm / yarn:** sin ventaja relevante para este proyecto.

## Consequences

- TypeScript fuera de Next (p. ej. `scripts/db-migrate.ts`) se ejecuta con `tsx`
  (dev dependency): `"db:migrate": "tsx scripts/db-migrate.ts"`.
- Al seguir `docs/blueprint/01-project-setup.md`, traducir `bun add` → `npm i`,
  `bun add -d` → `npm i -D`, `bunx` → `npx`.
- Cambiar de gestor más adelante requiere un ADR nuevo que reemplace a este.
