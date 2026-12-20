# Configuration and environment

> Estado: draft · Última actualización: 2026-12-09

## Environment files

- `.env.example`: contrato público sin valores reales.
- `.env`: valores locales secretos, ignorados por Git. Es el archivo que leen tanto Next.js como
  los scripts `db:*` y `drizzle.config.ts` (vía `dotenv/config`, que no lee `.env.local`). No
  uses `.env.local` para las URLs de base de datos: las migraciones no las verían.

## Database connections

- `DATABASE_URL`: transaction pooler, puerto 6543, runtime con `prepare: false`.
- `SUPABASE_DB_URL`: session pooler, puerto 5432, migraciones y seeds.

## Public configuration

Solo variables explícitamente públicas pueden usar el prefijo `NEXT_PUBLIC_`.
Nunca expongas secretos, tokens ni datos de sesión.

## Variable inventory

Mantén aquí una tabla con nombre, propósito, entorno, obligatoriedad y carácter
público/secreto, pero nunca escribas valores reales.

| Variable | Propósito | Entorno | Obligatoria | Carácter |
|---|---|---|---|---|
| `DATABASE_URL` | Conexión runtime, transaction pooler (6543). | Runtime | Sí | Secreta |
| `SUPABASE_DB_URL` | Conexión de sesión (5432) para migraciones y `drizzle-kit`. | Scripts | Sí para `db:*` | Secreta |

Notas de la fase de bases:

- `src/db/client.ts` lanza un error al importarse si falta `DATABASE_URL`. Los tests unitarios
  no importan el cliente de DB.
- `scripts/db-migrate.ts`, `scripts/seed.ts` (`pnpm run db:seed`) y `drizzle.config.ts`
  requieren `SUPABASE_DB_URL`. El seed inserta el usuario fijo del stub de sesión
  (`DEV_USER_ID`, necesario para la FK `owner_id`) y personas inventadas; es idempotente. Nunca
  datos reales.
- `.env.example` contiene también plantillas `NEXT_PUBLIC_SUPABASE_*` y `AUTH_SECRET`, que
  todavía ningún código usa. Se documentarán cuando existan consumidores.
