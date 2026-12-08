# Data model

> Estado: draft · Última actualización: 2026-12-08

## Conventions

- Schema-first en `src/db/schema/`, una tabla por archivo y re-export en `index.ts`.
- IDs de texto UUID; timestamps con zona horaria.
- `owner_id` referencia `users.id` y todas las FK declaran `ON DELETE`.
- Índices para FK y columnas usadas en `WHERE` u `ORDER BY`.
- Soft delete mediante `deleted_at`; hard delete solo con confirmación explícita.
- Migraciones generadas e inmutables bajo `drizzle/`.

## Tables

Documenta aquí cada tabla, columna, FK, índice y restricción implementada.

### `users`

Archivo: `src/db/schema/users.ts`. Migración inicial generada en `drizzle/` (pendiente de
aplicar contra Supabase).

| Columna | Tipo | Restricciones |
|---|---|---|
| `id` | `text` | PK (UUID como texto). |
| `email` | `text` | `NOT NULL`, `UNIQUE`. |
| `role` | `text` enum `admin`, `member` | `NOT NULL`, default `member`. |
| `created_at` | `timestamptz` | `NOT NULL`, default `now()`. |
| `updated_at` | `timestamptz` | `NOT NULL`, default `now()`. |

Sin FK salientes ni índices adicionales. Es el destino de los futuros `owner_id`.
No tiene `deleted_at` porque el esquema todavía no define borrado lógico para usuarios.

## Relationships

Añade un diagrama o una tabla de relaciones cuando exista el primer modelo real.
