# Fechas parciales o aproximadas

- **Date:** 2026-12-08
- **Status:** accepted

## Context

Muchas fechas de nacimiento, fallecimiento o matrimonio se conocen solo por año, o son
aproximadas ("circa", "hacia 1920"). Guardar solo fechas exactas obligaría a inventar días y
meses, lo que da una falsa precisión.

## Decision

Cada fecha de una persona (`birth_date`, `death_date`) y de una pareja (`start_date`, `end_date`
en `partnerships`) se modela con tres campos:

- `*_date`: `date`, nullable. Contiene:
  - la fecha exacta, si la precisión es `exact`;
  - el 1 de enero del año conocido, si la precisión es `year`;
  - el 1 de enero del año de referencia, si la precisión es `approx`. La incertidumbre
    ("hacia 1920", "circa") se describe en la nota, no en la fecha.
  Solo debe leerse junto con la precisión.
- `*_date_precision`: enum de texto `exact`, `year`, `approx`, `unknown`. Indica cuánto
  confiar en `*_date`.
- `*_date_note`: `text`, nullable, para expresiones como "hacia 1920" o "según el acta".

Invariantes, que se imponen con `CHECK` en la base:

- `precision = 'unknown'` ⇔ `*_date IS NULL`.
- `precision` en `exact`, `year` o `approx` exige `*_date IS NOT NULL`.

La interfaz muestra el año cuando la precisión no es `exact`; con `approx` lo muestra
precedido de "~".

## Alternatives considered

- **Solo `date`:** descartado. Fuerza a inventar mes y día.
- **Fecha como texto libre:** descartado. Imposibilita ordenar, filtrar y calcular edades.
- **Rango de fechas (`desde`, `hasta`):** descartado para v1. Es más preciso, pero agrega
  complejidad que el material actual no necesita. Podría reemplazar a `approx` en el futuro.

## Consequences

- Cualquier cálculo de edad o de orden cronológico debe respetar la precisión; un
  `year` o `approx` no se compara como si fuera `exact`.
- Hay que testear el formateo de fechas parciales (funciones puras en `src/lib/`).
- Las fechas de pareja no quedan pendientes: usan el mismo modelo desde v1.
- Si luego se necesitan rangos, este ADR se reemplaza y no se reescriben los datos existentes.
