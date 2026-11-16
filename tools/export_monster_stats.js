// Re-gera data/monster_stats_data.js (window.MONSTER_STATS):
// stats base + expTable + expYield por espécie (chave = speciesFile snake_case).
// Fonte: data/monster_gen1_auto.json (gerado por tools/export_monster_data.cjs a partir do dump PMDO).
const fs = require('fs');
const path = require('path');

const SRC = path.join(__dirname, '..', 'data', 'monster_gen1_auto.json');
const DEST = path.join(__dirname, '..', 'data', 'monster_stats_data.js');

const auto = JSON.parse(fs.readFileSync(SRC, 'utf8').replace(/^﻿/, ''));
const out = {};
for (const chave of Object.keys(auto)) {
    const m = auto[chave];
    if (!m || !m.speciesFile) continue;
    out[m.speciesFile] = {
        id: m.id,
        nome: m.nome || m.speciesFile,
        expTable: m.expTable || 'medium_fast',
        element1: m.element1 || null,
        element2: m.element2 || null,
        baseHP: m.baseHP | 0,
        baseAtk: m.baseAtk | 0,
        baseDef: m.baseDef | 0,
        baseMAtk: m.baseMAtk | 0,
        baseMDef: m.baseMDef | 0,
        baseSpeed: m.baseSpeed | 0,
        expYield: Number(m.expYield) || 0
    };
}

const conteudo = `// DADOS DE BASE DO PMDO POR ESPÉCIE (gerado por tools/export_monster_stats.js a partir de data/monster_gen1_auto.json)\n` +
    `// NÃO EDITAR À MÃO — regenere com: node tools/export_monster_stats.js\n` +
    `window.MONSTER_STATS = ${JSON.stringify(out, null, 2)};\n`;

fs.writeFileSync(DEST, conteudo);
console.log('Espécies:', Object.keys(out).length, '| bytes:', conteudo.length);
console.log('Gerado:', DEST);
