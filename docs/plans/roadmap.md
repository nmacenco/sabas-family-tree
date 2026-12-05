# Roadmap

> Estado: draft · Última actualización: 2026-12-05

## Milestone 0 — Bases del proyecto ✅

- [x] Contrato operativo (`AGENTS.md`) y puntero `CLAUDE.md`.
- [x] Árbol `docs/` con plantillas, índice y ADRs iniciales.
- [x] `.gitignore` y `.env.example` sin credenciales.
- [x] Repositorio git inicializado (rama `main`).

## Milestone 1 — Scaffold del stack

Seguir `docs/blueprint/01-project-setup.md` con `pnpm`:

- [ ] Activar pnpm: `corepack enable pnpm` y fijar `packageManager` en `package.json`.
- [ ] `create-next-app` con `--use-pnpm`: TypeScript, ESLint, Tailwind, `src/`, App Router, alias `@/`.
- [ ] Dependencias core + `tsx` y `vite-tsconfig-paths`; aprobar builds con `pnpm approve-builds`.
- [ ] Proyecto Supabase + `.env.local`.
- [ ] Drizzle config, `src/db/client.ts`, tabla `users`.
- [ ] next-intl (`es` por defecto), Zod, `api-helpers`, `patch`, `db-error`, stub `auth`.
- [ ] Vitest con thresholds del security-edge; scripts de `package.json`.
- [ ] Done gates en verde (`lint`, `typecheck`, `test`).

## Milestone 2 — Definición del dominio

- [ ] Responder las preguntas abiertas de `docs/architecture/overview.md`.
- [ ] Definir entidades (persona, vínculo, …) en `docs/architecture/data-model.md`.
- [ ] Primera feature con su `docs/features/<feature>.md` antes del código.
