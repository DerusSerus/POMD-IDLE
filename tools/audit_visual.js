// Auditoria VISUAL skill-por-skill: o que o PMDO dispara vs. o que nossa engine cobre.
// Uso: node tools/audit_visual.js
// Saída: data/audit_visual.json + consoles um resumo
const fs = require('fs');
const path = require('path');

const ROM = 'C:/Users/Derus/Documents/Codex/2026-10-09/vam/outputs/PMD-Idle-Workspace/PMDOSetup/PMDO/Data/Skill';
const rd = (p) => JSON.parse(fs.readFileSync(p, 'utf8').replace(/^\uFEFF/, ''));
const stats = rd('data/skill_stats_auto.json');
const fx = rd('data/skills_emitter_fx.json');
const areaFx = rd('data/skill_area_fx.json');
const manifestTxt = fs.readFileSync('assets/particle/particles-manifest.js', 'utf8');
const manifest = JSON.parse(manifestTxt.replace(/^[\s\S]*?window\.PARTICLES_MANIFEST = /, '').replace(/;\s*$/, ''));

const listEmitters = (obj) => {
  const out = [];
  if (!obj || typeof obj !== 'object') return out;
  if (obj.AnimIndex) out.push(obj);
  for (const k of Object.keys(obj)) {
    if (k === 'AnimIndex') continue;
    const v = obj[k];
    if (v && typeof v === 'object') out.push(...listEmitters(v));
  }
  return out;
};

const animExist = (nome) => !!manifest[nome];

const statusVFXFor = (hb, data) => {
  // heredoc rápido (não usado): contadores por camada verificada no dump
  return {};
};

const linhas = [];
for (const [idStr, s] of Object.entries(stats)) {
  const id = Number(idStr);
  const fpath = path.join(ROM, (s.internalName || '') + '.json');
  let rom = null;
  try { rom = rd(fpath).Object; } catch (e) { rom = null; }
  const hb = rom ? (rom.HitboxAction || {}) : {};
  const data = rom ? (rom.Data || {}) : {};

  // PMDO: localização e quantidade de animIndex por camada
  const preRom = (hb.PreActions || []).map(p => (p.Emitter && p.Emitter.Anim) ? p.Emitter.Anim.AnimIndex : null).filter(Boolean);
  const emitRom = hb.Emitter ? listEmitters(hb.Emitter).map(e => e.AnimIndex) : [];
  const tileRom = hb.TileEmitter ? listEmitters(hb.TileEmitter).map(e => e.AnimIndex) : [];
  const explRom = rom && rom.Explosion && rom.Explosion.ExplodeFX && rom.Explosion.ExplodeFX.Emitter
    ? listEmitters(rom.Explosion.ExplodeFX.Emitter).map(e => e.AnimIndex) : [];
  const hitRom = data && data.HitFX && data.HitFX.Emitter
    ? listEmitters(data.HitFX.Emitter).map(e => e.AnimIndex) : [];
  const romSounds = [];
  if (hb.ActionFX && hb.ActionFX.Sound) romSounds.push(hb.ActionFX.Sound);
  if (data.HitFX && data.HitFX.Sound) romSounds.push(data.HitFX.Sound);
  if (hb.TileEmitter && hb.TileEmitter.Sound) romSounds.push(hb.TileEmitter.Sound);

  // PMDO: classifica comportamento
  const mine = fx[idStr] || {};
  const myPreEmitters = (mine.preActions || []).reduce((acc, p) => acc.concat((p.emitters || []).map(e => e.animIndex)), []);
  const myStream = mine.stream && mine.stream.animIndex;
  const myHitEmit = ((mine.hitFx || {}).emitters || []).map(e => e.animIndex);
  const myExplEmitters = ((mine.explosion || {}).emitters || []).map(e => e.animIndex);
  const myExplTile = ((mine.explosion || {}).tileEmitters || []).map(e => e.animIndex);
  const myTileFx = (mine.tileFx || []).map(e => e.animIndex);

  const layers = {
    pre: { rom: preRom, ours: myPreEmitters },
    proj: { rom: emitRom, ours: myStream ? [myStream] : [] },
    expl: { rom: explRom, ours: myExplEmitters.concat(myExplTile) },
    hit: { rom: hitRom, ours: myHitEmit },
    tile: { rom: tileRom, ours: myTileFx },
  };

  const totalLayersRom = Object.values(layers).reduce((a, l) => a + (l.rom.length ? 1 : 0), 0);
  const totalLayersOurs = Object.values(layers).reduce((a, l) => a + (l.ours.length ? 1 : 0), 0);
  const animsRom = Object.values(layers).flatMap(l => l.rom);
  const animExistRom = animsRom.filter(animExist);

  const status = !rom ? 'sem-dump'
    : totalLayersOurs === 0 && totalLayersRom === 0 ? 'nada'
    : totalLayersOurs >= totalLayersRom ? 'ok'
    : totalLayersOurs > 0 ? 'parcial'
    : 'faltando';

  linhas.push({
    id, nome: s.nome, nomePt: s.nomePt, categoria: Number(s.category) || 1,
    hb: s.hitboxType, range: s.range, anim: Number(s.animFrameType), alvo: s.targetAlignments,
    layers: Object.fromEntries(Object.entries(layers).map(([k, v]) => [k, { rom: v.rom, ours: v.ours, romExiste: v.rom.filter(animExist).length }])),
    romSounds,
    status,
  });
}

// sort por status pro relatório
const ordem = { faltando: 0, parcial: 1, ok: 2, nada: 3, 'sem-dump': 4 };
linhas.sort((a, b) => (ordem[a.status] - ordem[b.status]) || (a.categoria - b.categoria) || (a.id - b.id));
fs.writeFileSync('data/audit_visual.json', JSON.stringify(linhas, null, 2));

const count = { ok: 0, parcial: 0, faltando: 0, nada: 0, 'sem-dump': 0 };
for (const l of linhas) count[l.status]++;
console.log('=== COBERTURA VISUAL (em camadas PMDO) ===');
console.log('Total:', linhas.length);
for (const [k, c] of Object.entries(count)) console.log('  ', k.padEnd(10), c);
console.log('\n--- Faltando (primeiros 30) ---');
for (const l of linhas.filter(l => l.status === 'faltando').slice(0, 30)) {
  console.log(String(l.id).padStart(3), l.nome.padEnd(28), 'hb=' + l.hb, 'anim=' + l.anim, '| rom VFX:', Object.entries(l.layers).filter(([k, v]) => v.rom.length).map(([k, v]) => k + ':' + v.rom.join(',')).join(' / '));
}
console.log('\n--- Parcial (primeiros 20) ---');
for (const l of linhas.filter(l => l.status === 'parcial').slice(0, 20)) {
  console.log(String(l.id).padStart(3), l.nome.padEnd(28), '| ROM:', Object.entries(l.layers).filter(([k, v]) => v.rom.length).map(([k, v]) => k + ':' + v.rom.join(',')).join(' / '), '| OURS:', Object.entries(l.layers).filter(([k, v]) => v.ours.length).map(([k, v]) => k + ':' + v.ours.join(',')).join(' / '));
}
