# Component inventory

> Estado: vigente · Última actualización: 2026-12-08

Registra los componentes disponibles, su propósito, anatomía, props y cuándo reutilizarlos.
Antes de crear un componente, consulta esta lista y reutiliza lo existente.

## Convención de carpetas

- `src/components/ui/`: **primitivas** reutilizables y sin lógica de dominio (botón, campo,
  tarjeta, etiqueta). No conocen personas, parentescos ni fechas.
- `src/components/<feature>/`: **composiciones** de una feature concreta (p. ej. una tarjeta de
  persona). Usan primitivas de `ui/`.
- Un componente que empieza en una feature y se usa en una segunda pasa a `ui/` si no depende de
  la feature.

Reglas de cada componente:

- Server Component por defecto. `"use client"` solo si hay estado, efectos o eventos.
- Solo tokens semánticos para color (`docs/design/ui.md`). Sin CSS inline.
- Clases compuestas con `cn()` de `@/lib/cn`.
- Textos visibles vía `next-intl`. Props que reciben texto ya traducido.

## Plantilla de entrada

Copia esta plantilla para cada componente nuevo del inventario:

```markdown
### `<NombreComponente>`

- **Ruta:** `src/components/ui/<archivo>.tsx` o `src/components/<feature>/<archivo>.tsx`
- **Propósito:** qué problema resuelve, en una frase.
- **Anatomía:** partes que lo forman (p. ej. contenedor, título, acción).
- **Props:** nombre, tipo y valor por defecto de cada prop pública.
- **Cuándo reutilizar:** casos en los que sirve, y cuándo no.
- **Estados:** loading, empty, error o deshabilitado, si aplica.
```

## Inventario

Vacío por ahora: aún no hay componentes en `src/components/`. Las entradas se añaden al crear
cada componente.
