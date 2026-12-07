# Agent-IA

Flujo por fases para Claude Code: arquitectura → requisitos → diseño → tareas → aprobación → implementación. Todo vive en `.claude/`. Fuera solo quedan `.gitignore`, `.gitattributes` y `.mcp.json`, que git y Claude Code exigen en la raíz del proyecto.

## Empieza aquí
1. Abre Claude Code en la carpeta del proyecto.
2. Escribe `/inicio`. Te dice el siguiente paso, con el comando exacto.
3. Repite `/inicio` cada vez que vuelvas. Solo `/aprobar` y `/cambio` los ejecutas tú.

Para el orden de pasos, lee [FLUJO.md](FLUJO.md). Para el uso diario, lee [MANUAL-DEV.md](MANUAL-DEV.md). Para instalar, lee [INSTALACION-AGENT-IA.md](INSTALACION-AGENT-IA.md).

## Agentes
| Agente | Rol | ¿Edita código? | ¿Tiene shell? |
|---|---|---|---|
| **desarrollador** | La sesión principal. Escribe las specs contigo, reparte el trabajo en paralelo y dirige el bucle. | No | No |
| **analista** | Lee requisitos y diseño, y escribe las dudas en `preguntas.md`. No decide. | Solo `preguntas.md` | No |
| **disenador** | Escribe `diseno.md` a partir de los requisitos. No escribe código. | Solo `diseno.md` | No |
| **worker-frontend** / **worker-backend** | Implementan una tarea dentro de la carpeta de su componente. Primero leen la documentación con Context7. Traen ponytail precargado. | Sí, solo su carpeta y con una tarea activa | Sí |
| **qa** | Escribe y ejecuta las pruebas de cada criterio. No cambia código de producción. | Solo pruebas | Sí |
| **reviewer** | Solo lectura. Revisa criterios, uso de APIs, alcance y sobreingeniería. Responde `APROBADA` o `CAMBIOS`. | No | No |
| **helper** | Ejecuta comandos de shell solo para `/db-consulta`, `/db-ajuste` y `/resumen`. | No | Sí |

## Estructura
- `CLAUDE.md`: las reglas del flujo y el contexto permanente.
- `VERSION`, `manifest.txt`, `locale.json`: versión instalada, línea base para actualizar, y los nombres y mensajes de este proyecto.
- `settings.json`: registra los hooks y activa ponytail y Context7.
- `hooks/engine.js`: todos los bloqueos y el bucle de `/implementar`, más los scripts de `/aprobar`, `/cambio`, `/reset-tarea` y `/estado`.
- `agents/`, `commands/`: los agentes y los comandos `/`.
- `steering/`: producto, tecnología, estructura y `comandos.env` (`TEST_CMD`).
- `specs/`: `arquitectura.md`, `ARQUITECTURA-APROBADA.md`, `_decisiones.md`, `_plantillas/` y una carpeta por feature.
- `state/`: la tarea en curso (ignorada en git).
- `db/`, `incidentes/`: acceso a base de datos e incidentes.
- `docs/`: esta referencia, el manual, la guía de instalación y el changelog.

## Flujo de trabajo
| Paso | Comando | Resultado |
|---|---|---|
| 0 | `/analizar` | Steering y borrador de arquitectura |
| 0 | `/aprobar arquitectura` | `ARQUITECTURA-APROBADA.md` con su hash (solo el usuario) |
| 1 | `/spec-requisitos <feature>` | `specs/<feature>/requisitos.md` |
| 2 | `/clear` y `/spec-diseno <feature>` | `specs/<feature>/diseno.md` |
| 3 | `/clear` y `/spec-tareas <feature>` | `specs/<feature>/tareas.md` |
| 4 | `/aprobar <feature>` | `APROBADO.md` con los hashes de las tres specs (solo el usuario) |
| 5 | `/implementar <feature>` | Todas las tareas abiertas. Varias features pueden correr a la vez; dentro de una feature, hasta dos tareas a la vez si no comparten carpeta de componente ni archivos |

Apoyo: `/inicio` (el siguiente paso, cuando no sabes qué sigue), `/estado`, `/resumen`, `/revisar <feature>`, `/cambio <feature|arquitectura>` y `/reset-tarea` (solo el usuario), `/incident <nombre>`, `/db-consulta`, `/db-ajuste`, `/mcp-activar` y `/mcp-desactivar`.

## Qué imponen los hooks
- **Código:** solo lo escribe el worker, con una tarea activa de una feature aprobada (hashes al día), con la arquitectura aprobada y cerrada, y, si `comandos.env` tiene `CONTEXT7=obligatorio`, después de leer documentación con Context7 en esa tarea. Por defecto la lectura es opcional.
- **Aprobaciones:** ningún agente escribe `APROBADO.md`, `ARQUITECTURA-APROBADA.md` ni `state/`, salvo `state/task` cuando el orquestador inicia una tarea. Los escriben los scripts de `/aprobar`, `/cambio` y `/reset-tarea`, que solo ejecuta el usuario.
- **Arquitectura:** editable mientras es borrador. Una vez aprobada, solo tras `/cambio arquitectura` (24 h). Mientras está abierta o cambiada, el código se bloquea.
- **Tareas:** nadie marca `[x]` a mano. Agent-IA la marca cuando el worker editó al menos un archivo, la primera palabra del revisor es `APROBADA` y las pruebas pasan.
- **El bucle:** mientras `/implementar` sea tu último mensaje, la sesión no termina con una tarea abierta. Se suelta tras 3 rondas de `CAMBIOS` o 5 bloqueos seguidos. Esperar a un subagente en segundo plano no cuenta, y preguntar otra cosa no se bloquea.
- **Nada queda atascado para siempre:** si Context7 no responde, el worker se suelta tras 3 bloqueos y Agent-IA dice qué revisar. Un revisor sin veredicto válido tiene el mismo límite.
- **Motor:** hooks, settings, agentes, comandos, `comandos.env`, `locale.json` y `.mcp.json` están bloqueados para todos los agentes.
- **Shell:** los comandos que escriben esos archivos se rechazan, en Bash y en PowerShell.
- **Si un bloqueo no puede correr, la edición se detiene.** Sin Node o con un hook que falla, no se edita nada.

## Limitaciones conocidas
- El filtro de shell es un freno: un comando ofuscado puede escribir igual. Para un límite real, activa el sandbox de Claude Code con reglas `permissions.deny` sobre las mismas rutas.
- Agent-IA verifica que el worker *leyó* documentación, no que la *usó*. Eso lo revisa el revisor.
- Una tarea cuyo único cambio ocurre con un comando de shell (por ejemplo, un generador) no muestra archivos editados: el worker lo reporta y tú lo resuelves con `/reset-tarea`.
- `/db-consulta` y `/db-ajuste` son instrucciones al asistente. El límite real debe estar en la base: usuarios con permisos distintos.
- `TEST_CMD` corre con el shell del sistema (`cmd.exe` en Windows). Elige un comando que funcione en todos los equipos, como `npm test`.
- Claude Code pide permiso para editar bajo `.claude/` en todos los modos salvo `auto`, así que espera avisos cuando se escriben specs y el estado de la tarea.

## Consumo de tokens
- `CLAUDE.md` y el steering se cargan en cada sesión: mantenlos cortos.
- Usa `/clear` entre fases y entre features.
- `/estado` avisa si un documento supera 200 líneas.

## Actualizar
Por ahora no hay fuente de actualizaciones ni comando para hacerlo. Los cambios al motor se aplican a mano en cada proyecto.
