---
description: Write a feature's UX/UI design from its requirements, using the disenador agent
argument-hint: <feature>
---
Antes de nada, explícale al usuario en tres frases qué es este paso: es obligatorio si la feature $ARGUMENTS tiene pantallas (tareas de frontend), y no hace falta si no las tiene; vas a escribir ese diseño a partir de sus requisitos, y después lo revisas con él. Si no tiene pantallas, dile que puede pasar directo a `/spec-tareas $ARGUMENTS`. Luego pregunta con AskUserQuestion: «Empezar el diseño» (Recomendado), «Ver los seis pasos» (resúmelos de `docs/FLUJO.md` y vuelve a preguntar) y «Cancelar».

Read only `.claude/specs/$ARGUMENTS/requisitos.md`, `.claude/specs/$ARGUMENTS/preguntas.md` if it exists, and the steering. Don't read other features.

Start the **disenador** subagent with the feature name, the full text of `requisitos.md`, the answers the user gave to the questions in `preguntas.md` (if any), and the architecture's components from `.claude/specs/arquitectura.md`. It writes `.claude/specs/$ARGUMENTS/diseno.md` using `.claude/specs/_plantillas/diseno.md` as the structure. Wait for its report.

Check that every R# is covered, and that every component in the design appears in the architecture. If one doesn't, ask the user before going on. Then ask the user to review `diseno.md`.

Cierra con dos frases que digan qué quedó escrito, y pregunta con AskUserQuestion: «Pasar a tareas» (Recomendado; antes ejecuta `/clear`), «Revisar diseno.md primero» y «Corregir algo».
