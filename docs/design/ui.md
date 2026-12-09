# UI tokens

> Estado: vigente · Última actualización: 2026-12-08

Documenta la paleta y los tokens de color. La fuente de implementación es
`src/styles/tokens.css`, conectada a Tailwind desde `src/app/globals.css`. Sin CSS inline.

Pendiente de documentar en este archivo: tipografía, espaciado, radios, sombras y breakpoints.

## Capas

| Capa        | Dónde                                | Uso                                                        |
|-------------|--------------------------------------|------------------------------------------------------------|
| Primitivos  | `--palette-<familia>-<paso>` en `:root` | Solo definir la paleta. Nunca en componentes.           |
| Semánticos  | `--<nombre>` en `:root` y en modo oscuro | Lo que usan los componentes.                        |

Los semánticos apuntan a primitivos con `var(--palette-…)`. No escribas hex fuera de
`tokens.css`.

## Primitivos

| Familia   | Pasos                                 | Rol                                  |
|-----------|---------------------------------------|--------------------------------------|
| `brand`   | 50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950 | Marca (teal)              |
| `neutral` | 50 … 950                              | Textos, fondos y bordes (zinc)       |
| `success` | 50 … 950                              | Éxito (green)                        |
| `warning` | 50 … 950                              | Aviso (amber)                        |
| `danger`  | 50 … 950                              | Peligro y error (red)                |

## Semánticos

Cada token tiene un valor en modo claro y otro en modo oscuro. Los valores son el primitivo
al que apunta.

| Token                | Uso                                           | Claro            | Oscuro           |
|----------------------|-----------------------------------------------|------------------|------------------|
| `--background`       | Fondo de la página                            | neutral-50       | neutral-950      |
| `--foreground`       | Texto principal                               | neutral-900      | neutral-50       |
| `--surface`          | Tarjetas y paneles                            | neutral-100      | neutral-900      |
| `--surface-muted`    | Superficies secundarias                       | neutral-200      | neutral-800      |
| `--border`           | Bordes y separadores                          | neutral-300      | neutral-700      |
| `--muted-foreground` | Texto secundario, descripciones, metadatos    | neutral-600      | neutral-400      |
| `--primary`          | Acción principal                              | brand-700        | brand-400        |
| `--primary-foreground` | Texto sobre `--primary`                     | neutral-50       | neutral-950      |
| `--accent`           | Resaltado suave                               | brand-100        | brand-900        |
| `--success`          | Estado de éxito                               | success-700      | success-400      |
| `--warning`          | Estado de aviso                               | warning-700      | warning-400      |
| `--danger`           | Estado de peligro o error                     | danger-700       | danger-400       |
| `--ring`             | Anillo de foco                                | brand-600        | brand-400        |

En Tailwind se usan como `bg-primary`, `text-muted-foreground`, `border-border`, `ring-ring`, etc.
(mapeo en `@theme inline` de `src/app/globals.css`).

## Contraste

Los pares texto/fondo siguientes deben cumplir WCAG AA (≥ 4.5:1) en ambos modos. Lo comprueba
`__tests__/unit/tokens.test.ts`:

- `--foreground` sobre `--background`
- `--muted-foreground` sobre `--surface`
- `--primary-foreground` sobre `--primary`
- `--success`, `--warning` y `--danger` sobre `--background` y sobre `--surface`

Los tokens de estado no están comprobados sobre `--surface-muted` ni `--accent`: no los uses
como texto sobre esos fondos sin añadir el par al test.

Si añades un par de texto nuevo sobre un fondo de color, añádelo al test.

## Reglas

- **Los componentes solo usan semánticos.** Nada de `text-zinc-600`, `bg-blue-500` ni hex en
  `src/components/**` ni `src/app/**`.
- **Primitivos fuera de componentes.** Los primitivos existen para la página de tokens y para
  definir la paleta. No los uses en componentes.
- **Modo oscuro automático.** Sigue `prefers-color-scheme`. No hay toggle; un toggle exige ADR.
- **Guardarraíl de lint.** ESLint marca como error, en `src/components/**` y `src/app/**`:
  - colores crudos de Tailwind (familias `slate`, `gray`, `zinc`, `neutral`, `red`, `blue`, …),
    `white` y `black`;
  - primitivos (`bg-palette-brand-500`, `text-palette-danger-700`, …);
  - literales `#hex`, `rgb(`, `rgba(`.

  Detecta también las clases con prefijo de variante (`dark:bg-zinc-900`, `hover:text-red-600`,
  `md:border-blue-300`). Limitación conocida: un string que empiece por `#` seguido de 3–8
  caracteres hex (p. ej. `href="#faded"`) da falso positivo; usa la excepción de abajo.
- **Excepciones.** Solo si no hay semántico posible, con una línea justificada:
  `// eslint-disable-next-line no-restricted-syntax -- <motivo>`. La única zona excluida del
  guardarraíl es `src/app/design/tokens/**`, la página que documenta la paleta.

## Cómo cambiar la paleta

1. Edita los valores `--palette-<familia>-<paso>` en `src/styles/tokens.css`. Es el único bloque
   que cambia.
2. Si cambias un semántico (qué primitivo usa), edita su línea en `:root` y en el bloque de
   modo oscuro.
3. Ejecuta `pnpm run test`: el test de tokens comprueba estructura y contraste.
4. Abre `/design/tokens` con `pnpm run dev` y revisa claro y oscuro (cambia el esquema del
   sistema). La página responde 404 en producción.

Para añadir un token semántico nuevo: defínelo en ambos bloques de `tokens.css`, mapéalo en
`@theme inline` de `src/app/globals.css` y añádelo a la lista de `__tests__/unit/tokens.test.ts`.
