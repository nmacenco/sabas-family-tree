# Plan: feature persons

> Estado: completado · Fecha: 2026-12-09 · Ejecutado el 2026-12-09 (las tres fases seguidas, sin pausas)

## 🎯 Objetivo

Implementar la feature [persons](../features/persons.md): los miembros pueden dar de alta,
buscar por nombre, ver, editar y borrar lógicamente personas del árbol, vía UI (App Router) y
API REST `/api/v1/persons`. Al terminar, el doc de la feature pasa a `Estado: shipped`.

## 👀 Contexto

- Milestone: [roadmap](roadmap.md) > Milestone 3 > **Personas** (cierra también el último ítem
  del Milestone 2: primera feature con su doc).
- Doc funcional: [docs/features/persons.md](../features/persons.md). Sus tres decisiones
  abiertas quedan **resueltas** (2026-12-09):
  1. Borrar persona con vínculos activos → **bloquear** con `409 HAS_RELATIONSHIPS` (código
     nuevo en la taxonomía de `AGENTS.md`).
  2. Usuario de desarrollo para `owner_id` → **`scripts/seed.ts`** idempotente (usuario del
     stub + personas inventadas) y script `pnpm run db:seed`.
  3. Mutaciones → **route handlers REST** en `/api/v1/persons`; los formularios cliente llaman
     con `fetch` y luego `router.push`/`router.refresh()`.
- Docs aplicables de `AGENTS.md`:
  - *API Conventions* y *Error taxonomy*: envelope, `withAuth`, `parsePagination`,
    `partialWithoutDefaults`, nuevo código `HAS_RELATIONSHIPS`.
  - *Postgres / Drizzle Conventions*: índice nuevo vía `db:generate` (rebase antes), soft delete.
  - *Testing Minimums*: funciones puras, Zod, route handlers 401/400/404/409; Proxy encadenable.
  - *Language Policy*: todo texto en `messages/es.json` bajo `persons.*`.
  - *Documentation sync*: feature doc, `data-model.md`, `docs/design/components.md`,
    `config-env.md`/README (script `db:seed`), changelog.
- Código existente a reutilizar:
  - [src/db/schema/persons.ts](../../src/db/schema/persons.ts) (tabla completa con CHECKs),
    [parent-child.ts](../../src/db/schema/parent-child.ts),
    [partnerships.ts](../../src/db/schema/partnerships.ts), `DATE_PRECISION` en
    [shared.ts](../../src/db/schema/shared.ts).
  - [src/lib/api-helpers.ts](../../src/lib/api-helpers.ts) (`apiSuccess`, `apiCreated`,
    `apiNoContent`, `apiError`, `apiValidationError`, `withAuth`, `parsePagination`).
  - [src/lib/patch.ts](../../src/lib/patch.ts) (`partialWithoutDefaults`),
    [src/lib/db-error.ts](../../src/lib/db-error.ts) (`mapDbError`),
    [src/lib/auth.ts](../../src/lib/auth.ts) (stub, id fijo
    `00000000-0000-0000-0000-000000000000`), [src/lib/cn.ts](../../src/lib/cn.ts).
  - Tokens semánticos de [src/styles/tokens.css](../../src/styles/tokens.css) y reglas de
    `docs/design/{ui,components,ux}.md`.
- Estado actual: scaffold completo, schema `persons`/`parent_child`/`partnerships` migrado, sin
  features, sin `src/components/`, sin `__tests__/helpers/`, sin `scripts/seed.ts`.
  El inventario de componentes está vacío.
- Nota de estructura: `AGENTS.md > Structure` menciona `src/lib/validators.ts`; seguimos el
  doc de la feature (`src/lib/persons/validators.ts`), coherente con `src/lib/<feature>/` de
  `code-quality.md`. No se crea `src/lib/validators.ts`.

## Contratos públicos

### Route handlers

| Método | Ruta | Body / Query | Respuestas | Fase |
| --- | --- | --- | --- | --- |
| `GET` | `/api/v1/persons` | `?q=&page=&limit=&inTree=` (Zod para `q`/`inTree`; `parsePagination`) | `200 { items, page, limit, total }` · `400` · `401` | 1 |
| `GET` | `/api/v1/persons/:id` | — | `200 PersonDto` · `401` · `404` | 1 |
| `POST` | `/api/v1/persons` | `createPersonSchema` | `201 PersonDto` · `400` · `401` · `500 DB_ERROR` | 2 |
| `PATCH` | `/api/v1/persons/:id` | `updatePersonSchema` (+ reglas sobre registro mezclado) | `200 PersonDto` · `400` · `401` · `404` | 2 |
| `DELETE` | `/api/v1/persons/:id` | — | `204` · `401` · `404` · `409 HAS_RELATIONSHIPS` | 3 |

Todas con `withAuth`. Body `.strict()`: rechaza `id`, `ownerId`, `createdAt`, `updatedAt`,
`deletedAt` con `400`. `owner_id = session.user.id`.

### Taxonomía de errores (fase 3)

Nueva fila en `AGENTS.md > Error taxonomy`: `HAS_RELATIONSHIPS | 409 | Borrado bloqueado por
vínculos activos (parent_child/partnerships)`. Se emite con `apiError` existente; no cambia
`api-helpers.ts`.

### Módulos nuevos

| Archivo | Capa | Responsabilidad | Fase |
| --- | --- | --- | --- |
| `src/lib/partial-date.ts` | core puro | `toPartialDateInput`, `fromPartialDateInput`, `formatPartialDate`, `partialDateYear` | 1 |
| `src/lib/persons/display-name.ts` | core puro | `getDisplayName(person): { text, isUnknown, isDoubtful }` | 1 |
| `src/lib/persons/dto.ts` | core puro | `type PersonDto`, `toPersonDto(row)` (único punto de serialización) | 1 |
| `src/lib/persons/queries.ts` | datos | `listPersons({ q, inTree, limit, offset })`, `getPerson(id)`; fase 2 `createPerson`, `updatePerson`; fase 3 `softDeletePerson` | 1-3 |
| `src/lib/persons/list-query.ts` | core puro | `listPersonsQuerySchema` (Zod de `q`, `inTree`) | 1 |
| `src/lib/persons/validators.ts` | core puro | `createPersonSchema`, `updatePersonSchema`, `checkPersonRules(merged)` | 2 |
| `src/lib/persons/errors.ts` | core | `PersonNotFoundError`, `PersonHasRelationshipsError` | 2-3 |
| `src/lib/persons/to-api-response.ts` | edge helper | mapea errores de dominio → `apiError` (404/409), resto → `mapDbError` | 2 |
| `src/app/api/v1/persons/route.ts` | edge | `GET`, `POST` | 1-2 |
| `src/app/api/v1/persons/[id]/route.ts` | edge | `GET`, `PATCH`, `DELETE` | 1-3 |
| `src/app/persons/page.tsx` (+ `loading.tsx`, `error.tsx`) | Server Component | listado + búsqueda + paginación | 1 |
| `src/app/persons/[id]/page.tsx` (+ `not-found.tsx`) | Server Component | ficha básica | 1 |
| `src/app/persons/new/page.tsx`, `src/app/persons/[id]/edit/page.tsx` | Server Component | cargan datos y montan el form | 2 |
| `src/components/persons/person-list.tsx` | Server | lista de `PersonListItem` (props mínimas) | 1 |
| `src/components/persons/person-search.tsx` | Client | input `?q=` (form GET, sin estado derivado) | 1 |
| `src/components/persons/person-details.tsx` | Server | definición de los campos de la ficha | 1 |
| `src/components/persons/person-form.tsx` | Client | formulario alta/edición (fetch + errores por campo) | 2 |
| `src/components/persons/partial-date-field.tsx` | Client | precisión → fecha/año → nota | 2 |
| `src/components/persons/delete-person-button.tsx` | Client | confirmación + `DELETE` + manejo 409 | 3 |
| `src/components/ui/{button,link-button,text-field,select-field,textarea-field,pagination,alert}.tsx` | primitivas | según se necesiten en cada fase | 1-3 |
| `scripts/seed.ts` | script | upsert del usuario dev + ~8 personas inventadas | 1 |
| `__tests__/helpers/db-mock.ts`, `__tests__/helpers/request.ts` | test | Proxy encadenable de Drizzle; `jsonRequest`, `buildSession` | 1 |

### Schema / migración (fase 1)

- Índice `persons_family_given_name_idx` sobre `(family_name, given_name) WHERE deleted_at IS NULL`
  en `src/db/schema/persons.ts`; migración con `pnpm run db:generate` tras
  `git fetch origin main && git rebase origin/main`. Sin columnas nuevas.

### Validadores Zod (fase 2)

- `createPersonSchema` (`.strict()`): `givenName`, `familyName` (trim, vacío→null),
  `nameStatus` (default `known`), `sex` (nullable), `isLiving` (`true|false|null`),
  `inTree` (default `true`), por evento `birth*`/`death*`: `{date, datePrecision, dateNote,
  place}`, `reviewStatus` (default `ok`), `notes`. Fechas `YYYY-MM-DD`; `year`/`approx` exigen
  `AAAA-01-01`.
- `checkPersonRules(input)`: nombre conocido con al menos una parte; precisión ↔ fecha;
  fallecimiento ≥ nacimiento (año, o fecha completa si ambas `exact`). Se aplica con
  `superRefine` en create y sobre `{ ...current, ...patch }` en PATCH.
- `updatePersonSchema = partialWithoutDefaults(createPersonBaseSchema).strict()`.
- Mensajes de issue = claves i18n (`persons.validation.*`); el form las traduce con
  `useTranslations`, nunca muestra el texto crudo de Zod.

### i18n (`messages/es.json`, `persons.*`)

`persons.list.{title,searchLabel,searchSubmit,empty,emptyAction,loading,error,newPerson}`,
`persons.detail.{title,edit,notFound}`, `persons.form.{createTitle,editTitle,submit,submitting,cancel,deathSuggestsNotLiving}`,
`persons.fields.*` (una por campo), `persons.enums.{nameStatus,sex,isLiving,datePrecision,reviewStatus}.*`,
`persons.displayName.{unknown,doubtfulMark}`, `persons.validation.*` (una por regla),
`persons.delete.{button,confirmTitle,confirmBody,confirm,hasRelationships,error}`,
`common.pagination.{previous,next,pageOf}`, `common.errors.{generic,retry}`.

### Tests (`__tests__/unit/`)

`partial-date.test.ts`, `display-name.test.ts`, `person-dto.test.ts`,
`list-persons-query.test.ts`, `person-validators.test.ts`, `persons-route.test.ts`,
`persons-id-route.test.ts` (casos detallados en cada fase).

## 🪜 Fases

### Fase 1 — Lectura: seed, listado con búsqueda y ficha

Deja algo visible: tras `pnpm run db:seed`, `/persons` lista personas de ejemplo, busca por
nombre, pagina y abre la ficha. API `GET` operativa.

- [x] `scripts/seed.ts`: upsert (`onConflictDoNothing`) del usuario dev con el id del stub y
      email inventado, más ~8 personas inventadas que cubran precisiones de fecha, `unknown`,
      `doubtful`, una `in_tree = false`. Script `db:seed` en `package.json` (session pooler,
      como `db:migrate`).
- [x] Índice `persons_family_given_name_idx` en el schema + `pnpm run db:generate` +
      `pnpm run db:migrate` (rebase antes de generar). El repo no tiene remoto: no hubo
      `fetch`/`rebase`. Migración `1796850642_special_talisman.sql`, aplicada y verificada en
      `pg_indexes`.
- [x] `src/lib/partial-date.ts` (formateo `exact`/`year`/`~approx`/`unknown` y conversión a
      input de formulario).
- [x] `src/lib/persons/display-name.ts` y `src/lib/persons/dto.ts` (`toPersonDto`, sin
      `ownerId` ni `deletedAt`).
- [x] `src/lib/persons/list-query.ts` + `src/lib/persons/queries.ts` (`listPersons` con
      `deleted_at IS NULL`, `inTree` por defecto `true`, `ilike` sobre ambos nombres, orden
      `family_name, given_name NULLS LAST`, `count` para `total`, columnas mínimas;
      `getPerson` filtrando borradas).
- [x] `GET /api/v1/persons` y `GET /api/v1/persons/:id` con `withAuth`.
- [x] UI: `src/app/persons/page.tsx` (lee `searchParams`, llama a `queries` directamente),
      `loading.tsx`, `error.tsx`, estado vacío con CTA; `src/app/persons/[id]/page.tsx` +
      `not-found.tsx`; componentes `person-list`, `person-search`, `person-details`;
      primitivas `link-button`, `text-field`, `pagination`, `alert`. Enlace a `/persons` desde
      `src/app/page.tsx`.
- [x] i18n: `persons.list.*`, `persons.detail.*`, `persons.fields.*`, `persons.enums.*`,
      `persons.displayName.*`, `common.pagination.*`, `common.errors.*`.
- [x] Tests:
  - `__tests__/helpers/db-mock.ts` (Proxy encadenable; cada test fija el resultado del select)
    y `__tests__/helpers/request.ts`.
  - `partial-date.test.ts`: cada precisión, `approx` con `~`, `unknown` sin fecha, año inválido.
  - `display-name.test.ts`: `known` con una/dos partes, `unknown`, `doubtful`.
  - `person-dto.test.ts`: no expone `ownerId`/`deletedAt`.
  - `list-persons-query.test.ts`: `q` recortado, `inTree` `true/false/ausente`, valor inválido.
  - `persons-route.test.ts` (GET): `401` sin sesión, `400` query inválida, `200` con
    envelope paginado.
  - `persons-id-route.test.ts` (GET): `401`, `404` inexistente/borrada, `200`.
- [x] Docs: `docs/features/persons.md` (decisiones resueltas, `Estado: in progress`, API GET,
      i18n parcial); `docs/architecture/data-model.md` (índice nuevo); `docs/design/components.md`
      (primitivas y composiciones creadas); `docs/architecture/config-env.md` y `README.md`
      (`db:seed`); changelog `docs/changelog/2026/<fecha>.md`; `docs/README.md` si cambia el índice.

#### Calidad

- Capas: `page.tsx` = Server Component que llama a `src/lib/persons/queries.ts` (datos);
  route handlers = edge delgado (Zod + `withAuth` + queries + `toPersonDto`); `partial-date`,
  `display-name`, `dto`, `list-query` = core puro sin Drizzle.
- Tipos fuente: `PersonRow = typeof persons.$inferSelect`; `PersonListItem = Pick<...>` del
  select; `ListPersonsQuery = z.infer<typeof listPersonsQuerySchema>`; `PersonDto` derivado
  de `PersonRow` con `Omit`.
- `"use client"` solo en `person-search` (y `error.tsx`, que Next exige cliente). La lista
  recibe `{ id, displayName, birthYear, deathYear, inTree }`, no la fila entera.
- Sin N+1: listado + `count` en dos queries fijas (o `count(*) over()`), nunca por fila.
- Riesgo: `queries.ts` crecerá en fases 2-3; si se acerca a 300 líneas, separar
  `queries-read.ts`/`queries-write.ts`.
- Excepciones de lint previstas: ninguna.

- [x] Ejecutar `pnpm run format`, `pnpm run lint` y `pnpm run typecheck`; corregir si hay fallos
      (más `pnpm run test`).
- [x] ~~Preguntar si se quiere revisar~~: omitido, el usuario pidió ejecutar el plan completo sin pausas.

### Fase 2 — Alta y edición

Formulario compartido de alta/edición y `POST`/`PATCH`, con reglas que cruzan campos.

- [x] `src/lib/persons/validators.ts`: `createPersonSchema`, `updatePersonSchema`
      (`partialWithoutDefaults` + `.strict()`), `checkPersonRules`; mensajes = claves i18n.
- [x] `src/lib/persons/errors.ts` (`PersonNotFoundError`) y
      `src/lib/persons/to-api-response.ts` (dominio → 404; resto → `mapDbError`).
- [x] `queries.ts`: `createPerson(input, ownerId)` y `updatePerson(id, patch)`; el PATCH lee
      la fila activa, mezcla, valida `checkPersonRules` y actualiza en una
      `db.transaction` con `SELECT ... FOR UPDATE`.
- [x] `POST /api/v1/persons` y `PATCH /api/v1/persons/:id`.
- [x] UI: `src/app/persons/new/page.tsx`, `src/app/persons/[id]/edit/page.tsx`;
      `person-form.tsx` (validación cliente con el mismo schema, errores junto al campo con
      `aria-describedby`, botón deshabilitado mientras envía, aviso "fallecimiento → marcar
      no viva" sin cambiarlo solo, `router.push` a la ficha + `router.refresh()`);
      `partial-date-field.tsx`; primitivas `button`, `select-field`, `textarea-field`.
      Botones "Nueva persona" (listado) y "Editar" (ficha).
- [x] i18n: `persons.form.*`, `persons.validation.*`.
- [x] Tests:
  - `person-validators.test.ts`: válido + inválido por regla (nombre conocido sin nombre,
    precisión sin fecha, fecha sin precisión, `year` con día ≠ 01-01, fallecimiento antes del
    nacimiento por año y por fecha exacta, campos prohibidos `ownerId`/`id`/`deletedAt`);
    `updatePersonSchema` no inyecta defaults; PATCH válido solo al mezclar con el registro actual
    y PATCH inválido solo al mezclar.
  - `persons-route.test.ts` (POST): `401`, `400` body inválido, `201` con `ownerId` de sesión,
    `500 DB_ERROR` mapeado.
  - `persons-id-route.test.ts` (PATCH): `401`, `400`, `404` inexistente/borrada, `400` por
    regla cruzada tras mezclar, `200`.
- [x] Docs: `docs/features/persons.md` (API POST/PATCH, reglas, i18n), `docs/design/components.md`
      (form y primitivas nuevas), changelog.

#### Calidad

- Capas: validators/rules = core puro (importable desde el form cliente: solo Zod);
  `queries.ts` = datos; `to-api-response.ts` = edge; form = Client Component hoja; las
  páginas `new`/`edit` son Server Components que pasan `PersonFormValues` mínimos.
- Tipos fuente: `CreatePersonInput = z.infer<typeof createPersonSchema>`,
  `UpdatePersonInput = z.infer<typeof updatePersonSchema>`; estado de envío del form como
  unión discriminada `{ status: "idle" | "submitting" } | { status: "error", code, fieldErrors }`.
- Riesgos: `person-form.tsx` puede pasar de 300 líneas o ~7 props → dividir en secciones
  (`name-fields`, `life-events-fields`, `meta-fields`); complejidad de `checkPersonRules` →
  una función por regla.
- Formato de fecha: un `year` siempre se guarda `AAAA-01-01` (conversión en `partial-date.ts`).
- Excepciones de lint previstas: ninguna.

- [x] Ejecutar `pnpm run format`, `pnpm run lint` y `pnpm run typecheck`; corregir si hay fallos
      (más `pnpm run test`).
- [x] ~~Preguntar si se quiere revisar~~: omitido, el usuario pidió ejecutar el plan completo sin pausas.

### Fase 3 — Borrado lógico y cierre

`DELETE` con bloqueo por vínculos activos y cierre de la feature.

- [x] `AGENTS.md > Error taxonomy`: fila `HAS_RELATIONSHIPS | 409`.
- [x] `errors.ts`: `PersonHasRelationshipsError`; `to-api-response.ts` lo mapea a
      `apiError("HAS_RELATIONSHIPS", …, 409)`.
- [x] `queries.ts`: `softDeletePerson(id)` en `db.transaction`: bloquea la fila
      (`FOR UPDATE`), comprueba existencia de `parent_child` (como padre o hijo) y
      `partnerships` (A o B) activos con `EXISTS`/`limit 1`, y marca `deleted_at = now()`.
- [x] `DELETE /api/v1/persons/:id`.
- [x] UI: `delete-person-button.tsx` en la ficha (diálogo de confirmación nativo `<dialog>`,
      `409` → mensaje `persons.delete.hasRelationships`, éxito → `/persons` + refresh).
- [x] i18n: `persons.delete.*`.
- [x] Tests (`persons-id-route.test.ts`, DELETE): `401`, `404` inexistente/borrada,
      `409 HAS_RELATIONSHIPS` con `parent_child` y con `partnerships`, `204`; tras borrar,
      `GET` devuelve `404` y el listado no la incluye.
- [x] Docs: `docs/features/persons.md` → `Estado: shipped`, criterios de aceptación marcados,
      TODOs cerrados; `docs/architecture/data-model.md` (cierra el pendiente de "borrado en
      cascada lógica"); `docs/plans/roadmap.md` solo si el usuario lo pide; changelog; marcar
      este plan como completado.
- [x] Ship check: `pnpm run format:check`, `pnpm run test`, `pnpm run build`.

#### Calidad

- Capas: regla de borrado en `queries.ts` (datos, transacción); el handler solo mapea el
  resultado; el botón es la única hoja cliente nueva.
- Tipos: `PersonHasRelationshipsError` como clase de dominio; sin strings sueltos.
- Riesgo: condición de carrera (alguien crea un vínculo mientras se borra) → mitigada por el
  bloqueo de fila; los vínculos aún no tienen alta en UI, pero la regla queda lista para
  la feature de vínculos.
- No toca `api-helpers.ts` ni `patch.ts`: no hace falta `test:coverage` salvo que cambie el
  mapper de `db-error.ts`.
- Excepciones de lint previstas: ninguna.

- [x] Ejecutar `pnpm run format`, `pnpm run lint` y `pnpm run typecheck`; corregir si hay fallos.
- [x] ~~Preguntar si se quiere revisar~~: omitido, el usuario pidió ejecutar el plan completo sin pausas.

## ✅ Ejecución y verificación

Verificado el 2026-12-09, tras las tres fases:

- `pnpm run format`, `pnpm run lint` y `pnpm run typecheck`: sin errores.
- `pnpm run test`: 15 archivos, 135 tests en verde.
- `pnpm run test:coverage`: 100% en `api-helpers.ts`, `db-error.ts`, `patch.ts` y
  `persons/to-api-response.ts`.
- `pnpm run build`: compila las rutas `/persons`, `/persons/new`, `/persons/[id]`,
  `/persons/[id]/edit`, `/api/v1/persons` y `/api/v1/persons/[id]`.
- `pnpm run db:migrate` aplicado; `pnpm run db:seed` insertó 8 personas inventadas, y una segunda
  ejecución las omitió (idempotente).

Desviaciones respecto al plan:

- `PersonSearch` es un Server Component (formulario `GET` nativo, funciona sin JavaScript), no un
  Client Component.
- El payload de la API es plano (`birthDate`, `birthDatePrecision`…, como las columnas). El
  formulario envía siempre todos los campos, también en `PATCH`.
- Módulos extra para respetar una responsabilidad por módulo: `src/db/schema/enums.ts`,
  `src/lib/persons/{rules,validation-keys,form-values,api-client,enums}.ts`,
  `src/lib/request-body.ts`, `src/components/ui/{form-field,button-styles}.ts(x)`,
  `src/components/persons/{person-name,partial-date-text,session-required,person-form-sections}.tsx`.
- `src/lib/patch.ts` cambió solo en tipos (esquema tipado por campo); se corrió `test:coverage`.
- `to-api-response.ts` se añadió al umbral del 100% de `vitest.config.ts` (es el mapper de
  errores de dominio).

Aceptación pendiente:

- Revisión manual de la UI en navegador (`pnpm run dev`): flujo completo, claro y oscuro, móvil
  y teclado. No se levantó la app.
- El bloqueo `FOR UPDATE` no está cubierto por un test de integración contra Postgres.

## ⏭️ Próximo paso

Revisar la UI en navegador y, después, planificar la feature de vínculos padre/madre-hijo
(Milestone 3).
