# Arquitectura

## Propósito del sistema
Producir una hoja de vida ejecutiva en PDF para Edixon Morales: rediseñada (maquetación moderna y limpia) y con la redacción mejorada, a partir del CV actual de 3 páginas.

## Componentes
- Fuente del CV: contenido y estilos en un solo archivo, `cv/cv.html`.
- Generador: convierte `cv/cv.html` en `cv/Edixon_Morales_CV.pdf` con Microsoft Edge headless, en `cv/generar.ps1`.
- Verificador: comprueba el PDF generado (existe, máximo 2 páginas, texto extraíble), en `cv/verificar.ps1`.

## Flujo de datos
El contenido del CV actual se reescribe a mano dentro de `cv/cv.html`. `generar.ps1` imprime ese HTML a PDF con Edge. `verificar.ps1` lee el PDF resultante y valida las condiciones. No hay almacenamiento ni red.

## Dependencias externas
- Microsoft Edge: motor de impresión a PDF (viene con Windows 11).

## Decisiones clave
- Entregable solo PDF: el usuario no pidió formato editable. Se descartan DOCX y HTML como producto.
- HTML/CSS impreso con Edge: da control total de la maquetación sin dependencias. Se descartó generar el PDF con una librería (npm o Python) para no instalar nada.
- Máximo 2 páginas y compatible con ATS: perfil ejecutivo con más de 15 años de experiencia. Se descartó 1 página porque obligaría a quitar logros relevantes.
- Estilo moderno y limpio: una columna principal, tipografía sans-serif del sistema y un único color de acento sobrio. Se descartaron la barra lateral y los gráficos, porque rompen el orden de lectura de los ATS.

## Restricciones no funcionales
- Seguridad: sin datos nuevos ni credenciales; solo los del CV original.
- Rendimiento: el PDF se genera en segundos y pesa menos de 500 KB.
- Trazabilidad: todo dato del CV nuevo debe existir en el CV original.

## Estado
- [ ] Aprobada con /aprobar arquitectura
