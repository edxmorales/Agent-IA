# Agent-IA

Todo lo que necesita el harness vive en .claude/. Las rutas de specs/ y steering/ son relativas a .claude/.

@steering/producto.md
@steering/tecnologia.md
@steering/estructura.md

## Idioma
Documentos, specs y respuestas en español. Los nombres de archivos y comandos van tal cual.

## Reglas
(hook) = la aplica Agent-IA; no depende de que te acuerdes.
- Fases: arquitectura → requisitos → diseño → tareas → /aprobar → /implementar. Detalle en docs/FLUJO.md.
- (hook) Solo el usuario aprueba: /aprobar, /cambio y /reset-tarea. Nadie crea ni edita APROBADO.md, ARQUITECTURA-APROBADA.md ni .claude/state/ (salvo .claude/state/<feature>/<tN>/task al abrir una tarea).
- (hook) La arquitectura aprobada solo cambia con /cambio arquitectura; mientras esté abierta, el código queda bloqueado.
- (hook) Cambiar specs de una feature aprobada bloquea su código hasta /aprobar. Para cambiarla: /cambio <feature>.
- (hook) Solo escriben código los workers (worker-frontend, worker-backend, qa para pruebas), dentro de la carpeta de su componente. Si steering/comandos.env tiene CONTEXT7=obligatorio, deben leer la documentación con Context7 antes de editar; por defecto es opcional.
- Paralelo: tareas sin dependencia pendiente y con carpetas de componente distintas corren a la vez, dentro de una feature o entre features. Cada tarea abierta tiene su carril: state/<feature>/<tN>/. Cada tarea declara su especialista en tareas.md (`Agente:`: worker-frontend, worker-backend o qa); no se hereda del componente. El agente principal, `desarrollador`, decide el reparto; las decisiones van a specs/_decisiones.md.
- Análisis y diseño: el analista escribe preguntas.md; el disenador escribe diseno.md, obligatorio si la feature tiene pantallas (tareas de frontend) y no necesario si no las tiene. Ninguno decide: lo decide el usuario.
- (hook) Una tarea se marca [x] cuando el worker editó algo y el revisor aprueba. Las pruebas también deben pasar, salvo PRUEBAS=fin en steering/comandos.env; en ese caso corren una vez al final con /validar.
- Estilo ponytail: el cambio más pequeño que cumple el criterio. Reutiliza antes de escribir, stdlib antes que dependencias, sin abstracciones especulativas.
- Requisitos en criterios EARS: "CUANDO <condición> ENTONCES el sistema DEBERÁ <respuesta>".
- Decisiones importantes: specs/_decisiones.md.
- Lee solo los documentos de la fase actual. No leas otras features.
- Si el steering está vacío, pregunta antes de crear requisitos.
- Nunca escribas credenciales en archivos del proyecto.
- Ningún agente afirma que algo funciona sin comprobarlo con sus herramientas. Si no pudo probarlo, lo dice con esas palabras: «no verificado».
