---
description: Close a feature with buttons once its tests, manual checks and deploy are confirmed (the user's click decides)
argument-hint: <feature>
allowed-tools: Bash(node .claude/hooks/engine.js close*), PowerShell(node .claude/hooks/engine.js close*)
---
Antes de nada, explícale al usuario en dos frases qué hace este paso: cierra la feature $ARGUMENTS si todas sus tareas están hechas y él confirma las pruebas y el despliegue. Si algo falta, no se cierra.

Pregunta con AskUserQuestion, una a una:
1. «Pruebas automáticas pasan» (si hay `TEST_CMD`, el motor las vuelve a correr; si no hay, di que no se corre nada). Opciones: «Sí», «No aplica» y «No, todavía no».
2. «Pruebas manuales hechas». Opciones: «Sí», «No aplica» y «No, todavía no».
3. «Desplegado y verificado». Opciones: «Sí», «No aplica» y «No, todavía no».

Si alguna respuesta es «No, todavía no», no ejecutes nada: dile qué falta y termina.

Si todas son «Sí» o «No aplica», pregunta una última vez con AskUserQuestion: «Cerrar» (Recomendado) y «No todavía». Si elige «Cerrar», ejecuta `node .claude/hooks/engine.js close $ARGUMENTS <r1> <r2> <r3>`, donde cada respuesta es `si` o `no-aplica`, y explica el resultado en una frase. Si el motor dice que las pruebas fallan o que quedan tareas, no insistas: ofrece con botones revisar `/progreso` o cambiar la feature.

Nunca marques tareas ni edites specs desde este paso.
