# Flujo paso a paso

Sigue el orden. Cada paso dice qué ejecutar, qué produce y cuándo pasar al siguiente. Los comandos `/` se escriben tal cual, sin `!`.

## Una vez por proyecto
1. **Define `TEST_CMD`.** Copia `.claude/steering/comandos.env.example` a `comandos.env` y pon el comando de pruebas. Lo editas tú.
2. **`/analizar`.** Lee el código y deja el borrador de arquitectura.
3. **Revisa la arquitectura.** Cada componente debe tener `Ruta:` (una sola carpeta) y `Agente:`.
4. **`/aprobar arquitectura`.** Solo tú lo ejecutas.

## Por cada feature
| Paso | Comando | Produce | Antes de seguir |
|---|---|---|---|
| 1 | `/spec-requisitos <feature>` | `requisitos.md` | Responde las dudas. Revisa el archivo. Luego `/clear`. |
| 2 | `/spec-diseno <feature>` | `diseno.md` | Revisa. Luego `/clear`. |
| 3 | `/spec-tareas <feature>` | `tareas.md` | Cada tarea tiene `Componente` y `Depende de`. Revisa. Luego `/clear`. |
| 4 | `/aprobar <feature>` | `APROBADO.md` | Solo tú. Si falla, mira la tabla de abajo. |
| 5 | `/implementar <feature>` | Código y tareas `[x]` | Hasta dos tareas a la vez, en cola. Cuando una termina, la siguiente arranca sola. |
| 6 | `/validar <feature>` (opcional) | `validacion.md` | Corre las pruebas una vez al final. Si prefieres probar a mano, no lo ejecutes. |
| 7 | `/confirmar <feature>/<tN>` | Tarea con prueba manual confirmada | Solo tú. Responde «sí» para cada prueba manual. |
| 8 | `/revisar <feature>` | Revisión | Antes de abrir el PR. |
| 9 | `/cerrar <feature>` | `cerrada.md` | Solo tú. Cuando todas las tareas y pruebas manuales están confirmadas. |

**En qué se paraleliza:** dentro de una feature, hasta dos tareas que no dependen una de otra, no comparten carpeta de componente y no comparten archivos. Entre features, cada una tiene su propio carril. Cada tarea abierta tiene su carril, así que dos pueden correr a la vez.

**Ver qué pasa:** `/progreso` (o `/progreso <feature>`) muestra las tareas abiertas, sus archivos y su estado. Es de solo lectura.

## Si ves este mensaje
| Mensaje | Qué hacer |
|---|---|
| "la arquitectura no está aprobada, cambió o está abierta" | Si la cambiaste a mano: `/cambio arquitectura`, luego `/aprobar arquitectura`. |
| "la feature … no está aprobada o sus specs cambiaron" | `/aprobar <feature>`. |
| "no está aprobada" al aprobar sin nombre | Escribe `/aprobar <feature>` con el nombre completo. |
| "depende de T1, que aún no está [x]" | Termina primero T1 con `/implementar <feature>`. |
| "no hay tarea activa" | `/implementar <feature>`. |
| "hay varias tareas abiertas" | `/reset-tarea <feature>` con la feature que quieres soltar. |
| "3 rondas con el revisor sin aprobación" | Revisa la spec o el código con Claude y luego `/reset-tarea <feature>`. |
| "tarea atascada" o `/progreso` muestra un bloqueo | `/avanzar <feature>`: revisa, suelta las atascadas si lo confirmas y sigue. |
| El agente de un componente no coincide | Revisa `Agente:` en la arquitectura, no en la tarea. |

## Reglas
- No edites a mano `requisitos.md`, `diseno.md` o `tareas.md` de una feature aprobada. Usa `/cambio <feature>`, luego `/aprobar <feature>`.
- Si el nombre de una feature llega cortado, escríbelo completo antes de ejecutar.
- Los comandos de shell (por ejemplo, el script de instalación) sí usan `!` en el prompt.
