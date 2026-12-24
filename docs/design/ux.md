# UX rules

> Estado: vigente · Última actualización: 2026-12-08

Reglas que toda pantalla y componente de la app deben seguir. Son normas para el trabajo
futuro: lo que ya esté implementado se verifica en el código.

## Idioma

- Todo texto visible sale de `messages/es.json` vía `next-intl`. Un literal visible en JSX bloquea
  el cambio. Ver `AGENTS.md > Language Policy`.

## Estados

Toda vista con datos remotos cubre tres estados además del contenido:

- **Loading:** indica que hay una carga en curso con un texto o un indicador. No dejes la pantalla
  en blanco.
- **Empty:** explica que no hay datos y qué hacer (p. ej. "Añade la primera persona"). Nunca un
  listado vacío sin texto.
- **Error:** mensaje claro y accionable, con `--danger` solo como acento. Sin detalles técnicos ni
  stack traces; los códigos siguen la taxonomía de `AGENTS.md > API Conventions`.

## Feedback

- Toda acción del usuario tiene respuesta visible: éxito, error o progreso.
- Las acciones destructivas piden confirmación explícita antes de ejecutarse.
- El color no es el único canal de información: un estado de error también lleva texto o icono.

## Formularios

- Cada campo tiene una etiqueta visible asociada (`label`), no solo placeholder.
- El error de un campo aparece junto al campo y se asocia con `aria-describedby`.
- Los errores de validación de Zod en el edge se muestran en el idioma activo, desde las claves de i18n
  (nunca el mensaje crudo de Zod).
- El botón principal está deshabilitado mientras la petición está en curso, para evitar envíos
  dobles.

## Responsive

- Diseño de móvil primero. Los contenidos se apilan en una columna por defecto y amplían con
  breakpoints de Tailwind.
- Ninguna acción depende de hover. Los elementos táctiles tienen un área de toque razonable.
- Las tablas largas tienen un contenedor con desplazamiento horizontal, sin romper el layout de la
  página. El árbol es un lienzo (React Flow): moverse arrastrando, zoom con la rueda o con el
  pellizco, y botones de zoom y de ajustar a pantalla.

## Lienzo del árbol

- La vista inicial centra la persona enfocada, salvo que la URL traiga un viewport.
- Clic o Enter en el botón principal de una tarjeta expande o pliega una generación de
  descendientes. Después el lienzo centra la tarjeta.
- «Centrar aquí» cambia el foco y recarga sus dos generaciones de ancestros.
- **Panel de detalle:** se abre con hover, con foco del teclado o con «Info». Este último existe
  porque en el móvil no hay hover. Escape lo cierra.
- **URL:** moverse y expandir actualizan la URL sin añadir entradas al historial, así que el enlace
  copiado reproduce la vista.
- Las tarjetas no se arrastran: la posición la decide el layout.

## Accesibilidad

- **Contraste:** texto y fondo cumplen WCAG AA (≥ 4.5:1) en ambos modos. Los pares están
  listados en `docs/design/ui.md` y se comprueban en `__tests__/unit/tokens.test.ts`.
- **Foco visible:** todo elemento interactivo muestra un anillo de foco con el token `--ring`
  (`focus-visible:outline-ring` o equivalente). No quites el foco sin sustituirlo.
- **Semántica:** usa elementos nativos (`button`, `a`, `label`, `ul`) antes que `div` con
  eventos.
- **Teclado:** todo lo que se puede hacer con el ratón se puede hacer con el teclado, en un orden
  de foco lógico.

## Motion

- Las animaciones son breves y tienen un propósito (indicar cambio de estado).
- Respetan `prefers-reduced-motion`: sin animaciones o con transiciones mínimas cuando el usuario
  lo pide. El centrado animado del árbol pasa a ser instantáneo.

## Dark mode

- El modo oscuro sigue `prefers-color-scheme` y se implementa con tokens semánticos
  (`docs/design/ui.md`).
- Ninguna pantalla define colores propios para el modo oscuro: si un color no funciona en oscuro,
  se corrige el token, no el componente.
- No hay toggle de tema. Si se añade, requiere un ADR propio.
