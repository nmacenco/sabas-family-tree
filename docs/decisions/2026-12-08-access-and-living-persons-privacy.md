# Acceso al árbol y privacidad de personas vivas

- **Date:** 2026-12-08
- **Status:** accepted

## Context

El árbol contiene datos personales de familiares, incluidas personas vivas. Hace falta decidir
quién puede ver y editar, cómo proteger los datos de personas que aún viven y qué significa
`owner_id` en los registros. La política pública del sitio no está definida, así que la v1 se
define restrictiva.

## Decision

1. **Roles:** se usan los roles existentes de `users.role`.
   - `member`: puede ver y editar el árbol completo.
   - `admin`: además administra usuarios y roles.
   - Sin acceso anónimo ni público en v1. Toda lectura requiere sesión, según
     `docs/architecture/security-permissions.md`.
2. **Personas vivas:** `is_living` (boolean, nullable). Las fechas y lugares de nacimiento y
   fallecimiento se ocultan fuera de sesión autenticada salvo que `is_living = false` esté
   registrado explícitamente. Es decir, `true` y `null` se tratan como vivos. La ausencia de
   fecha de fallecimiento no cuenta como prueba de que la persona murió. La API nunca devuelve
   estos campos a sesiones sin permiso; no se confía solo en la UI.
3. **`owner_id` es autoría, no acceso.** En todas las tablas con `owner_id`, la columna registra
   qué usuario creó el registro (`owner_id` → `users.id`). No restringe la lectura ni la
   edición: como todos los `member` ven y editan el árbol completo, `owner_id` no define
   permisos. Se mantiene el nombre `owner_id` por la convención de `AGENTS.md`.
   `ON DELETE RESTRICT`: no se puede borrar un usuario que haya creado registros, para no perder
   la autoría. Si algún día hace falta desactivar usuarios, se usará un estado en `users`, no un
   borrado.

## Alternatives considered

- **Público por defecto:** descartado. Expone datos de vivos sin consentimiento.
- **Deducir "vivo" por la ausencia de fecha de fallecimiento:** descartado. Una fecha faltante
  no prueba que la persona viva ni que haya muerto. El campo explícito evita exposiciones por
  error.
- **Roles por rama o por persona:** descartado para v1. Agrega una matriz de permisos que aún
  no hace falta.
- **Renombrar `owner_id` a `created_by`:** descartado. `AGENTS.md` fija `owner_id`; cambiar el
  nombre rompería la convención del repo sin ganar claridad, ya que el significado queda
  definido aquí.

## Consequences

- La lógica de permisos vive en la capa de servidor (`withAuth`, route handlers) y se cubre con
  tests de 401, 403 y de filtrado de campos, incluido el caso `is_living = null`.
- La decisión de quién puede ser `member` debe confirmarse antes de invitar a usuarios reales.
- Una política pública futura requiere un ADR nuevo que la reemplace.
- Los datos reales de familiares no se usan en fixtures ni en el repositorio (ver
  [primary-keys-and-source-of-truth](2026-12-08-primary-keys-and-source-of-truth.md)).
