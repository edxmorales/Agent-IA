---
description: Turn on the datadog-aws-integration MCP server on this machine
---
First ask the user with AskUserQuestion whether they want to turn on the datadog-aws-integration MCP server in this project. If not, change nothing and say so.

If yes:
1. Ask for the absolute path where they cloned datadog-aws-mcp (the folder that contains server.py).
2. You have no shell. Give them this command to run with `!` at the prompt. It registers the server for this machine and project only, so it doesn't go into git, and `.mcp.json` keeps only Context7:
   `claude mcp add datadog-aws-integration --scope local -e AWS_REGION=us-east-1 -- python <path>/server.py`
3. Remind them that their `.env` must be set in that repo (credentials are never written in this project) and that they need to restart Claude Code to load the server.
