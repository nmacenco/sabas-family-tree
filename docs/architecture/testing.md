# Testing strategy

> Estado: draft · Última actualización: 2026-12-05

## Baseline

- Vitest con `environment: "node"`.
- Funciones puras y schemas Zod: casos válidos, inválidos y ramas relevantes.
- Route handlers: auth 401, validación 400 y errores de dominio aplicables.
- Mockear solo bordes externos; ejecutar la lógica de negocio real.
- Un bug productivo comienza con un test rojo que viaja junto con el fix.
- Un `.skip` mergeado bloquea la release.

## Security-edge gate

Define en `vitest.config.ts` umbrales del 100% para los helpers que protegen auth,
validación, patch y mapeo de errores.

## Test code quality

Los tests siguen [code-quality](code-quality.md) (§7), salvo `max-lines` y `no-console`.

## Deliberate exclusions

Documenta explícitamente cualquier código trivial que no se pruebe y su razón.
