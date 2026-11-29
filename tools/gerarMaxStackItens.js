// Gera src/data/maxStackItensPmdo.js a partir do campo MaxStack do dataset local.
// Uso: node tools/gerarMaxStackItens.js
// Fonte: third_party/PMDOSetup/PMDO/Data/Item/*.json (somente itens Released).
// Regra consumida: RogueEssence/Dungeon/InvItem.cs:136-146 (GetSellValue).
const fs = require('fs');
const path = require('path');

const SRC = 'F:/POMD IDLE/third_party/PMDOSetup/PMDO/Data/Item';
const DEST = path.join(__dirname, '..', 'src', 'data', 'maxStackItensPmdo.js');

const tabela = {};
for (const arquivo of fs.readdirSync(SRC).filter(nome => nome.endsWith('.json')).sort()) {
    const objeto = JSON.parse(fs.readFileSync(path.join(SRC, arquivo), 'utf8').replace(/^\uFEFF/, '')).Object;
    if (!objeto.Released) continue;
    const id = arquivo.slice(0, -5);
    const maxStack = Number(objeto.MaxStack);
    tabela[id] = Number.isFinite(maxStack) && maxStack > 0 ? Math.floor(maxStack) : 0;
}

const conteudo = [
    '// Gerado de third_party/PMDOSetup/PMDO/Data/Item (campo MaxStack, itens Released).',
    '// Nao editar a mao: rode node tools/gerarMaxStackItens.js.',
    'window.MAXSTACK_ITENS_PMDO = ' + JSON.stringify(tabela, null, 0) + ';',
    ''
].join('\n');
fs.writeFileSync(DEST, conteudo, 'utf8');
console.log('MaxStack gerado para ' + Object.keys(tabela).length + ' itens em ' + path.relative(path.join(__dirname, '..'), DEST));
