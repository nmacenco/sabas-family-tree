# Nombre y atributos de persona

- **Date:** 2026-12-08
- **Status:** accepted

## Context

Los registros genealógicos llegan con datos incompletos o inciertos: nombres sin apellido,
personas sin nombre conocido, lecturas dudosas de fuentes escaneadas y, a veces, sin sexo
registrado. El modelo debe representar esas situaciones sin inventar datos ni perder el rastro
de lo que falta por verificar.

## Decision

1. **Nombre separado:** `given_name` y `family_name`, ambos `text`. `display_name` se calcula
   para mostrar y no se almacena como fuente. El apellido de casada no se modela en v1.
2. **Lugares como texto libre:** `birth_place` y `death_place` (`text`, nullable). No hay tabla
   `places` en v1.
3. **Estado del nombre:** `name_status` (enum de texto: `known`, `unknown`, `doubtful`). Una
   persona sin nombre conocido tiene `given_name` nulo y `name_status = unknown`. No se usan
   marcadores como `"....."` o `"(mujer)"` en los campos de nombre.
   Invariante: si `name_status = 'known'`, al menos uno de `given_name` o `family_name` no es
   nulo. Se impone con `CHECK` en la base.
4. **Revisión:** `review_status` (enum: `ok`, `needs_review`) y `notes` (`text`, nullable). Las
   dudas de lectura de una fuente se marcan con `needs_review` y se describen en `notes`; no se
   corrigen en silencio.
5. **Sexo:** `sex` (enum: `female`, `male`, `unknown`), nullable. Es opcional y se usa para
   redactar relaciones ("hijo", "hija"). Es dato personal y queda cubierto por
   [access-and-living-persons-privacy](2026-12-08-access-and-living-persons-privacy.md).

## Alternatives considered

- **Un solo campo `name`:** descartado. Obliga a parsear apellidos y no permite ordenar ni
  buscar por apellido.
- **Tabla `places` en v1:** descartada por ahora. Aporta valor cuando haya búsqueda o
  agrupación por lugar, y eso todavía no está definido.
- **Estado de revisión solo en `notes`:** descartado. No permite listar lo pendiente de verificar.
- **Inferir el sexo a partir de los nombres:** descartado. Produce datos falsos.

## Consequences

- Las búsquedas por nombre deben considerar `given_name` y `family_name` nulos; se usará
  `ilike()` sobre ambos campos, según `AGENTS.md`. Con `%texto%` un índice btree no ayuda; si el
  volumen lo exige, se añadirá un índice `pg_trgm` en un cambio posterior.
- `review_status` permite una vista futura de pendientes de revisión sin cambiar el esquema.
- Los enums se implementan como `text({ enum: [...] })`, sin `pgEnum`, según `AGENTS.md`.
