# Data model

> Estado: draft · Última actualización: 2026-12-05

## Conventions

- Schema-first en `src/db/schema/`, una tabla por archivo y re-export en `index.ts`.
- IDs de texto UUID; timestamps con zona horaria.
- `owner_id` referencia `users.id` y todas las FK declaran `ON DELETE`.
- Índices para FK y columnas usadas en `WHERE` u `ORDER BY`.
- Soft delete mediante `deleted_at`; hard delete solo con confirmación explícita.
- Migraciones generadas e inmutables bajo `drizzle/`.

## Tables

Documenta aquí cada tabla, columna, FK, índice y restricción implementada.

## Relationships

Añade un diagrama o una tabla de relaciones cuando exista el primer modelo real.
