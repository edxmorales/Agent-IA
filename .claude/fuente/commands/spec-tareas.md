---
description: Break a feature into tasks, each with its component, its owner agent and its dependencies
argument-hint: <feature>
---
Antes de nada, explícale al usuario en tres frases qué es este paso: vas a dividir la feature $ARGUMENTS en tareas pequeñas, cada una con su componente y sus dependencias. Luego pregunta con AskUserQuestion: «Empezar» (Recomendado), «Ver los seis pasos» (resúmelos de `docs/FLUJO.md` y vuelve a preguntar) y «Cancelar».

Read `.claude/specs/$ARGUMENTS/requisitos.md` (only the R# and their criteria), the summary of `.claude/specs/$ARGUMENTS/diseno.md` if it exists (the design is optional), and the components section of `.claude/specs/arquitectura.md` (name, `Ruta:` and `Agente:` of each). Don't read other features. Use `.claude/specs/_plantillas/tareas.md`.

Create `.claude/specs/$ARGUMENTS/tareas.md` with small, ordered tasks in `- [ ]` format. The owner agent is not written in the task: the architecture gives it per component. Each line names:
- the R# it covers,
- its **Componente**: a name from the architecture, never invented,
- its **Archivos** (obligatorio): the files it will create or change, separated by commas (for example `Archivos: src/login.ts, src/api.ts`). Never `-` and never empty: without them the harness only compares folders, and two tasks can edit the same file without it noticing. Two tasks that share a file must be ordered by `Depende de`, so they never run at the same time,
- its **Depende de**: the earlier tasks it needs finished (for example `T1, T3`), or `-` if none,
- its completion criterion.

Rules:
- Each task fits one worker run and can be tested on its own.
- Every R# is covered, and every task covers at least one R#.
- Two tasks with the same component must be ordered by `Depende de`, so they never run at the same time.
- Tasks with no dependency, different component folders and no shared files run in parallel, all at once: the team works together. Use `Depende de` only when a task really needs another one's result, or to order tasks that share a file or a component.
- Exactly one line per task. The harness matches the exact line, so don't wrap it.
- Ponytail: the fewest tasks that meet the requirements. No setup tasks "for later".
- If a component in the architecture has no `Agente:`, or the feature needs a component that doesn't exist, ask the user. Don't invent one.

Muestra las tareas en una lista corta: número, qué hace, componente y dependencias. Después pregunta con AskUserQuestion: «Aprobar la feature» (Recomendado; antes ejecuta `/clear`, y luego `/aprobar $ARGUMENTS` después de revisar las tres specs), «Revisar tareas.md primero» y «Corregir algo».
