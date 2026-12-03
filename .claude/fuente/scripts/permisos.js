// Añade a .claude/settings.json las reglas de permiso que el harness necesita para no pedir confirmación
// en cada paso: escribir specs y estado de las tareas, y los comandos de solo lectura del motor.
// Idempotente: no repite reglas que ya estén. Los permisos no sustituyen a los hooks: el motor sigue
// bloqueando lo que debe (aprobar, cambiar, confirmar y cerrar quedan fuera de esta lista a propósito).
const fs = require('fs');

const archivo = process.argv[2];
if (!archivo) { console.error('Uso: node permisos.js <ruta de settings.json>'); process.exit(1); }

const REGLAS = [
  'Edit(/.claude/specs/**)', 'Write(/.claude/specs/**)', 'MultiEdit(/.claude/specs/**)',
  'Edit(/.claude/state/**)', 'Write(/.claude/state/**)', 'MultiEdit(/.claude/state/**)',
  'Bash(node .claude/hooks/engine.js status *)', 'Bash(node .claude/hooks/engine.js verify *)', 'Bash(node .claude/hooks/engine.js lecciones *)',
  'PowerShell(node .claude/hooks/engine.js status *)', 'PowerShell(node .claude/hooks/engine.js verify *)', 'PowerShell(node .claude/hooks/engine.js lecciones *)',
];

const texto = fs.readFileSync(archivo, 'utf8').replace(/^﻿/, '');
const j = JSON.parse(texto);
j.permissions = j.permissions || {};
j.permissions.allow = j.permissions.allow || [];
const nuevas = REGLAS.filter(r => !j.permissions.allow.includes(r));
if (!nuevas.length) { console.log('   permisos: ya estaban.'); process.exit(0); }
j.permissions.allow.push(...nuevas);
fs.writeFileSync(archivo, JSON.stringify(j, null, 2) + '\n');
console.log(`   permisos: ${nuevas.length} reglas añadidas.`);
