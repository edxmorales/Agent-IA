---
description: Update this project's harness to the latest Agent-IA version. Shows what changes first, then asks before applying (user only)
argument-hint: (sin argumentos)
disable-model-invocation: true
allowed-tools: Bash(powershell*), PowerShell(powershell*)
---
Paso 1: muestra qué cambiaría, sin tocar nada.
!`powershell -ExecutionPolicy Bypass -File "c:\projects\Agent-IA\.claude\scripts\actualizar.ps1" -Simular`

Explícale al usuario en dos frases qué cambiaría (cuántos archivos y cuáles grupos: motor, agentes, comandos, documentación). Si no hay nada que cambiar, dilo y termina.

Si hay cambios, pregunta con AskUserQuestion: «Aplicar ahora» (Recomendado), «Cancelar» y «Ver la lista completa» (repite el paso 1 y muestra todo, sin resumir).

Si el usuario elige «Aplicar ahora», ejecuta con PowerShell: `powershell -ExecutionPolicy Bypass -File "c:\projects\Agent-IA\.claude\scripts\actualizar.ps1"`. Al terminar, di en una frase si la copia y `verify` salieron bien. Si el script se detuvo con error, muestra el mensaje y no sigas con otros pasos.
