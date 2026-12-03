// Pruebas de los hooks de punta a punta: llaman a engine.js como lo hace Claude Code, con un
// proyecto temporal aprobado. Ejecutar desde la raíz del repo: node .claude/fuente/tests/probar-hooks.js
// Usa el motor y el locale de la fuente (.claude/fuente/). Trabaja en un directorio temporal propio.
'use strict';
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const { spawnSync } = require('child_process');

const ENGINE = path.join(__dirname, '..', 'hooks', 'engine.js');
const LOCALE = path.join(__dirname, '..', 'locale.json');
const base = path.join(os.tmpdir(), 'agent-ia-tests-hooks');
const sha = t => crypto.createHash('sha256').update(t).digest('hex');

function w(rel, text) {
  fs.mkdirSync(path.dirname(path.join(base, rel)), { recursive: true });
  fs.writeFileSync(path.join(base, rel), text);
}
function hook(ev, data) {
  return spawnSync(process.execPath, [ENGINE, ev], {
    input: JSON.stringify(data), encoding: 'utf8',
    env: { ...process.env, CLAUDE_PROJECT_DIR: base },
  });
}
// Proyecto aprobado: arquitectura con dos componentes y la feature login con dos tareas.
function proyecto() {
  fs.rmSync(base, { recursive: true, force: true });
  w('.claude/locale.json', fs.readFileSync(LOCALE, 'utf8'));
  w('.claude/steering/comandos.env', 'CONTEXT7=optional\n');
  const arq = '## Componentes\n- Login | Ruta: web/login | Agente: worker-frontend | Responsabilidad: formulario\n- Pagos | Ruta: api/pagos | Agente: worker-backend | Responsabilidad: cobro\n';
  w('.claude/specs/arquitectura.md', arq);
  w('.claude/specs/ARQUITECTURA-APROBADA.md', `sha256: ${sha(arq)}\n`);
  const req = '# Requisitos\n\nR1 CUANDO entra el usuario ENTONCES el sistema DEBERA mostrar el formulario.\n';
  const dis = '# Diseno\n\nFormulario de acceso.\n';
  const tar = '- [ ] T1: formulario | Cubre: R1 | Componente: Login | Depende de: - | Terminado: se muestra\n'
    + '- [ ] T2: otro formulario | Cubre: R1 | Componente: Login | Depende de: - | Terminado: se muestra\n';
  w('.claude/specs/login/requisitos.md', req);
  w('.claude/specs/login/diseno.md', dis);
  w('.claude/specs/login/tareas.md', tar);
  w('.claude/specs/login/APROBADO.md',
    `date: hoy\nrequisitos: ${sha(req)}\ndiseno: ${sha(dis)}\ntareas: ${sha(tar)}\n`);
}
const tareaT1 = 'feature: login\ntask: - [ ] T1: formulario | Cubre: R1 | Componente: Login | Depende de: - | Terminado: se muestra\ncomponent: web/login\n';
const tareaT2 = 'feature: login\ntask: - [ ] T2: otro formulario | Cubre: R1 | Componente: Login | Depende de: - | Terminado: se muestra\ncomponent: web/login\n';
const abrir = (rel, content) => hook('pre', { tool_name: 'Write', agent_type: '', tool_input: { file_path: rel, content } });
const escribir = (agente, rel) => hook('pre', { tool_name: 'Write', agent_type: agente, tool_input: { file_path: rel, content: 'x' } });
// Abre T1 como si el orquestador la hubiera iniciado; touched=true simula que el worker ya editó algo.
function abrirT1(touched = true) {
  w('.claude/state/login/t1/task', tareaT1);
  w('.claude/state/login/t1/touched', touched ? 'web/login/login.html\n' : '');
}
const veredicto = msg => hook('handback', { agent_type: 'reviewer', agent_id: 'r1', tool_input: { message: msg } });
const tareasTxt = () => fs.readFileSync(path.join(base, '.claude/specs/login/tareas.md'), 'utf8');

const tests = {
  'abrir una tarea aprobada, sin choque, se permite': () => {
    proyecto();
    const r = abrir('.claude/state/login/t1/task', tareaT1);
    assert.strictEqual(r.status, 0, r.stderr);
  },
  'abrir una segunda tarea cuya carpeta ya usa otra abierta: se rechaza': () => {
    proyecto();
    w('.claude/state/login/t1/task', tareaT1);   // T1 ya está abierta
    const r = abrir('.claude/state/login/t2/task', tareaT2);
    assert.strictEqual(r.status, 2);
    assert.ok(r.stderr.includes('login/t1'), r.stderr);
  },
  'el agente que no es dueño del componente no puede escribir ahí': () => {
    proyecto();
    w('.claude/state/login/t1/task', tareaT1);
    const r = escribir('worker-backend', 'web/login/a.js');
    assert.strictEqual(r.status, 2);
    assert.ok(r.stderr.includes('worker-frontend'), r.stderr);
  },
  'cerrar: con tareas abiertas no cierra y no deja registro': () => {
    proyecto();
    const r = spawnSync(process.execPath, [ENGINE, 'close', 'login', 'si', 'si', 'si'], { encoding: 'utf8', env: { ...process.env, CLAUDE_PROJECT_DIR: base } });
    assert.strictEqual(r.status, 0, r.stderr);
    assert.ok(r.stdout.includes('quedan 2 tareas abiertas'), r.stdout);
    assert.ok(!fs.existsSync(path.join(base, '.claude/specs/login/cerrada.md')));
  },
  'cerrar: sin confirmar las pruebas manuales no cierra': () => {
    proyecto();
    w('.claude/specs/login/tareas.md', tareasTxt().replace(/- \[ \]/g, '- [x]'));
    const r = spawnSync(process.execPath, [ENGINE, 'close', 'login', 'si', 'no', 'si'], { encoding: 'utf8', env: { ...process.env, CLAUDE_PROJECT_DIR: base } });
    assert.ok(r.stdout.includes('manuales no están confirmadas'), r.stdout);
    assert.ok(!fs.existsSync(path.join(base, '.claude/specs/login/cerrada.md')));
  },
  'cerrar: con todo confirmado cierra y status lo muestra': () => {
    proyecto();
    w('.claude/specs/login/tareas.md', tareasTxt().replace(/- \[ \]/g, '- [x]'));
    const r = spawnSync(process.execPath, [ENGINE, 'close', 'login', 'si', 'si', 'si'], { encoding: 'utf8', env: { ...process.env, CLAUDE_PROJECT_DIR: base } });
    assert.ok(r.stdout.includes('cerrada'), r.stdout);
    assert.ok(fs.existsSync(path.join(base, '.claude/specs/login/cerrada.md')));
    const s = spawnSync(process.execPath, [ENGINE, 'status', 'login'], { encoding: 'utf8', env: { ...process.env, CLAUDE_PROJECT_DIR: base } });
    assert.ok(s.stdout.includes('Cierre: CERRADA'), s.stdout);
  },
  'status: cada requisito muestra su estado (pendiente, y entregado al cerrar)': () => {
    proyecto();
    const st = () => spawnSync(process.execPath, [ENGINE, 'status', 'login'], { encoding: 'utf8', env: { ...process.env, CLAUDE_PROJECT_DIR: base } }).stdout;
    assert.ok(st().includes('R1: pendiente'), st());
    w('.claude/specs/login/tareas.md', tareasTxt().replace(/- \[ \]/g, '- [x]'));
    spawnSync(process.execPath, [ENGINE, 'close', 'login', 'si', 'si', 'si'], { encoding: 'utf8', env: { ...process.env, CLAUDE_PROJECT_DIR: base } });
    assert.ok(st().includes('R1: entregado'), st());
  },
  'status: cada tarea abierta dice por qué no avanza y el comando siguiente': () => {
    proyecto();
    abrirT1(true);
    const st = () => spawnSync(process.execPath, [ENGINE, 'status', 'login'], { encoding: 'utf8', env: { ...process.env, CLAUDE_PROJECT_DIR: base } }).stdout;
    assert.ok(st().includes('motivo: en curso'), st());
    w('.claude/state/login/t1/log', 'review-changes\nreview-changes\nreview-changes\n');
    assert.ok(st().includes('3 rondas de CAMBIOS sin aprobar'), st());
    assert.ok(st().includes('/reset-tarea login/t1'), st());
  },
  'status: avisa de posible atasco tras 15 min sin actividad': () => {
    proyecto();
    abrirT1(true);
    const old = new Date(Date.now() - 30 * 60000);
    fs.utimesSync(path.join(base, '.claude/state/login/t1/touched'), old, old);
    w('.claude/state/login/t1/log', 'worker-block\n');
    fs.utimesSync(path.join(base, '.claude/state/login/t1/log'), old, old);
    const s = spawnSync(process.execPath, [ENGINE, 'status', 'login'], { encoding: 'utf8', env: { ...process.env, CLAUDE_PROJECT_DIR: base } }).stdout;
    assert.ok(s.includes('posible atasco'), s);
    assert.ok(s.includes('abierta hace'), s);
  },
  'abrir una tarea que declara un archivo ya declarado por otra abierta (otra carpeta): se rechaza con su mensaje': () => {
    proyecto();
    const req = '# Requisitos\n\nR1 CUANDO entra el usuario ENTONCES el sistema DEBERA mostrar el formulario.\n';
    const dis = '# Diseno\n\nFormulario de acceso.\n';
    const l1 = '- [ ] T1: formulario | Cubre: R1 | Componente: Login | Archivos: web/login/a.html | Depende de: - | Terminado: se muestra';
    const l2 = '- [ ] T2: pagos | Cubre: R1 | Componente: Pagos | Archivos: web/login/a.html | Depende de: - | Terminado: se muestra';
    const tar = `${l1}\n${l2}\n`;
    w('.claude/specs/login/tareas.md', tar);
    w('.claude/specs/login/APROBADO.md', `date: hoy\nrequisitos: ${sha(req)}\ndiseno: ${sha(dis)}\ntareas: ${sha(tar)}\n`);
    w('.claude/state/login/t1/task', `feature: login\ntask: ${l1}\ncomponent: web/login\n`);
    w('.claude/state/login/t1/touched', '');
    const r = abrir('.claude/state/login/t2/task', `feature: login\ntask: ${l2}\ncomponent: api/pagos\n`);
    assert.strictEqual(r.status, 2, r.stdout);
    assert.ok(r.stderr.includes('ya declara uno de estos mismos archivos'), r.stderr);
  },
  'verify y status pasan por el filtro de shell (solo lectura)': () => {
    proyecto();
    for (const command of ['node .claude/hooks/engine.js verify', 'node .claude/hooks/engine.js status login']) {
      const r = hook('bash', { tool_input: { command } });
      assert.strictEqual(r.status, 0, `${command}: ${r.stderr}`);
    }
  },
  'escribir en el motor por shell sigue bloqueado, aunque empiece igual': () => {
    proyecto();
    for (const command of ['node .claude/hooks/engine.js verify > .claude/hooks/x.js', 'rm .claude/hooks/engine.js']) {
      const r = hook('bash', { tool_input: { command } });
      assert.strictEqual(r.status, 2, command);
    }
  },
  'APROBADA con archivos editados y sin pruebas que fallen: marca la tarea [x] y la cierra': () => {
    proyecto();
    abrirT1();
    const r = veredicto('APROBADA\nTodo bien.');
    assert.strictEqual(r.status, 0, r.stderr);
    assert.ok(tareasTxt().includes('- [x] T1:'), 'T1 debe quedar marcada');
    assert.ok(!fs.existsSync(path.join(base, '.claude/state/login/t1/task')), 'el carril debe cerrarse');
  },
  'confirm: sin «si» no marca; con «si» marca solo la tarea pedida': () => {
    proyecto();
    const run = args => spawnSync(process.execPath, [ENGINE, 'confirm', ...args], { encoding: 'utf8', env: { ...process.env, CLAUDE_PROJECT_DIR: base } });
    run(['login', 'T1', 'no']);
    assert.ok(tareasTxt().includes('- [ ] T1:'), 'sin confirmación no debe marcar');
    run(['login', 'T1', 'si']);
    assert.ok(tareasTxt().includes('- [x] T1:'), 'T1 debe quedar marcada');
    assert.ok(tareasTxt().includes('- [ ] T2:'), 'T2 no debe cambiar');
  },
  'comandos de usuario: el paso del motor se bloquea si el usuario no lo escribió, y pasa si lo escribió': () => {
    proyecto();
    const cmd = 'node .claude/hooks/engine.js reopen login T1';
    const bloqueado = hook('bash', { tool_input: { command: cmd } });
    assert.strictEqual(bloqueado.status, 2, 'sin el comando del usuario debe bloquear');
    hook('prompt', { prompt: '/reabrir login T1' });
    const ok = hook('bash', { tool_input: { command: cmd } });
    assert.strictEqual(ok.status, 0, ok.stderr);
    const encadenado = hook('bash', { tool_input: { command: `${cmd}; rm .claude/hooks/engine.js` } });
    assert.strictEqual(encadenado.status, 2, 'encadenar otro comando debe seguir bloqueado');
  },
  'aprobar: un componente de tarea que no existe en la arquitectura no deja aprobar': () => {
    proyecto();
    const req = '# Requisitos\n\nR1 CUANDO entra el usuario ENTONCES el sistema DEBERA mostrar el formulario.\n';
    const dis = '# Diseno\n\nFormulario de acceso.\n';
    const tar = '- [ ] T1: formulario | Cubre: R1 | Componente: Base de datos | Depende de: - | Terminado: se muestra\n';
    w('.claude/specs/login/tareas.md', tar);
    const r = spawnSync(process.execPath, [ENGINE, 'approve', 'login'], { encoding: 'utf8', env: { ...process.env, CLAUDE_PROJECT_DIR: base } });
    assert.ok(r.stdout.includes('Base de datos'), r.stdout);
    assert.ok(!fs.existsSync(path.join(base, '.claude/specs/login/APROBADO.md')) || !fs.readFileSync(path.join(base, '.claude/specs/login/APROBADO.md'), 'utf8').includes(sha(tar)), 'no debe aprobar');
  },
  'aprobar: con componentes que sí existen, aprueba': () => {
    proyecto();
    const r = spawnSync(process.execPath, [ENGINE, 'approve', 'login'], { encoding: 'utf8', env: { ...process.env, CLAUDE_PROJECT_DIR: base } });
    assert.ok(!r.stdout.includes('no existe en la arquitectura'), r.stdout);
    assert.ok(fs.readFileSync(path.join(base, '.claude/specs/login/APROBADO.md'), 'utf8').includes('tareas:'), 'debe quedar aprobada');
  },
  'aprendizaje: un rechazo por componente queda en el registro y lecciones lo cuenta': () => {
    proyecto();
    w('.claude/specs/login/tareas.md', '- [ ] T1: formulario | Cubre: R1 | Componente: Fantasma | Depende de: - | Terminado: se muestra\n');
    const r = spawnSync(process.execPath, [ENGINE, 'approve', 'login'], { encoding: 'utf8', env: { ...process.env, CLAUDE_PROJECT_DIR: base } });
    assert.ok(r.stdout.includes('no existe en la arquitectura'), r.stdout);
    const l = spawnSync(process.execPath, [ENGINE, 'lecciones'], { encoding: 'utf8', env: { ...process.env, CLAUDE_PROJECT_DIR: base } });
    assert.strictEqual(l.status, 0, l.stderr);
    assert.ok(l.stdout.includes('Aprobaciones rechazadas: 1'), l.stdout);
  },
  'aprendizaje: un CAMBIOS queda contado en lecciones': () => {
    proyecto();
    abrirT1();
    veredicto('CAMBIOS\nFalta el borde vacío.');
    const l = spawnSync(process.execPath, [ENGINE, 'lecciones'], { encoding: 'utf8', env: { ...process.env, CLAUDE_PROJECT_DIR: base } });
    assert.ok(l.stdout.includes('Rondas de CAMBIOS: 1'), l.stdout);
  },
  'avance automático: con tareas listas y sin carriles, la parada obliga a seguir la cola': () => {
    proyecto();
    hook('prompt', { prompt: '/implementar login' });
    const r = hook('stop', {});
    assert.strictEqual(r.status, 2, r.stdout + r.stderr);
    assert.ok(r.stdout.includes('T1') && r.stdout.includes('T2'), r.stdout);
  },
  'avance automático: una tarea con registro (soltada) no se relanza sola': () => {
    proyecto();
    hook('prompt', { prompt: '/implementar login' });
    w('.claude/state/login/t1/log', 'review-changes\n');
    const r = hook('stop', {});
    assert.strictEqual(r.status, 2, r.stdout + r.stderr);
    assert.ok(r.stdout.includes('T2') && !r.stdout.includes('T1'), r.stdout);
  },
  'avance automático: sin tareas listas el turno puede terminar': () => {
    proyecto();
    w('.claude/specs/login/tareas.md', '- [x] T1: formulario | Cubre: R1 | Componente: Login | Depende de: - | Terminado: se muestra\n- [x] T2: otro formulario | Cubre: R1 | Componente: Login | Depende de: - | Terminado: se muestra\n');
    hook('prompt', { prompt: '/implementar login' });
    assert.strictEqual(hook('stop', {}).status, 0);
  },
  'avance automático: sin progreso tras 5 paradas, se suelta': () => {
    proyecto();
    hook('prompt', { prompt: '/implementar login' });
    for (let i = 0; i < 5; i++) assert.strictEqual(hook('stop', {}).status, 2, `parada ${i + 1}`);
    assert.strictEqual(hook('stop', {}).status, 0, 'la sexta debe soltar');
  },
  'aprobar: la línea «Aprobado por el usuario» de la plantilla no cuenta como tarea': () => {
    proyecto();
    w('.claude/specs/login/tareas.md', '- [ ] Aprobado por el usuario\n- [ ] T1: formulario | Cubre: R1 | Componente: Login | Depende de: - | Terminado: se muestra\n');
    const r = spawnSync(process.execPath, [ENGINE, 'approve', 'login'], { encoding: 'utf8', env: { ...process.env, CLAUDE_PROJECT_DIR: base } });
    assert.ok(!r.stdout.includes('sin Componente'), r.stdout);
    assert.ok(fs.readFileSync(path.join(base, '.claude/specs/login/APROBADO.md'), 'utf8').includes('tareas:'), 'debe quedar aprobada');
  },
  'lecciones: los rechazos de hace más de 7 días no disparan la sugerencia': () => {
    proyecto();
    const viejo = new Date(Date.now() - 30 * 864e5).toISOString();
    const evento = at => JSON.stringify({ at, evento: 'aprobacion-rechazada', feature: 'login', motivo: 'componente' }) + '\n';
    w('.claude/state/aprendizaje.jsonl', evento(viejo) + evento(viejo));
    const l = spawnSync(process.execPath, [ENGINE, 'lecciones'], { encoding: 'utf8', env: { ...process.env, CLAUDE_PROJECT_DIR: base } });
    assert.ok(l.stdout.includes('Aprobaciones rechazadas: 2'), l.stdout);
    assert.ok(!l.stdout.includes('esta semana'), l.stdout);
  },
  'lecciones: dos rechazos recientes sí disparan la sugerencia': () => {
    proyecto();
    const ahora = new Date().toISOString();
    const evento = JSON.stringify({ at: ahora, evento: 'aprobacion-rechazada', feature: 'login', motivo: 'componente' }) + '\n';
    w('.claude/state/aprendizaje.jsonl', evento + evento);
    const l = spawnSync(process.execPath, [ENGINE, 'lecciones'], { encoding: 'utf8', env: { ...process.env, CLAUDE_PROJECT_DIR: base } });
    assert.ok(l.stdout.includes('esta semana'), l.stdout);
  },
  'cola: con todas las tareas [x] y sin cerrada.md, avisa de /cerrar sin bloquear': () => {
    proyecto();
    w('.claude/specs/login/tareas.md', '- [x] T1: formulario | Cubre: R1 | Componente: Login | Depende de: - | Terminado: se muestra\n- [x] T2: otro formulario | Cubre: R1 | Componente: Login | Depende de: - | Terminado: se muestra\n');
    const leer = f => fs.readFileSync(path.join(base, '.claude/specs/login', f), 'utf8');
    w('.claude/specs/login/APROBADO.md', `date: hoy\nrequisitos: ${sha(leer('requisitos.md'))}\ndiseno: ${sha(leer('diseno.md'))}\ntareas: ${sha(leer('tareas.md').replace(/^- \[[xX]\]/gm, '- [ ]'))}\n`);
    hook('prompt', { prompt: '/implementar login' });
    const r = hook('stop', {});
    assert.strictEqual(r.status, 0, r.stdout + r.stderr);
    assert.ok(r.stdout.includes('/cerrar login'), r.stdout);
  },
  '/implementar con mayúsculas guarda la feature en minúsculas para la cola': () => {
    proyecto();
    hook('prompt', { prompt: '/implementar Login' });
    assert.strictEqual(fs.readFileSync(path.join(base, '.claude/state/implementing'), 'utf8'), 'login');
  },
  'Aprobada (minúsculas y acento) cuenta como APROBADA: marca la tarea': () => {
    proyecto();
    abrirT1();
    const r = veredicto('Aprobada.\nTodo bien.');
    assert.strictEqual(r.status, 0, r.stderr);
    assert.ok(tareasTxt().includes('- [x] T1:'), 'T1 debe quedar marcada');
  },
  'APROBADA sin archivos editados: se rechaza y la tarea sigue abierta': () => {
    proyecto();
    abrirT1(false);
    const r = veredicto('APROBADA');
    assert.strictEqual(r.status, 2);
    assert.ok(tareasTxt().includes('- [ ] T1:'), 'T1 no debe marcarse');
  },
  'CAMBIOS: la tarea sigue abierta y cuenta una ronda': () => {
    proyecto();
    abrirT1();
    const r = veredicto('CAMBIOS\nFalta el borde vacío.');
    assert.strictEqual(r.status, 0, r.stderr);
    assert.ok(tareasTxt().includes('- [ ] T1:'), 'T1 sigue abierta');
    const log = fs.readFileSync(path.join(base, '.claude/state/login/t1/log'), 'utf8');
    assert.ok(log.includes('review-changes'), log);
  },
  'APROBADA con pruebas que fallan: se rechaza aunque el revisor apruebe': () => {
    proyecto();
    w('.claude/steering/comandos.env', 'CONTEXT7=optional\nTEST_CMD=node -e process.exit(1)\n');
    abrirT1();
    const r = veredicto('APROBADA');
    assert.strictEqual(r.status, 2);
    assert.ok(tareasTxt().includes('- [ ] T1:'), 'T1 no debe marcarse con pruebas en rojo');
  },
  'PRUEBAS=fin: APROBADA marca la tarea aunque TEST_CMD falle (las pruebas van al final)': () => {
    proyecto();
    w('.claude/steering/comandos.env', 'CONTEXT7=optional\nTEST_CMD=node -e process.exit(1)\nPRUEBAS=fin\n');
    abrirT1();
    const r = veredicto('APROBADA');
    assert.strictEqual(r.status, 0, r.stderr);
    assert.ok(tareasTxt().includes('- [x] T1:'), 'T1 debe marcarse');
  },
  'parada: con una tarea abierta y /implementar activo, el turno no puede terminar': () => {
    proyecto();
    abrirT1();
    w('.claude/state/implementing', '');
    const r = hook('stop', {});
    assert.strictEqual(r.status, 2, r.stderr);
    assert.ok(r.stderr.includes('T1'), r.stderr);
  },
  'parada: tras 3 rondas con CAMBIOS, la tarea se suelta y avisa (no bloquea)': () => {
    proyecto();
    abrirT1();
    w('.claude/state/implementing', '');
    w('.claude/state/login/t1/log', 'review-changes\nreview-changes\nreview-changes\n');
    const r = hook('stop', {});
    assert.strictEqual(r.status, 0, r.stderr);
    assert.ok(r.stdout.includes('systemMessage'), r.stdout);
  },
  'reset de una tarea concreta: suelta solo ese carril': () => {
    proyecto();
    abrirT1();
    w('.claude/state/login/t2/task', tareaT2);
    const r = spawnSync(process.execPath, [ENGINE, 'reset', 'login/t1'], { encoding: 'utf8', env: { ...process.env, CLAUDE_PROJECT_DIR: base } });
    assert.strictEqual(r.status, 0, r.stderr);
    assert.ok(!fs.existsSync(path.join(base, '.claude/state/login/t1/task')), 'T1 debe soltarse');
    assert.ok(fs.existsSync(path.join(base, '.claude/state/login/t2/task')), 'T2 no debe tocarse');
  },
  '/validar con pruebas en rojo deja FALLAN en validacion.md': () => {
    proyecto();
    w('.claude/steering/comandos.env', 'CONTEXT7=optional\nTEST_CMD=node -e process.exit(1)\n');
    const r = spawnSync(process.execPath, [ENGINE, 'validate', 'login'], { encoding: 'utf8', env: { ...process.env, CLAUDE_PROJECT_DIR: base } });
    assert.strictEqual(r.status, 0, r.stderr);
    assert.ok(fs.readFileSync(path.join(base, '.claude/specs/login/validacion.md'), 'utf8').includes('FALLAN'));
  },
  '/validar con pruebas en verde deja PASAN': () => {
    proyecto();
    w('.claude/steering/comandos.env', 'CONTEXT7=optional\nTEST_CMD=node -e 0\n');
    spawnSync(process.execPath, [ENGINE, 'validate', 'login'], { encoding: 'utf8', env: { ...process.env, CLAUDE_PROJECT_DIR: base } });
    assert.ok(fs.readFileSync(path.join(base, '.claude/specs/login/validacion.md'), 'utf8').includes('PASAN'));
  },
  'arquitectura cambiada tras aprobar: el worker no puede escribir código': () => {
    proyecto();
    abrirT1();
    w('.claude/specs/arquitectura.md', '## Componentes\n- Login | Ruta: web/login | Agente: worker-frontend | Responsabilidad: otra cosa\n');
    const r = escribir('worker-frontend', 'web/login/a.js');
    assert.strictEqual(r.status, 2);
    assert.ok(r.stderr.includes('arquitectura'), r.stderr);
  },
  'spec de la feature cambiada tras aprobar: el worker no puede escribir código': () => {
    proyecto();
    abrirT1();
    w('.claude/specs/login/requisitos.md', '# Requisitos cambiados\n');
    const r = escribir('worker-frontend', 'web/login/a.js');
    assert.strictEqual(r.status, 2);
    assert.ok(r.stderr.includes('login'), r.stderr);
  },
  '/progreso muestra cada tarea abierta con su número': () => {
    proyecto();
    abrirT1();
    w('.claude/state/login/t2/task', tareaT2);
    const r = spawnSync(process.execPath, [ENGINE, 'status', 'login'], { encoding: 'utf8', env: { ...process.env, CLAUDE_PROJECT_DIR: base } });
    assert.strictEqual(r.status, 0, r.stderr);
    assert.ok(r.stdout.includes('t1') && r.stdout.includes('t2'), r.stdout);
  },
  '/reset-tarea sin argumento con varias tareas abiertas no suelta ninguna': () => {
    proyecto();
    abrirT1();
    w('.claude/state/login/t2/task', tareaT2);
    const r = spawnSync(process.execPath, [ENGINE, 'reset'], { encoding: 'utf8', env: { ...process.env, CLAUDE_PROJECT_DIR: base } });
    assert.strictEqual(r.status, 0, r.stderr);
    assert.ok(fs.existsSync(path.join(base, '.claude/state/login/t1/task')), 'T1 debe seguir abierta');
    assert.ok(fs.existsSync(path.join(base, '.claude/state/login/t2/task')), 'T2 debe seguir abierta');
  },
  'el veredicto se lee aunque la última fila del revisor sea solo una llamada a herramienta': () => {
    proyecto();
    abrirT1();
    const tr = path.join(base, 'tr-revisor.jsonl');
    fs.writeFileSync(tr, [
      JSON.stringify({ type: 'assistant', message: { content: [{ type: 'text', text: 'CAMBIOS\nFalta el borde vacío.' }] } }),
      JSON.stringify({ type: 'assistant', message: { content: [{ type: 'tool_use', name: 'Read', input: {} }] } }),
    ].join('\n') + '\n');
    const r = hook('subagent-stop', { agent_type: 'reviewer', agent_id: 'r9', agent_transcript_path: tr });
    assert.strictEqual(r.status, 0, r.stderr);
    const log = fs.readFileSync(path.join(base, '.claude/state/login/t1/log'), 'utf8');
    assert.ok(log.includes('review-changes'), log);
  },
  'el agente dueño sí puede escribir en su componente': () => {
    proyecto();
    w('.claude/state/login/t1/task', tareaT1);
    const r = escribir('worker-frontend', 'web/login/a.js');
    assert.strictEqual(r.status, 0, r.stderr);
  },
};

let fallos = 0;
for (const [nombre, prueba] of Object.entries(tests)) {
  try {
    prueba();
    console.log(`OK    ${nombre}`);
  } catch (e) {
    fallos++;
    console.log(`FALLA ${nombre}\n      ${e.message}`);
  }
}
fs.rmSync(base, { recursive: true, force: true });
console.log(fallos ? `\n${fallos} prueba(s) fallaron.` : '\nTodas las pruebas de hooks pasan.');
process.exitCode = fallos ? 1 : 0;
