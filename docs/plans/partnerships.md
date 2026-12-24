# Plan: parejas (`partnerships`)

> Estado: completado (fases 1 y 2, 2026-12-24) · Fecha: 2026-12-20

## 🎯 Objetivo

Desde la ficha de una persona, un miembro ve sus parejas, registra una unión con otra persona (con
fechas parciales de inicio y fin) y puede corregirla o quitarla. Una persona puede tener varias
parejas, y un cónyuge puede ser externo al árbol (`in_tree = false`).

## 👀 Contexto

- Estado actual: la tabla `partnerships` ([schema](../../src/db/schema/partnerships.ts)) está migrada,
  pero nada la escribe ni la muestra. Solo la lee el borrado de personas, que ya responde
  `409 HAS_RELATIONSHIPS` si hay una pareja activa.
- Milestone: [roadmap](roadmap.md) > Milestone 3 > **Parejas**.
- Punto de partida: los vínculos padre/madre-hijo ya están commiteados en `feature/parent-child`
  (`aac2cb8`), que aún no está en `main`. Esta feature los necesita: la rama `feature/partnerships` sale de ahí.
- ADR que aplican:
  [kinship-and-partnership-model](../decisions/2026-12-08-kinship-and-partnership-model.md),
  [partial-dates](../decisions/2026-12-08-partial-dates.md),
  [tree-integrity-validation](../decisions/2026-12-08-tree-integrity-validation.md),
  [record-lifecycle](../decisions/2026-12-08-record-lifecycle.md),
  [tree-write-lock-and-birth-order](../decisions/2026-12-20-tree-write-lock-and-birth-order.md).
- `AGENTS.md`: *API Conventions*, *Error taxonomy*, *Postgres / Drizzle*, *Testing Minimums*,
  *Language Policy*, *Documentation sync*. Además, [code-quality](../architecture/code-quality.md) y
  `docs/design/*`.
- Modelo más cercano: `src/lib/parent-child/`, sus rutas y sus componentes.

### Decisiones tomadas (2026-12-20)

1. **Orden del par:** se guarda primero el id menor. La aplicación ordena los ids y un `CHECK`
   rechaza el orden contrario.
2. **Una sola unión activa por pareja,** con índice único parcial. Una reunión se cuenta en la nota.
3. **Columna `has_ended`.** `false` significa «no consta que terminara», no «siguen juntos», así que
   vale también para quien enviudó. Los datos de fin solo se admiten con `true`.
4. **Las fechas, las notas y el final se editan con `PATCH`.** Las dos personas no se cambian: se
   quita la unión y se crea otra.
5. **Se rechazan todas las fechas incoherentes:** fin anterior al inicio, y unión anterior al
   nacimiento o posterior al fallecimiento de un miembro. También al editar las fechas de la persona.
6. **Cónyuge sin registrar:** enlace siempre visible a «Nueva persona» con «externo al árbol» ya
   elegido. Al guardar se llega a su ficha y desde ahí se añade la unión.
7. **Dos fases.**

### Hallazgos que afectan al diseño

- **Comparación de ids:** Postgres compara texto según el idioma de la base y JavaScript no. El
  `CHECK` usa `COLLATE "C"` para que ambos ordenen siempre igual.
- **`PartialDateField` sirve tal cual:** solo depende de `PartialDateFormValue` y de claves
  `persons.*` genéricas. No se generaliza ni se mueve.
- **Segundo uso real, toca extraer:** la lista de candidatos con radios, la búsqueda paginada de
  candidatos, el bloqueo de dos personas y «primer error de cada campo».
- **Tests existentes:** si `PATCH` de persona trae el fallecimiento, ahora toma también el bloqueo del
  árbol. Con cualquier fecha vital se añade una consulta. Hay que ajustar las colas del mock en
  `persons-id-route.test.ts`.

### No-goals

Varias uniones de la misma pareja, tipo de unión (matrimonio, pareja de hecho), lugar de la unión,
cambiar los miembros, crear la persona dentro del alta, hermanos derivados, ficha completa con familia,
auth real y árbol visual.

## Contratos públicos

### Schema (una migración, solo añade)

En `src/db/schema/partnerships.ts`:

| Elemento | Definición |
| --- | --- |
| `has_ended` | `boolean NOT NULL DEFAULT false` |
| `partnerships_canonical_order` | `CHECK (person_a_id COLLATE "C" < person_b_id COLLATE "C")` |
| `partnerships_end_requires_ended` | `CHECK (has_ended OR (end_date IS NULL AND end_date_note IS NULL))` |
| `partnerships_active_pair_unique` | `UNIQUE (person_a_id, person_b_id) WHERE deleted_at IS NULL` |

Los índices y `CHECK` actuales se conservan.

### Route handlers (con `withAuth`)

| Método | Ruta | Body | Respuestas | Fase |
| --- | --- | --- | --- | --- |
| `POST` | `/api/v1/partnerships` | `{ personAId, personBId, ...unión }` | `201 PartnershipDto` · `400` · `401` · `404` · `409 DUPLICATE` · `500` | 1 |
| `PATCH` | `/api/v1/partnerships/:id` | `unión` parcial | `200 PartnershipDto` · `400` · `401` · `404` · `500` | 2 |
| `DELETE` | `/api/v1/partnerships/:id` | — | `204` · `401` · `404` · `500` | 2 |

- `unión` = `startDate`, `startDatePrecision`, `startDateNote`, `hasEnded`, `endDate`,
  `endDatePrecision`, `endDateNote`. Todos opcionales; por defecto, `unknown` y `false`.
- Los cuerpos son estrictos. `POST` admite los ids en cualquier orden y `PATCH` rechaza los ids.
  `owner_id` sale de la sesión.
- Sin códigos nuevos en la taxonomía. Las reglas responden `400 VALIDATION_ERROR`, con `path` del
  campo y una clave i18n en `message`.
- `PATCH /api/v1/persons/:id` puede responder ahora `400` con
  `persons.validation.partnershipBeforeBirth` (`birthDate`) o `partnershipAfterDeath` (`deathDate`).
- Sin `GET` nuevo: la ficha lee en el servidor.

### Reglas al crear, en orden

1. Las dos personas son distintas → `400 samePerson`.
2. Cada fecha cuadra con su precisión; hay datos de fin solo si `hasEnded`; el fin no es anterior al
   inicio → `400`.
3. Ambas personas existen y están activas → `404`.
4. El par no tiene ya una unión activa → `409 DUPLICATE`.
5. Ni el inicio ni el fin son anteriores al nacimiento o posteriores al fallecimiento de un miembro →
   `400 beforeBirth` / `afterDeath`.

`PATCH` aplica la 2 y la 5 sobre el registro ya mezclado con el parche. Todas las comparaciones usan
`endsBeforeStart`: fecha completa si ambas son `exact`, y si no, solo el año. El mismo año es válido, `approx`
cuenta y una fecha desconocida nunca choca.

### Módulos nuevos

| Archivo | Capa | Responsabilidad | Fase |
| --- | --- | --- | --- |
| `src/lib/partnerships/rules.ts` | core puro | `toCanonicalPair(idA, idB)`, `checkPartnershipRules(union)`, `findLifeConflict(union, life)` | 1 |
| `src/lib/partnerships/validators.ts` | core puro | `createPartnershipSchema`; fase 2, `updatePartnershipSchema` con `partialWithoutDefaults` | 1-2 |
| `src/lib/partnerships/{validation-keys,errors,dto}.ts` | core puro | Claves i18n; errores de dominio; `PartnershipDto` (sin `ownerId`/`deletedAt`) y `PartnerItem` | 1-2 |
| `src/lib/partnerships/form-values.ts` | core puro | Unión ⇄ formulario ⇄ payload. Con `hasEnded = false` envía el fin vacío | 1 |
| `src/lib/partnerships/queries.ts` | datos | `getPartnerships(personId)`, `getPartnershipPeriods(tx, personId)`, `createPartnership`; fase 2, `updatePartnership`, `softDeletePartnership` | 1-2 |
| `src/lib/partnerships/to-api-response.ts` | edge | Errores de dominio → taxonomía; 100% coverage | 1-2 |
| `src/lib/partnerships/api-client.ts` | cliente | `fetch` con respuesta validada | 1-2 |
| `src/app/api/v1/partnerships/route.ts`, `[id]/route.ts` | edge | `POST`; `PATCH` y `DELETE` | 1; 2 |
| `src/app/persons/[id]/partnerships/new/page.tsx` | Server | `?q=&page=`: candidatos y formulario | 1 |
| `src/app/persons/[id]/partnerships/[partnershipId]/edit/page.tsx` | Server | Edición; `404` si la unión no es de esa persona | 2 |
| `src/components/partnerships/partnerships-section.tsx` | Server | Parejas con fechas y notas, estado vacío y acciones | 1-2 |
| `src/components/partnerships/partnership-fields.tsx` | dentro de Client | Inicio, «¿Terminó?» (`SelectField`) y fin | 1 |
| `src/components/partnerships/link-partner-form.tsx` | Client | Elegir persona y enviar el alta | 1 |
| `src/components/partnerships/edit-partnership-form.tsx` | Client | Enviar la edición | 2 |
| `src/components/partnerships/remove-partnership-button.tsx` | Client | Confirmar y quitar | 2 |

### Extracciones y cambios en módulos existentes (fase 1)

- `src/lib/persons/lock-persons.ts`: `lockPersons(tx, ids)`, sacado de `parent-child/queries.ts`.
  Bloquea en orden de id y devuelve también las fechas de fallecimiento.
- `src/lib/persons/candidates.ts`: búsqueda paginada de candidatos, sacada de `relatives/new/page.tsx` y
  `parent-child/candidates.ts`. Cada página aporta sus exclusiones y su `href`.
- `src/components/persons/person-picker.tsx`: radios de candidatos, sacados de `LinkRelativeForm`.
- `src/lib/field-errors.ts`: primer error de cada campo, sacado de `persons/form-values.ts`.
- `persons/rules.ts` y `persons/validators.ts` exportan `partialDateIssue`, `optionalText` y los
  esquemas de fecha parcial. Las parejas reutilizan también las claves `persons.validation.*` de fecha.
- `updatePerson`: si el parche trae nacimiento **o fallecimiento**, toma `lockTreeWrites` antes de
  bloquear la fila y comprueba las uniones de la persona.
- `persons/new/page.tsx`: `?inTree=false` deja elegido «externo al árbol».

### i18n (`messages/es.json`)

`partnerships.{title,empty,add,edit,newTitle,editTitle,start,end}`, `partnerships.hasEnded.*`, `partnerships.form.*`,
`partnerships.validation.{invalid,samePerson,endNotAllowed,endBeforeStart,beforeBirth,afterDeath}`,
`partnerships.errors.{duplicate,notFound,generic}`, `partnerships.remove.*` (fase 2) y
`persons.validation.{partnershipBeforeBirth,partnershipAfterDeath}`.

## 🪜 Fases

### Fase 1 — Ver y añadir parejas

Al terminar, la ficha muestra las parejas con sus fechas y se pueden añadir uniones con todas las
reglas activas, también al editar personas.

- [x] ADR `docs/decisions/<fecha>-partnership-pair-and-end.md`: decisiones 1, 2, 3 y 5. Enlazarlo desde
      `kinship-and-partnership-model`.
- [x] Crear `docs/features/partnerships.md` (`in progress`) antes del código.
- [x] Schema y `pnpm run db:generate`. Revisar que el SQL solo añade. (`drizzle/1798067979_bizarre_energizer.sql`.
      El repo no tiene remoto: el `git fetch origin main && git rebase origin/main` previo no se pudo
      ejecutar.)
- [x] Comprobar con una lectura que `partnerships` está vacía en la base de desarrollo y aplicar
      `pnpm run db:migrate`. Si hay filas, parar y preguntar al usuario. (0 filas; migración aplicada y
      columna, `CHECK` e índice comprobados con una lectura.)
- [x] Extracciones, con los tests de vínculos y personas en verde antes de seguir.
- [x] Core puro: `rules.ts`, `validators.ts`, `validation-keys.ts`, `errors.ts`, `dto.ts`, `form-values.ts`.
- [x] `createPartnership` en una transacción: bloqueo del árbol → personas `FOR UPDATE` → unión activa
      del par → reglas → insert con el par ordenado y el `owner_id` de la sesión.
- [x] `getPartnerships`: una consulta con join a la otra persona, solo filas activas, por fecha de inicio.
- [x] Regla de uniones en `updatePerson`.
- [x] `to-api-response.ts`, su umbral del 100% en `vitest.config.ts`, y `POST /api/v1/partnerships`.
- [x] UI: sección Parejas, página de alta y formulario. Los candidatos excluyen a la propia persona y a
      sus parejas activas. Cubrir sin resultados, enviando, errores por campo y error general. Al
      guardar, volver a la ficha y `router.refresh()`.
- [x] Enlace a «Nueva persona» y `?inTree=false`.
- [x] i18n de la fase.
- [x] Tests:
  - `partnership-rules.test.ts`: orden del par en ambos sentidos; fin sin `hasEnded`; fin antes del
    inicio; antes del nacimiento y después del fallecimiento, por inicio y por fin; mismo año,
    `approx` y desconocida sin conflicto.
  - `partnership-validators.test.ts`: mínimo válido con defaults, misma persona, fecha que no cuadra con
    su precisión, campos prohibidos.
  - `partnership-form-values.test.ts`: ida y vuelta; `hasEnded = false` vacía el fin.
  - `partnership-error-response.test.ts`: cada error de dominio y el error de base.
  - `partnership-route.test.ts`: `401`, `400` (body y reglas), `404`, `409` (regla e índice `23505`),
    `201` con el par ordenado y `ownerId` de la sesión; bloqueo del árbol antes de las filas; no
    inserta si falla una regla.
  - `partnership-api-client.test.ts`: alta confirmada, errores por campo y fallo de red.
  - `persons-id-route.test.ts`: nacimiento y fallecimiento que contradicen una unión; colas ajustadas.
- [x] Docs: `partnerships.md`, `persons.md`, `parent-child.md` (rutas extraídas), `data-model.md` (tabla y
      pendiente de normalización resuelto), `components.md`, índice `docs/README.md` y changelog del día.

#### Calidad

- **Capas:** reglas puras sin Drizzle; consultas sin HTTP; handlers delgados; páginas en servidor.
- **Tipos fuente:** `typeof partnerships.$inferSelect`, `z.infer<typeof createPartnershipSchema>`. Estado
  del formulario como unión discriminada (`idle | submitting | error`).
- **Cliente:** solo `link-partner-form`, con props mínimas (`PersonListItem`).
- **Dependencias:** `persons/queries` importa de `partnerships/queries`, nunca al revés.
- **Riesgos:** las extracciones tocan código recién terminado, por eso van primero y sin cambiar su
  comportamiento. `persons/queries.ts` crece, pero queda lejos de 300 líneas.
- **Excepciones de lint previstas:** ninguna.

- [x] Ejecutar `pnpm run format`, `pnpm run lint` y `pnpm run typecheck`; corregir si hay fallos.
      Además, `pnpm run test:coverage` (toca el edge de seguridad) y `pnpm run build`.
- [x] Preguntar si se quiere revisar los cambios antes de continuar o seguir con la siguiente fase.

### Fase 2 — Editar, quitar y cierre

- [x] `updatePartnership(id, patch)` en una transacción: bloqueo del árbol → unión activa `FOR UPDATE` →
      fechas de ambos miembros → reglas sobre el registro mezclado → update. Un parche vacío devuelve el
      registro sin escribir.
- [x] `softDeletePartnership(id)`: marca `deleted_at` solo si está activa; si no, `404`. Sin bloqueo del
      árbol, porque quitar una unión no rompe ninguna regla.
- [x] `PATCH` y `DELETE /api/v1/partnerships/:id`.
- [x] Página y formulario de edición, que reutilizan `partnership-fields`. Las personas se muestran, pero no se editan.
- [x] `remove-partnership-button.tsx` con `ConfirmDialog`: nombra a la pareja y aclara que solo se quita la
      unión. Enlaces de editar y quitar en cada fila, con etiqueta accesible propia.
- [x] i18n de edición y `partnerships.remove.*`.
- [x] Tests:
  - `partnership-id-route.test.ts`: `401`, `400` (body, ids prohibidos, regla solo al mezclar), `404`
    inexistente o ya quitada, `200` que actualiza solo lo enviado, `204`, filtro `deleted_at IS NULL`, `500`.
  - Ampliar validadores (PATCH sin defaults), mapper y cliente de API.
- [x] Docs: `partnerships.md` a `shipped` con criterios marcados, `components.md`, changelog y este plan
      como completado. `roadmap.md` solo si el usuario lo pide.
- [x] Ship check: `pnpm run format:check`, `pnpm run test:coverage`, `pnpm run build`.

#### Calidad

- **Capas:** mezcla y reglas en el core; los handlers solo traducen.
- **Tipos fuente:** `z.infer<typeof updatePartnershipSchema>`.
- **Cliente:** dos hojas nuevas, el formulario de edición y el botón de quitar.
- **Riesgo:** duplicar lógica entre alta y edición; los campos y la conversión de valores son comunes.
- **Excepciones de lint previstas:** ninguna.

- [x] Ejecutar `pnpm run format`, `pnpm run lint` y `pnpm run typecheck`; corregir si hay fallos.
- [ ] Preguntar si se quiere revisar los cambios antes de continuar o cerrar la feature.

## Verificación de extremo a extremo

Con `pnpm run dev` y las personas inventadas del seed:

1. Añadir una unión y comprobar que aparece en ambas fichas. Repetirla desde la otra ficha: esa persona ya no
   sale como candidata y la API responde `409`.
2. Añadir una segunda pareja a la misma persona, una de ellas externa y creada desde el enlace.
3. Probar fin anterior al inicio, unión antes del nacimiento y después del fallecimiento: cada caso
   muestra su mensaje junto al campo y no guarda nada.
4. Registrar una unión terminada en fecha desconocida y distinguirla de otra sin final.
5. Cambiar el fallecimiento de un miembro a un año anterior a la unión: se rechaza.
6. Editar fechas y notas. Quitar la unión, volver a añadirla y borrar una persona con y sin pareja.
7. Revisar claro/oscuro, móvil y teclado.

**Riesgos residuales:** el mock de Drizzle no ejercita los bloqueos, los `CHECK` ni el índice; los tests
solo comprueban que los bloqueos se piden y en qué orden. Una fecha aproximada imprecisa puede impedir
guardar una unión correcta: hay que corregirla antes.

## Desviaciones y pendientes de la fase 1

- **Módulo extra:** `src/lib/partnerships/paths.ts` con las rutas de la página de alta y del alta de
  persona externa, para no repetirlas entre la ficha y la página.
- **Test extra:** `person-candidates.test.ts`. La paginación salió de `parent-child-candidates.test.ts`,
  que ya no puede importar el módulo sin mockear la base.
- **Estado del formulario:** `idle | submitting | missingSelection | error`. El estado de falta de
  selección se mantiene como en `LinkRelativeForm`.
- **Aceptación pendiente:** revisión manual en navegador (pasos 1-5 y 7 de la verificación de extremo
  a extremo).

## Desviaciones de la fase 2

- **Estado compartido:** `src/hooks/use-partnership-form.ts` y `PartnershipFormAlerts` evitan duplicar
  el estado y los avisos entre el alta y la edición (riesgo señalado en la Calidad de la fase).
- **Lectura para la edición:** `getPartnershipOfPerson`, con el mismo select que `getPartnerships`.
- **Validación en el cliente:** `partnershipUnionSchema` (la unión entera con sus reglas), porque el
  esquema de `PATCH` deja las reglas para el registro mezclado.
- **Errores de regla:** `PartnershipRuleError` lleva una lista de issues, porque al editar puede fallar
  más de una fecha a la vez.
- **Sin cambios en `roadmap.md`:** solo si el usuario lo pide.

## ⏭️ Próximo paso

Revisión manual en navegador (verificación de extremo a extremo, pasos 1-7) y PR de
`feature/partnerships`, que incluye los commits de `feature/parent-child`.
