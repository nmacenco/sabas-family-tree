# Roadmap

> Estado: draft · Última actualización: 2026-12-24

## Milestone 0 — Bases del proyecto ✅

- [x] Contrato operativo (`AGENTS.md`) y puntero `CLAUDE.md`.
- [x] Árbol `docs/` con plantillas, índice y ADRs iniciales.
- [x] `.gitignore` y `.env.example` sin credenciales.
- [x] Repositorio git inicializado (rama `main`).

## Milestone 1 — Scaffold del stack ✅

Seguir `docs/blueprint/01-project-setup.md` con `pnpm`:

- [x] pnpm 12.26.0 instalado (instalador standalone, `PNPM_HOME=~/.local/share/pnpm`).
- [x] Fijar `"packageManager": "pnpm@12.26.0"` en `package.json` tras el scaffold.
- [x] `create-next-app` con `--use-pnpm`: TypeScript, ESLint, Tailwind, `src/`, App Router, alias `@/`.
- [x] Dependencias core + `tsx` y `vite-tsconfig-paths`; aprobar builds (`@parcel/watcher`, `@swc/core`, `esbuild`).
- [x] Proyecto Supabase + `.env` (2026-12-09; `SUPABASE_DB_URL` en session pooler 5432).
- [x] Drizzle config, `src/db/client.ts`, tabla `users` (migraciones aplicadas el 2026-12-09).
- [x] next-intl (`es` por defecto), Zod, `api-helpers`, `patch`, `db-error`, stub `auth`.
- [x] Vitest con thresholds del security-edge; scripts de `package.json`.
- [x] Done gates en verde (`lint`, `typecheck`, `test`, `build`); `db:migrate` aplicado contra Supabase (3 migraciones).

## Milestone 2 — Definición del dominio ✅

- [x] Responder las preguntas abiertas de `docs/architecture/overview.md` (resueltas por los ADR
  del 2026-12-08).
- [x] Definir entidades (persona, vínculo, pareja) en `docs/architecture/data-model.md`.
- [x] Primera feature con su `docs/features/<feature>.md` antes del código:
  [persons](../features/persons.md) (shipped el 2026-12-09).

## Milestone 3 — Núcleo del árbol (v1)

Orden por dependencias. Cada feature nace con su `docs/features/<feature>.md` y su plan en
`docs/plans/` antes del código.

- [x] **Personas:** alta, listado con búsqueda por nombre, ficha básica, edición y borrado
  lógico. Doc: [persons](../features/persons.md) · plan: [persons](persons.md). Pendiente la
  revisión manual de la UI en navegador.
- [x] **Vínculos padre/madre-hijo** (`parent_child`): alta y baja con las validaciones del ADR
  [tree-integrity-validation](../decisions/2026-12-08-tree-integrity-validation.md) (sin
  ciclos, máximo dos padres `biological`, sin duplicados), en transacción con bloqueo de fila.
  Doc: [parent-child](../features/parent-child.md) · plan: [parent-child](parent-child.md)
  (shipped el 2026-12-24). Pendiente la revisión manual de la UI en navegador.
- [x] **Parejas** (`partnerships`): uniones con fechas parciales, varias por persona, cónyuges
  externos (`in_tree = false`); alta, edición y baja. Doc:
  [partnerships](../features/partnerships.md) · plan: [partnerships](partnerships.md)
  (shipped el 2026-12-24). Pendiente la revisión manual de la UI en navegador.
- [x] **Ficha de persona con familia:** padres, hermanos (derivados), parejas e hijos, con
  navegación entre fichas. Doc: [siblings](../features/siblings.md) · plan: [siblings](siblings.md)
  (shipped el 2026-12-24; se mantienen las secciones separadas por decisión del usuario).
  Pendiente la revisión manual de la UI en navegador.
- [ ] **Auth real y gestión de usuarios:** reemplazar el stub de `getSession()` sin cambiar su
  firma; roles `member`/`admin`; ADR y `security-permissions.md`. **Requisito antes de cargar
  datos reales o publicar la app** (personas vivas, ver ADR de privacidad).
- [x] **Visualización del árbol:** ancestros y descendientes alrededor de una persona. Lienzo con
  React Flow, dos generaciones de ancestros y expansión de descendientes con clic: ADR
  [tree-visualization](../decisions/2026-12-24-tree-visualization.md) · doc
  [tree](../features/tree.md) · plan [tree](tree.md) (shipped el 2026-12-24). Pendiente la
  revisión manual en navegador.

## Milestone 4 — Utilidades sobre el modelo existente

Pueden intercalarse con el Milestone 3 cuando haya hueco; no necesitan cambios de esquema.

- [ ] **Búsqueda y filtros avanzados:** vivos/fallecidos, en el árbol/externos, pendientes de
  revisión.
- [ ] **Cola de revisión:** personas con `review_status = needs_review` y sus notas.
- [ ] **Papelera:** ver y restaurar personas y vínculos con borrado lógico.

## Milestone 5 — Futuro (cada una requiere su ADR antes de empezar)

- [ ] Cálculo de parentesco entre dos personas («¿qué es X de Y?»).
- [ ] Fotos y documentos (Supabase Storage; decisión de privacidad).
- [ ] Exportación (GEDCOM, PDF o imagen del árbol).
- [ ] Historial de cambios (auditoría; fuera de v1 según
  [record-lifecycle](../decisions/2026-12-08-record-lifecycle.md)).

Fuera de alcance por decisión: importar la hoja de cálculo de ejemplo (ver
[primary-keys-and-source-of-truth](../decisions/2026-12-08-primary-keys-and-source-of-truth.md)).
