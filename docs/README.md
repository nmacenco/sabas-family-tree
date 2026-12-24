# Documentación de arbol-genealogico-sabas

`docs/` es la fuente canónica del proyecto. Si algo no está aquí, no existe.
Mantén este índice actualizado en el mismo cambio que añada o elimine documentos.

## Architecture

- [Overview](architecture/overview.md) — propósito, stack y decisiones del dominio
- [Data model](architecture/data-model.md) — tablas `users`, `persons`, `parent_child`, `partnerships`
- [Config and environment](architecture/config-env.md) — variables y conexiones
- [Security and permissions](architecture/security-permissions.md) — auth y roles
- [Testing](architecture/testing.md) — estrategia y mínimos de cobertura
- [Code quality](architecture/code-quality.md) — reglas de calidad de front y back para planes, código y revisión

## Features

- [persons](features/persons.md) — alta, listado, ficha básica, edición y borrado de personas (shipped)
- [parent-child](features/parent-child.md) — vínculos padre/madre-hijo
- [siblings](features/siblings.md) — hermanos derivados en la ficha (shipped)
- [tree](features/tree.md) — lienzo del árbol con React Flow (shipped)
- [partnerships](features/partnerships.md) — parejas de una persona (shipped)
- Plantilla: [TEMPLATE.md](features/TEMPLATE.md)

## Decisions (ADRs)

- [2026-12-05 Adoptar el blueprint de proyecto base](decisions/2026-12-05-adopt-project-blueprint.md) — accepted
- [2026-12-05 pnpm como gestor de paquetes](decisions/2026-12-05-package-manager-pnpm.md) — accepted
- [2026-12-05 npm como gestor de paquetes](decisions/2026-12-05-package-manager-npm.md) — superseded
- [2026-12-08 Parentesco y parejas en tablas separadas](decisions/2026-12-08-kinship-and-partnership-model.md) — accepted
- [2026-12-08 Nombre y atributos de persona](decisions/2026-12-08-person-name-and-attributes.md) — accepted
- [2026-12-08 Fechas parciales o aproximadas](decisions/2026-12-08-partial-dates.md) — accepted
- [2026-12-08 Acceso y privacidad de personas vivas](decisions/2026-12-08-access-and-living-persons-privacy.md) — accepted
- [2026-12-08 Ciclo de vida de los registros](decisions/2026-12-08-record-lifecycle.md) — accepted
- [2026-12-08 Validaciones de integridad del árbol](decisions/2026-12-08-tree-integrity-validation.md) — accepted
- [2026-12-20 Bloqueo único del árbol y orden de nacimiento](decisions/2026-12-20-tree-write-lock-and-birth-order.md) — accepted
- [2026-12-24 Par canónico, unión activa única y final de las parejas](decisions/2026-12-24-partnership-pair-and-end.md) — accepted
- [2026-12-24 Visualización del árbol: React Flow y layout propio](decisions/2026-12-24-tree-visualization.md) — accepted
- [2026-12-08 Claves UUID y fuente de verdad](decisions/2026-12-08-primary-keys-and-source-of-truth.md) — accepted
- [2026-12-08 Tokens de color en dos capas y modo oscuro](decisions/2026-12-08-color-tokens-two-layer.md) — accepted
- Plantilla: [TEMPLATE.md](decisions/TEMPLATE.md)

## Design

- [Design index](design/README.md)
- [UI tokens](design/ui.md) · [Components](design/components.md) · [UX rules](design/ux.md)

## Plans

- [Roadmap](plans/roadmap.md) — milestones del proyecto
- [Planning conventions](plans/README.md)
- [persons](plans/persons.md) — plan de la feature de personas (completado)
- [parent-child](plans/parent-child.md) — plan de vínculos padre/madre-hijo (completado)
- [partnerships](plans/partnerships.md) — plan de la feature de parejas (completado)
- [siblings](plans/siblings.md) — plan de hermanos derivados en la ficha (completado)
- [tree](plans/tree.md) — plan de la visualización del árbol (completado)
- [Tokens de color y reglas UX/UI](plans/design-system-tokens-color.md) — plan transversal, fuera del roadmap

## Changelog

- [2026](changelog/2026/) — registro diario · plantilla: [TEMPLATE.md](changelog/TEMPLATE.md)

## Blueprint (referencia)

- [Blueprint de origen](blueprint/README.md) — guías de scaffold, docs, tooling y primera feature
