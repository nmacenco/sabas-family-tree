# Bloqueo único para las escrituras del árbol y orden de nacimiento

- **Date:** 2026-12-20
- **Status:** accepted

## Context

[tree-integrity-validation](2026-12-08-tree-integrity-validation.md) decide bloquear las filas del
hijo y del padre propuesto antes de comprobar ciclos. No basta: con A padre de B y C padre de D,
dos peticiones simultáneas añaden «D padre de A» y «B padre de C». Bloquean filas distintas,
ninguna ve el vínculo de la otra y el resultado es el ciclo A→B→C→D→A.

Tampoco había decisión sobre fechas incoherentes, como un padre biológico nacido después que su hijo.

## Decision

1. **Un único bloqueo por transacción para las escrituras del árbol:** `lockTreeWrites(tx)`
   (`src/lib/tree-lock.ts`) toma `pg_advisory_xact_lock` con una clave fija. Se libera al terminar
   la transacción, así que es compatible con el transaction pooler.
2. **Orden:** primero el bloqueo del árbol y después las filas de las personas (`FOR UPDATE`). El
   bloqueo de filas sigue haciendo falta frente al borrado de personas, que no toma el del árbol.
3. **Orden de nacimiento:** un padre `biological` debe haber nacido en un año anterior al del hijo.
   Se comparan solo los años, y solo si ambas fechas se conocen; `approx` también cuenta. Se
   comprueba al crear el vínculo y al cambiar la fecha de nacimiento de una persona, que por eso
   también toma el bloqueo del árbol.

## Alternatives considered

- **Bloquear todos los ancestros (`FOR UPDATE`):** descartado. Más complejo, con riesgo de
  interbloqueos, y los ancestros pueden cambiar entre la lectura y el bloqueo.
- **Aislamiento `SERIALIZABLE`:** descartado. Obliga a reintentar transacciones fallidas.
- **Avisar sin bloquear, o no validar las fechas:** descartado por el usuario; se prefiere rechazar.

## Consequences

- Las altas de vínculos se hacen de una en una en toda la app. Irrelevante con pocos editores.
- Toda escritura futura que pueda romper una regla del árbol debe llamar a `lockTreeWrites` antes
  de bloquear filas.
- Una fecha aproximada imprecisa puede impedir un vínculo correcto: hay que corregirla antes.
- El mock de Drizzle no ejercita los bloqueos; la concurrencia real es un riesgo residual.
