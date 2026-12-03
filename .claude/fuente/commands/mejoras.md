---
description: Show what the harness learned from past runs (approvals, rounds, releases, closes) and the improvements it suggests. Read-only.
allowed-tools: Bash(node .claude/hooks/engine.js lecciones*), PowerShell(node .claude/hooks/engine.js lecciones*)
---
Ejecuta `node .claude/hooks/engine.js lecciones` y explica el resultado en lenguaje claro: qué se repite, qué cuesta más tiempo y qué sugerencia conviene aplicar primero.

No cambies nada: ni archivos, ni tareas, ni el motor. Si una sugerencia implica cambiar specs o el harness, dilo y deja que el usuario decida.
