---
description: Show what is running now: open tasks, files touched and the last events of each (read-only)
argument-hint: [feature]
allowed-tools: Bash(node .claude/hooks/engine.js status*), PowerShell(node .claude/hooks/engine.js status*)
---
!`node .claude/hooks/engine.js status $ARGUMENTS`

En una o dos frases, dile al usuario qué tareas están abiertas, cuántos archivos lleva cada una y si alguna lleva mucho sin avanzar. No cambies nada.
