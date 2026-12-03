# Manual para desarrolladores: Agent-IA

Agent-IA hace que cada funcionalidad pase por requisitos, diseño y tareas antes de tocar código, y que nadie escriba código sin una aprobación. Los hooks imponen el flujo, así que este manual trata sobre cómo trabajar con esas reglas, no alrededor de ellas.

## Quién hace qué
| Rol | Responsabilidades |
|---|---|
| **Líder técnico** | Instala Agent-IA, define `TEST_CMD`, cuida los archivos del motor y aprueba la arquitectura |
| **Desarrollador** | Lleva las features por las fases y hace commit del trabajo |
| **Aprobador** | Quien escribe `/aprobar`. Claude no puede ejecutarlo, así que siempre aprueba una persona. Acuerden en el equipo quién aprueba qué. |

## Conceptos básicos
| Término | Qué es |
|---|---|
| **Steering** | Lo que describe el proyecto: producto, tecnología y estructura. Se llena una vez y Claude lo lee en cada sesión. |
| **Arquitectura** | La base técnica del sistema (`.claude/specs/arquitectura.md`). Se aprueba una vez y queda bloqueada. |
| **Feature** | Una funcionalidad, por ejemplo `login`, con su carpeta `.claude/specs/login/`. |
| **Requisitos** | Qué debe hacer la feature: historias de usuario y criterios EARS (R1, R2…). |
| **Diseño** | Cómo se va a construir, cubriendo cada requisito. |
| **Tareas** | Pasos pequeños para implementar, cada uno con su criterio de terminado. |

## Cómo se comporta una sesión
- **Abre Claude Code dentro de la carpeta del proyecto.** Los comandos `/` y los bloqueos solo existen ahí.
- **La sesión principal siempre es el orquestador.** Planea, delega y habla contigo. **No puede editar código ni ejecutar comandos de shell**, a propósito.
- **Para ejecutar algo tú**, escribe `! <comando>` en el prompt (`! git status`, `! npm test`). La salida queda en la conversación y el orquestador puede usarla.
- **Solo el worker escribe código**, con una tarea activa y después de leer documentación con Context7.
- **Usa el modo de permisos `auto` si puedes.** En los demás modos, Claude Code pide permiso para cada edición bajo `.claude/`, y ahí viven las specs.
- **Los subagentes pueden correr en segundo plano.** El orquestador dice que está esperando y sigue cuando llega el reporte. Es normal.

## Día a día

### Al empezar
Ejecuta `git pull`, abre Claude Code en la raíz del proyecto y ejecuta `/estado`. Si quedó una tarea abierta, usa `/implementar <feature>` para retomarla o `/reset-tarea` para soltarla.

### Empezar una feature
| Paso | Comando | Qué pasa |
|---|---|---|
| 1 | `/spec-requisitos login` | Claude pregunta una cosa a la vez y escribe `requisitos.md`. Revísalo. |
| 2 | `/clear` y luego `/spec-diseno login` | Escribe `diseno.md`. Una feature pequeña lleva uno corto. |
| 3 | `/clear` y luego `/spec-tareas login` | Escribe `tareas.md`, con pasos pequeños. |
| 4 | `/aprobar login` | **Solo tú puedes ejecutarlo, y ejecutarlo es la aprobación.** Revisa las tres specs antes. |

- **Nombres de feature:** minúsculas, dígitos y guiones (`login`, `corregir-correo-nulo`).
- **Criterios:** una regla comprobable cada uno: "CUANDO <condición> ENTONCES el sistema DEBERÁ <respuesta>".
- **Tareas:** una línea cada una, con `Componente`, `Agente` y `Depende de` (`-` si no tiene). No las reformatees después, porque Agent-IA las compara exactas.
- **Crea la rama ahora** (`feature/login`). Las specs pertenecen a ella.

### Implementar
```
/implementar login
```
- **Hace todas las tareas abiertas, en orden:** dentro de una feature, hasta dos tareas a la vez si no comparten archivos ni componente: agente de pruebas (si aplica) → worker de su componente → revisor → pruebas → Agent-IA marca la tarea → siguiente. Usa `/clear` entre features.
- **Varias features a la vez:** puedes ejecutar `/implementar` en dos features distintas. Cada una tiene su propio estado.
- **La revisión va en cada tarea,** incluso las pequeñas. Si quieres que el worker lea documentación con Context7 antes de escribir código, pon `CONTEXT7=obligatorio` en `comandos.env`. Ese costo es a propósito.
- **Haz commit después de marcar cada tarea.** Usa `! git add -A && git commit -m "login T2: validar contraseña (R2)"`, o hazlo desde tu terminal.
- **Con una tarea abierta, el orquestador no puede detenerse.** Si te necesita, te pregunta.

### Cuando una tarea se atasca (3 rondas de CAMBIOS)
El orquestador se detiene y explica qué lo bloquea. Entonces:
1. Si la **spec** está mal, ejecuta `/cambio login`, corrígela con Claude y ejecuta `/aprobar login`. El código queda bloqueado hasta entonces.
2. Si **hace falta una decisión**, respóndela.
3. Ejecuta `/reset-tarea` y luego `/implementar login`. La tarea sigue sin marcar, así que se retoma desde la ronda 1.

### Cuando Context7 no responde
Solo aplica con `CONTEXT7=obligatorio`. El worker se suelta tras 3 intentos, la tarea queda abierta y Agent-IA te avisa. Revisa la conexión con `/mcp`. Cuando vuelva, ejecuta `/reset-tarea` y luego `/implementar <feature>`. Si el equipo llega al límite de Context7, agrega una clave de API en tu máquina con `claude mcp add --scope local`.

### Cuando algo cambia
- **Una feature:** `/cambio login`. Claude pregunta qué cambia, actualiza las specs y te pide aprobar otra vez. Agent-IA detecta el cambio por hash y bloquea el código de esa feature hasta `/aprobar login`, aunque alguien edite las specs sin `/cambio`. Las tareas ya marcadas se conservan.
- **La arquitectura:** `/cambio arquitectura`. Solo tú puedes ejecutarlo. Desbloquea el archivo por 24 h y **el código queda bloqueado mientras esté abierta**. Al terminar, ejecuta `/aprobar arquitectura`.

### Revisar avance
| Comando | Para qué sirve |
|---|---|
| `/estado` | Fase de cada feature y cuántas tareas van marcadas. |
| `/resumen` | Qué hizo el equipo, qué cambió frente a lo aprobado y qué falta. |
| `/revisar login` | Revisa si el código cumple cada criterio. No cambia nada. |
| `/progreso login` | Tareas abiertas, sus archivos, el motivo de cada bloqueo y el comando siguiente. Solo lectura. |
| `/mejoras` | Lo que el registro aprendió de las ejecuciones y las sugerencias para ajustar. Solo lectura. |

### Confirmar, cerrar y destrabar
| Comando | Para qué sirve | Quién |
|---|---|---|
| `/confirmar login/t2` | Marca una prueba manual como hecha, si respondes «sí». | Solo tú |
| `/cerrar login` | Cierra la feature cuando todas las tareas y pruebas manuales están confirmadas. | Solo tú |
| `/reabrir login/t2` | Vuelve a abrir una tarea marcada `[x]` que no tenía trabajo real. | Solo tú |
| `/avanzar login` | Revisa qué tareas están atascadas, las suelta si lo confirmas y sigue con `/implementar`. | Solo tú |
| `/actualizar` | Copia la última versión del harness a este proyecto. No toca specs ni steering. | Tú |

### Errores e incidentes
| Situación | Camino |
|---|---|
| Algo falla en producción | `/incident login-caido`. Claude valida los hechos, investiga y propone una causa raíz. **No cambia código ni datos.** |
| Error en una feature aprobada | Agrega una tarea con `/cambio`, luego `/aprobar` → `/implementar` |
| Error sin feature asociada | Crea una feature pequeña `fix-<nombre>`: un requisito y una tarea toman pocos minutos |
| Emergencia | Corrígelo a mano fuera de Claude y luego escribe una feature `fix-` para que las specs reflejen la realidad. Último recurso: `"disableAllHooks": true` en `.claude/settings.local.json`, a mano. Quítalo enseguida. |

### Base de datos
Las credenciales van en `.claude/db/.env`, que nunca se sube a git. Parte de `.claude/db/.env.example`.
- **Consultar:** `/db-consulta <consulta>`. Solo `SELECT` y `EXPLAIN`.
- **Cambiar datos:** `/db-ajuste <cambio>`. Claude prepara el SQL y el rollback, te muestra ambos y espera tu "sí".

### Antes de abrir un PR
1. Ejecuta `/revisar login`.
2. Ejecuta `! <TEST_CMD>` una vez más.
3. El PR lleva el código y `.claude/specs/<feature>/` (specs, tareas todas `[x]`, `APROBADO.md`).
4. **Quien revisa el PR** comprueba que todas las tareas estén `[x]` y revisa el código en busca de sobreingeniería.

## Cambiar el motor
- Hooks, agentes, comandos, settings, `comandos.env` y `.mcp.json` están bloqueados para todos los agentes. Edítalos **a mano** en la fuente de Agent-IA (`.claude/fuente/`). Después, en cada proyecto, ejecuta `/actualizar` para copiar la versión nueva.
- Comprueba la instalación cuando quieras con `node .claude/hooks/engine.js verify`.

## Reglas del equipo
- `/aprobar` es tu firma: no lo ejecutes sin leer las specs.
- No esquives los hooks desde la shell. El filtro es un freno, así que esto depende de la disciplina.
- No edites a mano `APROBADO.md`, `ARQUITECTURA-APROBADA.md`, `.claude/state/` ni las casillas.
- Registra las decisiones importantes en `.claude/specs/_decisiones.md`.
- Mantén cortos el steering y `CLAUDE.md`, porque todos los agentes los cargan siempre.
- Nunca escribas contraseñas ni tokens en archivos.

## Problemas frecuentes
| Mensaje | Qué hacer |
|---|---|
| `failed; blocking because onFailure is "block"` y `Executable not found: "node"` | Instala Node o agrégalo al PATH con el que arranca Claude Code, y ábrelo otra vez |
| "solo el subagente worker escribe código" | Es lo esperado. Ejecuta `/implementar <feature>`. |
| "no hay tarea activa" | Ejecuta `/implementar <feature>` |
| "no está aprobada o sus specs cambiaron" | Revisa las specs y ejecuta `/aprobar <feature>` |
| "la arquitectura no está aprobada, cambió o está abierta" | Ejecuta `/aprobar arquitectura`, o `/cambio arquitectura` si necesita cambios |
| "primero investiga… con Context7" | El worker se saltó Context7. Lo reintenta solo. Si Context7 no responde, mira "Cuando Context7 no responde". |
| "no hay ediciones registradas" | El worker intentó terminar sin cambios registrados. Lo reintenta; si la tarea de verdad no necesita código, resuélvelo con Claude y ejecuta `/reset-tarea`. |
| "hay una tarea abierta" | Ejecuta `/implementar` para retomarla, o `/reset-tarea` |
| "… está bloqueado" | Es un archivo del motor: edítalo a mano |
| "los comandos de shell no pueden escribir…" | El comando toca un archivo protegido. Para leerlo, usa un comando aparte. |
| "3 rondas con el revisor sin aprobación" | Mira "Cuando una tarea se atasca" |
