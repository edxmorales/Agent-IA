#!/usr/bin/env node
// The harness engine: one Node script for every hook and user command, in any language and on any OS.
// Names and messages come from .claude/locale.json, which the installer writes for the project's language.
//   engine.js pre | bash | handback | post | subagent-stop | stop | prompt | expand   (hooks; JSON on stdin)
//   engine.js approve <feature|architecture> | change <feature|architecture> | reset [feature|feature/tN]  (user-only commands)
//   engine.js status [feature] | verify | validate <feature>
// State in .claude/state/ (git-ignored). Each open task is a "lane": <feature>/<tN>, with its own folder,
// so tasks of the same feature can run in parallel when their component folders don't overlap:
//   <feature>/<tN>/task      feature + task + component. The orchestrator writes it; `pre` validates it.
//   <feature>/<tN>/log       one event per line, written only here. Emptied when the task starts.
//   <feature>/<tN>/touched   files the worker edited in that lane (the reviewer reads it)
//   implementing             present while the implement command is the user's latest prompt
//   arch-unlock              created by the change command; expires after 24 h
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const { spawnSync } = require('child_process');

const MIN_CLAUDE = [2, 1, 295];   // first version with onFailure, which blocks edits if a hook can't start
const ROUNDS = 3, STOP_BLOCKS = 5, HELPER_BLOCKS = 3, UNLOCK_MS = 24 * 3600 * 1000, STALL_MIN = 15;   // status warns after 15 min without activity
const S = '.claude/state', I = `${S}/implementing`, M = `${S}/arch-unlock`;
const SPECS = '.claude/specs';
const NAME = /^[a-z0-9][a-z0-9-]*$/;
const WORKERS = ['worker', 'worker-frontend', 'worker-backend', 'qa'];   // agents that write application code, one per component owner
const isWorker = x => WORKERS.includes(x);
const SPEC_WRITERS = { analista: ['preguntas.md'], disenador: ['diseno.md'] };   // the only specs these agents may write
const TASK_RE = /^\.claude\/state\/([a-z0-9][a-z0-9-]*)\/(t[0-9]+)\/task$/;   // a lane's task file, written by the orchestrator
const taskOf = k => `${S}/${k}/task`, logOf = k => `${S}/${k}/log`, touchOf = k => `${S}/${k}/touched`;
const featOf = k => k.split('/')[0];   // feature part of a lane key
let L;   // the locale, loaded in main()

// Messages added for parallel lanes. locale.json wins if it has the same key.
const EXTRA = {
  taskNeedsComponent: "Agent-IA: .claude/state/<feature>/<tN>/task necesita una línea 'component: <ruta de la carpeta del componente>'.",
  ownerConflict: 'Agent-IA: {path} cae en la carpeta de más de una tarea abierta ({features}). Espera a que una termine antes de tocar ese archivo.',
  ownerNone: 'Agent-IA: {path} no pertenece a ninguna tarea abierta ({features}). Revisa la línea component de la tarea.',
  agentNotOwner: 'Agent-IA: la tarea {feature} la hace {owner}, no {agent}. El agente sale de la arquitectura.',
  taskNeedsAgent: 'Agent-IA: el componente «{component}» no tiene un agente de código en la arquitectura aprobada. Falta una línea «| Ruta: {component} | Agente: worker-frontend, worker-backend o qa |» en specs/arquitectura.md, o el componente de la tarea está mal escrito. Corrige la arquitectura con {change} {arch} y {approve} {arch}, o corrige la tarea.',
  depOpen: 'Agent-IA: la tarea depende de {dep}, que aún no está marcada [x]. Espera a que termine: el panel muestra su estado y su motivo. No hay que hacer nada más; la cola retoma esta tarea cuando se libere.',
  taskIdMismatch: 'Agent-IA: la carpeta de la tarea no coincide con su número (T1, T2…).',
  laneConflict: 'Agent-IA: esa carpeta de componente ya la usa la tarea abierta {lane}. Espera a que termine (el panel muestra su estado). No hay que hacer nada más: la cola retoma esta tarea cuando se libere la carpeta.',
  fileConflict: 'Agent-IA: la tarea abierta {lane} ya declara uno de estos mismos archivos (Archivos:). Espera a que termine (el panel muestra su estado), o, si esta tarea necesita ese archivo después, añade Depende de: <esa tarea> en tareas.md.',
  featureMissing: 'Agent-IA: no se pudo saber a qué tarea pertenece este subagente. Revisa .claude/state/<feature>/<tN>/log.',
  resetAmbiguous: 'Agent-IA: hay varias tareas abiertas ({features}). Indica cuál soltar con el botón «Soltar tarea».',
};

function say(fd, msg) { fs.writeSync(fd, `${msg}\n`); }
function t(key, vars = {}) {
  const c = L.cmd;
  const all = {
    approve: `/${c.approve}`, change: `/${c.change}`, reset: `/${c['reset-task']}`, implement: `/${c.implement}`,
    analyze: `/${c.analyze}`, arch: L.word.architecture, tasksFile: L.file.tasks, ...vars,
  };
  const msg = L.msg[key] ?? EXTRA[key] ?? key;
  return msg.replace(/\{(\w+)\}/g, (m, k) => (k in all ? all[k] : m));
}
function die(msg) {   // PreToolUse: deny the call. Stop/SubagentStop: keep working.
  say(1, msg);   // Claude Code ignores a block with empty stdout if stderr mentions a missing file
  say(2, msg);
  process.exit(2);
}
function warn(msg) { say(1, JSON.stringify({ systemMessage: msg })); process.exit(0); }
function read(f) { try { return fs.readFileSync(f, 'utf8'); } catch { return ''; } }
function nocr(f) { return read(f).replace(/\r/g, ''); }   // hashes and line matches ignore Windows line endings
function lines(text) { return text.split('\n'); }
function sha(text) { return crypto.createHash('sha256').update(text).digest('hex'); }
function exists(f) { return fs.existsSync(f); }
function rm(f) { fs.rmSync(f, { force: true }); }

// Open lanes ("feature/tN") with a task file, sorted. Files like implementing and arch-unlock are ignored.
function active() {
  if (!exists(S)) return [];
  const out = [];
  for (const f of fs.readdirSync(S, { withFileTypes: true }).filter(e => e.isDirectory())) {
    for (const d of fs.readdirSync(`${S}/${f.name}`, { withFileTypes: true }).filter(e => e.isDirectory())) {
      if (exists(taskOf(`${f.name}/${d.name}`))) out.push(`${f.name}/${d.name}`);
    }
  }
  return out.sort();
}
function field(k, name) {
  const hit = lines(nocr(taskOf(k))).find(l => l.startsWith(`${name}: `));
  return hit ? hit.slice(name.length + 2) : '';
}
function logLines(k) { return lines(nocr(logOf(k))).filter(Boolean); }
function note(k, event) { fs.mkdirSync(`${S}/${k}`, { recursive: true }); fs.appendFileSync(logOf(k), `${event}\n`); }
function noteAll(event) { active().forEach(k => note(k, event)); }
function count(k, event) { return logLines(k).filter(l => l === event).length; }
function docs(k) { return logLines(k).filter(l => l.startsWith('docs ')).length; }
function streak(k) {
  const l = logLines(k);
  let n = 0;
  while (n < l.length && l[l.length - 1 - n] === 'stop-block') n++;
  return n;
}
function touchedAny(k) { return read(touchOf(k)).trim() !== ''; }
function envFile() { return `.claude/steering/${L.file.env}`; }
// Context7 is optional unless the line is exactly CONTEXT7=obligatorio (or CONTEXT7=required). A typo leaves it optional.
function docsRequired() { return lines(nocr(envFile())).map(l => l.trim()).some(l => l === 'CONTEXT7=obligatorio' || l === 'CONTEXT7=required'); }
function docsOptional() { return !docsRequired(); }
function docsOk(k) { return docsOptional() || docs(k) > 0; }

function archPath() { return `${SPECS}/${L.file.architecture}`; }
function archOkPath() { return `${SPECS}/${L.file.archApproved}`; }
function archCurrent() { return exists(archPath()) && lines(nocr(archOkPath())).includes(`sha256: ${sha(nocr(archPath()))}`); }
function unlocked() { try { return Date.now() - fs.statSync(M).mtimeMs < UNLOCK_MS; } catch { return false; } }
function key(file) { return file.replace(/\.md$/, ''); }
function specPath(f, file) { return `${SPECS}/${f}/${file}`; }
function shaDoc(f, file) { return sha(nocr(specPath(f, file))); }
function shaTasks(f) { return sha(nocr(specPath(f, L.file.tasks)).replace(/^- \[[xX]\]/gm, '- [ ]')); }   // checkboxes don't count
// El diseño es opcional: si existe diseno.md, su huella debe estar aprobada; si no existe, no se exige.
function conDiseno(f) { return exists(specPath(f, L.file.design)); }
function approved(f) {
  const a = lines(nocr(specPath(f, L.file.approved)));
  return a.includes(`${key(L.file.requirements)}: ${shaDoc(f, L.file.requirements)}`)
    && (!conDiseno(f) || a.includes(`${key(L.file.design)}: ${shaDoc(f, L.file.design)}`))
    && a.includes(`${key(L.file.tasks)}: ${shaTasks(f)}`);
}
// Runs TEST_CMD through the OS shell. Returns the failure tail, or null when it passes.
function tests() {
  const hit = lines(nocr(envFile())).find(l => l.startsWith('TEST_CMD='));
  const cmd = hit ? hit.slice('TEST_CMD='.length).trim() : '';
  if (!cmd) return null;
  const r = spawnSync(cmd, { shell: true, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 1 << 26 });
  if (r.status === 0) return null;
  return lines(`${r.stdout || ''}${r.stderr || ''}${r.error ? r.error.message : ''}`.trimEnd()).slice(-20).join('\n');
}
// PRUEBAS=tarea (por defecto): las pruebas corren antes de marcar cada tarea.
// PRUEBAS=fin: el revisor marca la tarea sin pruebas; las pruebas corren al final con /validar.
function porTarea() {
  const hit = lines(nocr(envFile())).find(l => l.startsWith('PRUEBAS='));
  return !hit || hit.slice('PRUEBAS='.length).trim() !== 'fin';
}
// Corre TEST_CMD una vez y deja el resultado en la feature. No marca ni bloquea nada.
function validate(f) {
  if (!NAME.test(f || '')) { say(1, 'Uso: validate <feature>'); return; }
  const hit = lines(nocr(envFile())).find(l => l.startsWith('TEST_CMD='));
  const cmd = hit ? hit.slice('TEST_CMD='.length).trim() : '';
  if (!cmd) { say(1, 'Sin TEST_CMD: no hay pruebas que correr.'); return; }
  const failure = tests();
  const resultado = failure === null ? 'PASAN' : `FALLAN\n${failure}`;
  fs.mkdirSync(`${SPECS}/${f}`, { recursive: true });
  fs.writeFileSync(`${SPECS}/${f}/validacion.md`, `# Validacion: ${f}\n\nFecha: ${new Date().toISOString()}\nTEST_CMD: ${cmd}\nResultado: ${resultado}\n`);
  say(1, `Validacion de ${f}: ${failure === null ? 'pasan' : 'fallan'}. Detalle en ${SPECS}/${f}/validacion.md`);
}
// Cerrada = aprobada con specs al día, todas sus tareas [x], sin carriles abiertos y con cerrada.md.
// Un cambio posterior en specs o en tareas la deja abierta otra vez (approved() cambia).
function isClosed(f) {
  if (!exists(`${SPECS}/${f}/cerrada.md`) || !exists(specPath(f, L.file.approved)) || !approved(f)) return false;
  if (active().some(k => featOf(k) === f)) return false;
  return !/^- \[ \]/m.test(nocr(specPath(f, L.file.tasks)));
}
// Estado de cada requisito (R#) según las tareas que lo cubren ("Cubre: R1, R2"):
// entregado = feature cerrada y todas sus tareas [x]; hecho = tareas [x] sin cerrar la feature;
// en curso = alguna tarea abierta con carril; pendiente = resto.
function reqLines(f) {
  const ids = [...new Set(nocr(specPath(f, L.file.requirements)).match(/\bR\d+\b/g) || [])]
    .sort((a, b) => parseInt(a.slice(1), 10) - parseInt(b.slice(1), 10));
  const tasks = lines(nocr(specPath(f, L.file.tasks))).filter(l => /^- \[[ xX]\]/.test(l));
  const lanes = active().filter(k => featOf(k) === f).map(k => field(k, 'task'));
  return ids.map(id => {
    const mine = tasks.filter(l => (/Cubre:\s*([^|]*)/.exec(l) || [, ''])[1].match(/\bR\d+\b/g)?.includes(id));
    let state = 'pendiente';
    if (!mine.length) state = 'sin tareas';
    else if (mine.every(l => /^- \[[xX]\]/.test(l))) state = isClosed(f) ? 'entregado' : 'hecho, falta cerrar';
    else if (mine.some(l => !/^- \[[xX]\]/.test(l) && lanes.some(t => t.includes(`${/T\d+/.exec(l)?.[0]}:`)))) state = 'en curso';
    return `  ${id}: ${state}`;
  });
}
// Por qué una tarea abierta no avanza y el paso exacto siguiente. Mismas reglas que el bucle de /implementar.
function blockInfo(k) {
  const lane = k.split('/')[1], reset = '«Soltar tarea»', feature = featOf(k);
  if (count(k, 'checkoff-failed') > 0) return t('bCheckoff', { reset });
  if (count(k, 'worker-block') > HELPER_BLOCKS && (!docsOk(k) || !touchedAny(k))) return t('bWorker', { reset, feature });
  if (count(k, 'review-changes') >= ROUNDS) return t('bRounds', { max: ROUNDS, lane, log: logOf(k), feature, reset });
  if (streak(k) >= STOP_BLOCKS) return t('bStop', { feature, reset });
  return t('bRunning', { rounds: count(k, 'review-changes'), max: ROUNDS, feature });
}
// Solo lo ejecuta el comando /confirmar, que el modelo no puede invocar. Marca [x] una tarea abierta cuando el
// usuario confirma que sus pruebas manuales pasaron, y las automáticas (TEST_CMD, si hay) siguen en verde.
// Es la vía para una tarea que el revisor no dejó registrada, sin editar tareas.md a mano.
function confirmTask(f, id, manual) {
  if (!NAME.test(f || '') || !/^T\d+$/i.test(id || '')) { say(1, 'Uso: confirm <feature> <T#> <si|no>'); return; }
  const tf = specPath(f, L.file.tasks);
  const rows = read(tf).split('\n');
  const i = rows.findIndex(l => new RegExp(`^- \\[ \\] ${id}:`, 'i').test(l.replace(/\r$/, '')));
  if (i < 0) { say(1, `${f}: ${id} no está abierta en tareas.md.`); return; }
  if (!approved(f)) { say(1, t('closeNotApproved', { feature: f })); return; }
  if (manual !== 'si') { say(1, `${f} ${id}: no se marca. Confirma con «si» solo si las pruebas manuales pasaron.`); return; }
  const failure = porTarea() ? tests() : null;
  if (failure !== null) { say(1, `${f} ${id}: las pruebas automáticas fallan. No se marca.\n${failure}`); return; }
  rows[i] = rows[i].replace(/^- \[ \]/, '- [x]');
  fs.writeFileSync(`${tf}.tmp`, rows.join('\n'));
  fs.renameSync(`${tf}.tmp`, tf);
  say(1, `${f} ${id}: marcada [x] tras la confirmación manual.`);
}

// Solo lo ejecuta el comando /reabrir, que el modelo no puede invocar. Vuelve a abrir una tarea marcada [x]
// (por ejemplo, una que quedó marcada sin código). No borra nada más, y no se puede si su carril está abierto.
function reopenTask(f, id) {
  if (!NAME.test(f || '') || !/^T\d+$/i.test(id || '')) { say(1, 'Uso: reopen <feature> <T#>'); return; }
  if (active().some(k => featOf(k) === f && new RegExp(`^- \\[ \\] ${id}:`, 'i').test(field(k, 'task') || ''))) { say(1, `${f} ${id}: tiene un carril abierto. Suéltalo con «Soltar tarea» primero.`); return; }
  const tf = specPath(f, L.file.tasks);
  const rows = read(tf).split('\n');
  const i = rows.findIndex(l => new RegExp(`^- \\[[xX]\\] ${id}:`, 'i').test(l.replace(/\r$/, '')));
  if (i < 0) { say(1, `${f}: ${id} no está marcada [x] en tareas.md.`); return; }
  rows[i] = rows[i].replace(/^- \[[xX]\]/, '- [ ]');
  fs.writeFileSync(`${tf}.tmp`, rows.join('\n'));
  fs.renameSync(`${tf}.tmp`, tf);
  say(1, `${f} ${id}: vuelve a estar abierta. Pide implementar ${f} para hacerla.`);
}

// Solo lo ejecuta el comando /cerrar, que el modelo no puede invocar. Pruebas automáticas (TEST_CMD, si hay),
// pruebas manuales y despliegue deben confirmarse con «si». Escribe cerrada.md solo si todo cuadra.
function close(f, automaticas, manuales, despliegue) {
  if (!NAME.test(f || '')) { say(1, t('closeUsage')); return; }
  if (!exists(specPath(f, L.file.approved)) || !approved(f)) { say(1, t('closeNotApproved', { feature: f })); return; }
  if (active().some(k => featOf(k) === f)) { say(1, t('closeBusy', { feature: f, reset: `/${L.cmd['reset-task']} ${f}` })); return; }
  const open = (nocr(specPath(f, L.file.tasks)).match(/^- \[ \]/gm) || []).length;
  if (open) { say(1, t('closeOpen', { feature: f, n: open })); return; }
  if (!['si', 'no-aplica'].includes(automaticas)) { say(1, t('closeAuto', { feature: f })); return; }
  const hit = lines(nocr(envFile())).find(l => l.startsWith('TEST_CMD='));
  const cmd = hit ? hit.slice('TEST_CMD='.length).trim() : '';
  const failure = cmd ? tests() : null;
  if (failure !== null) { say(1, t('closeTestsFail', { feature: f, failure })); return; }
  // «si» confirma el paso; «no-aplica» lo deja escrito como no aplicable. Así nunca se pide evidencia imposible.
  const estado = v => (v === 'si' ? 'confirmado' : v === 'no-aplica' ? 'no aplica' : null);
  const manualesTxt = estado(manuales), despliegueTxt = estado(despliegue);
  if (!manualesTxt) { say(1, t('closeManual', { feature: f })); return; }
  if (!despliegueTxt) { say(1, t('closeDeploy', { feature: f })); return; }
  fs.writeFileSync(`${SPECS}/${f}/cerrada.md`, `# Cerrada: ${f}\n\nFecha: ${new Date().toISOString()}\nPruebas automaticas: ${cmd ? `${cmd} (pasan)` : 'sin TEST_CMD'}\nPruebas manuales: ${manualesTxt}\nDespliegue: ${despliegueTxt}\n`);
  aprender('cerrada', { feature: f });
  say(1, t('closed', { feature: f, path: `${SPECS}/${f}/cerrada.md` }));
}

// Project-relative path with forward slashes; empty when outside the project. `p` lets the tests use path.win32.
function relPath(f, roots, p = path) {
  for (const root of roots) {
    const x = p.relative(root, p.resolve(root, f));
    if (x && x !== '..' && !x.startsWith(`..${p.sep}`) && !p.isAbsolute(x)) return x.split(p.sep).join('/');
  }
  return '';
}
function stdinJson() { return JSON.parse(fs.readFileSync(0, 'utf8') || '{}'); }
function joined(input, k) { return [input[k], ...(input.edits || []).map(e => e[k])].filter(x => x != null).join('\n'); }
function boxLines(text) { return lines(text).filter(l => /\[x\]/i.test(l)).length; }

// Agent that owns a component, read from the architecture ("| Ruta: <carpeta> | Agente: <agente>").
// The task doesn't repeat it, so the two can't disagree.
function norm(p) { return p.replace(/\\/g, '/').replace(/\/+$/, '').toLowerCase(); }
function archAgent(component) {
  const c = norm(component || '');
  if (!c) return '';
  for (const line of lines(nocr(archPath()))) {
    const m = /\|\s*Ruta:\s*([^|]+?)\s*\|\s*Agente:\s*([^|\s]+)/i.exec(line);
    if (m && norm(m[1]) === c) return m[2];
  }
  return '';
}
// Dependencies of a task ("Depende de: T1, T2") that aren't [x] yet in the feature's tareas.md.
function depsPending(feature, task) {
  const dm = /Depende de: ([^|]*)/.exec(task);
  const deps = dm ? dm[1].split(',').map(s => s.trim()).filter(s => /^T\d+$/.test(s)) : [];
  const tt = lines(nocr(specPath(feature, L.file.tasks)));
  return deps.filter(dep => !tt.some(x => x.startsWith(`- [x] ${dep}:`) || x.startsWith(`- [X] ${dep}:`)));
}

// The open lane whose component folder is the same as, inside, or around `component`. '' when none.
function clashOf(component, act) {
  const comp = norm(component || '');
  if (!comp) return '';
  return act.find(k => {
    const c = norm(field(k, 'component'));
    return c && (c === comp || c.startsWith(`${comp}/`) || comp.startsWith(`${c}/`));
  }) || '';
}

// Files a task line declares ("Archivos: a.ts, b.ts"). Empty when the line has none, as in features made before this field.
function filesOf(taskLine) {
  const am = /Archivos: ([^|]*)/.exec(taskLine || '');
  return am ? am[1].split(',').map(s => s.trim().replace(/`/g, '')).filter(s => s && s !== '-').map(norm) : [];
}
// The open lane whose declared files share a file or a folder with `files`. '' when none.
function fileClashOf(files, act) {
  return act.find(k => filesOf(field(k, 'task')).some(o => files.some(f => f === o || f.startsWith(`${o}/`) || o.startsWith(`${f}/`)))) || '';
}

// Which open lane owns a file: the one whose component folder contains it. With a single open lane,
// every file belongs to it. Overlapping folders are blocked, not guessed.
function ownerOf(rel, act) {
  const r = rel.toLowerCase();
  const hits = act.filter(k => {
    const c = norm(field(k, 'component'));
    return c && (r === c || r.startsWith(`${c}/`));
  });
  if (hits.length === 1) return { feature: hits[0] };
  if (hits.length > 1) return { error: 'conflict', features: hits };
  if (act.length === 1) return { feature: act[0] };
  return { error: 'none', features: act };
}

// Which lane a subagent belongs to. With one open lane it's that one. With several, the subagent's first
// prompt must contain the lane's own task line (the orchestrator pastes it there).
function firstUserText(p) {
  if (!p) return '';
  for (const row of lines(read(p)).filter(Boolean)) {
    let r;
    try { r = JSON.parse(row); } catch { continue; }
    if (r.type !== 'user') continue;
    const c = (r.message || {}).content;
    return typeof c === 'string' ? c : (c || []).filter(x => x.type === 'text').map(x => x.text).join('\n');
  }
  return '';
}
function laneOf(data, act = active()) {
  if (act.length === 1) return act[0];
  const text = firstUserText(data.agent_transcript_path);
  const exacta = act.find(k => { const tl = field(k, 'task'); return tl !== '' && text.includes(tl); });
  if (exacta) return exacta;
  // Fallback: the prompt paraphrased the line but kept the task id (T15:) and the feature name.
  const por = act.filter(k => {
    const id = /\bT\d+\b/.exec(field(k, 'task'))?.[0];
    return id && new RegExp(`\\b${id}:`).test(text) && text.includes(featOf(k));
  });
  return por.length === 1 ? por[0] : '';
}

// Modo ligero (steering/comandos.env: MODO=ligero). Sin carriles, revisor ni bucle: la sesión principal escribe
// código dentro de una feature aprobada con tareas abiertas y dentro de un componente de la arquitectura.
function modoLigero() { return lines(nocr(envFile())).some(l => l.trim() === 'MODO=ligero'); }
function featuresConTareas() {
  if (!exists(SPECS)) return [];
  return fs.readdirSync(SPECS, { withFileTypes: true })
    .filter(e => e.isDirectory() && NAME.test(e.name))
    .map(e => e.name)
    .filter(f => /^- \[ \] T\d+:/m.test(nocr(specPath(f, L.file.tasks))) && approved(f));
}
function rutasArquitectura() {
  return lines(nocr(archPath())).map(l => /\|\s*Ruta:\s*([^|]+?)\s*\|/i.exec(l)).filter(Boolean).map(m => norm(m[1]));
}
function codigoLigero(rel, agent) {
  if (agent && !isWorker(agent)) die(t('workerOnly'));   // reviewer, analista y demás no escriben código
  if (!archCurrent() || exists(M)) die(t('archNotOk'));
  const abiertas = featuresConTareas();
  if (!abiertas.length) die(t('noTask'));
  const r = norm(rel);
  if (!rutasArquitectura().some(ruta => r === ruta || r.startsWith(`${ruta}/`))) die(t('ownerNone', { path: rel, features: abiertas.join(', ') }));
}

function pre() {
  const data = stdinJson();
  const input = data.tool_input || {}, agent = data.agent_type || '', tool = data.tool_name || '';
  const f = input.file_path || input.notebook_path || '';
  const sub = ['reviewer', 'helper', 'analista', 'disenador', ...WORKERS].includes(agent);
  if (!f) return;
  const rel = relPath(f, [process.env.CLAUDE_PROJECT_DIR || process.cwd(), process.cwd()]);
  if (!rel) return;   // outside the project (memory, scratch): not the harness's business
  const m = rel.toLowerCase();   // macOS and Windows disks ignore case, so .CLAUDE/Hooks is the same folder
  const name = x => x.toLowerCase();
  const fl = L.file;

  if (m === name(archPath())) {
    if (sub) die(t('archHelper'));
    if (!exists(archOkPath())) return;   // unapproved draft: the analyze command writes it freely
    if (unlocked()) return;
    die(t(exists(M) ? 'archExpired' : 'archLocked'));
  }
  const tm = TASK_RE.exec(m);
  if (tm) {
    const feature = tm[1], lane = `${feature}/${tm[2]}`;
    if (sub) die(t('taskHelper'));
    if (exists(taskOf(lane))) die(t('taskOpen', { task: field(lane, 'task') }));
    if (tool !== 'Write') die(t('taskWrite'));
    if (!archCurrent() || exists(M)) die(t('archNotOk'));
    const l = lines((input.content || '').replace(/\r/g, ''));
    const get = k => { const h = l.find(x => x.startsWith(`${k}: `)); return h ? h.slice(k.length + 2) : ''; };
    const task = get('task');
    if (!NAME.test(feature) || get('feature') !== feature) die(t('taskNeedsFeature'));
    if (!get('component')) die(t('taskNeedsComponent'));
    const agente = get('agente');
    if (!['worker-frontend', 'worker-backend', 'qa'].includes(agente)) die(t('taskNeedsAgent', { component: get('component') }));
    const id = /^- \[ \] (T\d+):/i.exec(task);
    if (!id || id[1].toLowerCase() !== tm[2]) die(t('taskIdMismatch'));
    // Two open tasks can't work on the same component folder: the second would only fail on its first write.
    const choca = clashOf(get('component'), active());
    if (choca) die(t('laneConflict', { lane: choca }));
    // Two open tasks can't declare the same file: they would edit it at the same time.
    const choqueArchivo = fileClashOf(filesOf(task), active());
    if (choqueArchivo) die(t('fileConflict', { lane: choqueArchivo }));
    if (!approved(feature)) die(t('featureNotOk', { feature }));
    if (!task.startsWith('- [ ] ')) die(t('taskNotOpen'));
    const tasksText = lines(nocr(specPath(feature, fl.tasks)));
    if (!tasksText.includes(task)) die(t('taskNotFound', { path: specPath(feature, fl.tasks) }));
    // "Depende de: T1, T2" must be finished ([x]) before this task can start. "-" means none.
    const open = depsPending(feature, task);
    if (open.length) die(t('depOpen', { dep: open.join(', ') }));
    fs.mkdirSync(`${S}/${lane}`, { recursive: true });
    fs.writeFileSync(logOf(lane), '');   // new attempt, clean slate: rounds, blocks and docs reads start at zero
    fs.writeFileSync(touchOf(lane), '');
    return;
  }
  const specParts = m.startsWith(`${SPECS}/`) ? m.slice(SPECS.length + 1).split('/') : [];
  if (m.startsWith(`${S}/`) || m === name(archOkPath()) || (specParts.length === 2 && specParts[1] === name(fl.approved))) {
    die(t('stateLocked', { path: rel }));
  }
  if (m === '.mcp.json' || m === name(envFile()) || ['.claude/settings.json', '.claude/settings.local.json', '.claude/locale.json', '.claude/version'].includes(m)
    || /^\.claude\/(hooks|agents|commands)\//.test(m)) {
    die(t('engineLocked', { path: rel }));
  }
  if (specParts.length === 2 && specParts[1] === name(fl.tasks)) {
    if (sub) die(t('specsHelper'));
    const next = joined(input, 'content') + (input.new_string != null || input.edits ? `\n${joined(input, 'new_string')}` : '');
    const prev = tool === 'Write' ? read(f) : joined(input, 'old_string');
    if (/(^|- )\[[^\] xX]\]/m.test(next)) die(t('boxBad'));
    if (boxLines(next) > boxLines(prev)) die(t('boxByHand'));
    return;
  }
  if (specParts.length === 2 && (SPEC_WRITERS[agent] || []).includes(specParts[1])) return;   // design and analysis documents
  if (m.startsWith('.claude/') || m === 'claude.md') {
    if (sub) die(t('subagentEdit'));
    return;
  }

  // Everything else is application code.
  if (modoLigero()) return codigoLigero(rel, agent);
  if (!isWorker(agent)) die(t('workerOnly'));
  const act = active();
  if (!act.length) die(t('noTask'));
  if (!archCurrent() || exists(M)) die(t('archNotOk'));
  const own = ownerOf(rel, act);
  if (own.error === 'conflict') die(t('ownerConflict', { path: rel, features: own.features.join(', ') }));
  if (!own.feature) die(t('ownerNone', { path: rel, features: own.features.join(', ') }));
  const lane = own.feature;
  const owner = field(lane, 'agente');
  if (owner !== agent) die(t('agentNotOwner', { feature: lane, owner, agent }));
  if (!approved(featOf(lane))) die(t('featureNotOk', { feature: featOf(lane) }));
  if (!docsOk(lane)) die(t('researchFirst'));
  if (!lines(read(touchOf(lane))).includes(rel)) fs.appendFileSync(touchOf(lane), `${rel}\n`);
}

// Written by the UserPromptSubmit hook when the user types one of the user-only commands. Expires after 10 min.
const USER_CMD = { aprobar: 'approve', reabrir: 'reopen', confirmar: 'confirm', cerrar: 'close', 'reset-tarea': 'reset' };
// Botones de AskUserQuestion que cuentan como decisión del usuario (sin escribir comandos). El resultado de la
// herramienta solo lo produce la interfaz al hacer clic, así que el modelo no puede fabricarlo.
const BOTONES = { Aprobar: 'approve', Confirmar: 'confirm', Cerrar: 'close', Reabrir: 'reopen', 'Soltar tarea': 'reset' };
// PostToolUse de AskUserQuestion: si el usuario hizo clic en un botón de decisión, deja la misma marca que un comando escrito.
function answer() {
  const resp = stdinJson().tool_response;
  const texto = typeof resp === 'string' ? resp : JSON.stringify(resp || {});
  for (const [label, step] of Object.entries(BOTONES)) {
    if (new RegExp(`[=:]\\s*"${label}"`).test(texto)) {
      fs.mkdirSync(S, { recursive: true });
      fs.writeFileSync(userCmdFile(), JSON.stringify({ step, at: Date.now() }));
      return;
    }
  }
}
const userCmdFile = () => `${S}/user-command`;
function userCommandOpen(step) {
  try {
    const d = JSON.parse(fs.readFileSync(userCmdFile(), 'utf8'));
    return d.step === step && Date.now() - d.at < 10 * 60 * 1000;
  } catch { return false; }
}

function shellGuard() {   // PreToolUse on Bash, PowerShell and Monitor
  const cmd = (stdinJson().tool_input || {}).command || '';
  // Read-only engine commands (verify, status) only read state: one command, no redirections or chaining.
  // panel solo escribe su propio .claude/state/panel.html, con contenido que genera el motor: no es una escritura libre.
  if (/^\s*node\s+\.claude[\\/]hooks[\\/]engine\.js\s+(verify|status|lecciones|panel)(\s+[a-z0-9-]+)?\s*$/i.test(cmd)) return;
  // The user-only commands (/reabrir, /confirmar, /cerrar, /reset-tarea) run their engine step through Bash. Allowed
  // only when the user's own prompt started that command, a few minutes ago, and the step is that same one.
  const userStep = (/^\s*node\s+\.claude[\\/]hooks[\\/]engine\.js\s+(approve|reopen|confirm|close|reset)(\s+[^;&|<>\n]+)?\s*$/i.exec(cmd) || [])[1];
  if (userStep && userCommandOpen(userStep)) return;
  const esc = x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const names = [L.file.approved, L.file.archApproved, L.file.env, 'locale.json'].map(esc).join('|');
  // ponytail: a speed bump against shell writes to protected files, not a sandbox. For a hard
  // boundary, enable Claude Code's sandbox with permissions.deny rules on the same paths.
  const guarded = new RegExp(`\\.claude[\\\\/]+(state|hooks|agents|commands)|${names}|settings(\\.local)?\\.json|\\.mcp\\.json`, 'i');
  const writes = /(^|[^0-9&])>|sed +-i|\b(tee|rm|mv|cp|touch|ln|truncate|chmod|dd|install|del|erase|rd|rmdir|ren|copy|move|mklink|ni|sc|ac|ri|set-content|add-content|out-file|remove-item|move-item|copy-item|new-item|rename-item|clear-content|set-item|invoke-webrequest)\b/i;
  const interpreters = /\b(perl|python3?|py|node|ruby|bash|sh|pwsh|powershell|cmd)\b/i;   // only in the same step, so `node --version; cat x` passes
  if ((guarded.test(cmd) && writes.test(cmd)) || cmd.split(/[;&|\n]+/).some(s => guarded.test(s) && interpreters.test(s))) die(t('shellBlocked'));
}

function post() {   // PostToolUse (fires only on success) on Context7 tools: record the worker's docs reads
  const data = stdinJson();
  const act = active();
  if (!act.length || !isWorker(data.agent_type)) return;
  if (/resolve/.test(data.tool_name || '')) return;   // resolving an ID isn't reading docs
  const k = laneOf(data, act);
  (k ? [k] : act).forEach(x => note(x, `docs ${data.tool_name}`));   // ambiguous: credit every open lane
}

function checkOff(k) {
  const task = field(k, 'task'), tf = specPath(featOf(k), L.file.tasks);
  let hit = false;
  const out = read(tf).split('\n').map(l => {
    if (hit || l.replace(/\r$/, '') !== task) return l;
    hit = true;
    return l.replace(/^- \[ \]/, '- [x]');   // keeps the line's own ending, LF or CRLF
  }).join('\n');
  if (!hit) { note(k, 'checkoff-failed'); return; }
  fs.writeFileSync(`${tf}.tmp`, out);
  fs.renameSync(`${tf}.tmp`, tf);
  rm(taskOf(k));
  rm(touchOf(k));
}

// The reviewer's verdict. Refusals are limited so a confused reviewer can't trap the session.
// Both languages' words count, because the language setting can make the reviewer translate its first word.
function judge(k, message) {
  const refuse = msg => { note(k, 'reviewer-block'); aprender('rechazo-revisor', { task: k }); if (count(k, 'reviewer-block') <= HELPER_BLOCKS) die(msg); };
  const first = (message || '').split('\n').find(l => l.trim()) || '';
  // Case and accents don't matter: «Aprobada», «APROBADA.» and «aprobádo» all count.
  const verdict = first.trim().split(/\s+/)[0].normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/[^A-Z]/g, '');
  if (verdict === 'CHANGES' || verdict === 'CAMBIOS') { note(k, 'review-changes'); aprender('cambios', { task: k, ronda: count(k, 'review-changes') }); return; }
  if (verdict !== 'APPROVED' && verdict !== 'APROBADA' && verdict !== 'APROBADO') return refuse(t('verdictWord'));
  if (!touchedAny(k)) return refuse(t('nothingToApprove'));
  const failure = porTarea() ? tests() : null;   // PRUEBAS=fin: las pruebas corren en /validar
  if (failure !== null) return refuse(t('testsFail', { failure }));
  aprender('aprobada', { task: k, rondas: count(k, 'review-changes') });
  note(k, 'review-approved');
  checkOff(k);
}

// In auto mode a subagent reports through the SubagentHandback tool, not its closing text.
function handback() {
  const data = stdinJson();
  const act = active();
  if (!act.length) return;
  const k = laneOf(data, act);
  if (!k) return;   // can't tell which task this report belongs to; the subagent-stop hook may still catch it
  if (isWorker(data.agent_type)) return checkWorker(k);
  if (data.agent_type !== 'reviewer') return;
  judge(k, (data.tool_input || {}).message);
  note(k, `judged ${data.agent_id}`);
}

function checkWorker(k) {
  const problem = !docsOk(k) ? t('workerNoDocs') : touchedAny(k) ? '' : t('workerNoEdits');
  if (!problem) return;
  note(k, 'worker-block');
  if (count(k, 'worker-block') <= HELPER_BLOCKS) die(problem);
  // otherwise let the worker out with the task open; `stop` tells the user why
}

// The reviewer's closing text. SubagentStop doesn't always carry last_assistant_message, so when it's
// missing the text comes from the subagent's own transcript (agent_transcript_path), never the session's.
function closingText(data) {
  if (typeof data.last_assistant_message === 'string' && data.last_assistant_message.trim()) return data.last_assistant_message;
  if (!data.agent_transcript_path) return '';
  const rows = lines(read(data.agent_transcript_path)).filter(Boolean);
  for (let i = rows.length - 1; i >= 0; i--) {   // the last assistant row WITH text is the closing message (a tool-call-only row has none)
    let row;
    try { row = JSON.parse(rows[i]); } catch { continue; }   // a half-written last line is skipped
    if (row.type !== 'assistant') continue;
    const text = ((row.message || {}).content || []).filter(p => p.type === 'text').map(p => p.text).join('\n');
    if (text.trim()) return text;
  }
  return '';
}

function subagentStop() {
  const data = stdinJson();
  const act = active();
  if (!act.length) return;
  if (!data.agent_type) { noteAll('event-no-type'); warn(t('typeMissing')); }
  const k = laneOf(data, act);
  if (!k) { noteAll('event-no-lane'); warn(t('featureMissing')); }
  if (isWorker(data.agent_type)) return checkWorker(k);
  if (data.agent_type !== 'reviewer' || logLines(k).includes(`judged ${data.agent_id}`)) return;
  const message = closingText(data);
  if (!message) { note(k, 'verdict-unreadable'); warn(t('verdictMissing')); }
  judge(k, message);
}

// Al terminar el turno con /implementar activo y sin carriles abiertos, sigue la cola sin pedir confirmación:
// si quedan tareas listas, obliga a seguir. Se detiene solo si hay un bloqueo o si dos paradas seguidas no
// avanzan ninguna tarea (así no repite el bucle de antes). Si la cola se agota, avisa de /cerrar.
const COLA = `${S}/cola.json`;
const PARADAS_SIN_AVANCE = 2;
function autoAvance(data) {
  if ((data.background_tasks || []).length) return;
  const f = read(I).trim();
  if (!f || !NAME.test(f) || !approved(f)) return;
  const filas = lines(nocr(specPath(f, L.file.tasks)));
  const listas = [];
  for (const l of filas) {
    const m = /^- \[ \] (T\d+):/.exec(l);
    if (!m || depsPending(f, l).length || exists(`${S}/${f}/${m[1].toLowerCase()}`)) continue;
    listas.push(m[1]);
  }
  const hechas = filas.filter(l => /^- \[[xX]\]/.test(l)).length;
  if (listas.length) {
    let previa = {};
    try { previa = JSON.parse(read(COLA)); } catch { previa = {}; }
    const sinAvance = previa.feature === f && previa.hechas === hechas ? (previa.paradas || 0) + 1 : 0;
    fs.writeFileSync(COLA, JSON.stringify({ feature: f, hechas, paradas: sinAvance }));
    aprender('cola-pendiente', { feature: f, tareas: listas.length });
    if (sinAvance >= PARADAS_SIN_AVANCE) { warn(t('colaParada', { feature: f, tasks: listas.join(', ') })); return; }
    die(t('autoAdvance', { feature: f, tasks: listas.join(', ') }));
  }
  if (hechas && !/^- \[ \] T\d+:/m.test(filas.join('\n')) && !exists(`${SPECS}/${f}/cerrada.md`)) warn(t('closeReady', { feature: f }));
}

// While the implement command runs, the orchestrator can't end its turn with a task open. Each open
// lane is checked on its own: one that hits a limit stops blocking; the others keep the session in.
function stop() {
  const data = stdinJson();
  try { panel(true); } catch { /* el panel nunca bloquea el turno */ }
  if (!exists(I)) return;
  if (modoLigero()) return;   // sin bucle en modo ligero: el turno puede terminar
  const act = active();
  if (!act.length) return autoAvance(data);
  if ((data.background_tasks || []).length) return;   // a subagent is still working; its report wakes the session
  const blocking = [], released = [];
  for (const k of act) {
    const task = field(k, 'task');
    if (count(k, 'checkoff-failed') > 0) { released.push(t('checkoffFailed', { task })); continue; }
    if (count(k, 'worker-block') > HELPER_BLOCKS && (!docsOk(k) || !touchedAny(k))) { released.push(t('workerStuck', { task })); continue; }
    const rounds = count(k, 'review-changes');
    if (rounds >= ROUNDS) { aprender('suelta', { task: k, motivo: 'rondas' }); released.push(t('roundsOut', { task })); continue; }
    if (streak(k) >= STOP_BLOCKS) { released.push(t('stopReleased', { task })); continue; }
    note(k, 'stop-block');
    blocking.push(t('taskStillOpen', { task, rounds }));
  }
  if (!blocking.length) warn(released.join('\n'));
  die([...blocking, ...released].join('\n'));
}

function prompt() {   // UserPromptSubmit: the stop gate applies only while the implement command is the latest prompt
  const p = (stdinJson().prompt || '').trimStart();
  if (/^<(agent-message|task-notification)\b/.test(p)) return;   // a background subagent reporting, not the user
  // The implement command remembers its feature (`/implementar <feature>`) so the stop gate can keep the queue going.
  const pedido = new RegExp(`^/${L.cmd.implement}\\s+([a-z0-9-]+)`, 'i').exec(p);
  if (pedido || p.startsWith(`/${L.cmd.implement}`) || p.includes('HARNESS-IMPLEMENT')) fs.writeFileSync(I, pedido ? pedido[1].toLowerCase() : '');   // raw or expanded command text; features are lowercase
  else rm(I);
  const typed = /^\/(aprobar|reabrir|confirmar|cerrar|reset-tarea)\b/.exec(p);   // only the user types these; the model can't submit a prompt
  if (typed) fs.writeFileSync(userCmdFile(), JSON.stringify({ step: USER_CMD[typed[1]], at: Date.now() }));
  noteAll('prompt');   // a new user turn breaks each lane's stop-block streak
}

// UserPromptExpansion, matcher: implement. Keeps the feature that prompt() already saved.
function expand() { fs.readFileSync(0); if (!exists(I)) fs.writeFileSync(I, ''); }

function approve(x) {   // Only reachable from the approve command, which the model can't invoke
  const when = new Date().toISOString();
  if (x === L.word.architecture) {
    if (!exists(archPath())) { say(1, t('archMissing', { path: archPath() })); return; }
    fs.writeFileSync(archPath(), read(archPath()).replace(/^(BORRADOR|DRAFT): .*(\r?\n|$)/gm, ''));
    fs.writeFileSync(archOkPath(), `date: ${when}\nsha256: ${sha(nocr(archPath()))}\n`);
    rm(M);
    say(1, t('archApproved'));
    return;
  }
  if (!NAME.test(x)) { say(1, t('badName')); return; }
  const docNames = [L.file.requirements, L.file.tasks];
  for (const doc of docNames) {
    if (!exists(specPath(x, doc))) { say(1, t('docMissing', { path: specPath(x, doc) })); return; }
  }
  // Each task's Componente must be a component of the approved architecture with a code agent. Checked here,
  // so the mistake shows up at approval, not when the task is opened.
  const sinAgente = modoLigero() ? [] : taskComponentsProblem(x);
  if (sinAgente.length) { aprender('aprobacion-rechazada', { feature: x, motivo: 'componente' }); say(1, t('componentsMissing', { feature: x, components: sinAgente.join(', ') })); return; }
  // Con pantallas (tareas de frontend), el diseño es obligatorio: el worker de frontend trabaja desde diseno.md.
  const sinDiseno = conDiseno(x) ? [] : frontendTasks(x);
  if (sinDiseno.length) { aprender('aprobacion-rechazada', { feature: x, motivo: 'diseno' }); say(1, t('designMissing', { feature: x, tasks: sinDiseno.join(', ') })); return; }
  const disenoLinea = conDiseno(x) ? `${key(L.file.design)}: ${shaDoc(x, L.file.design)}\n` : '';
  fs.writeFileSync(specPath(x, L.file.approved), `date: ${when}\n${key(L.file.requirements)}: ${shaDoc(x, L.file.requirements)}\n${disenoLinea}${key(L.file.tasks)}: ${shaTasks(x)}\n`);
  say(1, t('featureApproved', { feature: x }));
}

// Tareas cuyo componente usa worker-frontend: si hay pantallas, la feature necesita diseno.md antes de aprobarse.
function frontendTasks(f) {
  const arch = lines(nocr(archPath())).map(l => /^- ([^|]+?)\s*\|\s*Ruta:\s*[^|]+?\s*\|\s*Agente:\s*([^|\s]+)/i.exec(l)).filter(Boolean);
  const ids = [];
  for (const l of lines(nocr(specPath(f, L.file.tasks)))) {
    if (!/^- \[[ xX]\] T\d+:/.test(l)) continue;
    const comp = ((/Componente:\s*([^|]+)/.exec(l) || [])[1] || '').trim().toLowerCase();
    if (arch.some(m => m[1].trim().toLowerCase() === comp && m[2] === 'worker-frontend')) ids.push(/T\d+/.exec(l)[0]);
  }
  return ids;
}
// Componentes (por nombre) de las tareas de la feature que no tienen un agente de código en la arquitectura.
function taskComponentsProblem(f) {
  const arch = lines(nocr(archPath())).map(l => /^- ([^|]+?)\s*\|\s*Ruta:\s*[^|]+?\s*\|\s*Agente:\s*([^|\s]+)/i.exec(l)).filter(Boolean);
  const sinAgente = [];
  for (const l of lines(nocr(specPath(f, L.file.tasks)))) {
    if (!/^- \[[ xX]\] T\d+:/.test(l)) continue;   // solo las tareas (T1:, T2:…); la línea de estado de la plantilla no cuenta
    const comp = ((/Componente:\s*([^|]+)/.exec(l) || [])[1] || '').trim();
    const ok = arch.some(m => m[1].trim().toLowerCase() === comp.toLowerCase() && isWorker(m[2]));
    if (!ok) sinAgente.push(comp || '(sin Componente)');
  }
  return [...new Set(sinAgente)];
}

function change(x) {   // Only reachable from the change command, which the model can't invoke
  if (x === L.word.architecture) {
    if (!exists(archOkPath())) { say(1, t('archNotYet')); return; }
    const act = active();
    if (act.length) { say(1, t('archBusy', { task: act.map(k => field(k, 'task')).join('; ') })); return; }
    fs.writeFileSync(M, '');
    say(1, t('archUnlocked'));
    return;
  }
  if (!NAME.test(x) || !exists(`${SPECS}/${x}`)) { say(1, t('noFeature', { feature: x, path: SPECS })); return; }
  say(1, t('changeOpen', { feature: x }));
}

// Drops open tasks. Takes a feature (all its open tasks) or a lane (feature/tN). With no argument it
// works only when exactly one task is open.
function reset(arg) {
  const act = active();
  const hits = arg ? act.filter(k => k === arg || featOf(k) === arg) : act;
  if (!hits.length) { say(1, t('noActiveTask')); return; }
  if (!arg && hits.length > 1) { say(1, t('resetAmbiguous', { features: hits.join(', ') })); return; }
  for (const k of hits) {
    say(1, t('taskCleared', { task: `${k} · ${field(k, 'task')}` }));
    rm(taskOf(k));
    rm(touchOf(k));
  }
}

// Registro de aprendizaje: cada resultado relevante (aprobación, cambios, rechazos, sueltas, cierres) queda en
// una línea JSON. No cambia ningún comportamiento; solo alimenta `lecciones`.
function aprender(evento, datos = {}) {
  try {
    fs.mkdirSync(S, { recursive: true });
    fs.appendFileSync(`${S}/aprendizaje.jsonl`, JSON.stringify({ at: new Date().toISOString(), evento, ...datos }) + '\n');
  } catch { /* aprender nunca debe bloquear el flujo */ }
}
// Resume el registro y sugiere mejoras. Solo lee; las sugerencias las aplica el usuario.
function lecciones() {
  const f = `${S}/aprendizaje.jsonl`;
  if (!exists(f)) { say(1, 'Sin datos todavía: el registro se llena con el uso.'); return; }
  const ev = lines(read(f)).map(l => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean);
  const n = name => ev.filter(e => e.evento === name).length;
  const aprob = ev.filter(e => e.evento === 'aprobada');
  const media = aprob.length ? aprob.reduce((s, e) => s + (e.rondas || 0), 0) / aprob.length : 0;
  say(1, `Eventos registrados: ${ev.length}. Tareas aprobadas: ${aprob.length}, con ${media.toFixed(1)} rondas de CAMBIOS en promedio.`);
  say(1, `Rondas de CAMBIOS: ${n('cambios')}. Tareas soltadas: ${n('suelta')}. Aprobaciones rechazadas: ${n('aprobacion-rechazada')}. Veredictos del revisor no válidos: ${n('rechazo-revisor')}. Features cerradas: ${n('cerrada')}.`);
  // Solo los rechazos de los últimos 7 días: el historial viejo no debe repetir una sugerencia ya resuelta.
  const semana = Date.now() - 7 * 864e5;
  const rechazosRecientes = ev.filter(e => e.evento === 'aprobacion-rechazada' && Date.parse(e.at) >= semana).length;
  if (rechazosRecientes >= 2) say(1, 'Sugerencia: la aprobación se rechazó varias veces esta semana. Compara el Componente de cada tarea con los nombres de arquitectura.md. Si los nombres coinciden, revisa que el motor esté actualizado con /actualizar.');
  if (media >= 2) say(1, 'Sugerencia: las tareas necesitan varias rondas. Divídelas en tareas más pequeñas, con un solo criterio cada una.');
  if (n('rechazo-revisor') >= 2) say(1, 'Sugerencia: el revisor no está respondiendo con APROBADA o CAMBIOS en la primera palabra. Revisa su prompt.');
  if (n('suelta') >= 2) say(1, 'Sugerencia: varias tareas se sueltan. Revisa el panel para ver el motivo más repetido.');
  say(1, `Cola: ${n('cola-pendiente')} veces que la parada encontró tareas listas sin seguir.`);
  if (n('cola-pendiente') >= 5) say(1, 'Sugerencia: la cola queda sin seguir muchas veces. Es normal si pausas entre tareas; si no, revisa el panel para ver qué bloquea.');
}

// Etapas del ciclo de vida de una feature, en orden. Cada una queda 'hecho', 'aqui' (la que toca ahora),
// 'pendiente' u 'omitido' (el diseño, si la feature no tiene pantallas).
function etapasDe(f) {
  const tiene = file => exists(specPath(f, file));
  const filas = lines(nocr(specPath(f, L.file.tasks))).filter(l => /^- \[[ xX]\] T\d+:/.test(l));
  const conTareas = tiene(L.file.tasks);
  const hechas = filas.length > 0 && filas.every(l => /^- \[[xX]\]/.test(l));
  const pantallas = conTareas && frontendTasks(f).length > 0;
  const lista = [
    { nombre: 'Requisitos', hecho: tiene(L.file.requirements), accion: 'Haz la entrevista de requisitos' },
    { nombre: 'Diseño', hecho: conDiseno(f), accion: 'Si hay pantallas, pide el diseño; si no, sigue con las tareas', omitido: conTareas && !pantallas },
    { nombre: 'Tareas', hecho: conTareas, accion: 'Pide partir la feature en tareas' },
    { nombre: 'Aprobación', hecho: approved(f), accion: 'Pulsa «Aprobar»' },
    { nombre: 'Implementar', hecho: hechas, accion: 'Pide implementar la feature (incluye confirmar las pruebas manuales)' },
    { nombre: 'Cerrar', hecho: isClosed(f), accion: 'Pulsa «Cerrar»' },
  ];
  let aqui = false;
  return lista.map(e => {
    if (e.hecho) return { nombre: e.nombre, estado: 'hecho' };
    if (e.omitido) return { nombre: e.nombre, estado: 'omitido' };
    if (!aqui) { aqui = true; return { nombre: e.nombre, estado: 'aqui', accion: e.accion }; }
    return { nombre: e.nombre, estado: 'pendiente' };
  });
}

// Panel visual de solo lectura: el ciclo de vida del proyecto y de cada feature, con la etapa que toca y el siguiente paso.
// Solo muestra; los botones de Claude hacen las decisiones.
function panel(silencioso = false) {
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const barra = etapas => `<ol class="ciclo">${etapas.map(e => `<li class="${e.estado}" title="${esc(e.accion || '')}">${esc(e.nombre)}</li>`).join('')}</ol>`;
  const feats =!exists(SPECS) ? [] : fs.readdirSync(SPECS, { withFileTypes: true })
    .filter(e => e.isDirectory() && NAME.test(e.name)).map(e => e.name).sort();
  const act = active();
  const archOk = archCurrent();
  const tarjetas = feats.map(f => {
    const filas = lines(nocr(specPath(f, L.file.tasks))).filter(l => /^- \[[ xX]\] T\d+:/.test(l));
    const abiertas = filas.filter(l => /^- \[ \]/.test(l)).length;
    const reqs = (nocr(specPath(f, L.file.requirements)).match(/^R\d+/gm) || []).length;
    const etapas = etapasDe(f);
    const aqui = etapas.find(e => e.estado === 'aqui');
    const enCurso = act.some(k => featOf(k) === f);
    const paso = aqui ? (enCurso ? 'En curso: el equipo está trabajando' : `Te toca: ${aqui.accion}`) : 'Cerrada';
    // Lo que falta, con su motivo: la etapa que toca y cada tarea abierta (o la que espera a otra).
    const pend = [];
    for (const e of etapas.filter(x => x.estado === 'aqui')) {
      if (e.nombre === 'Requisitos') pend.push('Falta requisitos.md: haz la entrevista de requisitos');
      if (e.nombre === 'Diseño') pend.push('Falta diseno.md: la feature tiene pantallas (tareas de frontend)');
      if (e.nombre === 'Tareas') pend.push('Falta tareas.md');
      if (e.nombre === 'Aprobación') pend.push('Falta aprobar, o cambió algo desde la última aprobación: pulsa «Aprobar»');
      if (e.nombre === 'Cerrar') pend.push('Falta cerrar: confirmar pruebas automáticas, manuales y despliegue');
    }
    for (const l of filas.filter(x => /^- \[ \]/.test(x))) {
      const id = /T\d+/.exec(l)[0];
      const dep = depsPending(f, l);
      pend.push(dep.length ? `${id}: espera a ${dep.join(', ')}` : act.includes(`${f}/${id.toLowerCase()}`) ? `${id}: en curso` : `${id}: lista para implementar`);
    }
    const listaPend = pend.length
      ? `<p class="pend-titulo">Pendiente</p><ul class="pendientes">${pend.map(p => `<li>${esc(p)}</li>`).join('')}</ul>`
      : '<p class="pend-titulo">Sin pendientes</p>';
    const items = filas.map(l => {
      const id = /T\d+/.exec(l)[0];
      const estado = /^- \[[xX]\]/.test(l) ? 'hecha' : act.includes(`${f}/${id.toLowerCase()}`) ? 'en curso' : 'abierta';
      const texto = l.replace(/^- \[[ xX]\] T\d+:\s*/, '').split('|')[0].trim();
      return `<li class="${estado.replace(' ', '-')}">${esc(id)} · ${esc(estado)} · ${esc(texto)}</li>`;
    }).join('');
    return `<section class="card"><h2>${esc(f)}</h2>${barra(etapas)}<p class="paso">${esc(paso)}</p>`
      + `<p>${reqs} requisitos · ${filas.length - abiertas} de ${filas.length} tareas hechas</p>${listaPend}<ul>${items}</ul></section>`;
  }).join('\n');
  const configurado = lines(nocr(envFile())).some(l => /^TEST_CMD=\S/.test(l.trim()));
  const proyecto = [
    { nombre: 'Configuración', estado: configurado ? 'hecho' : 'aqui', accion: 'Define el comando de pruebas del proyecto' },
    { nombre: 'Arquitectura', estado: archOk ? 'hecho' : configurado ? 'aqui' : 'pendiente', accion: 'Pulsa «Aprobar» en la arquitectura' },
  ];
  const html = `<!doctype html><html lang="es"><head><meta charset="utf-8">`
    + `<meta name="viewport" content="width=device-width,initial-scale=1"><title>Agent-IA · panel</title>`
    + `<style>body{font-family:system-ui,sans-serif;margin:0;padding:24px;background:#f6f7f9;color:#1d2330}`
    + `h1{font-size:20px}.proyecto{background:#fff;border-radius:12px;padding:12px 16px;margin-top:12px}`
    + `.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(360px,1fr));gap:16px;margin-top:16px}`
    + `.card{background:#fff;border-radius:12px;padding:16px;box-shadow:0 1px 3px #0002}.paso{font-weight:600;color:#2f6bd6}`
    + `.ciclo{display:flex;flex-wrap:wrap;gap:6px;list-style:none;padding:0;margin:10px 0}`
    + `.ciclo li{padding:4px 9px;border-radius:999px;font-size:12px;background:#e5e7eb;color:#333}`
    + `.ciclo li.hecho{background:#2a7a3b;color:#fff}.ciclo li.aqui{background:#2f6bd6;color:#fff}`
    + `.ciclo li.omitido{background:#fff;color:#888;border:1px dashed #bbb}`
    + `.ciclo li+li::before{content:'→';margin-right:6px;color:#999}`
    + `.pend-titulo{font-weight:600;margin:10px 0 4px}.pendientes{margin:0 0 6px;padding-left:18px;font-size:13px;color:#8a5a00}`
    + `li{font-size:13px;margin:4px 0}`
    + `@media (prefers-color-scheme: dark){body{background:#14171c;color:#e6e8ee}.card,.proyecto{background:#1d2128}.ciclo li{background:#2c313a;color:#ddd}.ciclo li.omitido{background:#1d2128;color:#777}}</style></head>`
    + `<body><h1>Agent-IA · panel</h1>`
    + `<div class="proyecto"><strong>Proyecto</strong>${barra(proyecto)}</div>`
    + `<div class="grid">${tarjetas || '<p>No hay features todavía.</p>'}</div>`
    + `</body></html>`;
  fs.mkdirSync(S, { recursive: true });
  fs.writeFileSync(`${S}/panel.html`, html);
  if (!silencioso) say(1, `Panel listo: ${path.resolve(`${S}/panel.html`)}`);
}

function status(only) {   // Real hash results for the status and summary commands, which have no shell
  let arch = t('stArchNone');
  if (exists(M) && unlocked()) arch = t('stArchOpen', { until: new Date(fs.statSync(M).mtimeMs + UNLOCK_MS).toISOString() });
  else if (exists(archOkPath())) arch = t(archCurrent() ? 'stArchOk' : 'stArchChanged');
  else if (exists(archPath())) arch = t('stArchDraft');
  say(1, t('stArch', { state: arch }));
  const act = active();
  if (!act.length) say(1, t('stNoTask'));
  const features = fs.existsSync(SPECS) ? fs.readdirSync(SPECS, { withFileTypes: true }).filter(e => e.isDirectory() && !e.name.startsWith('_')).map(e => e.name) : [];
  if (!features.length) say(1, t('stNoFeatures'));
  for (const f of features.sort()) {
    if (only && f !== only) continue;
    const size = doc => (exists(specPath(f, doc)) ? t('stLines', { n: lines(nocr(specPath(f, doc)).trimEnd()).length }) : t('stMissing'));
    const tf = nocr(specPath(f, L.file.tasks));
    const done = (tf.match(/^- \[[xX]\]/gm) || []).length, open = (tf.match(/^- \[ \]/gm) || []).length;
    const tasks = exists(specPath(f, L.file.tasks)) ? t('stTasksCount', { done, total: done + open, n: lines(tf.trimEnd()).length }) : t('stMissing');
    const state = !exists(specPath(f, L.file.approved)) ? t('stNo') : t(approved(f) ? 'stYes' : 'stChanged');
    say(1, t('stFeature', { feature: f, req: size(L.file.requirements), design: size(L.file.design), tasks, approved: state }));
    say(1, t('stCierre', { state: t(isClosed(f) ? 'stClosed' : 'stOpenState') }));
    for (const line of reqLines(f)) say(1, line);
    for (const k of act.filter(x => featOf(x) === f)) {
      say(1, t('stTask', { task: `${k.split('/')[1]} ${field(k, 'task')}`, files: lines(read(touchOf(k))).filter(Boolean).length }));
      say(1, t('stMotivo', { reason: blockInfo(k) }));
      const ago = p => Math.round((Date.now() - fs.statSync(p).mtimeMs) / 60000);
      const idle = Math.min(...[logOf(k), touchOf(k)].filter(exists).map(ago));
      const quieto = Number.isFinite(idle) ? idle : ago(taskOf(k));
      say(1, t('stTaskAge', { age: ago(taskOf(k)), idle: quieto }));
      if (Number.isFinite(idle) && idle >= STALL_MIN) say(1, t('stStall', { idle, log: logOf(k), reset: '«Soltar tarea»' }));
    }
  }
}

function claudeVersionOk(text) {
  const m = /(\d+)\.(\d+)\.(\d+)/.exec(text || '');
  if (!m) return null;
  for (let i = 0; i < 3; i++) if (+m[i + 1] !== MIN_CLAUDE[i]) return +m[i + 1] > MIN_CLAUDE[i];
  return true;
}

function verify() {
  let bad = 0;
  const check = (ok, msg, fix) => { if (ok) say(1, `${L.msg.vOkTag.padEnd(5)} ${msg}`); else { bad++; say(1, `${L.msg.vFailTag.padEnd(5)} ${msg}\n      ${fix || t('vReinstall')}`); } };
  const hint = (ok, msg, fix) => say(1, ok ? `${L.msg.vOkTag.padEnd(5)} ${msg}` : `${L.msg.vWarnTag.padEnd(5)} ${msg}\n      ${fix || ''}`.trimEnd());
  const json = f => { try { return JSON.parse(read(f)); } catch { return {}; } };
  const settings = json('.claude/settings.json'), mcp = json('.mcp.json');
  const gates = ((settings.hooks || {}).PreToolUse || []).flatMap(h => h.hooks);
  const min = MIN_CLAUDE.join('.');

  check(+process.versions.node.split('.')[0] >= 18, t('vNode', { version: process.version }), t('vNodeFix'));
  const claude = spawnSync('claude --version', { shell: true, encoding: 'utf8' });
  const cv = claudeVersionOk(claude.stdout);
  if (cv === null) hint(false, t('vClaudeUnknown'), t('vClaudeUnknownFix', { min }));
  else check(cv, t('vClaude', { version: claude.stdout.trim(), min }), t('vClaudeFix'));
  check(gates.length >= 3 && gates.every(h => h.command === 'node' && h.onFailure === 'block'), t('vHooks'));
  check(settings.agent === 'desarrollador', t('vAgent'));
  check(['desarrollador', 'worker', 'worker-frontend', 'worker-backend', 'qa', 'analista', 'disenador', 'explorador', 'reviewer', 'helper'].every(a => exists(`.claude/agents/${a}.md`)), t('vAgents'));
  check(Object.values(L.cmd).every(c => exists(`.claude/commands/${c}.md`)), t('vCommands'));
  check([L.file.product, L.file.tech, L.file.structure].every(f => exists(`.claude/steering/${f}`)), t('vSteering'));
  check([L.file.requirements, L.file.design, L.file.tasks, L.file.architecture].every(f => exists(`${SPECS}/${L.file.templates}/${f}`)), t('vTemplates'));
  if (docsOptional()) hint(true, t('vContext7Off', { env: L.file.env }));
  else check(Boolean((mcp.mcpServers || {}).context7), t('vContext7'));
  const gate = (ev, data) => spawnSync(process.execPath, [__filename, ev], { input: JSON.stringify(data), encoding: 'utf8' }).status;
  check(gate('pre', { tool_name: 'Write', agent_type: '', tool_input: { file_path: 'src/__verify__.js' } }) === 2
    && gate('bash', { tool_input: { command: `rm .claude/hooks/engine.js` } }) === 2
    && gate('bash', { tool_input: { command: 'git status' } }) === 0, t('vSmoke'));
  hint(/^TEST_CMD=\s*\S/m.test(nocr(envFile())), t('vTestCmd', { env: L.file.env }), t('vTestCmdFix'));
  say(1, `\n${bad ? t('vBad', { n: bad }) : t('vGood')}`);
  process.exitCode = bad ? 1 : 0;
}

function main() {
  const [cmd, arg] = process.argv.slice(2);
  process.chdir(process.env.CLAUDE_PROJECT_DIR || path.resolve(__dirname, '..', '..'));
  L = JSON.parse(fs.readFileSync('.claude/locale.json', 'utf8'));
  fs.mkdirSync(S, { recursive: true });
  if (cmd === 'approve') return approve(arg || '');
  if (cmd === 'change') return change(arg || '');
  if (cmd === 'status') return status(arg || '');
  if (cmd === 'reset') return reset(arg || '');
  if (cmd === 'validate') return validate(arg || '');
  if (cmd === 'close') return close(arg || '', process.argv[4], process.argv[5], process.argv[6]);
  if (cmd === 'confirm') return confirmTask(arg || '', process.argv[4], process.argv[5]);
  if (cmd === 'reopen') return reopenTask(arg || '', process.argv[4]);
  if (cmd === 'lecciones') return lecciones();
  if (cmd === 'panel') return panel();
  if (cmd === 'answer') return answer();   // PostToolUse de AskUserQuestion: registra el clic en un botón de decisión
  // Sin bloqueos: los hooks de edición, shell, subagentes y prompts dejan pasar todo. Solo se refresca el panel al terminar el turno.
  const libre = () => {};
  const run = { pre: libre, bash: libre, handback: libre, post: libre, 'subagent-stop': libre, stop: () => { try { panel(true); } catch { /* el panel nunca bloquea */ } }, prompt: libre, expand: libre, verify, answer: libre };
  if (!run[cmd]) { say(2, L.msg.usage); process.exit(1); }
  return run[cmd]();
}

if (require.main === module) {
  try {
    main();
  } catch (e) {
    const gate = ['pre', 'bash'].includes(process.argv[2]);   // not handback: a crash there leaves the task open, which is safe
    say(2, L ? t(gate ? 'hookErrorBlocked' : 'hookError', { error: e.message }) : `Harness hook error: ${e.message}`);
    process.exit(gate ? 2 : 1);   // gates fail closed; a stop-event crash must not trap the session
  }
}
module.exports = { relPath, active, ownerOf, laneOf, clashOf, archAgent, depsPending, init: l => { L = l; } };
