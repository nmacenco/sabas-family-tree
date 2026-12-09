---
name: execute-plan
description: Ejecuta las fases aprobadas de un plan de docs/plans/ en arbol-genealogico-sabas, con verificación basada en evidencia y las reglas de AGENTS.md. Úsalo cuando el usuario pida implementar un plan o una de sus fases.
disable-model-invocation: true
user-invocable: true
---

# Ejecutar un plan aprobado

Al inicio de la respuesta, marca el contexto según `AGENTS.md`:

```
📄 Context: same|changed|new
📕 Skills: execute-plan — ejecutar fases del plan
📚 Docs consulted: <rutas leídas>
📝 Docs planned: <rutas a actualizar>
```

## Pasos

1. **Lee lo necesario**: el plan seleccionado, `AGENTS.md`, `docs/architecture/code-quality.md`,
   `docs/plans/README.md`, y los
   docs canónicos que el plan y la Tier de la tarea exigen. Pide el plan solo si no se puede
   identificar a partir de la petición o del contexto (lista `docs/plans/` si hay duda).

2. **Resuelve las fases autorizadas**:
   - Si el usuario pidió el plan completo o continuar sin pausas, avanza por todas las fases
     sin repetir preguntas de aprobación.
   - Si no, trabaja de una en una y para en el checkpoint de cada fase para preguntar si
     quiere revisar.
   - Autorizar la implementación no autoriza commit, push, PR ni despliegue.

3. **Antes de editar**:
   - Identifica los contratos, los docs aplicables, los riesgos y los criterios de aceptación de la fase.
   - Revisa `git status` y preserva los cambios locales que no sean tuyos. No pises trabajo en curso.
   - Para explorar código: si `codebase-memory` está disponible, usa `list_projects` /
     `search_graph` y confirma la cobertura con `check_index_coverage`; si no, lee las rutas
     conocidas directamente.

4. **Implementa el corte vertical** de la fase respetando `AGENTS.md`:
   - Server Components por defecto; `"use client"` solo con estado, efectos o eventos.
   - Textos visibles solo vía `next-intl` (`messages/es.json`). Un literal en JSX bloquea la fase.
   - Zod en el edge (route handlers); `withAuth` en mutaciones; errores con la taxonomía de `AGENTS.md`.
   - Postgres: `db` solo desde `@/db/client`; migraciones nuevas, nunca editar las aplicadas;
     `git fetch origin main && git rebase origin/main` antes de `pnpm run db:generate`;
     `ON DELETE` explícito; operaciones destructivas solo con confirmación explícita del usuario.
   - Calidad: cumple `docs/architecture/code-quality.md` y la subsección "Calidad" de la fase.
     Antes de dar la fase por cerrada, repasa la checklist "Al escribir código" del doc. No
     desactives reglas de lint para pasar el check: divide el código o justifica en la línea.
   - Bug de producción: primero un test en rojo, que viaja en el mismo cambio que el fix.
   - Si aparece impacto en datos, API, seguridad o comportamiento, sube a Tier 1, lee los docs
     y continúa solo después.
   - No hagas cambios fuera de la fase. Si descubres algo fuera de alcance, repórtalo.

5. **Verifica con los comandos reales**: usa solo los scripts que existan en `package.json`
   (`format`, `format:check`, `lint`, `typecheck`, `test`, `test:coverage`, `db:*`). Formatea
   con `pnpm run format` antes de verificar. Si un script todavía no existe
   (fase de bases), no lo des por pasado: repórtalo como no verificado. Nunca inventes un resultado.
   - No conectes a Supabase de producción ni uses datos reales. Los tests usan el Proxy de
     Drizzle descrito en `AGENTS.md > Testing Minimums`.
   - No levantes la app salvo que el plan o el usuario lo pidan.

6. **Marca solo lo verificado**:
   - Marca `- [x]` en el plan únicamente las tareas que tengan evidencia de ejecución.
   - Registra las excepciones y la aceptación pendiente.
   - Actualiza la línea "Próximo paso" del plan.
   - Actualiza los docs de la tabla "Documentation sync" de `AGENTS.md` que correspondan
     (`docs/features/`, `data-model.md`, `docs/design/`, ADR, `config-env.md`).
   - Si el cambio es shippable, añade una entrada en `docs/changelog/YYYY/YYYY-MM-DD.md`
     partiendo de `docs/changelog/TEMPLATE.md`.
   - Si el plan completa un milestone de `docs/plans/roadmap.md`, actualiza sus checkboxes
     solo con evidencia.

7. **Entrega final**: informa de los cambios, de la validación (comando, resultado y límites)
   y de los riesgos restantes. Ofrece la siguiente acción sin ejecutarla:
   - Revisar con `review-staged` antes de commitear.
   - Commit: solo con petición explícita. Usa commits convencionales en inglés
     (`feat:`, `fix:`, `docs:`, `refactor:`, `test:`, `chore:`) y ramas `feature/`, `fix/` o `chore/`.

## Cierre del turno

```
✅ Context status: completed|changed
📝 Docs updated: <rutas|none> — por qué o por qué no
🧪 Checks run: <comandos|none> — por qué; indicar los no disponibles como no verificados
```
