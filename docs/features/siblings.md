# Feature: siblings

> Estado: shipped · Última actualización: 2026-12-24 · Plan: [siblings](../plans/siblings.md)

## Scope / Purpose

La ficha de una persona muestra sus hermanos, es decir, las personas que comparten con ella al menos
un padre o madre activo, con un vínculo de cualquier tipo (`biological`, `adoptive`, `step` o
`unknown`). Cada hermano lleva la etiqueta «Hermano o hermana» o «Medio hermano o medio hermana por
parte de X» y enlaza a su ficha. La sección es de solo lectura: los hermanos se derivan de
[parent-child](parent-child.md) y no se guardan.

No-goals: hijos agrupados por pareja, una sección «Familia» unificada, tíos, primos y otros
parentescos (cálculo de parentesco, Milestone 5), y el árbol visual.

## Architecture / Flow

```
Lectura: page → getSession() → getRelatives → getSiblings (src/lib/parent-child/queries.ts) → db
         → buildSiblings (puro) → toSiblingItem → SiblingsSection
```

| Archivo | Rol |
| --- | --- |
| `src/app/persons/[id]/page.tsx` | Ficha. La sección Hermanos va entre Padres y Parejas. |
| `src/lib/parent-child/queries.ts` | `getSiblings(personId, ownParentIds)` reutiliza los padres de la ficha y hace como máximo una consulta. |
| `src/lib/parent-child/siblings.ts` | `buildSiblings`: agrupa y clasifica (puro). |
| `src/lib/parent-child/dto.ts` | `SiblingKind`, `SiblingParentRow`, `SiblingRow`, `SiblingItem`, `toSiblingItem`. |
| `src/components/parent-child/siblings-section.tsx` | Ver [components.md](../design/components.md). |

La ficha usa los mismos padres activos de `getRelatives` para mostrar la sección Padres, clasificar
a los hermanos y nombrar a los padres compartidos. Así, aunque se añada un vínculo durante la
carga, cada padre compartido tiene una entrada en la ficha.

Sin padres, `getSiblings` devuelve `[]` sin consultar la base de datos. Con padres, una sola consulta
trae todos los vínculos activos de los demás hijos activos de esos padres. Incluye todos los padres
activos de cada candidato para poder distinguir a los medios hermanos.

Orden: nacimiento, apellido, nombre e id.

Regla de clasificación (`buildSiblings`):

- `sharedParentIds` = padres de la persona ∩ padres del hermano. Si queda vacío, no es hermano.
- `full` si los dos conjuntos de padres son iguales; si no, `half`. Un padre de más en cualquiera de
  los lados, aunque sea adoptivo o padrastro, la convierte en medio hermano.
- Con un solo padre registrado en ambos lados cuenta como `full`, porque los datos no permiten
  distinguirlo.
- Un hermano que comparte dos padres aparece una sola vez.

Estados vacíos:

- Sin padres: «Añade a sus padres para ver sus hermanos.»
- Con padres pero sin hermanos: «No hay hermanos registrados.»

## API

Sin endpoints: es una lectura en el Server Component de la ficha.

## Data model

Usa `parent_child` y `persons` de [data-model.md](../architecture/data-model.md), sin migraciones.
Excluye vínculos y personas con `deleted_at`.

## i18n

`siblings.title`, `siblings.empty`, `siblings.noParents`, `siblings.kind.{full,half}` y
`siblings.via` (ICU con `{names}`; los nombres se unen con `format.list` de next-intl).

## Tests

`__tests__/unit/siblings.test.ts` cubre `buildSiblings` (sin padres, completo, medio por cualquiera
de los dos lados, un solo padre, padre adoptivo extra, sin duplicados, orden y candidatos sin padre
común) y `toSiblingItem`. Con el cliente de DB simulado, también verifica que
`getSiblings` reutiliza los padres de la ficha y omite la consulta si no hay padres. Estas pruebas
no ejecutan SQL en Postgres ni renderizan el componente.

Criterios de aceptación:

- [x] La ficha muestra los hermanos con su tipo (regla cubierta por tests).
- [ ] Revisión manual en navegador con el seed: completo, medio con «por parte de», sin padres,
  navegación entre fichas, claro/oscuro, móvil y teclado.

## TODOs

- [ ] Revisión manual en navegador (ver criterios).
- [ ] Hijos agrupados por pareja, si se pide (feature aparte).
