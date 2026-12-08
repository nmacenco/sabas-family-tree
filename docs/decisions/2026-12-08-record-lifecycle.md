# Ciclo de vida de los registros: borrado lógico, sin auditoría ni generación almacenada

- **Date:** 2026-12-08
- **Status:** accepted

## Context

Hace falta decidir qué pasa cuando se borra una persona o un vínculo, si se guarda el historial
de cambios y si la generación de cada persona (abuelo, nieto, etc.) se almacena o se calcula.

## Decision

1. **Borrado lógico:** `deleted_at` (`timestamptz`, nullable) en `persons`, `partnerships` y
   `parent_child`. Las consultas por defecto filtran `deleted_at IS NULL`. El borrado físico
   requiere confirmación explícita, según `AGENTS.md`. Las restricciones de unicidad que deben
   ignorar filas borradas usan índices parciales `WHERE deleted_at IS NULL` (ver
   [tree-integrity-validation](2026-12-08-tree-integrity-validation.md)).
2. **Sin tabla de auditoría en v1.** Cada tabla registra `created_at` y `updated_at` (`timestamptz`).
   El trigger de actualización de `updated_at` se crea como SQL custom en una migración
   (`drizzle-kit generate --custom`), no está definido en `AGENTS.md`.
3. **Generación no almacenada.** La generación se calcula con una consulta recursiva sobre
   `parent_child`. No se guarda en ninguna tabla.

## Alternatives considered

- **Borrado físico:** descartado. Un error de carga borraría vínculos sin posibilidad de
  recuperarlos.
- **Tabla de auditoría desde el inicio:** descartada para v1. Agrega escritura y consultas
  sin un requisito concreto. Puede agregarse sin romper el esquema.
- **Guardar la generación:** descartado. Hay que recalcularla cada vez que cambia el árbol, y
  se desincroniza con facilidad.

## Consequences

- Un borrado de persona no elimina sus vínculos físicamente; las consultas del árbol deben
  excluir vínculos cuyos extremos estén borrados.
- Un borrado lógico de una persona debe decidir qué pasa con sus `parent_child` y
  `partnerships`. Se define en la feature de borrado, no en este ADR.
- Las consultas de generación deben tener tests con árboles de prueba inventados.
- Si luego se necesita historial, se agrega una tabla `*_audit` sin cambiar las tablas actuales.
