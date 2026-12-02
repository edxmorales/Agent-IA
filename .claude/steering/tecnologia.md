# Tecnología

## Stack
- Lenguaje y versión: HTML5 y CSS3 (sin JavaScript), más un script de PowerShell para generar el PDF.
- Framework: ninguno.
- Base de datos: ninguna.
- Infraestructura: ninguna. Se genera en local con Microsoft Edge (viene con Windows 11) en modo headless.

## Convenciones de código
- Estilo y formato: un solo `cv.html` con el CSS dentro de `<style>`; tamaño de página A4 con `@page`; unidades en `pt` o `mm`.
- Pruebas: no hay framework. La verificación es un script que comprueba que el PDF existe, que tiene máximo 2 páginas y que el texto se puede extraer.
- Manejo de errores: el script de generación falla con un mensaje claro si no encuentra Edge.

## Restricciones
- Seguridad: no se incluyen datos que no estén ya en el CV original; los datos de contacto se copian tal cual.
- Dependencias permitidas o prohibidas: ninguna dependencia externa. Fuentes: las del sistema (por ejemplo Segoe UI y Georgia) o una pila `sans-serif` genérica; sin descargas ni CDN, para que el PDF sea reproducible sin red.
