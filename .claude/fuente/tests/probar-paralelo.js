// Pruebas de las tareas en paralelo (carriles feature/tN). Ejecutar desde la raíz del repo: node .claude/fuente/tests/probar-paralelo.js
// Usa el motor de la fuente (.claude/fuente/hooks/engine.js). Trabaja en un directorio temporal propio.
'use strict';
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const engine = require(path.join(__dirname, '..', 'hooks', 'engine.js'));
engine.init({ file: { architecture: 'arquitectura.md', tasks: 'tareas.md' } });

const base = path.join(os.tmpdir(), 'agent-ia-tests-paralelo');
fs.rmSync(base, { recursive: true, force: true });
fs.mkdirSync(base, { recursive: true });
process.chdir(base);

// Abre una tarea abierta (un carril) con su componente y su texto de tarea.
function lane(feature, tid, component, texto = 'prueba') {
  const id = tid.toUpperCase();
  fs.mkdirSync(`.claude/state/${feature}/${tid}`, { recursive: true });
  fs.writeFileSync(`.claude/state/${feature}/${tid}/task`,
    `feature: ${feature}\ntask: - [ ] ${id}: ${texto}\ncomponent: ${component}\n`);
}

const tests = {
  'el agente de un componente sale de la arquitectura, no de la tarea': () => {
    fs.mkdirSync('.claude/specs', { recursive: true });
    fs.writeFileSync('.claude/specs/arquitectura.md',
      '## Componentes\n- Login | Ruta: src/login | Agente: worker-frontend | Responsabilidad: formulario\n- Pagos | Ruta: src/pagos | Agente: worker-backend | Responsabilidad: cobro\n');
    assert.strictEqual(engine.archAgent('src/login'), 'worker-frontend');
    assert.strictEqual(engine.archAgent('SRC/Pagos/'), 'worker-backend');   // sin distinguir mayúsculas ni barra final
    assert.strictEqual(engine.archAgent('src/otro'), '');
  },
  'depsPending: solo cuenta las dependencias que no están [x]': () => {
    fs.mkdirSync('.claude/specs/login', { recursive: true });
    fs.writeFileSync('.claude/specs/login/tareas.md',
      '- [x] T1: a | Depende de: -\n- [ ] T2: b | Depende de: T1\n- [ ] T3: c | Depende de: T2\n');
    assert.deepStrictEqual(engine.depsPending('login', '- [ ] T2: b | Depende de: T1'), []);
    assert.deepStrictEqual(engine.depsPending('login', '- [ ] T3: c | Depende de: T2'), ['T2']);
    assert.deepStrictEqual(engine.depsPending('login', '- [ ] T1: a | Depende de: -'), []);
  },
  'un solo carril abierto: todo archivo le pertenece': () => {
    lane('login', 't1', 'src/login');
    assert.deepStrictEqual(engine.ownerOf('src/otra/a.js', engine.active()), { feature: 'login/t1' });
  },
  'dos tareas de una misma feature con carpetas distintas: cada archivo va a su carril': () => {
    lane('login', 't1', 'src/login', 'formulario');
    lane('login', 't2', 'src/pagos', 'cobro');
    const act = engine.active();
    assert.deepStrictEqual(engine.ownerOf('src/login/form.js', act), { feature: 'login/t1' });
    assert.deepStrictEqual(engine.ownerOf('src/pagos/api.js', act), { feature: 'login/t2' });
  },
  'dos features con carpetas distintas: cada archivo va a su dueño': () => {
    lane('login', 't1', 'src/login');
    lane('pagos', 't1', 'src/pagos');
    const act = engine.active();
    assert.deepStrictEqual(engine.ownerOf('src/login/form.js', act), { feature: 'login/t1' });
    assert.deepStrictEqual(engine.ownerOf('src/pagos/api.js', act), { feature: 'pagos/t1' });
  },
  'archivo fuera de las carpetas abiertas con varios carriles: se bloquea': () => {
    lane('login', 't1', 'src/login');
    lane('pagos', 't1', 'src/pagos');
    const r = engine.ownerOf('src/comun/x.js', engine.active());
    assert.strictEqual(r.error, 'none');
    assert.strictEqual(r.feature, undefined);
  },
  'carpetas que se solapan: conflicto, no se adivina': () => {
    lane('login', 't1', 'src');
    lane('pagos', 't1', 'src/pagos');
    const r = engine.ownerOf('src/pagos/api.js', engine.active());
    assert.strictEqual(r.error, 'conflict');
    assert.deepStrictEqual(r.features, ['login/t1', 'pagos/t1']);
  },
  'active() ignora las carpetas sin tarea abierta y los archivos de estado': () => {
    lane('login', 't1', 'src/login');
    fs.mkdirSync('.claude/state/pagos/t1', { recursive: true });   // sin task: no cuenta
    fs.writeFileSync('.claude/state/implementing', '');
    assert.deepStrictEqual(engine.active(), ['login/t1']);
  },
  'una tarea nueva no abre si su carpeta choca con una tarea abierta (igual, dentro o por encima)': () => {
    lane('login', 't1', 'src/login');
    const act = engine.active();
    assert.strictEqual(engine.clashOf('src/login', act), 'login/t1');        // misma carpeta
    assert.strictEqual(engine.clashOf('src/login/forms', act), 'login/t1');  // dentro de la abierta
    assert.strictEqual(engine.clashOf('src', act), 'login/t1');              // por encima de la abierta
    assert.strictEqual(engine.clashOf('src/pagos', act), '');                // carpeta distinta: sin choque
    assert.strictEqual(engine.clashOf('src/loginextra', act), '');           // prefijo sin barra: no choca
  },
  'laneOf: con varios carriles, el subagente se identifica por la línea de su tarea': () => {
    lane('login', 't1', 'src/login', 'formulario');
    lane('login', 't2', 'src/pagos', 'cobro');
    const transcript = '.claude/tr.jsonl';
    fs.writeFileSync(transcript, JSON.stringify({
      type: 'user', message: { content: 'feature: login\ntask: - [ ] T2: cobro\ncomponent: src/pagos' },
    }) + '\n');
    assert.strictEqual(engine.laneOf({ agent_transcript_path: transcript }, engine.active()), 'login/t2');
    assert.strictEqual(engine.laneOf({}, engine.active()), '');   // sin transcript: no se adivina
  },
};

let fallos = 0;
for (const [nombre, prueba] of Object.entries(tests)) {
  fs.rmSync('.claude', { recursive: true, force: true });   // cada prueba empieza sin estado previo
  try {
    prueba();
    console.log(`OK    ${nombre}`);
  } catch (e) {
    fallos++;
    console.log(`FALLA ${nombre}\n      ${e.message}`);
  }
}
process.chdir(__dirname);
fs.rmSync(base, { recursive: true, force: true });
console.log(fallos ? `\n${fallos} prueba(s) fallaron.` : '\nTodas las pruebas pasan.');
process.exitCode = fallos ? 1 : 0;
