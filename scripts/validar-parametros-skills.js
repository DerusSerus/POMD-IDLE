// Validação estática rápida do plano de parâmetros de skills (Fase 8)
// Uso: node scripts/validar-parametros-skills.js
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');

function read(p) { return fs.readFileSync(path.join(root, p), 'utf8'); }
let fails = 0;
function ok(cond, msg) { console.log(`${cond ? 'OK' : 'FAIL'} - ${msg}`); if (!cond) fails++; }

const battleData = JSON.parse(read('data/skills_battle_data.json'));
function walk(x, out) {
  if (!x) return;
  if (Array.isArray(x)) { x.forEach(v => walk(v, out)); return; }
  if (typeof x === 'object') {
    if (x.$type && typeof x.$type === 'string') out.add(x.$type);
    for (const k of Object.keys(x)) walk(x[k], out);
  }
}
const allTypes = new Set();
walk(battleData, allTypes);
const eventTypes = [...allTypes].filter(t => /Event$/.test(t) || /BattleEvent/.test(t) || /Event,/.test(t)).sort();

const handlersSrc = read('src/combat/battleEventHandlers.js');
const missing = [];
for (const t of eventTypes) {
  if (!handlersSrc.includes(`'${t}'`) && !handlersSrc.includes(`"${t}"`)) missing.push(t);
}

ok(eventTypes.length > 100, `battle_data tem ${eventTypes.length} tipos de evento ($type com Event/BattleEvent)`);
ok(missing.length === 0, `handlers registrados para todos os tipos de evento (${missing.length} ausentes)`);
if (missing.length) console.log(missing.slice(0, 30));

// Aproximações por handler
const approxHandlers = [];
const reHandler = /registrarHandler\('([^']+)'[\s\S]*?\n\s*\}\);?/g;
let m;
while ((m = reHandler.exec(handlersSrc))) {
  const block = m[0];
  if (block.includes('aproximacao:true')) approxHandlers.push(m[1]);
}
const approxCount = (handlersSrc.match(/aproximacao:true/g) || []).length;
ok(true, `handlers com aproximacao:true: ${approxCount} (handlers únicos: ${approxHandlers.length})`);
console.log('Aproximados (amostra):', approxHandlers.slice(0, 20).join(', '));

const schema = read('src/combat/skillSchema.js');
for (const fn of ['podeUsarSkill','obterSlotSkill','definirSlotSkill','normalizarExplosao','obterTargetAlignments']) {
  ok(schema.includes(fn), `skillSchema exporta/define ${fn}`);
}
const disp = read('src/combat/battleEventDispatcher.js');
ok(disp.includes('relatorioCobertura'), 'dispatcher tem relatorioCobertura');

const noopSeguro = (handlersSrc.match(/const NOOP_SEGURO = \[([\s\S]*?)\];/)||['',''])[1];
const noopCount = (noopSeguro.match(/'[^']+'/g)||[]).length;
ok(noopCount === 0, `NOOP_SEGURO vazio (${noopCount} entradas)`);

const sl = read('src/combat/SkillLogic.js');
ok(sl.includes('invokedMoveId'), 'SkillLogic consome invokedMoveId');
ok(sl.includes('_elementDifferentData') || sl.includes('_chargeCustomData'), 'SkillLogic consome dados alternativos de contexto');

const em = read('src/effects/effectManager.js');
ok(em.includes('absoluteDelay'), 'effectManager suporta absoluteDelay');
ok(em.includes('screenMovement'), 'effectManager suporta screenMovement');

const ai = read('src/entities/aiChoices.js');
ok(ai.includes('podeUsarSkill'), 'aiChoices usa gate de usabilidade');
ok(ai.includes('stab') || ai.includes('STAB'), 'aiChoices considera STAB/dano esperado');

const report = { geradoEm: new Date().toISOString(), eventTypes: eventTypes.length, missingHandlers: missing, approxCount, approxHandlers: approxHandlers.length, approxSample: approxHandlers, fails };
const out = path.join(root, 'docs', 'RELATORIO-COBERTURA-FASE8-AUTO.md');
try { fs.writeFileSync(out, '# Relatorio Cobertura Fase 8 (auto)\n\n```json\n' + JSON.stringify(report,null,2) + '\n```\n', 'utf8'); console.log('Relatorio escrito:', out); }
catch(e) { console.log('Relatorio nao escrito:', e.message); }
console.log(`Concluido. Falhas: ${fails}`);
process.exitCode = fails ? 1 : 0;
