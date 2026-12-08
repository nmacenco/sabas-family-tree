# Roadmap

> Estado: draft · Última actualización: 2026-12-08

## Milestone 0 — Bases del proyecto ✅

- [x] Contrato operativo (`AGENTS.md`) y puntero `CLAUDE.md`.
- [x] Árbol `docs/` con plantillas, índice y ADRs iniciales.
- [x] `.gitignore` y `.env.example` sin credenciales.
- [x] Repositorio git inicializado (rama `main`).

## Milestone 1 — Scaffold del stack

Seguir `docs/blueprint/01-project-setup.md` con `pnpm`:

- [x] pnpm 12.26.0 instalado (instalador standalone, `PNPM_HOME=~/.local/share/pnpm`).
- [x] Fijar `"packageManager": "pnpm@12.26.0"` en `package.json` tras el scaffold.
- [x] `create-next-app` con `--use-pnpm`: TypeScript, ESLint, Tailwind, `src/`, App Router, alias `@/`.
- [x] Dependencias core + `tsx` y `vite-tsconfig-paths`; aprobar builds (`@parcel/watcher`, `@swc/core`, `esbuild`).
- [ ] Proyecto Supabase + `.env.local` (pendiente: requiere credenciales del usuario).
- [x] Drizzle config, `src/db/client.ts`, tabla `users` (migración generada, no aplicada).
- [x] next-intl (`es` por defecto), Zod, `api-helpers`, `patch`, `db-error`, stub `auth`.
- [x] Vitest con thresholds del security-edge; scripts de `package.json`.
- [x] Done gates en verde (`lint`, `typecheck`, `test`, `build`); pendiente el `db:migrate` real.

## Milestone 2 — Definición del dominio

- [ ] Responder las preguntas abiertas de `docs/architecture/overview.md`.
- [ ] Definir entidades (persona, vínculo, …) en `docs/architecture/data-model.md`.
- [ ] Primera feature con su `docs/features/<feature>.md` antes del código.
