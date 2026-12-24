# Plan: vínculos padre/madre-hijo (`parent_child`)

> Estado: completado · Fecha: 2026-12-20

## 🎯 Objetivo

Desde la ficha de una persona, un miembro ve sus padres e hijos, añade un vínculo con una persona
existente y lo quita. Ningún vínculo puede romper las reglas de integridad del árbol.

## 👀 Contexto

- Estado actual: ya se pueden registrar personas, pero no relacionarlas. La tabla `parent_child`
  ([schema](../../src/db/schema/parent-child.ts)) está migrada y nada escribe en ella.
- Milestone: [roadmap](roadmap.md) > Milestone 3 > **Vínculos padre/madre-hijo**.
- ADR que aplican:
  [tree-integrity-validation](../decisions/2026-12-08-tree-integrity-validation.md),
  [kinship-and-partnership-model](../decisions/2026-12-08-kinship-and-partnership-model.md),
  [record-lifecycle](../decisions/2026-12-08-record-lifecycle.md).
- `AGENTS.md`: *API Conventions*, *Error taxonomy*, *Postgres / Drizzle*, *Testing Minimums*,
  *Language Policy*, *Documentation sync*. Además,
  [code-quality](../architecture/code-quality.md) y `docs/design/*`.
- Se reutiliza: `withAuth` y envelopes (`src/lib/api-helpers.ts`), `readJsonBody`, `mapDbError`,
  `listPersons`, `toPersonListItem`, `getDisplayName`, `PersonName`, `PersonSearch`, `SelectField`,
  `Alert`, `Button`, `LinkButton`, y los helpers de `__tests__/helpers/`.
- **Sin migración:** la tabla, el índice único parcial y los `CHECK` ya existen.
- La feature persons quedó commiteada antes de empezar (`04db3ae`).

### Decisiones tomadas (2026-12-20)

1. Se añade desde ambas secciones de la ficha, Padres e Hijos.
2. El tipo (`kind`) no se edita: se quita el vínculo y se añade de nuevo. Sin `PATCH`.
3. Se **rechaza** un vínculo `biological` si el año de nacimiento del padre no es anterior al del
   hijo. Se compara solo el año, y solo si ambas fechas se conocen; `approx` también cuenta. La
   misma regla se aplica al editar la fecha de nacimiento de una persona con vínculos biológicos.

### Hallazgos que cambian el diseño

- **El bloqueo del ADR no evita todos los ciclos.** Bloquear solo las filas del hijo y del padre
  deja pasar este caso: con A padre de B y C padre de D, se añaden a la vez «D padre de A» y «B
  padre de C». Bloquean filas distintas, ambas pasan y queda el ciclo A→B→C→D→A.
  **Propuesta:** un único bloqueo por transacción para las escrituras del árbol
  (`pg_advisory_xact_lock`, compatible con el transaction pooler), además del `FOR UPDATE` sobre las
  dos personas, que sigue haciendo falta frente al borrado. Se registra en un ADR nuevo.
- **`mapDbError` no reconoce los duplicados reales.** La versión instalada de Drizzle envuelve el
  error de Postgres en `DrizzleQueryError` y deja el código en `err.cause.code`. Hoy un `23505`
  saldría como `500 DB_ERROR` y no como `409 DUPLICATE`. Se corrige en la fase 1, con test rojo primero.

### No-goals

Parejas, hermanos derivados, editar `kind`, crear una persona dentro del formulario de vínculo (se
enlaza a «Nueva persona»), edad mínima entre padre e hijo, árbol visual.

## Contratos públicos

### Route handlers (con `withAuth`)

| Método | Ruta | Body | Respuestas | Fase |
| --- | --- | --- | --- | --- |
| `POST` | `/api/v1/parent-child` | `{ childId, parentId, kind }`, estricto | `201 ParentChildDto` · `400` · `401` · `404` · `409 DUPLICATE` · `500` | 1 |
| `DELETE` | `/api/v1/parent-child/:id` | — | `204` · `401` · `404` · `500` | 2 |

- Sin códigos nuevos en la taxonomía. Las reglas del árbol responden `400 VALIDATION_ERROR` con un
  `issue` cuyo `message` es una clave i18n, igual que las reglas de persona.
- `PATCH /api/v1/persons/:id` puede responder ahora `400` con `persons.validation.birthOrderConflict`.
- Sin `GET` nuevo: la ficha lee en el servidor y no hay otro consumidor.

### Reglas al crear, en orden

1. `childId ≠ parentId` (Zod) → `400 selfLink`.
2. Ambas personas existen y están activas → `404`.
3. El par no tiene ya un vínculo activo → `409 DUPLICATE`.
4. Máximo dos padres `biological` activos → `400 tooManyBiologicalParents`.
5. El padre biológico nació en un año anterior → `400 birthOrderConflict`.
6. El hijo no es ancestro del padre, contando todos los `kind` → `400 cycle`.

### Módulos

| Archivo | Capa | Responsabilidad | Fase |
| --- | --- | --- | --- |
| `src/db/schema/enums.ts` | datos | Añade `PARENT_CHILD_KIND` (hoy es `KIND`, local en `parent-child.ts`) | 1 |
| `src/lib/tree-lock.ts` | datos | `lockTreeWrites(tx)`: bloqueo único por transacción | 1 |
| `src/lib/parent-child/rules.ts` | core puro | `createsCycle(edges, link)`, `hasBirthOrderConflict(parent, child)`, `checkLinkRules(...)` | 1 |
| `src/lib/parent-child/validators.ts` | core puro | `createParentChildSchema`, `CreateParentChildInput` | 1 |
| `src/lib/parent-child/validation-keys.ts` | core puro | Claves `parentChild.validation.*` | 1 |
| `src/lib/parent-child/errors.ts` | core | `ParentChildNotFoundError`, `ParentChildDuplicateError`, `ParentChildRuleError` | 1-2 |
| `src/lib/parent-child/dto.ts` | core puro | `ParentChildDto` (sin `ownerId`/`deletedAt`), `RelativeItem` (`linkId`, `kind`, `PersonListItem`) | 1 |
| `src/lib/parent-child/queries.ts` | datos | `createParentChild(input, ownerId)`, `getRelatives(personId)`, `getBiologicalRelativesBirths(tx, personId)`; fase 2 `softDeleteParentChild(id)` | 1-2 |
| `src/lib/parent-child/to-api-response.ts` | edge | Errores de dominio → taxonomía; 100% coverage | 1-2 |
| `src/lib/parent-child/api-client.ts` | cliente | `fetch` con respuesta validada | 1-2 |
| `src/app/api/v1/parent-child/route.ts`, `[id]/route.ts` | edge | `POST`; `DELETE` | 1; 2 |
| `src/app/persons/[id]/relatives/new/page.tsx` | Server | `?role=parent\|child&q=&page=`: busca candidatos y monta el formulario | 1 |
| `src/components/parent-child/relatives-section.tsx` | Server | Lista de padres o hijos, estado vacío y botón de añadir | 1 |
| `src/components/parent-child/link-relative-form.tsx` | Client | Elegir persona (radio) y tipo, enviar, mostrar errores | 1 |
| `src/components/parent-child/remove-link-button.tsx` | Client | Confirmar y quitar | 2 |

Cambios en módulos existentes:

- `listPersons`: acepta `inTree` ausente (internos y externos) y `excludeIds`. El contrato HTTP del
  listado no cambia. Los candidatos excluyen a la propia persona y a los ya vinculados en ese rol.
- `updatePerson`: si el parche trae campos de nacimiento, toma `lockTreeWrites` **antes** de
  bloquear la fila (mismo orden que el alta, evita interbloqueos) y comprueba la regla de fechas.
- `PersonSearch`: recibe `action` y campos ocultos en lugar de tener `/persons` fijo.

### i18n (`messages/es.json`)

`parentChild.{parents,children}.{title,empty,add}`, `parentChild.kind.*`,
`parentChild.form.*`, `parentChild.validation.{invalid,selfLink,tooManyBiologicalParents,birthOrderConflict,cycle}`,
`parentChild.errors.{duplicate,notFound,generic}`, `parentChild.remove.*` (fase 2) y
`persons.validation.birthOrderConflict`.

## 🪜 Fases

### Fase 1 — Ver y añadir vínculos

Al terminar, la ficha muestra padres e hijos con enlace a cada uno y se pueden añadir vínculos con
todas las reglas activas.

- [x] Corregir `mapDbError` para leer también `err.cause.code`: primero el test rojo con un
      `DrizzleQueryError`, después el arreglo.
- [x] ADR `docs/decisions/2026-12-20-tree-write-lock-and-birth-order.md`: bloqueo único y regla de
      fechas. Enlazarlo desde `tree-integrity-validation`, cuyo punto de concurrencia amplía.
- [x] Crear `docs/features/parent-child.md` (`in progress`) antes del código.
- [x] `PARENT_CHILD_KIND` en `enums.ts`; comprobar que `db:generate` no detecta cambios y no deja archivos.
- [x] Core puro: `rules.ts`, `validators.ts`, `validation-keys.ts`, `errors.ts`, `dto.ts`.
- [x] `tree-lock.ts` y `queries.ts`. `createParentChild` en una transacción: bloqueo del árbol →
      personas `FOR UPDATE` → vínculos activos → reglas → insert con `owner_id` de la sesión.
- [x] `getRelatives`: dos consultas fijas con join a `persons`, solo vínculos y personas activos.
- [x] Regla de fechas en `updatePerson`.
- [x] `to-api-response.ts`, su umbral del 100% en `vitest.config.ts`, y `POST /api/v1/parent-child`.
- [x] UI: secciones Padres e Hijos en la ficha, página de alta con búsqueda y `link-relative-form`.
      Cubrir: sin resultados (con enlace a «Nueva persona»), enviando y error. Al guardar, volver a
      la ficha y `router.refresh()`.
- [x] i18n de la fase.
- [x] Tests:
  - `parent-child-rules.test.ts`: ciclo directo, indirecto y por vínculo no biológico; caso
    válido; ancestro compartido sin ciclo; fechas anterior, igual, posterior, `approx` y desconocida;
    tercer padre biológico frente a tercero adoptivo.
  - `parent-child-validators.test.ts`: válido, mismo id, `kind` inválido, campos prohibidos.
  - `parent-child-error-response.test.ts`: cada error de dominio y el error de base.
  - `parent-child-route.test.ts`: `401`, `400` (body y cada regla), `404`, `409`, `201` con
    `ownerId` de la sesión; toma el bloqueo antes de leer; no inserta si falla una regla.
  - `persons-id-route.test.ts`: `PATCH` que rompe el orden de nacimiento con un padre y con un
    hijo. Adaptar las colas del mock donde el parche traiga nacimiento: el bloqueo consume un resultado.
- [x] Docs: `parent-child.md`, `persons.md` (regla nueva en `PATCH`), `data-model.md`,
      `components.md`, índice `docs/README.md` y changelog del día.

#### Calidad

- **Capas:** reglas puras sin Drizzle; consultas sin HTTP; handlers delgados; páginas en servidor.
- **Tipos fuente:** `typeof parentChild.$inferSelect`, `z.infer<typeof createParentChildSchema>`.
  Estado del formulario como unión discriminada (`idle | submitting | error`).
- **Cliente:** solo `link-relative-form`, con props mínimas (`PersonListItem`, sin notas ni lugares).
- **Sin N+1:** el ciclo se calcula en memoria con una sola lectura de los pares activos. Razonable
  con cientos o pocos miles; si crece, pasa a consulta recursiva.
- **Dependencias:** `persons/queries` importa de `parent-child/queries`, nunca al revés.
- **Excepciones de lint previstas:** ninguna.

- [x] Ejecutar `pnpm run format`, `pnpm run lint` y `pnpm run typecheck`; corregir si hay fallos.
      Además, `pnpm run test:coverage` (toca el edge de seguridad).
- [x] Preguntar si se quiere revisar los cambios antes de continuar o seguir con la siguiente fase.

### Fase 2 — Quitar vínculos y cierre

- [x] `softDeleteParentChild(id)`: marca `deleted_at` solo si está activo; si no, `404`. No necesita
      el bloqueo del árbol, porque quitar un vínculo no puede romper ninguna regla.
- [x] `DELETE /api/v1/parent-child/:id`.
- [x] `remove-link-button.tsx` en cada fila, con confirmación en `<dialog>` que nombra a la persona
      y aclara que solo se quita el vínculo. Si el `<dialog>` queda igual al de
      `DeletePersonButton`, extraer `src/components/ui/confirm-dialog.tsx` y usarlo en ambos.
- [x] i18n `parentChild.remove.*`.
- [x] Tests (`parent-child-id-route.test.ts`): `401`, `404` inexistente o ya quitado, `204`,
      filtro `deleted_at IS NULL`, `500`.
- [x] Docs: `parent-child.md` a `shipped` con criterios marcados, `components.md`, changelog,
      marcar el ítem en `roadmap.md` si el usuario lo pide y este plan como completado.
- [x] Ship check: `pnpm run format:check`, `pnpm run test:coverage`, `pnpm run build`.

#### Calidad

- **Capas:** regla de baja en `queries.ts`; el handler solo traduce; el botón es la única hoja cliente nueva.
- **Riesgo:** duplicar el diálogo de borrado; se resuelve con la extracción, ya con dos usos reales.
- **Excepciones de lint previstas:** ninguna.

- [x] Ejecutar `pnpm run format`, `pnpm run lint` y `pnpm run typecheck`; corregir si hay fallos.
- [x] Preguntar si se quiere revisar los cambios antes de continuar o cerrar la feature.

## Verificación de extremo a extremo

Con `pnpm run dev` y las personas del seed:

1. Añadir un padre desde la ficha del hijo y comprobar que aparece en ambas fichas.
2. Intentar el vínculo inverso (ciclo), repetir el par, un tercer padre biológico y un padre
   biológico más joven: cada caso muestra su mensaje y no guarda nada.
3. Cambiar el nacimiento del padre a un año posterior al del hijo: se rechaza.
4. Borrar una persona vinculada: se bloquea. Quitar el vínculo y borrar: funciona.
5. Quitar y volver a añadir el mismo par. Revisar claro/oscuro, móvil y teclado.

**Riesgo residual:** el mock de Drizzle no ejercita los bloqueos reales. Los tests comprueban que se
piden y en qué orden; la concurrencia real queda documentada, sin test de integración.

## ✅ Ejecución de la fase 1 (2026-12-20)

- `format`, `lint`, `typecheck`: sin errores. `test:coverage`: 182 tests, 100% en el edge de seguridad.
- `build` correcto. `db:generate`: sin cambios de schema.
- Contra la base de desarrollo, solo lecturas: las consultas y `lockTreeWrites` funcionan. La ficha y
  la página de alta se sirven correctamente.

Desviaciones:

- Las claves i18n son `parentChild.{parent,child}.*`, en singular, para coincidir con el rol.
- Módulos extra: `src/lib/parent-child/{role,enums}.ts`, `src/lib/persons/list-columns.ts`,
  `src/lib/api-client.ts` y `src/components/persons/person-lifespan.tsx` (extraídos para reutilizarse).
- `ParentChildNotFoundError` se crea en la fase 2, que es donde se usa.

Pendiente: guardar un vínculo real desde el navegador y la revisión visual.

## ✅ Ejecución de la fase 2 (2026-12-20)

- `format:check`, `lint`, `typecheck` y `build`: sin errores. `test:coverage`: 188 tests, 100% en el
  edge de seguridad.
- `ConfirmDialog` extraído a `ui/` y usado por `DeletePersonButton` y `RemoveLinkButton`.
- `roadmap.md` no se modifica: solo si el usuario lo pide.

Pendiente: los pasos de «Verificación de extremo a extremo» en el navegador.

## Ajustes de revisión

- El selector pagina de 25 en 25 y conserva el rol y la búsqueda, incluso con personas sin nombre.
- El cliente comprueba el vínculo devuelto en el alta y distingue un `404 NOT_FOUND` de un error
  ajeno a la API al quitarlo.
- El diálogo impide repetir una baja pendiente y el grupo de candidatos identifica su error de selección.

## ⏭️ Próximo paso

Recorrer la verificación de extremo a extremo en el navegador.
