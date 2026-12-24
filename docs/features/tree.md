# Feature: tree

> Estado: shipped · Última actualización: 2026-12-24 · Plan: [tree](../plans/tree.md) · ADR:
> [tree-visualization](../decisions/2026-12-24-tree-visualization.md)

## Scope / Purpose

Es un lienzo como el de Figma: uno se mueve arrastrando y hace zoom con la rueda o el pellizco.
Arranca en una persona (`/tree?focus=<id>`) y muestra sus parejas, sus padres y sus abuelos. Al hacer
clic en una tarjeta se despliega una generación de descendientes: los hijos y las parejas de las que
vienen. Otro clic la pliega.

Cada tarjeta muestra el nombre y los años. Un panel con más datos se abre al pasar el puntero, al
tener el foco o con el botón «Info», que en el móvil sustituye al hover. La URL guarda los expandidos
y la posición del lienzo, así que el enlace copiado reproduce la vista.

No-goals:

- expandir ancestros con el clic: para eso está «Centrar aquí», que cambia el foco
- editar desde el lienzo
- exportar a imagen o PDF (Milestone 5)
- fotos en la tarjeta
- sincronizar en tiempo real

## Architecture / Flow

```
/tree (sin focus)  → page → findCandidates → TreePersonPicker (enlaces a /tree?focus=<id>)
/tree?focus=…      → page → parseTreeQuery (Zod) → getTreeState → TreeCanvas ("use client")
Clic en tarjeta    → useTreeExpansion → fetchDescendants → GET /api/v1/tree/descendants
                   → withAuth → Zod → getDescendantsStep → mergeGraphs → layout → setCenter
Moverse / expandir → useTreeUrlSync → history.replaceState (debounce de 300 ms)
```

| Archivo | Rol |
| --- | --- |
| `src/app/tree/page.tsx` | Sin foco, o con un foco inexistente: buscador. Con foco: lienzo. Exige sesión. |
| `src/app/api/v1/tree/descendants/route.ts` | `GET`: una generación de descendientes. |
| `src/lib/tree/query.ts` | Contrato de la URL: `focus`, `expanded` (máx. 50), `x`, `y` y `zoom` (acotado). Un parámetro inválido se ignora. |
| `src/lib/tree/url.ts` | `buildTreeSearch`, `treeHref`, `treePickerHref`. |
| `src/lib/tree/queries.ts` | `getTreeView`, `getDescendantsStep`, `getTreeState`. |
| `src/lib/tree/graph.ts` | Tipos del grafo, `mergeGraphs`, `visibleIds` y `visibleSubgraph` (puros). |
| `src/lib/tree/layout*.ts` | Layout determinista y puro (ver abajo). |
| `src/lib/tree/{dto,columns,validators,expansion,api-client}.ts` | DTO sin `notes`, columnas, contratos Zod, plegar y desplegar, cliente `fetch`. |
| `src/hooks/use-tree-expansion.ts`, `use-tree-url-sync.ts`, `use-hover-panel.ts`, `use-prefers-reduced-motion.ts` | Estado del lienzo, URL, panel y movimiento reducido. |
| `src/components/tree/*` | Ver [components.md](../design/components.md). |
| `src/styles/tree-canvas.css` | Variables `--xy-*` de React Flow mapeadas a los tokens semánticos. |

Visibilidad (`visibleIds`):

- Se ve el foco, con sus parejas y los ancestros hasta 2 generaciones.
- Por cada persona expandida y visible: sus hijos, los otros padres de esos hijos y sus parejas.
- Una persona expandida pero oculta no aporta nada.
- Plegar solo la saca de `expandedIds`; los datos cargados se quedan.

Layout (`layoutTree`, sobre el subgrafo visible):

- Una fila por generación (`y = generación × 184`). Las posiciones son centros (`nodeOrigin`
  `[0.5, 0.5]`).
- **Bloques de descendientes:**
  - Cada bloque es la persona con sus parejas en la misma fila y un nodo de unión entre ellas.
  - Debajo van los bloques de los hijos, agrupados por la unión de la que vienen.
  - Los hijos sin unión registrada cuelgan de la persona.
  - Las uniones se ordenan por inicio (las desconocidas al final) y los hijos por nacimiento.
- **Ancestros:**
  - Los padres se centran sobre el foco y cada pareja de abuelos sobre su hijo.
  - Los hermanos se colocan a la derecha del foco.
  - Los tíos se colocan a los lados de los padres.
- **Personas que no encajan en ningún bloque** (por ejemplo, la segunda pareja de un abuelo) van al
  final de su fila.
- **Persona alcanzable por dos caminos:** se dibuja una vez (gana la primera colocación) y recibe
  aristas desde ambos lados.
- **Barrido final por fila:** empuja a la derecha lo que se solape y mantiene el orden. Garantiza que
  no haya dos tarjetas superpuestas.
- **Aristas:**
  - de cada miembro a su unión
  - de la unión de los dos padres a cada hijo
  - si no hay unión entre los padres, de cada padre al hijo

## API

| Método | Ruta | Auth | Query | Respuesta |
| --- | --- | --- | --- | --- |
| `GET` | `/api/v1/tree/descendants` | sí | `personId` (UUID) | `200 { ok, data: TreeGraph }` · `400 VALIDATION_ERROR` · `401` · `404 NOT_FOUND` (persona inexistente o borrada) · `500 DB_ERROR` |

`TreeGraph`:

- `persons`: un mapa de `TreePersonItem`, con:
  - los datos de la lista
  - `details`: fechas con precisión y nota, y lugares
  - `childCount`
- `parentLinks` y `unions`

**Nunca** incluye `notes`, `owner_id` ni campos internos. El cliente valida el cuerpo con Zod y exige
que la persona pedida esté en la respuesta.

## Data model

Lee `persons`, `parent_child` y `partnerships` ([data-model.md](../architecture/data-model.md)), sin
migraciones. Excluye las filas con `deleted_at`: personas, vínculos y uniones, y también los extremos
de cada vínculo y unión.

Cada llamada hace un número fijo de consultas:

- **`getTreeView`:** una por generación de ancestros (hasta 2), más el foco, las uniones y las
  personas.
- **`getDescendantsStep`:** 4 consultas.
- **`getTreeState`:** un paso por generación de expandidos.

`childCount` es una subconsulta correlacionada sobre `parent_child.parent_id`, que tiene índice.

Las uniones de ancestros con personas fuera de la vista no se envían.

## i18n

- `tree.*`: `title`, `openInTree`, `backToProfile`, `changePerson`, `picker.*`, `node.*` (con el
  plural ICU de `expand`), `details.*`, `a11y.*` (etiquetas de los controles de React Flow) y
  `errors.loadFailed`.
- `home.treeLink`.

## Tests

En `__tests__/unit/`:

- `tree-layout`:
  - foco solo
  - padres centrados
  - abuelos sin solaparse y sin bisabuelos
  - un solo padre
  - orden de parejas
  - persona repetida
  - determinismo
  - hijos por unión y medio hermano
  - dos ramas expandidas
  - hermanos y tíos
  - pareja sobrante
- `tree-graph`: `mergeGraphs`, visibilidad y subgrafo.
- `tree-expansion`.
- `tree-query`: foco, expandidos (duplicados, inválidos, tope), viewport (incompleto, `NaN`,
  `Infinity`, zoom acotado).
- `tree-url`.
- `tree-dto`: sin `notes` ni `ownerId`.
- `tree-queries` (con el mock de Drizzle):
  - foco inexistente
  - sin abuelos si no hay padres
  - dos generaciones como máximo
  - unión externa descartada
  - borrado lógico
  - paso de descendientes
  - estado desde la URL
- `tree-descendants-route`: 401, 400, 404, 200 y `DB_ERROR`.
- `tree-api-client`.
- `tree-columns`: la subconsulta de `childCount` califica `"persons"."id"`. Es una regresión del
  error 42702 de la primera prueba en navegador.

Los componentes no se testean (`AGENTS.md > Testing Minimums`).

Criterios de aceptación:

- [x] `/tree?focus=<id>` carga la vista inicial (consultas y layout cubiertos por tests).
- [x] Expandir pide una generación una sola vez, y plegar no vuelve a pedirla (hook y API cubiertos).
- [x] La URL se valida y se reconstruye de forma estable (tests).
- [ ] Revisión manual en navegador con el seed:
  - moverse y hacer zoom (también con pellizco)
  - expandir y plegar con clic y con Enter
  - «Centrar aquí»
  - el panel con hover, con foco y con «Info»
  - un enlace copiado que reproduce la vista
  - claro/oscuro, móvil y teclado
- [ ] Consultas contra Postgres real (sin test de integración; ver riesgos en
  [data-model.md](../architecture/data-model.md)).

## TODOs

- [ ] Revisión manual en navegador (ver criterios).
- [ ] Si el layout propio no alcanza con familias grandes, evaluar `elkjs` detrás de `layoutTree`
  (ADR).
