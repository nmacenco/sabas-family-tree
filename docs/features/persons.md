# Feature: persons

> Estado: draft · Última actualización: 2026-12-09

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
- Borrado lógico (`deleted_at`).

No-goals (van en otras features del [roadmap](../plans/roadmap.md)):

- Padres, hijos, hermanos y parejas: features de vínculos, parejas y ficha con familia.
- Alta de cónyuges externos (`in_tree = false`): se crean desde la feature de parejas. Aquí
  solo se muestran y editan si ya existen.
- Restaurar borrados (papelera), cola de revisión y filtros avanzados: Milestone 4.
- Fotos, historial de cambios, importación: Milestone 5 o fuera de alcance.
- Control de edición concurrente: en v1 gana la última escritura (ver Riesgos).

## Decisiones abiertas

Requieren confirmación antes de escribir el plan. Entre paréntesis, la propuesta.

1. **Borrar una persona con vínculos activos** (cierra el pendiente «borrado en cascada lógica»
   de `data-model.md`). Propuesta: **bloquear** con `409` y un código nuevo
   `HAS_RELATIONSHIPS`, que hay que añadir a la taxonomía de `AGENTS.md`. Primero se quitan sus
   vínculos y luego la persona. Alternativa descartada: borrar en cascada los vínculos, que
   deja huecos en el árbol sin que el usuario lo vea.
2. **Usuario de desarrollo para `owner_id`.** `owner_id` es FK obligatoria a `users`, y la tabla
   `users` está vacía. El stub de `getSession()` devuelve un id fijo. Propuesta: crear
   `scripts/seed.ts` (idempotente, datos inventados) que inserte ese usuario, más algunas
   personas de ejemplo. Sin esto, cualquier alta falla con FK.
3. **Mutaciones por route handlers REST o por server actions.** Propuesta: **route handlers**
   en `/api/v1/persons`, porque `withAuth`, el envelope y la taxonomía de errores ya existen
   para ellos y los tests de `AGENTS.md > Testing Minimums` están pensados para ellos. Los
   formularios (client components) llaman a la API con `fetch`.

## Architecture / Flow

```
Lectura:   page (Server Component) → getSession() → src/lib/persons/queries.ts → db
Escritura: form ("use client") → fetch /api/v1/persons[/id] → withAuth → Zod → queries → db
```

Archivos previstos:

| Archivo | Rol |
| --- | --- |
| `src/app/persons/page.tsx` | Listado + búsqueda (`?q=`, `?page=`). |
| `src/app/persons/new/page.tsx` | Alta. |
| `src/app/persons/[id]/page.tsx` | Ficha básica. 404 si no existe o está borrada. |
| `src/app/persons/[id]/edit/page.tsx` | Edición. |
| `src/app/api/v1/persons/route.ts` | `GET` listado, `POST` alta. |
| `src/app/api/v1/persons/[id]/route.ts` | `GET`, `PATCH`, `DELETE`. |
| `src/lib/persons/validators.ts` | Esquemas Zod de create/update. |
| `src/lib/persons/queries.ts` | Acceso a datos (list, get, create, update, softDelete). |
| `src/lib/partial-date.ts` | Funciones puras: fecha parcial ↔ entrada de formulario, formateo. |
| `src/lib/persons/display-name.ts` | Nombre visible calculado (no se almacena). |
| `src/components/persons/person-form.tsx` | Formulario compartido alta/edición. |
| `src/components/ui/*` | Primitivas que hagan falta (botón, campo, select). Se registran en `docs/design/components.md`. |

Reglas de negocio:

- **Nombre:** si `name_status = known`, hace falta `given_name` o `family_name` (también hay
  `CHECK` en la base). Con `unknown`, los dos pueden ir vacíos. El nombre visible se calcula:
  `given_name family_name`. Con `unknown` se muestra «Nombre desconocido» y con `doubtful`
  se añade una marca de duda.
- **Fechas parciales** ([ADR](../decisions/2026-12-08-partial-dates.md)): el formulario pide la
  precisión primero. `exact` pide una fecha completa; `year` y `approx` piden solo el año, que se
  guarda como `AAAA-01-01`; `unknown` no pide fecha. La nota es libre. Se muestra el año cuando
  la precisión no es `exact`, con `~` delante si es `approx`.
- **Coherencia de fechas:** si hay nacimiento y fallecimiento, el año de fallecimiento no puede
  ser anterior al de nacimiento. Con precisión `exact` en las dos, se compara la fecha completa.
- **Fallecimiento implica no viva:** si se registra fecha o lugar de fallecimiento e
  `is_living` no es `false`, el formulario propone marcar `is_living = false`; no se cambia
  solo.
- **`is_living`** tiene tres valores en la interfaz: sí, no, no se sabe (`null`). Según el
  [ADR de privacidad](../decisions/2026-12-08-access-and-living-persons-privacy.md), `null`
  cuenta como viva.
- **Privacidad:** en v1 toda lectura requiere sesión y todos los roles ven el árbol completo,
  así que no se oculta ningún campo. La serialización pasa por una única función (`toPersonDto`)
  para que la ocultación de fechas y lugares de personas vivas se añada en un solo sitio cuando
  exista acceso sin sesión.
- **Listado:** solo filas con `deleted_at IS NULL`. Por defecto muestra solo `in_tree = true`.
  Orden: `family_name`, `given_name` (nulos al final). Búsqueda: `ilike` sobre `given_name` y
  `family_name`.
- **PATCH:** el esquema se deriva con `partialWithoutDefaults`. Las reglas que cruzan campos
  (precisión ↔ fecha, nombre conocido, coherencia de fechas) se validan sobre el resultado de
  mezclar el registro actual con el parche, no solo sobre el parche.

## API

Todas requieren sesión (`withAuth`). Envelope y errores según `AGENTS.md > API Conventions`.

| Método | Ruta | Auth | Body / Query | Respuesta |
| --- | --- | --- | --- | --- |
| `GET` | `/api/v1/persons` | sí | `?q=&page=&limit=&inTree=` | `200` lista paginada |
| `POST` | `/api/v1/persons` | sí | `createPersonSchema` | `201` persona · `400` |
| `GET` | `/api/v1/persons/:id` | sí | — | `200` · `404` |
| `PATCH` | `/api/v1/persons/:id` | sí | `updatePersonSchema` | `200` · `400` · `404` |
| `DELETE` | `/api/v1/persons/:id` | sí | — | `204` · `404` · `409 HAS_RELATIONSHIPS` (decisión 1) |

`owner_id` se toma de `session.user.id`; el body no puede fijarlo. Tampoco `id`, `created_at`,
`updated_at` ni `deleted_at`.

## Data model

Usa la tabla `persons` tal como está en [data-model.md](../architecture/data-model.md); no añade
columnas. Cambio previsto:

- Índice `persons_family_given_name_idx` sobre `(family_name, given_name) WHERE deleted_at IS NULL`
  para el orden del listado (`AGENTS.md`: indexar columnas de `ORDER BY`). La búsqueda
  `ilike '%q%'` no usa índice; con el volumen de una familia (cientos o pocos miles de filas) es
  aceptable. Si crece, se evalúa `pg_trgm`.
- El borrado consulta `parent_child` y `partnerships` activos de la persona (decisión 1).

## i18n

Claves previstas en `messages/es.json` bajo `persons.*`: títulos de página, etiquetas de cada
campo, opciones de enums (`nameStatus`, `sex`, `isLiving`, `datePrecision`, `reviewStatus`),
estados vacío/cargando/error, confirmación de borrado, mensajes de validación por regla y el
texto «Nombre desconocido». Se listan aquí al implementar.

## Tests

Archivos previstos en `__tests__/unit/`:

- `partial-date.test.ts`: conversión y formateo para cada precisión; año inválido; `approx`
  con `~`; `unknown` sin fecha.
- `display-name.test.ts`: `known` con uno o dos nombres, `unknown`, `doubtful`.
- `person-validators.test.ts`: un caso válido y uno inválido por regla (nombre conocido sin
  nombre, precisión sin fecha, fecha sin precisión, fallecimiento antes del nacimiento, campos
  prohibidos en el body); PATCH que solo es válido al mezclarlo con el registro actual.
- `persons-route.test.ts` y `persons-id-route.test.ts`: `401` sin sesión, `400` body inválido,
  `404` inexistente o borrada, `409` borrado con vínculos, `201`/`200`/`204` felices; listado
  excluye borradas. DB mockeada con el Proxy encadenable de `AGENTS.md`.

Criterios de aceptación:

- [ ] Un miembro puede crear, encontrar por nombre, ver, editar y borrar una persona.
- [ ] Ninguna persona borrada aparece en el listado ni en la ficha.
- [ ] Una fecha `year` se guarda como `AAAA-01-01` y se muestra solo como año.
- [ ] Ningún literal visible fuera de `messages/es.json`; solo tokens semánticos.
- [ ] Formularios según `docs/design/ux.md` (etiquetas, errores junto al campo, botón
  deshabilitado mientras envía, estados vacío/cargando/error).

## Riesgos

- **Última escritura gana:** dos personas editando la misma ficha se pisan. Aceptable con pocos
  editores; si molesta, se añade control por `updated_at` (precondición en el PATCH).
- **Datos reales antes de auth real:** el stub de sesión deja entrar a cualquiera. No cargar
  datos de familiares reales hasta la feature de auth (ver roadmap).

## TODOs

- [ ] Confirmar las tres decisiones abiertas.
- [ ] Escribir `docs/plans/persons.md` con fases.
- [ ] Al implementar: completar i18n, marcar `Estado: shipped` y actualizar `data-model.md`
  con el índice nuevo.
