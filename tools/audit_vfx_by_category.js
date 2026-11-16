// Análise visual-skill de verdade: onde a VFX aparece no dump vs. onde nosso motor dispara.
// Uso: node tools/audit_vfx_by_category.js
const fs = require('fs');
const rd = (p) => JSON.parse(fs.readFileSync(p, 'utf8').replace(/^\uFEFF/, ''));

const stats = rd('data/skill_stats_auto.json');
const fx = rd('data/skills_emitter_fx.json');
const areaFx = rd('data/skill_area_fx.json');

const cat = (n) => String(n || 1);
const buckets = {
  1: { total: 0, somOnly: 0, vfxReal: 0, nemSomNemVfx: 0 },
  2: { total: 0, somOnly: 0, vfxReal: 0, nemSomNemVfx: 0 },
  3: { total: 0, somOnly: 0, vfxReal: 0, nemSomNemVfx: 0 },
};
const detailedNuloVfx = { 1: [], 2: [], 3: [] };

for (const [id, s] of Object.entries(stats)) {
  const e = fx[id] || {};
  const c = cat(s.category);
  const pre = e.preActions || [];
  const hasPreSound = pre.some(p => p.sound);
  const hasPreEmit = pre.some(p => (p.emitters || []).length);
  const hasStream = !!e.stream;
  const hasHit = !!(e.hitFx && (e.hitFx.emitters || []).length);
  const expl = e.explosion || {};
  const hasExpl = !!((expl.emitters || []).length || (expl.tileEmitters || []).length || expl.sound);
  const hasTile = !!((e.tileFx || []).length);
  const hasArea = !!areaFx[id];
  const anyVfx = hasPreEmit || hasStream || hasHit || hasExpl || hasTile || hasArea;
  const anySound = hasPreSound || !!e.sfx || !!(e.hitFx || {}).sound;

  if (!buckets[c]) continue;
  buckets[c].total++;
  if (anyVfx) buckets[c].vfxReal++;
  else if (anySound) buckets[c].somOnly++;
  else { buckets[c].nemSomNemVfx++; detailedNuloVfx[c].push({ id: Number(id), nome: s.nome }); }
}

console.log('=== VFX IDENTIFICADA (no dump) por categoria (643 total) ===');
for (const [c, b] of Object.entries(buckets)) {
  console.log('Cat', c, '| total:', b.total, '| só com VFX:', b.vfxReal, '| só com SOM:', b.somOnly, '| sem SOM nem VFX:', b.nemSomNemVfx);
}

console.log('\n--- Cat 3 totalmente sem VFX/sem Sound (100-amostra): ---');
for (const s of detailedNuloVfx[3].slice(0, 40)) console.log('   ', String(s.id).padStart(3), s.nome);
console.log('   ... total cat3 100% silenciosas (dados):', detailedNuloVfx[3].length);
