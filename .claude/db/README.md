# Acceso a base de datos

- Consultas: /db-consulta (solo SELECT y EXPLAIN). Usa DB_URL_CONSULTA.
- Ajustes: /db-ajuste (escritura). Usa DB_URL_AJUSTES, con SQL y rollback revisados y aprobación explícita del usuario.
- Configura .claude/db/.env a partir de .claude/db/.env.example. Ese archivo está en .gitignore y nunca se sube.
- En la base, crea dos usuarios: uno solo con SELECT y otro con permisos de ajuste. Así el límite lo pone la base, no solo el motor.
- Motor y cliente: se definen en .claude/steering/tecnologia.md.
- Los cambios aplicados quedan en .claude/db/cambios/ y en .claude/specs/_decisiones.md.
