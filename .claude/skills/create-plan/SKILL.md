---
name: create-plan
description: Crea un plan de implementación en docs/plans/ para una tarea de arbol-genealogico-sabas, con fases verticales, contratos públicos y checkpoints de revisión, siguiendo AGENTS.md. Úsalo cuando se pida planificar una tarea, milestone o feature antes de implementarla.
disable-model-invocation: true
user-invocable: true
---

# Cómo crear un plan

## Fase 1: análisis (plan mode nativo)

Entra en plan mode con `EnterPlanMode` y explora el código antes de escribir nada.
Mientras estés en plan mode no escribas archivos.

1. Lee `AGENTS.md` y clasifica la petición (Tier 1 o Tier 2). Si es Tier 1, lee los docs
   canónicos que apliquen: `docs/architecture/{overview,data-model,config-env,security-permissions,testing}.md`,
   `docs/features/<feature>.md` si existe (si no existe, la feature no existe) y, para UX/UI,
   `docs/design/{ui,components,ux}.md`. Lee siempre `docs/architecture/code-quality.md`: el
   plan debe proponer una estructura de código que lo cumpla.
2. Lee `docs/plans/README.md` y `docs/plans/roadmap.md` para ubicar la tarea en un milestone
   y no duplicar trabajo ya planificado.
3. Si el usuario no indicó la tarea, pídela antes de seguir.
4. Explora el código relevante. En la fase de bases todavía no hay `src/` ni scaffold Next.js:
   en ese caso el plan describe los archivos a crear siguiendo `docs/blueprint/` y
   `AGENTS.md > Structure`, y lo dice explícitamente.
5. Define las fases. Pregunta la granularidad con `AskUserQuestion`:
   - Mínima (1 fase).
   - Intermedia (1-3 fases).
   - Muy granular (+3 fases).
   Sugiere qué tarea entra en cada fase.
6. Especifica los contratos públicos que cambian en cada fase (ver "Contratos públicos" abajo).
   Si el usuario no los indica, propón tú con base en la descripción.
7. Presenta el plan y espera acuerdo explícito sobre contratos y fases. No pases a la
   fase 2 sin ese acuerdo.

## Fase 2: escribir el plan

Tras la aprobación, sal de plan mode con `ExitPlanMode` y escribe el archivo:

- **Ruta**: `docs/plans/<slug>.md`, con `<slug>` en kebab-case (milestone o nombre de la tarea).
  Ejemplo: `docs/plans/feature-arbol-personas.md`.
- Si el plan corresponde a un milestone de `docs/plans/roadmap.md`, referéncialo en el
  contexto del plan. No modifiques el roadmap salvo que se pida.
- Tras guardarlo, reporta la ruta y ofrece dos siguientes pasos: revisar el plan o
  ejecutarlo con `execute-plan`. Un commit solo se hace si el usuario lo pide explícitamente.
  Aprobar un plan no equivale a pedir implementación, staging ni commit.

## Formato del plan

**Idioma**: el contenido del plan va en español (docs internos, según `AGENTS.md > Language Policy`).
Identificadores, rutas, nombres de tablas, claves i18n y comandos van en inglés.

Secciones obligatorias, en este orden:

### 🎯 Objetivo
1-3 frases que resumen el resultado esperado.

### 👀 Contexto
- Archivos, carpetas y docs relevantes, enlazados con rutas relativas al repo.
- Docs de `AGENTS.md` que aplican (por nombre de sección) y por qué.
- Estado actual: qué existe y qué falta (la fase de bases no tiene `src/`).

### 🪜 Fases
Cada fase tiene una descripción breve y una lista de tareas en checkboxes (`- [ ]`).

Reglas de cada fase:

- **Corte vertical**: no separes el controlador de la ruta y el servicio que invoca en fases
  distintas. Una fase se puede commitear sin romper el build y con sus tests en verde.
- **Feedback temprano**: la fase 1 debe dejar algo que el usuario pueda ver, ejecutar o probar.
- **Una responsabilidad por fase**: no mezcles añadir dependencias con la primera
  implementación de un caso de uso.
- **Documentación incluida**: cada fase incluye sus docs según la tabla "Documentation sync"
  de `AGENTS.md` (`docs/features/`, `data-model.md`, `docs/design/`, ADR, `config-env.md`,
  changelog). Una feature sin `docs/features/<feature>.md` no existe.
- **Tests incluidos**: lista los tests exigidos por `AGENTS.md > Testing Minimums` para lo
  que la fase toca (funciones puras de `src/lib`, schemas Zod, route handlers con 401/400/404-409).
  Si toca el edge de seguridad (`api-helpers.ts`, mapper de errores, `patch.ts`), incluye
  `pnpm run test:coverage`.
- **Calidad incluida**: cada fase tiene una subsección `#### Calidad` con lo que pide la
  checklist "Al planificar" de `docs/architecture/code-quality.md`: capa de cada pieza
  (edge, core `src/lib/`, datos, Server/Client Component), tipos fuente, módulos reutilizados,
  riesgos de calidad previsibles y excepciones de lint previstas (idealmente ninguna).
- **Tareas finales obligatorias**, en este orden, al cerrar cada fase:
  1. "Ejecutar `pnpm run format`, `pnpm run lint` y `pnpm run typecheck`; corregir si hay fallos." Si los scripts
     todavía no existen en `package.json`, la tarea debe decir que la verificación es
     pendiente hasta el scaffold (ver `docs/plans/roadmap.md`).
  2. "Preguntar si se quiere revisar los cambios antes de continuar o seguir con la siguiente fase."

### ⏭️ Próximo paso
Una sola frase: qué fase o tarea sigue.

## Contratos públicos

Considera solo los tipos que cambien; si un tipo no cambia, no lo menciones en el plan:

- **Route handlers** `src/app/api/v1/...`: método, ruta, body Zod, códigos de respuesta de la
  taxonomía de errores de `AGENTS.md` (VALIDATION_ERROR, UNAUTHORIZED, FORBIDDEN, NOT_FOUND,
  DUPLICATE, DB_ERROR, SERVER_ERROR).
- **Servicios y funciones de `src/lib/`**: firma y responsabilidad.
- **Schema Drizzle** `src/db/schema/<entity>.ts`: tablas, columnas, FKs con `ON DELETE`
  explícito, índices, soft delete con `deleted_at`.
- **Validadores Zod** en `src/lib/validators.ts`, y PATCH con `partialWithoutDefaults`.
- **Claves i18n** en `messages/es.json` para cualquier texto visible.
- **Tests**: suites y casos nuevos o modificados (`__tests__/unit/`).
- **Estructura de módulos**: archivos nuevos en `src/lib/<feature>/`, `src/components/<feature>/`,
  etc., con su responsabilidad en una línea, respetando las capas de `docs/architecture/code-quality.md`.
- **Decisiones**: ADR nuevo en `docs/decisions/` si hay un trade-off.

## Reglas de ejecución del plan

- **Plan-only significa sin código de aplicación**: si el usuario solo pide el plan, no
  cambies código, no ejecutes la app y no añadas dependencias. Crear el archivo del plan
  (y docs mínimos si se piden) es lo único permitido.
- **Si el entorno bloquea escrituras** (plan mode estricto): muestra el plan completo en el
  chat para que el usuario lo guarde, o pide permiso para salir de read-only. No termines el
  turno sin un camino para obtener el contenido del archivo.
- **Tareas de seguimiento**: en plan-only usa como máximo una tarea, la de guardar el plan.
  Las fases van dentro del documento, no como tareas separadas.
- **Idioma del chat**: sigue el idioma del usuario en el chat; el archivo siempre en español.
