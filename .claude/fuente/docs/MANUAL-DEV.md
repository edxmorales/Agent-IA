# Manual para equipos: Agent-IA

Agent-IA hace que cada funcionalidad pase por requisitos, diseño y tareas antes de tocar código, y que nadie escriba código sin una aprobación. Sirve para cualquier proyecto o código fuente, sea de un cliente o de otro.

## Quién hace qué
| Rol | Responsabilidades |
|---|---|
| **Líder técnico** | Instala Agent-IA, confirma las pruebas del proyecto y aprueba la arquitectura |
| **Desarrollador** | Lleva las features por las fases, responde los botones y hace commit del trabajo |
| **Aprobador** | Quien pulsa «Aprobar». Claude no puede aprobar por su cuenta: siempre decide una persona. Acuerden en el equipo quién aprueba qué. |

## Conceptos básicos
| Término | Qué es |
|---|---|
| **Steering** | Lo que describe el proyecto: producto, tecnología y estructura. Se llena una vez y Claude lo lee en cada sesión. |
| **Arquitectura** | La base técnica del sistema (`.claude/specs/arquitectura.md`). Se aprueba y queda bloqueada. |
| **Feature** | Una funcionalidad, por ejemplo `login`, con su carpeta `.claude/specs/login/`. |
| **Requisitos** | Qué debe hacer la feature: historias de usuario y criterios EARS (R1, R2…). |
| **Diseño** | Cómo se ven las pantallas. Obligatorio si la feature tiene pantallas. |
| **Tareas** | Pasos pequeños para implementar, cada uno con su criterio de terminado. |

## Cómo se comporta una sesión
- **Abre Claude Code dentro de la carpeta del proyecto.** Los botones y los bloqueos solo existen ahí.
- **La sesión principal es el orquestador.** Planea, reparte y te habla. **No edita código ni ejecuta la shell**, a propósito.
- **Solo el worker escribe código**, con una tarea activa y después de leer documentación con Context7 si el proyecto lo exige.
- **Los permisos ya vienen preparados.** Al instalar o actualizar, Agent-IA deja en `settings.json` los permisos del motor y de las specs, así no aparecen avisos de PowerShell durante el trabajo.
- **Los subagentes pueden correr en segundo plano.** El orquestador dice que está esperando y sigue cuando llega el reporte. Es normal.

## Día a día
Abre Claude Code en la raíz del proyecto. Claude te dice en qué paso estás y te ofrece los botones de lo que sigue. Si quieres ver todo de un vistazo, abre el panel `.claude/state/panel.html`.

### Empezar una feature
| Paso | Qué pasa |
|---|---|
| 1 | Claude te entrevista, una pregunta a la vez, y escribe `requisitos.md`. Revísalo. |
| 2 | Si hay pantallas: diseño en `diseno.md`. Si no, se salta. |
| 3 | Claude parte la feature en tareas (`tareas.md`). Revísalas. |
| 4 | Pulsa «Aprobar». **Solo tú puedes hacerlo, y es la aprobación.** Revisa las specs antes. |

- **Nombres de feature:** minúsculas, dígitos y guiones (`login`, `corregir-correo-nulo`).
- **Criterios:** una regla comprobable cada uno: "CUANDO <condición> ENTONCES el sistema DEBERÁ <respuesta>".
- **Tareas:** una línea cada una, con `Componente`, `Archivos` y `Depende de` (`-` si no tiene). No las reformatees después, porque Agent-IA las compara exactas.
- **Crea la rama antes** (`feature/login`). Las specs pertenecen a ella.

### Implementar
Pide implementar la feature (hoy se arranca con `/implementar <feature>`; su botón «Empezar» está pendiente). Claude corre las tareas en paralelo cuando no comparten archivos ni componente, como un equipo:
- Cada tarea sigue el orden: agente de pruebas (si aplica) → worker de su componente → revisor → pruebas → Agent-IA la marca → siguiente.
- La cola sigue sola. Solo se detiene ante una duda, un bloqueo, o si dos paradas seguidas no avanzan.
- **Haz commit después de cada tarea marcada.** Puedes pedir a Claude que lo haga, o hacerlo tú desde tu terminal.
- **Las pruebas manuales se confirman tú**, con el botón «Confirmar». Responde «Confirmar» solo si la prueba pasó.

### Cuando una tarea se atasca (3 rondas de CAMBIOS)
Claude se detiene y te explica qué la bloquea. Entonces:
1. Si la **spec** está mal, corrígela con Claude y vuelve a aprobar la feature. El código queda bloqueado hasta entonces.
2. Si **hace falta una decisión**, respóndela.
3. Pulsa «Soltar tarea» y luego pide implementar de nuevo. La tarea sigue sin marcar y se retoma desde la ronda 1.

### Cuando Context7 no responde
Solo aplica si el proyecto lo exige. El worker se suelta tras 3 intentos y Agent-IA te avisa. Revisa la conexión con `/mcp` y, cuando vuelva, pulsa «Soltar tarea» y luego pide implementar de nuevo.

### Cuando algo cambia
- **Una feature aprobada:** hoy se cambia con `/cambio <feature>`. Claude actualiza las specs y te pide aprobar otra vez. Agent-IA bloquea el código de esa feature hasta la nueva aprobación, aunque alguien edite las specs a mano. Las tareas ya marcadas se conservan.
- **La arquitectura:** hoy se cambia con `/cambio arquitectura`. Mientras esté abierta, el código queda bloqueado. Al terminar, pulsa «Aprobar».

### Revisar avance
| Qué ver | Dónde |
|---|---|
| Fase de cada feature, tareas hechas y bloqueos | El panel `.claude/state/panel.html` |
| Qué hizo el equipo y qué falta | Pide «Resumen» a Claude |
| Lo que el registro aprendió y qué ajustar | Pide «Mejoras» a Claude |

### Confirmar, cerrar y destrabar
| Botón | Para qué sirve | Quién |
|---|---|---|
| «Confirmar» | Marca una prueba manual como hecha, si la prueba pasó. | Tú |
| «Cerrar» | Cierra la feature cuando todas las tareas y pruebas manuales están confirmadas, y el despliegue está verificado o marcado como «no aplica». | Tú |
| «Reabrir» | Vuelve a abrir una tarea marcada `[x]` que no tenía trabajo real. | Tú |
| «Soltar tarea» | Suelta una tarea atascada para retomarla desde el principio. | Tú |

### Errores e incidentes
| Situación | Camino |
|---|---|
| Algo falla en producción | Pide a Claude un incidente. Valida los hechos, investiga y propone una causa raíz. **No cambia código ni datos.** |
| Error en una feature aprobada | Agrega una tarea con `/cambio`, aprueba y luego implementa. |
| Error sin feature asociada | Crea una feature pequeña `fix-<nombre>`: un requisito y una tarea toman pocos minutos. |
| Emergencia | Corrígelo a mano fuera de Claude y luego crea una feature `fix-` para que las specs reflejen la realidad. |

### Base de datos
Las credenciales van en `.claude/db/.env`, que nunca se sube a git. Parte de `.claude/db/.env.example`.
- **Consultar:** Claude ejecuta solo `SELECT` y `EXPLAIN`.
- **Cambiar datos:** Claude prepara el SQL y el rollback, te los muestra y espera tu «Confirmar».

### Antes de integrar
1. Pide la revisión de la feature a Claude.
2. Corre las pruebas del proyecto una vez más.
3. El cambio lleva el código y `.claude/specs/<feature>/` (specs, tareas `[x]`, `APROBADO.md`).
4. **Quien revisa** comprueba que las tareas estén marcadas y que no haya sobreingeniería.

## Cambiar el motor
- Hooks, agentes, comandos, settings, `comandos.env` y `.mcp.json` están bloqueados para los agentes. Se editan **a mano** en la fuente de Agent-IA (`.claude/fuente/`). Después, en cada proyecto, pide actualizar el harness.
- Agent-IA es un proyecto vivo: cada cambio al motor deja una línea en el CHANGELOG, y las suites del repositorio prueban los hooks antes de publicar.

## Reglas del equipo
- Aprobar es una firma: no pulses «Aprobar» sin leer las specs.
- No esquives los hooks desde la shell. El filtro es un freno, así que esto depende de la disciplina.
- No edites a mano `APROBADO.md`, `ARQUITECTURA-APROBADA.md`, `.claude/state/` ni las casillas.
- Registra las decisiones importantes en `.claude/specs/_decisiones.md`.
- Mantén cortos el steering y `CLAUDE.md`, porque todos los agentes los cargan siempre.
- Nunca escribas contraseñas ni tokens en archivos.

## Problemas frecuentes
| Mensaje | Qué hacer |
|---|---|
| `failed; blocking because onFailure is "block"` y `Executable not found: "node"` | Instala Node o agrégalo al PATH con el que arranca Claude Code, y ábrelo otra vez |
| "solo el subagente worker escribe código" | Es lo esperado. Pide implementar la feature. |
| "no hay tarea activa" | Pide implementar la feature |
| "no está aprobada o sus specs cambiaron" | Revisa las specs y pulsa «Aprobar» |
| "la arquitectura no está aprobada, cambió o está abierta" | Pulsa «Aprobar» o usa `/cambio arquitectura` si necesita cambios |
| "primero investiga… con Context7" | El worker se saltó Context7. Lo reintenta solo. Si Context7 no responde, mira "Cuando Context7 no responde". |
| "no hay ediciones registradas" | El worker intentó terminar sin cambios. Lo reintenta; si la tarea de verdad no necesita código, pulsa «Soltar tarea». |
| "… está bloqueado" | Es un archivo del motor: edítalo a mano |
| "los comandos de shell no pueden escribir…" | El comando toca un archivo protegido. Para leerlo, usa un comando aparte. |
| "3 rondas con el revisor sin aprobación" | Mira "Cuando una tarea se atasca" |
