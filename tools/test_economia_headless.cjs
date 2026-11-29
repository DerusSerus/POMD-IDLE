// Teste headless da R2 2.3 F1: venda canonica por GetSellValue.
// Uso: node tools/test_economia_headless.cjs
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');

let falhas = 0;
function ok(condicao, mensagem) {
    if (!condicao) { console.error('FALHOU: ' + mensagem); falhas++; }
    else console.log('OK: ' + mensagem);
}
function bloco(nome, funcao) {
    try { funcao(); }
    catch (erro) { console.error('FALHOU: ' + nome + ': ' + (erro && erro.message)); falhas++; }
}
function load(rel) {
    const arquivo = path.join(ROOT, rel);
    if (!fs.existsSync(arquivo)) throw new Error('arquivo ausente ' + rel);
    (0, eval)(fs.readFileSync(arquivo, 'utf8') + '\n//# sourceURL=' + rel);
}
function loadSeExiste(rel) {
    const arquivo = path.join(ROOT, rel);
    if (!fs.existsSync(arquivo)) return false;
    load(rel);
    return true;
}

global.window = globalThis;
global.document = { getElementById() { return null; } };
global.Image = class { constructor() { this.complete = true; } set src(v) { this._src = v; } };
window.ITENS_PMDO = {
    key: { sprite: 'Key', nomePt: 'Chave', nomeEn: 'Key' },
    berry_oran: { sprite: 'Oran_Berry', nomePt: 'Fruta Oran', nomeEn: 'Oran Berry' },
    machine_storage_box: { sprite: 'Storage_Box', nomePt: 'Baú', nomeEn: 'Storage Box' },
    food_apple: { sprite: 'Apple', nomePt: 'Maçã', nomeEn: 'Apple' }
};
window.inventarioJogador = [];
window.ouro = 0;

load('src/data/precosItensPmdo.js');
loadSeExiste('src/data/maxStackItensPmdo.js');
loadSeExiste('src/core/economiaPmdo.js');

bloco('tabela de MaxStack gerada', () => {
    ok(!!window.MAXSTACK_ITENS_PMDO, 'window.MAXSTACK_ITENS_PMDO existe');
    if (!window.MAXSTACK_ITENS_PMDO) return;
    ok(window.MAXSTACK_ITENS_PMDO.key === 3, 'key tem MaxStack 3');
    ok(window.MAXSTACK_ITENS_PMDO.berry_oran === 0, 'berry_oran tem MaxStack 0');
    ok(window.MAXSTACK_ITENS_PMDO.machine_storage_box === 3, 'machine_storage_box tem MaxStack 3');
});

bloco('GetSellValue', () => {
    const economia = window.economiaPmdo;
    ok(!!economia && typeof economia.precoVenda === 'function', 'window.economiaPmdo.precoVenda existe');
    if (!economia || typeof economia.precoVenda !== 'function') return;
    ok(economia.precoVenda('berry_oran', 1) === 50, 'item sem pilha vende por Price');
    ok(economia.precoVenda('berry_oran', 7) === 50, 'item sem pilha ignora a quantidade');
    ok(economia.precoVenda('key', 3) === 30, 'item empilhavel vende por Price x Amount');
    ok(economia.precoVenda('key', 1) === 10, 'item empilhavel com uma unidade vende por Price');
    ok(economia.precoVenda('item_inexistente', 5) === 0, 'item inexistente vende por 0 sem lancar');
});

bloco('venda da cidade', () => {
    load('src/world/kecleonCidade.js');
    ok(window.kecleonCidade.valorVenda('key', 3) === 30, 'valorVenda usa GetSellValue para key');
    ok(window.kecleonCidade.valorVenda('berry_oran', 7) === 50, 'valorVenda usa GetSellValue para berry_oran');
});

bloco('regras puras da cidade', () => {
    load('src/world/cidadeRegras.js');
    ok(window.CidadeRegras.PRECO_VENDA === undefined, 'PRECO_VENDA limitado foi removido');
    const ponte = fs.readFileSync(path.join(ROOT, 'src/world/cidadeEstado.js'), 'utf8');
    ok(!ponte.includes('CidadeRegras.PRECO_VENDA'), 'cidadeEstado nao repassa a tabela removida');
    const estado = window.CidadeRegras.criarEstado(20261129);
    estado.bolsa.key = 2;
    estado.ouro = 0;
    ok(window.CidadeRegras.regraVenderItem(estado, 'key') === true, 'vende item fora da antiga tabela limitada');
    ok(estado.ouro === 10, 'venda da cidade credita o preco canonico');
});

bloco('venda da dungeon', () => {
    const fonte = fs.readFileSync(path.join(ROOT, 'src/world/shopSystem.js'), 'utf8');
    ok(!fonte.includes('Math.floor(p / 2)'), 'shopSystem nao usa mais metade do preco');
    ok(fonte.includes('precoVenda('), 'shopSystem chama precoVenda');
});

bloco('integracao em jogo.html', () => {
    const html = fs.readFileSync(path.join(ROOT, 'jogo.html'), 'utf8');
    ok(/src\/data\/maxStackItensPmdo\.js\?v=/.test(html), 'jogo.html inclui maxStackItensPmdo.js com cache-busting');
    ok(/src\/core\/economiaPmdo\.js\?v=/.test(html), 'jogo.html inclui economiaPmdo.js com cache-busting');
});

if (falhas) {
    console.error('FALHOU: ' + falhas + ' verificacao(oes) da economia canonica');
    process.exit(1);
}
console.log('OK: economia canonica verificada');
