---
description: Report progress against what was approved
allowed-tools: Bash(node .claude/hooks/engine.js status *), PowerShell(node .claude/hooks/engine.js status *)
---
!`node .claude/hooks/engine.js status ""`

Those are the harness's real results. Don't change any file. You have no shell, so start **helper** for the git output: `git status`, `git diff --stat`, and the log and diff of `.claude/specs/arquitectura.md` since its first approved version. If it isn't a git repo, say so.

Then report:
1. **Harness:** the version in `.claude/VERSION`.
2. **Architecture:** whether it changed since approval, and what git shows changed.
3. **Design against the original:** compare each feature's design and decisions with what was approved. Point out what changed and whether it's recorded in `_decisiones.md`. Flag what isn't.
4. **Per feature:** how many R# and EARS criteria, how many tasks are checked, the phase, and whether APROBADO.md predates the latest architecture approval.
5. **Code:** relate each change from git to a feature, or say it has none.
6. **Still missing:** for each approved feature, the R# and tasks with no evidence yet in the code or tests.
7. **Incidents:** those in `.claude/incidentes/` with no root cause written.

Format: a progress table per feature (phase, R# covered, tasks checked/total, pending), then the sections "Changes to architecture and design", "Still missing" in priority order, and "Open incidents".
