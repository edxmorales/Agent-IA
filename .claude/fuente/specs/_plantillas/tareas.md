# Tareas: <feature>

Cada tarea cubre requisitos (R#), tiene criterio de terminado, un componente (de la arquitectura), un especialista (`Agente:`) y sus dependencias.
`Agente:` es uno de: worker-frontend, worker-backend o qa. Cada tarea lo declara: dos tareas del mismo componente pueden tener especialistas distintos.
Una línea por tarea. Las tareas sin dependencias pendientes y con carpetas de componente distintas se ejecutan en paralelo. `Depende de` indica qué debe terminar antes.

- [ ] T1: <descripción> | Cubre: R1 | Componente: <nombre de la arquitectura> | Agente: <worker-frontend, worker-backend o qa> | Depende de: - | Terminado: <prueba o criterio verificable>
- [ ] T2: <descripción> | Cubre: R2 | Componente: <nombre> | Agente: <worker-frontend, worker-backend o qa> | Depende de: T1 | Terminado: <prueba o criterio verificable>

## Estado
- [ ] Aprobado por el usuario
</content>
