// Re-gera data/growth_tables_data.js — curvas de EXP por grupo de crescimento,
// copiadas EXATAMENTE do dump PMDO (Data/GrowthGroup/*.json, EXPTable[100]).
// Convenção do dump (confirmada): table[i] = EXP acumulado necessária para ALCANÇAR
// o nível (i+1); table[0] = 0 (nível 1 não exige EXP); MaxLevel = 100.
const fs = require('fs');
const path = require('path');

const SRC = 'C:/Users/Derus/Documents/Codex/2026-10-09/vam/outputs/PMD-Idle-Workspace/PMDOSetup/PMDO/Data/GrowthGroup';
const DEST = path.join(__dirname, '..', 'data', 'growth_tables_data.js');

const tableMap = {};
for (const f of fs.readdirSync(SRC).filter(x => x.endsWith('.json'))) {
    const j = JSON.parse(fs.readFileSync(path.join(SRC, f), 'utf8').replace(/^﻿/, ''));
    const o = j.Object || {};
    if (!Array.isArray(o.EXPTable)) continue;
    tableMap[f.replace('.json', '')] = o.EXPTable.map(n => Number(n) | 0);
}

const conteudo = `// CURVAS DE EXP CANÔNICAS (GrowthRules do dump PMDO — Data/GrowthGroup/*.json)\n` +
    `// NÃO EDITAR À MÃO — regenere com: node tools/export_growth_tables.js\n` +
    `window.SPECIES_GROWTH = ${JSON.stringify(tableMap, null, 2)};\n`;

fs.writeFileSync(DEST, conteudo);
for (const k of Object.keys(tableMap)) {
    const t = tableMap[k];
    console.log(k.padEnd(15), 'índices:', t.length, '| L100 (idx99):', t[99]);
}
console.log('Gerado:', DEST);
