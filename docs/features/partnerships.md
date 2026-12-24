# Feature: partnerships

> Estado: shipped · Última actualización: 2026-12-24 · Plan: [partnerships](../plans/partnerships.md)

## Scope / Purpose

Desde la ficha de una persona, un miembro ve sus parejas y registra una unión con otra persona, con
fechas parciales de inicio y fin. Una persona puede tener varias parejas, y un cónyuge puede ser
externo al árbol (`in_tree = false`). Las fechas y notas de una unión se pueden corregir, y la unión
se puede quitar.

No-goals: varias uniones de la misma pareja, tipo de unión (matrimonio, pareja de hecho), lugar de
la unión, cambiar los miembros de una unión, crear la persona dentro del alta, hermanos derivados ([siblings](siblings.md)),
ficha completa con familia, auth real y árbol visual.

## Architecture / Flow

```
Lectura:   page → getSession() → src/lib/partnerships/queries.ts → db
Alta:      LinkPartnerForm ("use client") → api-client.ts → POST /api/v1/partnerships
           → withAuth → Zod → createPartnership (transacción) → db
Edición:   EditPartnershipForm ("use client") → api-client.ts → PATCH /api/v1/partnerships/:id
           → withAuth → Zod → updatePartnership (transacción) → db
Baja:      RemovePartnershipButton ("use client") → api-client.ts → DELETE /api/v1/partnerships/:id
           → withAuth → softDeletePartnership → db
```

| Archivo | Rol |
| --- | --- |
| `src/app/persons/[id]/page.tsx` | Ficha, con la sección Parejas. |
| `src/app/persons/[id]/partnerships/new/page.tsx` | Alta: `?q=&page=`. 404 si la persona no existe. |
| `src/app/persons/[id]/partnerships/[partnershipId]/edit/page.tsx` | Edición. 404 si la persona o la unión no existen, o si la unión no es de esa persona. |
| `src/app/api/v1/partnerships/route.ts` | `POST`. |
| `src/app/api/v1/partnerships/[id]/route.ts` | `PATCH` y `DELETE`. |
| `src/lib/partnerships/rules.ts` | Reglas puras: par canónico, fechas de la unión y conflicto con las vidas de los miembros. |
| `src/lib/partnerships/queries.ts` | `createPartnership`, `updatePartnership`, `softDeletePartnership`, `getPartnerships`, `getPartnershipOfPerson`, `getPartnershipPeriods`. |
| `src/lib/partnerships/{validators,validation-keys,errors,dto,form-values}.ts` | Contrato Zod, claves i18n, errores, serialización y conversión del formulario. |
| `src/lib/partnerships/to-api-response.ts` | Errores de dominio → taxonomía (100% coverage). |
| `src/lib/partnerships/api-client.ts` | Llamadas `fetch` del navegador (`addPartnership`, `editPartnership`, `removePartnership`). |
| `src/hooks/use-partnership-form.ts` | Estado común de los formularios de alta y edición. |
| `src/lib/partnerships/paths.ts` | Rutas de las páginas de alta y edición, y del alta de persona externa. |
| `src/lib/persons/lock-persons.ts` | Bloqueo `FOR UPDATE` de dos personas, compartido con parent-child. |
| `src/lib/persons/candidates.ts` | Búsqueda paginada de candidatos, compartida con parent-child. |
| `src/components/partnerships/*` | Ver [components.md](../design/components.md). |

Reglas al crear, en este orden:

1. Las dos personas son distintas → `400 samePerson`.
2. Cada fecha cuadra con su precisión; solo hay datos de fin si `hasEnded`; el fin no es anterior al
   inicio → `400`.
3. Ambas personas existen y están activas → si no, `404`.
4. El par no tiene ya una unión activa → `409 DUPLICATE`.
5. Ni el inicio ni el fin son anteriores al nacimiento o posteriores al fallecimiento de un miembro →
   `400 beforeBirth` / `afterDeath`.

Para `year` y `approx` se admiten años del 1 al 9999.
Las comparaciones usan `endsBeforeStart`: fecha completa si ambas son `exact` y, si no, solo el
año. El mismo año es válido, `approx` cuenta y una fecha desconocida nunca choca
([ADR](../decisions/2026-12-24-partnership-pair-and-end.md)).

`hasEnded = false` significa «no consta que terminara», no «siguen juntos»: vale también para quien
enviudó. La regla 5 se aplica también al editar el nacimiento o el fallecimiento de una persona
([persons](persons.md)).

La transacción del alta toma el bloqueo del árbol, después las dos personas (`FOR UPDATE`, en orden
de id), busca una unión activa del par, aplica las reglas e inserta con el par ordenado (id menor
primero) y el `owner_id` de la sesión.

**Editar** (`PATCH`) cambia solo las fechas, las notas y el final; las dos personas no se cambian: se
quita la unión y se crea otra. La transacción toma el bloqueo del árbol, después la unión activa
(`FOR UPDATE`) y las dos personas, y aplica las reglas 2 y 5 sobre el registro ya mezclado con el
parche. Un parche vacío devuelve la unión sin escribir. El formulario valida la unión entera y
envía solo los campos que cambiaron desde que se abrió. Al desmarcar el final, también envía
los cambios necesarios para limpiar su fecha, precisión y nota.

**Quitar** es un borrado lógico (`deleted_at`) que pide confirmación, nombra a la pareja y aclara que
las dos personas siguen registradas. No toma el bloqueo del árbol, porque quitar una unión no rompe
ninguna regla. Si otra persona ya la había quitado, la API responde `404` y la ficha la da por
quitada y se actualiza. El mismo par se puede volver a unir después.

Los candidatos incluyen a los externos al árbol y excluyen a la propia persona y a sus parejas
activas. Si el cónyuge no está registrado, el enlace «Nueva persona» abre el alta con «externo al
árbol» ya elegido (`/persons/new?inTree=false`); desde su ficha se añade la unión.

## API

| Método | Ruta | Auth | Body | Respuesta |
| --- | --- | --- | --- | --- |
| `POST` | `/api/v1/partnerships` | sí | `{ personAId, personBId, startDate, startDatePrecision, startDateNote, hasEnded, endDate, endDatePrecision, endDateNote }`, estricto | `201 PartnershipDto` · `400` · `401` · `404` · `409 DUPLICATE` · `500` |
| `PATCH` | `/api/v1/partnerships/:id` | sí | Campos de la unión, parciales y sin defaults; estricto (rechaza los ids) | `200 PartnershipDto` · `400` · `401` · `404` (no existe o ya quitada) · `500` |
| `DELETE` | `/api/v1/partnerships/:id` | sí | — | `204` · `401` · `404` (no existe o ya quitada) · `500` |

Todos los campos de la unión son opcionales; por defecto, precisión `unknown` y `hasEnded = false`.
`POST` admite los ids en cualquier orden. `owner_id` sale de la sesión. Las reglas responden
`400 VALIDATION_ERROR` con el `path` del campo y una clave i18n en `message`; no hay códigos nuevos
en la taxonomía. No hay `GET`: la ficha lee en el servidor.

El cliente confirma el alta solo con un `201` cuyo cuerpo incluye `ok: true`, un identificador y
los dos miembros enviados, en cualquier orden. La edición, con un `200` con el mismo identificador.
Para la baja acepta `204` o un `404` con el código `NOT_FOUND` en el formato de error de la API.

## Data model

Usa `partnerships` de [data-model.md](../architecture/data-model.md). La migración de esta feature
añade `has_ended`, el `CHECK` de orden canónico, el `CHECK` de datos de fin y el índice único parcial
del par activo.

## i18n

`partnerships.{title,empty,add,newTitle,partnerOf,partner,start,end,edit,editLabel,editTitle}`,
`partnerships.hasEnded.{label,no,yes}`, `partnerships.form.*`, `partnerships.validation.*`,
`partnerships.errors.*`, `partnerships.remove.*` y
`persons.validation.{partnershipBeforeBirth,partnershipAfterDeath}`.

## Tests

`partnership-rules`, `partnership-validators`, `partnership-form-values`,
`partnership-error-response`, `partnership-route`, `partnership-id-route` y `partnership-api-client`
en `__tests__/unit/`;
las fechas vitales que contradicen una unión, en `persons-id-route.test.ts`; la búsqueda de
candidatos compartida, en `person-candidates.test.ts`.

Criterios de aceptación:

- [x] La ficha muestra las parejas activas con sus fechas y notas (UI compilada en `pnpm run build`;
  la consulta filtra uniones y personas borradas).
- [x] Se puede añadir una unión, con todas las reglas activas (API y reglas cubiertas por tests).
- [x] Ninguna regla rota llega a insertar (tests de la ruta).
- [x] Editar el nacimiento o el fallecimiento de una persona respeta sus uniones (tests de la ruta).
- [x] Se pueden corregir las fechas y notas de una unión y quitarla (API y reglas sobre el registro
  mezclado cubiertas por tests).
- [ ] Revisión manual en navegador, con claro/oscuro, móvil y teclado.

## Riesgos

- **Edición simultánea:** se conservan los cambios ajenos en campos que el usuario dejó intactos.
  Si dos personas modifican el mismo campo, prevalece la última escritura válida.
- **Concurrencia:** el mock de Drizzle no ejercita los bloqueos, los `CHECK` ni el índice; los tests
  solo comprueban que los bloqueos se piden y en qué orden.
- **Fechas aproximadas:** una fecha `approx` imprecisa puede impedir guardar una unión correcta; hay
  que corregirla antes.
