# Modelar parentesco y parejas en tablas separadas

- **Date:** 2026-12-08
- **Status:** accepted

## Context

El árbol necesita representar vínculos de filiación y de pareja. Una columna `parent_id` en
`persons` y un cónyuge como texto libre no alcanzan: no admiten dos padres, adopciones,
segundas uniones ni hijos de una pareja cuyo otro miembro no está en el árbol. Tampoco permiten
consultar el árbol en ambos sentidos (ancestros y descendientes) sin reconstruir texto.

## Decision

1. **Filiación en tabla `parent_child`** (`child_id`, `parent_id`, `kind`). `kind` es un enum
   de texto: `biological`, `adoptive`, `step`, `unknown`. Cada fila es un vínculo; una persona
   puede tener varias filas como hijo.
2. **Parejas en tabla `partnerships`** (`person_a_id`, `person_b_id`, `start_date`, `end_date`).
   Ambos ids son obligatorios y apuntan siempre a `persons`. Las fechas de pareja usan el mismo
   modelo de precisión que las personas (`*_date`, `*_date_precision`, `*_date_note`), según
   [partial-dates](2026-12-08-partial-dates.md). Una persona con dos cónyuges tiene dos filas.
3. **Cónyuges externos al árbol** se representan como una fila de `persons` con `in_tree = false`.
   No existe un campo de nombre de cónyuge en `partnerships`: el nombre vive solo en `persons`.
   Así los hijos de un cónyuge externo se relacionan con sus padres reales mediante
   `parent_child`, sin asignar un padre falso al familiar consanguíneo.

## Alternatives considered

- **`parent_id` en `persons`:** descartado. Impide dos padres y adopciones sin una migración
  posterior.
- **Cónyuge como texto libre en `persons`:** descartado. No se puede consultar ni relacionar, y
  con dos cónyuges el texto se vuelve ambiguo.
- **`partner_name` (texto) en `partnerships` para cónyuges externos:** descartado. Guarda el
  nombre dos veces (aquí y en `persons`) y no permite enlazar hijos al cónyuge externo.
- **Colgar los hijos de un cónyuge externo del familiar:** descartado. Registra una filiación
  que no existe y contamina el árbol.

## Consequences

- Las consultas de ascendientes y descendientes requieren consultas recursivas sobre
  `parent_child`. Hay que indexar `child_id` y `parent_id`.
- La tabla `persons` necesita el campo `in_tree` (boolean, default `true`).
- `partnerships.person_a_id` y `person_b_id` son `NOT NULL`, con `ON DELETE` explícito.
- Las validaciones de integridad (ciclos, máximo de padres) se definen en
  [tree-integrity-validation](2026-12-08-tree-integrity-validation.md).
- Todas las FK declaran `ON DELETE` explícito, según `docs/architecture/data-model.md`.
- El orden de los miembros, la unión activa única, el final (`has_ended`) y la coherencia de fechas
  de las parejas se deciden en [partnership-pair-and-end](2026-12-24-partnership-pair-and-end.md).
