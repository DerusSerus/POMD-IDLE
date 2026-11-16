// Exportador de skills → status adicional (canônico PMDO, via AdditionalEffectState/OnHits)
// Uso: node tools/export_skill_statuses.js
//
// Varre Object.Data.OnHits de cada skill Released procurando StatusBattleEvent
// (direta ou dentro de AdditionalEvent) — exatamente como o PMDO aplica o efeito
// adicional dos golpes (ex.: Thunder Shock = 35% paralyze).
//
// Saída: data/skill_statuses.json
// Saída: data/skill_statuses_data.js (window.SKILLS_STATUSES)
//
// Filtra APENAS os 6 básicos do item 6 (poison, poison_toxic, burn, paralyze, sleep, freeze);
// os demais statuses (flinch, confuse, etc.) ficam DE FORA por ora — ver ROADMAP item 13.

const fs = require('fs');
const path = require('path');
const SRC = 'C:/Users/Derus/Documents/Codex/2026-10-09/vam/outputs/PMD-Idle-Workspace/PMDOSetup/PMDO/Data/Skill';
const DEST_JSON = path.join(__dirname, '..', 'data', 'skill_statuses.json');
const DEST_JS = path.join(__dirname, '..', 'data', 'skill_statuses_data.js');

const BASICOS = new Set(['poison', 'poison_toxic', 'burn', 'paralyze', 'sleep', 'freeze']);
const out = {};
let totalStatusBattleEvents = 0;
const byBasic = {};
const discarded = {};

function* walkHits(node) {
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node)) {
        for (const v of node) yield* walkHits(v);
        return;
    }
    if (node.$type && node.$type.includes('StatusBattleEvent')) {
        yield node;
        return;
    }
    for (const v of Object.values(node)) {
        if (v && typeof v === 'object') yield* walkHits(v);
    }
}

for (const f of fs.readdirSync(SRC)) {
    if (!f.endsWith('.json')) continue;
    let j;
    try { j = JSON.parse(fs.readFileSync(path.join(SRC, f), 'utf8').replace(/^﻿/, '')).Object; } catch (e) { continue; }
    if (!j.Released) continue;
    const data = j.Data || {};
    const id = j.IndexNum;

    // Chance de efeito adicional da ROM (0 = sem efeito adicional declarado)
    const addEffect = (data.SkillStates || []).find(s => s && s.$type && s.$type.includes('AdditionalEffectState'));
    const chance = addEffect ? (Number(addEffect.EffectChance) || 0) : 0;

    // 1) Candidatos em OnHits (o caminho principal dos AdditionalEvent)
    let found = [...walkHits(data.OnHits || [])];
    // 2) AfterActions como fallback (algumas skills aplicam status no fim da ação)
    if (found.length === 0) found = [...walkHits(data.AfterActions || [])];

    for (const ev of found) {
        const status = String(ev.StatusID || '');
        totalStatusBattleEvents++;
        if (BASICOS.has(status)) {
            // se já tiver registrado, mantém o de maior chance
            const prev = out[String(id)];
            const entry = { id, status, chance: chance || (prev ? prev.chance : 100) };
            if (!prev || entry.chance >= prev.chance) out[String(id)] = entry;
            byBasic[status] = (byBasic[status] || 0) + 1;
        } else {
            discarded[status] = (discarded[status] || 0) + 1;
        }
    }
}

fs.writeFileSync(DEST_JSON, JSON.stringify(out, null, 2));
fs.writeFileSync(DEST_JS,
    '// GERADO AUTOMATICAMENTE por tools/export_skill_statuses.js — NÃO EDITE À MÃO\n' +
    '// Fonte: Data/Skill/*.json (Released) — Data.OnHits → StatusBattleEvent (canônico PMDO)\n' +
    'window.SKILLS_STATUSES = ' + JSON.stringify(out) + ';\n');

console.log('Skill Released com StatusBattleEvent total:', totalStatusBattleEvents);
console.log('Apenas os 6 básicos:', Object.keys(out).length);
for (const s of Object.keys(byBasic).sort()) console.log('  ', s, '->', byBasic[s], 'skills');
console.log('Basics cobertura (skills únicas):', Object.keys(out).length);
console.log('Outros statuses descartados por ora (primeiros 12):', Object.keys(discarded).slice(0, 12).join(', '));
console.log('Gerado:', DEST_JSON, '|', DEST_JS);
