# Usar pnpm como gestor de paquetes canónico

- **Date:** 2026-12-05
- **Status:** accepted (reemplaza a [package-manager-npm](2026-12-05-package-manager-npm.md))

## Context

El blueprint exige un único gestor de paquetes. Se había elegido `npm` por estar ya
instalado, pero antes del scaffold se reevaluó la elección.

## Decision

Usamos `pnpm` como único gestor. Se commitea solo `pnpm-lock.yaml`, la versión se fija en
el campo `packageManager` de `package.json` (vía Corepack) y los scripts se invocan con
`pnpm run <script>` (o el atajo `pnpm <script>`).

## Alternatives considered

- **npm:** ya instalado, pero más lento y permisivo con dependencias no declaradas
  (phantom dependencies).
- **bun:** canónico del blueprint, pero requiere instalar otro runtime y no aporta lo
  suficiente frente a pnpm para este proyecto.

## Consequences

- `node_modules` estricto: un import no declarado en `package.json` falla en local en vez
  de en otro entorno.
- Instalaciones más rápidas y store compartido entre proyectos.
- Activación: `corepack enable pnpm`. Vercel detecta pnpm por el lockfile.
- pnpm 10 bloquea por defecto los scripts de instalación de dependencias (`esbuild`,
  `sharp`, …): aprobarlos una vez con `pnpm approve-builds` y commitear el resultado.
- TypeScript fuera de Next (p. ej. `scripts/db-migrate.ts`) se ejecuta con `tsx`
  (dev dependency): `"db:migrate": "tsx scripts/db-migrate.ts"`.
- Al seguir `docs/blueprint/01-project-setup.md`, traducir `bun add` → `pnpm add`,
  `bun add -d` → `pnpm add -D`, `bunx` → `pnpm dlx`.

## Notes

- **2026-12-05 — instalación real:** se usa el instalador standalone de pnpm (ya presente
  en el entorno, `PNPM_HOME=~/.local/share/pnpm`, actualizado con `pnpm self-update` a
  12.26.0), no Corepack: Corepack 0.34 (Node 24.11) no resuelve el layout de pnpm 12. La
  versión del proyecto se fija igualmente en `packageManager` de `package.json`.
