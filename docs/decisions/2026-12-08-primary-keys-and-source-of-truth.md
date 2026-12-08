# Claves UUID y base de datos como única fuente de verdad

- **Date:** 2026-12-08
- **Status:** accepted

## Context

El proyecto empezó con una hoja de cálculo de ejemplo que sirvió para diseñar el modelo. Hace
falta definir qué tipo de identificador usan las tablas y si esa hoja forma parte de la
aplicación.

## Decision

1. **Identificadores:** todas las tablas usan `id` como `text` con UUID, según la convención de
   `docs/architecture/data-model.md`. No se conserva ningún identificador de origen.
   El UUID lo genera la base por defecto (`gen_random_uuid()::text`), para que seeds y
   consultas manuales no dependan de la aplicación. La app puede indicar un id explícito.
2. **Fuente de verdad:** la base de datos de Supabase es la única fuente de verdad de los datos
   del árbol. La hoja de cálculo de ejemplo no forma parte de la aplicación, no se importa en
   producción ni se mantiene como archivo de edición.
3. **Datos de desarrollo:** los seeds y fixtures de desarrollo y de tests usan datos inventados.
   No se copian datos de personas reales al repositorio, de acuerdo con `AGENTS.md`.

## Alternatives considered

- **Conservar un `legacy_excel_id`:** descartado. No hay importación que rastrear y la hoja no
  vive en la aplicación.
- **Mantener la hoja como fuente de edición:** descartado. Dos fuentes de verdad divergen y la
  base de datos tendría que sincronizarse con un archivo manual.
- **Usar enteros autoincrementales:** descartado. Las convenciones del repo fijan UUID como texto,
  y los enteros filtran información de volumen y orden.

## Consequences

- Cualquier carga inicial de datos reales es un proceso nuevo y se decide en su propio ADR.
- Los tests y seeds usan familias ficticias, por lo que la cobertura de casos (dos cónyuges,
  hijos de cónyuge externo, personas sin nombre) se diseña a propósito y no con datos copiados.
- El prototipo web del Excel (`arbol.html`, `actualizar_web.py`) no se migra al proyecto.
