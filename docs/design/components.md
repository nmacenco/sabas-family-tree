# Component inventory

> Estado: vigente · Última actualización: 2026-12-09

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
- **Props:** `items: PersonListItem[]` (id, nombre, años formateados, `inTree`).
- **Cuándo reutilizar:** listados de personas. El estado vacío lo pinta la página.
- **Estados:** —

### `PersonSearch`

- **Ruta:** `src/components/persons/person-search.tsx`
- **Propósito:** buscador por nombre del listado.
- **Anatomía:** `<form method="get" role="search">` con etiqueta, input `q` y botón. Funciona sin
  JavaScript (Server Component).
- **Props:** `defaultQuery`, `includeExternal` (conserva `inTree=false`).
- **Cuándo reutilizar:** solo el listado de personas.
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
- **Anatomía:** botón `danger` que abre un `<dialog>` modal con título, texto, cancelar y
  confirmar.
- **Props:** `personId`.
- **Cuándo reutilizar:** solo la ficha de persona.
- **Estados:** borrando (deshabilitado), error genérico o «tiene vínculos» (`409`).

### `SessionRequired`

- **Ruta:** `src/components/persons/session-required.tsx`
- **Propósito:** aviso de las páginas de personas cuando no hay sesión.
- **Anatomía:** `Alert` de aviso dentro de `<main>`.
- **Props:** ninguna.
- **Cuándo reutilizar:** páginas que requieren sesión; si lo usa otra feature, pasa a `ui/`.
- **Estados:** —
