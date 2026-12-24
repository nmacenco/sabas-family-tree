# Plan: hermanos en la ficha de persona (`siblings`)

> Estado: completado (2026-12-24) · Fecha: 2026-12-24

## 🎯 Objetivo

La ficha de una persona muestra una sección **Hermanos**, de solo lectura, con las personas que
comparten al menos un padre o madre activo con ella, sea cual sea el tipo de vínculo. Cada hermano se
marca como «hermano/a» o «medio hermano/a (por parte de X)» y enlaza a su ficha. Con esto se cierra
el ítem «Ficha de persona con familia» del Milestone 3 de [roadmap](roadmap.md).

## 👀 Contexto

- La ficha `src/app/persons/[id]/page.tsx` ya muestra Padres (`RelativesSection role="parent"`),
  Parejas (`PartnershipsSection`) e Hijos (`RelativesSection role="child"`). Falta solo derivar los
  hermanos.
- Datos: `parent_child` ([data-model](../architecture/data-model.md)). **No hay migraciones**: los
  hermanos se calculan y nunca se guardan (igual que `display_name` o la generación).
- Se reutilizan:
  - `personListColumns` (`src/lib/persons/list-columns.ts`)
  - `toPersonListItem` / `PersonListRow` (`src/lib/persons/dto.ts`)
  - `PersonName` y `PersonLifespan` (`src/components/persons/`)
  - el estilo de lista de `RelativesSection`
- Decisiones del usuario (2026-12-24):
  1. Es hermano quien comparte ≥1 padre activo, con un vínculo de cualquier tipo.
  2. Se mantienen las secciones actuales y Hermanos va entre Padres y Parejas.
  3. Una sola fase.
- Secciones de `AGENTS.md` que aplican:
  - *Core Conventions* e *i18n*: no hay literales en el JSX.
  - *Testing Minimums*: función pura de `src/lib` con cada rama cubierta.
  - *Documentation sync*: doc de feature nuevo, `components.md` y changelog.
  - *Code Quality*.
- **Rama:** `origin/main` todavía no tiene la fase 2 de parejas (`eb4e06b`) ni el roadmap
  (`1c4f7ee`). Antes de empezar hay que mergear el PR de `feature/partnerships`. Después se crea
  `feature/siblings` desde `main` actualizado.

### Regla de clasificación (pura)

- `ownParentIds`: los padres activos de la persona.
- `siblingParentIds`: todos los padres activos del hermano.
- `sharedParentIds` = `ownParentIds ∩ siblingParentIds`, que tiene al menos un elemento por
  definición.
- `kind = "full"` si ambos conjuntos son iguales y `kind = "half"` en cualquier otro caso. Por
  ejemplo, un padre de más, aunque sea adoptivo, ya lo convierte en medio hermano.
- Con un solo padre registrado en los dos lados, cuenta como `full`, porque los datos no permiten
  distinguir. Esto queda documentado en el doc de la feature.
- Un hermano que comparte dos padres aparece una sola vez. Se conserva el orden de la consulta:
  nacimiento, apellido, nombre e id.
- Se excluyen los vínculos y las personas con `deleted_at`, y la propia persona.

## 🪜 Fases

### Fase 1 — Sección Hermanos en la ficha

Consulta, regla pura, componente, i18n, tests y docs en un único corte vertical.

- [x] `src/lib/parent-child/siblings.ts` (puro, sin DB):
  - `type SiblingKind = "full" | "half"`
  - `buildSiblings(ownParentIds: readonly string[], rows: readonly SiblingParentRow[]): SiblingRow[]`.
    Agrupa las filas por hermano, calcula `sharedParentIds` y `kind`, y mantiene el orden.
- [x] `src/lib/parent-child/dto.ts`:
  - `SiblingKind` vive en `dto.ts` junto con los demás tipos para evitar un ciclo con
    `siblings.ts`.
  - tipos `SiblingParentRow = { person: PersonListRow; parentId: string }`,
    `SiblingRow = { person: PersonListRow; kind: SiblingKind; sharedParentIds: string[] }` y
    `SiblingItem = { person: PersonListItem; kind: SiblingKind; sharedParentIds: string[] }`
  - `toSiblingItem(row)`
- [x] `src/lib/parent-child/queries.ts`: `getSiblings(personId, ownParentIds): Promise<SiblingRow[]>`.
  1. Reutiliza los identificadores de los padres activos de `getRelatives`. Sin padres devuelve
     `[]` sin consultar la base de datos.
  2. Una consulta recupera todos los padres activos de los demás hijos activos que compartan
     algún padre con la persona.
  3. `buildSiblings(...)`.
- [x] `src/components/parent-child/siblings-section.tsx` (Server Component, sin `"use client"`):
  - Recibe `{ items: readonly SiblingItem[]; parents: readonly RelativeItem[] }`. Al ejecutar se
    quitó `hasParents` porque es estado derivado de `parents.length`.
  - Lista con enlace a la ficha, `PersonName`, `PersonLifespan` y la etiqueta del tipo.
  - En `half` añade «por parte de {nombres}», con los nombres sacados de `parents` por id.
  - No tiene botón de añadir ni de quitar, porque los hermanos se derivan.
  - Estados vacíos:
    - sin padres → `siblings.noParents` («Añadí padres para ver sus hermanos»)
    - con padres pero sin hermanos → `siblings.empty`
- [x] `src/app/persons/[id]/page.tsx`: encadena `getSiblings` a `getRelatives` dentro del `Promise.all` y renderiza
  `SiblingsSection` entre Padres y Parejas.
- [x] `messages/es.json`: `siblings.title`, `siblings.empty`, `siblings.noParents`,
  `siblings.kind.full`, `siblings.kind.half` y `siblings.via` (ICU con `{names}`).
- [x] Tests en `__tests__/unit/siblings.test.ts` para `buildSiblings`:
  - sin padres propios → `[]`
  - mismos dos padres → `full`
  - un padre compartido de dos → `half`, con `sharedParentIds` correcto
  - un solo padre registrado en ambos → `full`
  - padre adoptivo extra en el hermano → `half`
  - el hermano aparece una vez aunque comparta dos padres
  - se conserva el orden de entrada
  - una fila cuyo `parentId` no es propio no crea hermano por sí sola

  `toSiblingItem` se cubre en el mismo archivo. No hay route handlers nuevos.
- [x] Docs:
  - `docs/features/siblings.md` (nuevo): scope, regla, flujo, i18n, tests y TODOs con la revisión
    en navegador.
  - `docs/design/components.md`: `SiblingsSection`.
  - `docs/features/parent-child.md` y `docs/features/persons.md`: los no-goals y los enlaces a
    hermanos apuntan a la feature nueva.
  - `docs/README.md`: índice.
  - `docs/plans/roadmap.md`: marcar «Ficha de persona con familia».
  - `docs/changelog/2026/<fecha>.md`.
  - El plan queda como completado.

#### Calidad

- **Capas:**
  - core puro en `src/lib/parent-child/siblings.ts`
  - datos en `queries.ts`
  - serialización en `dto.ts`
  - Server Component de solo lectura; la página lee en el servidor y pasa props mínimas
    (`SiblingItem`, sin `owner_id` ni fechas completas)
- **Tipos fuente:** `PersonListRow` (de `persons.$inferSelect`), `ParentChildRow`, y la unión
  literal `SiblingKind` con `switch` exhaustivo en la UI.
- **Riesgos:**
  - Una subconsulta mal hecha podría devolver solo los padres compartidos y clasificar todo como
    `full`. Lo cubre el test del padre adoptivo extra, a nivel de función pura, y la revisión en
    navegador.
  - `page.tsx` crece poco.
- **Excepciones de lint previstas:** ninguna.

#### Cierre

- [x] Ejecutar `pnpm run format`, `pnpm run lint` y `pnpm run typecheck`, y corregir si hay fallos.
  Ejecutar también `pnpm run test`.
- [ ] Preguntar si se quiere revisar los cambios antes de continuar o seguir con la siguiente fase.

## Verificación

- `pnpm run test`: `siblings.test.ts` en verde y el resto sin regresiones. También `lint`,
  `typecheck`, `format:check` y `build`.
- Manual con `pnpm run dev` y el seed:
  - dos hijos de los mismos padres → «hermano/a»
  - un hijo de una segunda unión → «medio hermano/a (por parte de X)»
  - una persona sin padres → mensaje `noParents`
  - los enlaces navegan entre fichas
  - claro/oscuro y móvil

## Resultado

- Antes de la revisión pasaron 323 tests y el `build`.
- Tras reutilizar los padres de la ficha pasaron `format:check`, `lint`, `typecheck` y `test`
  (31 archivos, 325 tests). Las dos pruebas nuevas cubren la lectura con y sin padres.
  No se repitió el `build` tras el ajuste.
- **Sin verificar:** la consulta `getSiblings` contra Postgres (no hay tests de integración) y la
  revisión manual en navegador.

## ⏭️ Próximo paso

Revisión manual en navegador de la sección Hermanos con el seed (`pnpm run dev`).
