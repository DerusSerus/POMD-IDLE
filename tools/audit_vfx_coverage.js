// Auditoria completa: cada skill Released × o que o motor/dados podem mostrar hoje.
// Uso: node tools/audit_vfx_coverage.js
// Saída: relatório no console + data/audit_vfx_coverage.json (metadados)
const fs = require('fs');

const rd = (p) => JSON.parse(fs.readFileSync(p, 'utf8').replace(/^\uFEFF/, ''));

// --- carrega o manifest das partículas com hack para o arquivo window ---
const manifestTxt = fs.readFileSync('assets/particle/particles-manifest.js', 'utf8');
const manifest = JSON.parse(manifestTxt.replace(/^[\s\S]*?window\.PARTICLES_MANIFEST = /, '').replace(/;\s*$/, ''));

// --- conta os animIndex referenciados por skill ---
const stats = rd('data/skill_stats_auto.json');
const fx = rd('data/skills_emitter_fx.json');
const areaFx = rd('data/skill_area_fx.json');
const beams = rd('data/beams.json');
const effects = rd('data/skill_effects.json');

const cobertura = {
  total: Object.keys(stats).length,
  porCamada: { preActions: 0, stream: 0, hitFx: 0, breakoutFx: 0, explosion: 0, tileFx: 0, areaFx: 0, beamFx: 0 },
  semVfxNenhum: [],
  referenciasPorAnim: {}, // animIndex -> { count, skills[] }
  assetsExistem: 0,
  assetsFaltam: 0,
  skillsComAoMenosUmAnimQueExiste: 0,
  skillsSemAnimExistente: 0,
  semNenhumVfxImplementado: 0,
};

const animRefCount = new Map(); // anim -> count
const animSkills = new Map();   // anim -> [ids]

const addRef = (anim, id) => {
  if (!anim) return;
  animRefCount.set(anim, (animRefCount.get(anim) || 0) + 1);
  if (!animSkills.has(anim)) animSkills.set(anim, new Set());
  animSkills.get(anim).add(id);
};

for (const [id, s] of Object.entries(stats)) {
  const e = fx[id] || {};
  const pre = e.preActions || [];
  const hasPre = pre.some(p => (p.emitters || []).length || p.sound);
  const hasStream = !!e.stream;
  const hasHit = !!(e.hitFx && ((e.hitFx.emitters || []).length || e.hitFx.sound));
  const hasBreakout = !!(e.breakoutFx && ((e.breakoutFx.emitters || []).length || e.breakoutFx.sound));
  const expl = e.explosion || {};
  const hasExpl = !!(expl.sound || (expl.emitters || []).length || (expl.tileEmitters || []).length || (expl.anim));
  const hasTile = !!((e.tileFx || []).length);
  const hasArea = !!areaFx[id];
  const hasBeam = (e.tileFx || []).some(em => beams[em.animIndex]) || (expl.emitters || []).some(em => beams[em.animIndex]) || (pre.some(p => (p.emitters || []).some(em => beams[em.animIndex])));

  if (hasPre) cobertura.porCamada.preActions++;
  if (hasStream) cobertura.porCamada.stream++;
  if (hasHit) cobertura.porCamada.hitFx++;
  if (hasBreakout) cobertura.porCamada.breakoutFx++;
  if (hasExpl) cobertura.porCamada.explosion++;
  if (hasTile) cobertura.porCamada.tileFx++;
  if (hasArea) cobertura.porCamada.areaFx++;
  if (hasBeam) cobertura.porCamada.beamFx++;

  let temAnim = false;
  const refs = [];
  for (const p of pre) for (const em of (p.emitters || [])) refs.push(em.animIndex);
  if (e.stream && e.stream.animIndex) refs.push(e.stream.animIndex);
  for (const em of ((e.hitFx || {}).emitters || [])) refs.push(em.animIndex);
  for (const em of ((e.breakoutFx || {}).emitters || [])) refs.push(em.animIndex);
  for (const em of (expl.anim ? [expl.anim] : [])) refs.push(em.animIndex);
  for (const em of (expl.emitters || [])) refs.push(em.animIndex);
  for (const em of (expl.tileEmitters || [])) refs.push(em.animIndex);
  for (const em of (e.tileFx || [])) refs.push(em.animIndex);

  for (const r of refs) {
    addRef(r, id);
    if (manifest[r]) temAnim = true;
  }

  if (temAnim) cobertura.skillsComAoMenosUmAnimQueExiste++;
  else cobertura.skillsSemAnimExistente++;

  if (!temAnim && !hasArea && !hasPre && !hasStream && !hasHit && !hasExpl && !hasTile) {
    cobertura.semVfxNenhum.push({ id: Number(id), nome: s.nome, hb: s.hitboxType, category: s.category });
  }
}

// --- estatísticas de assets ---
for (const [anim] of animRefCount) {
  if (manifest[anim]) cobertura.assetsExistem++;
  else cobertura.assetsFaltam++;
}

const faltantes = [];
for (const [anim, count] of animRefCount) {
  if (!manifest[anim]) faltantes.push({ animIndex: anim, referencias: count, skills: [...(animSkills.get(anim) || new Set())].slice(0, 8) });
}
faltantes.sort((a, b) => b.referencias - a.referencias);
cobertura.faltamAnims = faltantes;
cobertura.animsReferenciados = animRefCount.size;
cobertura.animsUnicosExistentes = [...animRefCount.keys()].filter(k => manifest[k]).length;

fs.writeFileSync('data/audit_vfx_coverage.json', JSON.stringify(cobertura, null, 2));

console.log('=== COBERTURA VFX x skill (643 total) ===');
console.log('Por camada (quantas skills):');
for (const [camada, n] of Object.entries(cobertura.porCamada)) console.log('  ', camada.padEnd(14), n);
console.log('');
console.log('Skills com pelo menos 1 anim que existe no manifest:', cobertura.skillsComAoMenosUmAnimQueExiste);
console.log('Skills SEM nenhum anim existente (mudas):', cobertura.skillsSemAnimExistente);
console.log('Anims únicos referenciados:', cobertura.animsReferenciados);
console.log('  ...que existem em assets/particle/:', cobertura.animsUnicosExistentes);
console.log('  ...que FALTAM e deveriam estar lá:', cobertura.assetsFaltam);
console.log('');
console.log('Total de skills completamente sem qualquer VFX identificado no dump:', cobertura.semVfxNenhum.length);
if (faltantes.length) {
  console.log('\nAnims referenciados que FALTAM (top 25):');
  for (const f of faltantes.slice(0, 25)) console.log('  ', f.animIndex.padEnd(24), 'refs=' + f.referencias, 'ex.:', f.skills.join(', '));
}
