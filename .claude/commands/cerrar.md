---
description: Close a feature once its tests, manual checks and deploy are confirmed (only the user)
argument-hint: <feature>
disable-model-invocation: true
allowed-tools: Bash(node .claude/hooks/engine.js close*), PowerShell(node .claude/hooks/engine.js close*)
---
Antes de nada, explícale al usuario en dos frases qué hace este paso: cierra la feature $ARGUMENTS si todas sus tareas están hechas y el usuario confirma las pruebas y el despliegue. Si algo falta, no se cierra.

Pregunta con AskUserQuestion, una a una:
1. «Pruebas automáticas pasan» (si hay `TEST_CMD`, el motor las vuelve a correr; si no hay, di que no se corre nada). Opciones: «Sí» y «No, todavía no».
2. «Pruebas manuales hechas». Opciones: «Sí» y «No, todavía no».
3. «Desplegado y verificado». Opciones: «Sí» y «No, todavía no».

Si alguna respuesta es «No», no ejecutes nada: dile qué falta y termina. Si todas son «Sí», ejecuta `node .claude/hooks/engine.js close $ARGUMENTS si si si` (con `si` para cada respuesta) y explica el resultado en una frase. Si el motor dice que las pruebas fallan o que quedan tareas, no insistas: dile que use `/cambio $ARGUMENTS` o `/progreso $ARGUMENTS`.

Nunca marques tareas ni edites specs desde este paso.
