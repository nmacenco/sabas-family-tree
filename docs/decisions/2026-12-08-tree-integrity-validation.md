# Validaciones de integridad del árbol en la capa de aplicación

- **Date:** 2026-12-08
- **Status:** accepted

## Context

El árbol tiene reglas que el esquema relacional no expresa fácilmente: una persona no puede ser
ascendiente de sí misma, no puede tener el mismo padre dos veces y no puede tener más de dos
padres biológicos. Hay que decidir dónde se validan y cómo se evita que dos escrituras
concurrentes rompan estas reglas.

## Decision

1. **Validación en la capa de aplicación** (esquemas Zod en el borde, funciones puras en
   `src/lib/`) antes de escribir en `parent_child` o `partnerships`:
   - Rechazar un vínculo que cree un ciclo de ascendencia (`child_id` es ancestro de
     `parent_id`).
   - Rechazar un par `(child_id, parent_id)` duplicado entre filas activas.
   - Rechazar más de dos filas `kind = biological` activas para el mismo hijo.
   - Rechazar `person_a_id = person_b_id` en `partnerships`.
   - **Concurrencia:** estas comprobaciones y la inserción se hacen dentro de `db.transaction`,
     tras bloquear la fila del hijo (`SELECT … FOR UPDATE`). Así dos escrituras simultáneas
     sobre el mismo hijo se serializan. Las comprobaciones de ciclo también bloquean el padre
     propuesto, porque el ciclo depende de ambos extremos.
     *Ampliado el 2026-12-20:* esto no evita ciclos entre pares distintos; se añade un bloqueo único
     ([tree-write-lock-and-birth-order](2026-12-20-tree-write-lock-and-birth-order.md)).
2. **Restricciones en la base** como última defensa:
   - `UNIQUE (child_id, parent_id) WHERE deleted_at IS NULL`: índice único parcial, para que
     un vínculo borrado lógicamente no impida volver a crear el mismo par.
   - `CHECK (child_id <> parent_id)` en `parent_child`.
   - `CHECK (person_a_id <> person_b_id)` en `partnerships`.
3. **Sin trigger de base para ciclos en v1.** Se revisa si aparecen escrituras fuera de la
   aplicación.

## Alternatives considered

- **Trigger de base de datos para todas las reglas:** descartado para v1. Es difícil de probar
  con el mock de Drizzle que define `AGENTS.md`, y las reglas quedan fuera del código revisado.
- **Solo validar en la UI:** descartado. Cualquier ruta de API puede saltársela.
- **Validar sin transacción ni bloqueo:** descartado. Dos peticiones concurrentes pasan la
  comprobación a la vez y dejan tres padres biológicos o un ciclo.
- **Sin validación de máximo de padres biológicos:** descartado. Permite registros biológicamente
  imposibles, aunque no se pueda garantizar con certeza desde la aplicación.

## Consequences

- La lógica de ciclos es una función pura, con tests de ramas (ciclo directo, indirecto y
  caso válido).
- El mock de Drizzle de `AGENTS.md` no ejercita el bloqueo real. La concurrencia se verifica
  con un test de integración contra Postgres, o se documenta como riesgo residual si no se
  implementa.
- Las restricciones de la base son la última defensa frente a duplicados y autorreferencias.
- Un trigger de ciclos puede agregarse después como ADR nuevo si la aplicación deja de ser la
  única vía de escritura.
