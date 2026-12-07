---
description: Start here. Says the single next step for the project, in plain words
argument-hint: "[feature]"
allowed-tools: Bash(node .claude/hooks/engine.js status *), PowerShell(node .claude/hooks/engine.js status *)
---
!`node .claude/hooks/engine.js status "$ARGUMENTS"`

Answer in Spanish. Using the status above, name exactly one next step. Don't run any command and don't change any file.

Pick the first rule that applies:
1. `TEST_CMD` isn't set in `.claude/steering/comandos.env`: the next step is to set it. Look for the project's test command in its build file (`package.json`, `pyproject.toml`, `go.mod`, `Cargo.toml`, `pom.xml`, `build.gradle`, `*.csproj`, `Makefile`) and propose it. The user writes it into that file.
2. The architecture is missing or a draft: `/analizar`, or `/aprobar arquitectura` if the draft is ready. Only the user runs `/aprobar`.
3. A feature has no requirements or tasks: `/spec-requisitos <feature>`, then `/clear` and `/spec-tareas <feature>`. The design (`/spec-diseno <feature>`) is required only if the feature has screens (frontend tasks); otherwise skip it.
4. A feature's tasks are ready but it isn't approved: `/aprobar <feature>`. Only the user runs it.
5. An approved feature has open tasks: `/implementar <feature>`.
6. Everything is done: say so and suggest `/revisar <feature>`.
7. The status shows a block or an error: explain in one sentence what happened and give the exact command to fix it.

Write the step in one sentence, then the command in its own code block. Don't list other options.
