---
description: Drop an active task, with a button (for example after 3 review rounds without approval)
argument-hint: <feature> o <feature>/<tN>
allowed-tools: Bash(node .claude/hooks/engine.js reset*), PowerShell(node .claude/hooks/engine.js reset*)
---
Antes de nada, explícale al usuario en una frase qué hace este paso: suelta una tarea activa de $ARGUMENTS. La tarea queda sin marcar y `/implementar` la retoma desde el principio.

Si $ARGUMENTS no dice la feature o la tarea, muestra las tareas abiertas (como en `/progreso`) y pregunta cuál soltar con AskUserQuestion, con una opción por tarea.

Pregunta con AskUserQuestion: «Soltar tarea» y «Cancelar» (no hagas nada y termina).

Si elige «Soltar tarea», ejecuta `node .claude/hooks/engine.js reset <feature>/<tN>` con la tarea elegida, y dile el resultado en una línea.
