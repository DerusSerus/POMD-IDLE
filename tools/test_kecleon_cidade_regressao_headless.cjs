// Regressoes da loja apontadas na revisao da integracao da cidade.
// Uso: node tools/test_kecleon_cidade_regressao_headless.cjs
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');

const errosCarregamento = [];
global.window = globalThis;
global.location = { search: '' };
global.Image = class {
    constructor() { this.complete = true; this.naturalWidth = 16; this.naturalHeight = 16; }
    set src(v) { this._src = v; }
    get src() { return this._src; }
};
global.document = {
    getElementById: () => null,
    createElement: () => ({ style: {}, classList: { toggle() {} }, appendChild() {}, set innerText(v) {}, get innerText() { return ''; } }),
    addEventListener: () => {}
};
global.navigator = {};
global.hud = { enviarMensagemLog() {}, atualizarHPDisplay() {} };
global.audio = { tocar() {}, play() {} };
global.requestAnimationFrame = () => 0;
global.setTimeout = () => 0;
global.setInterval = () => 0;

function load(file) {
    try {
        const code = fs.readFileSync(path.join(ROOT, file), 'utf8');
        (0, eval)(code + '\n//# sourceURL=' + file);
    } catch (erro) {
        errosCarregamento.push(file + ': ' + erro.message);
    }
}

const codigoKecleon = fs.readFileSync(path.join(ROOT, 'src/world/kecleonCidade.js'), 'utf8');
const idsLoja = [...new Set([...codigoKecleon.matchAll(/id:\s*'([a-z0-9_]+)'/g)].map(m => m[1]))];
window.ITENS_PMDO = Object.fromEntries(idsLoja.map(id => [id, { sprite: id }]));
// Preco bruto do motor, diferente do preco canonico da cidade.
window.PRECOS_ITENS_PMDO = {
    food_apple: 2, berry_oran: 4, key: 8, loot_heart_scale: 20
};
window.capacidadeBolsa = 20;
window.ouro = 100000;
window.inventarioJogador = [
    { id: 'food_apple', qtd: 3, sprite: 'apple' },
    { id: 'berry_oran', qtd: 2, sprite: 'oran' }
];
window.player = {
    nome: 'charmander', nivel: 16, equipadoItem: null,
    learnedSkillIds: [52, 10], equipadas: [52, 10, null, null]
};
window.listaAliados = [];

load('src/data/maxStackItensPmdo.js');
load('src/core/economiaPmdo.js');
load('src/items/heldSystem.js');
load('src/world/cidadeRegras.js');
load('data/skills_battle_data_data.js');
load('src/world/kecleonCidade.js');
load('src/world/cidadeEstado.js');
load('data/npcs_wiki.js');
load('src/ui/npcsCidade.js');
load('src/ui/cidadeModo.js');

let total = 0;
let falhas = 0;
function check(cond, msg) {
    total++;
    if (cond) console.log('OK: ' + msg);
    else { falhas++; console.error('FALHOU: ' + msg); }
}
if (errosCarregamento.length) console.error('CARREGAMENTO: ' + errosCarregamento.join(' | '));

const ctxFalso = {
    fillStyle: '', font: '', strokeStyle: '', lineWidth: 1,
    fillRect() {}, fillText() {}, drawImage() {}, save() {}, restore() {},
    beginPath() {}, arc() {}, fill() {}
};
const canvasFalso = { width: 640, height: 480, style: {}, getContext() { return ctxFalso; } };

check(!!window.kecleonCidade && !!window.CidadeEstado && !!window.CidadeModo,
    'as APIs da loja, da ponte e da cena carregaram');

if (window.kecleonCidade && window.CidadeEstado && window.CidadeModo) {
    const loja = window.kecleonCidade;

    // GetSellValue: food_apple nao tem pilha, entao vende por Price.
    check(loja.valorVenda('food_apple', 3) === 2,
        'valorVenda usa GetSellValue para item sem pilha');
    let antes = window.ouro;
    let venda = loja.vender([0]);
    check(venda.ok === true && venda.ganho === 2 && window.ouro === antes + 2,
        'vender sem tabela de precos credita GetSellValue');

    // A ponte da cidade nao passa mais a tabela limitada do prototipo.
    window.inventarioJogador = [{ id: 'food_apple', qtd: 3, sprite: 'apple' }];
    antes = window.ouro;
    venda = loja.vender([0]);
    check(venda.ok === true && venda.ganho === 2 && window.ouro === antes + 2,
        'vender pela ponte da cidade credita GetSellValue');

    check(typeof window.CidadeEstado.comprar === 'function'
        && typeof window.CidadeEstado.vender === 'function',
    'a ponte expoe comprar e vender como operacoes reais');

    if (typeof window.CidadeEstado.comprar === 'function') {
        window.inventarioJogador = [];
        window.capacidadeBolsa = 20;
        window.ouro = 100000;
        let estado = window.CidadeEstado.criar();
        const tamanho = loja.estoque.length;
        const linha = estado.catalogo[0];
        const resultado = window.CidadeEstado.comprar(estado, 0);
        check(resultado === true && loja.estoque.length === tamanho - 1
            && estado.catalogo.length === tamanho - 1,
        'comprar na cidade remove a linha do estoque real e do catalogo');
        check(window.ouro === 100000 - linha.preco
            && window.inventarioJogador.some(item => item.id === linha.id),
        'comprar na cidade debita o ouro e entrega o item reais');

        // O item comprado precisa ser novo para ocupar slot; empilhar sempre cabe.
        window.inventarioJogador = [{ id: 'item_fora_da_loja', qtd: 1, sprite: '' }];
        window.capacidadeBolsa = 1;
        window.ouro = 100000;
        estado = window.CidadeEstado.criar();
        const estoqueAntes = loja.estoque.length;
        const ouroAntes = window.ouro;
        const bloqueado = window.CidadeEstado.comprar(estado, 0);
        check(bloqueado === false && loja.estoque.length === estoqueAntes
            && window.ouro === ouroAntes,
        'comprar sem espaco nao altera estoque nem ouro');
    }

    // Clique na janela canvas da loja tambem precisa usar a operacao real.
    window.capacidadeBolsa = 20;
    window.inventarioJogador = [];
    window.ouro = 100000;
    const estadoCena = window.CidadeEstado.criar();
    const cena = window.CidadeModo.criar({
        ctx: ctxFalso, canvas: canvasFalso,
        regras: window.CidadeRegras, estado: estadoCena
    });
    const estoqueCena = loja.estoque.length;
    cena.clicar(100, 140);
    check(cena.janela === 'itens', 'a faixa do Kecleon abre a janela da loja');
    cena.clicar(300, 174);
    check(loja.estoque.length === estoqueCena - 1,
        'o botao COMPRAR da janela usa a operacao real e debita o estoque');
}

console.log('TOTAL ' + total + ' OK ' + (total - falhas) + ' FALHOU ' + falhas);
if (falhas) process.exitCode = 1;
