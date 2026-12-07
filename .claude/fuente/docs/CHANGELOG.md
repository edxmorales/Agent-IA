# Changelog de Agent-IA

## 3.5.0
- Se quitan todos los bloqueos del motor: edición, shell, subagentes, prompts, cola y revisor. Los hooks dejan pasar todo. Solo se conserva el panel, que se refresca al terminar cada turno. Se pierden las protecciones de aprobación y de specs. Sin verificar.
- Los comandos de aprobación (`approve`, `close`, etc.) siguen existiendo, pero ya no protegen nada.

## 3.4.3
- El worker de backend revisa si una tabla ya existe antes de crearla. Si existe, la reutiliza o la cambia con una migración, y lo dice en su reporte. Sin verificar.

## 3.4.2
- El panel (`.claude/state/panel.html`) se regenera solo al terminar cada turno. `/panel` sigue existiendo para forzarlo. Sin verificar.

## 3.4.1
- Se quita el plugin ponytail: los agentes ya no cargan sus skills (`skills:`) y `verify` ya no lo comprueba. El estilo ponytail sigue como regla escrita en CLAUDE.md. Sin verificar.
- Pendiente a mano: quitar de `.claude/settings.json` los bloques `extraKnownMarketplaces` y `enabledPlugins` (ponytail), y los agentes vivos de `.claude/agents/`. El motor los bloquea para los agentes. Desinstalar el plugin desde `/plugin` si ya está instalado.

## 3.4.0
- Cada tarea declara su especialista con `Agente:` en tareas.md (worker-frontend, worker-backend o qa), en vez de heredarlo del componente. Cambian la plantilla, el desarrollador, CLAUDE.md y `/implementar`.
- El motor lee `agente:` de la tarea (cabecera del archivo de la tarea) y lo valida en `taskNeedsAgent`. El dueño de cada tarea es su `agente`, no el del componente. Sin esa cabecera, la tarea no se abre.
- Sin verificar: no hay pruebas ejecutadas de este cambio.

## 3.3.11
- `CLAUDE.md` de los agentes: ningún agente afirma que algo funciona sin comprobarlo con sus herramientas. Si no pudo probarlo, lo dice como «no verificado».

## 3.3.10
- FLUJO explica cómo trabajar en dos features a la vez: la cola de una se pausa sin perder sus tareas, y se retoma con `/implementar`.

## 3.3.9
- FLUJO explica qué corre en paralelo hoy (tareas dentro de una feature, features entre sí, y la arquitectura como único bloqueo global), y qué queda pendiente: que el análisis de una feature avance mientras otra se implementa.

## 3.3.8
- README interno y externo con gráficas: el flujo en colores (diagrama Mermaid) y un ejemplo de cómo se ve el panel con `/panel`.

## 3.3.7
- README interno y externo con la misma lista de comandos que todavía son comando (incluye `/inicio`, `/implementar` y `/panel`).

## 3.3.6
- Documentación del panel ampliada en los dos README: cómo generarlo con `/panel`, cómo abrirlo, y cómo leer cada parte (proyecto, etapas, «Te toca», «Pendiente» y tareas).

## 3.3.5
- README externo reescrito: flujo, botones, agentes, paralelo, panel, instalación, actualización, comandos pendientes y limitaciones. Se copia a la raíz del repositorio como `README.md`.

## 3.3.4
- README interno (`fuente/docs/README.md`) actualizado: el panel con flechas y la lista «Pendiente», y `/actualizar` desde la carpeta del proyecto.
- Nuevo README externo en la raíz del repositorio: qué es, cómo se instala y dónde está la documentación.

## 3.3.3
- El panel muestra flechas entre las etapas del ciclo de vida, y debajo de cada feature una lista «Pendiente» con lo que falta: la etapa que toca, y cada tarea abierta (en curso, lista o esperando a otra).

## 3.3.2
- `/actualizar` solo actualiza el proyecto desde el que se ejecuta. Si se lanza dentro de la carpeta de Agent-IA (la fuente), se detiene y avisa.

## 3.3.1
- `/panel` ya no lo bloquea el filtro de shell: es de solo lectura y solo escribe `.claude/state/panel.html`. Sus permisos van en `settings.json` al actualizar.
- `/actualizar` descarga la versión publicada en GitHub (rama `main`) también cuando se ejecuta desde la carpeta de Agent-IA. El script vivo del repositorio ya no apunta a una carpeta local.

## 3.3.0
**Botones, equipo y documentación genérica**
- `/actualizar` ya no depende de una carpeta local: descarga la versión publicada en GitHub (rama `main`) y copia solo lo que cambió, con hash. Funciona igual en cualquier proyecto o equipo. Requiere que el repositorio sea público.
- Las plantillas de specs (`specs/_plantillas/`) y el ejemplo `steering/comandos.env.example` ya están en la fuente. `/actualizar` los copia solo si faltan, nunca sobrescribe lo que tengas. `comandos.env.example` deja `TEST_CMD` comentado: un proyecto sin npm no ejecuta `npm test` por error.
- Principio: Agent-IA es genérico. Sirve a cualquier proyecto o cliente, y su documentación no nombra proyectos concretos. Cada mejora se pasa por las suites antes de publicarse y deja una línea aquí.
- Documentación en botones: README, FLUJO, MANUAL-DEV e INSTALACION ya no piden escribir comandos para lo que tiene botón. Lo que sigue siendo comando aparece listado en el README.
- Sin comandos para el usuario: aprobar, confirmar, cerrar, reabrir y soltar tarea se hacen con botones en el chat (AskUserQuestion). Un clic en «Aprobar», «Confirmar», «Cerrar», «Reabrir» o «Soltar tarea» deja la misma marca que el comando escrito, y el motor la exige en shell. El hook `answer` (PostToolUse de AskUserQuestion) la registra. `permisos.js` añade esos permisos y el hook a `settings.json` al instalar, sin avisos.
- Los mensajes que ve el usuario dicen «pulsa «Aprobar»», «Cerrar» o «Soltar tarea» en vez de escribir comandos, cuando el botón existe.
- Paralelo por defecto, como un equipo: se quita el tope de dos tareas a la vez. Corren a la vez todas las tareas listas que no dependen una de otra, no comparten carpeta de componente ni archivos. Solo esperan las que dependen de otra.
- `diseno.md` depende de las pantallas: si la feature tiene tareas de frontend, `/aprobar` no la aprueba sin `diseno.md`. Si no tiene tareas de frontend, el diseño es opcional. Si existe, su huella entra en `APROBADO.md`.
- Con `/implementar` activo, la cola sigue sola por todas las tareas listas, sin confirmar una a una. Se detiene ante un bloqueo o si dos paradas seguidas no avanzan ninguna tarea (así no repite el bucle de la versión que forzaba sin límite).
- Nuevo `/panel`: genera `.claude/state/panel.html`, de solo lectura, con cada feature, su paso actual y lo que sigue.

## 3.2.0
**Aprendizaje y automatización**
- El motor guarda en `state/aprendizaje.jsonl` cada resultado relevante: aprobaciones, rondas de CAMBIOS, veredictos no válidos, tareas soltadas, rechazos de componentes y features cerradas.
- `/mejoras` (solo lectura) resume ese registro y sugiere ajustes. Los rechazos de componentes se cuentan solo de los últimos 7 días.
- `/actualizar` añade a `settings.json` los permisos para escribir en `specs/` y `state/`, y para los comandos de solo lectura del motor (`status`, `verify`, `lecciones`). No incluye `/aprobar`, `/cambio`, `/confirmar`, `/cerrar` ni `/reabrir`.
- `/aprobar` ya no confunde la línea de estado «Aprobado por el usuario» de las plantillas con una tarea. Solo cuentan las líneas con id (`T1:`, `T2:`…).
- README del harness reescrito: incluye los comandos del usuario, `/progreso`, `/mejoras`, `/actualizar` y la sección de aprendizaje.

## 3.1.0
**Cierre y seguimiento**
- `/cerrar <feature>` (solo el usuario) cierra una feature cuando todas sus tareas están `[x]`, las pruebas automáticas pasan y confirmas las manuales y el despliegue. Escribe `cerrada.md`.
- `/progreso` y `status` muestran «Cierre: CERRADA» o «abierta», y el estado de cada requisito R#: pendiente, en curso, hecho, entregado.
- Cada tarea abierta muestra por qué no avanza y el comando siguiente. Aviso de «posible atasco» tras 15 minutos sin actividad.
- Los textos de cierre y de bloqueo están en `locale.json`.

**Calidad**
- El revisor comprueba tamaño de funciones y archivos, anidación, errores, secretos y, si la tarea toca autenticación, entradas, consultas, rutas, APIs o pagos.
- El worker arregla en la función compartida y avisa si la tarea toca seguridad.
- `/spec-requisitos` pasa una lista de calidad a cada R# y pregunta primero la definición de hecho y los datos. Nueva ficha en `docs/ficha-requisitos.md`.
- `/spec-tareas` exige `Archivos:` en cada tarea.

**Trabajo**
- `/implementar` usa una cola: hasta dos tareas a la vez, y al terminar una entra la siguiente sin esperar al grupo. Un bloqueo para solo esa tarea; el resto sigue.
- Límite de dos rondas de CAMBIOS antes de pedir ayuda, y triage antes de cada `/implementar`.

## Sin publicar
**Genérico por defecto**
- Context7 es opcional. Para exigir la lectura de documentación antes de escribir código, pon `CONTEXT7=obligatorio` en `comandos.env`. Antes, era obligatorio salvo `CONTEXT7=opcional`.
- Ponytail es una recomendación: `verify` avisa si falta el plugin, pero no marca error.
- El motor no abre una tarea si otra tarea abierta declara el mismo archivo o una carpeta que lo contiene en `Archivos:`. Las tareas de features antiguas, sin ese campo, no se comprueban.
- `/implementar` ejecuta hasta dos tareas a la vez dentro de una feature, solo si no dependen una de otra, no comparten carpeta de componente y no comparten archivos. Cada tarea lista sus `Archivos:` en `tareas.md`.
- `/inicio` dice el siguiente paso con el comando exacto. Lo lee del mismo estado que `/estado`.
- `/analizar` y `/inicio` buscan el comando de pruebas en `package.json`, `pyproject.toml`, `go.mod`, `Cargo.toml`, `pom.xml`, `build.gradle`, `*.csproj` o `Makefile`.

## 3.0.0
Trabajo en paralelo entre agentes especializados, sin que choquen entre sí.

**Agentes**
- `worker-frontend`, `worker-backend` y `qa` escriben código o pruebas, cada uno solo en la carpeta de su componente.
- `analista` escribe las dudas de los requisitos en `preguntas.md`. No decide.
- `disenador` escribe `diseno.md`. No escribe código.
- `explorador` solo lee. `/analizar` lanza tres exploradores en paralelo (stack, componentes y datos) y une sus reportes.
- El agente `worker` original queda para las features antiguas.

**Flujo**
- Las tareas de `tareas.md` llevan `Componente` y `Depende de`. El agente dueño sale de la arquitectura. Una tarea no abre hasta que sus dependencias están `[x]`.
- Las tareas sin dependencias pendientes y con carpetas de componente distintas corren en paralelo, dentro de una feature o entre features. Cada tarea abierta tiene su carril en `.claude/state/<feature>/<tN>/`.
- `/validar <feature>` corre las pruebas una vez al final. Con `PRUEBAS=fin` en `comandos.env`, las tareas no esperan a las pruebas.
- Una escritura se asigna a la feature cuya carpeta de componente la contiene. Si una carpeta cae en dos features activas, se bloquea.

**Motor**
- Un archivo solo lo escribe el agente dueño de su componente.
- Una tarea no abre si sus dependencias no están `[x]`.
- `reset-tarea` acepta el nombre de la feature cuando hay varias abiertas.

**Quitado**
- El comando de actualización desde Azure: no hay repositorio de origen por ahora. Los cambios al motor se aplican a mano.

**Actualizar desde 2.0.0:** copia `.claude/` completa, corre `verify` y revisa `TEST_CMD`. Las features aprobadas siguen aprobadas. Si había una tarea abierta, el estado viejo (`.claude\state\task`) ya no se lee: bórralo a mano y vuelve a ejecutar `/implementar <feature>`.

## 2.0.0
Agent-IA y Forge son ahora un solo flujo en dos idiomas, con un solo motor. Un proyecto recibe solo su idioma.

**Instalación**
- `node install.js <proyecto>` pregunta el idioma, instala o actualiza. Reemplaza a `agent-ia.js nuevo`, `migrar`, `estado`, `actualizar` y `actualizar-zip`. Se ejecuta desde la fuente del motor.
- Los comandos y archivos siguen llamándose igual en español (`/aprobar`, `requisitos.md`), así que **las features aprobadas en 1.6 y 1.7 siguen aprobadas**.

**Flujo**
- **El revisor revisa todas las tareas.** Desaparece `[critica]`: si una tarea vieja lo tiene, es solo texto.
- **`/implementar` hace todas las tareas abiertas** en una sola ejecución, en lugar de una por sesión.
- **Hasta 3 rondas con el revisor** (antes 2) y 5 bloqueos seguidos al terminar (antes 3).
- **La sesión principal es un orquestador bloqueado:** no edita código y no tiene shell. Un agente `helper` ejecuta los comandos de shell de `/db-consulta`, `/db-ajuste` y `/resumen`.
- `/estado` y `/resumen` muestran los resultados reales de los hashes, calculados por el motor.
- `/agent-ia-actualizar <fuente>` compara, y tú aplicas la actualización.

**Motor**
- `hooks/engine.js` reemplaza a `agent-ia-hooks.js`. Los nombres y mensajes salen de `.claude/locale.json`.
- El estado de la tarea pasa de `.claude/specs/.tarea-*` a `.claude/state/`. Una tarea abierta al actualizar hay que reiniciarla con `/implementar`.
- `CONTEXT7=optional` también sirve, además de `CONTEXT7=opcional`.

**Actualizar:** desde la fuente del motor, `node install.js <proyecto>`. Hace un respaldo primero.

## 1.7.0
Agent-IA funciona igual en Windows, macOS y Linux, con Node como único requisito.

**Cualquier sistema operativo**
- Hooks y scripts pasan de Bash y jq a Node: `hooks/agent-ia-hooks.js`, `scripts/agent-ia.js` y `scripts/probar-hooks.js` reemplazan a los `.sh`. Ya no hacen falta Git Bash, jq ni `jq.exe`.
- Los hooks se ejecutan sin shell y bloquean la edición si no arrancan (`onFailure: "block"`, Claude Code 2.1.295 o superior). Antes, en Windows sin Git Bash, no llegaban a correr.
- Context7 usa su servidor HTTP: ya no depende de `npx`, que falla en Windows sin un envoltorio.
- El filtro de shell también cubre PowerShell y Monitor, y revisor-tarea tampoco tiene esas herramientas. Antes, en Windows, PowerShell se saltaba el filtro.
- `/agent-ia-actualizar` funciona en macOS: el script anterior necesitaba Bash 4 y `sha256sum`.
- Las rutas se comparan sin distinguir mayúsculas, porque los discos de Windows y macOS tampoco lo hacen.

**Context7 y ponytail, otra vez activos por defecto**
- `.mcp.json` vuelve a subirse a git y `settings.json` vuelve a activar ponytail. worker-tarea y revisor-tarea vuelven a precargar sus skills.
- Context7 es obligatorio salvo `CONTEXT7=opcional` en `comandos.env`. Un error de escritura lo deja obligatorio, no apagado.

**Errores corregidos**
- Una tarea podía cerrarse sin que el worker editara nada. Ahora Agent-IA exige al menos un archivo editado, también para APROBADA.
- En modo auto, los subagentes reportan con `SubagentHandback`, así que Agent-IA no veía el veredicto del revisor y la tarea nunca se cerraba. Ahora lo lee de ahí.
- Los subagentes en segundo plano gastaban los bloqueos de Stop mientras trabajaban, y sus reportes apagaban ese bloqueo. Ya no.
- Si Context7 no respondía, el worker quedaba bloqueado sin límite. Ahora se suelta tras 3 intentos y Agent-IA explica qué revisar. El revisor tiene el mismo límite.
- `nuevo` ya no copia el `.git` del motor, que dejaba el proyecto apuntando al repositorio de Agent-IA.
- El verificador ya no marca como error que el hook no sea ejecutable: se ejecuta con `node`.
- El filtro de shell ya no bloquea `node --version; cat .claude/...`.

**Actualizar:** desde 1.6 o anterior, una sola vez, `node <fuente>/.claude/scripts/agent-ia.js migrar <fuente>`. Las features aprobadas en 1.6 siguen aprobadas.

## 1.6.0
- Ajustes locales: Context7 y ponytail son opcionales (no se activan solos); la documentación obligatoria se pide con CONTEXT7=obligatorio en steering/comandos.env.
- migrar-proyecto.sh ya no borra el ejemplo de MCP ni activa Context7 en el proyecto.
- El reintento de una tarea vacía su registro: los contadores empiezan en cero.
- Incluye actualizar-desde-zip.sh (de 1.5.1).

Los hooks pasan de recordar las reglas a imponerlas. Un solo script, `hooks/agent-ia-hooks.sh`, reemplaza a guard-specs.sh y loop-tarea.sh.

**Ponytail y Context7, opcionales**
- worker-tarea sigue el estilo ponytail en sus instrucciones (sin plugin). revisor-tarea revisa con esas mismas reglas y trata la sobreingeniería como defecto.
- Antes de editar código, el worker determina el stack y las versiones del repo, lista las librerías y funciones que necesita la tarea y lee su documentación con Context7. El hook bloquea el código hasta que haya al menos una lectura de docs en la tarea.
- `.mcp.json` ya no viene en el paquete; Context7 está en `.claude/mcp.json.example`. Datadog pasa a `claude mcp add --scope local` (/mcp-activar), así que ya no comparte archivo.
- `settings.json` no activa ponytail ni Context7 por defecto.

**Aprobaciones que solo da el usuario**
- /aprobar, /cambio y /reset-tarea los ejecuta solo el usuario (`disable-model-invocation`). Un script escribe APROBADO.md, ARQUITECTURA-APROBADA.md y el desbloqueo; ningún agente puede crearlos.
- APROBADO.md guarda el hash de requisitos, diseño y tareas. Si cambian después de aprobar, el código de esa feature se bloquea hasta /aprobar otra vez. Las casillas no cuentan.
- El desbloqueo de la arquitectura vence a las 24 h y bloquea el código mientras está abierto.

**Bucle de /implementar**
- Solo worker-tarea escribe código, y solo con una tarea activa de una feature aprobada.
- .tarea-activa se valida al escribirse: la línea debe existir tal cual en tareas.md. Reiniciar una tarea limpia sus rondas y lecturas anteriores.
- Agent-IA marca las tareas, no el modelo. Sin [critica], las marca al terminar el worker con las pruebas en verde. Con [critica], al recibir APROBADA del revisor y con las pruebas en verde.
- El revisor lee él mismo la tarea, sus criterios y la lista real de archivos tocados (`.tarea-archivos`, escrita por el hook).
- El bloqueo de Stop solo aplica mientras /implementar es el último mensaje del usuario, se suelta tras 3 bloqueos seguidos y avisa en pantalla.

**Errores corregidos**
- Sin jq, el hook dejaba pasar ediciones (incluida la arquitectura) o bloqueaba hasta las specs. Ahora bloquea todo con un mensaje claro.
- Los hooks usaban rutas relativas: si cambiaba el directorio de trabajo, dejaban de ejecutarse. Ahora usan `$CLAUDE_PROJECT_DIR`.
- Los finales de línea de Windows (CRLF) rompían los hashes y el marcado de tareas. Ahora se ignoran, y `.gitattributes` fija LF en .sh, .md, .json y .env.
- /analizar no podía escribir el borrador de la arquitectura porque estaba bloqueada desde el inicio. Ahora solo se bloquea tras aprobarla.
- Los comandos de shell que escriben aprobaciones, estado de tareas o archivos del motor se rechazan. Es un freno, no un sandbox.
- Rutas con `..`, por enlace simbólico o con barras de Windows ya no esquivan los bloqueos.

**Al migrar desde 1.5**
- Hazlo con `migrar-proyecto.sh` de la versión nueva, no con /agent-ia-actualizar: el agent-ia.sh de 1.5 no conoce `.mcp.json`.
- Las features aprobadas en 1.5 no tienen hashes: vuelve a ejecutar /aprobar <feature> en las que sigan en curso.
- Comandos y agentes ahora están bloqueados para el modelo. Se cambian a mano o con /agent-ia-actualizar.

## 1.5.0
- Costo fijo más bajo: CLAUDE.md pasa de unas 40 líneas a unas 20. El detalle de fases y comandos está en docs/REFERENCIA.md y se consulta solo cuando hace falta.
- /implementar: máximo 2 rondas con el revisor. El revisor solo se usa en tareas marcadas [critica]; las demás pasan con pruebas en verde.
- El revisor recibe solo los criterios, los archivos tocados y las pruebas de la tarea, no el diseño completo.
- El hook loop-tarea acepta revision "no-requerida" para tareas sin [critica].

## 1.4.0
- Cada tarea de /implementar pasa por un orquestador (la sesión principal), un worker-tarea que la implementa y un revisor-tarea que la aprueba o la devuelve con feedback, hasta 3 rondas.
- Hook loop-tarea (Stop): impide terminar mientras la tarea no esté marcada, aprobada por el revisor o con las pruebas en verde (TEST_CMD en .claude/steering/comandos.env). Tras 3 bloqueos deja salir y avisa.
- Plantilla steering/comandos.env.example.

## 1.3.0
- Agent-IA se administra como paquete: .claude/scripts/agent-ia.sh (manifiesto, estado, actualizar).
- Comando /agent-ia-actualizar: compara con la versión nueva, muestra los cambios y pide tu aprobación.
- Las actualizaciones no pisan cambios locales: los conflictos quedan en .claude/docs/conflictos/.
- Instalación y migración crean la línea base (.claude/manifest.txt).
- migrar-proyecto.sh no borra scripts/ ni README.md del proyecto.
- Manual para desarrolladores en .claude/docs/MANUAL-DEV.md.

## 1.2.0
- Motor dentro de .claude/; arquitectura bloqueada con hash; /analizar, /incident, /resumen, /db-consulta y /db-ajuste.

## 1.1
- jq incluido para Windows, rutas de Windows en el hook, verificador ajustado.
