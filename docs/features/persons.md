# Feature: persons

> Estado: shipped · Última actualización: 2026-12-20 · Plan: [persons](../plans/persons.md)

## Scope / Purpose

Permite a los miembros de la familia **registrar y mantener las personas del árbol**: darlas de
alta, encontrarlas, ver sus datos, corregirlos y retirarlas. Es la base de todas las demás
features: vínculos, parejas, ficha con familia y visualización necesitan personas.

Incluye:

- Alta de persona con nombre, estado del nombre, sexo, si vive, fechas parciales y lugares de
  nacimiento y fallecimiento, estado de revisión y notas.
- Listado paginado de personas activas, con búsqueda por nombre.
- Ficha básica: los datos de la persona, sin familia.
- Edición de cualquier campo.
- Borrado lógico (`deleted_at`), bloqueado si la persona tiene vínculos activos.

No-goals (van en otras features del [roadmap](../plans/roadmap.md)):

- Padres, hijos, hermanos y parejas: features de vínculos, parejas y ficha con familia.
- Alta de cónyuges externos (`in_tree = false`) desde la feature de parejas. Aquí se pueden
  marcar como externos en el formulario y se listan con `?inTree=false`.
- Restaurar borrados (papelera), cola de revisión y filtros avanzados: Milestone 4.
- Fotos, historial de cambios, importación: Milestone 5 o fuera de alcance.
- Control de edición concurrente: en v1 gana la última escritura (ver Riesgos).

## Decisiones (resueltas el 2026-12-09)

1. **Borrar una persona con vínculos activos:** se **bloquea** con `409 HAS_RELATIONSHIPS`
   (código añadido a la taxonomía de `AGENTS.md`). Primero se quitan sus vínculos y luego la
   persona. Se descartó la cascada lógica: deja huecos en el árbol sin que el usuario lo vea.
2. **Usuario de desarrollo para `owner_id`:** `scripts/seed.ts` (`pnpm run db:seed`) inserta el
   usuario fijo del stub (`DEV_USER_ID` en `src/lib/auth.ts`) y 8 personas inventadas. Es
   idempotente: si el usuario ya tiene personas, no inserta más.
3. **Mutaciones:** route handlers REST en `/api/v1/persons`. Los formularios (client
   components) llaman a la API con `fetch` y después `router.push` + `router.refresh()`.

## Architecture / Flow

```
Lectura:   page (Server Component) → getSession() → src/lib/persons/queries.ts → db
Escritura: form ("use client") → src/lib/persons/api-client.ts → fetch /api/v1/persons[/id]
           → withAuth → Zod → queries → db
```

| Archivo | Rol |
| --- | --- |
| `src/app/persons/page.tsx` | Listado + búsqueda (`?q=`, `?inTree=`, `?page=`). Estado vacío con CTA. |
| `src/app/persons/loading.tsx`, `error.tsx` | Estados de carga y error de la sección. |
| `src/app/persons/new/page.tsx` | Alta. |
| `src/app/persons/[id]/page.tsx` (+ `not-found.tsx`) | Ficha básica con editar y borrar. 404 si no existe o está borrada. |
| `src/app/persons/[id]/edit/page.tsx` | Edición. |
| `src/app/api/v1/persons/route.ts` | `GET` listado, `POST` alta. |
| `src/app/api/v1/persons/[id]/route.ts` | `GET`, `PATCH`, `DELETE`. |
| `src/db/schema/enums.ts` | Listas de enums (fuente única; sin dependencias). |
| `src/lib/partial-date.ts` | Fechas parciales: validación, formateo, conversión de formulario, orden. |
| `src/lib/persons/display-name.ts` | Nombre visible calculado (no se almacena). |
| `src/lib/persons/dto.ts` | `toPersonDto` (única serialización) y `toPersonListItem`. |
| `src/lib/persons/list-query.ts` | Zod de `q`/`inTree`, escape de `LIKE`, hrefs de paginación. |
| `src/lib/persons/rules.ts` | Reglas que cruzan campos (`checkPersonRules`). |
| `src/lib/persons/validators.ts` | `createPersonSchema`, `updatePersonSchema`. |
| `src/lib/persons/validation-keys.ts` | Mensajes de validación como claves i18n. |
| `src/lib/persons/queries.ts` | `listPersons`, `getPerson`, `createPerson`, `updatePerson`, `softDeletePerson`. |
| `src/lib/persons/errors.ts` | Errores de dominio (`PersonNotFoundError`, `PersonValidationError`, `PersonHasRelationshipsError`). |
| `src/lib/persons/to-api-response.ts` | Edge: errores de dominio → taxonomía (100% coverage). |
| `src/lib/persons/form-values.ts` | Persona ⇄ estado del formulario ⇄ payload. |
| `src/lib/persons/api-client.ts` | Llamadas `fetch` del navegador, respuesta validada con Zod. |
| `src/lib/persons/enums.ts` | Reexporta los enums para la UI (que no puede importar `@/db/*`). |
| `src/lib/request-body.ts` | `readJsonBody`: JSON mal formado → `400`, no `500`. |
| `src/components/persons/*` | Ver [components.md](../design/components.md). |

Reglas de negocio:

- **Nombre:** si `name_status = known`, hace falta `given_name` o `family_name` (también hay
  `CHECK` en la base). Con `unknown`, los dos pueden ir vacíos. El nombre visible se calcula:
  `given_name family_name`. Con `unknown` se muestra «Nombre desconocido» y con `doubtful`
  se añade «(nombre dudoso)».
- **Textos:** se recortan; un texto vacío se guarda como `null`. Máximos: nombre y apellidos
  200, lugares 200, notas de fecha 500, notas 5000.
- **Fechas parciales** ([ADR](../decisions/2026-12-08-partial-dates.md)): el formulario pide la
  precisión primero. `exact` pide una fecha completa (fecha de calendario real); `year` y
  `approx` piden solo el año, que se guarda como `AAAA-01-01`; `unknown` no admite fecha. La
  nota es libre. En el listado se muestra el año, con `~` delante si es `approx`; en la ficha,
  la fecha completa si es `exact`.
- **Coherencia de fechas:** si hay nacimiento y fallecimiento, el año de fallecimiento no puede
  ser anterior al de nacimiento. Con precisión `exact` en las dos, se compara la fecha completa.
- **Fallecimiento implica no viva:** si hay fecha o lugar de fallecimiento e `is_living` no es
  `false`, el formulario muestra un aviso con el botón «Marcar como fallecida»; no se cambia
  solo.
- **`is_living`** tiene tres valores en la interfaz: sí, no, no se sabe (`null`). Según el
  [ADR de privacidad](../decisions/2026-12-08-access-and-living-persons-privacy.md), `null`
  cuenta como viva.
- **Privacidad:** en v1 toda lectura requiere sesión (las páginas muestran un aviso sin sesión)
  y todos los roles ven el árbol completo. La serialización pasa por `toPersonDto`, que no
  expone `ownerId` ni `deletedAt`; la ocultación de fechas y lugares de personas vivas se
  añadirá ahí cuando exista acceso sin sesión.
- **Listado:** solo filas con `deleted_at IS NULL`. Por defecto solo `in_tree = true`
  (`?inTree=false` lista los externos). Orden: `family_name`, `given_name` (nulos al final),
  `id`. Búsqueda: `ilike` sobre `concat_ws(' ', given_name, family_name)`, con los comodines
  `%`/`_` escapados. 25 por página (máx. 100 en la API).
- **PATCH:** el esquema se deriva con `partialWithoutDefaults`. Las reglas que cruzan campos se
  validan en `updatePerson` sobre el registro actual (bloqueado con `SELECT … FOR UPDATE`)
  mezclado con el parche. El formulario siempre envía todos los campos.
- **Orden de nacimiento:** si el parche trae la fecha de nacimiento, no puede dejar a un padre
  biológico nacido el mismo año o después que su hijo → `400 birthOrderConflict`
  ([parent-child](parent-child.md)).
- **Borrado:** en una transacción, bloquea la fila y comprueba `parent_child` (como padre o
  hijo) y `partnerships` (como A o B) activos; si hay alguno, `409 HAS_RELATIONSHIPS`.

## API

Todas requieren sesión (`withAuth`). Envelope y errores según `AGENTS.md > API Conventions`.

| Método | Ruta | Body / Query | Respuesta |
| --- | --- | --- | --- |
| `GET` | `/api/v1/persons` | `?q=&page=&limit=&inTree=true\|false` | `200 { items, page, limit, total }` · `400` · `401` |
| `POST` | `/api/v1/persons` | `createPersonSchema` | `201` persona · `400` · `401` · `500 DB_ERROR` |
| `GET` | `/api/v1/persons/:id` | — | `200` persona · `401` · `404` |
| `PATCH` | `/api/v1/persons/:id` | `updatePersonSchema` | `200` persona · `400` · `401` · `404` |
| `DELETE` | `/api/v1/persons/:id` | — | `204` · `401` · `404` · `409 HAS_RELATIONSHIPS` |

- La persona devuelta es `PersonDto` (todas las columnas salvo `ownerId` y `deletedAt`). Los
  `items` del listado son las columnas de `PersonListRow` (id, nombre, estado del nombre,
  fechas con precisión, `inTree`).
- `owner_id` se toma de `session.user.id`. El body es estricto: `id`, `ownerId`, `createdAt`,
  `updatedAt`, `deletedAt` o cualquier clave desconocida → `400`.
- Los `issues` de `VALIDATION_ERROR` llevan `path` y `message`; en los errores de reglas y de
  campos, `message` es una clave i18n (`persons.validation.*`). JSON mal formado → `400`.

## Data model

Usa la tabla `persons` de [data-model.md](../architecture/data-model.md); no añade columnas.

- Índice `persons_family_given_name_idx` sobre `(family_name, given_name) WHERE deleted_at IS NULL`
  para el orden del listado (migración `drizzle/1796850642_special_talisman.sql`). La búsqueda
  `ilike '%q%'` no usa índice; con el volumen de una familia (cientos o pocos miles de filas) es
  aceptable. Si crece, se evalúa `pg_trgm`.
- El borrado consulta `parent_child` y `partnerships` activos de la persona (decisión 1).

## i18n

Claves en `messages/es.json`:

- `persons.list.*`: título, búsqueda, contador (plural ICU), vacío, vacío de búsqueda, CTA,
  marca de externo, rango de años.
- `persons.detail.*`, `persons.displayName.*`, `persons.values.*`.
- `persons.fields.*`: una por campo.
- `persons.enums.{nameStatus,sex,isLiving,inTree,datePrecision,reviewStatus}.*`.
- `persons.form.*`: títulos, secciones, etiquetas de precisión/año, aviso de fallecimiento,
  errores de guardado, botones.
- `persons.validation.*`: `invalid`, `tooLong`, `knownNameRequired`, `dateRequired`,
  `dateNotAllowed`, `invalidDate`, `invalidYear`, `deathBeforeBirth`,
  `birthOrderConflict`.
- `persons.delete.*`: botón, diálogo de confirmación, `hasRelationships`, error.
- `common.loading`, `common.pagination.*`, `common.errors.*`, `home.personsLink`.

## Tests

En `__tests__/unit/` (helpers en `__tests__/helpers/`: Proxy de Drizzle `db-mock.ts`,
`request.ts`, `person-fixtures.ts`, `sql.ts` para renderizar los filtros capturados):

- `partial-date.test.ts`, `display-name.test.ts`, `person-dto.test.ts`,
  `list-persons-query.test.ts`, `person-form-values.test.ts`, `request-body.test.ts`.
- `person-validators.test.ts`: válido e inválido por regla, campos prohibidos, PATCH sin
  defaults, PATCH válido o inválido solo al mezclarlo con el registro actual.
- `person-error-response.test.ts`: mapeo 404/400/409/500 (100% coverage del mapper).
- `persons-route.test.ts` y `persons-id-route.test.ts`: `401`, `400`, `404` (inexistente o
  borrada), `409 HAS_RELATIONSHIPS` (por `parent_child` y por `partnerships`), `201`/`200`/`204`,
  `owner_id` de la sesión, filtro `deleted_at IS NULL`, bloqueo `FOR UPDATE`.

No se testean (deliberado, `AGENTS.md > Testing Minimums`): componentes React, páginas que solo
leen y renderizan, y `api-client.ts` (envoltorio de `fetch`).

Criterios de aceptación:

- [x] Un miembro puede crear, encontrar por nombre, ver, editar y borrar una persona (API
  cubierta por tests; UI compilada en `pnpm run build`).
- [x] Ninguna persona borrada aparece en el listado ni en la ficha (filtro verificado en tests).
- [x] Una fecha `year` se guarda como `AAAA-01-01` y se muestra solo como año.
- [x] Ningún literal visible fuera de `messages/es.json`; solo tokens semánticos (lint).
- [ ] Formularios según `docs/design/ux.md`: implementado (etiquetas, errores junto al campo con
  `aria-describedby`, botón deshabilitado mientras envía, estados vacío/cargando/error);
  **pendiente la revisión manual en navegador** (`pnpm run dev`, claro y oscuro, móvil).

## Riesgos

- **Última escritura gana:** dos personas editando la misma ficha se pisan. Aceptable con pocos
  editores; si molesta, se añade control por `updated_at` (precondición en el PATCH).
- **Datos reales antes de auth real:** el stub de sesión deja entrar a cualquiera. No cargar
  datos de familiares reales hasta la feature de auth (ver roadmap).
- **Concurrencia del borrado y del PATCH:** el `FOR UPDATE` no lo ejercita el mock de Drizzle;
  requiere test de integración contra Postgres (ver `data-model.md > Pendientes`).
- **Borrado frente a alta de vínculos:** el bloqueo de la fila de la persona solo evita la
  carrera si quien enlaza personas también bloquea (`FOR UPDATE`) sus filas. La feature de vínculos
  ya lo hace; sigue siendo requisito para la de parejas.
