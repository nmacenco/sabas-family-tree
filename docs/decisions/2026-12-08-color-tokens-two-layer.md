# Tokens de color en dos capas y modo oscuro por media query

- **Date:** 2026-12-08
- **Status:** accepted

## Context

La app tenía dos colores en `src/app/globals.css` y una página que usaba un color crudo de
Tailwind (`text-zinc-600`). Cambiar la paleta exigía tocar componentes, y el modo oscuro solo
reasignaba esos dos colores. Hacían falta tokens que permitan cambiar la paleta de toda la app
editando un único bloque, con soporte de modo oscuro automático y sin dependencias nuevas.

## Decision

Los tokens de color se definen en dos capas en `src/styles/tokens.css`:

- **Primitivos** (`--palette-{brand,neutral,success,warning,danger}-{50…950}`): los únicos
  lugares donde se escriben valores hex.
- **Semánticos** (`--background`, `--foreground`, `--surface`, `--surface-muted`, `--border`,
  `--muted-foreground`, `--primary`, `--primary-foreground`, `--accent`, `--success`, `--warning`,
  `--danger`, `--ring`): apuntan a primitivos con `var(--palette-…)`. Se definen en el modo claro
  (`:root`) y en el oscuro (`@media (prefers-color-scheme: dark)`).

Tailwind se conecta mediante `@theme inline` en `globals.css`, que mapea cada `--color-*` a su
semántico. Los componentes usan solo semánticos. El modo oscuro es automático por
`prefers-color-scheme`, sin toggle ni estado de cliente.

## Alternatives considered

- **Solo semánticos, sin primitivos:** más simple, pero cada semántico llevaría su hex y no habría
  una escala única que cambiar. Cambiar la marca obligaría a tocar varios tokens.
- **Modo oscuro por clase `.dark` con toggle:** permite que el usuario elija, pero exige estado en
  cliente y un script inline para evitar parpadeo al cargar. El plan no incluye toggle; si se
  quiere, requiere un ADR propio.
- **`next-themes`:** añade una dependencia y un componente cliente solo para lo que una media
  query ya resuelve.
- **Paleta en `tailwind.config` (JS):** Tailwind v4 es CSS-first y el proyecto no tiene archivo de
  configuración JS de Tailwind.

## Consequences

- Cambiar la paleta es editar los primitivos en `tokens.css`. El test
  `__tests__/unit/tokens.test.ts` comprueba que cada semántico existe en ambos modos, apunta a un
  primitivo existente y cumple contraste AA (≥ 4.5:1) en los pares texto/fondo críticos.
- **Deuda:** el mapeo de `@theme inline` en `globals.css` se mantiene a mano. El test no comprueba
  que cada semántico esté mapeado; un semántico nuevo sin mapeo no genera utilidad de Tailwind.
- **Riesgo:** los primitivos quedan expuestos como utilidades (`bg-palette-*`) para la página de
  tokens. La regla de documentación pide usar solo semánticos en componentes; el lint bloquea
  colores crudos, pero no primitivos.
- El modo oscuro sigue al sistema del usuario; no hay forma de forzar un modo hasta que exista un
  ADR de toggle.
