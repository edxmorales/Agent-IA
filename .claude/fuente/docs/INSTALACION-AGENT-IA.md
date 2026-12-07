# Instalación de Agent-IA

Esta guía cubre la instalación y la primera configuración de un proyecto. Para el uso diario, lee `MANUAL-DEV.md`.

## 1. Lo que necesitas
- **Windows, macOS o Linux.**
- **Node.js 18 o superior.** Es lo único que Agent-IA necesita instalar: no hace falta Git Bash ni `jq`.
- **Claude Code 2.1.295 o superior.** Las versiones anteriores dejan pasar ediciones si un hook falla.
- Acceso a `mcp.context7.com` solo si usarás `CONTEXT7=obligatorio`. Context7 no pide cuenta.

Los comandos de esta guía funcionan igual en PowerShell, CMD, Git Bash, macOS y Linux.

## 2. Instalar
Agent-IA sirve para cualquier proyecto o código fuente. La carpeta `.claude/` se copia al proyecto, y `/actualizar` deja `settings.json` listo: permisos del motor y el hook de los botones.

Al final ejecuta la verificación, que debe terminar con "Agent-IA está lista."

## 3. Primera vez en el proyecto
1. **Define el comando de pruebas.** Claude te propone el de tu proyecto (por ejemplo `npm test`) y lo guardas en `.claude/steering/comandos.env` con tu confirmación. Sin él, no hay compuerta de pruebas.
2. **Abre Claude Code en la carpeta del proyecto.** Acepta la confianza en el espacio de trabajo, el servidor `context7` y el plugin ponytail.
3. **Pide el análisis del proyecto.** Claude lee el código con tres exploradores en paralelo y escribe un borrador de arquitectura.
4. **Revisa el steering y la arquitectura.** Corrige lo que esté mal y pulsa «Aprobar». Solo tú puedes pulsarlo: es la aprobación.
5. **Crea la primera feature.** Claude te entrevista, escribe los requisitos y las tareas. Si hay pantallas, también el diseño. Pulsa «Aprobar» la feature.
6. **Constrúyela.** Pide implementar la feature (hoy `/implementar <feature>`; su botón está pendiente).

El resto del equipo solo necesita Node y Claude Code, más el paso 2 después de clonar. Sube a git `.claude/`, `.mcp.json`, `.gitignore` y `.gitattributes`; `.claude/state/` queda fuera.

## 4. Comprobación rápida
- Ejecuta `node .claude/hooks/engine.js verify`. Debe terminar con "Agent-IA está lista."
- Pide a Claude que escriba un archivo de código fuera de `/implementar`. Debe bloquearse con "solo los agentes de código escriben código".
- Abre `.claude/state/panel.html` (lo genera Claude al pedir el panel). Debe mostrar la feature y su fase.

## 5. Problemas frecuentes
| Mensaje | Qué hacer |
|---|---|
| `failed; blocking because onFailure is "block"` y `Executable not found: "node"` | Instala Node 18 o superior, o agrégalo al PATH, y abre Claude Code otra vez. |
| `Agent-IA: la feature … no está aprobada` | Termina el flujo de la feature. |
| `Agent-IA: la arquitectura no está aprobada, cambió o está abierta` | Pide el análisis si no lo hiciste y luego pulsa «Aprobar». Si alguien la editó, usa `/cambio arquitectura` (pendiente de botón). |
| `Agent-IA: primero investiga… con Context7` | El worker no ha leído documentación. Revisa con `/mcp` que Context7 esté conectado. |
| Los comandos `/` no aparecen | Abre Claude Code dentro de la carpeta del proyecto. |
| `verify` muestra `ERROR` | Lee la línea de abajo. Las líneas `aviso` no impiden trabajar. |

## 6. Cambios al motor
Ejecuta `/actualizar` en el proyecto. Copia el motor, los agentes, los comandos y la documentación desde la fuente de Agent-IA, comprueba cada archivo con hash y corre `verify`. Antes de copiar muestra qué cambiaría. No toca specs, steering ni el estado de las tareas.

## 7. Si algo no cuadra
Reporta al líder técnico con la salida completa de `node .claude/hooks/engine.js verify`, el contenido de `.claude/VERSION` y el paso de esta guía donde te quedaste.
