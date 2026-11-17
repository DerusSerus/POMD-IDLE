// Exportador de AreaFX (canônico PMDO) — AreaAction + SprinkleEmitter
// Uso: node tools/export_area_fx.js
//
// Extrai de HitboxAction.Emitter (quando $type AreaAction e o Emitter é CircleSquareSprinkleEmitter
// ou CircleSquareEmitter com Anims): o AnimIndex do spray, ParticlesPerTile, StartHeight, etc.
// O motor (effectManager.js) usa isso para derramar partículas na área do golpe — o que faltava
// para o Poison Powder "cair o pó" no alvo/área.
//
// Saída: data/skill_area_fx.json
// Saída: data/skill_area_fx_data.js (window.SKILLS_AREA_FX)

const fs = require('fs');
const path = require('path');
const SRC = 'C:/Users/Derus/Documents/Codex/2026-10-09/vam/outputs/PMD-Idle-Workspace/PMDOSetup/PMDO/Data/Skill';
const DEST_JSON = path.join(__dirname, '..', 'data', 'skill_area_fx.json');
const DEST_JS = path.join(__dirname, '..', 'data', 'skill_area_fx_data.js');

const out = {};
let skipped = 0;

for (const f of fs.readdirSync(SRC)) {
    if (!f.endsWith('.json')) continue;
    let j;
    try { j = JSON.parse(fs.readFileSync(path.join(SRC, f), 'utf8').replace(/^﻿/, '')).Object; } catch (e) { skipped++; continue; }
    if (!j.Released || !j.HitboxAction) continue;
    if (!String(j.HitboxAction.$type || '').includes('AreaAction')) continue;
    const em = j.HitboxAction.Emitter;
    if (!em) { skipped++; continue; }
    const anims = Array.isArray(em.Anims) ? em.Anims : [];
    const primeiro = anims.find(a => a && a.Anim && a.Anim.AnimIndex);
    if (!primeiro) { skipped++; continue; }
    const a = primeiro.Anim;
    out[String(j.IndexNum)] = {
        id: Number(j.IndexNum),
        nome: j.Name && j.Name.DefaultText,
        animIndex: a.AnimIndex,
        frameTime: a.FrameTime,
        startFrame: Number(a.StartFrame),
        endFrame: Number(a.EndFrame),
        animDir: Number(a.AnimDir),
        animFlip: Number(a.AnimFlip) || 0,
        frameOffset: Number(primeiro.FrameOffset) || 0,
        cycles: Number(primeiro.Cycles) || 0,
        totalTime: Number(primeiro.TotalTime) || 60,
        particlesPerTile: Number(em.ParticlesPerTile) || 1,
        // PMDO: HeightSpeed negativo = cai; StartHeight = altura inicial em px (acima do SQM)
        startHeight: Number(em.StartHeight) || 0,
        heightSpeed: Number(em.HeightSpeed) || 0,
        speedDiff: Number(em.SpeedDiff) || 0,
        // CircleSquareAreaEmitter/FountainEmitter: ajuste do raio de emissao em pixels (endRange = Range*TileSize + TileSize/2 + RangeDiff)
        rangeDiff: Number(em.RangeDiff) || 0,
        layer: Number(em.Layer) || 2,
        range: Number(j.HitboxAction.Range) || 1,
        hitTiles: !!j.HitboxAction.HitTiles,
        // Área do dump: SquareHitbox com raio baseado em Range (Full = quadrado completo)
        hitArea: Number(j.HitboxAction.HitArea) || 0
    };
}

fs.writeFileSync(DEST_JSON, JSON.stringify(out, null, 2));
fs.writeFileSync(DEST_JS,
    '// GERADO AUTOMATICAMENTE por tools/export_area_fx.js — NÃO EDITE À MÃO\n' +
    '// Fonte: Data/Skill/*.json (Released) — HitboxAction (AreaAction).Emitter (canônico PMDO)\n' +
    'window.SKILLS_AREA_FX = ' + JSON.stringify(out) + ';\n');

console.log('Skills com AreaFX extraídos:', Object.keys(out).length, '| sem emitter/não-AreaAction:', skipped);
console.log('Gerado:', DEST_JSON, '|', DEST_JS);
