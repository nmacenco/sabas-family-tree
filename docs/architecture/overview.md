# Architecture overview

> Estado: draft · Última actualización: 2026-12-05

## Purpose

`arbol-genealogico-sabas` es una aplicación web para **registrar, visualizar y mantener el
árbol genealógico de una familia**: las personas que la componen, los vínculos de
parentesco entre ellas y la información histórica asociada.

Fase actual: **bases del proyecto**. Existen el contrato operativo (`AGENTS.md`), el
sistema de documentación y las convenciones; todavía no hay scaffold ni código de
aplicación. El alcance funcional (entidades, flujos, permisos) se definirá en
`docs/plans/` y `docs/features/` antes de implementar.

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

## Open questions (dominio)

Preguntas a resolver antes del primer modelo de datos (no son decisiones tomadas):

- ¿Cómo se modelan los vínculos (padre/madre/hijo, parejas, adopciones, segundas uniones)?
- ¿Qué datos por persona (fechas y lugares de nacimiento/defunción, fotos, notas)?
- ¿Fechas incompletas o aproximadas (solo año, "circa")?
- ¿Quién puede ver y editar el árbol (privado, familia invitada, público)?
- ¿Tratamiento de datos personales de personas vivas (privacidad)?
