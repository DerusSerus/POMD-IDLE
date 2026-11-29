// Teste headless da aba NPCs da wiki: dados canonicos, interface e registro.
// Uso: node tools/test_wiki_npcs_headless.cjs
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');

let total = 0;
let falhas = 0;
function check(condicao, mensagem) {
    total++;
    if (!condicao) {
        falhas++;
        console.log('FALHOU: ' + mensagem);
    }
}

global.window = globalThis;
const arquivoDados = path.join(ROOT, 'data', 'npcs_wiki.js');
check(fs.existsSync(arquivoDados), 'data/npcs_wiki.js existe');
if (fs.existsSync(arquivoDados)) {
    (0, eval)(fs.readFileSync(arquivoDados, 'utf8'));
    const npcs = global.window.NPCsWiki;
    check(Array.isArray(npcs) && npcs.length === 4, 'sao quatro NPCs');
    const porId = Object.fromEntries((npcs || []).map(n => [n.id, n]));
    check(['kecleon', 'blaziken', 'sableye', 'voltorb'].every(id => porId[id]), 'os quatro ids estao presentes');
    check(porId.kecleon.portrait === 'SpriteCollab/portrait/0352/Normal.png', 'retrato do Kecleon');
    check(porId.blaziken.portrait === 'SpriteCollab/portrait/0257/Normal.png', 'retrato do Blaziken');
    check(porId.sableye.portrait === 'SpriteCollab/portrait/0302/Normal.png', 'retrato do Sableye');
    check(porId.voltorb.portrait === 'SpriteCollab/portrait/0100/Normal.png', 'retrato do Voltorb');
    for (const n of npcs || []) {
        check(typeof n.funcaoPT === 'string' && n.funcaoPT.length > 0, n.id + ': funcao em PT');
        check(typeof n.funcaoEN === 'string' && n.funcaoEN.length > 0, n.id + ': funcao em EN');
        check(n.regrasPT.length > 0 && n.regrasPT.length === n.regrasEN.length, n.id + ': regras PT/EN pareadas');
        check(n.fontes.length > 0, n.id + ': fonte canonica declarada');
        check(n.mapa === 'base_camp_2', n.id + ': mapa de origem');
    }
    check(porId.blaziken.regrasPT.join(' ').includes('bite 3, metal_claw 2, swift 5'), 'custos do tutor');
    check(porId.blaziken.regrasPT.join(' ').includes('quatro golpes'), 'limite do tutor');
    check(porId.sableye.regrasPT.join(' ').includes('1000, 5000 ou 25000'), 'precos da troca');
    check(porId.voltorb.regrasPT.join(' ').includes('150'), 'preco da avaliacao');
    check(porId.kecleon.regrasPT.join(' ').includes('Price x Amount'), 'regra de venda do Kecleon');
}

console.log('TOTAL ' + total + ' OK ' + (total - falhas) + ' FALHOU ' + falhas);
if (falhas) process.exit(1);
