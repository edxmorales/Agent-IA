---
description: Read-only query against the project's database
argument-hint: <query or question>
---
Read-only query. Argument: $ARGUMENTS (the query or the question).

1. Read `.claude/db/README.md` for the engine and the client. If there's no configuration, stop and ask the user to complete it.
2. Write the statement. Only SELECT or EXPLAIN. If it would contain INSERT, UPDATE, DELETE, DROP, ALTER, TRUNCATE, CREATE or GRANT, stop and send the user to /db-ajuste.
3. Limit rows with LIMIT 100 unless the user asks for more.
4. Start **helper** with the statement and tell it to use only `DB_URL_CONSULTA` from `.claude/db/.env`, without showing the URL or password.
5. Show the result. Present what you conclude from the data as a finding; change nothing.
