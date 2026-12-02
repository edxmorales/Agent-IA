---
description: Run the project's tests once at the end of a feature (optional; the user decides)
argument-hint: <feature>
disable-model-invocation: true
allowed-tools: Bash(node .claude/hooks/engine.js validate*), PowerShell(node .claude/hooks/engine.js validate*)
---
Antes de nada, explícale al usuario en tres frases qué es este paso: vas a correr las pruebas del proyecto (`TEST_CMD`) una vez, sobre la feature $ARGUMENTS, y dejar el resultado en `validacion.md`. Las pruebas son opcionales: puede probar a mano en su lugar. Luego pregunta con AskUserQuestion: «Correr las pruebas» (Recomendado), «Probar a mano» (no corras nada, y dile qué revisar) y «Cancelar».

Si elige «Correr las pruebas», ejecuta `node .claude/hooks/engine.js validate $ARGUMENTS` y explica el resultado en una frase. Si fallan, pregunta con AskUserQuestion: «Corregir con /cambio $ARGUMENTS» y «Dejarlo así por ahora». Nunca marques tareas ni cambies specs desde este paso.
