# Plan: visualización del árbol (`tree`)

> Estado: completado (fases 1–4, 2026-12-24) · Fecha: 2026-12-24

## 🎯 Objetivo

Una página `/tree?focus=<id>` con un lienzo en el que uno puede moverse y hacer zoom, como en Figma.
Arranca en una persona con sus parejas y dos generaciones de ancestros. Al hacer clic en una tarjeta
se despliega una generación de descendientes. Al pasar el puntero se ven más datos. La URL guarda los
expandidos y el viewport para que el enlace reproduzca la vista. Con esto se cierra «Visualización
del árbol» del Milestone 3 ([roadmap](roadmap.md)).

## 👀 Contexto

- **Decisión:** [tree-visualization](../decisions/2026-12-24-tree-visualization.md). React Flow
  `@xyflow/react` v13 (MIT) y un layout propio y puro, con las uniones como nodos invisibles.
  - Vista inicial: foco con sus parejas, padres y abuelos.
  - Expandir: solo descendientes, una generación por clic. «Centrar aquí» cambia el foco.
  - Tarjeta: nombre y años, más un panel de detalle por hover, foco o botón.
  - URL: `focus`, `expanded`, `x`, `y` y `zoom`.
- **Decisiones del usuario (2026-12-24):** 4 fases. `/tree` sin `focus` muestra un buscador de
  personas.
- **Datos** ([data-model](../architecture/data-model.md)): `persons`, `parent_child` y
  `partnerships`. **Sin migraciones.** Las consultas filtran por `child_id`, `parent_id`,
  `person_a_id` y `person_b_id`, y esas columnas ya tienen índice.
- **Se reutilizan:**
  - `personListColumns` (`src/lib/persons/list-columns.ts`)
  - `toPersonListItem` (`src/lib/persons/dto.ts`)
  - `PersonName`, `PersonLifespan`, `PartialDateText`, `PersonSearch` y `PersonList`
    (`src/components/persons/`)
  - `withAuth`, `apiSuccess`, `apiError` y `apiValidationError` (`src/lib/api-helpers.ts`)
  - `getSession` (`src/lib/auth.ts`)
  - el patrón de `parseListPersonsQuery` / `toUrlSearchParams` (`src/lib/persons/list-query.ts`)
  - el mock de Drizzle (`__tests__/helpers/db-mock.ts`)
- **Secciones de `AGENTS.md` que aplican:**
  - *Core Conventions* (Server Components por defecto, i18n)
  - *API Conventions* (taxonomía de errores)
  - *Testing Minimums*
  - *Documentation sync*
  - *Code Quality*: el lienzo es el único `"use client"` grande y el layout vive en `src/lib/tree/`
- **Rama:** `feature/tree-visualization` (ADR ya commiteado en `56f821a`).

### Modelo de datos en el cliente (núcleo puro, `src/lib/tree/`)

```ts
type TreePersonItem = PersonListItem & TreePersonDetails; // detalles se suman en F4
type TreeParentLink = { childId: string; parentId: string; kind: ParentChildKind };
type TreeUnion = { id: string; personAId: string; personBId: string; startYear: string | null; hasEnded: boolean };
type TreeGraph = { persons: Record<string, TreePersonItem>; parentLinks: TreeParentLink[]; unions: TreeUnion[] };
```

- **Visibilidad.** Es una función pura de `(graph, focusId, expandedIds)`. Se ven:
  - el foco y sus parejas
  - los ancestros a ≤2 generaciones, más las parejas que los unen
  - los hijos y las parejas de cada persona expandida, solo si esa persona es visible

  Plegar consiste en sacar el id de `expandedIds`. Los datos ya cargados se quedan en el grafo.
- **Layout.** Es determinista y la posición vertical va por generación: `y = generación × ROW_HEIGHT`,
  con los ancestros en generaciones negativas.
  - Ancestros: cada pareja de padres se centra sobre su hijo.
  - Descendientes: el ancho de cada bloque es el mayor entre el de la pareja y la suma de los anchos
    de sus hijos (un Reingold–Tilford simplificado).
  - Las uniones se ordenan por inicio y las parejas sin unión registrada van al final.
  - Hay un nodo `union` invisible entre los miembros de cada pareja. Los hijos cuelgan de la unión de
    sus dos padres, y si solo tienen uno registrado, cuelgan directamente de esa persona.
  - Una persona alcanzable por dos caminos se coloca una sola vez (gana la primera) y recibe una
    arista extra.
- **Datos que ve el cliente.** Solo `TreePersonItem`, sin `notes`, `owner_id` ni campos internos.

## 🪜 Fases

### Fase 1 — Dependencia y lienzo con la persona enfocada

Instala React Flow y deja una página que ya se puede abrir. `/tree?focus=<id>` muestra un lienzo con
mover, zoom, controles y minimapa, y una única tarjeta centrada (nombre y años). `/tree` sin foco
muestra el buscador. La ficha de persona enlaza con «Ver en el árbol».

- [x] `pnpm add @xyflow/react` (v13.x). Fijar la versión en el lockfile y verificar `pnpm run build`.
- [x] `src/lib/tree/query.ts`: `parseTreeQuery(params: URLSearchParams)`, con Zod y por ahora solo
  `focus` como UUID. Si el valor no es válido, se trata como «sin foco».
- [x] `src/lib/tree/queries.ts`: `getTreePerson(id)`, la persona activa con `personListColumns`, o
  `null`.
- [x] `src/lib/tree/dto.ts`: `TreePersonItem` y `toTreePersonItem`. Por ahora coincide con
  `PersonListItem`.
- [x] `src/app/tree/page.tsx` (Server Component):
  - exige sesión con `SessionRequired`
  - sin foco o con un foco inexistente, muestra un buscador con `PersonSearch` y una lista con
    enlaces a `/tree?focus=<id>`
  - con foco, renderiza `TreeCanvas`
- [x] `src/app/tree/loading.tsx` y `error.tsx`, siguiendo el patrón de `src/app/persons/`.
- [x] `src/components/tree/tree-canvas.tsx` (`"use client"`):
  - `ReactFlow` con `Controls`, `MiniMap`, `fitView` en el nodo enfocado y la hoja de estilos de
    `@xyflow/react`
  - el contenedor ocupa el alto disponible y su tema sale de los tokens claro y oscuro
- [x] `src/components/tree/person-node.tsx`: un nodo personalizado con `PersonName` y
  `PersonLifespan`. Se puede enfocar con el teclado y tiene un enlace a la ficha.
- [x] La ficha (`src/app/persons/[id]/page.tsx`) tiene un `LinkButton` «Ver en el árbol» que lleva a
  `/tree?focus=<id>`.
- [x] i18n: `tree.title`, `tree.pickPerson`, `tree.openInTree`, `tree.controls.*` (etiquetas
  accesibles de los controles) y `tree.node.openProfile`.
- [x] Tests:
  - `tree-query.test.ts`: UUID válido, inválido y ausente.
  - `tree-dto.test.ts`: `toTreePersonItem`.
- [x] Docs:
  - `docs/features/tree.md` (nuevo, en draft): scope, flujo, rutas, i18n y tests.
  - `docs/design/components.md`: `TreeCanvas` y `PersonNode`.
  - `docs/design/ux.md`: interacción del lienzo (mover, zoom, teclado y `prefers-reduced-motion`).
  - `docs/README.md` y el changelog.

#### Calidad

- **Capas:**
  - validación de la URL en `src/lib/tree/query.ts` (edge de la página)
  - datos en `queries.ts`
  - serialización en `dto.ts`
  - la página es un Server Component y el único `"use client"` es `TreeCanvas`, que recibe props
    serializables
- **Tipos fuente:** `PersonListRow` y `z.infer<typeof treeQuerySchema>`.
- **Riesgos:**
  - la hoja de estilos de React Flow puede chocar con los tokens: se ajusta con variables CSS de la
    librería, sin CSS inline
  - el bundle crece, solo en `/tree`
- **Excepciones de lint previstas:** ninguna.

#### Cierre

- [x] Ejecutar `pnpm run format`, `pnpm run lint` y `pnpm run typecheck`, y corregir si hay fallos.
  Ejecutar también `pnpm run test` y `pnpm run build`.
- [x] Preguntar si se quiere revisar los cambios antes de continuar o seguir con la siguiente fase. *(Omitido: el usuario pidió ejecutar el plan completo.)*

### Fase 2 — Layout propio, parejas y dos generaciones de ancestros

El lienzo muestra el foco con sus parejas, padres y abuelos, unidos por los nodos de unión.

- [x] `src/lib/tree/graph.ts` (puro):
  - tipos `TreeGraph`, `TreeParentLink` y `TreeUnion`
  - `mergeGraphs(a, b)`: une sin duplicar, por ids
  - `visibleSubgraph({ graph, focusId, expandedIds })`: por ahora ignora `expandedIds`
- [x] `src/lib/tree/layout.ts` (puro): `layoutTree(subgraph, focusId): { nodes: TreeLayoutNode[]; edges: TreeLayoutEdge[] }`.
  - `TreeLayoutNode` es una unión discriminada `{ type: "person" | "union", id, x, y }`.
  - Si se acerca a 300 líneas, se divide en `layout-ancestors.ts` y `layout-descendants.ts`.
- [x] `src/lib/tree/queries.ts`: `getTreeView(focusId): Promise<TreeGraph | null>`.
  - Hace una consulta por generación con `inArray`, hasta dos: padres y después abuelos. No hay
    N+1.
  - También trae las uniones activas entre las personas cargadas y las parejas del foco (con sus
    personas).
  - Excluye todo lo que tenga `deleted_at`.
  - El ADR menciona una «consulta recursiva». Con profundidad fija 2 alcanza una consulta por nivel,
    que el mock de Drizzle sí puede testear, y el ADR se anota con ese detalle de implementación.
- [x] `src/components/tree/union-node.tsx`: un nodo invisible de unión, sin handles visibles.
- [x] `TreeCanvas` recibe `graph` y `focusId`, y calcula `layoutTree(visibleSubgraph(...))` con
  `useMemo`, sin estado derivado.
- [x] Tests:
  - `tree-layout.test.ts`:
    - foco solo
    - foco con dos padres, centrados encima
    - cuatro abuelos sin solaparse
    - un solo padre registrado
    - foco con dos parejas ordenadas por inicio y la desconocida al final
    - persona repetida que se coloca una vez y genera una arista extra
    - el mismo resultado ante la misma entrada (determinismo)
  - `tree-graph.test.ts`: `mergeGraphs` sin duplicados y `visibleSubgraph` con ancestros hasta la
    generación 2 (sin bisabuelos).
  - `tree-queries.test.ts` (con el mock):
    - un foco inexistente devuelve `null`
    - sin padres no pide abuelos
    - se piden dos generaciones como máximo
- [x] Docs:
  - `docs/features/tree.md`: el algoritmo de layout y la consulta.
  - El ADR: una nota sobre la consulta por generación.
  - `components.md`: `UnionNode`.
  - El changelog.

#### Calidad

- **Capas:**
  - el layout y la visibilidad son puros en `src/lib/tree/`, sin React, sin `@xyflow/react` y sin
    DB, y los tipos se adaptan a nodos de React Flow solo en el componente
  - los datos están en `queries.ts`
- **Tipos fuente:** `ParentChildKind` (`src/db/schema/enums.ts`), `PersonListRow` y las uniones
  discriminadas de los nodos.
- **Riesgos:**
  - es la parte más compleja, con riesgo de complejidad mayor que 10: se divide en funciones por
    bloque (pareja, hijos y ancestros)
  - el solapamiento de ramas se controla con aserciones de tests sobre las posiciones
- **Excepciones de lint previstas:** ninguna.

#### Cierre

- [x] Ejecutar `pnpm run format`, `pnpm run lint` y `pnpm run typecheck`, y corregir si hay fallos.
  Ejecutar también `pnpm run test`.
- [x] Preguntar si se quiere revisar los cambios antes de continuar o seguir con la siguiente fase. *(Omitido: el usuario pidió ejecutar el plan completo.)*

### Fase 3 — Expandir descendientes con clic

Al hacer clic, o al pulsar Enter sobre una tarjeta, se cargan sus hijos y las parejas de las que
vienen. Se anima, se centra en el nodo y otro clic pliega la rama. «Centrar aquí» cambia el foco.

- [x] `src/lib/tree/queries.ts`: `getDescendantsStep(personIds: string[]): Promise<TreeGraph>`.
  - Trae los hijos activos de esas personas, las uniones de esas personas, sus parejas y los
    vínculos de los hijos con sus dos padres.
  - Usa un número fijo de consultas por llamada.
- [x] `src/app/api/v1/tree/descendants/route.ts`:
  - `GET ?personId=<uuid>` con `withAuth`
  - respuestas: `200 { ok, data: TreeGraph }` · `400 VALIDATION_ERROR` (id inválido) ·
    `401 UNAUTHORIZED` · `404 NOT_FOUND` (persona inexistente o borrada) · `500`
  - el validador Zod va en `src/lib/tree/validators.ts`
- [x] `src/lib/tree/api-client.ts`: `fetchDescendants(personId)`, que valida la respuesta con Zod
  como los otros clientes.
- [x] `src/lib/tree/expansion.ts` (puro): `toggleExpanded(expandedIds, personId)` y
  `isExpanded(...)`.
- [x] `src/hooks/use-tree-expansion.ts` (`"use client"`):
  - estado `{ graph, expandedIds, loadingId }`
  - al expandir, pide los datos que faltan, hace `mergeGraphs` y lo marca como expandido
  - si falla, muestra un `Alert` genérico y no cambia el estado
  - no repite la petición si los hijos ya están cargados
- [x] `TreeCanvas` y `PersonNode`:
  - el clic o Enter expande y pliega
  - hay un botón «Centrar aquí» que navega a `/tree?focus=<id>`
  - el foco se centra con `setCenter` animado, y sin animación si hay `prefers-reduced-motion`
  - mientras carga, el nodo indica que está ocupado (`aria-busy`)
  - las tarjetas muestran si tienen hijos sin cargar. `getDescendantsStep` y `getTreeView` devuelven
    `childCount` por persona (una agregación en la misma consulta) para no ofrecer una expansión
    vacía.
- [x] i18n: `tree.node.expand`, `tree.node.collapse`, `tree.node.centerHere`, `tree.node.loading` y
  `tree.errors.loadFailed`.
- [x] Tests:
  - `tree-descendants-route.test.ts`: 401, 400 por id inválido, 404 por persona inexistente y 200
    con la forma esperada.
  - `tree-queries.test.ts`: `getDescendantsStep`.
  - `tree-expansion.test.ts`: plegar y desplegar.
  - `tree-graph.test.ts`: `visibleSubgraph` con expandidos, incluyendo:
    - un expandido no visible no aporta nada
    - plegar oculta toda la rama aunque los datos sigan cargados
  - `tree-layout.test.ts`:
    - hijos agrupados por unión
    - medio hermano bajo la unión correcta
    - dos ramas expandidas que no se solapan
  - `tree-api-client.test.ts`: 200 válido, cuerpo inválido y error de red.
- [x] Docs:
  - `docs/features/tree.md`: la API y la interacción.
  - `components.md`: los cambios en `PersonNode`.
  - `ux.md`: expandir, plegar y centrar.
  - El changelog.

#### Calidad

- **Capas:**
  - el route handler es delgado: Zod, `withAuth`, el core y la respuesta
  - el estado del cliente está en un hook; `src/components/**` y `src/hooks/**` no importan DB ni
    auth
- **Tipos fuente:** `z.infer` del validador, y `TreeGraph` como contrato compartido entre servidor y
  cliente, validado con Zod en el cliente.
- **Riesgos:**
  - carreras entre clics rápidos: se ignora un clic mientras hay un `loadingId` para el mismo nodo
  - el tamaño de `tree-canvas.tsx`: se extraen los adaptadores a React Flow si hace falta
- **Excepciones de lint previstas:** ninguna.

#### Cierre

- [x] Ejecutar `pnpm run format`, `pnpm run lint` y `pnpm run typecheck`, y corregir si hay fallos.
  Ejecutar también `pnpm run test`.
- [x] Preguntar si se quiere revisar los cambios antes de continuar o seguir con la siguiente fase. *(Omitido: el usuario pidió ejecutar el plan completo.)*

### Fase 4 — Panel de detalle y estado en la URL

Al pasar el puntero, al tener el foco o al tocar el botón de información, se abre un panel con más
datos. El enlace con `expanded` y el viewport reproduce la vista.

- [x] `src/lib/tree/dto.ts`: `TreePersonDetails`, que añade lo siguiente a `TreePersonItem`:
  - las fechas con su precisión y su nota
  - `birthPlace` y `deathPlace`
  - `inTree`

  No incluye `notes`. Se amplían `personListColumns` locales del árbol (`treePersonColumns`) sin
  tocar los del listado.
- [x] `src/components/tree/person-node-details.tsx`:
  - un panel (popover) anclado a la tarjeta, con `PartialDateText`, las notas de fecha, los lugares,
    el indicador de persona externa y el enlace a la ficha
  - se abre con hover, con el foco o con el botón de información (para el móvil), y se cierra con
    Escape
- [x] `src/lib/tree/query.ts`: amplía `parseTreeQuery` con estas reglas:
  - `expanded`: UUIDs separados por coma, sin duplicados y con un tope de 50
  - `x` e `y`: números finitos
  - `zoom`: acotado al `minZoom` y `maxZoom` del lienzo
  - un parámetro inválido se ignora, sin error
- [x] `src/lib/tree/url.ts` (puro): `buildTreeSearch({ focusId, expandedIds, viewport })`, que
  redondea las coordenadas para que la URL sea estable.
- [x] `src/hooks/use-tree-url-sync.ts`:
  - `history.replaceState` con un debounce de unos 300 ms al moverse o hacer zoom, y al expandir o
    plegar, sin entradas nuevas en el historial
  - el viewport inicial sale de la URL y, si no viene, se hace `fitView` sobre el foco
- [x] `src/app/tree/page.tsx`: con `expanded` en la URL, carga en el servidor los pasos de
  descendientes de los ids válidos, con `getDescendantsStep` por niveles en una tanda por
  generación. Se ignoran los ids que ya no existen.
- [x] i18n: `tree.details.*` (las etiquetas de fechas y lugares, el externo y `openProfile`) y
  `tree.node.info`.
- [x] Tests:
  - `tree-query.test.ts`:
    - `expanded` válido, con duplicados, por encima del tope y con ids inválidos
    - zoom fuera de rango
    - `x` e `y` con `NaN`
  - `tree-url.test.ts`: `buildTreeSearch`, con redondeo y orden estable.
  - `tree-dto.test.ts`: los detalles sin `notes` ni `ownerId`.
  - `tree-queries.test.ts`: la carga inicial con expandidos.
- [x] Docs:
  - `docs/features/tree.md` queda en shipped, con los criterios de aceptación y la revisión en
    navegador pendiente.
  - `components.md`: `PersonNodeDetails`.
  - `ux.md`: el panel de detalle (hover, foco, móvil y Escape).
  - `docs/plans/roadmap.md`: marcar «Visualización del árbol».
  - El changelog, y el plan queda como completado.

#### Calidad

- **Capas:**
  - la URL se valida en el edge de la página (`query.ts`) y se construye con una función pura
  - la sincronización vive en un hook
- **Tipos fuente:** `z.infer<typeof treeQuerySchema>` y `TreePersonDetails`, derivado de
  `PersonRow`.
- **Riesgos:**
  - **[review] de privacidad:** el panel no debe filtrar `notes`
  - la longitud de la URL, que el tope de expandidos controla
  - un popover con hover solo no es accesible: se exige también foco y botón
- **Excepciones de lint previstas:** ninguna.

#### Cierre

- [x] Ejecutar `pnpm run format`, `pnpm run lint` y `pnpm run typecheck`, y corregir si hay fallos.
  Ejecutar también `pnpm run test` y `pnpm run build`.
- [x] Preguntar si se quiere revisar los cambios antes de continuar o seguir con la siguiente fase. *(Omitido: el usuario pidió ejecutar el plan completo.)*

## Verificación

- **Por fase:** `pnpm run test`, `lint`, `typecheck`, `format:check` y, en F1 y F4, `build`.
- **Manual** con `pnpm run dev` y el seed:
  - **F1:** `/tree` muestra el buscador. `/tree?focus=<id>` permite mover y hacer zoom, y el enlace
    desde la ficha funciona.
  - **F2:** padres y abuelos se ven sin solaparse.
  - **F3:** clic y Enter expanden y pliegan, «Centrar aquí» funciona y no hay peticiones
    duplicadas.
  - **F4:**
    - el panel se abre con hover, con foco y con el botón en el móvil
    - copiar la URL y abrirla en otra pestaña reproduce la vista
  - **Siempre:** claro/oscuro, móvil (pellizco) y teclado.

## Resultado

Las cuatro fases se ejecutaron en una sola pasada, a pedido del usuario. Desviaciones respecto al
plan:

- `TreePersonItem` tiene desde el principio su forma final: `details` y `childCount`. Por eso no
  existe `treePersonColumns` en `dto.ts` sino en `src/lib/tree/columns.ts`, ni hay
  `getTreePerson`: la página usa `getTreeState`.
- El layout está dividido en `layout.ts` (orquestación, ancestros, sobrantes y barrido),
  `layout-family.ts` (bloques de descendientes), `layout-edges.ts` y `layout-placements.ts`
  (tamaños y contexto). Un barrido final por fila garantiza que no haya solapes. Los hermanos y los
  tíos se colocan junto al foco y a los padres.
- La visibilidad suma, por cada persona expandida, sus hijos, los otros padres de esos hijos y sus
  parejas.
- Archivos añadidos fuera de la lista del plan:
  - `src/components/tree/flow-elements.ts`: el adaptador a React Flow.
  - `tree-person-picker.tsx`.
  - Los hooks `use-hover-panel.ts` y `use-prefers-reduced-motion.ts`.
  - `src/styles/tree-canvas.css`.
  - `__tests__/helpers/tree-fixtures.ts`.
- Cambios en componentes existentes:
  - `PersonList` acepta `hrefFor`.
  - El inicio enlaza a `/tree`.
- La ruta se llama `GET /api/v1/tree/descendants?personId=`. Su test es
  `tree-descendants-route.test.ts`.

Verificado:

- `pnpm run format:check`, `lint`, `typecheck` y `test` (40 archivos, 390 tests) en verde.
- `pnpm run build` en verde, con `/tree` y `/api/v1/tree/descendants`.

**Corrección tras la primera prueba en navegador:**

- La subconsulta de `childCount` fallaba con `column reference "id" is ambiguous`, porque Drizzle
  omite el nombre de la tabla en los selects de una sola tabla.
- Ahora califica la columna con `sql.identifier`, y el test `tree-columns.test.ts` (rojo antes del
  fix) la cubre.

**Sin verificar:**

- la revisión manual en navegador
- las consultas contra Postgres real (no hay tests de integración)

## ⏭️ Próximo paso

Revisión manual en navegador de `/tree` con el seed (`pnpm run dev`), según la sección Verificación.
