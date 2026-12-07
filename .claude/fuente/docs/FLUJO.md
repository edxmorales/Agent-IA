# Flujo paso a paso

Sigue el orden. En cada paso Claude te pregunta con botones; tú no escribes comandos. Funciona igual en cualquier proyecto o código fuente.

## Una vez por proyecto
1. **Define las pruebas.** Claude te propone el comando de pruebas del proyecto (por ejemplo `npm test`) y lo guarda en `comandos.env` con tu confirmación.
2. **Análisis.** Claude lee el código y deja el borrador de arquitectura.
3. **Revisa la arquitectura.** Cada componente debe tener una carpeta (`Ruta:`) y un agente (`Agente:`).
4. **Botón «Aprobar» de la arquitectura.** Solo tú lo pulsas.

## Por cada feature
| Paso | Qué pasa | Produce | Antes de seguir |
|---|---|---|---|
| 1 | Entrevista de requisitos, una pregunta a la vez | `requisitos.md` | Responde las dudas. Revisa el archivo. |
| 2 | Diseño de pantallas (si la feature tiene pantallas) | `diseno.md` | Obligatorio con pantallas: sin él no se aprueba la feature. Sin pantallas, se salta. |
| 3 | Partir en tareas | `tareas.md` | Cada tarea tiene `Componente`, `Archivos` y `Depende de`. Revisa. |
| 4 | Botón «Aprobar» la feature | `APROBADO.md` | Solo tú. Si falla, Claude te dice qué falta. |
| 5 | Implementar | Código y tareas `[x]` | Las tareas que puedan ir a la vez corren en paralelo, como un equipo. La cola sigue sola por todas las tareas y solo se detiene ante una duda o un bloqueo. |
| 6 | Botón «Confirmar» por cada prueba manual | Tarea confirmada | Solo tú. Responde «Confirmar» solo si la prueba pasó. |
| 7 | Revisión antes de integrar | Revisión | Claude revisa criterio por criterio. |
| 8 | Botón «Cerrar» | `cerrada.md` | Solo tú, cuando todas las tareas y pruebas manuales están confirmadas. |

**En qué se paraleliza hoy:**
- **Dentro de una feature:** todas las tareas que no dependen una de otra, no comparten carpeta de componente y no comparten archivos corren a la vez. Solo esperan las que dependen de otra.
- **Entre features:** cada feature tiene su propio carril. Varias pueden implementarse a la vez.
- **Arquitectura:** es el único bloqueo global. Mientras esté abierta, ninguna feature implementa.

**Trabajar en dos features a la vez (pausar y retomar):**
1. Mientras la cola de una feature corre, puedes escribir otra cosa: por ejemplo, el análisis de requisitos de otra feature.
2. La cola de la primera se pausa, no se pierde: sus tareas abiertas siguen en su carpeta.
3. Cuando quieras seguir con ella, pide implementarla otra vez. La tarea que estaba en curso se retoma desde su principio.

**Lo que todavía no está en paralelo:**
- Mientras la cola de una feature corre, escribir un comando de otra feature (por ejemplo, `/spec-requisitos`) corta esa cola. Para que el análisis de una feature avance mientras otra se implementa, hace falta cambiar la regla de la cola. Está pendiente, porque hay que probarla antes.

**Ver qué pasa:** el panel `.claude/state/panel.html` muestra cada feature, su paso y lo que sigue. Es de solo lectura.

## Si Claude te dice que algo se bloquea
| Mensaje | Qué pasa y qué haces |
|---|---|
| La arquitectura cambió o está abierta | Se corrige con `/cambio arquitectura` y luego el botón «Aprobar». El cambio por botón está pendiente. |
| La feature cambió después de aprobarla | Se corrige con `/cambio <feature>` y luego el botón «Aprobar». El cambio por botón está pendiente. |
| Falta `diseno.md` con pantallas | Claude te ofrece el paso de diseño. |
| Una tarea depende de otra que aún no está hecha | Espera: la cola la retoma sola cuando se libere. |
| Una tarea lleva 3 rondas con `CAMBIOS` | Claude te explica qué la bloquea. Decide tú: corregir la spec o pulsar «Soltar tarea». |
| Una tarea está atascada | Claude te muestra cuál y te ofrece «Soltar tarea» o seguir. |
| Un componente no tiene agente | Revisa `Agente:` en la arquitectura. |

## Reglas
- No edites a mano `requisitos.md`, `diseno.md` o `tareas.md` de una feature aprobada. Hoy el cambio se hace con `/cambio <feature>`, que actualiza las specs y deja la feature pendiente de aprobación; cuando se pase a botón, este paso no cambiará para ti.
- Los botones son tu decisión. Si un botón no desbloquea, mira el mensaje: dice qué falta.
