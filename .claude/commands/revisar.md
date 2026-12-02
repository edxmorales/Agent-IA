---
description: Check a feature against its criteria, changing nothing
argument-hint: <feature>
---
Feature: $ARGUMENTS

Review the implementation of $ARGUMENTS without changing any code:
1. Read `.claude/specs/$ARGUMENTS/requisitos.md` and list each EARS criterion (R#.#).
2. For each criterion, find the evidence that meets it in the code and the tests.
3. Report a table: R#.# | Met (yes/no/partly) | Evidence (file and test) | Pending action.
4. Check that every task marked `[x]` in `tareas.md` has its tests in place. You can't run them: give the user the `!` command to confirm they pass.
5. End with a conclusion: ready to close, or a list of what's pending.

Don't mark anything as done; only report.
