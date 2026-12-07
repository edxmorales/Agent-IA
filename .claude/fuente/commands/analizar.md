---
description: Read the project with three parallel explorers and write its steering and draft architecture
---
Antes de nada, explícale al usuario en tres frases qué va a pasar: vas a leer el código del proyecto con tres exploradores en paralelo, y después escribirás el steering y un borrador de arquitectura. No apruebas nada. Luego pregunta con AskUserQuestion: «Analizar el proyecto» (Recomendado), «Ver los seis pasos» (resúmelos de `docs/FLUJO.md` y vuelve a preguntar) y «Cancelar».

Use this on a new project or a repo with existing code.

## Step 1: read the existing code (if any)
1. List the structure, excluding node_modules, dist, build and .git.
2. Count the top-level folders with code (excluding node_modules, dist, build and .git). If there are three or fewer, one **explorador** reads all three aspects (**stack**, **componentes** and **datos**) in a single pass, which costs less. If there are more, start three **explorador** subagents in the same message, one per aspect, so they run in parallel. Wait for all reports. Don't start them again.
3. Merge the three reports. Fill in `.claude/steering/producto.md`, `tecnologia.md` and `estructura.md` only with what the reports show or the user confirms. Mark the rest "to confirm". Facts marked "inferido" go as "to confirm" too.
4. Write a draft of `.claude/specs/arquitectura.md` from the template in `.claude/specs/_plantillas/`: components (each with its `Ruta:` and a provisional `Agente:` that the user confirms), data flow, dependencies and decisions visible in the code. Start it with the line `BORRADOR: /aprobar arquitectura`. Don't approve it yourself.
5. If the repo has no code yet, ask the user for what the steering needs, then write the draft architecture from their answers.
6. If two reports contradict each other, don't pick one. Put both in the draft as "to confirm".

If `TEST_CMD` in `.claude/steering/comandos.env` isn't set, look for the project's test command in its build file (`package.json` scripts, `pyproject.toml`, `go.mod`, `Cargo.toml`, `pom.xml`, `build.gradle`, `*.csproj`, `Makefile`) and propose the one you find with AskUserQuestion. If there are no tests yet, say so. The user writes the answer into `.claude/steering/comandos.env` (the file is locked to agents).

## Step 2: summary
Explica en lista corta qué encontraste, qué queda por confirmar y cuál es el siguiente paso. Después pregunta con AskUserQuestion: «Revisar la arquitectura ahora» (Recomendado), «Responder las dudas» (solo si hay datos por confirmar) y «Terminar por hoy».

Nunca ejecutes `/aprobar arquitectura`: lo ejecuta el usuario, después de revisar el borrador.
