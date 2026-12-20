# arbol-genealogico-sabas

Aplicación web para registrar, visualizar y mantener el árbol genealógico de una familia.

**Estado:** núcleo del árbol en desarrollo. Primera feature: [personas](docs/features/persons.md).

Puesta en marcha local: copia `.env.example` a `.env` con tus URLs de Supabase y ejecuta
`pnpm install`, `pnpm run db:migrate`, `pnpm run db:seed` (usuario de desarrollo y personas
inventadas) y `pnpm run dev`; abre `/persons`.

- Contrato operativo para humanos y agentes: [`AGENTS.md`](AGENTS.md)
- Documentación canónica: [`docs/README.md`](docs/README.md)
- Próximos pasos: [`docs/plans/roadmap.md`](docs/plans/roadmap.md)
