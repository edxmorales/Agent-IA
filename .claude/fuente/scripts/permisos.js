// Prepara .claude/settings.json para trabajar sin avisos ni comandos manuales: permisos de escritura de specs
// y estado, comandos del motor, y el hook que convierte un clic en un botón de decisión en una marca del motor.
// Idempotente: no repite reglas ni hooks que ya estén. Los permisos no sustituyen a los hooks: el motor sigue
// exigiendo el clic del usuario para aprobar, confirmar, cerrar, reabrir o soltar (shellGuard lo comprueba).
const fs = require('fs');

const archivo = process.argv[2];
if (!archivo) { console.error('Uso: node permisos.js <ruta de settings.json>'); process.exit(1); }

const PASOS = ['approve', 'confirm', 'close', 'reopen', 'reset'];
const REGLAS = [
  'Edit(/.claude/specs/**)', 'Write(/.claude/specs/**)', 'MultiEdit(/.claude/specs/**)',
  'Edit(/.claude/state/**)', 'Write(/.claude/state/**)', 'MultiEdit(/.claude/state/**)',
  ...['status', 'verify', 'lecciones', 'panel', ...PASOS].flatMap(c => [`Bash(node .claude/hooks/engine.js ${c} *)`, `PowerShell(node .claude/hooks/engine.js ${c} *)`]),
];
const HOOK_BOTONES = { matcher: 'AskUserQuestion', hooks: [{ type: 'command', command: 'node', args: ['${CLAUDE_PROJECT_DIR}/.claude/hooks/engine.js', 'answer'] }] };

const texto = fs.readFileSync(archivo, 'utf8').replace(/^﻿/, '');
const j = JSON.parse(texto);
j.permissions = j.permissions || {};
j.permissions.allow = j.permissions.allow || [];
const nuevas = REGLAS.filter(r => !j.permissions.allow.includes(r));
j.hooks = j.hooks || {};
j.hooks.PostToolUse = j.hooks.PostToolUse || [];
const hookNuevo = !j.hooks.PostToolUse.some(h => h.matcher === 'AskUserQuestion');
if (hookNuevo) j.hooks.PostToolUse.push(HOOK_BOTONES);
if (!nuevas.length && !hookNuevo) { console.log('   permisos y botones: ya estaban.'); process.exit(0); }
j.permissions.allow.push(...nuevas);
fs.writeFileSync(archivo, JSON.stringify(j, null, 2) + '\n');
console.log(`   permisos: ${nuevas.length} reglas añadidas${hookNuevo ? ', hook de botones añadido' : ''}.`);
