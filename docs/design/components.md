# Component inventory

> Estado: vigente · Última actualización: 2026-12-20

Registra los componentes disponibles, su propósito, anatomía, props y cuándo reutilizarlos.
Antes de crear un componente, consulta esta lista y reutiliza lo existente.

## Convención de carpetas

- `src/components/ui/`: **primitivas** reutilizables y sin lógica de dominio (botón, campo,
  tarjeta, etiqueta). No conocen personas, parentescos ni fechas.
- `src/components/<feature>/`: **composiciones** de una feature concreta (p. ej. una tarjeta de
  persona). Usan primitivas de `ui/`.
- Un componente que empieza en una feature y se usa en una segunda pasa a `ui/` si no depende de
  la feature.

Reglas de cada componente:

- Server Component por defecto. `"use client"` solo si hay estado, efectos o eventos.
- Solo tokens semánticos para color (`docs/design/ui.md`). Sin CSS inline.
- Clases compuestas con `cn()` de `@/lib/cn`.
- Textos visibles vía `next-intl`. Props que reciben texto ya traducido.

## Plantilla de entrada

Copia esta plantilla para cada componente nuevo del inventario:

```markdown
### `<NombreComponente>`

- **Ruta:** `src/components/ui/<archivo>.tsx` o `src/components/<feature>/<archivo>.tsx`
- **Propósito:** qué problema resuelve, en una frase.
- **Anatomía:** partes que lo forman (p. ej. contenedor, título, acción).
- **Props:** nombre, tipo y valor por defecto de cada prop pública.
- **Cuándo reutilizar:** casos en los que sirve, y cuándo no.
- **Estados:** loading, empty, error o deshabilitado, si aplica.
```

## Inventario

### Primitivas (`src/components/ui/`)

### `Button`

- **Ruta:** `src/components/ui/button.tsx` (estilos en `button-styles.ts`)
- **Propósito:** botón nativo con las variantes de la app.
- **Anatomía:** `<button>` con anillo de foco `--ring` y altura mínima táctil (40px).
- **Props:** atributos de `<button>`; `variant`: `"primary" | "secondary" | "danger"` (por defecto
  `primary`); `type` por defecto `"button"`.
- **Cuándo reutilizar:** toda acción que no navega. Para navegar, `LinkButton`.
- **Estados:** `disabled` (opacidad y cursor); `aria-busy` lo pone quien lo usa al enviar.

### `LinkButton`

- **Ruta:** `src/components/ui/link-button.tsx`
- **Propósito:** enlace (`next/link`) con el aspecto de `Button`.
- **Anatomía:** `<a>` con las clases de `buttonClasses()`.
- **Props:** props de `Link`; `variant` como en `Button`.
- **Cuándo reutilizar:** CTAs que navegan (nueva persona, editar, volver, cancelar).
- **Estados:** —

### `FormField`, `TextField`, `SelectField`, `TextareaField`

- **Ruta:** `src/components/ui/form-field.tsx`, `text-field.tsx`, `select-field.tsx`,
  `textarea-field.tsx`
- **Propósito:** campo de formulario accesible: etiqueta visible, control, ayuda y error.
- **Anatomía:** `<label>` + control + ayuda (`{id}-hint`) + error (`{id}-error`, en `--danger`).
  El control lleva `aria-describedby` hacia ayuda y error y `aria-invalid` si hay error.
- **Props:** `id`, `label`, `error?`, `hint?` y los atributos del control nativo.
  `SelectField` añade `options: { value, label }[]`. `FormField` recibe el control como
  `children`; `controlClasses` y `describedBy()` sirven para controles propios.
- **Cuándo reutilizar:** cualquier campo de formulario. No para buscadores sin etiqueta visible.
- **Estados:** error (borde y texto `--danger`), deshabilitado (nativo).

### `Alert`

- **Ruta:** `src/components/ui/alert.tsx`
- **Propósito:** mensaje de estado (vacío, aviso, error, éxito).
- **Anatomía:** caja con borde del tono sobre `--surface`. `role="alert"` para `danger` y
  `warning`; `role="status"` para el resto.
- **Props:** `tone`: `"info" | "warning" | "danger" | "success"` (por defecto `info`),
  `children`, `className?`.
- **Cuándo reutilizar:** estados vacío/error de una vista, errores de formulario, avisos.
- **Estados:** —

### `Pagination`

- **Ruta:** `src/components/ui/pagination.tsx`
- **Propósito:** anterior/siguiente entre páginas de un listado.
- **Anatomía:** `<nav aria-label>` con dos `LinkButton` y el estado «Página X de Y».
- **Props:** `label`, `status`, `previousLabel`, `nextLabel` (textos ya traducidos),
  `previousHref`/`nextHref` (`null` oculta el enlace).
- **Cuándo reutilizar:** listados paginados por query string.
- **Estados:** sin página anterior/siguiente → hueco en lugar del enlace.

### `ConfirmDialog`

- **Ruta:** `src/components/ui/confirm-dialog.tsx` (`"use client"`)
- **Propósito:** botón que pide confirmación antes de una acción destructiva.
- **Anatomía:** `Button` que abre un `<dialog>` modal con título, texto, error, cancelar y confirmar.
- **Props:** `trigger: { label, ariaLabel?, variant? }` (variante por defecto `danger`), `title`,
  `body`, `confirmLabel`, `pendingLabel`, `cancelLabel` (textos ya traducidos) y `onConfirm`, que
  resuelve al mensaje de error o a `null` si fue bien (y entonces se cierra).
- **Cuándo reutilizar:** borrar o quitar algo. No para formularios ni avisos.
- **Estados:** en curso (confirmar, cancelar y volver a abrir quedan deshabilitados y Escape
  no cierra el diálogo), error dentro del diálogo con opción de reintentar.

### Composiciones de personas (`src/components/persons/`)

### `PersonName`

- **Ruta:** `src/components/persons/person-name.tsx`
- **Propósito:** nombre visible de una persona.
- **Anatomía:** nombre o «Nombre desconocido» en cursiva; «(nombre dudoso)» en
  `--muted-foreground` si aplica.
- **Props:** `DisplayName` (`name`, `isDoubtful`) de `getDisplayName()`.
- **Cuándo reutilizar:** en cualquier sitio que muestre el nombre de una persona.
- **Estados:** —

### `PersonList`

- **Ruta:** `src/components/persons/person-list.tsx`
- **Propósito:** lista de personas enlazadas a su ficha.
- **Anatomía:** `<ul>` con filas enlazadas: nombre, marca «Externo al árbol» y años.
- **Props:** `items: PersonListItem[]` (id, nombre, años formateados, `inTree`) y `hrefFor`
  opcional (destino de cada fila; la ficha por defecto, el árbol en el buscador de `/tree`).
- **Cuándo reutilizar:** listados de personas. El estado vacío lo pinta la página.
- **Estados:** —

### `PersonLifespan`

- **Ruta:** `src/components/persons/person-lifespan.tsx`
- **Propósito:** años de nacimiento y fallecimiento («1921 – 1999»).
- **Anatomía:** texto secundario; nada si se desconocen ambos años.
- **Props:** `birthYear`, `deathYear` (ya formateados, o `null`).
- **Cuándo reutilizar:** filas de personas.
- **Estados:** —

### `PersonSearch`

- **Ruta:** `src/components/persons/person-search.tsx`
- **Propósito:** buscador de personas por nombre.
- **Anatomía:** `<form method="get" role="search">` con etiqueta, input `q` y botón. Funciona sin
  JavaScript (Server Component).
- **Props:** `action` (ruta que recibe `?q=`), `defaultQuery`, `hiddenParams?` (otros parámetros que
  la búsqueda conserva).
- **Cuándo reutilizar:** listado de personas y elección de un familiar.
- **Estados:** —

### `PersonDetails` y `PartialDateText`

- **Ruta:** `src/components/persons/person-details.tsx`, `partial-date-text.tsx`
- **Propósito:** ficha de datos de una persona; fecha parcial legible.
- **Anatomía:** `<dl>` con una fila por campo; vacío como «—». Fecha `exact` en formato largo,
  `year` como año, `approx` como «~año», `unknown` como «Desconocida»; la nota debajo.
- **Props:** `person: PersonDto`; `PartialDateText` recibe `{ date, precision }`.
- **Cuándo reutilizar:** ficha de persona; `PartialDateText` en cualquier fecha parcial.
- **Estados:** —

### `PersonForm`, `PartialDateField` y secciones

- **Ruta:** `src/components/persons/person-form.tsx` (`"use client"`),
  `person-form-sections.tsx`, `partial-date-field.tsx`
- **Propósito:** alta y edición de una persona.
- **Anatomía:** secciones en `<fieldset>` (nombre, datos generales, nacimiento, fallecimiento,
  revisión y notas), aviso «fallecimiento → marcar como fallecida», cancelar y guardar.
  `PartialDateField` pide primero la precisión y después la fecha (`exact`) o el año.
- **Props:** `initialValues: PersonFormValues`, `cancelHref`, `personId?` (si existe, edita con
  `PATCH`; si no, crea con `POST`).
- **Cuándo reutilizar:** solo alta/edición de personas.
- **Estados:** enviando (botón deshabilitado, «Guardando…»), errores por campo junto al campo y
  resumen arriba, error general (guardar o persona inexistente).

### `DeletePersonButton`

- **Ruta:** `src/components/persons/delete-person-button.tsx` (`"use client"`)
- **Propósito:** borrado lógico con confirmación.
- **Anatomía:** `ConfirmDialog`; al terminar vuelve al listado.
- **Props:** `personId`.
- **Cuándo reutilizar:** solo la ficha de persona.
- **Estados:** borrando (deshabilitado), error genérico o «tiene vínculos» (`409`).

### `PersonPicker`

- **Ruta:** `src/components/persons/person-picker.tsx` (dentro de un formulario cliente)
- **Propósito:** elegir una persona de una lista de candidatos.
- **Anatomía:** `<fieldset>` con leyenda y un radio por candidato (nombre y años). El error se asocia
  al grupo con `aria-describedby` y `role="alert"`.
- **Props:** `name`, `legend`, `candidates: PersonListItem[]`, `selectedId`, `onSelect`, `error?`.
- **Cuándo reutilizar:** altas que vinculan dos personas (vínculos y parejas). La selección la guarda
  el formulario.
- **Estados:** error de selección.

### `SessionRequired`

- **Ruta:** `src/components/persons/session-required.tsx`
- **Propósito:** aviso de las páginas de personas cuando no hay sesión.
- **Anatomía:** `Alert` de aviso dentro de `<main>`.
- **Props:** ninguna.
- **Cuándo reutilizar:** páginas que requieren sesión; si lo usa otra feature, pasa a `ui/`.
- **Estados:** —

### Composiciones de vínculos (`src/components/parent-child/`)

### `RelativesSection`

- **Ruta:** `src/components/parent-child/relatives-section.tsx`
- **Propósito:** padres o hijos de una persona en su ficha.
- **Anatomía:** título, enlace de añadir y `<ul>` de filas con un enlace (nombre, tipo de
  vínculo y años) y `RemoveLinkButton`.
- **Props:** `personId`, `role` (`"parent" | "child"`), `items: RelativeItem[]`.
- **Cuándo reutilizar:** ficha de persona.
- **Estados:** vacío (texto).

### `LinkRelativeForm`

- **Ruta:** `src/components/parent-child/link-relative-form.tsx` (`"use client"`)
- **Propósito:** vincular una persona existente como padre/madre o hijo/a.
- **Anatomía:** `PersonPicker`, selector de tipo, cancelar y guardar. El error por falta de
  selección desaparece al elegir.
  La página usa `Pagination` para recorrer los candidatos.
- **Props:** `personId`, `role`, `candidates: PersonListItem[]`.
- **Cuándo reutilizar:** solo el alta de vínculos. Sin candidatos, el aviso lo pinta la página.
- **Estados:** enviando («Guardando…», deshabilitado), error de regla, duplicado o general.

### `RemoveLinkButton`

- **Ruta:** `src/components/parent-child/remove-link-button.tsx` (`"use client"`)
- **Propósito:** quitar un vínculo con confirmación.
- **Anatomía:** `ConfirmDialog` con botón `secondary`; su etiqueta accesible y el título nombran a la
  persona. Al terminar refresca la ficha.
- **Props:** `linkId`, `personName` (texto ya resuelto, también si se desconoce).
- **Cuándo reutilizar:** filas de `RelativesSection`.
- **Estados:** quitando (deshabilitado), error genérico.

### `SiblingsSection`

- **Ruta:** `src/components/parent-child/siblings-section.tsx`
- **Propósito:** hermanos de una persona en su ficha, de solo lectura (derivados de los padres).
- **Anatomía:** título y `<ul>` de filas con un enlace (nombre, tipo de hermano y años). En los
  medios hermanos se añade «por parte de» con los padres compartidos. No tiene acciones.
- **Props:** `items: SiblingItem[]`, `parents: RelativeItem[]` (para nombrar a los padres
  compartidos).
- **Cuándo reutilizar:** ficha de persona.
- **Estados:** vacío sin padres («Añade a sus padres…») y vacío con padres.

### Composiciones de parejas (`src/components/partnerships/`)

### `PartnershipsSection`

- **Ruta:** `src/components/partnerships/partnerships-section.tsx`
- **Propósito:** parejas de una persona en su ficha.
- **Componentes internos:** `UnionDates` organiza las fechas y `UnionDate` muestra cada fecha con su nota.
- **Anatomía:** título, enlace «Añadir pareja» y `<ul>` de filas: enlace a la pareja (nombre y
  años), `UnionDates` (un `<dl>` de `UnionDate`: el inicio y, solo si la unión terminó, el fin, cada
  uno con su nota) y las acciones «Editar» y `RemovePartnershipButton`, con etiqueta accesible que
  nombra a la pareja. Así una unión terminada en fecha desconocida («Fin: Desconocida») se distingue
  de una sin final.
- **Props:** `personId`, `items: PartnerItem[]`.
- **Cuándo reutilizar:** ficha de persona.
- **Estados:** vacío (texto).

### `PartnershipFields`

- **Ruta:** `src/components/partnerships/partnership-fields.tsx` (dentro de un formulario cliente)
- **Propósito:** datos de una unión.
- **Anatomía:** `<fieldset>` con el inicio (`PartialDateField` y nota), «¿Terminó la unión?»
  (`SelectField` con pista: «No consta» vale también si enviudó) y, solo con «Sí», el fin y su nota.
- **Props:** `values: PartnershipFormValues`, `errorText(field)`, `onChange(patch)`.
- **Cuándo reutilizar:** alta y edición de uniones.
- **Estados:** errores por campo junto al campo.

### `LinkPartnerForm`

- **Ruta:** `src/components/partnerships/link-partner-form.tsx` (`"use client"`)
- **Propósito:** añadir una unión con una persona existente.
- **Anatomía:** `PartnershipFormAlerts` arriba, `PersonPicker`, `PartnershipFields`, cancelar y
  guardar. El estado vive en `usePartnershipForm` (`src/hooks/`), compartido con la edición.
  Valida con el esquema de la API antes de enviar; al guardar vuelve a la ficha y refresca.
- **Props:** `personId`, `candidates: PersonListItem[]`.
- **Cuándo reutilizar:** solo el alta de parejas. Sin candidatos, el aviso lo pinta la página, que
  además muestra siempre el enlace a «Nueva persona externa al árbol».
- **Estados:** sin selección, enviando («Guardando…», deshabilitado), errores por campo (fechas y
  reglas de vida), duplicado, persona inexistente o error general.

### `EditPartnershipForm`

- **Ruta:** `src/components/partnerships/edit-partnership-form.tsx` (`"use client"`)
- **Propósito:** corregir las fechas, las notas y el final de una unión.
- **Anatomía:** `PartnershipFormAlerts`, `PartnershipFields`, cancelar y «Guardar cambios». La página
  muestra antes a las dos personas, que no se editan, y un aviso de cómo cambiarlas.
  El formulario valida la unión completa y envía solo los cambios respecto a los valores iniciales.
- **Props:** `personId`, `partnershipId`, `initialValues: PartnershipFormValues`.
- **Cuándo reutilizar:** solo la edición de uniones.
- **Estados:** enviando, errores por campo (fechas y reglas de vida), unión o persona inexistente,
  error general.

### `PartnershipFormAlerts`

- **Ruta:** `src/components/partnerships/partnership-form-alerts.tsx`
- **Propósito:** cabecera de errores de los formularios de unión.
- **Anatomía:** `Alert` de peligro con el error general o, si solo hay errores de campo, «Revisa los
  campos marcados».
- **Props:** `formError`, `hasFieldErrors`.
- **Cuándo reutilizar:** formularios de unión.
- **Estados:** —

### `RemovePartnershipButton`

- **Ruta:** `src/components/partnerships/remove-partnership-button.tsx` (`"use client"`)
- **Propósito:** quitar una unión con confirmación.
- **Anatomía:** `ConfirmDialog` con botón `secondary`; la etiqueta accesible y el título nombran a la
  pareja y el texto aclara que solo se quita la unión. Al terminar refresca la ficha.
- **Props:** `partnershipId`, `partnerName` (texto ya resuelto, también si se desconoce).
- **Cuándo reutilizar:** filas de `PartnershipsSection`.
- **Estados:** quitando (deshabilitado), error genérico.

### Composiciones del árbol (`src/components/tree/`)

### `TreeCanvas`

- **Ruta:** `src/components/tree/tree-canvas.tsx` (`"use client"`)
- **Propósito:** el lienzo del árbol con React Flow: moverse, zoom, controles, minimapa y fondo.
- **Anatomía:**
  - `ReactFlow` con `nodeOrigin` centrado y nodos sin arrastre ni selección
  - `Controls` (sin el botón de interactividad), `MiniMap` y `Background`
  - un `Alert` en un `Panel` si falla una carga
- **Comportamiento:**
  - las posiciones salen de `layoutTree`, y el componente solo las adapta (`flow-elements.ts`)
  - al expandir centra el nodo, sin animación si hay `prefers-reduced-motion`
  - el tema sale de `src/styles/tree-canvas.css`, con tokens semánticos
- **Props:** `graph`, `focusId`, `expandedIds`, `loadedIds`, `initialViewport`. La página lo monta
  con `key={focusId}`, así que cambiar el foco reinicia el estado.
- **Cuándo reutilizar:** solo `/tree`.
- **Estados:** cargando descendientes (en la tarjeta) y error de carga.

### `PersonNode`

- **Ruta:** `src/components/tree/person-node.tsx` (`"use client"`)
- **Propósito:** una persona en el lienzo.
- **Anatomía:**
  - botón principal con nombre, años y «Ver N hijos» / «Ocultar descendientes»
    (`aria-expanded`)
  - pie con «Ficha», «Centrar aquí» (salvo en el foco) e «Info», con etiquetas accesibles que
    nombran a la persona
  - `NodeToolbar` con `PersonNodeDetails`
  - handles invisibles: arriba, abajo y a los lados
  - el foco lleva borde `primary`
- **Props:** `data: PersonNodeData` (`person`, `isFocus`, `isExpanded`, `isLoading`, `onToggle`).
- **Cuándo reutilizar:** nodos `person` de `TreeCanvas`.
- **Estados:**
  - sin hijos: el botón se deshabilita y la tarjeta conserva sus enlaces
  - cargando: `aria-busy`
  - expandida
  - panel abierto: hover, foco, «Info» fijado; Escape lo cierra

### `PersonNodeDetails`

- **Ruta:** `src/components/tree/person-node-details.tsx`
- **Propósito:** panel de datos de una tarjeta.
- **Anatomía:** `<dl>` con nacimiento y fallecimiento (`PartialDateText` y nota), los dos lugares y
  la marca de externo. **Nunca** muestra `notes`.
- **Props:** `person: TreePersonItem`.
- **Cuándo reutilizar:** `PersonNode`.
- **Estados:** —

### `UnionNode`

- **Ruta:** `src/components/tree/union-node.tsx`
- **Propósito:** el punto entre dos parejas, del que cuelgan sus hijos. Es decorativo
  (`aria-hidden`).
- **Props:** —
- **Cuándo reutilizar:** nodos `union` de `TreeCanvas`.
- **Estados:** —

### `TreePersonPicker`

- **Ruta:** `src/components/tree/tree-person-picker.tsx`
- **Propósito:** `/tree` sin foco: buscar a una persona y abrir el árbol en ella.
- **Anatomía:** título, aviso si el foco pedido no existe, `PersonSearch`, `PersonList` con
  `hrefFor` hacia `/tree?focus=<id>` y `Pagination`.
- **Props:** `items`, `q`, `page`, `totalPages`, `previousHref`, `nextHref`, `isFocusMissing`.
- **Cuándo reutilizar:** solo `/tree`.
- **Estados:** vacío, sin coincidencias y foco inexistente.
