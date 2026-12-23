# Data model

> Estado: draft · Última actualización: 2026-12-09 (índice de listado de `persons` aplicado)

## Conventions

- Schema-first en `src/db/schema/`, una tabla por archivo y re-export en `index.ts`.
- IDs de texto UUID, generados por la base con `gen_random_uuid()::text` por defecto
  ([primary-keys-and-source-of-truth](../decisions/2026-12-08-primary-keys-and-source-of-truth.md)).
- Timestamps `timestamptz`.
- `owner_id` referencia `users.id` (autoría del registro, no permiso) y todas las FK declaran `ON DELETE`.
- Índices para FK y columnas usadas en `WHERE` u `ORDER BY`.
- Soft delete mediante `deleted_at`; hard delete solo con confirmación explícita. Las restricciones de unicidad que deben ignorar filas borradas usan índices parciales `WHERE deleted_at IS NULL`.
- Migraciones generadas e inmutables bajo `drizzle/`. Los `CHECK` y triggers se escriben como SQL custom (`drizzle-kit generate --custom`).

## Tables

Documenta aquí cada tabla, columna, FK, índice y restricción implementada.

### `users`

Archivo: `src/db/schema/users.ts`. Migración inicial en `drizzle/`, aplicada en Supabase el 2026-12-09.

| Columna | Tipo | Restricciones |
|---|---|---|
| `id` | `text` | PK (UUID como texto, default `gen_random_uuid()::text`). |
| `email` | `text` | `NOT NULL`, `UNIQUE`. |
| `role` | `text` enum `admin`, `member` | `NOT NULL`, default `member`. |
| `created_at` | `timestamptz` | `NOT NULL`, default `now()`. |
| `updated_at` | `timestamptz` | `NOT NULL`, default `now()`. |

Sin FK salientes ni índices adicionales. Es el destino de los `owner_id` (autoría).
No tiene `deleted_at` porque el esquema todavía no define borrado lógico para usuarios.
Un usuario con registros no se puede borrar (`ON DELETE RESTRICT` en `owner_id`).

### `persons` (implementada; migración aplicada el 2026-12-09)

Archivo: `src/db/schema/persons.ts`. Migración `drizzle/*_busy_pepper_potts.sql`. Decisiones: [person-name-and-attributes](../decisions/2026-12-08-person-name-and-attributes.md),
[partial-dates](../decisions/2026-12-08-partial-dates.md), [access-and-living-persons-privacy](../decisions/2026-12-08-access-and-living-persons-privacy.md),
[kinship-and-partnership-model](../decisions/2026-12-08-kinship-and-partnership-model.md).

| Columna | Tipo | Restricciones |
|---|---|---|
| `id` | `text` | PK (UUID como texto, default `gen_random_uuid()::text`). |
| `given_name` | `text` | Nullable. |
| `family_name` | `text` | Nullable. |
| `name_status` | `text` enum `known`, `unknown`, `doubtful` | `NOT NULL`, default `known`. `CHECK`: si es `known`, `given_name` o `family_name` no es nulo. |
| `sex` | `text` enum `female`, `male`, `unknown` | Nullable. Dato personal. |
| `is_living` | `boolean` | Nullable. Solo `false` explícito permite exponer fechas y lugares fuera de sesión autenticada; `true` y nulo se tratan como vivos. |
| `in_tree` | `boolean` | `NOT NULL`, default `true`. `false` para cónyuges externos sin rama propia. |
| `birth_date` | `date` | Nullable. Según precisión: `exact` = fecha exacta; `year` y `approx` = 1 de enero del año (en `approx`, la incertidumbre va en la nota). |
| `birth_date_precision` | `text` enum `exact`, `year`, `approx`, `unknown` | `NOT NULL`, default `unknown`. `CHECK`: `unknown` ⇔ `birth_date IS NULL`; el resto exige `birth_date`. |
| `birth_date_note` | `text` | Nullable. Por ejemplo "hacia 1920". |
| `birth_place` | `text` | Nullable. Texto libre. |
| `death_date` | `date` | Nullable. Mismas reglas que `birth_date`. |
| `death_date_precision` | `text` enum `exact`, `year`, `approx`, `unknown` | `NOT NULL`, default `unknown`. Mismo `CHECK` que `birth_date_precision`. |
| `death_date_note` | `text` | Nullable. |
| `death_place` | `text` | Nullable. Texto libre. |
| `review_status` | `text` enum `ok`, `needs_review` | `NOT NULL`, default `ok`. |
| `notes` | `text` | Nullable. |
| `owner_id` | `text` | `NOT NULL`, FK → `users.id`, `ON DELETE RESTRICT`. Indexado. Autoría del registro, no define permisos. |
| `created_at` | `timestamptz` | `NOT NULL`, default `now()`. |
| `updated_at` | `timestamptz` | `NOT NULL`, default `now()`, trigger de UPDATE (SQL custom). |
| `deleted_at` | `timestamptz` | Nullable. Borrado lógico. |

Índices: `persons_owner_id_idx` (`owner_id`) y `persons_family_given_name_idx` sobre
`(family_name, given_name) WHERE deleted_at IS NULL`, para el orden del listado (migración
`drizzle/1796850642_special_talisman.sql`, aplicada el 2026-12-09).

Los valores de los enums (`name_status`, `sex`, `review_status`, precisiones de fecha) viven en
`src/db/schema/enums.ts`, sin dependencias, para que `src/lib` y la UI los reutilicen.

Reglas: `display_name` se calcula, no se almacena. La generación no se almacena (ver
[record-lifecycle](../decisions/2026-12-08-record-lifecycle.md)).

### `parent_child` (implementada; migración aplicada el 2026-12-09)

Archivo: `src/db/schema/parent-child.ts`. Migración `drizzle/*_busy_pepper_potts.sql`. Decisiones: [kinship-and-partnership-model](../decisions/2026-12-08-kinship-and-partnership-model.md),
[tree-integrity-validation](../decisions/2026-12-08-tree-integrity-validation.md).

| Columna | Tipo | Restricciones |
|---|---|---|
| `id` | `text` | PK (UUID como texto, default `gen_random_uuid()::text`). |
| `child_id` | `text` | `NOT NULL`, FK → `persons.id`, `ON DELETE RESTRICT`. Indexado. |
| `parent_id` | `text` | `NOT NULL`, FK → `persons.id`, `ON DELETE RESTRICT`. Indexado. |
| `kind` | `text` enum `biological`, `adoptive`, `step`, `unknown` | `NOT NULL`. |
| `owner_id` | `text` | `NOT NULL`, FK → `users.id`, `ON DELETE RESTRICT`. Indexado. |
| `created_at` | `timestamptz` | `NOT NULL`, default `now()`. |
| `updated_at` | `timestamptz` | `NOT NULL`, default `now()`, trigger de UPDATE (SQL custom). |
| `deleted_at` | `timestamptz` | Nullable. |

Restricciones:
- Índice único parcial `UNIQUE (child_id, parent_id) WHERE deleted_at IS NULL`.
- `CHECK (child_id <> parent_id)`.

Máximo de dos padres `biological` y ausencia de ciclos se validan en la aplicación, dentro de
`db.transaction`, con el bloqueo único del árbol y las filas de ambas personas bloqueadas. Igual el
orden de nacimiento de los padres `biological`
([ADR](../decisions/2026-12-20-tree-write-lock-and-birth-order.md)).

### `partnerships` (implementada; migraciones aplicadas el 2026-12-09 y el 2026-12-24)

Archivo: `src/db/schema/partnerships.ts`. Migraciones `drizzle/*_busy_pepper_potts.sql` y
`drizzle/1798067979_bizarre_energizer.sql` (`has_ended`, orden canónico, fin solo si terminó y par
activo único). Feature: [partnerships](../features/partnerships.md). Decisiones:
[kinship-and-partnership-model](../decisions/2026-12-08-kinship-and-partnership-model.md),
[partial-dates](../decisions/2026-12-08-partial-dates.md),
[partnership-pair-and-end](../decisions/2026-12-24-partnership-pair-and-end.md).

| Columna | Tipo | Restricciones |
|---|---|---|
| `id` | `text` | PK (UUID como texto, default `gen_random_uuid()::text`). |
| `person_a_id` | `text` | `NOT NULL`, FK → `persons.id`, `ON DELETE RESTRICT`. Indexado. |
| `person_b_id` | `text` | `NOT NULL`, FK → `persons.id`, `ON DELETE RESTRICT`. Indexado. |
| `start_date` | `date` | Nullable. Mismas reglas de precisión que `persons.birth_date`. |
| `start_date_precision` | `text` enum `exact`, `year`, `approx`, `unknown` | `NOT NULL`, default `unknown`. Mismo `CHECK` que `birth_date_precision`. |
| `start_date_note` | `text` | Nullable. |
| `has_ended` | `boolean` | `NOT NULL`, default `false`. `false` = «no consta que terminara», no «siguen juntos». |
| `end_date` | `date` | Nullable. Mismas reglas de precisión que `start_date`. |
| `end_date_precision` | `text` enum `exact`, `year`, `approx`, `unknown` | `NOT NULL`, default `unknown`. Mismo `CHECK`. |
| `end_date_note` | `text` | Nullable. |
| `owner_id` | `text` | `NOT NULL`, FK → `users.id`, `ON DELETE RESTRICT`. Indexado. |
| `created_at` | `timestamptz` | `NOT NULL`, default `now()`. |
| `updated_at` | `timestamptz` | `NOT NULL`, default `now()`, trigger de UPDATE (SQL custom). |
| `deleted_at` | `timestamptz` | Nullable. |

Restricciones:
- `CHECK (person_a_id <> person_b_id)`.
- `partnerships_canonical_order`: `CHECK (person_a_id COLLATE "C" < person_b_id COLLATE "C")`. Se
  guarda primero el id menor; `COLLATE "C"` compara por código, igual que JavaScript.
- `partnerships_end_requires_ended`: `CHECK (has_ended OR (end_date IS NULL AND end_date_note IS NULL))`.
  Con el `CHECK` de precisión, sin final la precisión de fin queda en `unknown`.
- `partnerships_active_pair_unique`: índice único parcial `(person_a_id, person_b_id) WHERE deleted_at IS NULL`.
  Una sola unión activa por pareja; su prefijo cubre también las búsquedas por `person_a_id`.

Las fechas de la unión no pueden quedar fuera de la vida de los miembros; se valida en la aplicación,
con el bloqueo único del árbol y las filas de ambas personas bloqueadas, al crear la unión y al
cambiar las fechas vitales de una persona.

Una persona con dos cónyuges tiene dos filas. Un cónyuge externo al árbol es una fila de
`persons` con `in_tree = false`; no hay campo de nombre de cónyuge en esta tabla.

## Relationships

- `parent_child.child_id` → `persons.id` y `parent_child.parent_id` → `persons.id`: una persona
  puede tener varias filas como hijo y como padre.
- `partnerships.person_a_id` / `person_b_id` → `persons.id`, ambos obligatorios.
- Todas las tablas con `owner_id` → `users.id` (autoría).

Consultas de ascendientes y descendientes: recursivas sobre `parent_child`, excluyendo filas
con `deleted_at` no nulo.

## Borrado lógico de personas

Resuelto el 2026-12-09 ([persons](../features/persons.md), decisión 1): borrar una persona con
filas activas en `parent_child` (como padre o hijo) o `partnerships` (como A o B) se **bloquea**
con `409 HAS_RELATIONSHIPS`; no hay cascada lógica. La comprobación y el `deleted_at = now()`
van en una transacción con la fila de la persona bloqueada (`FOR UPDATE`).

## Pendientes

- **Test de concurrencia:** los bloqueos (`SELECT … FOR UPDATE` y `lockTreeWrites`), los `CHECK` y los
  índices únicos no los ejercita el mock de Drizzle; requiere test de integración contra Postgres o
  aceptar el riesgo residual.
