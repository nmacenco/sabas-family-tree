# Par canónico, unión activa única, final y fechas coherentes de las parejas

- **Date:** 2026-12-24
- **Status:** accepted

## Context

[kinship-and-partnership-model](2026-12-08-kinship-and-partnership-model.md) crea `partnerships`
con `person_a_id` y `person_b_id`, pero deja abiertas cuatro preguntas que la feature de parejas
necesita resolver:

- En qué orden se guardan los dos miembros. Sin un orden fijo, A-B y B-A son dos filas distintas y
  ningún índice impide la pareja duplicada.
- Si la misma pareja puede tener varias uniones activas.
- Cómo distinguir «se separaron en fecha desconocida» de «no consta que terminara». Con solo
  `end_date_precision = 'unknown'` ambos casos se guardan igual.
- Qué hacer con fechas incoherentes: fin antes del inicio, o unión fuera de la vida de un miembro.

## Decision

1. **Par canónico:** se guarda primero el id menor. La aplicación ordena los ids y un `CHECK`
   (`partnerships_canonical_order`) rechaza el orden contrario. El `CHECK` compara con
   `COLLATE "C"` porque Postgres compara texto según el idioma de la base y JavaScript compara por
   código; con `"C"` ambos ordenan igual.
2. **Una sola unión activa por pareja:** índice único parcial `partnerships_active_pair_unique`
   sobre `(person_a_id, person_b_id) WHERE deleted_at IS NULL`. Una pareja que se separó y volvió a
   unirse se cuenta en las notas.
3. **Columna `has_ended`** (`boolean NOT NULL DEFAULT false`). `false` significa «no consta que
   terminara», no «siguen juntos», así que también vale para quien enviudó. Los datos de fin solo se
   admiten con `has_ended = true` (`CHECK partnerships_end_requires_ended`).
4. **Fechas coherentes, siempre rechazadas:** el fin no es anterior al inicio, y ni el inicio ni el
   fin son anteriores al nacimiento ni posteriores al fallecimiento de un miembro. Se comprueba al
   crear o editar la unión y al editar las fechas vitales de una persona. Todas las comparaciones
   usan `endsBeforeStart` (`src/lib/partial-date.ts`): fecha completa si ambas son `exact` y, si
   no, solo el año. El mismo año es válido, `approx` cuenta y una fecha desconocida nunca choca.
   Las escrituras que comprueban estas reglas toman el bloqueo del árbol
   ([tree-write-lock-and-birth-order](2026-12-20-tree-write-lock-and-birth-order.md)).

## Alternatives considered

- **Unicidad por `LEAST/GREATEST` en un índice de expresión, sin orden fijo:** descartado. Funciona,
  pero cada consulta por par tendría que repetir la expresión; el orden fijo es más simple de leer.
- **Varias uniones activas de la misma pareja:** descartado por ahora. Sin tipo de unión ni lugar, dos
  filas iguales solo confunden.
- **Deducir el final de `end_date_precision`:** descartado. No distingue «terminó en fecha
  desconocida» de «no consta».
- **Avisar sin bloquear las fechas incoherentes:** descartado por el usuario, como en el orden de
  nacimiento de los padres.

## Consequences

- La migración solo añade: una columna con default, dos `CHECK` y un índice. Las filas existentes
  deben cumplir el orden canónico; antes de migrar se comprueba que la tabla está vacía.
- `PATCH /api/v1/persons/:id` con fecha de nacimiento o fallecimiento toma el bloqueo del árbol y
  lee las uniones de la persona.
- Una fecha aproximada imprecisa puede impedir guardar una unión correcta: hay que corregirla antes.
