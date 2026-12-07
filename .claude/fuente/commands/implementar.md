---
description: Build a feature's open tasks, in parallel where they don't overlap, with the specialist workers → reviewer loop
argument-hint: <feature>
---
<!-- HARNESS-IMPLEMENT -->
Antes de nada, explícale al usuario en tres frases qué va a pasar: se implementarán las tareas abiertas de $ARGUMENTS, en paralelo, todas las que puedan a la vez (cuando no dependen una de otra y no comparten carpeta ni archivos), cada una con su worker, su revisor y sus pruebas. Te avisaré si algo se atasca. Luego pregunta con AskUserQuestion: «Empezar» (Recomendado), «Ver las tareas abiertas» (lista las `- [ ]` de `tareas.md` y vuelve a preguntar) y «Cancelar».

Si en esta sesión escribiste specs o hiciste otra fase antes, dilo al usuario: «Antes de implementar, ejecuta /clear para no arrastrar ese contexto.» Luego sigue.

Feature: $ARGUMENTS. You delegate; you never edit code yourself.

Each task runs in its own lane: `.claude/state/$ARGUMENTS/<tN>/`, where `<tN>` is the task's number in lowercase (`t1`, `t2`…). Several lanes can be open at once. Two lanes can't use the same component folder, so the harness refuses the second one until the first ends.

Cómo informas (breve, para ahorrar tokens): una línea por evento, sin repetir los reportes completos de los subagentes.
- Al empezar: «Quedan N tareas abiertas en $ARGUMENTS; M pueden correr en paralelo.»
- Al lanzar un subagente: «▶ T2 · worker-frontend implementando.»
- Al aprobar una tarea: «✔ T2 aprobada (2 rondas, 3 archivos).»
- Si una tarea se bloquea: «⚠ T2 bloqueada: <motivo corto>. Las demás siguen.» Luego pregunta con AskUserQuestion, en un mensaje aparte: «Reintentar» (Recomendado), «Ver el motivo» (muestra el último reporte del revisor) y «Detener esa tarea» (sus dependientes esperan; el resto sigue).
- Al terminar la feature: «Feature terminada: N de N tareas en [x].» Luego pregunta: «Revisar con /revisar» (Recomendado) o «Terminar».

1. If `.claude/specs/$ARGUMENTS/APROBADO.md` or `.claude/specs/ARQUITECTURA-APROBADA.md` is missing, tell the user to run `/aprobar $ARGUMENTS` or `/aprobar arquitectura`, and stop.
2. Find the ready tasks: the `- [ ]` lines of `.claude/specs/$ARGUMENTS/tareas.md` whose `Depende de:` tasks are all `- [x]` (`-` means none). Keep up to two tasks running at once, as a queue, not in groups: start a ready task whenever a slot is free and its component folder and `Archivos:` don't overlap with the tasks still running. Never wait for a whole batch to finish. If no `- [ ]` lines are left and nothing is running, report that the feature is done and stop.
3. For each task in the group, take its component path: the `Ruta:` of its `Componente` in `.claude/specs/arquitectura.md`. The specialist is the `Agente:` written on the task's own line in `tareas.md` (worker-frontend, worker-backend or qa). It is not inherited from the component. If the component doesn't exist, or the task has no valid `Agente:`, ask the user. Never invent one.
4. From `requisitos.md`, copy the full text of every R# each task covers.
5. Start the loop of each task as soon as it's picked, so the running ones go side by side. Each task runs this loop, up to 3 review rounds:
   a. Write `.claude/state/$ARGUMENTS/<tN>/task` with exactly these lines. The harness rejects the write if a line doesn't match, if the feature isn't approved, if a dependency isn't `[x]`, if its component overlaps another open task, or if the architecture changed.
      ```
      feature: $ARGUMENTS
      task: <the task line, character for character>
      component: <Ruta of the component>
      agente: <the task's Agente: value: worker-frontend, worker-backend or qa>
      ```
   b. If the task has a `qa` criterion, start **qa** first with the feature, the task line, the R# text and its component path. Wait for its report.
   c. Start the specialist in the task's `agente:` line (worker-frontend, worker-backend or qa), with this prompt, filled in and nothing else:
      ```
      Feature: <feature>
      Objetivo: <la tarea, en una frase>
      Criterio: <el texto completo de cada R# que cubre, copiado>
      Componente: <Ruta del componente>
      Archivos permitidos: <el Archivos: de la tarea, o la carpeta del componente>
      Hecho cuando: <el Terminado: de la tarea>
      No toques: <otros componentes, specs y .claude/>
      Diseño del componente: <su sección de diseño, si existe>
      Feedback del revisor (literal, si hay): <texto>
      ```
   d. Start **reviewer** with: "Review the active task", the `feature:` and exact `task:` lines, plus the worker's report. The reviewer reads the task, the criteria and the real list of touched files itself.
   e. If the reviewer replies APROBADA, the harness runs the tests (unless `PRUEBAS=fin`) and checks the task off. Confirm `tareas.md` shows `[x]`.
   f. If it replies CAMBIOS, go back to (c) with that list. After the 3rd CAMBIOS, stop only that task: its dependents wait, the other lanes keep running. Explain what's blocking and ask the user in a separate message. Once it's resolved, the user runs `/reset-tarea $ARGUMENTS/<tN>`.
6. When each task ends, report one line for it: task, agent, component, rounds, files touched, verdict. Then go back to step 2 at once to fill the free slot. Don't wait for the other running tasks.

Doubts and decisions:
- If a subagent reports a pending decision, or an analyst wrote questions in `preguntas.md`, ask the user with AskUserQuestion before any task that depends on it. Write the answer to `.claude/specs/_decisiones.md`.

Waiting: subagents may run in the background. Start them, then wait for their reports: don't start one again, and don't check on it. If a worker comes back with its task still open and no edits, or says Context7 isn't available, don't start the reviewer. Tell the user what's blocking.

The harness creates each lane's `log` and `touched` files, and `.claude/state/implementing`, itself. They're normal; don't mention or touch them.
