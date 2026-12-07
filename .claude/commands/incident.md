---
description: Analyze an incident and propose a root cause, changing nothing
argument-hint: <short-name>
---
Incident: $ARGUMENTS (a short name, for example "login-down"). If it's missing, ask for it.

Only analyze and propose. Don't change code or data in this command.

1. Look for the folder `.claude/incidentes/<YYYY-MM-DD>-$ARGUMENTS/` with its `Incident.md`. If it doesn't exist, create it with these fields, written in spanish: title, detection date, reported by, symptom, when it started and how often, users or modules affected, evidence (logs, screenshots, IDs), steps to reproduce, and an empty "Analysis" section. Ask the user for what's missing and wait.
2. Validate: check there's a symptom, when it happens, who it affects, and evidence. If something that blocks the investigation is missing, ask before concluding.
3. Investigate: go through the evidence and the code, and if needed read-only queries with /db-consulta. In the analysis, separate what's verified from what's a hypothesis. For logs you can't reach, give the user the `!` command to run.
4. Root cause: keep asking "why" until you reach one root cause, and cite the evidence behind it.
5. Solution: propose the minimum change that fixes it. If it touches the architecture or an approved feature, say it goes through /cambio, not directly.
6. Write the analysis in the "Analysis" section of `Incident.md`. If it's long, split it into a separate root-cause file in the same folder.
7. Record the root cause and the decision in `.claude/specs/_decisiones.md`.
