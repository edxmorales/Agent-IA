# Agent-IA

Flujo por fases para Claude Code: arquitectura → requisitos → diseño → tareas → aprobación → implementación. Todo vive en `.claude/`. Fuera solo quedan `.gitignore`, `.gitattributes` y `.mcp.json`, que git y Claude Code exigen en la raíz del proyecto.

## Empieza aquí
1. Abre Claude Code en la carpeta del proyecto.
2. Escribe `/inicio`. Te dice el siguiente paso, con el comando exacto.
3. Repite `/inicio` cada vez que vuelvas.

Solo tú ejecutas estos comandos: `/aprobar`, `/cambio`, `/confirmar`, `/reabrir`, `/cerrar` y `/reset-tarea`. El agente no puede usarlos.

Para el orden de pasos, lee [FLUJO.md](FLUJO.md). Para el uso diario, lee [MANUAL-DEV.md](MANUAL-DEV.md). Para instalar, lee [INSTALACION-AGENT-IA.md](INSTALACION-AGENT-IA.md).

## Agentes
| Agente | Rol | ¿Edita código? | ¿Tiene shell? |
|---|---|---|---|
| **desarrollador** | La sesión principal. Escribe las specs contigo, reparte el trabajo en la cola y dirige el bucle. | No | No |
| **analista** | Lee requisitos y diseño, y escribe las dudas en `preguntas.md`. No decide. | Solo `preguntas.md` | No |
| **disenador** | Escribe `diseno.md` a partir de los requisitos. No escribe código. | Solo `diseno.md` | No |
| **worker-frontend** / **worker-backend** | Implementan una tarea dentro de la carpeta de su componente. Leen la documentación con Context7 si el proyecto lo exige. | Sí, solo su carpeta y con una tarea activa | Sí |
| **qa** | Escribe y ejecuta las pruebas de cada criterio. No cambia código de producción. | Solo pruebas | Sí |
| **reviewer** | Solo lectura. Revisa criterios, APIs, alcance y sobreingeniería. Responde `APROBADA` o `CAMBIOS`. | No | No |
| **helper** | Ejecuta comandos de shell solo para `/db-consulta`, `/db-ajuste` y `/resumen`. | No | Sí |

## Flujo de trabajo
| Paso | Comando | Resultado |
|---|---|---|
| 0 | `/analizar` | Steering y borrador de arquitectura |
| 0 | `/aprobar arquitectura` | `ARQUITECTURA-APROBADA.md` con su hash (solo tú) |
| 1 | `/spec-requisitos <feature>` | `specs/<feature>/requisitos.md` |
| 2 | `/clear` y `/spec-diseno <feature>` | `specs/<feature>/diseno.md` |
| 3 | `/clear` y `/spec-tareas <feature>` | `specs/<feature>/tareas.md` |
| 4 | `/aprobar <feature>` | `APROBADO.md` con los hashes de las specs (solo tú) |
| 5 | `/implementar <feature>` | La cola de tareas abiertas. Hasta dos a la vez, si no dependen una de otra y no comparten carpeta de componente ni archivos. Cuando una termina, la siguiente arranca sola |
| 6 | `/confirmar <feature>/<tN>` | Marca una prueba manual como hecha, solo si respondes «sí» (solo tú) |
| 7 | `/cerrar <feature>` | Cierra la feature cuando todas las tareas y pruebas están confirmadas (solo tú) |

Apoyo: `/inicio` (el siguiente paso), `/progreso` (estado de la feature y motivo de cada bloqueo), `/estado`, `/resumen`, `/revisar <feature>`, `/validar` (pruebas al final, con `PRUEBAS=fin`), `/cambio <feature|arquitectura>` (solo tú), `/reabrir` y `/reset-tarea` (solo tú), `/mejoras` (lo que el registro aprendió y sugerencias), `/actualizar` (copia la última versión del harness), `/incident <nombre>`, `/db-consulta`, `/db-ajuste`, `/mcp-activar` y `/mcp-desactivar`.

## Qué imponen los hooks
- **Código:** solo lo escribe el worker, con una tarea activa de una feature aprobada (hashes al día), con la arquitectura aprobada y cerrada. Si `comandos.env` tiene `CONTEXT7=obligatorio`, también debe leer documentación con Context7 antes de editar. Por defecto es opcional.
- **Aprobaciones:** ningún agente escribe `APROBADO.md`, `ARQUITECTURA-APROBADA.md` ni `state/`, salvo `state/<feature>/<tN>/task` al abrir una tarea. Los escriben los comandos que solo ejecutas tú.
- **Arquitectura:** editable mientras es borrador. Una vez aprobada, cambia solo con `/cambio arquitectura`, y mientras esté abierta o cambiada el código se bloquea.
- **Tareas:** nadie marca `[x]` a mano. Agent-IA la marca cuando el worker editó al menos un archivo, la primera palabra del revisor es `APROBADA` y las pruebas pasan. Las pruebas manuales se confirman con `/confirmar`.
- **Componentes:** `/aprobar` rechaza una feature cuyas tareas tengan un componente que no existe en la arquitectura con agente de código.
- **El bucle:** mientras `/implementar` esté activo, la sesión no termina con una tarea abierta. Una tarea se suelta tras 3 rondas de `CAMBIOS` o 5 paradas seguidas sin progreso. Se avisa, y tú decides con `/reset-tarea`.
- **Nada queda atascado para siempre:** si Context7 no responde, el worker se suelta tras 3 bloqueos y Agent-IA dice qué revisar. Un revisor sin veredicto válido tiene el mismo límite.
- **Motor:** hooks, settings, agentes, comandos, `comandos.env`, `locale.json` y `.mcp.json` están bloqueados para todos los agentes.
- **Shell:** los comandos que escriben esos archivos se rechazan, en Bash y en PowerShell. Los de solo lectura (`status`, `verify`, `lecciones`) pasan.
- **Si un bloqueo no puede correr, la edición se detiene.** Sin Node o con un hook que falla, no se edita nada.

## Aprendizaje
El motor guarda en `state/aprendizaje.jsonl` cada resultado relevante: aprobaciones, rondas de `CAMBIOS`, veredictos no válidos, tareas soltadas, rechazos de componentes y features cerradas. `/mejoras` lo resume y sugiere qué ajustar. Es de solo lectura: no cambia specs ni el motor. Las sugerencias las decides tú.

## Limitaciones conocidas
- El filtro de shell es un freno: un comando ofuscado puede escribir igual. Para un límite real, activa el sandbox de Claude Code con reglas `permissions.deny` sobre las mismas rutas.
- Agent-IA verifica que el worker *leyó* documentación, no que la *usó*. Eso lo revisa el revisor.
- Una tarea cuyo único cambio ocurre con un comando de shell (por ejemplo, un generador) no muestra archivos editados: el worker lo reporta y tú lo resuelves con `/reset-tarea`.
- `/db-consulta` y `/db-ajuste` son instrucciones al asistente. El límite real debe estar en la base: usuarios con permisos distintos.
- `TEST_CMD` corre con el shell del sistema (`cmd.exe` en Windows). Elige un comando que funcione en todos los equipos, como `npm test`.
- Claude Code pide permiso para editar bajo `.claude/` salvo que el proyecto lo permita. `/actualizar` añade los permisos de `specs/` y `state/` a `settings.json`, pero no `/aprobar`, `/cambio`, `/confirmar` ni `/cerrar`.

## Consumo de tokens
- `CLAUDE.md` y el steering se cargan en cada sesión: mantenlos cortos.
- Usa `/clear` entre fases y entre features.
- `/estado` avisa si un documento supera 200 líneas.

## Actualizar
Ejecuta `/actualizar` en el proyecto. Copia el motor, los agentes, los comandos y la documentación desde la fuente de Agent-IA, y comprueba cada archivo con hash. No toca specs, steering ni el estado de las tareas. Antes de copiar muestra qué cambiaría.
