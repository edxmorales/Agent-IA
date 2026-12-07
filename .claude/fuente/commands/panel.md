---
description: Generate the visual read-only panel (.claude/state/panel.html) with each feature, its current step and the next command to copy
allowed-tools: Bash(node .claude/hooks/engine.js panel*), PowerShell(node .claude/hooks/engine.js panel*)
---
Ejecuta `node .claude/hooks/engine.js panel` y dile al usuario en una frase dónde quedó el archivo (`.claude/state/panel.html`) y que lo abra en el navegador. Explícale en otra frase que los botones solo copian el siguiente comando; él decide cuándo pegarlo.

No cambies nada: ni archivos de specs, ni tareas, ni el motor.
