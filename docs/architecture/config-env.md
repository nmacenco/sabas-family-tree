# Configuration and environment

> Estado: draft · Última actualización: 2026-12-05

## Environment files

- `.env.example`: contrato público sin valores reales.
- `.env.local`: valores locales secretos, siempre ignorados por Git.

## Database connections

- `DATABASE_URL`: transaction pooler, puerto 6543, runtime con `prepare: false`.
- `SUPABASE_DB_URL`: session pooler, puerto 5432, migraciones y seeds.

## Public configuration

Solo variables explícitamente públicas pueden usar el prefijo `NEXT_PUBLIC_`.
Nunca expongas secretos, tokens ni datos de sesión.

## Variable inventory

Mantén aquí una tabla con nombre, propósito, entorno, obligatoriedad y carácter
público/secreto, pero nunca escribas valores reales.
