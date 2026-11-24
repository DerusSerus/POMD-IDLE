// Exportador da compatibilidade canônica de TM (PMDC MonsterFormData.CanLearnSkill).
// Fonte: third_party/PMDOSetup/PMDO/Data/Monster/*.json
//   Forms[*].LevelSkills / TeachSkills / SharedSkills / SecretSkills
// Fonte de IDs: data/skill_stats_auto.json (internalName snake_case -> id Released).
// Uso: node tools/export_tm_compatibility.js
//
// Canonicidade: PMDC/PMDC/Data/MonsterFormData.cs::CanLearnSkill consulta os
// quatro conjuntos acima. O TMEvent cancela o uso (sem consumir o item) quando
// essa checagem falha.
//
// Saida: data/skill_tm_compatibility.json e
//        data/skill_tm_compatibility_data.js (window.SKILLS_TM_COMPAT)
// Chave: especie normalizada (minusculas, sem acentos/underscores), igual a
// Player._chaveLearnset(), para casar com o nome usado na selecao do lider.

const fs = require('fs');
const path = require('path');

const BASE = path.join(__dirname, '..');
const PASTA_MONSTROS = path.join(BASE, 'third_party', 'PMDOSetup', 'PMDO', 'Data', 'Monster');
const STATS = path.join(BASE, 'data', 'skill_stats_auto.json');
const DEST_JSON = path.join(BASE, 'data', 'skill_tm_compatibility.json');
const DEST_JS = path.join(BASE, 'data', 'skill_tm_compatibility_data.js');

function lerJson(caminho) {
    const texto = fs.readFileSync(caminho, 'utf8').replace(/^\uFEFF/, '');
    return JSON.parse(texto);
}

const stats = lerJson(STATS);
const porNome = {};
for (const id of Object.keys(stats)) {
    const s = stats[id];
    if (s && s.internalName) porNome[s.internalName] = Number(id);
}

function normalizar(v) {
    return String(v || '')
        .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
        .toLowerCase().replace(/[^a-z0-9]/g, '');
}

const out = {};
const semMapeamento = {};
let arquivos = 0, formas = 0, entradas = 0, mapeadas = 0;

for (const nomeArquivo of fs.readdirSync(PASTA_MONSTROS)) {
    if (!nomeArquivo.toLowerCase().endsWith('.json')) continue;
    arquivos++;
    const bruto = lerJson(path.join(PASTA_MONSTROS, nomeArquivo));
    const obj = bruto && bruto.Object ? bruto.Object : bruto;
    const nomeBruto = obj && obj.Name
        ? (typeof obj.Name === 'string' ? obj.Name : obj.Name.DefaultText)
        : path.basename(nomeArquivo, '.json');
    const especie = normalizar(nomeBruto);
    if (!especie) continue;

    const ids = out[especie] || (out[especie] = []);
    const vistos = new Set(ids);

    for (const form of (obj && obj.Forms) || []) {
        formas++;
        for (const campo of ['LevelSkills', 'TeachSkills', 'SharedSkills', 'SecretSkills']) {
            for (const entrada of form[campo] || []) {
                const nome = entrada && entrada.Skill ? String(entrada.Skill) : '';
                if (!nome) continue;
                entradas++;
                const id = porNome[nome];
                if (id === undefined || !Number.isFinite(id)) {
                    semMapeamento[nome] = (semMapeamento[nome] || 0) + 1;
                    continue;
                }
                mapeadas++;
                if (!vistos.has(id)) { vistos.add(id); ids.push(id); }
            }
        }
    }
    ids.sort((a, b) => a - b);
}

fs.writeFileSync(DEST_JSON, JSON.stringify(out, null, 2));
fs.writeFileSync(DEST_JS,
    '// GERADO AUTOMATICAMENTE por tools/export_tm_compatibility.js — NAO EDITE A MAO\n' +
    '// Fonte: PMDO Data/Monster (LevelSkills/TeachSkills/SharedSkills/SecretSkills)\n' +
    '// Regra: PMDC MonsterFormData.CanLearnSkill — TMEvent nao consome em caso de falha\n' +
    'window.SKILLS_TM_COMPAT = ' + JSON.stringify(out) + ';\n');

console.log('Arquivos de monstro lidos:', arquivos);
console.log('Formas lidas:', formas);
console.log('Entradas de learnset:', entradas);
console.log('Entradas mapeadas para IDs Released:', mapeadas);
console.log('Especies com compatibilidade:', Object.keys(out).length);
console.log('Skills sem mapeamento (nao Released no dump):', Object.keys(semMapeamento).length);
