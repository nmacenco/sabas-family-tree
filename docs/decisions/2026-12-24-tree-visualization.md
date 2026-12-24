# Visualización del árbol: lienzo con React Flow y layout propio

- **Date:** 2026-12-24
- **Status:** accepted

## Context

El Milestone 3 del [roadmap](../plans/roadmap.md) pide ver ancestros y descendientes alrededor de una
persona. El usuario quiere un lienzo como el de Figma:

- moverse arrastrando y hacer zoom con la rueda o con el pellizco
- empezar o centrarse en una persona concreta
- al hacer clic en una persona, que aparezcan sus descendientes

Lo difícil no es el lienzo, sino colocar a las personas:

- cada hijo tiene hasta dos padres
- una persona puede tener varias uniones, así que hay medios hermanos
- hay cónyuges externos (`in_tree = false`)
- la misma persona puede aparecer por dos caminos, por ejemplo si se casan dos primos

Es un grafo dirigido sin ciclos ([tree-integrity-validation](2026-12-08-tree-integrity-validation.md)),
no un árbol con un solo padre por nodo. La generación se calcula con consultas recursivas, sin
guardarse ([record-lifecycle](2026-12-08-record-lifecycle.md)). Los datos son personales y solo se
ven con sesión ([access-and-living-persons-privacy](2026-12-08-access-and-living-persons-privacy.md)).

## Decision

1. **Lienzo con React Flow** (`@xyflow/react`, MIT, v13 en el momento de la decisión, peer
   `react >= 18`):
   - Pone el viewport: mover, zoom, pellizco, ajustar a pantalla, centrar en un nodo, minimapa,
     controles y dibujo solo de lo visible.
   - Vive en un único Client Component de `src/components/tree/` que importa la hoja de estilos de
     la librería.
   - Cada tarjeta es un componente React que reutiliza `PersonName`, `PersonLifespan`, los tokens de
     Tailwind y next-intl.
2. **Layout propio y puro** en `src/lib/tree/` (sin React ni DB, testeado con Vitest):
   - Recibe las personas, los vínculos y las uniones visibles, y devuelve posiciones deterministas.
   - Cada generación es una fila: los ancestros arriba y los descendientes abajo.
   - Cada unión es un nodo invisible entre la pareja, del que cuelgan sus hijos. Así los dos padres y
     los medios hermanos se dibujan bien.
   - Una persona alcanzable por dos caminos se dibuja una sola vez, con una conexión adicional.
   - Si el layout propio no alcanza, se puede pasar a `elkjs` detrás de la misma firma, actualizando
     este ADR.
3. **Vista inicial:**
   - La persona enfocada, con sus parejas.
   - **Dos generaciones de ancestros**: padres y abuelos, con las uniones entre ellos.
   - Los descendientes no se cargan de entrada.
4. **Interacción:**
   - Hacer clic en una tarjeta **expande una generación de descendientes**: sus hijos y las parejas
     de las que vienen.
   - Repetir el clic sobre los hijos baja otra generación, y repetirlo sobre una persona ya
     expandida pliega su rama.
   - **Solo se expanden descendientes**. Para ver más arriba, la acción «Centrar aquí» enfoca a otra
     persona y recalcula sus dos generaciones de ancestros. Al expandir, el lienzo anima la
     transición y centra el nodo, respetando `prefers-reduced-motion`.
5. **Tarjeta:**
   - Muestra **el nombre y los años**.
   - Al pasar el puntero o al tener el foco del teclado, un panel muestra más datos: fechas con su
     precisión y su nota, los lugares de nacimiento y de fallecimiento, si es externa al árbol, y
     un enlace a la ficha. Las notas libres no se muestran.
   - Como en el móvil no hay hover, ahí el panel se abre con un botón de información de la tarjeta.
6. **Estado en la URL:** `/tree?focus=<id>&expanded=<ids>&x=&y=&zoom=`.
   - Abrir el enlace reproduce la vista.
   - Mover o hacer zoom actualiza la URL con `history.replaceState`, con un debounce y sin añadir
     entradas al historial.
   - La página valida los parámetros con Zod: los ids tienen que ser UUID, el zoom va acotado a los
     límites del lienzo, se ignoran los ids que ya no existen y la lista de expandidos tiene un
     tope.
   - Sin `focus`, la página pide elegir una persona.
   - La ficha de persona enlaza con «Ver en el árbol».
7. **Datos:**
   - La vista inicial la lee el Server Component con una consulta recursiva de profundidad 2 sobre
     `parent_child`.
   - Cada expansión pide los hijos y las uniones de una persona a un route handler `GET`, con sesión
     obligatoria y sin recursión.
   - Se excluyen vínculos, uniones y personas con `deleted_at`.
   - Las personas viajan con un DTO mínimo, sin `owner_id`, `notes` ni campos internos.
   - Las rutas exactas se definen en el doc de la feature.
   - *Nota de implementación (2026-12-24):* con la profundidad fija en 2, la «consulta
     recursiva» es una consulta por generación (`inArray`), que se puede testear con el mock de
     Drizzle. Ver [tree](../features/tree.md).

## Alternatives considered

- **family-chart (donatso):** descartado como base. Resuelve el layout familiar, pero:
  - funciona fuera de React y trae su propio formato de datos y su propio CSS, que choca con
    Tailwind, los tokens, next-intl y la accesibilidad
  - su interacción recentra en lugar de expandir
  - los tipos de TypeScript son de la edición de pago
  - lo mantiene una sola persona

  Sirve como referencia visual.
- **SVG propio con `d3-zoom` o `react-zoom-pan-pinch`:** descartado. Da la menor dependencia, pero
  obliga a construir los gestos táctiles, el centrado, la animación, el minimapa, el dibujo de lo
  visible y el teclado, que React Flow ya trae.
- **Librerías de grafos sobre `<canvas>` (Cytoscape, Sigma, AntV G6):** descartado. Pierden Tailwind,
  la accesibilidad y las tarjetas como componentes React, y están pensadas para grafos grandes sin
  estructura familiar.
- **`elkjs` desde el inicio:** pospuesto. Pesa mucho para un layout que se puede escribir y testear
  como función pura. Queda como plan B detrás de la misma firma.
- **Cargar todo el árbol en el cliente:** descartado. Expone más datos personales de los que se ven
  y no escala. Se carga solo lo visible y se expande bajo demanda.
- **Expandir también ancestros con el clic:** descartado por decisión del usuario. Mantiene una sola
  interacción, y «Centrar aquí» cubre la subida.

## Consequences

- **Dependencia nueva** (`@xyflow/react`) con su hoja de estilos. Las actualizaciones mayores (v12 →
  v13 tuvo cambios incompatibles) requieren revisar su guía de migración.
- La parte con más riesgo es **el layout**: varias uniones, medios hermanos, personas repetidas y
  ramas expandidas sin solaparse. Necesita tests con árboles inventados, como pide
  [record-lifecycle](2026-12-08-record-lifecycle.md).
- El lienzo es `"use client"`. El resto (consultas, layout, validación de la URL) queda en el
  servidor o en funciones puras.
- **Accesibilidad:**
  - Las tarjetas son controles con foco: Enter expande y hay un enlace a la ficha.
  - La ficha de persona sigue siendo la navegación accesible alternativa al lienzo.
  - El panel de detalle no puede depender solo del hover.
- **La URL compartible** sale de un usuario con sesión, y abrirla también exige sesión, así que no
  expone datos. La lista de expandidos se acota para que la URL no crezca sin límite.
- Los datos pueden cambiar entre expansiones. Cambiar el foco o recargar vuelve a leer la vista
  inicial, sin sincronización en tiempo real.
- Las fotos en la tarjeta (Milestone 5) caben en el mismo componente sin cambiar esta decisión.
