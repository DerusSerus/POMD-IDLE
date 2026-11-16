// Exportador de learnsets canônicos do PMDO — converte monster_gen1_auto.json
// (Form[0].LevelSkills) em um mapa espécie -> [{ level, id, skill }] resolvendo
// os nomes internos (snake_case) para IDs numéricos via skills_stats_auto.json.
// Uso: node tools/export_learnsets.js
//
// Saída: data/skill_learnsets_data.js  (window.SKILLS_LEARNSET)
// Apenas habilidades isReleased entram no mapa; o restante é descartado e logado.

const fs = require('fs');
const path = require('path');

const MONSTERS = path.join(__dirname, '..', 'data', 'monster_gen1_auto.json');
const STATS = path.join(__dirname, '..', 'data', 'skill_stats_auto.json');
const DEST_JSON = path.join(__dirname, '..', 'data', 'skill_learnsets.json');
const DEST_JS = path.join(__dirname, '..', 'data', 'skill_learnsets_data.js');

const monsters = JSON.parse(fs.readFileSync(MONSTERS, 'utf8'));
const stats = JSON.parse(fs.readFileSync(STATS, 'utf8'));

// internalName (snake_case) -> id (Released only)
const porNome = {};
for (const id of Object.keys(stats)) {
    const s = stats[id];
    if (s && s.internalName) porNome[s.internalName] = Number(id);
}

const out = {};
const elementMap = {}; // speciesFile -> { e1, e2 } (elementos crus do dump, minúsculos EN)
const semMapeamento = {};
let totalEntradas = 0;
let entradasDescartadas = 0;

for (const chave of Object.keys(monsters)) {
    const m = monsters[chave];
    if (!m || !m.speciesFile) continue;
    const lista = [];
    for (const l of (m.levelSkills || [])) {
        const nivel = Number(l.level) | 0;
        const nome = String(l.skill || '');
        const id = porNome[nome];
        if (id === undefined) {
            semMapeamento[nome] = (semMapeamento[nome] || 0) + 1;
            entradasDescartadas++;
            continue;
        }
        lista.push({ level: nivel, id, skill: nome });
    }
    lista.sort((a, b) => a.level - b.level || a.id - b.id);
    totalEntradas += lista.length;
    out[m.speciesFile] = lista;
    elementMap[m.speciesFile] = {
        e1: m.element1 ? String(m.element1).toLowerCase() : null,
        e2: m.element2 ? String(m.element2).toLowerCase() : null,
        expTable: m.expTable ? String(m.expTable) : 'medium_fast'
    };
}

fs.writeFileSync(DEST_JSON, JSON.stringify(out, null, 2));
fs.writeFileSync(DEST_JS,
    '// GERADO AUTOMATICAMENTE por tools/export_learnsets.js — NÃO EDITE À MÃO\n' +
    '// Fonte: data/monster_gen1_auto.json (Form[0].LevelSkills) + data/skill_stats_auto.json\n' +
    'window.SKILLS_LEARNSET = ' + JSON.stringify(out) + ';\n');

const DEST_ELEMENTS_JS = path.join(__dirname, '..', 'data', 'monsters_gen1_data.js');
fs.writeFileSync(DEST_ELEMENTS_JS,
    '// GERADO AUTOMATICAMENTE por tools/export_learnsets.js — NÃO EDITE À MÃO\n' +
    '// Fonte: data/monster_gen1_auto.json (Form[0].Element1/Element2)\n' +
    'window.MONSTERS_GEN1 = ' + JSON.stringify(elementMap) + ';\n');

console.log('Espécies com learnset:', Object.keys(out).length);
console.log('Entradas mapeadas (Released):', totalEntradas);
console.log('Entradas descartadas (não-Released no dump):', entradasDescartadas);
if (Object.keys(semMapeamento).length) {
    console.log('Skills sem mapeamento:', JSON.stringify(semMapeamento));
}
