# Instalación de Agent-IA

Esta guía cubre la instalación y la primera configuración de un proyecto. Para el uso diario, lee `MANUAL-DEV.md`.

## 1. Lo que necesitas
- **Windows, macOS o Linux.**
- **Node.js 18 o superior.** Es lo único que Agent-IA necesita instalar: no hace falta Git Bash ni `jq`.
- **Claude Code 2.1.295 o superior.** Las versiones anteriores dejan pasar ediciones si un hook falla.
- Acceso a `mcp.context7.com` solo si usarás `CONTEXT7=obligatorio`. Context7 no pide cuenta.

Los comandos de esta guía funcionan igual en PowerShell, CMD, Git Bash, macOS y Linux.

## 2. Instalar
Por ahora no hay un instalador ni un repositorio de origen. La carpeta `.claude/` se copia tal cual al proyecto, y después se revisa `TEST_CMD` y el `matcher` de `SubagentStop` en `.claude/settings.json`.

Al final ejecuta la verificación, que debe terminar con "Agent-IA está lista."

## 3. Primera vez en el proyecto
1. **Define el comando de pruebas.** Copia `.claude/steering/comandos.env.example` a `.claude/steering/comandos.env` y edita `TEST_CMD` a mano: Claude no puede modificar ese archivo. Sin él, no hay compuerta de pruebas.
2. **Abre Claude Code en la carpeta del proyecto.** Acepta la confianza en el espacio de trabajo, el servidor `context7` y el plugin ponytail.
3. **Ejecuta `/analizar`.** Lee el código con tres exploradores en paralelo y escribe un borrador de arquitectura.
4. **Revisa el steering y la arquitectura.** Corrige lo que esté mal y ejecuta `/aprobar arquitectura`. Solo tú puedes ejecutarlo: ejecutarlo es la aprobación.
5. **Crea la primera feature** con `/spec-requisitos <feature>`, después `/clear`, `/spec-diseno <feature>`, `/clear`, `/spec-tareas <feature>`, y apruébala con `/aprobar <feature>`.
6. **Constrúyela** con `/implementar <feature>`.

El resto del equipo solo necesita Node y Claude Code, más el paso 2 después de clonar. Sube a git `.claude/`, `.mcp.json`, `.gitignore` y `.gitattributes`; `.claude/state/` queda fuera.

## 4. Comprobación rápida
- Ejecuta `node .claude/hooks/engine.js verify`. Debe terminar con "Agent-IA está lista."
- Pide a Claude que escriba un archivo de código fuera de `/implementar`. Debe bloquearse con "solo los agentes de código escriben código".
- Ejecuta `/estado`. Debe mostrar la feature y su fase.

## 5. Problemas frecuentes
| Mensaje | Qué hacer |
|---|---|
| `failed; blocking because onFailure is "block"` y `Executable not found: "node"` | Instala Node 18 o superior, o agrégalo al PATH, y abre Claude Code otra vez. |
| `Agent-IA: la feature … no está aprobada` | Termina el flujo de la feature. |
| `Agent-IA: la arquitectura no está aprobada, cambió o está abierta` | Ejecuta `/analizar` si no lo hiciste y luego `/aprobar arquitectura`. Si alguien la editó, usa `/cambio arquitectura`. |
| `Agent-IA: primero investiga… con Context7` | El worker no ha leído documentación. Revisa con `/mcp` que Context7 esté conectado. |
| Los comandos `/` no aparecen | Abre Claude Code dentro de la carpeta del proyecto. |
| `verify` muestra `ERROR` | Lee la línea de abajo. Las líneas `aviso` no impiden trabajar. |

## 6. Cambios al motor
Ejecuta `/actualizar` en el proyecto. Copia el motor, los agentes, los comandos y la documentación desde la fuente de Agent-IA, comprueba cada archivo con hash y corre `verify`. Antes de copiar muestra qué cambiaría. No toca specs, steering ni el estado de las tareas.

## 7. Si algo no cuadra
Reporta al líder técnico con la salida completa de `node .claude/hooks/engine.js verify`, el contenido de `.claude/VERSION` y el paso de esta guía donde te quedaste.
