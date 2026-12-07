---
description: Mark a task [x] after the user confirms its manual tests passed, with a button (automatic tests still must pass)
argument-hint: <feature> <T#>
allowed-tools: Bash(node .claude/hooks/engine.js confirm*), PowerShell(node .claude/hooks/engine.js confirm*)
---
Antes de nada, explícale al usuario en una frase qué hace este paso: marca una tarea de $ARGUMENTS como hecha porque él confirma que sus pruebas manuales pasaron. Las pruebas automáticas (`TEST_CMD`) siguen siendo obligatorias.

Pregunta con AskUserQuestion: «Confirmar» (marca la tarea) y «No todavía» (no hagas nada y termina).

Si elige «Confirmar», ejecuta `node .claude/hooks/engine.js confirm <feature> <T#> si`, usando los dos primeros argumentos de $ARGUMENTS, y explica el resultado en una frase. El motor solo lo acepta con ese clic.

Nunca edites `tareas.md` a mano.
