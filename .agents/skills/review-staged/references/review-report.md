# Evidencia y formato del reporte de revisión

[AGENTS.md](../../../../AGENTS.md) es la única fuente de requisitos. Este documento define
el formato de salida y la procedencia de la evidencia; no es otro catálogo de reglas.

## Fijar los artefactos revisados

Registra del manifiesto del helper: `head` del candidato (null si el repo no tiene commits),
`indexFingerprint`, timestamp de captura y alcance cambiado.

Identifica la fuente de la política y del plan/fase con su origen (`head`, `index`,
`working_tree` o `user`), ruta o referencia, identidad del blob o hash del contenido, y base de
aprobación. Mantén separada la base aprobada de las ediciones stageadas propuestas. Un plan local
aprobado sirve aunque no tenga commit, pero debes identificarlo y volver a verificar su contenido
antes de reportar.

Referencia el código material como `index:ruta:línea` y los borrados o la base como `head:ruta:línea`,
con el blob ID en el registro de evidencia. La línea del working tree puede ser distinta.
Los renombrados aparecen como borrado más adición, con rutas e IDs explícitos. Las dependencias
externas se leen del index capturado, no del sistema de archivos actual. Los archivos sin
seguimiento o sin stagear pueden indicar un candidato incompleto, pero no forman parte del candidato.

Si no se puede resolver el plan o la aceptación relevante, marca esa parte como `not_verified`.
Un revisión de solo calidad sin plan aplicable puede usar `not_applicable`. No todo cambio pequeño
necesita un plan. No adivines a partir de la fecha de un archivo, del nombre de la rama ni de tareas
marcadas. Aplica solo la fase seleccionada, sus prerrequisitos y los cambios de alcance aceptados
explícitamente. Un objetivo futuro del roadmap no es una obligación actual.

## Campos del reporte

| Campo | Contenido |
| --- | --- |
| Estado | Un estado de la precedencia, con su motivo. |
| Candidato | HEAD/fingerprint capturados, alcance, exclusiones y atribución de la base. |
| Fuentes | Política (AGENTS.md) y plan/fase seleccionados, con base de aprobación. |
| Cumplimiento | Sección de AGENTS.md o requisito de la fase, ubicación en staging, evidencia y estado: `satisfied`, `violated`, `not_applicable` o `not_verified`. Resume las entradas relacionadas; no hagas una lista de reglas irrelevantes. |
| Hallazgos comprobados | Severidad, regla o requisito, ruta/línea versionada, disparador y precondiciones, evidencia observada o demostrada desde el código, consecuencia y ajuste mínimo. |
| Contexto | Si cada defecto es introducido, una regresión, expuesto por el cambio o heredado. Declara los supuestos del escenario. |
| Sugerencias y riesgos | Separados y etiquetados. La evidencia faltante no es prueba de un defecto. |
| Verificaciones | Comando exacto, fuente o workspace, toolchain, resultado real y límites. Separa checks sobre staging, sobre el working tree y logs históricos. |
| Cobertura faltante | Rutas excluidas relevantes, checks omitidos, infraestructura ausente, contratos ambiguos. |

Un hallazgo puede ser estático si el flujo de control establece el escenario; indica si la
reproducción se ejecutó. Severidad proporcional al impacto y a la probabilidad: P0 crítico, P1 alto,
P2 medio, P3 bajo. Una preferencia sin defecto demostrado es una sugerencia. No afirmes seguridad
ni corrección completa a partir de un lint verde, un conteo de tests o el grafo.

## Precedencia de estados

1. `outdated`: HEAD o index capturados, o el plan/política usado, cambiaron durante la revisión.
   Los hallazgos aplican solo a la captura anterior.
2. `no_staged_changes`: HEAD e index sin cambios respecto a HEAD. No revises el working tree como sustituto.
3. `needs_changes`: al menos un defecto o violación bloqueante comprobado. Declara junto a los
   hallazgos los vacíos de verificación.
4. `incomplete`: sin bloqueante comprobado, pero quedan alcance material, requisitos o verificaciones
   requeridas sin resolver. Un index con conflictos, contenido protegido o un entorno de staging no
   disponible puede dejar la revisión incompleta.
5. `no_blocking_findings`: no se encontró bloqueante comprobado y las revisiones y checks relevantes
   se completaron dentro del alcance declarado. No equivale a aprobación humana para commit o despliegue,
   ni prueba corrección exhaustiva.

## Restricciones del helper

- Comandos: `capture`, `read`, `materialize` y `verify`, siempre con `--repo` y `--manifest` explícitos.
  `capture` requiere un manifiesto nuevo fuera del repositorio. `materialize` requiere un
  `--destination` nuevo fuera de la raíz del código y del directorio común de Git. Se rechazan las
  salidas existentes y los padres enlazados simbólicamente.
- Captura solo metadatos del candidato stageado completo y de la base. Las rutas excluidas no
  se leen. Los placeholders de intent-to-add no son adiciones stageadas. Los directorios sparse se
  expanden desde los metadatos de HEAD más el diff stageado. Reemplazos, diff externo, textconv
  y atajos de submódulos no cambian los bytes ni el alcance capturados.
- Exclusiones: `.env`/`.env.*` salvo `.env.example` exacto; rutas de secretos, claves y credenciales
  reconocidas; configuración de Git, SSH y AWS; `.npmrc` y archivos de autenticación similares;
  artefactos generados (`node_modules`, `.codebase-memory`) y exclusiones del usuario. Es un filtro de
  rutas conservador, no garantiza detectar secretos incrustados en código fuente común.
- `read` solo emite blobs UTF-8 regulares, sin NUL y de hasta 2 MiB. Binarios, archivos grandes,
  no UTF-8, submódulos y enlaces simbólicos quedan limitados y se reportan. Un enlace interno seguro
  puede recrearse en la exportación. Nunca se sigue un enlace externo, protegido, faltante o cíclico.
- El manifiesto se verifica contra los metadatos de Git antes de leerlo o exportarlo.
  Capture rechaza entradas con conflictos (unmerged). Los cambios durante la captura o la verificación
  producen `outdated`.
- Los repos configurados como promisor/partial clone no se leen: el helper no busca objetos remotos.
  Los metadatos no certifican archivos sin stagear ni la corrección de dependencias instaladas.
  Las exportaciones nunca incluyen `.git` ni archivos de entorno privados.
- Errores: exit 2 con JSON acotado, sin stderr de Git ni contenido. Los artefactos del revisor viven
  en un directorio temporal propio, no dentro del repo fuente. Las exclusiones de exportación son
  brechas de evidencia, no defectos automáticos ni verificación completa.

## Ejemplo de reporte compacto

```text
Estado: needs_changes.
Candidato: HEAD <oid>; index <fingerprint>; fase seleccionada <nombre>.
Fuentes: AGENTS.md <versión/hash>; plan docs/plans/<slug>.md <origen/hash/aprobación>.

P1, AGENTS.md > API Conventions, index:src/app/api/v1/personas/route.ts:42 (introducido).
Disparador: el body llega sin validar cuando el usuario no tiene sesión y el handler ya escribió en DB.
Evidencia: lectura de la ruta en staging; el handler llama a db.insert antes de withAuth.
Impacto: escritura sin autorización.
Ajuste mínimo: envolver el handler con withAuth y validar el body con Zod antes de tocar la DB; añadir test de 401.

Cumplimiento: <sección de AGENTS.md -> ubicación en staging -> evidencia -> estado>.
Sugerencias: <opcional, separado de los defectos>.
Verificaciones: <comando -> fuente exacta -> resultado real>.
Evidencia faltante: <checks relevantes no ejecutados; no cuentan como aprobados>.
```
