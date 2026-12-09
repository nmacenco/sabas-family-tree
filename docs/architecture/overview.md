# Architecture overview

> Estado: draft · Última actualización: 2026-12-09

## Purpose

`arbol-genealogico-sabas` es una aplicación web para **registrar, visualizar y mantener el
árbol genealógico de una familia**: las personas que la componen, los vínculos de
parentesco entre ellas y la información histórica asociada.

Fase actual: **bases del proyecto**. Existen el contrato operativo (`AGENTS.md`), la
documentación, el scaffold Next.js y el esquema aplicado en Supabase (`users`, `persons`,
`parent_child`, `partnerships`). Todavía no hay features de producto; cada una se define en
`docs/features/` y `docs/plans/` antes de implementar.

## Stack

- Next.js App Router
- React y TypeScript strict
- Tailwind CSS
- Supabase Postgres mediante postgres.js
- Drizzle ORM
- Zod en los bordes
- next-intl (locale por defecto `es`)
- Vitest con entorno Node
- Gestor de paquetes: `pnpm` (ver [ADR](../decisions/2026-12-05-package-manager-pnpm.md))

## Modules and boundaries

Pendiente hasta el scaffold. Flujo previsto de una request:
UI → Server Component/Route Handler → core → Drizzle → Postgres.

## Runtime flow

Pendiente hasta el scaffold. Se documentará con enlaces a los archivos materiales.

## Domain questions (resueltas)

Las preguntas abiertas del dominio quedaron resueltas por los ADR del 2026-12-08:

- Vínculos (padre/madre/hijo, parejas, adopciones, segundas uniones):
  [kinship-and-partnership-model](../decisions/2026-12-08-kinship-and-partnership-model.md).
- Datos por persona: [person-name-and-attributes](../decisions/2026-12-08-person-name-and-attributes.md).
  Fotos quedan fuera de v1 (ver roadmap).
- Fechas incompletas o aproximadas: [partial-dates](../decisions/2026-12-08-partial-dates.md).
- Quién ve y edita, y privacidad de personas vivas:
  [access-and-living-persons-privacy](../decisions/2026-12-08-access-and-living-persons-privacy.md).

Las features previstas y su orden están en [roadmap](../plans/roadmap.md).
