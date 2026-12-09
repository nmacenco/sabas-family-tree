# Code quality

> Estado: vigente · Última actualización: 2026-12-09

Reglas de calidad de código para front y back. Son obligatorias al **planificar**
(`create-plan`), al **escribir código** (`execute-plan` o cualquier cambio) y al **revisar**
(`review-staged`). Complementan a `AGENTS.md`: si hay conflicto, manda `AGENTS.md`.

Cada regla indica cómo se hace cumplir:

- **[tsc]**: la rompe `pnpm run typecheck` (`tsconfig.json`).
- **[lint]**: la rompe `pnpm run lint` (`eslint.config.mjs`).
- **[format]**: la rompe `pnpm run format:check` (Prettier, `.prettierrc.json`).
- **[review]**: no hay check automático; la verifica el agente al escribir y `review-staged` al revisar.

Un check en verde no demuestra calidad: las reglas **[review]** son igual de obligatorias.

---

## 1. Principios

1. **Lo más simple que funcione.** Sin abstracciones, capas, flags ni parámetros "por si acaso".
   Una abstracción nace con el segundo uso real, no antes. **[review]**
2. **Una responsabilidad por módulo y por función.** Si para nombrarla necesitas "y", sepárala. **[review]**
3. **Nombres que explican.** Verbos para funciones (`createPerson`, `parsePartialDate`),
   sustantivos para datos, booleanos con `is/has/can/should`. Sin abreviaturas crípticas
   (`p`, `tmp`, `data2`). Inglés siempre (`AGENTS.md > Language Policy`). **[review]**
4. **Sin código muerto.** Nada de código comentado, variables o exports sin uso, `TODO` sin
   referencia a un plan o issue. **[lint]** para variables; **[review]** para el resto.
5. **Comentarios para el porqué, no el qué.** El código dice qué hace; el comentario explica
   una restricción, un trade-off o un gotcha (ver `src/db/client.ts`). **[review]**
6. **Fallar pronto y explícito.** Guard clauses y early return en vez de anidar; errores con
   mensaje claro; nunca un `catch` vacío ni un fallback silencioso que oculte un fallo. **[review]**
7. **Consistencia antes que preferencia.** Si el repo ya resuelve algo de una forma
   (helpers de API, `cn()`, `partialWithoutDefaults`), se usa esa forma. **[review]**

## 2. Límites medibles

| Límite                            | Valor | Check    |
|-----------------------------------|-------|----------|
| Líneas por archivo (sin blancos/comentarios) | 300 | [lint] `max-lines` (no aplica a tests) |
| Complejidad ciclomática por función | 10  | [lint] `complexity` |
| Profundidad de bloques anidados   | 3     | [lint] `max-depth` |
| Parámetros por función            | 4     | [lint] `max-params` → usa un objeto con nombre |
| Ternarios anidados                | 0     | [lint] `no-nested-ternary` |
| Líneas por función                | ~50 orientativo | [review] |
| Props por componente              | ~7 orientativo  | [review] → divide o agrupa |

Si un límite se supera, la respuesta por defecto es **dividir** (extraer función, subcomponente
o módulo), no desactivar la regla.

## 3. Formato

- Prettier es dueño del formato: comillas dobles, `;`, trailing commas, 100 columnas, LF.
  No discutas estilo en revisión ni lo arregles a mano: `pnpm run format`. **[format]**
- ESLint no tiene reglas de estilo que choquen con Prettier (`eslint-config-prettier` va al
  final de `eslint.config.mjs`). **[lint]**
- Excluidos (`.prettierignore`): Markdown (`docs/**` se formatea a mano), migraciones de
  `drizzle/`, lockfile, artefactos generados y `.claude/`.

## 4. TypeScript (front y back)

- `strict` + `noUncheckedIndexedAccess`, `noImplicitReturns`, `noImplicitOverride`,
  `noFallthroughCasesInSwitch`. **[tsc]**
- Prohibido `any`: usa `unknown` y estrecha con guards o Zod. **[lint]**
- Prohibido el non-null assertion `!`: comprueba y lanza, o estrecha el tipo. **[lint]**
- Sin `@ts-ignore` / `@ts-nocheck`; `@ts-expect-error` solo con descripción. **[lint]**
- `import type` para imports solo de tipos (`consistent-type-imports`). **[lint]**
- `===` siempre; `const` por defecto. **[lint]**
- Promesas siempre esperadas o manejadas (`no-floating-promises`, `no-misused-promises`). Un
  "dispara y olvida" deliberado se marca con `void` y un comentario. **[lint]**
- `switch` sobre uniones cubre todos los casos (`switch-exhaustiveness-check`). **[lint]**
- Evita `as` (type assertions). Solo en un edge con el tipo ya verificado, y con comentario. **[review]**
- Tipos derivados de una sola fuente: tipos de fila con `typeof table.$inferSelect`/`$inferInsert`,
  tipos de input con `z.infer<typeof schema>`. No dupliques a mano un tipo que ya existe. **[review]**
- Uniones discriminadas para estados (`{ status: "ok", data } | { status: "error", code }`) en
  vez de varios booleanos u opcionales que pueden contradecirse. **[review]**
- Exports con nombre; `export default` solo donde Next.js lo exige (`page`, `layout`, configs). **[review]**

## 5. Backend

Flujo: **route handler / server action → `src/lib/<feature>/` (core) → Drizzle → Postgres.**

### Route handlers y server actions (edge)

- **Delgados**: parsean y validan con Zod, comprueban sesión (`withAuth`) y permisos, llaman
  al core y traducen el resultado a la respuesta. Sin lógica de negocio ni queries inline. **[review]**
- Validan **todo** input externo (body, params, query) con `safeParse`; un fallo responde
  `apiValidationError`. Nunca confíes en `owner_id` ni en ids de permiso que mande el cliente:
  salen de `session.user.id`. **[review]**
- Respuestas solo vía helpers de `@/lib/api-helpers` y errores solo con la taxonomía de
  `AGENTS.md`; errores de DB con `mapDbError`. Nunca stack traces ni mensajes de Postgres al cliente. **[review]**
- Mutaciones siempre con `withAuth`. **[review]**

### Core (`src/lib/`)

- Funciones con **entrada tipada y salida tipada**, sin conocer `Request`/`NextResponse`:
  se pueden testear sin HTTP. **[review]**
- Lógica pura (parsers, formatters, reglas de integridad del árbol) separada del acceso a
  datos, para testearla sin mocks. **[review]**
- Errores de dominio como clases o resultados tipados, no strings sueltos; el edge los mapea a
  la taxonomía. **[review]**
- Sin estado mutable a nivel de módulo (salvo el cliente `db`). **[review]**

### Datos (Drizzle / Postgres)

- `db` solo desde `@/db/client`; `postgres` solo en `src/db/**`. **[lint]**
- Queries filtran `deleted_at IS NULL` por defecto. **[review]**
- Selecciona solo las columnas necesarias en listados; nada de `select()` completo para
  devolverlo tal cual al cliente si incluye campos internos. **[review]**
- Sin N+1: nada de queries dentro de bucles; usa joins, `inArray()` o la relational API. **[review]**
- Listados siempre paginados (`parsePagination`). **[review]**
- Escrituras multi-tabla en `db.transaction(...)`. **[review]**
- Resto de reglas en `AGENTS.md > Postgres / Drizzle Conventions`.

### Logs

- Sin `console.log` en `src/` (`console.warn`/`console.error` permitidos). Los scripts de
  `scripts/` pueden escribir a stdout. **[lint]**
- Nunca loguees secretos, connection strings, cookies, sesión completa ni datos personales de
  personas vivas. **[review]**

## 6. Frontend

### Server vs Client

- **Server Components por defecto.** `"use client"` solo en la hoja interactiva más pequeña
  posible, no en la página entera. **[review]**
- Los datos se leen en el servidor (Server Component o route handler) y bajan como props
  **serializables y mínimas** (no la fila entera de DB si la UI usa tres campos). **[review]**
- `src/components/**` y `src/hooks/**` no importan `@/db/*`, `drizzle-orm`, `postgres` ni
  `@/lib/auth`. **[lint]**
- Nunca datos de sesión, secretos ni campos privados de personas vivas en props de un Client
  Component si el usuario no puede verlos (`docs/decisions/2026-12-08-access-and-living-persons-privacy.md`). **[review]**

### Componentes

- Un componente por archivo, archivo kebab-case, componente PascalCase. **[review]**
- Props tipadas con un `type <Name>Props` explícito; sin `React.FC`. **[review]**
- Componentes presentacionales: reciben datos y callbacks, no hacen fetch. **[review]**
- Primitivas en `src/components/ui/` sin lógica de dominio; reutiliza antes de crear
  (`docs/design/components.md`). **[review]**
- `key` estable (id del dato), nunca el índice si la lista puede reordenarse o filtrarse. **[review]**
- Clases con `cn()`, solo tokens semánticos, sin CSS inline (`docs/design/ui.md`). **[lint]** colores; **[review]** resto.
- Textos solo vía `next-intl`. **[review]** (bloqueante, `AGENTS.md > Language Policy`).

### Estado y efectos

- Estado derivado se calcula en render; no lo copies a `useState` ni lo sincronices con `useEffect`. **[review]**
- `useEffect` solo para sincronizar con algo externo (DOM, suscripciones). No para fetch de
  datos que puede hacer el servidor, ni para reaccionar a eventos del usuario. **[review]**
- Reglas de hooks y dependencias completas. **[lint]** (`react-hooks/*` de `eslint-config-next`)
- Sin `useMemo`/`useCallback` preventivos: solo con un problema medido o para estabilizar una
  dependencia. **[review]**
- Mutaciones con server actions o route handlers; tras mutar, `revalidatePath`/`revalidateTag`
  o `router.refresh()`, no estado duplicado a mano. **[review]**

### UX y accesibilidad

Estados loading/empty/error, formularios, foco, teclado y responsive: obligatorios según
`docs/design/ux.md`. **[review]**

## 7. Tests

Mínimos en `AGENTS.md > Testing Minimums` y `docs/architecture/testing.md`. Además:

- Un test por comportamiento, con nombre que lo describe (`returns 409 when the person already exists`). **[review]**
- Estructura arrange / act / assert; sin lógica condicional dentro del test. **[review]**
- Aserciones concretas (`toEqual` del envelope, código y status), no solo `toBeDefined()`. **[review]**
- Los tests siguen las reglas de este documento salvo `max-lines` y `no-console`. **[lint]**
- Nombres de tests (`describe`/`it`), comentarios y mensajes de error en inglés
  (`AGENTS.md > Language Policy`). **[review]**

## 8. Excepciones

Desactivar una regla solo en la línea afectada y con motivo:

```ts
// eslint-disable-next-line complexity -- mapping table of 12 Postgres codes; splitting hurts readability
```

- Prohibido desactivar reglas a nivel de archivo o de carpeta sin ADR.
- Cambiar un límite o quitar una regla de `eslint.config.mjs`/`tsconfig.json` exige actualizar
  este documento y, si es un trade-off, un ADR.

## 9. Checklists para agentes

### Al planificar (`create-plan`)

Cada fase del plan incluye una subsección **"Calidad"** que indica:

- Dónde vive cada pieza según la capa (edge, core `src/lib/`, datos, Server/Client Component)
  y qué módulo nuevo se crea o qué existente se reutiliza.
- Tipos fuente (`$inferSelect`, `z.infer`) y uniones discriminadas que se introducen.
- Riesgos de calidad previsibles: archivo que se acerca a 300 líneas, componente que pide
  `"use client"`, query que podría ser N+1, props que exponen datos privados.
- Excepciones de lint previstas (idealmente ninguna), con motivo.

### Al escribir código (`execute-plan`)

- [ ] Cada archivo tocado respeta las capas de §5 y §6.
- [ ] Sin `any`, `!`, `as` sin justificar, `console.log`, código comentado ni `TODO` huérfano.
- [ ] Nombres en inglés y descriptivos; funciones pequeñas con early return.
- [ ] Input externo validado con Zod en el edge; errores con la taxonomía.
- [ ] `"use client"` solo donde hace falta; props mínimas y serializables.
- [ ] Tests según §7; `pnpm run lint`, `pnpm run typecheck`, `pnpm run format:check` y
      `pnpm run test` en verde.

### Al revisar (`review-staged`)

Revisa las reglas **[review]** de este documento sobre el diff stageado. Una violación de capa
(§5/§6), de seguridad o de i18n es **bloqueante**; las de estilo y límites orientativos son
sugerencias salvo que dañen la legibilidad de forma clara.
