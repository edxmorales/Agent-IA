---
description: Show the phase of each feature
argument-hint: "[feature]"
allowed-tools: Bash(node .claude/hooks/engine.js status *), PowerShell(node .claude/hooks/engine.js status *)
---
!`node .claude/hooks/engine.js status "$ARGUMENTS"`

Those are the harness's real results, including the approval hashes. Show them as a table with one row per feature and the recommended next step for its phase. If any document is over 200 lines, flag it: the feature should be split. Don't change any file.
