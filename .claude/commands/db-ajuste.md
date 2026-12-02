---
description: Controlled database change, with SQL, rollback and approval
argument-hint: <what changes and why>
---
Controlled database write. Argument: $ARGUMENTS (what should change and why).

1. Read `.claude/db/README.md`.
2. Write the exact change in `.claude/db/cambios/<YYYY-MM-DD>-<slug>.sql`, and its reverse in `.claude/db/cambios/<YYYY-MM-DD>-<slug>.rollback.sql`.
3. If the change deletes rows or affects many, first start **helper** with a read-only count using `DB_URL_CONSULTA`, and show that number.
4. Show the user the SQL and the rollback, and ask with AskUserQuestion whether to apply it to the database. Wait.
5. Only if they say yes, start **helper**: say the user approved it, name the SQL file, tell it to use only `DB_URL_AJUSTES` from `.claude/db/.env`, to run the file in a transaction, and to check the result with the SELECT you give it.
6. Record the date, the reason and the files in `.claude/specs/_decisiones.md`.

Never drop tables or data without a backup the user confirms.
