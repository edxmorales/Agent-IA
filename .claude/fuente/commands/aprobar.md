---
description: Approve the architecture or a feature, with a button in the chat (the user's click is the approval)
argument-hint: <feature> | arquitectura
allowed-tools: Bash(node .claude/hooks/engine.js approve *), PowerShell(node .claude/hooks/engine.js approve *)
---
Antes de nada, explícale al usuario en dos frases qué aprueba: $ARGUMENTS (la arquitectura si dice `arquitectura`, o la feature). Si algo falta, dile qué y no preguntes.

Pregunta con AskUserQuestion: «Aprobar» (Recomendado) y «Cancelar» (no hagas nada y termina). No le pidas que escriba nada.

Si elige «Aprobar», ejecuta `node .claude/hooks/engine.js approve "$ARGUMENTS"`. El motor solo lo acepta si ese clic acaba de registrarse. Si lo rechaza, dile que pulse «Aprobar» otra vez.

Con el resultado:
- Arquitectura aprobada: resume sus decisiones principales en 3 a 5 líneas desde `.claude/specs/arquitectura.md`, y registra la aprobación en `.claude/specs/_decisiones.md`. Siguiente paso: pedir la primera feature.
- Feature aprobada: una línea. Siguiente paso: implementarla con botones, sin comandos.
- No aprobada: explica qué falta.

Nunca creas ni editas APROBADO.md ni ARQUITECTURA-APROBADA.md.
