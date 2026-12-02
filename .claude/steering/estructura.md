# Estructura del proyecto

## Carpetas principales
- cv/: fuente y salida de la hoja de vida.

## Dónde va cada cosa
- Lógica de negocio: `cv/cv.html` (contenido y estilos).
- Acceso a datos: no aplica.
- Pruebas: `cv/verificar.ps1`.
- Configuración: `cv/generar.ps1` (genera el PDF desde `cv.html`).

## Nombres
- Archivos: minúsculas sin tildes para la fuente (`cv.html`); el PDF final se llama `Edixon_Morales_CV.pdf`.
- Funciones y variables: nombres en español, sin tildes, en `camelCase` dentro de PowerShell.
