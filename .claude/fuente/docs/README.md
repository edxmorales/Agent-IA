# Agent-IA

Agent-IA es un equipo de agentes para Claude Code que trabaja en cualquier proyecto o código fuente. Lleva cada funcionalidad por requisitos, diseño y tareas, y no deja que nadie toque código sin una aprobación. Todo vive en `.claude/`, así que sirve igual para un proyecto de un cliente que para otro.

## Cómo se usa
No escribes comandos. Claude te pregunta en el chat con botones («Aprobar», «Pasar a tareas», «Confirmar», «Cerrar»…) y tú eliges. Cada botón se valida antes de cambiar nada: un clic en «Aprobar» es tu aprobación, y el motor la exige.

### Panel de estado
Para ver el estado del proyecto:
1. Escribe `/panel` en Claude Code. Genera `.claude/state/panel.html`.
2. Abre ese archivo con doble clic, o arrástralo al navegador.
3. Vuelve a escribir `/panel` cada vez que avances.

Así se ve (ejemplo):

```
Proyecto:  [Configuración ✔] → [Arquitectura ✔]

login
  [Requisitos ✔] → [Diseño ✔] → [Tareas ✔] → [Aprobación ◉] → [Implementar ○] → [Cerrar ○]
  Te toca: Pulsa «Aprobar»
  Pendiente: falta aprobar, o cambió algo desde la última aprobación
  Tareas: T1 hecha · T2 abierta · T3 espera a T2
```

Qué muestra:
- **Proyecto:** Configuración (comando de pruebas) → Arquitectura (aprobada o no).
- **Por feature:** las etapas con flechas: Requisitos → Diseño → Tareas → Aprobación → Implementar → Cerrar. Verde = hecha, azul = la que toca, gris = pendiente, punteada = no aplica.
- **Te toca:** la acción que sigue.
- **Pendiente:** lo que falta y por qué (etapa que toca, y cada tarea abierta: en curso, lista o esperando a otra).
- **Tareas:** hecha, en curso o abierta.

El panel es de solo lectura: no cambia nada del proyecto.

Lo que todavía es comando (su versión con botón está pendiente): `/inicio`, `/analizar`, `/cambio`, `/implementar`, `/validar`, `/revisar`, `/progreso`, `/estado`, `/resumen`, `/mejoras`, `/avanzar`, `/incident`, `/db-consulta`, `/db-ajuste`, `/mcp-activar`, `/mcp-desactivar`, `/panel` (genera el panel de estado, ver arriba) y `/actualizar`.

Para el orden de pasos, lee [FLUJO.md](FLUJO.md). Para el uso diario, lee [MANUAL-DEV.md](MANUAL-DEV.md). Para instalar, lee [INSTALACION-AGENT-IA.md](INSTALACION-AGENT-IA.md).

## Agentes
| Agente | Rol | ¿Edita código? | ¿Tiene shell? |
|---|---|---|---|
| **desarrollador** | La sesión principal. Te pregunta con botones, reparte el trabajo en paralelo y dirige el bucle. | No | No |
| **analista** | Lee requisitos y escribe las dudas en `preguntas.md`. No decide. | Solo `preguntas.md` | No |
| **disenador** | Escribe `diseno.md`. Obligatorio si la feature tiene pantallas. No escribe código. | Solo `diseno.md` | No |
| **worker-frontend** / **worker-backend** | Implementan una tarea dentro de la carpeta de su componente. | Sí, solo su carpeta y con una tarea activa | Sí |
| **qa** | Escribe y ejecuta las pruebas de cada criterio. No cambia código de producción. | Solo pruebas | Sí |
| **reviewer** | Solo lectura. Responde `APROBADA` o `CAMBIOS`. | No | No |
| **helper** | Ejecuta la shell solo para las consultas de base de datos y el resumen. | No | Sí |

## Flujo
| Paso | Qué ves | Resultado |
|---|---|---|
| 0 | Analizar el proyecto y aprobar la arquitectura (botón «Aprobar») | Arquitectura aprobada, con su huella |
| 1 | Entrevista de requisitos | `requisitos.md` |
| 2 | Diseño de pantallas, si la feature las tiene | `diseno.md` |
| 3 | Partir la feature en tareas | `tareas.md` |
| 4 | Aprobar la feature (botón «Aprobar») | `APROBADO.md` con las huellas de las specs |
| 5 | Implementar | Las tareas corren en paralelo, como un equipo, cuando no dependen una de otra ni comparten carpeta o archivos |
| 6 | Confirmar cada prueba manual (botón «Confirmar») | Tarea marcada `[x]` |
| 7 | Cerrar (botón «Cerrar») | `cerrada.md` |

## Qué imponen los hooks
- **Código:** solo lo escribe un worker, con una tarea activa de una feature aprobada (huellas al día) y con la arquitectura aprobada y cerrada. Si `comandos.env` tiene `CONTEXT7=obligatorio`, también debe leer documentación con Context7 antes de editar.
- **Aprobaciones:** ningún agente escribe `APROBADO.md`, `ARQUITECTURA-APROBADA.md` ni el estado. Aprobar, confirmar, cerrar, reabrir y soltar tarea solo se aceptan con el clic del usuario en el botón.
- **Arquitectura:** editable mientras es borrador. Una vez aprobada, cambia solo con `/cambio arquitectura` (todavía es comando; su versión con botón está pendiente); mientras esté abierta o cambiada, el código se bloquea.
- **Tareas:** nadie marca `[x]` a mano. Agent-IA la marca cuando el worker editó al menos un archivo, el revisor responde `APROBADA` y las pruebas pasan. Las pruebas manuales se confirman con tu botón.
- **Componentes:** la aprobación rechaza una feature cuyas tareas tengan un componente que no existe en la arquitectura con agente de código.
- **Diseño:** una feature con tareas de frontend no se aprueba sin `diseno.md`.
- **Paralelo:** una tarea por carpeta de componente a la vez, para que dos workers no editen el mismo código.
- **El bucle:** mientras se implementa, la sesión no termina con una tarea abierta. La cola sigue sola por todas las tareas listas. Se detiene ante una duda, un bloqueo, o si dos paradas seguidas no avanzan. Una tarea se suelta tras 3 rondas de `CAMBIOS`.
- **Motor:** hooks, settings, agentes, comandos, `comandos.env`, `locale.json` y `.mcp.json` están bloqueados para los agentes.
- **Shell:** los comandos que escriben esos archivos se rechazan, en Bash y en PowerShell. Los de solo lectura pasan.
- **Si un bloqueo no puede correr, la edición se detiene.** Sin Node o con un hook que falla, no se edita nada.

## Permisos
`/actualizar` deja `settings.json` listo al instalar: permisos para escribir specs y estado, para los comandos del motor, y el hook que registra tus clics en los botones. Así no salen avisos de PowerShell durante el trabajo. Los permisos no sustituyen a los hooks: el motor sigue exigiendo tu clic.

## Aprendizaje y mejora continua
El motor guarda en `state/aprendizaje.jsonl` cada resultado relevante: aprobaciones, rondas de `CAMBIOS`, veredictos no válidos, tareas soltadas, rechazos de componentes, colas que no avanzaron y features cerradas. El registro es de solo lectura para los agentes: no cambia specs ni el motor. Las sugerencias de mejora las decides tú, con un botón.

Como Agent-IA es un proyecto que sigue creciendo, cada cambio se prueba con las suites del repositorio antes de publicarse, y se documenta en el [CHANGELOG](CHANGELOG.md).

## Limitaciones conocidas
- El filtro de shell es un freno: un comando ofuscado puede escribir igual. Para un límite real, activa el sandbox de Claude Code con reglas `permissions.deny` sobre las mismas rutas.
- Agent-IA verifica que el worker *leyó* documentación, no que la *usó*. Eso lo revisa el revisor.
- Una tarea cuyo único cambio ocurre con un comando de shell (por ejemplo, un generador) no muestra archivos editados: el worker lo reporta y lo resuelves con el botón «Soltar tarea».
- Las consultas a base de datos son instrucciones al asistente. El límite real debe estar en la base: usuarios con permisos distintos.
- `TEST_CMD` corre con el shell del sistema. Elige un comando que funcione en todos los equipos, como `npm test`.
- El botón de aprobación se valida con el clic registrado por el hook `answer`. Ese hook depende del formato del resultado de la pregunta; si Claude Code lo cambia, el botón dejará de desbloquear y el motor lo dirá.

## Consumo de tokens
- `CLAUDE.md` y el steering se cargan en cada sesión: mantenlos cortos.
- Usa `/clear` entre fases y entre features, o pide que lo haga el asistente cuando termine una fase.

## Actualizar
Pide actualizar el harness desde la carpeta de tu proyecto, nunca desde la de Agent-IA, y elige «Aplicar ahora». Descarga la última versión publicada de Agent-IA en GitHub y copia el motor, los agentes, los comandos y la documentación, y comprueba cada archivo con hash. No toca specs, steering ni el estado de las tareas. Antes de copiar muestra qué cambiaría.
