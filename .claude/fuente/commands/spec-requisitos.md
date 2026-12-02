---
description: Interview the user and write a feature's requirements, then check them with the analyst
argument-hint: <feature>
---
Antes de nada, explícale al usuario en tres frases qué es este paso: vas a entrevistarle sobre la feature $ARGUMENTS, escribirás `requisitos.md` y, si hace falta, el analista revisará las dudas. Luego pregunta con AskUserQuestion, con estos botones: «Empezar la entrevista» (Recomendado), «Ver los seis pasos» (resúmelos en una lista corta de `docs/FLUJO.md` y vuelve a preguntar) y «Cancelar» (no escribas nada).

Feature: $ARGUMENTS (lowercase letters, digits and dashes; if it isn't, propose one and confirm).

If `.claude/specs/$ARGUMENTS/` already exists, ask whether to continue or start over.

Act as a requirements analyst. Ask ONE question at a time with AskUserQuestion, offering options where you can, and wait for the answer. Cover, in order: goal, scope, main flow, edge cases, constraints and acceptance criteria. Don't invent requirements the user didn't ask for.

Use the ficha `.claude/docs/ficha-requisitos.md` as the guide. Ask about its section 4 (definición de hecho: pruebas automáticas, pruebas manuales, despliegue) and section 5 (datos y accesos) before the rest, because vague answers there stall the delivery. If the user answers «no sé», record it under «Preguntas abiertas» in requisitos.md with an owner, and don't invent the answer.

Then create `.claude/specs/$ARGUMENTS/requisitos.md` from the template `.claude/specs/_plantillas/requisitos.md`: user stories, EARS criteria ("CUANDO <condición> ENTONCES el sistema DEBERÁ <respuesta>") and R1, R2… numbering.

Next, look at the criteria you just wrote. If every criterion is a single testable rule with no vague terms and no conflicts between R#, skip the analyst and say so. Otherwise, start the **analista** subagent with the feature name and the full text of `requisitos.md`. It writes `.claude/specs/$ARGUMENTS/preguntas.md`. Wait for its report. For each question in that file, ask the user with AskUserQuestion, one at a time, and write each answer into `requisitos.md` (or into `.claude/specs/_decisiones.md` when it's a design decision). Don't answer the analyst's questions yourself.

Before showing the document, check every R# against this list and fix what fails:
- One condition and one response in its EARS sentence.
- No vague words: «rápido», «fácil», «adecuado», «si es posible», «etc.», «intuitivo», «bien».
- A concrete example, with an input and the expected output, when the rule has numbers, formats or states.
- Measurable where it has a number: a limit, a time or a count.
- Its tasks can be verified one by one: a test could fail without the rule.
- No two R# that contradict each other, and a «Fuera de alcance» line that names what this feature doesn't do.
If something fails and the user has to decide, ask it; don't guess.

Show the document and ask the user to review it. Don't move on to design.

Cierra con dos frases que digan qué quedó escrito, y pregunta con AskUserQuestion: «Pasar a diseño» (Recomendado; antes ejecuta `/clear`), «Revisar requisitos.md primero» y «Corregir algo» (pregunta qué cambiar, actualiza el archivo y vuelve a preguntar).
