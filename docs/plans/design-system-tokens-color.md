# Plan: reglas UX/UI y tokens de color

### 🎯 Objetivo
Dejar definidas las reglas de UX/UI del proyecto (`docs/design/`) y una estructura de tokens de color en dos capas (primitivos y semánticos) en `src/styles/tokens.css`, de modo que cambiar la paleta de toda la app sea editar un solo bloque. Incluye soporte de modo oscuro automático por `prefers-color-scheme`.

### 👀 Contexto
- Milestone: no está en `docs/plans/roadmap.md`; encaja como trabajo transversal posterior al Milestone 1 (scaffold). No modifica el roadmap salvo que se pida.
- Estado actual:
  - `src/app/globals.css`: solo `--background` / `--foreground` y el bloque `@theme inline` con dos colores. Sin modo oscuro por tokens (solo un `@media` que reasigna esos dos).
  - `src/app/page.tsx`: usa `text-zinc-600` (color crudo de Tailwind, viola la regla de tokens).
  - `src/app/layout.tsx`: sin cambios previstos.
  - `docs/design/ui.md`, `docs/design/components.md`, `docs/design/ux.md`: stubs en estado draft.
  - `src/lib/cn.ts`: no existe; `AGENTS.md > Core Conventions` exige el helper `cn()` para componer clases.
  - `src/components/`: no existe.
  - `eslint.config.mjs`: configuración por defecto de `eslint-config-next`.
- `AGENTS.md` que aplica:
  - `Core Conventions`: Tailwind + `cn()`, sin CSS inline, `Server Components` por defecto, una sola librería de iconos.
  - `Language Policy`: código en inglés; textos visibles solo vía i18n (`messages/es.json`).
  - `Testing Minimums`: funciones puras de `src/lib` cubiertas; `cn()` entra en esta regla.
  - `Documentation sync`: UX/UI → `docs/design/{ui,components,ux}.md`; decisión → ADR nuevo; cualquier cambio shippable → changelog.
- Dependencias: ninguna nueva. Tailwind `4.3.3` ya soporta `@theme` y variables CSS.

### 🧭 Decisiones tomadas
- **Granularidad**: intermedia, 3 fases.
- **Tokens**: 2 capas. Primitivos (`--palette-*`) y semánticos (`--background`, `--primary`, …). Los componentes solo usan semánticos.
- **Dark mode**: automático con `prefers-color-scheme`. Sin toggle ni `next-themes`; un toggle exigiría un ADR aparte.
- **`cn()`**: sin dependencias (`clsx`/`tailwind-merge` quedan fuera de este plan).

### 🪜 Fases

#### Fase 1 — Tokens de color y demo visible
Descripción: crea la estructura de tokens, la conecta a Tailwind y la muestra en una página de desarrollo para verificar claro/oscuro.

- [x] Crear `src/styles/tokens.css` con:
  - Primitivos `--palette-{brand,neutral,success,warning,danger}-{50,100,…,950}`.
  - Semánticos en `:root` (claro) y en `@media (prefers-color-scheme: dark) { :root { … } }`: `--background`, `--foreground`, `--surface`, `--surface-muted`, `--border`, `--muted-foreground`, `--primary`, `--primary-foreground`, `--accent`, `--success`, `--warning`, `--danger`, `--ring`.
  - Los semánticos apuntan a primitivos mediante `var(--palette-…)`.
- [x] Editar `src/app/globals.css`: `@import "../styles/tokens.css";` después de `@import "tailwindcss";`; eliminar los `:root` y el `@media` duplicados; mapear en `@theme inline` cada `--color-*` a su semántico.
- [x] Migrar `src/app/page.tsx`: reemplazar `text-zinc-600` por `text-muted-foreground`.
- [x] Crear `src/app/design/tokens/page.tsx`: página con swatches de cada token semántico y de los primitivos. Responde 404 con `notFound()` cuando `process.env.NODE_ENV === "production"`. Textos vía i18n.
- [x] Añadir claves `design.tokens.*` en `messages/es.json`.
- [x] Test `__tests__/unit/tokens.test.ts`: lee `tokens.css` y comprueba que cada token semántico existe en el bloque claro y en el oscuro, y que cada semántico referencia un primitivo existente; y que los pares texto/fondo (`--foreground`/`--background`, `--muted-foreground`/`--surface`, `--primary-foreground`/`--primary`) cumplen contraste WCAG AA (≥ 4.5:1) en ambos bloques.
- [x] Crear ADR `docs/decisions/2026-12-08-color-tokens-two-layer.md` (trade-off: dos capas frente a semánticos solos; dark mode por media query frente a clase).
- [x] Actualizar `docs/design/ui.md`: tabla de primitivos, tabla de semánticos y su uso, regla "componentes solo usan semánticos", cómo cambiar la paleta.
- [x] Añadir entrada en `docs/changelog/2026/2026-12-08.md`.
- [x] Ejecutar `pnpm run lint` y `pnpm run typecheck`; corregir si hay fallos.
- [x] Ejecutar `pnpm run test`; verificar que el test de tokens pasa.
- [x] Verificación manual: `pnpm run dev`, revisar `/` y `/design/tokens` en modo claro y oscuro. *Hecha el 2026-12-09 con capturas de Chromium headless (ver Registro de ejecución).*
- [ ] Preguntar si se quiere revisar los cambios antes de continuar o seguir con la siguiente fase. *Omitido por petición "full plan no stop".*

#### Fase 2 — Reglas UX/UI y helper `cn()`
Descripción: escribe las reglas de diseño que el resto de la app debe seguir y añade el helper de clases.

- [x] Crear `src/lib/cn.ts`: `cn(...inputs: (string | false | null | undefined)[]): string` (unir, filtrar falsy, normalizar espacios). Sin dependencias.
- [x] Crear `__tests__/unit/cn.test.ts`: casos con falsy, cadena vacía, espacios múltiples y entrada vacía.
- [x] Completar `docs/design/ux.md`: estados loading/empty/error, feedback, formularios, responsive, accesibilidad (contraste AA mínimo, foco visible con `--ring`), motion (respeta `prefers-reduced-motion`), dark mode y regla de i18n.
- [x] Completar `docs/design/components.md`: convención `src/components/ui/` (primitivas) frente a `src/components/<feature>/` (composiciones); plantilla de entrada de inventario (propósito, anatomía, props, cuándo reutilizar); lista vacía de momento.
- [x] Actualizar `docs/design/README.md` si cambia el índice, y `docs/README.md` si hace falta enlazar nuevos documentos. *El índice de `docs/design/` no cambia; `docs/README.md` recibe el enlace al ADR de tokens.*
- [x] Añadir entrada en `docs/changelog/2026/2026-12-08.md`.
- [x] Ejecutar `pnpm run lint` y `pnpm run typecheck`; corregir si hay fallos.
- [x] Ejecutar `pnpm run test`; verificar que `cn.test.ts` pasa.
- [ ] Preguntar si se quiere revisar los cambios antes de continuar o seguir con la siguiente fase. *Omitido por petición "full plan no stop".*

#### Fase 3 — Guardarraíl contra colores crudos (opcional)
Descripción: impide que se reintroduzcan colores hardcodeados en la app.

- [x] Añadir en `eslint.config.mjs` una regla `no-restricted-syntax` que detecte clases Tailwind de color crudo (`bg-|text-|border-|ring-` seguidas de `zinc|slate|gray|neutral|red|green|blue|…`, y valores hex/`rgb(`) en `src/components/**` y `src/app/**`.
- [x] Excluir `src/app/design/tokens/**` de la regla (es la página que documenta la paleta).
- [x] Documentar la regla y cómo excepcionarla en `docs/design/ui.md`.
- [x] Añadir entrada en `docs/changelog/2026/2026-12-08.md`.
- [x] Ejecutar `pnpm run lint` y `pnpm run typecheck`; corregir si hay fallos.
- [x] Ejecutar `pnpm run test`.
- [ ] Preguntar si se quiere revisar los cambios antes de continuar o cerrar el trabajo. *Omitido por petición "full plan no stop".*

### 🧪 Verificación end-to-end
- [x] `pnpm run lint`, `pnpm run typecheck`, `pnpm run test` en verde al cerrar cada fase.
- [x] `pnpm run dev`: `/` y `/design/tokens` se ven correctos en claro y oscuro (cambiar el esquema del sistema).
- [x] Prueba de cambio de paleta: cambiar un valor `--palette-brand-*` en `tokens.css` y comprobar que el color `--primary` cambia en toda la app sin tocar componentes. *`--palette-brand-700` → violeta: el swatch `--primary` y el botón principal cambiaron; `--ring` (brand-600) no. Valor restaurado.*
- [x] `pnpm run build` tras la fase 1 para confirmar que la página de desarrollo no rompe el build.

### 📋 Registro de ejecución
- 2026-12-08, `/execute-plan` con "full plan no stop": las tres fases ejecutadas en una sola pasada; los checkpoints de revisión se omitieron por petición.
- **Verificado con evidencia:**
  - `pnpm run lint`: sin errores.
  - `pnpm run typecheck`: sin errores.
  - `pnpm run test`: 5 ficheros, 32 tests en verde (incluye `tokens.test.ts` y `cn.test.ts`).
  - `pnpm run test:coverage`: umbrales del borde de seguridad cumplidos.
  - `pnpm run build`: compila; `/design/tokens` se genera como ruta dinámica.
  - `pnpm run dev` (puerto temporal): `/` 200 y `/design/tokens` 200 con su contenido; `/` ya usa `text-muted-foreground`.
  - `pnpm run start` (build de producción): `/design/tokens` 404, `/` 200.
  - Regla de lint: un fichero temporal con colores crudos produjo 4 errores; el fichero se eliminó después.
- **No verificado:** revisión visual en claro y oscuro, y prueba de cambio de paleta en runtime (ver checkboxes sin marcar).
- **Efecto colateral:** `next dev`/`next build` añadió un bloque `nextjs-agent-rules` y `nextjs-agent-upgrade` a `AGENTS.md`. Se revirtió con `git checkout -- AGENTS.md`. Si Next lo vuelve a añadir, es comportamiento del CLI, no de este plan.
- **Pendiente de decisión:** nada commiteado ni pusheado (no se pidió). El ADR queda como `accepted`.
- 2026-12-09, tras `review-staged`: el guardarraíl detecta clases con prefijo de variante, `white`/`black` y primitivos `palette-*`; la página de tokens compone clases con `cn()`; el test de contraste cubre `--success`/`--warning`/`--danger` sobre `--background` y `--surface`; `ux.md` pide errores de Zod en el idioma activo; `AGENTS.md` refleja que el scaffold ya existe.
- **Riesgos residuales:** ver "Riesgo" y "Deuda" en `docs/decisions/2026-12-08-color-tokens-two-layer.md`. El mapeo de `@theme inline` no tiene test propio.
- 2026-12-09, verificación visual con Chromium headless contra `next dev` (`preferredColorScheme` claro y oscuro): `/` y `/design/tokens` correctos en ambos modos; los semánticos cambian de valor y el texto se lee bien. Corregido después: los swatches de primitivos llevan `border-border` (los pasos 50 en claro y 950 en oscuro ya se distinguen del fondo) y una etiqueta con su paso.

### ⏭️ Próximo paso
Plan cerrado. Siguiente trabajo: Milestone 2 del roadmap (primer `docs/features/<feature>.md`).
