---
description: Open a change to the architecture or to an approved feature (user only)
argument-hint: <feature> | arquitectura
disable-model-invocation: true
allowed-tools: Bash(node .claude/hooks/engine.js change *), PowerShell(node .claude/hooks/engine.js change *)
---
!`node .claude/hooks/engine.js change "$ARGUMENTS"`

The result of opening the change is above. If it wasn't opened or the feature doesn't exist, explain that and stop.

If $ARGUMENTS is "arquitectura" (unlocked for 24 h):
1. Ask what changes and why. Until it's approved again, code stays locked.
2. Edit `.claude/specs/arquitectura.md` and add a "Change: <date>" section saying what changed and why.
3. Record the change in `.claude/specs/_decisiones.md`.
4. Say which approved features may be affected, so they can be reviewed with /cambio <feature>.
5. Ask the user to review the file and run `/aprobar arquitectura` to close the change.

If $ARGUMENTS is a feature:
1. Ask what changes and which requirements it affects (R#).
2. Update requisitos.md, diseno.md or tareas.md as needed, marking a "Change: <date>" section in each document. Don't delete APROBADO.md: the harness sees by hash that the specs changed and locks the feature's code until it's approved again. Tasks already checked `[x]` stay checked.
3. Record the decision in `.claude/specs/_decisiones.md`.
4. Ask the user to review the changes and run `/aprobar $ARGUMENTS`.
