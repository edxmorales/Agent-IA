# Agent-IA

Agent-IA es un equipo de agentes para Claude Code. Lleva cada funcionalidad de tu proyecto por un flujo claro: primero requisitos, después diseño (si hay pantallas), luego tareas, aprobación, implementación y cierre. Ningún agente escribe código sin una tarea aprobada, y ninguna tarea se marca como hecha sin revisión y pruebas.

Sirve para cualquier proyecto o código fuente. No contiene datos de ningún cliente.

## El flujo

```mermaid
flowchart LR
  R[Requisitos] --> D[Diseño*] --> T[Tareas] --> A[Aprobación] --> I[Implementar] --> C[Cerrar]
  classDef hecho fill:#2a7a3b,color:#fff,stroke:#2a7a3b
  classDef aqui fill:#2f6bd6,color:#fff,stroke:#2f6bd6
  classDef pendiente fill:#e5e7eb,color:#333,stroke:#999
  class R,D,T hecho
  class A aqui
  class I,C pendiente
```

\* El diseño solo aplica si la feature tiene pantallas. Verde = hecho, azul = la etapa que toca ahora, gris = pendiente.

Implementar incluye confirmar las pruebas manuales de cada tarea, con el botón **Confirmar**. Cerrar exige que todas las tareas estén confirmadas y que el despliegue esté verificado o marcado como «no aplica».

## Qué haces tú: los botones
No escribes comandos para el día a día. Claude te pregunta en el chat con botones:

| Botón | Qué hace | Cuándo |
|---|---|---|
| **Aprobar** | Aprueba la arquitectura o una feature. Es tu firma. | Al terminar requisitos, diseño y tareas |
| **Confirmar** | Marca una tarea como hecha cuando sus pruebas manuales pasaron. | Después de probarla a mano |
| **Cerrar** | Cierra la feature cuando todas sus tareas y pruebas están confirmadas. | Al final |
| **Reabrir** | Vuelve a abrir una tarea que se marcó por error. | Si una tarea no tenía trabajo real |
| **Soltar tarea** | Suelta una tarea atascada para retomarla desde el principio. | Tras varias rondas de revisión sin aprobar |

Un clic en un botón es tu decisión, y el motor la exige: sin el clic, no se aprueba, cierra ni marca nada.

## Qué hacen los agentes
| Agente | Qué hace | Puede escribir código |
|---|---|---|
| **Desarrollador** | Te pregunta con botones, reparte las tareas en paralelo y dirige el trabajo. | No |
| **Analista** | Revisa los requisitos y escribe las dudas. No decide por ti. | No |
| **Diseñador** | Escribe el diseño de pantallas, si la feature las tiene. | No |
| **Workers** (frontend y backend) | Implementan una tarea dentro de la carpeta de su componente. | Sí, solo su carpeta |
| **QA** | Escribe las pruebas de cada criterio. | Solo pruebas |
| **Revisor** | Dice `APROBADA` o `CAMBIOS` para cada tarea. | No |

## Cómo se trabaja en paralelo
Las tareas que no dependen de otra y no tocan la misma carpeta ni los mismos archivos corren a la vez, como un equipo. Si una tarea depende de otra, espera. Una carpeta de componente solo la usa una tarea a la vez, para que dos workers no editen el mismo código.

La cola sigue sola hasta el final de la feature. Solo se detiene si hay una duda para ti, un bloqueo, o si dos intentos seguidos no avanzan.

## Lo que el motor exige (y no puedes saltarte)
- **Solo los workers escriben código**, cada uno en su componente y con una tarea activa.
- **Una tarea se marca hecha solo si** el worker editó archivos, el revisor aprueba y las pruebas automáticas pasan.
- **Las pruebas manuales** se confirman tú, con el botón Confirmar.
- **Una feature cambiada después de aprobarla** bloquea su código hasta que la vuelvas a aprobar.
- **Una feature con pantallas** no se aprueba sin su diseño.
- **La arquitectura aprobada** solo cambia con un cambio explícito, y mientras esté abierta el código se bloquea.

## El panel
El panel muestra en qué etapa está el proyecto y qué falta para avanzar. Es de solo lectura: lo mira, no lo cambia.

Así se ve (ejemplo con dos features):

```
Agent-IA · panel

Proyecto:  [Configuración ✔] → [Arquitectura ✔]

login
  [Requisitos ✔] → [Diseño ✔] → [Tareas ✔] → [Aprobación ◉] → [Implementar ○] → [Cerrar ○]
  Te toca: Pulsa «Aprobar»
  Pendiente:
    - Falta aprobar, o cambió algo desde la última aprobación
  Tareas: T1 hecha · T2 abierta · T3 espera a T2

pagos
  [Requisitos ✔] → [Diseño –] → [Tareas ◉] → [Aprobación ○] → [Implementar ○] → [Cerrar ○]
  Te toca: Pide partir la feature en tareas
  Pendiente:
    - Falta tareas.md

✔ hecha   ◉ la que toca   ○ pendiente   – no aplica
```

**Cómo verlo**
1. En Claude Code, escribe `/panel`. Genera el archivo `.claude/state/panel.html`.
2. Abre ese archivo con doble clic, o arrástralo a tu navegador.
3. Cada vez que avances, vuelve a escribir `/panel` para actualizarlo.

**Cómo leerlo**
- **Arriba, el proyecto:** Configuración (¿está definido el comando de pruebas?) → Arquitectura (¿está aprobada?).
- **Una tarjeta por feature:** sus etapas con flechas entre ellas:
  - Verde = hecha.
  - Azul = la etapa que toca ahora.
  - Gris = pendiente.
  - Punteada = no aplica (por ejemplo, el diseño cuando la feature no tiene pantallas).
- **Te toca:** la acción concreta que sigue, por ejemplo «Pulsa «Aprobar»».
- **Pendiente:** la lista de lo que falta, con su motivo. Por ejemplo: «Falta diseno.md: la feature tiene pantallas», o «T3: espera a T2», o «T2: en curso».
- **Tareas:** cada tarea con su estado: hecha, en curso o abierta.

## Cómo instalar en un proyecto
Hoy no hay instalador. Son cuatro pasos:
1. Copia la carpeta `.claude/` de este repositorio a tu proyecto, sin la subcarpeta `tests/`.
2. Copia `.claude/settings.json` de este repositorio a `.claude/settings.json` de tu proyecto. Ahí están los hooks que hacen cumplir el flujo.
3. Abre Claude Code en la carpeta del proyecto y pide `/inicio`. Te dirá el siguiente paso.
4. Define el comando de pruebas del proyecto en `.claude/steering/comandos.env` (copia `comandos.env.example`).

## Cómo actualizar
Pide `/actualizar` **desde la carpeta de tu proyecto**. Hace esto:
1. Descarga la versión publicada de Agent-IA desde GitHub (rama `main`).
2. Te muestra qué cambiaría, sin tocar nada.
3. Si aceptas, copia solo los archivos que cambiaron, y comprueba cada uno con su huella.
4. No toca tus specs, tu steering ni el estado de tus tareas.

## Comandos que todavía existen
Algunos pasos aún son comandos porque no tienen botón. Son estos:
`/inicio`, `/analizar`, `/cambio`, `/implementar`, `/validar`, `/revisar`, `/progreso`, `/estado`, `/resumen`, `/mejoras`, `/avanzar`, `/incident`, `/db-consulta`, `/db-ajuste`, `/mcp-activar`, `/mcp-desactivar`, `/panel` (genera el panel de estado, ver arriba) y `/actualizar`.

## Limitaciones conocidas
- El filtro de shell es un freno, no un sandbox: un comando ofuscado podría escribir igual. Para un límite real, activa el sandbox de Claude Code.
- Agent-IA verifica que el worker leyó la documentación, pero no que la usó. Eso lo revisa el revisor.
- Los botones de aprobación dependen de cómo Claude Code devuelve la respuesta de cada pregunta. Si cambia, el botón dejará de desbloquear y el motor lo dirá.
- Las pruebas manuales dependen de ti: Agent-IA no puede hacerlas.

## Documentación completa
- [Uso diario y reglas](.claude/fuente/docs/README.md)
- [Flujo paso a paso](.claude/fuente/docs/FLUJO.md)
- [Manual para equipos](.claude/fuente/docs/MANUAL-DEV.md)
- [Instalación](.claude/fuente/docs/INSTALACION-AGENT-IA.md)
- [Cambios por versión](.claude/fuente/docs/CHANGELOG.md)

## Principios
- Agent-IA es genérico: sirve a cualquier proyecto o cliente, y no se documenta con nombres de proyectos concretos.
- Lo que no está en los requisitos no se construye sin preguntar.
- Cada cambio sube la versión y deja una línea en el changelog.
