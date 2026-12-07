---
description: Interview the user and write a feature's requirements, then check them with the analyst
argument-hint: <feature>
---
Antes de nada, explícale al usuario en tres frases qué es este paso: vas a entrevistarle sobre la feature $ARGUMENTS, escribirás `requisitos.md` y, si hace falta, el analista revisará las dudas. Luego pregunta con AskUserQuestion, con estos botones: «Empezar la entrevista» (Recomendado), «Ver los seis pasos» (resúmelos en una lista corta de `docs/FLUJO.md` y vuelve a preguntar) y «Cancelar» (no escribas nada).

Feature: $ARGUMENTS (lowercase letters, digits and dashes; if it isn't, propose one and confirm).

If `.claude/specs/$ARGUMENTS/` already exists, ask whether to continue or start over.

Act as a requirements analyst. Ask ONE question at a time with AskUserQuestion, offering options where you can, and wait for the answer. Cover, in order: goal, scope, main flow, edge cases, constraints and acceptance criteria. Don't invent requirements the user didn't ask for. Every question must quote the sentence of the requirement or ficha it comes from. Don't ask about things outside the text, invented scenarios, or anything the user can't see; skip what the ficha already answers.

Use the ficha `.claude/docs/ficha-requisitos.md` as the guide. Ask about its section 4 (definición de hecho: pruebas automáticas, pruebas manuales, despliegue) and section 5 (datos y accesos) before the rest, because vague answers there stall the delivery. For each of the three, the answer is «sí» with who confirms it, or «no aplica» with a reason; write it in requisitos.md. If the user answers «no sé», record it under «Preguntas abiertas» in requisitos.md with an owner, and don't invent the answer.

Then create `.claude/specs/$ARGUMENTS/requisitos.md` from the template `.claude/specs/_plantillas/requisitos.md`: user stories, EARS criteria ("CUANDO <condición> ENTONCES el sistema DEBERÁ <respuesta>") and R1, R2… numbering.

Next, look at the criteria you just wrote. Start the **analista** subagent only if two R# contradict each other, or a rule has no result the user can see. Otherwise skip it and say so. When you do start it, give it the feature name and the full text of `requisitos.md`. It writes `.claude/specs/$ARGUMENTS/preguntas.md`. Wait for its report. For each question in that file, ask the user with AskUserQuestion, one at a time. Ask in plain language, without codes such as R#, P1 or RN-11 in the question text; give one example from the user's own case, and mark the recommended option first with «(Recomendado)», and write each answer into `requisitos.md` (or into `.claude/specs/_decisiones.md` when it's a design decision). Don't answer the analyst's questions yourself.

Before showing the document, check only these three things, fix them yourself and don't rewrite what already works:
- One condition and one response in each EARS sentence.
- No vague words: «rápido», «fácil», «adecuado», «si es posible», «etc.», «intuitivo», «bien».
- No two R# that contradict each other.
If something fails and the user has to decide, ask it; don't guess.

Show the document and ask the user to review it. Don't move on to tasks until the user approves it. Si la feature tiene pantallas, después de aprobar los requisitos va `/spec-diseno` (obligatorio: sin `diseno.md` no se aprueba una feature con tareas de frontend).

Cierra con dos frases que digan qué quedó escrito, y pregunta con AskUserQuestion: «Pasar a tareas» (Recomendado; antes ejecuta `/clear` y `/spec-tareas <feature>`), «Revisar requisitos.md primero» y «Corregir algo» (pregunta qué cambiar, actualiza el archivo y vuelve a preguntar).
