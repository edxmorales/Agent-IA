---
description: Turn off the datadog-aws-integration MCP server on this machine
---
Ask the user whether they want to turn off the datadog-aws-integration MCP server in this project. Only if they say yes, give them this command to run with `!` at the prompt:

`claude mcp remove datadog-aws-integration --scope local`

Don't touch `.mcp.json`: it holds Context7, which the harness needs.
