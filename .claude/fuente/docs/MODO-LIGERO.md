# Modo ligero (propuesta)

Para proyectos de una persona o features pequeñas. Quita la coordinación entre agentes que no aportó valor en la prueba inicial, y conserva las comprobaciones que sí habrían evitado problemas.

Estado: **implementado en la fuente, sin probar.** Las pruebas `ligero:` están en `tests/probar-hooks.js`, pero no se han ejecutado. Decisiones tomadas: 1a (la sesión principal escribe código), 2a (`[x]` solo con `/confirmar`) y 3a (`requisitos.md` puede apuntar a una ficha; ver nota abajo).

Nota sobre 3a: el motor no cambió para esto. La opción sigue siendo una decisión de documentación: `requisitos.md` puede citar la ficha con su ruta y hash, y `/aprobar` ya guarda el hash de `requisitos.md`.

## Cómo se activa
Una línea en `steering/comandos.env`:

```
MODO=ligero
```

Sin esa línea, el harness funciona igual que hoy. No hay un cambio de comportamiento para proyectos existentes.

## Qué se conserva (sin cambios)
- **Aprobación con hash:** `/aprobar` escribe `APROBADO.md` con los hashes de requisitos, diseño y tareas.
- **Cambio de spec aprobada bloquea el código:** si cambia una spec después de aprobar, el código queda bloqueado hasta `/aprobar` otra vez. Es lo que detecta un desfase entre la spec aprobada y el código.
- **Pruebas manuales con `/confirmar`:** solo lo ejecuta el usuario.
- **Cierre con `/cerrar`:** exige tareas `[x]`, pruebas manuales confirmadas y que `TEST_CMD` pase.
- **Registro de decisiones:** `specs/_decisiones.md`.

## Qué se quita
- **Carriles** (`state/<feature>/<tN>/`) y la cola en paralelo.
- **Revisor** en cada tarea: no se pide `APROBADA` ni `CAMBIOS`.
- **Límite de rondas** y el bucle de `/implementar` (la parada que obliga a seguir).
- **Comprobación de componentes contra la arquitectura** en `/aprobar`. Se avisa, no se bloquea.
- **Bloqueo por `Archivos:` solapados** entre tareas.

## Decisiones abiertas

1. **Quién escribe el código.** Hoy solo lo escriben los workers, dentro de su carpeta. Opciones:
   - a) La sesión principal escribe el código, pero solo dentro de una feature aprobada y con tareas abiertas. (Recomendado: es lo que se usó en la prueba inicial, y no hay que mantener agentes extra.)
   - b) Se conservan los workers, sin revisor.
2. **Cómo se marca `[x]`.** Opciones:
   - a) Solo el usuario con `/confirmar` (la tarea se marca al confirmar que funciona). (Recomendado: no hay revisor que la marque.)
   - b) Automático cuando `TEST_CMD` pasa.
3. **Requisitos.** Opciones:
   - a) `requisitos.md` puede apuntar a una ficha externa con su hash. (Recomendado: evita copiar R# a mano.)
   - b) Siempre se escriben R# dentro de `requisitos.md`.

## Implementación prevista (si se aprueban las decisiones)
- `engine.js`: una función `modoLigero()` que lee `comandos.env`. Las comprobaciones que se quitan se saltan solo con esa función; el resto no cambia.
- `pre()`: en modo ligero, el código lo puede escribir la sesión principal con una feature aprobada y tareas abiertas. Sigue bloqueado si la spec cambió.
- `stop()` y `autoAvance()`: en modo ligero no obligan a seguir (ya no existe el bucle).
- `/confirmar` marca `[x]` (decisión 2a).
- `/aprobar`: sin comprobación de componentes en modo ligero.
- `verify`: indica el modo activo.

## Pruebas que habría que añadir
- Modo ligero: código bloqueado si la spec cambió tras aprobar.
- Modo ligero: la sesión principal puede escribir código con una tarea abierta.
- Modo ligero: `/confirmar` marca `[x]` y `/cerrar` exige todo confirmado.
- Sin `MODO`: todas las pruebas actuales siguen pasando.

## Riesgos
- Sin revisor, el código no tiene una segunda lectura automática. Dependemos de las pruebas (`TEST_CMD`) y de la revisión del usuario.
- Sin límite de rondas, una tarea puede quedarse abierta sin que el harness avise. Conviene que `/progreso` lo muestre.
