// Exportador de AreaFX (canonico PMDO) - HitboxAction.Emitter (finites de area)
// Uso: node tools/export_area_fx.js
//
// Cobre TODAS as familias de emitter de area do dump (nao so CircleSquareAreaEmitter):
//   CircleSquareAreaEmitter / CircleSquareSprinkleEmitter / CircleSquareFountainEmitter /
//   CircleSquareReleaseEmitter / AfterImageEmitter / MultiCircleSquareEmitter /
//   StaticAreaEmitter / FiniteAreaEmitter / AttachAreaEmitter / SqueezedAreaEmitter /
//   FiniteReleaseEmitter / FiniteReleaseRangeEmitter / AttachReleaseEmitter /
//   AttachReleaseRangeEmitter
//
// O motor (effectManager.js) usa `emitterType` para escolher a semantica canonica
// (RogueEssence/Content/Animation/Emitters/*.cs) e os demais campos para os numeros.
// Os campos de primeiro anim continuam no topo por compatibilidade com o pipeline antigo.
//
// Saida: data/skill_area_fx.json
// Saida: data/skill_area_fx_data.js (window.SKILLS_AREA_FX)

const fs = require('fs');
const path = require('path');
const SRC = 'F:/POMD IDLE/third_party/PMDOSetup/PMDO/Data/Skill';
const DEST_JSON = path.join(__dirname, '..', 'data', 'skill_area_fx.json');
const DEST_JS = path.join(__dirname, '..', 'data', 'skill_area_fx_data.js');

// Tipos de FiniteEmitter de area reconhecidos. O dump tambem usa Empty*/Attach
// sem animas; esses nao geram FX e sao ignorados.
const TIPOS_AREA = new Set([
    'CircleSquareAreaEmitter',
    'CircleSquareSprinkleEmitter',
    'CircleSquareFountainEmitter',
    'CircleSquareReleaseEmitter',
    'MultiCircleSquareEmitter',
    'StaticAreaEmitter',
    'FiniteAreaEmitter',
    'AttachAreaEmitter',
    'SqueezedAreaEmitter',
    'FiniteReleaseEmitter',
    'FiniteReleaseRangeEmitter',
    'AttachReleaseEmitter',
    'AttachReleaseRangeEmitter',
    'AfterImageEmitter'
]);

function tipoDe(node) {
    const raw = String((node && node.$type) || '');
    return raw.split(',')[0].trim().split('.').pop();
}

// Normaliza um anim do emitter. StaticAnim/ParticleAnim usam `Anim`; EmittingAnim
// (Play Rough, Flip Turn) embrulha o anim em `Anim` + `ResultAnim` (sub-emitter que
// nasce no fim) - o motor JS desenha o anim e ignora o ResultAnim (aproximacao
// declarada no CHANGELOG).
function normAnim(node) {
    if (!node || typeof node !== 'object') return null;
    const anim = node.Anim || null;
    if (!anim || !anim.AnimIndex) return null;
    return {
        animIndex: anim.AnimIndex,
        frameTime: Number(anim.FrameTime) || 1,
        startFrame: Number.isFinite(Number(anim.StartFrame)) ? Number(anim.StartFrame) : -1,
        endFrame: Number.isFinite(Number(anim.EndFrame)) ? Number(anim.EndFrame) : -1,
        animDir: Number.isFinite(Number(anim.AnimDir)) ? Number(anim.AnimDir) : -1,
        alpha: Number.isFinite(Number(anim.Alpha)) ? Number(anim.Alpha) : 255,
        animFlip: Number(anim.AnimFlip) || 0,
        frameOffset: Number(node.FrameOffset) || 0,
        cycles: Number(node.Cycles) || 0,
        totalTime: Number(node.TotalTime) || 0,
        // 'static' = CreateStatic (sem movimento); 'particle' = CreateParticle (com Speed/Height)
        estatico: tipoDe(node) === 'StaticAnim'
    };
}

function normEmitter(em) {
    if (!em || typeof em !== 'object') return null;
    const tipo = tipoDe(em);
    if (!TIPOS_AREA.has(tipo)) return null;
    const anims = (Array.isArray(em.Anims) ? em.Anims : []).map(normAnim).filter(Boolean);
    const out = {
        emitterType: tipo,
        layer: Number.isFinite(Number(em.Layer)) ? Number(em.Layer) : 2,
        locHeight: Number(em.LocHeight) || 0,
        anims
    };
    // Campos por familia (nomes identicos ao .cs canonico)
    if (em.ParticlesPerTile !== undefined) out.particlesPerTile = Number(em.ParticlesPerTile) || 0;
    if (em.RangeDiff !== undefined) out.rangeDiff = Number(em.RangeDiff) || 0;
    if (em.Bursts !== undefined) out.bursts = Number(em.Bursts) || 0;
    if (em.ParticlesPerBurst !== undefined) out.particlesPerBurst = Number(em.ParticlesPerBurst) || 0;
    if (em.BurstTime !== undefined) out.burstTime = Number(em.BurstTime) || 0;
    if (em.StartDistance !== undefined) out.startDistance = Number(em.StartDistance) || 0;
    if (em.Speed !== undefined) out.emitterSpeed = Number(em.Speed) || 0;
    if (em.TotalParticles !== undefined) out.totalParticles = Number(em.TotalParticles) || 0;
    if (em.Range !== undefined) out.emitterRange = Number(em.Range) || 0;
    if (em.StartHeight !== undefined) out.startHeight = Number(em.StartHeight) || 0;
    if (em.HeightSpeed !== undefined) out.heightSpeed = Number(em.HeightSpeed) || 0;
    if (em.SpeedDiff !== undefined) out.speedDiff = Number(em.SpeedDiff) || 0;
    if (em.HeightDiff !== undefined) out.heightDiff = Number(em.HeightDiff) || 0;
    if (em.HeightRatio !== undefined) out.heightRatio = Number(em.HeightRatio) || 0;
    if (em.AddHeight !== undefined) out.addHeight = Number(em.AddHeight) || 0;
    if (Array.isArray(em.Emitters)) {
        out.emitters = em.Emitters.map(normEmitter).filter(Boolean);
    }
    if (!anims.length && !(out.emitters && out.emitters.length)) return null;
    return out;
}

const out = {};
let skipped = 0;

for (const f of fs.readdirSync(SRC)) {
    if (!f.endsWith('.json')) continue;
    let j;
    try { j = JSON.parse(fs.readFileSync(path.join(SRC, f), 'utf8').replace(/^﻿/, '')).Object; } catch (e) { skipped++; continue; }
    if (!j.Released || !j.HitboxAction) continue;
    const hb = j.HitboxAction;
    const normalizado = normEmitter(hb.Emitter);
    if (!normalizado) { skipped++; continue; }

    const hbTipo = String(hb.$type || '').split(',')[0].trim().split('.').pop();
    const primeiro = normalizado.anims[0] || (normalizado.emitters && normalizado.emitters[0] && normalizado.emitters[0].anims[0]) || null;
    // Bloco base: dados do hitbox (Range em SQMs, HitArea, HitTiles) + emitter normalizado
    const bloco = {
        id: Number(j.IndexNum),
        nome: j.Name && j.Name.DefaultText,
        hitboxType: hbTipo,
        emitterType: normalizado.emitterType,
        anims: normalizado.anims.map(a => a.animIndex),
        animsDetalhe: normalizado.anims,
        frameTimes: normalizado.anims.map(a => a.frameTime),
        alphas: normalizado.anims.map(a => a.alpha),
        // Atalhos legados (primeiro anim) - compatibilidade com o pipeline anterior
        animIndex: primeiro ? primeiro.animIndex : null,
        frameTime: primeiro ? primeiro.frameTime : 2,
        startFrame: primeiro ? primeiro.startFrame : -1,
        endFrame: primeiro ? primeiro.endFrame : -1,
        animDir: primeiro ? primeiro.animDir : -1,
        animFlip: primeiro ? primeiro.animFlip : 0,
        frameOffset: primeiro ? primeiro.frameOffset : 0,
        cycles: primeiro ? primeiro.cycles : 1,
        totalTime: primeiro ? primeiro.totalTime : 60,
        // Comuns
        layer: normalizado.layer,
        locHeight: normalizado.locHeight,
        particlesPerTile: normalizado.particlesPerTile,
        rangeDiff: normalizado.rangeDiff,
        bursts: normalizado.bursts,
        particlesPerBurst: normalizado.particlesPerBurst,
        burstTime: normalizado.burstTime,
        startDistance: normalizado.startDistance,
        emitterSpeed: normalizado.emitterSpeed,
        totalParticles: normalizado.totalParticles,
        emitterRange: normalizado.emitterRange,
        startHeight: normalizado.startHeight,
        heightSpeed: normalizado.heightSpeed,
        speedDiff: normalizado.speedDiff,
        heightDiff: normalizado.heightDiff,
        heightRatio: normalizado.heightRatio,
        addHeight: normalizado.addHeight,
        // Hitbox canonico
        range: Number(hb.Range) || 1,
        speed: Number(hb.Speed) || 0,
        hitTiles: !!hb.HitTiles,
        hitArea: Number(hb.HitArea) || 0,
        emitters: normalizado.emitters
    };
    out[String(j.IndexNum)] = bloco;
}

fs.writeFileSync(DEST_JSON, JSON.stringify(out, null, 2));
fs.writeFileSync(DEST_JS,
    '// GERADO AUTOMATICAMENTE por tools/export_area_fx.js - NAO EDITE A MAO\n' +
    '// Fonte: Data/Skill/*.json (Released) - HitboxAction.Emitter normalizado (canonico PMDO)\n' +
    'window.SKILLS_AREA_FX = ' + JSON.stringify(out) + ';\n');

const porTipo = {};
for (const k of Object.keys(out)) porTipo[out[k].emitterType] = (porTipo[out[k].emitterType] || 0) + 1;
console.log('Skills com AreaFX extraidos:', Object.keys(out).length, '| sem emitter de area:', skipped);
console.log('Por emitterType:', porTipo);
console.log('Gerado:', DEST_JSON, '|', DEST_JS);
