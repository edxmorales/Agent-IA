---
description: Drop an active task (user only), for example after 3 review rounds without approval. With several tasks open, name the feature.
argument-hint: <feature> o <feature>/<tN>
disable-model-invocation: true
allowed-tools: Bash(node .claude/hooks/engine.js reset*), PowerShell(node .claude/hooks/engine.js reset*)
---
!`node .claude/hooks/engine.js reset $ARGUMENTS`

Tell the user the result above in one line. The task stays unchecked; `/implementar <feature>` picks it up again from the start.
