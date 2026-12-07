# Actualiza el harness de este proyecto con una copia nueva (por ejemplo, la que descargaste).
# Toca solo el motor, los agentes, los comandos, la documentacion, scripts y las reglas del harness.
# No toca el steering, las specs, comandos.env ni el estado de las tareas.
# Cada archivo copiado se comprueba con hash: si uno no queda igual, el script se detiene.
#   Ver que cambiaria, sin cambiar nada:
#     powershell -ExecutionPolicy Bypass -File .claude/scripts/actualizar.ps1 "<carpeta .claude descargada>" -Simular
#   Aplicar:
#     powershell -ExecutionPolicy Bypass -File .claude/scripts/actualizar.ps1 "<carpeta .claude descargada>"
param(
  [Parameter(Position = 0)][string]$Origen,
  [switch]$Simular
)
$ErrorActionPreference = 'Stop'
if (-not $Origen) {
  # Sin ruta, descarga la versión publicada de Agent-IA en GitHub (rama main). Así cualquier proyecto o equipo
  # actualiza igual, sin depender de una carpeta local. Los archivos descargados solo se copian, con hash.
  $zonaTemporal = Join-Path ([IO.Path]::GetTempPath()) ('agent-ia-' + [guid]::NewGuid().ToString('N'))
  New-Item -ItemType Directory -Path $zonaTemporal | Out-Null
  $zip = Join-Path $zonaTemporal 'agent-ia.zip'
  Write-Host 'Descargando la versión publicada de Agent-IA desde GitHub...'
  try {
    Invoke-WebRequest -Uri 'https://github.com/edxmorales/Agent-IA/archive/refs/heads/main.zip' -OutFile $zip -UseBasicParsing
  } catch {
    throw 'No pude descargar Agent-IA desde GitHub. Revisa la conexión y que el repositorio sea público.'
  }
  Expand-Archive -Path $zip -DestinationPath $zonaTemporal -Force
  $Origen = Join-Path $zonaTemporal 'Agent-IA-main\.claude\fuente'
  Write-Host "Usando la versión publicada ($Origen)."
}
$Destino = (Get-Location).Path
# Solo se actualiza el proyecto donde se ejecuta. La carpeta de Agent-IA es la fuente: no se toca desde aquí.
if (Test-Path (Join-Path $Destino '.claude\fuente\hooks\engine.js')) {
  throw 'Estás en la carpeta de Agent-IA (su fuente). Ejecuta /actualizar desde tu proyecto, no desde aquí.'
}
$C = Join-Path $Destino '.claude'
$Origen = (Resolve-Path $Origen).Path

Write-Host '1. Comprobando origen y destino'
if (-not (Test-Path (Join-Path $C 'hooks\engine.js'))) {
  throw 'Este proyecto no tiene el harness. Usa instalar.ps1 primero.'
}
if (-not (Test-Path (Join-Path $Origen 'hooks\engine.js'))) {
  throw "En $Origen no encuentro hooks\engine.js. Indica la carpeta .claude descargada."
}
if (-not (Select-String -Path (Join-Path $Origen 'hooks\engine.js') -Pattern 'isWorker' -Quiet)) {
  throw 'La copia que indicas es la version vieja del motor. Usa la version nueva.'
}
$versionNueva = (Get-Content (Join-Path $Origen 'VERSION') -TotalCount 1).Trim()
$versionActual = if (Test-Path (Join-Path $C 'VERSION')) { (Get-Content (Join-Path $C 'VERSION') -TotalCount 1).Trim() } else { '?' }
Write-Host "   version actual: $versionActual, version nueva: $versionNueva"

# Lo que el harness posee. Lo demas del proyecto no se toca.
# CLAUDE.md no se copia: cada proyecto puede tener reglas propias en el.
$rutas = @('hooks\engine.js', 'locale.json', 'VERSION')
foreach ($carpeta in 'agents', 'commands', 'docs', 'scripts', 'skills') {
  if (Test-Path (Join-Path $Origen $carpeta)) {
    Get-ChildItem (Join-Path $Origen $carpeta) -File -Recurse | ForEach-Object {
      $rutas += $_.FullName.Substring($Origen.Length + 1)
    }
  }
}

Write-Host '2. Que cambia'
$pendientes = @()
foreach ($rel in $rutas) {
  $src = Join-Path $Origen $rel
  $dst = Join-Path $C $rel
  if (-not (Test-Path $dst)) { $estado = 'nuevo' }
  elseif ((Get-FileHash $src).Hash -ne (Get-FileHash $dst).Hash) { $estado = 'cambia' }
  else { continue }
  $pendientes += $rel
  Write-Host ("   {0,-7} {1}" -f $estado, $rel)
}
if ($pendientes.Count -eq 0) { Write-Host '   Nada que cambiar: el harness ya esta al dia.' }

# Archivos que la copia nueva ya no trae: se avisan, no se borran.
foreach ($carpeta in 'agents', 'commands') {
  if (-not (Test-Path (Join-Path $C $carpeta))) { continue }
  Get-ChildItem (Join-Path $C $carpeta) -File | Where-Object {
    -not (Test-Path (Join-Path $Origen "$carpeta\$($_.Name)"))
  } | ForEach-Object { Write-Host "   sobra   $carpeta\$($_.Name)  (no se borra)" }
}

# Archivos iniciales (plantillas y ejemplo de comandos.env): solo se copian si faltan. Nunca se sobrescriben,
# porque en el proyecto pueden tener cambios propios.
$iniciales = @()
if (Test-Path (Join-Path $Origen 'specs\_plantillas')) {
  Get-ChildItem (Join-Path $Origen 'specs\_plantillas') -File | ForEach-Object {
    $rel = "specs\_plantillas\$($_.Name)"
    if (-not (Test-Path (Join-Path $C $rel))) { $iniciales += $rel }
  }
}
if ((Test-Path (Join-Path $Origen 'steering\comandos.env.example')) -and -not (Test-Path (Join-Path $C 'steering\comandos.env.example'))) { $iniciales += 'steering\comandos.env.example' }
foreach ($rel in $iniciales) { Write-Host ("   falta   {0}  (se copia solo si falta)" -f $rel) }

if ($Simular) {
  Write-Host ''
  Write-Host 'Simulacion: no se cambio nada.'
  exit 0
}

Write-Host '3. Copiando y comprobando cada archivo'
foreach ($rel in $pendientes) {
  $src = Join-Path $Origen $rel
  $dst = Join-Path $C $rel
  New-Item -ItemType Directory -Force -Path (Split-Path $dst) | Out-Null
  Copy-Item $src $dst -Force
  if ((Get-FileHash $src).Hash -ne (Get-FileHash $dst).Hash) {
    throw "No quedo igual la copia de $rel. Vuelve a ejecutar /actualizar."
  }
}
Write-Host "   $($pendientes.Count) archivos copiados y comprobados."
foreach ($rel in $iniciales) {
  $src = Join-Path $Origen $rel
  $dst = Join-Path $C $rel
  New-Item -ItemType Directory -Force -Path (Split-Path $dst) | Out-Null
  Copy-Item $src $dst
}
if ($iniciales.Count) { Write-Host "   $($iniciales.Count) archivos iniciales copiados (solo los que faltaban)." }

Write-Host '4. Regla de SubagentStop en settings.json'
$settings = Join-Path $C 'settings.json'
$texto = [IO.File]::ReadAllText($settings)
$nuevo = $texto.Replace('"worker|reviewer"', '"worker|worker-frontend|worker-backend|qa|reviewer"').Replace('"agent": "orchestrator"', '"agent": "desarrollador"')
if ($nuevo -ne $texto) {
  [IO.File]::WriteAllText($settings, $nuevo, (New-Object Text.UTF8Encoding $false))
  Write-Host '   actualizada'
} else {
  Write-Host '   ya estaba bien o no se encontro: revisar a mano'
}

Write-Host '4b. Permisos del harness en settings.json (sin confirmar cada escritura de specs y estado)'
node (Join-Path $C 'scripts\permisos.js') $settings
if ($LASTEXITCODE -ne 0) { throw 'No pude añadir los permisos a settings.json. Revisa que el archivo sea JSON válido.' }

Write-Host '5. Verificacion'
node (Join-Path $C 'hooks\engine.js') verify
