---
description: Reopen a task that was marked [x] wrongly, so /implementar can do it again (only the user)
argument-hint: <feature> <T#>
disable-model-invocation: true
allowed-tools: Bash(node .claude/hooks/engine.js reopen*), PowerShell(node .claude/hooks/engine.js reopen*)
---
Antes de nada, explícale al usuario en una frase qué hace este paso: vuelve a abrir una tarea de $ARGUMENTS que está marcada `[x]` sin que su trabajo esté hecho. No ejecuta nada más.

Pregunta con AskUserQuestion: «Reabrir la tarea» (Recomendado) y «No, dejarla como está» (no hagas nada y termina).

Si confirma, ejecuta `node .claude/hooks/engine.js reopen <feature> <T#>`, usando los dos primeros argumentos de $ARGUMENTS, y dile el resultado en una frase. Si el motor dice que tiene un carril abierto, dilo tal cual y no sueltes nada por tu cuenta.

Nunca edites `tareas.md` a mano.
