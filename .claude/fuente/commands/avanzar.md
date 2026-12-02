---
description: Get a feature moving: show what's stuck and why, release the stuck tasks with one confirmation, and continue with /implementar (only the user)
argument-hint: <feature>
disable-model-invocation: true
allowed-tools: Bash(node .claude/hooks/engine.js status*), Bash(node .claude/hooks/engine.js reset*), PowerShell(node .claude/hooks/engine.js status*), PowerShell(node .claude/hooks/engine.js reset*)
---
Antes de nada, explícale al usuario en una frase qué va a pasar: vas a revisar qué tareas de $ARGUMENTS están atascadas, soltarlas si lo confirma, y seguir con `/implementar`.

1. Ejecuta `node .claude/hooks/engine.js status $ARGUMENTS` y lee el estado de cada tarea abierta: su «motivo» y su «última actividad».
2. Si ninguna tarea está atascada (todas dicen «en curso» con actividad reciente), dilo y pasa al paso 5.
3. Si hay tareas atascadas, muéstralas en una lista corta: tarea, motivo en una frase, y el paso que resuelve. Después pregunta con AskUserQuestion: «Soltar las atascadas y seguir» (Recomendado), «Solo ver, no cambiar nada» (termina aquí).
4. Si confirma «Soltar»: suelta solo las atascadas, una por una, con `node .claude/hooks/engine.js reset $ARGUMENTS/<tN>`. Nunca sueltes una tarea que esté «en curso» con actividad reciente, aunque otra esté atascada. Si no puedes distinguirlas, dilo y termina.
5. Sigue con `/implementar $ARGUMENTS` como lo harías normalmente.

Nunca marques tareas en `[x]` ni edites `tareas.md` a mano. El harness marca la tarea cuando el revisor aprueba y las pruebas pasan.
