# Feature: parent-child

> Estado: shipped · Última actualización: 2026-12-24 · Plan: [parent-child](../plans/parent-child.md)

## Scope / Purpose

Permite relacionar personas ya registradas como padre/madre e hijo/a. La ficha muestra los padres
e hijos de la persona, con enlace a cada uno, y permite añadir vínculos en ambos sentidos y
quitarlos.

No-goals: parejas, hermanos derivados (feature [siblings](siblings.md)), editar el tipo de un vínculo (se quita y se añade de nuevo),
crear una persona dentro del formulario de vínculo, edad mínima entre padre e hijo, árbol visual.

## Architecture / Flow

```
Lectura:   page → getSession() → src/lib/parent-child/queries.ts → db
Escritura: form ("use client") → api-client.ts → POST /api/v1/parent-child
           → withAuth → Zod → createParentChild (transacción) → db
Baja:      RemoveLinkButton ("use client") → api-client.ts → DELETE /api/v1/parent-child/:id
           → withAuth → softDeleteParentChild → db
```

| Archivo | Rol |
| --- | --- |
| `src/app/persons/[id]/page.tsx` | Ficha, con las secciones Padres e Hijos. |
| `src/app/persons/[id]/relatives/new/page.tsx` | Alta: `?role=parent\|child&q=&page=`. 404 si el rol no es válido o la persona no existe. |
| `src/app/api/v1/parent-child/route.ts` | `POST`. |
| `src/app/api/v1/parent-child/[id]/route.ts` | `DELETE`. |
| `src/lib/parent-child/rules.ts` | Reglas puras: ciclos, duplicados, máximo de padres, orden de nacimiento. |
| `src/lib/parent-child/queries.ts` | `createParentChild`, `softDeleteParentChild`, `getRelatives`, `getBiologicalRelativeBirths`. |
| `src/lib/parent-child/{validators,validation-keys,errors,dto,role,enums}.ts` | Contrato Zod, claves i18n, errores, serialización, rol del familiar, enum para la UI. |
| `src/lib/parent-child/to-api-response.ts` | Errores de dominio → taxonomía (100% coverage). |
| `src/lib/parent-child/api-client.ts` | Llamadas `fetch` del navegador. |
| `src/lib/parent-child/candidates.ts` | `candidateHref`: enlaces de las páginas de candidatos, con el rol. |
| `src/lib/persons/lock-persons.ts` | Bloqueo `FOR UPDATE` de las dos personas, compartido con parejas. |
| `src/lib/persons/candidates.ts` | Búsqueda paginada de candidatos, compartida con parejas. |
| `src/lib/tree-lock.ts` | Bloqueo único de las escrituras del árbol. |
| `src/components/parent-child/*` | Ver [components.md](../design/components.md). |

Reglas de negocio al crear, en este orden:

1. Una persona no puede ser su propio padre → `400 selfLink`.
2. Las dos personas existen y están activas → si no, `404`.
3. El par no tiene ya un vínculo activo, del tipo que sea → `409 DUPLICATE`.
4. Máximo dos padres `biological` → `400 tooManyBiologicalParents`.
5. Un padre `biological` nació en un año anterior al del hijo. Solo si ambas fechas se conocen; las
   aproximadas cuentan → `400 birthOrderConflict`.
6. El hijo no es antepasado del padre, contando vínculos de cualquier tipo → `400 cycle`.

La regla 5 también se aplica al editar la fecha de nacimiento de una persona
([persons](persons.md)). La transacción toma primero el bloqueo del árbol y después las filas de las
dos personas ([ADR](../decisions/2026-12-20-tree-write-lock-and-birth-order.md)).

Quitar un vínculo es un borrado lógico (`deleted_at`) que pide confirmación y no toca a las personas. No
toma el bloqueo del árbol, porque no puede romper ninguna regla. El mismo par se puede volver a
vincular después. Si otra persona ya lo había quitado, la API responde `404` y la ficha lo da por
quitado y se actualiza.

Los candidatos incluyen a los externos al árbol y excluyen a la propia persona y a las ya vinculadas
en ese rol. La paginación de 25 en 25 permite llegar también a personas sin nombre. Los enlaces
conservan el rol y la búsqueda. Una búsqueda nueva vuelve a la primera página y cambiar de página
reinicia la selección. Si la página ya no existe, se redirige a la última disponible.

## API

| Método | Ruta | Auth | Body | Respuesta |
| --- | --- | --- | --- | --- |
| `POST` | `/api/v1/parent-child` | sí | `{ childId, parentId, kind }`, estricto | `201 ParentChildDto` · `400` · `401` · `404` · `409 DUPLICATE` · `500` |
| `DELETE` | `/api/v1/parent-child/:id` | sí | — | `204` · `401` · `404` (no existe o ya quitado) · `500` |

`owner_id` sale de la sesión. En las reglas 1, 4, 5 y 6, el `message` del `issue` es una clave i18n.

El cliente confirma el alta solo con un `201` cuyo cuerpo incluye `ok: true`, un identificador de
vínculo y los mismos participantes y tipo que se enviaron. Para la baja acepta `204` o un `404`
con el código `NOT_FOUND` en el formato de error de la API.

## Data model

Usa `parent_child` de [data-model.md](../architecture/data-model.md), sin migraciones. Detectar
ciclos lee todos los pares activos en una consulta: aceptable con cientos o pocos miles de filas.

## i18n

`parentChild.{parent,child}.*`, `parentChild.kind.*`, `parentChild.form.*`,
`parentChild.validation.*`, `parentChild.errors.*`, `parentChild.remove.*` y `persons.validation.birthOrderConflict`.

## Tests

`parent-child-rules`, `parent-child-validators`, `parent-child-error-response`,
`parent-child-route` y `parent-child-id-route` en `__tests__/unit/`; el orden de nacimiento al editar, en
`persons-id-route.test.ts`. `parent-child-candidates` cubre los enlaces de los candidatos,
`person-candidates` la paginación y `parent-child-api-client` las respuestas del cliente con la red
simulada.

Criterios de aceptación:

- [x] La ficha muestra padres e hijos activos.
- [x] Se puede añadir un vínculo en ambos sentidos (API y reglas cubiertas por tests).
- [x] Ninguna regla rota llega a insertar.
- [ ] Revisión manual en navegador del alta y la baja, con claro/oscuro, móvil y teclado.
- [x] Se puede quitar un vínculo (API cubierta por tests).

## Riesgos

- **Concurrencia:** los tests comprueban que los bloqueos se piden y en qué orden, no su efecto real.
