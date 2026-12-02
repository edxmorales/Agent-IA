---
description: Mark a task [x] after you confirm its manual tests passed (only the user; automatic tests still must pass)
argument-hint: <feature> <T#>
disable-model-invocation: true
allowed-tools: Bash(node .claude/hooks/engine.js confirm*), PowerShell(node .claude/hooks/engine.js confirm*)
---
Antes de nada, explícale al usuario en una frase qué hace este paso: marca una tarea de $ARGUMENTS como hecha porque él confirma que sus pruebas manuales pasaron. Las pruebas automáticas (`TEST_CMD`) siguen siendo obligatorias.

Pregunta con AskUserQuestion: «Las pruebas manuales pasaron» (marca la tarea), «No todavía» (no hagas nada y termina).

Si confirma, ejecuta `node .claude/hooks/engine.js confirm <feature> <T#> si`, usando los dos primeros argumentos de $ARGUMENTS, y explica el resultado en una frase.

Nunca edites `tareas.md` a mano.
