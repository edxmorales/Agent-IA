---
description: Approve the architecture or a feature (user only)
argument-hint: <feature> | arquitectura
disable-model-invocation: true
allowed-tools: Bash(node .claude/hooks/engine.js approve *), PowerShell(node .claude/hooks/engine.js approve *)
---
!`node .claude/hooks/engine.js approve "$ARGUMENTS"`

The approval result is above. Running this command is the user's approval; you never create or edit APROBADO.md or ARQUITECTURA-APROBADA.md (the harness blocks it).

- If the architecture was approved: summarize its main decisions from `.claude/specs/arquitectura.md` in 3 to 5 lines and record the approval in `.claude/specs/_decisiones.md`. Next step: `/spec-requisitos <feature>`.
- If a feature was approved: summarize what was approved in one line. Next step: `/implementar $ARGUMENTS`.
- If it wasn't approved: explain what's missing.
